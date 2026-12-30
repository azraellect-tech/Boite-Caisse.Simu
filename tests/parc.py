"""Parc 17.6 — essais reproductibles du matériel et de la carrière."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("""window.requestAnimationFrame=()=>0
      Element.prototype.requestPointerLock=undefined
      window.run=n=>{for(let i=0;i<n;i++) simulate(physicsStep);update()}
    """)
    p.goto(url)
    assert not errors, errors
    ev, press = p.evaluate, p.keyboard.press
    ev("""() => {
      renderer.render=()=>{}
      launch(false)
      unload(5)
      window.atGarage=id=>{
        const q=yard.position(id),s=depotPlan.slot(id)
        return q && !q.active && q.x===s.x && q.z===s.z && q.heading===s.heading
      }
      window.departure=yard.position('base')
      window.board=(id)=>{
        if(!walking.active) {walking.toggle();run(150)}
        const q=yard.position(id)
        if(!q||!walking.active) throw Error('Sortie '+id)
        const pt=offset(rect(q.x,q.z,q.heading),-.055,-1.2)
        Object.assign(walking.state,{x:pt.x,z:pt.z})
        walking.toggle()
        run(165)
        if(yard.current()!==id || walking.active) throw Error('Montée '+id+' '+document.querySelector('#walk-notice').textContent)
      }
    }""")
    assert ev("""()=>{
        const ids=['elec','gerbeur','retract','diesel','pince','tracteur']
        const r=yard.motion().trailer,t=depotPlan.slot('tracteur').trailer
        return yard.place('base')==='01' && yard.place('base',true)==='02' &&
          ids.every((id,i)=>atGarage(id) && Number(yard.place(id))===i+3) &&
          r && !r.attached && r.x===t.x && r.z===t.z && r.heading===t.heading &&
          !yard.solids.some(b=>outside(b) || overlaps(b,depotPlan.approach))
    }"""), ev('yard.wire()')
    for i in ['elec','gerbeur','retract','diesel','pince','tracteur']:
        assert ev("id=>yard.action(id,'select').ok",i)
        assert ev('id=>atGarage(id) && yard.target.id===id',i)
        ev('id=>board(id)',i)
        assert ev("yard.valid(yard.wire()) && !yard.position('base').active")
        assert ev("yard.current()") == i
    assert ev("""()=>{
        const q=yard.position('base')
        return q.x===departure.x && q.z===departure.z && q.heading===departure.heading
    }""")
    ev("board('base')")
    assert ev("yard.wire().parked.length===6 && yard.current()==='base'")
    print('Garage sud · places 03 à 08, accès à pied et retour au chariot personnel resté sur place OK')

    ev("""() => {
      window.begin=id=>{
        launch(false)
        unload(5)
        const result=yard.action(id,'mission')
        if(!result.ok) throw Error(result.text)
        board(id)
      }
      window.loadTest=(kg=740,delta=0)=>{
        x=z=heading=0
        Object.assign(pallets[0],{x:2,z:delta,a:0,mass:kg})
        handle()
        run(120)
      }
      window.transport=(dx,dz,angle=0)=>{
        x=dx;z=dz;heading=angle
        if(!move(0,0,0,physicsStep)) throw Error('Déplacement refusé')
        run(10)
      }
      window.dropTest=()=>{handle();run(120)}
    }""")
    for i in ['elec','diesel','pince']:
        ev('id=>begin(id)',i)
        if i=='elec':
            ev('handle(1);run(20)')
            assert ev('!fork.base && !lift')
            ev('loadTest(1300)')
            assert ev("!cargo && !fork.carry && instruction.includes('lourde')")
        if i=='pince':
            ev('loadTest(740,.2)')
            assert ev("!cargo && !fork.carry && instruction.includes('Centrez')")
        ev("loadTest(yard.current()==='diesel'?1300:740)")
        assert ev('!!cargo && lift===clearance'), ev('[x,z,lift,instruction]')
        if i=='pince':
            assert ev("yard.pressure===1")
        ev("keys.add('z');for(let i=0;i<520 && x<5.4;i++) simulate(physicsStep);keys.clear();run(120);dropTest()")
        assert ev("!cargo && yard.job.done && yard.pressure===0"), ev('[yard.job,x,z,lift,instruction,pallets[0].wear]')
        print(i,'· prise, déplacement, dépose, mission validée')
    for i in ['gerbeur','retract']:
        ev('id=>begin(id)',i)
        ev('loadTest();handle(1);run(260)')
        assert ev('!!cargo && lift===tiers[1]+clearance'), ev('[lift,instruction]')
        if i=='gerbeur':
            ev('handle(1);run(20)')
            assert ev('fork.base===tiers[1]')
        else:
            press('m')
            ev('run(125)')
            assert ev('yard.out===1 && Math.abs(cargo.x-2.65)<1e-6'), ev('[yard.out,cargo.x,instruction]')
        ev("transport(bays[3].x-.85,bays[3].z+2.28+.65*yard.out,-Math.PI/2);dropTest()")
        assert ev("!cargo && yard.job.done"),ev('[yard.job,x,z,lift,instruction,pallets[0].bay?.id,pallets[0].tier]')
        print(i,'· levée et stockage en rayon validés')

    ev("begin('tracteur');handle()")
    assert ev('yard.coupled && !fork.carry'),ev('[instruction,yard.wire().trailer,x,z]')
    assert ev("""()=>{
        const s=yard.wire()
        const ok=(x,z)=>{s.job.stop={x,z};return yard.valid(s)}
        return ok(0,-44) && ok(-4.8,28) && !ok(-4.8,28.01) && !ok(0,-44.01) &&
          !ok(9,24) && !ok(sideWall+1,sideDockZ) && !ok(null,0)
    }""")
    ev("keys.add('z');run(75);keys.add('d');run(45);keys.clear();run(120)")

    assert ev("""()=>{
        const r=yard.motion().trailer
        return Math.hypot(x-1.2*Math.cos(heading)-r.x-2.6*Math.cos(r.heading),
          z-1.2*Math.sin(heading)-r.z-2.6*Math.sin(r.heading))<.001 && Math.abs(heading-r.heading)>.01
    }""")
    ev("handle()")
    assert ev('!yard.coupled && !yard.job.done')
    ev("""()=>{
      begin('tracteur')
      handle()
      const a=yard.job.stop
      if(overlaps(rect(a.x,a.z,0,2,2),depotPlan.approach) || a.z+2>south) throw Error('Dépose dans le passage')
      keys.add('z')
      for(let i=0;i<1800;i++) {
        const r=yard.motion().trailer
        if(Math.hypot(a.x-r.x,a.z-r.z)<1.1) break
        simulate(physicsStep)
      }
      keys.clear()
      run(150)
      handle()
      update()
      draw()
    }""")
    assert ev('!yard.coupled && yard.job.done'), ev('[x,z,yard.job,yard.motion(),instruction]')
    print('Attelage, articulation, refus de prime hors zone et défi remorque OK')


    ev('launch(true); window.firstSave=captureCareer()')
    assert ev('!firstSave.yard && validCareer(firstSave)')
    assert not ev("yard.action('diesel','buy').ok")
    assert ev("""()=>{
        const original={x,z,heading}
        ;({x,z,heading}=depotPlan.slot('elec'))
        const sale=yard.action('elec','buy')
        const denied=yard.action('elec','select')
        if(!sale.ok || !sale.text.includes('réserve') || denied.ok || !denied.text.includes('03') ||
           yard.action('elec','mission').ok || yard.job || yard.position('elec') || !validCareer(captureCareer())) return false
        ;({x,z,heading}=original)
        return yard.action('elec','select').ok && atGarage('elec') && statement(1).cash===80
    }""")
    ev("launch(true,firstSave)")
    assert ev("yard.action('elec','buy').ok && !yard.action('elec','buy').ok")
    assert ev("atGarage('elec') && !yard.target")
    assert ev("statement(1).cash===80 && statement(1).spent===120 && parseCareer(savedText)!==null"),ev('[statement(1),storageIssue]')
    ev("""() => {
        buySupplies([1,0,0,0,0,0,0])
        advanceClock(transit)
        unload(5)
        shift.energy=42
        if(!yard.action('elec','mission').ok) throw Error('Défi non lancé')
        board('elec')
        shift.energy=75
        window.loaded=captureCareer()
    }""")
    assert ev("validCareer(loaded) && yard.position('base').energy===42")
    ev("launch(true,parseCareer(JSON.stringify(loaded)))")
    assert ev("yard.current()==='elec' && yard.position('base').energy===42 && shift.energy===75")
    assert ev("""()=>{
        for (const change of [s=>s.active[1]='elec',s=>s.purchases[0].price=1,s=>s.parked[0].energy=-1,
          s=>s.trailer={x:1,z:1,heading:1,attached:true},s=>s.purchases.push(s.purchases[0])]) {
          const s=structuredClone(loaded)
          change(s.yard)
          if(validCareer(s)) return false
        }
        return true
    }""")
    ev("""()=>{
        window.initial=statement(1).cash
        const p=pallets.find(p=>p.active)
        Object.assign(p,{x:2,z:0,a:0})
        x=z=heading=0
        handle();run(120)
        if(cargo!==p) throw Error('Prise manquée')
        keys.add('z');run(255);keys.clear();run(100)
        saveCareer()
    }""")
    assert ev("validCareer(captureCareer()) && !!parseCareer(savedText)?.yard?.job?.load"),ev('[storageIssue,yard.job]')
    ev("launch(true,parseCareer(savedText));keys.add('z');run(235);keys.clear();run(120);handle();run(130);saveCareer()")
    assert ev("yard.job.done && statement(1).cash===initial+35 && !yard.action('elec','mission').ok"),ev('[yard.job,x,statement(1)]')
    ev("launch(true,parseCareer(savedText));window.charge=shift.energy;board('base')")
    assert ev("shift.energy===42 && yard.position('elec').energy===charge && yard.position('elec').wear>0")
    assert ev("yard.action('elec','service').ok && yard.cost('elec')===0")
    assert ev("validCareer(captureCareer()) && !storageIssue"),ev('storageIssue')
    ev("launch(true,firstSave)")
    assert ev("!yard.owned('elec') && yard.current()==='base' && statement(1).cash===200")
    assert not errors, errors
    print('Parc en carrière · achat unique, reprise pendant le défi en charge, prime, usure et entretien, sauvegardes invalides et anciennes OK')
    browser.close()
