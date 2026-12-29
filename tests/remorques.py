"""Pont, manœuvres complètes au clavier, contrôle du manifeste et départ à S01."""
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
    ev("""()=>{
      window.checkShut=occupied=>{
        const {site,door,plate,vehicle}=manualDock
        check(site.parent===scene && site.visible && door.parent===site && door.visible &&
          door.position.y===0 && door.children.every(panel=>panel.visible),'Porte S01 fermée et visible')
        check(plate.visible && plate.rotation.x>1.5 && vehicle.visible===occupied &&
          outside(rect(sideWall,0,0,.2,.2)),'Pont relevé et seuil fermé')
      }
      // Follow each itinerary entirely using throttle, steering, brakes and
      // hydraulics, including backing down the full length of the trailer.
      window.go=distance=>{
        const x0=x,z0=z,ratio=truckMass/(truckMass+loadMass())
        keys.add(distance>0?'z':'s')
        keys.add('shift')
        for(let i=0;i<4500 && Math.hypot(x-x0,z-z0)+velocity**2/(12*ratio)<Math.abs(distance);i++) run(1)
        keys.clear()
        run(45)
        check(Math.abs(Math.hypot(x-x0,z-z0)-Math.abs(distance))<.035 && !broken,
          'Trajet '+[x0,z0,heading,distance]+' arrêté à '+[x,z])
      }
      window.pivot=target=>{
        const gap=()=>Math.atan2(Math.sin(target-heading),Math.cos(target-heading))
        keys.add(gap()>0?'d':'q')
        keys.add('shift')
        for(let i=0;i<950 && Math.abs(gap())>omega**2/18+.0004;i++) run(1)
        keys.clear()
        run(30)
        check(Math.abs(gap())<.005 && !broken,'Pivot '+[x,z,heading,target])
      }
      window.act=()=>handling.act(handling.current()?.day,readLanTruck())
      window.statusS01=()=>handling.progress(handling.current(),readLanTruck())
      window.transfer=i=>{
        const {p,site,target}=statusS01().items[i],across=12.1
        const first=handling.current().id===8 && i===0
        if(!site.depth && !first) {
          if(site.z) {
            pivot(Math.PI/2);go(site.z-z)
          }
          pivot(Math.PI)
          go(x-site.x-1.89)
        } else go(site.x-x-1.89)
        handle();run(155)
        check(cargo===p && lift===fork.target && !p.lost,'Prise '+i+' '+[x,z,heading,p.x,p.z])
        if(site.depth) {
          go(across-x)
          pivot(Math.sign(target.z)*Math.PI/2);go(Math.abs(target.z-z))
          pivot(Math.PI);go(x-target.x-cargo.u)
        } else {
          if(!first) {
            go(x-across)
            if(site.z) {
              pivot(-Math.PI/2);go(z)
            }
            pivot(0)
          }
          go(target.x-x-cargo.u)
        }
        check(!broken && cargo===p,'Transit '+i)
        handle();run(155)
        check(!cargo && statusS01().items[i].done && !act(),'Dépose '+i+' '+[p.x,p.z])
        if(site.depth) {
          go(x-across)
          pivot(-Math.sign(target.z)*Math.PI/2);go(Math.abs(z))
          pivot(0)
        } else go(across-x)
      }
    }""")
    for n in (7,8,9):
        p.keyboard.press('F2')
        p.locator(f'[data-job="{n}"]').dispatch_event('click')
        p.locator('#job-start').dispatch_event('click')
        assert ev("""semi.active() && !semi.open() && outside(rect(sideWall,0,0,.2,.2)) &&
          !handling.progress(handling.current(),readLanTruck()).ready""")
        ev('checkShut(true)')
        p.keyboard.press('e')
        ev("""()=>{
          run(175)
          check(!act() && semi.moving() && outside(rect(sideWall,0,0,.2,.2)),'Pont en mouvement')
          run(75)
          check(semi.open() && !outside(rect(sideWall,0,0,.2,.2)) &&
            outside(rect(sideWall,1.1,0,.2,.2)) && outside(rect(sideWall+14.5,0,0,.2,.2)),'Parois')
          check(!manualDock.door.children.some(panel=>panel.visible) &&
            manualDock.plate.rotation.x===0,'Porte ouverte et pont à plat')
          check(!act(),'Manifeste incomplet')
          if(handling.current().id===7) {
            go(14.1-x)
            handle(1)
            check(rackBlocks(shapes(rect(15,0,0))), 'Mât en cours de montée')
            run(170)
            check(lift>clearance && rackBlocks(shapes(rect(15,0,0))),'Mât levé')
            handle(-1);run(180)
          }
          for(let i=0;i<handling.size(handling.current());i++) transfer(i)
          const status=statusS01()
          check(status.ready && status.manifest.balanced && !broken,'Manifeste')
          const other=pallets.find(p=>!p.active)
          const before={x:other.x,z:other.z,a:other.a}
          Object.assign(other,{x:sideWall+.8,z:0,a:0,active:true})
          check(!act(),'Palette étrangère sur le pont')
          Object.assign(other,before,{active:false})
          if(handling.current().id===8) {
            // Invalid positions must never authorize departure.
            const [a,b,c]=status.items.map(it=>it.p)
            check(status.manifest.mass===2840 && status.manifest.aboard===3,'Tonnage')
            ;[a.x,c.x]=[c.x,a.x]
            check(!statusS01().manifest.ordered && !act(),'Premier arrêt inaccessible')
            ;[a.x,c.x]=[c.x,a.x]
            for(const item of [a,b,c]) item.x-=1
            check(!statusS01().manifest.balanced && statusS01().count===3 && !act(),'Déséquilibre')
            for(const item of [a,b,c]) item.x+=1
          }
          go(18.9-x)
          handle(1);run(55)
          check(fork.base===0 && !act(),'Chariot et mât dans la semi')
          go(11.6-x)
        }""")
        p.keyboard.press('e')
        ev("""()=>{
          check(!semi.open() && semi.moving() && !act(),'Retrait du pont')
          run(245)
          check(!handling.current() && handling.latest().done && !pallets.some(handling.taskLoad),'Départ')
          checkShut(true)
          run(365)
          check(!semi.active(),'Camion parti')
          checkShut(false)
        }""")
        assert not errors, errors
        print('S01 ·', ev('handling.definition(handling.latest()).name'), 'OK')
    ev("""()=>{
      launch(false,null,driverView,null,8)
      check(act(),'Nouvelle tournée')
      run(250)
      check(semi.open(),'Réouverture')
      launch(false,null,driverView,null,0)
      checkShut(false)
    }""")
    assert not errors, errors
    browser.close()
