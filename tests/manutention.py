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
    p.locator('#open-jobs').dispatch_event('click')
    assert ev("handlingView.open && document.querySelectorAll('[data-job]').length===7")
    for w,h in [(320,568),(568,320),(800,450),(1280,720)]:
        p.set_viewport_size({'width': w, 'height': h})
        assert ev("""[...document.querySelectorAll('#job-dialog,#job-list,[data-job]')]
          .every(e=>e.scrollWidth<=e.clientWidth+1)"""), (w,h)
    ev("""()=>{
      window.park=()=>{x=9;z=4;heading=-Math.PI/2;velocity=omega=0;update()}
      window.step=()=>handling.act(shift.day,readLanTruck())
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
            check(step() && j.packed && !j.done && pallets[0].mass===1080 &&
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
      launch(false,null,driverView,null,2)
      const p=pallets[0],site=handling.plan(shift.exercise).from[0]
      x=p.x-1.8*Math.cos(p.a);z=p.z-1.8*Math.sin(p.a);heading=p.a
      handle();run(140)
      check(cargo===p,'Reprise après accident')
      rupture(cargo)
      check(!step() && shift.exercise.missing===1,'Attente de dégagement')
      handle();run(760);park()
      check(!cargo && step() && !step() && p.active && p.x===site.x && p.bill.ref==='M01','Remplacement')
      const d=exits[0]
      transfer(0,{...d,tier:0,a:0})
      dispatch(15)
      check(p.active && !p.outbound && !p.shipped && !d.load && !delivered,'Quai interdit')
      launch(false)
      check(!shift.exercise && inlets.every(d=>d.load) && !pallets.some(handling.taskLoad),'Retour au service libre')
    }""")
    assert not errors, errors
    print('Casse, remplacement unique, refus au quai et sortie du mode essai OK')
    browser.close()
