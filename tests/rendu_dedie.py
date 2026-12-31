"""Vrai simulateur et vrai rendu de J1 dans deux pages, sans port ni paquet réseau."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    errors = []

    def stage(server):
        page = browser.new_page(viewport={'width': 960, 'height': 600}, offline=True)
        url = 'http://quai.test/'
        page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
        page.on('pageerror', lambda e: errors.append(e.stack))
        page.add_init_script('window.server='+str(server).lower()+""";
          // Piloter les horloges explicitement pour garder l’interpolation
          // reproductible, même lorsque le GPU logiciel est occupé.
          window.requestAnimationFrame=()=>0
          const defer=setTimeout
          window.setTimeout=(f,t,...args)=>server && f.name==='tick'?0:defer(f,t,...args)
          window.messages=[]
          window.inputs=[]
          window.quaiLan={
            server,host:async()=>({playerId:'11111111-2222-4333-8444-555555555555',addresses:[]}),
            join:async()=>({slot:0,dedicated:true}),leave(){},onAdmin:c=>window.admin=c,
            receive:c=>window.recv=c,report:r=>window.report=r,restore:()=>null,persist:()=>true,
            sendState:s=>{if(s.to===0) messages.push({kind:'state',state:structuredClone(s)})},
            sendLobby:m=>{if(m.to===0) messages.push({kind:'lobby',room:structuredClone(m.room)})},
            sendInput:m=>inputs.push(structuredClone(m))
          }
        """)
        page.goto(url, wait_until='domcontentloaded', timeout=90000)
        assert not errors, errors
        return page

    source = stage(True)
    target = stage(False)
    sim, client = source.evaluate, target.evaluate
    sim("""async()=>{
      await admin({action:'start',career:false,slot:1})
      window.joinPilot=slot=>{
        const playerId=(slot+2)+'1111111-2222-4333-8444-555555555555'
        recv({kind:'connected',slot,playerId})
        recv({kind:'lobby',slot,playerId,name:slot?'Inès':'Alex',ready:true,outfit:''})
      }
      joinPilot(0)
      await admin({action:'launch'})
      if(report.status!=='playing') throw Error(JSON.stringify(report))
      window.simTime=performance.now()
      window.stepMission=dt=>{
        for(let i=0;i<dt;i++) simulate(physicsStep)
        update()
        simTime+=Math.max(1,dt)*1000*physicsStep
        sendLanState(false,simTime)
      }
    }""")
    client("""async()=>{
      await startLan('guest')
      await workshop?.ready
      sun.shadow.mapSize.set(256,256)
      const resize=renderer.setSize.bind(renderer)
      renderer.setSize=()=>resize(320,180,false)
      renderer.setSize()
    }""")

    def transfer():
        packets = sim('JSON.parse(JSON.stringify(messages.splice(0)))')
        assert any(p['kind']=='state' for p in packets), packets
        client("""packets=>{
          for(const packet of packets) {
            recv(packet)
            if(packet.kind==='state' && seenFrame!==packet.state.sequence)
              throw Error('État ignoré '+packet.state.sequence+' / '+seenFrame+' · '+repairFrame)
          }
        }""", packets)
        assert not errors, errors

    def inputs():
        rows = client('JSON.parse(JSON.stringify(inputs.splice(0)))')
        sim("""rows=>rows.forEach(row=>recv({...row,kind:'input',slot:0,playerId:lanLobby.ids[0]}))""",rows)
        assert not errors, errors
        return rows

    def render(count,on_foot,blend=False):
        client("""([count,onFoot,blend])=>{
          if(!localPilot() || !receivedWorld() || lanOther || lanModel || lanTrucks().length!==count-1)
            throw Error('Affectation J1 ou nombre de pilotes incorrect')
          if(walking.active!==onFoot) throw Error('Position de J1 incorrecte')
          if(blend && lanFrames.length<2) throw Error('Deux états attendus pour l’interpolation')
          const end=lanFrames.at(-1),start=lanFrames[0]
          const now=blend?(start.time+end.time)*.5+lanClockOffset+lanPeriod+4:performance.now()
          if(blend) lanDisplayTime=start.time
          drawLanFrame(now)
          if(!renderer.info.render.calls || !lanTags[0].hidden || !Number.isFinite(truck.position.x))
            throw Error('Rendu du pilote local incorrect')
          if(count===2 && !walking.helmet(1)) throw Error('Personnage J2 masqué')
        }""",[count,on_foot,blend])
        assert not errors, errors
        print(f'J1 · {count} pilote(s) · {"à pied" if on_foot else "en cabine"} · rendu OK')

    transfer()
    client('clearInterval(lanHeartbeat)')
    render(1,True)
    target.keyboard.down('z')
    assert any(r.get('operator',{}).get('mask') for r in inputs())
    sim('stepMission(6);stepMission(6)')
    transfer()
    assert client("walking.state.steps>0")
    render(1,True,True)
    target.keyboard.up('z')
    inputs()

    def mount():
        sim("""()=>{
          const door=passages.exit(0)
          if(!door) throw Error('Porte J1 inaccessible')
          Object.assign(walking.state,door)
          stepMission(1)
        }""")
        transfer()
        target.keyboard.press('x')
        assert any(r.get('operator',{}).get('request')=='board' for r in inputs())
        sim('stepMission(135);stepMission(5)')
        assert sim('!walking.active'), sim('walking.pilotReply')
        transfer()
        assert client('wide===driverView')

    mount()
    render(1,False,True)
    sim('joinPilot(1);stepMission(5)')
    transfer()
    render(2,False)
    target.keyboard.down('z')
    inputs()
    sim('stepMission(8);stepMission(8)')
    transfer()
    assert client('velocity>0')
    render(2,False,True)
    target.keyboard.up('z')
    inputs()
    sim("stepMission(220)")
    transfer()
    target.keyboard.press('x')
    assert any(r.get('operator',{}).get('request')=='exit' for r in inputs())
    sim("stepMission(146);stepMission(4)")
    transfer()
    render(2,True,True)
    assert not errors, errors
    browser.close()
