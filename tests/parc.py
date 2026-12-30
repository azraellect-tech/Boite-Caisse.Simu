"""Parc 17.7.15 — essais reproductibles du matériel et de la carrière."""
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
            ev('loadTest(1601)')
            assert ev("!cargo && !fork.carry && instruction.includes('lourde')")
        if i=='pince':
            ev('loadTest(740,.2)')
            assert ev("!cargo && !fork.carry && instruction.includes('Centrez')")
        ev("loadTest(yard.current()==='diesel'?2000:yard.current()==='elec'?1600:740)")
        assert ev('!!cargo && lift===clearance'), ev('[x,z,lift,instruction]')
        if i=='pince':
            assert ev("yard.pressure===1")
        ev("keys.add('z');for(let i=0;i<860 && x<5.4;i++) simulate(physicsStep);keys.clear();run(120);dropTest()")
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
            assert ev('yard.out===1 && Math.abs(cargo.x-3.60)<1e-6'), ev('[yard.out,cargo.x,instruction]')
        ev("transport(bays[3].x-.85,bays[3].z+2.28+1.6*yard.out,-Math.PI/2);dropTest()")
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
    assert ev("""()=>{
        const s=firstSave.yard
        return s.progression===1 && s.active.every(id=>id==='elec') && validCareer(firstSave) &&
          statement(1).cash===200 && yard.owned('elec') && !yard.owned('base') && !yard.position('base') &&
          yard.position('elec').active && !yard.action('elec','buy').ok && !yard.action('gerbeur','buy').ok &&
          !yard.action('base','select').ok && !yard.action('diesel','buy').ok
    }"""),ev('[firstSave.yard,storageIssue]')
    assert ev("""()=>{
        const order=['elec','gerbeur','base','retract','diesel','pince','tracteur']
        const values=[[1600,1.65,1.02,1.05,0],[1150,1.9,1.12,1.25,1],[1350,2.32,1.42,.75/.42,2],
          [1350,2.04,1.26,1.35,3],[2500,2.85,1.68,2.65,2],[1350,2.42,1.46,2.15,2],[0,2.35,1.42,2.4,0]]
        return yard.catalog.every((v,i)=>{
          const [kg,l,w,r,t]=values[i],b=shapes(rect(0,0,0),null,0,0,0,v.id).chassis
          return v.id===order[i] && v.capacity===kg && b.w===l/2 && b.d===w/2 && v.tier===t &&
            Math.abs(.75/(.42*v.steer)-r)<.00001
        })
    }""")
    # Anciennes carrières avant et après l’achat du transpalette à 120 €.
    assert ev("""()=>{
      const save=structuredClone(firstSave)
      delete save.yard
      launch(true,save)
      if(yard.current()!=='base' || !yard.owned('base') || statement(1).cash!==200) return false
      save.yard={...yard.wire(),day:1,purchases:[{id:'elec',price:120,time:0,day:1,type:'buy'}],
        parked:[{...depotPlan.slot('elec'),id:'elec',guest:false,energy:65}]}
      const old=parseCareer(JSON.stringify(save))
      if(!old) return false
      launch(true,old)
      return yard.position('elec').energy===65 && statement(1).cash===80 && statement(1).spent===120 &&
        !yard.action('elec','buy').ok && validCareer(captureCareer())
    }""")
    assert ev("""()=>{
        const old={...yard.wire(),day:1,active:['retract','base'],reach:1,extended:true,
          parked:[{...depotPlan.slot('base'),id:'base',guest:false,energy:100}],
          purchases:[{id:'retract',price:460,time:0,day:1,type:'buy'}]}
        delete old.stroke
        if(!yard.valid(old,1)) return false
        yard.restore(old)
        if(yard.busy || Math.abs(yard.boost('retract')-.65)>1e-8) return false
        yard.restore(yard.save())
        return !yard.busy && Math.abs(yard.boost('retract')-.65)<1e-8
    }""")
    print('Sept gabarits et rayons, départ gratuit, anciennes carrières et ancien prix du T18 OK')
    ev("launch(true,firstSave)")
    # Le T18 doit assurer le service sans imposer un achat le jour 1.
    ev("""() => {
        if(!buySupplies([1,0,0,0,0,0,0])) throw Error('Achat initial')
        advanceClock(transit)
        unload(5)
        if(!yard.action('elec','mission').ok) throw Error('Défi non lancé')
        shift.energy=75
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
    ev("launch(true,parseCareer(savedText));window.charge=shift.energy")
    assert ev("yard.position('elec').wear>0 && yard.action('elec','service').ok && yard.cost('elec')===0")
    assert ev("validCareer(captureCareer()) && !storageIssue"),ev('storageIssue')
    # Crédit du scénario limité au test pour passer les six devis dans une même journée.
    ev("""()=>{
      launch(true)
      window.realStatement=statement
      statement=day=>{const account=realStatement(day);return {...account,cash:account.cash+10000}}
      if(yard.action('base','buy').ok || yard.action('tracteur','buy').ok) throw Error('Achat hors progression')
      const original={x,z,heading}
      ;({x,z,heading}=depotPlan.slot('gerbeur'))
      const sale=yard.action('gerbeur','buy')
      const denied=yard.action('gerbeur','select')
      if(!sale.ok || !sale.text.includes('réserve') || denied.ok || !denied.text.includes('04') ||
         yard.position('gerbeur') || !validCareer(captureCareer())) throw Error('Place occupée')
      ;({x,z,heading}=original)
      if(!yard.action('gerbeur','select').ok || !atGarage('gerbeur')) throw Error('Relivraison')
      shift.energy=42
      board('gerbeur')
      if(yard.position('elec').energy!==42) throw Error('Batterie de départ')
      for(const id of ['base','retract','diesel','pince','tracteur']) {
        const before=statement(1).cash
        if(yard.nextPurchase().id!==id || !yard.action(id,'buy').ok || yard.action(id,'buy').ok ||
          !atGarage(id) || statement(1).cash!==before-yard.spec(id).price ||
          !validCareer(captureCareer())) throw Error('Progression '+id)
      }
      board('base')
      shift.energy=75
      window.loaded=captureCareer()
    }""")
    assert ev("validCareer(loaded) && !yard.nextPurchase()")
    ev("launch(true,parseCareer(JSON.stringify(loaded)))")
    assert ev("yard.current()==='base' && yard.position('elec').energy===42 && shift.energy===75")
    assert ev("""()=>{
        for (const change of [s=>s.active[1]='base',s=>s.purchases[0].price=1,s=>s.parked[0].energy=-1,
          s=>s.trailer.attached=true,s=>s.purchases.pop(),s=>s.purchases.reverse(),s=>s.purchases.push(s.purchases[0])]) {
          const s=structuredClone(loaded)
          change(s.yard)
          if(validCareer(s)) return false
        }
        board('elec')
        statement=realStatement
        return shift.energy===42 && yard.position('base').energy===75 && validCareer(captureCareer())
    }""")
    assert not errors, errors
    print('Carrière · progression complète, reprises, défis, usure et validation des sauvegardes OK')
    browser.close()
