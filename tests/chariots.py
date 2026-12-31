"""Simulate both drivers on the authoritative host, one 120 Hz tick at a time."""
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
    p.add_init_script('window.requestAnimationFrame=()=>0')
    p.goto(url)
    p.evaluate('launch(false)')
    results = p.evaluate("""()=>{
      function check(ok,msg) {if(!ok) throw Error(msg)}
      function run(n) {for(let j=0;j<n;j++) simulate(physicsStep)}
      function start(dx,dz=0,a=0) {
        lanPhysics.reset()
        lanRole='host'
        lanHeld=[]
        keys.clear()
        lanActions.length=0
        x=z=heading=velocity=omega=steeringInput=lift=liftSpeed=bend=mastTilt=sideShift=0
        fork.base=0
        fork.carry=false
        cargo=null
        for(const axis of axes) axis.q=axis.v=0
        lanPeer=lanOther={...readLanTruck(),x:dx,z:dz,heading:a}
        paintLanTruck(lanPeer)
        update()
      }
      const speeds=[.75,2,5]
      const distances=speeds.map(speed=>{
        start(4.8,0,Math.PI)
        velocity=speed
        run(1)
        check(velocity>0 && velocity<speed && lanPeer.velocity<0,'arrêt ou absence de transfert')
        check(Math.abs(velocity-lanPeer.velocity-(speed-.05))<1e-6,'impulsion longitudinale')
        run(55)
        return lanPeer.x-4.8
      })
      check(distances[0]>.01 && distances[0]<distances[1] && distances[1]<distances[2],'vitesse du choc')
      start(4.8,0,Math.PI)
      lanHeld=['z']
      keys.add('z')
      velocity=lanPeer.velocity=5
      run(1)
      check(velocity<0 && lanPeer.velocity<0,'rebond de face')
      check(Math.abs(x+lanPeer.x-4.8)<1e-6,'symétrie hôte/invité')
      start(3.11,-.4,Math.PI/2)
      velocity=5
      run(48)
      check(lanPeer.x>3.5 && Math.abs(lanPeer.heading-Math.PI/2)>.04,'choc latéral excentré')
      start(4.8,0,Math.PI)
      keys.add('z')
      run(350)
      check(lanPeer.x>7 && lanPeer.x-x>=4.799,'poussée continue')
      run(600)
      check(!opposingTruck().all.some(outside) && lanPeer.x-x>=4.799,'chariot poussé hors du dépôt')
      keys.clear()
      keys.add('s')
      run(130)
      check(lanPeer.x-x>5,'dégagement contre un mur')

      // Cross at a different level, slide down onto the other steel and
      // reverse cleanly. Offset blades must also interleave at equal height.
      start(4.84,0,Math.PI)
      fork.carry=true
      lift=clearance
      keys.add('shift'); keys.add('z')
      run(150)
      keys.clear()
      run(30)
      check(x>.8 && lanPeer.x===4.84,'croisement en hauteur')
      handle(0,false)
      run(70)
      check(lift>=.08 && lift<.1 && lanPeer.x===4.84,'butée verticale des lames')
      keys.add('s');run(150)
      check(!lift && !lanPeer.truckPose,'retrait des lames')
      start(4.84,.18,Math.PI)
      keys.add('shift'); keys.add('z')
      run(150)
      check(x>.8 && lanPeer.x===4.84,'espace entre les deux lames')

      // Enter sideways, between the axles, using the normal controls.
      start(3.2,.05,Math.PI/2)
      keys.add('shift');keys.add('z')
      run(215)
      keys.clear()
      run(50)
      check(lanPeer.x===3.2 && lanPhysics.hint(readLanTruck(),lanPeer).includes('Espace'),'passage sous la caisse')
      handle(0,false)
      run(75)
      const gap=lanPeer.x-x
      check(carryingTruck && lanPeer.truckPose?.phase==='carried' && !canSkip(),'prise')
      check(Math.abs(lanModel.truck.position.y+ .20-lift-.19)<1e-6,'hauteur réelle des appuis')
      const spin=lanPeer.spins[0]
      lanHeld=['z','q']
      lanActions.push(1)
      keys.add('z');keys.add('shift')
      run(155)
      check(lanPeer.velocity>3 && lanPeer.steeringInput===-1 && lanPeer.spins[0]!==spin,'roues en l’air')
      check(lanPeer.lift===tiers[1] && lanPeer.heading===Math.PI/2 && Math.abs(lanPeer.x-x-gap)<1e-6,'indépendance du mât')
      keys.clear()
      lanHeld=[]
      lanActions.push(-1)
      run(185)
      check(!lanPeer.lift && !lanPeer.velocity,'descente des fourches en l’air')
      const end=lanPeer.x
      handle(0,false)
      run(75)
      check(!lanPeer.truckPose && !carryingTruck && Math.abs(end-lanPeer.x)<.001,'dépose sans téléportation')
      keys.add('s')
      run(140)
      check(lanPeer.x===end && lanPeer.x-x>3.5,'retrait sous le châssis')

      start(2,.05,Math.PI/2)
      handle(0,false);run(70)
      keys.add('d');keys.add('shift');keys.add('z');run(150)
      check(heading>.4 && Math.abs(lanPeer.heading-heading-Math.PI/2)<.001 &&
        Math.abs(Math.hypot(lanPeer.x-x,lanPeer.z-z)-2)<.01,'suivi en virage')
      keys.clear()
      handle(1,false);handle(1,false)
      lanActions.push(1,1)
      run(510)
      check(lanPeer.truckPose?.phase==='carried' && lanPeer.lift>2 &&
        lanPeer.truckPose.y+2.27+lanPeer.lift-1.44<=7.5,'butée sous les poutres du plafond')
      lanActions.push(-1,-1)
      run(350)
      check(!lanPeer.lift && lift===raised,'dégagement des mâts')

      // Lowering the carried mast must not release its own load in mid-air.
      start(2,.05,Math.PI/2)
      const box=pallets[2]
      Object.assign(box,{active:true,x:2,z:1.75,a:Math.PI/2,tier:0})
      lanActions.push(0)
      run(90)
      check(lanPeer.cargo===box,'prise du colis par le partenaire')
      handle(0,false);handle(1,false);run(220)
      lanActions.push(0);run(100)
      check(lanPeer.truckPose?.y>1.8 && lanPeer.cargo===box && lanPeer.lift===slack,'colis lâché dans le vide')
      handle(-1,false);handle(0,false);run(280)
      check(!lanPeer.cargo && !lanPeer.truckPose && box.active && !box.loose && !box.damage,'dépose chariot chargé')
      recycle(box)

      // Approach between the wheels from either side. An unloaded test or a
      // short hold alone misses the delayed overturning of the heavier loads.
      const originalMass=box.mass
      for(const [mass,reach] of [[740,2.1],[850,1.79],[940,1.79],[940,2],[1020,1.79],[1300,1.79],[1300,2.2]]) {
        for(const swap of [false,true]) {
          const sign=swap?-1:1
          start(3.2,sign*.05,sign*Math.PI/2)
          Object.assign(box,{active:true,x:3.2,z:sign*(.05+reach),a:lanPeer.heading,tier:0,mass})
          if(swap) {
            setLanTruck(lanPeer)
            Object.assign(lanPeer,{x:0,z:0,heading:0})
          }
          const carrier=()=>swap?lanPeer:readLanTruck(),rider=()=>swap?readLanTruck():lanPeer
          const control=(guest,action)=>guest?lanActions.push(action):handle(action,false)
          const drive=on=>{
            if(swap) lanHeld=on?['shift','z']:[]
            else if(on) {keys.add('shift');keys.add('z')}
            else keys.clear()
          }
          control(!swap,0)
          run(120)
          check(rider().cargo===box,'prise de la palette '+mass)
          drive(true);run(215);drive(false);run(60)
          check(lanPhysics.hint(carrier(),rider()).includes('Espace'),'guide chariot chargé '+mass)
          control(swap,0)
          run(720)
          check(rider().truckPose?.phase==='carried' && rider().cargo===box,'basculement à l’arrêt '+mass)
          const origin=rider().x
          drive(true);run(175);drive(false);run(80)
          check(rider().x>origin+.8 && rider().cargo===box && carrier().carryingTruck,'trajet chargé '+mass)
          control(!swap,1);run(300)
          update()
          check(rider().lift===tiers[1]+clearance && box.model.position.y>tiers[1]+.2,'levée en l’air '+mass)
          control(!swap,-1);run(215)
          control(swap,0);run(120)
          check(!rider().truckPose && !carrier().carryingTruck && rider().cargo===box &&
            !box.loose && !box.lost && !box.damage,'colis perdu en reposant le chariot '+mass)
          control(!swap,0);run(80)
          check(!rider().cargo && box.active && !box.loose,'dépose volontaire du colis '+mass)
          recycle(box)
        }
      }

      // A load does not clamp the partner onto the fork tips.
      start(2.61,.05,Math.PI/2)
      Object.assign(box,{active:true,x:2.61,z:1.84,a:lanPeer.heading,tier:0,mass:1300})
      lanActions.push(0);run(100)
      check(lanPeer.cargo===box && lanPhysics.hint(readLanTruck(),lanPeer).includes('instable'),'alerte prise courte chargée')
      handle(0,false);run(115)
      check(lanPhysics.falling() && !lanPeer.cargo && box.loose,'chute séparée de la charge')
      run(500)
      check(!lanPeer.truckPose && !carryingTruck && !lanPhysics.busy(),'redressement chariot chargé')
      recycle(box)
      box.mass=originalMass

      // A low obstacle stops the descent, but not withdrawal.
      start(2,.05,Math.PI/2)
      handle(0,false);handle(1,false);run(230)
      Object.assign(box,{active:true,x:2.6,z:1.69,a:0,tier:0})
      handle(-1,false);handle(0,false);run(250)
      check(lanPeer.truckPose?.y>=ground+palletHeight,'traversée du stock')
      keys.add('s');keys.add('shift');run(440)
      check(!lanPeer.truckPose && !carryingTruck && box.x===2.6 && !box.damage,'retrait au-dessus du stock')
      recycle(box)

      // A single tine and a shallow grip tip about different edges.
      const count=world.bodies.length
      for(const [u,v,a,near] of [[2.43,.57,0],[3.17,0,0],[2.43,.57,0,'wall'],
                                 [2.61,0,Math.PI/2],[2.43,-.57,0,'rack']]) {
        start(u,v,a)
        if(near==='wall') {x=sideWall-6;lanPeer.x=x+u}
        if(near==='rack') {z=rows[0].z+halfDepth+.75-v;lanPeer.z=z+v}
        handle(0,false);handle(1,false)
        const stages=new Set()
        let min=1
        for(let i=0;i<580;i++) {
          run(1)
          const state=lanPeer.truckPose
          if(!state) continue
          stages.add(state.phase)
          check(validLanTruck(networkTruck(lanPeer),pallets.length),'pose réseau invalide')
          const up=new THREE.Vector3(0,1,0).applyQuaternion(lanModel.truck.quaternion)
          min=Math.min(min,up.y)
        }
        check(stages.size===3 && min<.96,'basculement, chute et redressement')
        check(!lanPeer.truckPose && !carryingTruck && !lanPhysics.busy(),'pas de reprise')
        check(world.bodies.length===count && lanModel.colliders.cab.collisionFilterMask===-1,'corps résiduel')
        check(!opposingTruck().all.some(outside) && !inRack(opposingTruck().chassis),'retombée hors du dépôt')
        check(!opposingTruck().all.some(b=>shapes(rect(x,z,heading)).all.some(p=>overlaps(b,p))),
          'redressement sous le porteur')
        const bx=lanPeer.x,bz=lanPeer.z
        lanHeld=['s'];run(40)
        if(Math.hypot(lanPeer.x-bx,lanPeer.z-bz)<.05) {lanHeld=['z'];run(70)}
        check(Math.hypot(lanPeer.x-bx,lanPeer.z-bz)>.05,'chariot coincé après chute')
      }
      start(2.43,.57)
      handle(0,false);handle(1,false);run(90)
      check(lanPhysics.falling(),'chute avant déconnexion')
      releaseLanPeer()
      check(!lanPeer && !truckPose && !carryingTruck && !lanPhysics.busy() &&
        world.bodies.length===count-2,'nettoyage déconnexion')

      lanHostId='a356ab90-be23-4321-8000-772d951a0111'
      launch(true)
      lanGuestId='a356ab90-be23-4321-8000-772d951a0222'
      // Start just clear of the second T18's rear wheels, then close the
      // gap in one 120 Hz tick. The E25 placement starts inside a T18.
      const t18Gap=2.91
      start(t18Gap)
      check(yard.current()==='elec' && lanPeer.vehicle==='elec','deux T18 au départ')
      z=lanPeer.z=3
      velocity=3.6
      run(1)
      check(velocity>0 && velocity<3.6 && lanPeer.velocity>0 && lanPeer.x>t18Gap &&
        Math.abs(velocity+lanPeer.velocity-3.55)<.001,'transfert d’impulsion entre T18')

      // Saving parks only the copy. A real disconnect must put the same
      // vehicle back on its wheels, no matter which player was on top.
      yard.restore() // Les deux E25 du parc historique permettent le portage en hauteur.
      for(const swap of [false,true]) {
        start(2,.05,Math.PI/2)
        if(swap) {
          setLanTruck(lanPeer)
          Object.assign(lanPeer,{x:0,z:0,heading:0})
          lanActions.push(0,1)
        } else {handle(0,false);handle(1,false)}
        run(210)
        const saved=captureCareer()
        const spot=swap?saved:saved.fleet.guest
        check((swap?truckPose:lanPeer.truckPose)?.y>1.8 && lanPhysics.busy(),'sauvegarde intrusive')
        check(validCareer(saved) && !saved.fleet.guest.truckPose && !saved.fleet.guest.carryingTruck,
          'état temporaire dans la sauvegarde')
        saved.fleet.guest.truckPose={phase:'fall',q:[0,0,0,1],y:2}
        check(!validCareer(saved),'rechargement en pleine chute')
        lanPhysics.disconnect()
        const parked=swap?readLanTruck():lanPeer
        check(!parked.truckPose && !lanPhysics.busy() && parked.x===spot.x && parked.z===spot.z,
          'position de secours incohérente')
      }

      // Real career references must keep a single owner on save. When the
      // guest leaves, only a pallet on the guest's own forks is set down.
      buySupplies([2,0,0,0,0,0,0])
      advanceClock(transit)
      unload(5)
      const freight=pallets.find(p=>p.active && p.mass===940)
      for(const swap of [false,true]) {
        start(2,.05,Math.PI/2)
        Object.assign(freight,{x:2,z:2.05,a:Math.PI/2})
        if(swap) {
          setLanTruck(lanPeer)
          Object.assign(lanPeer,{x:0,z:0,heading:0})
          handle(0,false)
        } else lanActions.push(0)
        run(120)
        if(swap) lanActions.push(0,1)
        else {handle(0,false);handle(1,false)}
        run(420)
        const saved=captureCareer()
        check(validCareer(saved) && (swap?saved.cargo:saved.fleet.guest.load)?.id===freight.id,
          'propriétaire de la palette en sauvegarde')
        check((swap?truckPose:lanPeer.truckPose)?.y>1.8 && (swap?cargo:lanPeer.cargo)===freight,
          'perte de la palette pendant la sauvegarde')
        releaseLanPeer()
        check(!truckPose && !carryingTruck && (swap?cargo===freight:resting().includes(freight)) &&
          !outcomes.size && !storageIssue && validCareer(captureCareer()),'coupure pendant le portage chargé')
      }
      return distances
    }""")
    assert not errors, errors
    print('Chocs à 0,75 / 2 / 5 m/s, déplacement après 56 pas', [round(d, 3) for d in results])
    print('Portage chargé des deux côtés, maintien 6 s, trajet, mât, dépose et chute séparée OK')
    print('Poussée, lames, portage, commandes, stock, chute, redressement, sauvegarde et déconnexion OK')
    browser.close()
