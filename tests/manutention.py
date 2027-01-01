"""Manutention 17.3 en service libre, commandes, prises et validation des objectifs."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("""window.requestAnimationFrame=()=>0
      window.quaiLan={receive(){},sendState(){},sendInput(){}}
      window.check=(ok,name)=>{if(!ok) throw Error(name+' · '+instruction)}
      window.run=n=>{for(let i=0;i<n;i++) simulate(physicsStep)}
    """)
    p.goto(url)
    ev = p.evaluate
    p.locator('#start').dispatch_event('click')
    p.keyboard.press('Escape')
    assert p.locator('#open-jobs').is_visible()
    p.locator('#open-jobs').dispatch_event('click')
    assert ev("handlingView.open && document.querySelectorAll('[data-job]').length===11")
    for w,h in [(320,568),(568,320),(800,450),(1280,720)]:
        p.set_viewport_size({'width': w, 'height': h})
        assert ev("""[...document.querySelectorAll('#job-dialog,#job-list,[data-job]')]
          .every(e=>e.scrollWidth<=e.clientWidth+1)"""), (w,h)
    ev("""()=>{
      window.park=()=>{x=9;z=4;heading=-Math.PI/2;velocity=omega=0;update()}
      window.step=()=>handling.act(shift.day,readLanTruck())
      window.steerFor=(ticks,...controls)=>{
        controls.forEach(key=>keys.add(key))
        run(ticks)
        keys.clear()
      }
      window.rescuePick=()=>{
        steerFor(82,'z');run(95)
        handle();run(140)
        check(cargo?.bill.incident && cargo.u>2.8 && cargo.damage===.52,'Verrerie au bout des lames')
      }
      window.transfer=(i,target)=>{
        const load=pallets.find(p=>p.bill?.number===-i-1)
        // Skip the route between poses. Both engagements use game hydraulics.
        heading=load.a
        x=load.x-1.84*Math.cos(heading)
        z=load.z-1.84*Math.sin(heading)+(load.special?.sku==='MA'?.14:0)
        lift=fork.base=tiers[load.tier]
        handle();run(180)
        check(cargo===load && !load.lost && lift===fork.target,load.bill.ref+' prise')
        heading=target.a-cargo.angle
        x=target.x-cargo.u*Math.cos(heading)+cargo.v*Math.sin(heading)
        z=target.z-cargo.u*Math.sin(heading)-cargo.v*Math.cos(heading)
        fork.base=tiers[target.tier]
        lift=fork.target
        Object.assign(cargo,{x:target.x,z:target.z,a:target.a})
        handle();run(150)
        check(!cargo && !load.lost && !load.loose && load.tier===target.tier,load.bill.ref+' dépose')
        check(!step(),'Fourches toujours sous la palette')
        park()
      }
    }""")
    for n in range(7):
        if not ev('handlingView.open'):
            p.keyboard.press('F2')
        p.locator(f'[data-job="{n}"]').dispatch_event('click')
        p.locator('#job-start').dispatch_event('click')
        assert not errors, errors
        ev("""n=>{
          const j=handling.current(),{from,to}=handling.plan(j)
          check(j.id===n && !careerMode && !inlets.some(d=>d.load) &&
            pallets.filter(handling.taskLoad).length===from.length && !stockCount(),'Lancement '+n)
          if(n===5) {
            park()
            check(!step(),'Relevé distant')
            for(const [i,t] of from.entries()) {
              x=t.x;z=t.z+3.6;heading=Math.PI/2
              check(!step(),'De dos')
              heading=-Math.PI/2
              check(step() && j.scans===(2<<i)-1,'Relevé '+i)
              check(!step(),'Doublon')
            }
            return
          }
          check(!step(),'Mission non réalisée')
          if(n===2) {
            // From the actual spawn, steer, brake and deliver without moving
            // the truck or pallet directly. The steering release also matters.
            rescuePick()
            steerFor(245,'d');run(55)
            check(!broken && cargo.damage===.52 && !omega,'Pivot à l’arrêt')
            steerFor(273,'z');run(140)
            handle();run(140)
            check(!cargo && !step(),'Retirer les lames du contrôle')
            steerFor(96,'s');run(130)
            check(!broken && handling.progress(j,readLanTruck()).ready,'Trajet complet de sauvetage')
            return
          }
          if(n===6) {
            transfer(0,to[1]);transfer(1,to[0])
            check(!step(),'Composition inversée')
            transfer(1,from[1])
          }
          if(n===1) {
            transfer(0,{...to[0],tier:0})
            check(!handling.progress(j,readLanTruck()).items[0].done,'Mauvais étage')
          }
          if(n===4) {
            transfer(0,{...to[0],a:Math.PI/2})
            check(!step(),'Machine en travers')
          }
          to.forEach((site,i)=>transfer(i,site))
          if(n===3) {
            check(pallets[0].collar?.parent===pallets[0].model,'Cadre de transport')
            pallets[1].wear=35
            check(step() && j.packed && !j.done && pallets[0].mass===1080 && pallets[0].wear===35 && !pallets[1].wear &&
              pallets[0].box.scale.y===1 && !pallets[0].collar.parent && !pallets[1].bill,'Assemblage')
            transfer(0,handling.plan(j).to[0])
          }
          check(handling.progress(j,readLanTruck()).ready,'Validation possible')
        }""",n)
        p.keyboard.press('e')
        assert ev("""!!shift.exercise.done && !step() && !handling.current() && !pallets.some(handling.taskLoad) &&
          !outcomes.size && !delivered && !localStorage.getItem(saveKey)"""), (n,ev('shift.exercise'))
    print('F2, sept missions, prises, étages, machine, inventaire et assemblage OK')
    ev("""()=>{
      for(const [speed,turn] of [['z','d'],['s','q']]) {
        launch(false,null,driverView,null,2)
        rescuePick()
        for(let i=0;i<3;i++) {
          steerFor(25,'q');run(22);steerFor(25,'d');run(45)
        }
        check(!broken && cargo.damage===.52,'Corrections à l’arrêt')
        steerFor(90,speed);steerFor(146,speed,turn)
        check(Math.abs(velocity)>3 && Math.abs(omega)>1 && cargo.damage<.8,'Virage en mouvement '+speed)
        run(200)
        check(!broken && !cargo.lost && cargo.damage===.52,'Freinage et récupération '+speed)
      }
    }""")
    print('Verrerie accidentée, corrections, virage en marche avant et en marche arrière OK')
    ev("""()=>{
      launch(false,null,driverView,null,2)
      const p=pallets[0],site=handling.plan(shift.exercise).from[0]
      x=p.x+1.84;z=p.z;heading=Math.PI
      handle();run(140)
      check(cargo===p,'Reprise après accident')
      steerFor(340,'z')
      check(cargo.hit && cargo.wear>0 && !cargo.lost && !broken && cargo.damage===.52,
        'Un choc frontal abîme la verrerie sans faire sauter les sangles')
      const loss=cargo.wear
      steerFor(90,'z')
      check(cargo.wear===loss,'Poussée continue sans second choc')
      for(let i=0;i<10 && !cargo.lost;i++) {
        steerFor(130,'s');run(95);steerFor(230,'z')
      }
      check(cargo.lost && !parcelHealth.points(p) && broken===1,'Casse après plusieurs chocs')
      check(!step() && shift.exercise.missing===1,'Attente de dégagement')
      handle();run(760);park()
      check(!cargo && step() && !step() && p.active && p.x===site.x && p.bill.ref==='M01' && !p.wear,'Remplacement')
      const d=exits[0]
      transfer(0,{...d,tier:0,a:0})
      dispatch(15)
      check(p.active && !p.outbound && !p.shipped && !d.load && !delivered,'Quai interdit')
      launch(false)
      check(!shift.exercise && inlets.every(d=>d.load) && !pallets.some(handling.taskLoad),'Retour au service libre')
    }""")
    assert not errors, errors
    print('Casse, remplacement unique, refus au quai et sortie du mode essai OK')
    ev("""()=>{
      lanRole='host'
      lanHostId='a356ab90-be23-4321-8000-772d951a0111'
      lanConnectionId='a356ab90-be23-4321-8000-772d951a0222'
      lanConnected=true
      launch(false,null,driverView,null,2)
      Object.assign(lanPeer,{x,z,heading})
      park()
      lanHeld=['z'];run(82);lanHeld=[];run(95)
      lanActions.push(0);run(140)
      check(lanPeer.cargo?.bill.incident,'Prise par le partenaire')
      lanHeld=['q'];run(316);lanHeld=[];run(55)
      check(!broken && lanPeer.cargo.damage===.52,'Pivot du partenaire')
      lanHeld=['z','d'];run(95);lanHeld=[];run(140)
      check(!broken && !lanPeer.cargo.lost && !shift.exercise.missing,'Virage du partenaire')
    }""")
    assert not errors, errors
    print('Verrerie accidentée portée par l’invité en LAN OK')
    browser.close()
