"""Cour 17.7 — prises, chargements, règlement et reprise des trois contrats."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent/'public'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("""window.requestAnimationFrame=()=>0
      Element.prototype.requestPointerLock=undefined
      window.run=n=>{for(let i=0;i<n;i++) simulate(physicsStep);contratsCour.step(cour.state,n*physicsStep);update()}
    """)
    p.goto(url)
    assert not errors, errors
    ev, press = p.evaluate, p.keyboard.press
    ev("""() => {
      renderer.render=()=>{}
      launch(false)
      unload(5)
      window.unit=()=>pallets.find(contratsCour.is)
      window.receiveCoil=()=>{
        const c=cour.state
        const i=c.job.index%3
        for(let n=0;n<7200 && (c.job.phase!=='quai' || c.imports.trip);n++) cour.step(1/30)
        if(c.imports.trip || unit()?.bill.number!==-101) throw Error('Dépose BC1 manquante')
        const s=c.imports.slots[i]
        if(s.status!=='yard' || s.doors.some(Boolean)) throw Error('Conteneur ouvert à la réception')
        for(const side of [-1,1]) {
          walking.restore({x:importsYard.bays[i].x+side*.6,z:-21.65,yaw:0,face:0,pitch:0,first:true,view:driverView})
          if(!cour.manual()) throw Error('Battant inaccessible')
          for(let n=0;n<60;n++) cour.step(1/30)
        }
        walking.reset()
        if(!s.doors.every(v=>v===1)) throw Error('Ouverture incomplète')
      }
      window.pickUnit=()=>{
        const q=unit()
        heading=q.a
        x=q.x-2*Math.cos(q.a)
        z=q.z-2*Math.sin(q.a)
        if(rackBlocks(shapes(rect(x,z,heading)))) throw Error('Départ bloqué '+q.bill.ref)
        handle()
        run(120)
        if(cargo!==q) throw Error(instruction+' · '+q.bill.ref)
      }
      window.transport=(px,pz,a=0)=>{
        heading=a
        x=px-cargo.u*Math.cos(a)
        z=pz-cargo.u*Math.sin(a)
        if(!move(0,0,0,physicsStep)) throw Error('Accès refusé · '+px+' / '+pz)
        run(15)
      }
      window.dropTest=()=>{handle();run(120);cour.draw()}
      window.begin=id=>{
        launch(false)
        unload(5)
        const reply=cour.order(id)
        if(!reply.ok) throw Error(reply.text)
      }
      window.atL1=()=>{
        Object.assign(cour.state.traffic.l1,{s:29+15*Math.PI/2+23.25,docked:true,curtain:1,v:0,wait:42})
        cour.sync(cour.state)
        contratsCour.step(cour.state,.1)
      }
    }""")
    press('y')
    assert ev('contratsCour.opened')
    assert p.locator('#cour-dialog [data-task]').count() == 3
    for opt in ['pluie', 'nuit', 'panne']:
        p.click(f'#cour-dialog [data-setting="{opt}"]')
    assert ev('cour.state.rain && cour.state.night && cour.state.fault')
    p.click('#cour-dialog [data-task="conteneur"]')
    assert ev("!contratsCour.opened && !unit() && cour.state.job.phase==='attente'")
    assert ev("cour.valid(cour.state) && !cour.valid({...cour.state,imports:importsYard.initial()})")
    assert ev("!cour.order('lateral').ok && cour.order('annuler').ok && !unit()")
    assert ev('cour.state.imports.slots.every(s=>!s)')
    ev("begin('conteneur');cour.step(1/30)")
    assert ev("!unit() && !cour.order('annuler').ok")
    print('Y · sélection, météo, annulation en file et camion engagé OK')

    ev("receiveCoil();pickUnit();transport(100.015,-21.675);dropTest()")
    assert ev("!unit() && cour.state.job.phase==='livre' && !cour.state.job.ledger.length")
    ev("begin('lateral');pickUnit()")
    assert ev("cour.state.job.phase==='attente' && !cour.order('annuler').ok")
    ev("atL1();handle(1);run(360);transport(59,-41.62,-Math.PI/2);dropTest()")
    assert ev("cargo===unit() && fork.carry && cour.state.job.phase==='quai'")
    ev("transport(62,-41.62,-Math.PI/2);dropTest()")
    assert ev("!cargo && !unit() && cour.state.job.loaded && cour.state.job.phase==='livre'"),ev('[lift,instruction,cour.state.job]')
    print('Bobine en conteneur et tuyaux sur le plateau L1 OK')

    ev("""()=>{
        begin('transfert')
        pickUnit()
        handle(1)
        run(360)
        const t=yard.motion().trailer
        transport(t.x-.36,t.z,0)
        dropTest()
    }""")
    assert ev("!cargo && !unit() && cour.state.job.phase==='route'"),ev('[lift,instruction,cour.state.job]')
    assert ev("!cour.order('annuler').ok")
    ev("""()=>{
      // Withdraw before lowering, park the forklift and walk to the tractor.
      keys.add('s')
      run(110)
      keys.clear()
      run(120)
      handle(-1)
      run(320)
      if(lift || velocity) throw Error('Retrait des fourches impossible')
      walking.toggle()
      run(150)
      const tractor=yard.position('tracteur')
      const atDoor=offset(rect(tractor.x,tractor.z,tractor.heading),-.055,-1.2)
      Object.assign(walking.state,{x:atDoor.x,z:atDoor.z})
      walking.toggle()
      run(170)
      if(yard.current()!=='tracteur') throw Error('Accès tracteur')
      handle()
      run(5)
    }""")
    assert ev("yard.coupled && cour.state.job.towed"),ev('[x,z,instruction,yard.motion().trailer]')
    ev("""()=>{
        // Shorten the approach. The game itself tows the loaded trailer
        // through the hall 02 doorway, including the rear of the rig.
        window.positionTrain=(px,pz)=>{
          x=px;z=pz;heading=0
          yard.followCommit({x:px-3.8,z:pz,heading:0,attached:true})
        }
        positionTrain(75,-12.6)
        keys.add('z')
        for(let i=0;i<720 && x<86;i++) simulate(physicsStep)
        keys.clear()
        run(260)
        handle()
        run(1)
    }""")
    assert ev("yard.motion().trailer.x>80 && !yard.coupled && cour.state.job.phase==='route'"),ev('[x,z,instruction,yard.motion().trailer]')
    ev("handle();positionTrain(86.16,-25.96);handle();run(1)")
    assert ev("cour.state.job.phase==='livre' && !yard.coupled")
    print('Transfert · remorque chargée, sortie du chariot, attelage, entrée du hall 02 et dételage en T01 OK')

    ev("launch(true); window.before=statement(shift.day).cash")
    assert ev("cour.order('conteneur').ok")
    ev("window.snap=captureCareer()")
    assert ev("validCareer(snap)"), ev('[storageIssue, snap.cour, snap.pallets.filter(contratsCour.is)]')
    ev("launch(true,parseCareer(JSON.stringify(snap)));receiveCoil();pickUnit();cargo.wear=70;contratsCour.step(cour.state,315);transport(100.015,-21.675);dropTest()")
    assert ev("cour.state.job.phase==='livre' && cour.state.job.ledger.length===1 && !cour.order('conteneur').ok")
    assert ev("statement(shift.day).cash>before && statement(shift.day).cash<before+60"), ev('[before,statement(shift.day),cour.state.job]')
    ev("window.done=captureCareer()")
    assert ev("""()=>{
      if(!validCareer(done)) return false
      const bogus=structuredClone(done)
      bogus.cour.job.ledger.push(bogus.cour.job.ledger[0])
      return !validCareer(bogus)
    }""")
    ev("launch(true,parseCareer(JSON.stringify(done)))")
    assert ev("cour.state.job.ledger.length===1 && !cour.order('conteneur').ok")
    assert ev("yard.current()==='elec' && !cour.order('lateral').ok")
    # The first contract has funded the G16, the first model that can reach L1.
    assert ev("""()=>{
        if(!yard.action('gerbeur','buy').ok) return false
        const g=yard.position('gerbeur')
        const step=offset(rect(g.x,g.z,g.heading),.198,-1.20)
        return !yard.switchSeat(step,readLanTruck(),false) && yard.current()==='gerbeur'
    }""")
    assert ev("cour.order('lateral').ok")
    ev("pickUnit();atL1();handle(1);run(360);transport(62,-41.62,-Math.PI/2);window.aboard=captureCareer()")
    assert ev("validCareer(aboard)"), ev('[storageIssue,aboard.cour,aboard.pallets.filter(contratsCour.is)]')
    ev("launch(true,parseCareer(JSON.stringify(aboard)));dropTest()")
    assert ev("cour.state.job.ledger.length===2 && !unit() && validCareer(captureCareer())")
    assert ev("""()=>{
        const invalid=structuredClone(aboard)
        invalid.pallets.find(contratsCour.is).bill.mass=100
        return !validCareer(invalid)
    }""")
    assert not errors, errors
    print('Carrière · reprise en cours, état et délai, refus des doublons OK')
    browser.close()
