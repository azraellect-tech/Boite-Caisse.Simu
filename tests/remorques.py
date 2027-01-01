"""Ponts, manœuvres complètes au clavier, manifestes et départs E03 et E04."""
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
          door.position.y===0 && door.children.every(panel=>panel.visible),'Porte E03 fermée et visible')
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
      window.statusE03=()=>handling.progress(handling.current(),readLanTruck())
      window.transfer=i=>{
        const {items,dock}=statusE03(),{p,site,target}=items[i]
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
        check(!cargo && statusE03().items[i].done && !act(),'Dépose '+i+' '+[p.x,p.z])
        if(site.depth) {
          go(X()-across)
          toward(-Math.sign(tz)*Math.PI/2);go(Math.abs(Z()))
          toward(0)
        } else go(across-X())
      }
    }""")
    p.locator('#start').dispatch_event('click')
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
          const status=statusE03()
          check(status.ready && status.manifest.balanced && !broken,'Manifeste')
          const other=pallets.find(p=>!p.active)
          const before={x:other.x,z:other.z,a:other.a}
          Object.assign(other,{x:sideWall+.8,z:0,a:0,active:true})
          check(!act(),'Palette étrangère sur le pont')
          other.z=westDockZ
          check(semi.clear(semi.east),'Un autre passage ne bloque pas E03')
          Object.assign(other,before,{active:false})
          if(handling.current().id===8) {
            // Invalid positions must never authorize departure.
            const [a,b,c]=status.items.map(it=>it.p)
            check(status.manifest.mass===2840 && status.manifest.aboard===3,'Tonnage')
            ;[a.x,c.x]=[c.x,a.x]
            check(!statusE03().manifest.ordered && !act(),'Premier arrêt inaccessible')
            ;[a.x,c.x]=[c.x,a.x]
            for(const item of [a,b,c]) item.x-=1
            check(!statusE03().manifest.balanced && statusE03().count===3 && !act(),'Déséquilibre')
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
        print('E03 ·', ev('handling.definition(handling.latest()).name'), 'OK')
    for n in (7,8,9):
        p.keyboard.press('F2')
        p.locator(f'[data-job="{n}"]').dispatch_event('click')
        p.locator('[data-bay="E04"]').dispatch_event('click')
        p.locator('#job-start').dispatch_event('click')
        ev("""()=>{
          const d=semi.west,j=handling.current()
          check(j.dock==='E04' && westDock.vehicle.visible && !manualDock.vehicle.visible,'Choix E04')
          check(act(),'Déployer à E04')
          run(255)
          check(!semi.open(semi.east) && semi.open(d) && !outside(rect(d.x,d.z,0,.2,.2)) &&
            outside(rect(d.x,d.z+1.1,0,.2,.2)) && outside(rect(d.x-14.5,d.z,0,.2,.2)),'Parois E04')
          for(let i=0;i<handling.size(j);i++) transfer(i)
          check(statusE03().ready && act(),'Expédier à E04')
          run(610)
          check(j.done && !semi.active() && westDock.site.visible && !westDock.vehicle.visible &&
            westDock.door.children.every(panel=>panel.visible) && westDock.plate.rotation.x>1.5,'Porte E04')
        }""")
        print('E04 ·', ev('handling.definition(handling.latest()).name'), 'OK')
    p.keyboard.press('F2')
    p.locator('[data-job="10"]').dispatch_event('click')
    p.locator('#job-start').dispatch_event('click')
    ev("""()=>{
      const j=handling.current()
      check(j.ramp===-1 && j.ramp2===-1 && act(),'Deux tournées')
      run(250)
      check(!semi.open(semi.west) && semi.open(semi.east),'E04 fermé')
      const east={x,z,heading}
      x=-3.5;z=semi.west.z;heading=Math.PI
      check(act(),'Ouvrir E04 séparément')
      run(250)
      check(semi.docks.every(semi.open),'Deux ponts')
      transfer(0);transfer(1)
      const extra=statusE03().allItems[0].p,origin={x:extra.x,z:extra.z}
      Object.assign(extra,{x:semi.west.x-1.4,z:semi.west.z})
      check(!act(),'Palette E03 dans E04')
      Object.assign(extra,origin)
      check(act(),'E04 part en premier')
      run(620)
      check(!j.done && semi.open(semi.east) && !westDock.vehicle.visible &&
        pallets.filter(handling.taskLoad).length===2,'E03 reste ouvert')
      ;({x,z,heading}=east)
      transfer(0);transfer(1)
      check(act(),'Départ du second camion')
      run(625)
      check(j.done && !semi.active() && !pallets.some(handling.taskLoad),'Deux départs')
    }""")
    print('Deux tournées, contrôle des palettes et départ de E04 avant E03 OK')
    for dock in ('E03','E04'):
        for n in (7,8,9):
            p.keyboard.press('F2')
            p.locator(f'[data-job="{n}"]').dispatch_event('click')
            p.locator(f'[data-bay="{dock}"]').dispatch_event('click')
            p.locator('#semi-gear').select_option('1')
            p.locator('#job-start').dispatch_event('click')
            ev("""()=>{
              const j=handling.current(),d=semi.primary(j),rig=d===semi.east?manualDock:westDock
              const pad=semi.pad(d),field=semi.feedKey(d),status=()=>handling.progress(j,readLanTruck())
              check(semi.powered(j,d) && act(),'Tapis proposé')
              x=d.side*9
              run(245)
              check(semi.open(d) && rig.feed.visible && outside(rect(d.x,d.z,0,.2,.2)),'Interdire le chariot')
              for(const {p,site,target,i} of status().items) {
                if(!site.depth) {
                  if(i===0) {
                    x=site.x-4.1*d.side;z=site.z;heading=site.a
                    go(2.21);handle();run(155)
                    check(cargo===p,'Prise pour chargement au tapis')
                    go(d.side*(pad.x-x)-cargo.u)
                    handle();run(155)
                    check(!cargo && semi.onPad(p,d) && !j[field],'Fourches sur le tapis')
                    go(-3.85)
                  } else {
                    Object.assign(p,{x:pad.x,z:pad.z})
                    stepFrame(16)
                    check(j[field]===i+1,'Redémarrage du tapis à l’arrêt')
                  }
                  run(20)
                  check(j[field]===i+1 && !act(),'Chargement en cours')
                }
                const event=activeEvent,before=p.x
                try {
                  activeEvent=name=>name==='outage'
                  run(24)
                  check(p.x===before,'Coupure du tapis')
                } finally {activeEvent=event}
                run(710)
                if(site.depth) {
                  check(semi.onPad(p,d) && !j[field],'Déchargement automatique')
                  Object.assign(p,{x:target.x,z:target.z})
                }
                check(status().items[i].done && !j[field],'Transfert '+i)
              }
              check(status().ready && act(),'Départ équipé')
              run(625)
              check(j.done && !semi.active() && !pallets.some(handling.taskLoad) &&
                !rig.feed.visible && rig.door.children.every(panel=>panel.visible),'Fin du chargement')
            }""")
            print(dock, '· tapis ·', ev('handling.definition(handling.latest()).name'), 'OK')
    p.keyboard.press('F2')
    p.locator('[data-job="10"]').dispatch_event('click')
    p.locator('#semi-gear').select_option('3')
    p.locator('#job-start').dispatch_event('click')
    ev("""()=>{
      const j=handling.current()
      check(j.drive===3 && act(),'Deux camions équipés')
      x=-9;z=semi.west.z;heading=Math.PI
      check(act(),'Ouverture du deuxième quai')
      run(260)
      const load=(i,d)=>{
        const pad=semi.pad(d)
        Object.assign(handling.unit(i),{x:pad.x,z:pad.z})
      }
      load(1,semi.east)
      load(2,semi.west)
      stepFrame(16)
      check(!j.feed && j.feed2===3,'Une erreur de séquence à E03 ne bloque pas E04')
      const site=semi.plan(j).from[1]
      Object.assign(handling.unit(1),{x:site.x,z:site.z})
      load(0,semi.east)
      run(60)
      check(j.feed===1 && j.feed2===3,'Tapis simultanés')
      run(620)
      load(1,semi.east)
      load(3,semi.west)
      run(360)
      check(semi.docks.every(d=>handling.progress(j,readLanTruck(),d).ready),'Deux chargements équilibrés')
      check(act(),'Départ équipé à E04')
      x=9;z=heading=0
      check(act(),'Départ équipé à E03')
      run(610)
      check(j.done && !semi.active() && !pallets.some(handling.taskLoad),'Fin des deux tapis')
    }""")
    print('Deux tapis simultanés et refus d’une palette hors séquence OK')
    ev("""()=>{
      for(const d of semi.docks) {
        launch(false,null,driverView,null,{id:8,dock:d.id})
        const j=handling.current()
        check(act(),'Ouvrir '+d.id)
        run(245)
        // Manifeste complet. BC1 appartient au contrat Y, même si sa
        // référence interne négative ressemble à celles des missions F2.
        semi.plan(j).to.forEach(({x,z,a},i)=>Object.assign(handling.unit(i),{x,z,a}))
        check(statusE03().ready && cour.order('conteneur').ok,'Manifeste et contrat de cour')
        for(let n=0;n<7200 && (cour.state.job.phase!=='quai' || cour.state.imports.trip);n++) cour.step(1/30)
        const bc=pallets.find(contratsCour.is)
        check(bc && !cour.state.imports.trip,'Arrivée de BC1 sur le Side Loader')
        x=d.side*12.8;z=d.z;heading=d.side>0?0:Math.PI
        for(const depth of [.42,1.10,1.82]) {
          Object.assign(bc,{x:d.x+d.side*depth,z:d.z,a:heading})
          check(!semi.clear(d,j) && !act() && semi.open(d),'Départ avec BC1 à '+depth+' m · '+d.id)
        }
        go(d.side*(bc.x-x)-1.89)
        handle();run(155)
        check(cargo===bc,'Reprise de la bobine '+d.id)
        go(-5.2)
        handle();run(155)
        go(-2.2)
        check(!cargo && act(),'Départ après retrait de BC1')
        const clearX=bc.x
        bc.x=d.x+d.side*.42
        run(245)
        check(!j.done && semi.open(d),'Réouverture si le seuil est réoccupé')
        bc.x=clearX
        check(act(),'Départ après réouverture')
        run(610)
        check(j.done && bc.active && !outside(footprint(bc)),'BC1 disponible après départ')
      }
    }""")
    print('E03 et E04 · refus de BC1 étrangère, reprise et contrôle avant départ OK')
    ev("""()=>{
      for(const d of semi.docks) {
        launch(false,null,driverView,null,{id:7,dock:d.id,drive:semi.bit(d)})
        const j=handling.current(),p=handling.unit(0),start=p.x,field=semi.feedKey(d)
        const garage=yard.wire(),occupied=yard.wire()
        const stop={x:d.x-d.side*3.10,z:d.z,heading:d.side>0?0:Math.PI}
        const audible=()=>{
          const channels=[]
          semi.sound(channels)
          return channels.some(c=>c[0]===d.id+'-transfer')
        }
        x=d.side*10;z=d.z;heading=stop.heading
        check(act(),'Décharger au tapis '+d.id)
        // Garer chaque véhicule à tour de rôle dans la zone de dépose.
        for(const vehicle of [...occupied.parked,occupied.trailer]) {
          const original={...vehicle}
          Object.assign(vehicle,stop)
          yard.restore(occupied)
          run(semi.open(d)?3:255)
          check(semi.open(d) && !j[field] && p.x===start,'Tapis occupé par '+(vehicle.id||'remorque'))
          Object.assign(vehicle,original)
        }
        yard.restore(garage)
        run(48)
        check(j[field]===1 && p.x!==start && audible(),'Reprise au dégagement')
        const interrupted=p.x
        Object.assign(occupied.trailer,stop)
        yard.restore(occupied)
        run(120)
        check(p.x===interrupted && j[field]===1 && !audible(),'Interruption en cours de transfert')
        yard.restore(garage)
        x=stop.x
        run(12)
        check(p.x===interrupted,'Conducteur encore présent sur le tapis')
        go(-3.7)
        run(350)
        check(!j[field] && semi.onPad(p,d) && !audible(),'Retrait et fin du transfert '+d.id)
      }
    }""")
    print('E03 et E04 · parc, remorque, arrêt et reprise des tapis OK')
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
