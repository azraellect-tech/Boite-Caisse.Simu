"""Measure LAN messages with fixed stock and check the two sides of the realtime stream."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1024, 'height': 640}, offline=True)
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("""window.requestAnimationFrame=()=>0
      window.quaiLan={
        receive(fn){window.receive=fn},
        // Mirror desktop/lan.cjs. Routing fields stay in the host process.
        sendState({to,toPlayerId,...data}){window.packet=data},
        sendInput(data){window.inputs.push(data)},
        sendReceipt(data){window.receipt=data}
      }
      window.inputs=[]""")
    p.goto(url)
    measurements = p.evaluate("""()=>{
      lanRole='host'
      lanHostId='a356ab90-be23-4321-8000-772d951a0111'
      launch(true)
      lanConnectionId='a356ab90-be23-4321-8000-772d951a0222'
      lanConnected=true
      spawnLanPeer()
      // The guest starts on foot with the T18 parked in 03B. This trace
      // needs two drivers and a 9 m run along X, beyond the garage wall.
      walking.disconnect()
      lanPeer.z=3
      // rAF is disabled. A delayed GPU callback must neither block the host
      // nor charge the same physics time again on the next displayed frame.
      clearTimeout(lanFrameTimer)
      const start=last,elapsed=shift.elapsed,render=draw
      let renders=0
      draw=()=>{renders++}
      frame(start+34,true)
      if(renders || shift.elapsed!==elapsed+34) throw Error('relais de simulation')
      clearTimeout(lanFrameTimer)
      frame(start+50)
      if(renders!==1 || shift.elapsed!==elapsed+50) throw Error('temps simulé deux fois')
      clearTimeout(lanFrameTimer)
      draw=render
      const encoder=new TextEncoder()
      const results=[]
      for(const count of [2,72,144]) {
        while(pallets.length<count) recycle(addPallet())
        for(let i=0;i<count;i++) {
          const p=pallets[i]
          p.active=true
          p.x=(i%12-6)*2
          p.z=Math.floor(i/12)*2-12
          p.a=0
          p.tier=0
        }
        sendLanState()
        const baseline=packet.sequence
        let bytes=0,rows=0
        for(let n=0;n<180;n++) {
          x=n/60
          lanPeer.x=-x
          sendLanState()
          if(packet.base!==baseline+n || packet.sequence!==baseline+n+1) throw Error('Delta de conduite manquant')
          if(packet.host.pedestrian || packet.guest.pedestrian) throw Error('Deux pilotes attendus')
          rows+=packet.loads.length
          bytes+=encoder.encode(JSON.stringify({kind:'state',state:packet})+'\\n').length
        }
        results.push([count,Math.round(bytes/180),rows])
      }
      return results
    }""")
    print('Palettes, octets par état, lignes de stock transmises', measurements)
    assert not errors, errors
    assert all(size < 1600 and rows == 0 for count, size, rows in measurements)
    summary = p.evaluate("""()=>{
      function check(ok,msg) {if(!ok) throw Error(msg)}
      let time=1000
      performance.now=()=>time
      const input={kind:'input',actions:[],keys:[],paint:guestTruckPaint,repair:0}
      const ack=()=>receive({...input,marketView:marketRevision,view:sentFrame})
      const snapshot=()=>structuredClone(packet)
      // Slow or frozen receiver. Keep at most three routine packets outstanding.
      ack()
      nextLanTick=time
      const n=sentFrame
      for(let j=0;j<90;j++) {
        time+=lanPeriod
        x=j/20
        pumpLan(time)
      }
      check(sentFrame===n+3,'file non bornée')
      queueLanSound('rack',.5)
      pumpLan(time)
      check(soundEvents.length===1,'son perdu sous charge')
      ack()
      pumpLan(time)
      check(sentFrame===n+4 && packet.host.x===x && packet.sounds.length===1,'mouvement en retard')
      receive({...input,marketView:marketRevision,view:sentFrame,keys:['z']})
      pumpLan(time+=510)
      check(!lanHeld.length,'accélération après interruption')
      ack()
      // Generate a full state, a pair of partial updates and a recovery.
      fullFrame=0
      lanPeer.x=-2
      x=2
      const p=pallets[97]
      p.x=4
      sendLanState()
      const first=snapshot()
      check(first.loads.length===144 && !first.base,'stock initial incomplet')
      lanPeer.x=-1.9
      x=2.1
      p.x=4.1
      time+=lanPeriod
      sendLanState()
      const next=snapshot()
      check(next.loads.length===1 && next.loads[0].slot===97,'delta de mouvement')
      time+=lanPeriod
      sendLanState()
      const stopped=snapshot()
      check(!stopped.loads.length,'immobilisation')
      recycle(p)
      time+=lanPeriod
      sendLanState()
      const removed=snapshot()
      check(removed.loads.length===1 && !removed.loads[0].active,'retrait du stock')
      time+=lanPeriod
      sendLanState()
      const gap=snapshot()
      receive({...input,view:stopped.sequence,repair:gap.sequence,marketView:marketRevision})
      const recovery=snapshot()
      check(!recovery.base && recovery.loads.length===144 && !recovery.market.deltaFrom,'réparation partielle')
      receive({...input,view:stopped.sequence,repair:gap.sequence,marketView:marketRevision})
      check(packet.sequence===recovery.sequence,'réparation en boucle')
      // Change sides. The display has its own clock five seconds ahead.
      resetLanControls()
      lanRole='guest'
      launch(false)
      time=first.time+5000
      applyLanWorld(first)
      time=next.time+5010
      applyLanWorld(next)
      check(seenFrame===next.sequence && pallets[97].lanMoving,'mouvement non reçu')
      const positions=[]
      draw=()=>positions.push([x,lanOther.x,truck.position.x,lanModel.truck.position.x,pallets[97].model.position.x])
      drawLanFrame(next.time+5000+lanPeriod/2+4)
      check(positions[0].every((v,i)=>Math.abs(v-[-1.95,2.05,-1.95,2.05,4.05][i])<.001),'interpolation à 1 mm près')
      check(x===-1.9 && lanOther.x===2.1 && pallets[97].model.position.x===4.1,'état autoritaire altéré')
      time=stopped.time+5000
      applyLanWorld(stopped)
      check(!pallets[97].lanMoving,'palette immobile exclue du regroupement')
      applyLanWorld(gap)
      check(inputs.at(-1).repair===gap.sequence && seenFrame===stopped.sequence,'trou ignoré')
      applyLanWorld(removed)
      check(pallets[97].active,'état périmé appliqué')
      time=recovery.time+5000
      applyLanWorld(recovery)
      check(!repairFrame && !pallets[97].active && seenFrame===recovery.sequence,'stock non rétabli')
      applyLanWorld(first)
      check(!pallets[97].active && seenFrame===recovery.sequence,'retour en arrière')
      const malformed={...recovery,loads:recovery.loads.slice()}
      malformed.loads[1]=malformed.loads[0]
      check(!validLanWorld(malformed),'index en double')
      // Replay 12 minutes of traffic: 30 host packets/s, 60 displays/s,
      // irregular extra delay (0..12 ms). Both pilots reverse every 6 s.
      positions.length=0
      const start=recovery.time,seq=recovery.sequence
      const arrival=i=>start+i*lanPeriod+5000+(i*7%13)
      const packets=12*60*30
      let deliveredFrames=0
      for(let j=1;j<=packets*2+1;j++) {
        time=start+5000+j*lanPeriod/2
        while(deliveredFrames<packets && arrival(deliveredFrames+1)<=time) {
          const i=++deliveredFrames
          const travel=(180-Math.abs(i%360-180))*.05
          applyLanWorld({...gap,sequence:seq+i,base:seq+i-1,time:start+i*lanPeriod,elapsed:(i-1)*lanPeriod,
            marketRevision:marketView,guest:{...gap.guest,x:-1.9+travel},host:{...gap.host,x:2.1+travel}})
        }
        drawLanFrame(time)
        check(lanFrames.length<=5,'historique sans limite')
      }
      check(seenFrame===seq+packets && positions.length===packets*2+1,'fin du parcours')
      const steps=positions.slice(4).map(([v],i)=>Math.abs(v-positions[i+3][0]))
        .filter((_,i)=>i%360>3 && i%360<356)
      check(steps.every(dx=>dx>.020 && dx<.03),'saccade entre deux messages')
      // A late packet cannot move a stopped vehicle past its last position.
      drawLanFrame(time+500)
      check(positions.at(-1)[0]===x && lanFrames.length===1,'extrapolation après interruption')
      const count=inputs.length
      const key=(type,repeat=false)=>window.dispatchEvent(new KeyboardEvent(type,{key:'z',code:'KeyW',repeat}))
      key('keydown')
      key('keydown',true)
      key('keyup')
      check(inputs.length===count+2 && inputs.at(-2).keys.includes('z') && !inputs.at(-1).keys.length,'commande retardée')
      key('keydown')
      window.dispatchEvent(new Event('blur'))
      check(!inputs.at(-1).keys.length,'accélération en arrière-plan')
      return [deliveredFrames,steps.length,Math.min(...steps),Math.max(...steps)]
    }""")
    print('Paquets, intervalles affichés, pas min. et max. en m', summary)
    assert not errors, errors
    browser.close()
