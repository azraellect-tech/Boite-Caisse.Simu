"""Ponts, manœuvres complètes au clavier, manifestes et départs S01 et S02."""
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
        const {items,dock}=statusS01(),{p,site,target}=items[i]
        // Clear the ends of A and B before pivoting with a loaded fork.
        const across=dock===semi.west?13.65:12.1
        const X=()=>x*dock.side,Z=()=>(z-dock.z)*dock.side
        const toward=a=>pivot(a+(dock.side<0?Math.PI:0))
        const dx=site.x*dock.side,dz=(site.z-dock.z)*dock.side
        const tx=target.x*dock.side,tz=(target.z-dock.z)*dock.side
        const first=handling.definition(handling.current()).incoming===0 && i===0
        if(!site.depth && !first) {
          if(dz) {
            toward(Math.PI/2);go(dz-Z())
          }
          toward(Math.PI)
          go(X()-dx-1.89)
        } else go(dx-X()-1.89)
        handle();run(155)
        check(cargo===p && lift===fork.target && !p.lost,'Prise '+i+' '+[x,z,heading,p.x,p.z])
        if(site.depth) {
          go(across-X())
          toward(Math.sign(tz)*Math.PI/2);go(Math.abs(tz-Z()))
          toward(Math.PI);go(X()-tx-cargo.u)
        } else {
          if(!first) {
            go(X()-across)
            if(dz) {
              toward(-Math.PI/2);go(Z())
            }
            toward(0)
          }
          go(tx-X()-cargo.u)
        }
        check(!broken && cargo===p,'Transit '+i)
        handle();run(155)
        check(!cargo && statusS01().items[i].done && !act(),'Dépose '+i+' '+[p.x,p.z])
        if(site.depth) {
          go(X()-across)
          toward(-Math.sign(tz)*Math.PI/2);go(Math.abs(Z()))
          toward(0)
        } else go(across-X())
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
          other.z=sideDockZ
          check(semi.clear(semi.east),'Le passage de la navette E03 ne bloque pas S01')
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
    for n in (7,8,9):
        p.keyboard.press('F2')
        p.locator(f'[data-job="{n}"]').dispatch_event('click')
        p.locator('[data-bay="S02"]').dispatch_event('click')
        p.locator('#job-start').dispatch_event('click')
        ev("""()=>{
          const d=semi.west,j=handling.current()
          check(j.dock==='S02' && westDock.vehicle.visible && !manualDock.vehicle.visible,'Choix S02')
          check(act(),'Déployer à S02')
          run(255)
          check(!semi.open(semi.east) && semi.open(d) && !outside(rect(d.x,d.z,0,.2,.2)) &&
            outside(rect(d.x,d.z+1.1,0,.2,.2)) && outside(rect(d.x-14.5,d.z,0,.2,.2)),'Parois S02')
          for(let i=0;i<handling.size(j);i++) transfer(i)
          check(statusS01().ready && act(),'Expédier à S02')
          run(610)
          check(j.done && !semi.active() && westDock.site.visible && !westDock.vehicle.visible &&
            westDock.door.children.every(panel=>panel.visible) && westDock.plate.rotation.x>1.5,'Porte S02')
        }""")
        print('S02 ·', ev('handling.definition(handling.latest()).name'), 'OK')
    p.keyboard.press('F2')
    p.locator('[data-job="10"]').dispatch_event('click')
    p.locator('#job-start').dispatch_event('click')
    ev("""()=>{
      const j=handling.current()
      check(j.ramp===-1 && j.ramp2===-1 && act(),'Deux tournées')
      run(250)
      check(!semi.open(semi.west) && semi.open(semi.east),'S02 fermé')
      const east={x,z,heading}
      x=-3.5;z=semi.west.z;heading=Math.PI
      check(act(),'Ouvrir S02 séparément')
      run(250)
      check(semi.docks.every(semi.open),'Deux ponts')
      transfer(0);transfer(1)
      const extra=statusS01().allItems[0].p,origin={x:extra.x,z:extra.z}
      Object.assign(extra,{x:semi.west.x-1.4,z:semi.west.z})
      check(!act(),'Palette S01 dans S02')
      Object.assign(extra,origin)
      check(act(),'S02 part en premier')
      run(620)
      check(!j.done && semi.open(semi.east) && !westDock.vehicle.visible &&
        pallets.filter(handling.taskLoad).length===2,'S01 reste ouvert')
      ;({x,z,heading}=east)
      transfer(0);transfer(1)
      check(act(),'Départ du second camion')
      run(625)
      check(j.done && !semi.active() && !pallets.some(handling.taskLoad),'Deux départs')
    }""")
    print('Deux tournées, contrôle des palettes et départ de S02 avant S01 OK')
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
