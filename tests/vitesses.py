"""Vitesse réelle, commandes du pupitre et persistance du rapport avant."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    page.goto(url)
    assert not errors, errors
    page.evaluate("""()=>{
      renderer.render=()=>{}
      launch(false)
      unload(5)
      window.check=(ok,name)=>{if(!ok) throw Error(yard.current()+' · '+name)}
      window.near=(a,b)=>Math.abs(a-b)<.00001
      window.scrollGear=(deltaY,extra={})=>viewport.dispatchEvent(
        new WheelEvent('wheel',{deltaY,...extra,bubbles:true,cancelable:true}))
      window.selectVehicle=id=>{
        const s=yard.wire()
        s.parked=[]
        s.active[0]=id
        yard.sync(s)
        fork.base=lift=liftSpeed=0
        fork.carry=false
      }
      window.startLine=(at=-9)=>{
        x=at;z=4;heading=velocity=omega=0
        keys.clear()
      }
      window.runMotor=(n,...held)=>{
        keys.clear()
        for(const k of held) keys.add(k)
        for(let i=0;i<n;i++) drive(physicsStep,false)
        return velocity*3.6
      }
      const updateControls=cabControls.update
      let clock=0
      cabControls.update=(...args)=>{
        args[4]=clock+=50
        updateControls(...args)
      }
      window.showControls=()=>{
        update()
        draw()
        // Inclure l'aller de la main, la manoeuvre et le retour à la direction.
        for(let i=0;dirty && i<22;i++) draw()
        check(!dirty && !cabControls.moving,'Fin des animations')
      }
      window.partNamed=name=>cabControls.node.getObjectByName(name)
    }""")
    for vehicle, first, second in [('elec', 10, 15), ('gerbeur', 11, 16), ('base', 18.09, 24),
                                   ('retract', 14, 19), ('diesel', 21, 27), ('pince', 13, 18),
                                   ('tracteur', 16, 22)]:
        page.evaluate("""([id,first,second])=>{
          selectVehicle(id)
          startLine()
          scrollGear(100);scrollGear(100)
          check(driveGear===1,'Butée basse')
          check(near(runMotor(360,'z'),first),'Première à vide '+velocity*3.6)
          startLine()
          scrollGear(-100);scrollGear(-100)
          check(driveGear===2 && !fork.base && !fork.carry,'Butée haute')
          check(near(runMotor(360,'z'),second),'Deuxième à vide '+velocity*3.6)
          const before=velocity
          scrollGear(100)
          check(velocity===before && driveGear===1,'Rétrogradage instantané')
          const dropping=runMotor(1,'z')
          check(dropping<second && dropping>first,'Décélération progressive')
          check(near(runMotor(112,'z'),first),'Retour en première')
          startLine()
          scrollGear(-100)
          check(near(runMotor(190,'shift','z'),2.7),'Précision')
          startLine(8)
          check(near(runMotor(310,'s'),-first),'Recul identique en 2')
          const lever=partNamed('Sélecteur de marche'),hydraulic=partNamed('Commande de hauteur')
          showControls()
          check(lever.rotation.z>0 && dialState.split(',')[2]==='R','Recul sur grille et écran')
          runMotor(150)
          showControls()
          check(driveGear===2 && lever.rotation.z<0 && dialState.split(',')[2]==='2','Retour automatique en 2')
          scrollGear(100)
          showControls()
          check(!lever.rotation.z && dialState.split(',')[2]==='1','Levier vertical')
          const only=id==='elec' || id==='tracteur'
          check(hydraulic.parent.visible===!only && partNamed('Poussoir fixe').visible===only,'Hauteur disponible')
          check(partNamed('Grille 2 · 1 · R').material.map.image.width>0,'Texture de grille')
        }""", [vehicle, first, second])
        print(vehicle, '·', first, '/', second, 'km/h · grille, marche arrière, précision OK')
    page.evaluate("""()=>{
      selectVehicle('base')
      startLine(0)
      showControls()
      const lever=partNamed('Commande de hauteur'),button=partNamed('Bouton rouge')
      const release=button.position.y
      handle(0)
      showControls()
      check(button.position.y<release,'Poussoir en mode porter')
      handle(1);advanceLift(physicsStep)
      showControls()
      check(liftSpeed>0 && lever.rotation.z<0,'Montée')
      for(let i=0;i<500;i++) advanceLift(physicsStep)
      showControls()
      check(!liftSpeed && !lever.rotation.z,'Retour du levier au repos')
      handle(-1);advanceLift(physicsStep)
      showControls()
      check(liftSpeed<0 && lever.rotation.z>0,'Descente')
      handle(0);showControls()
      check(button.position.y===release,'Relâchement du bouton')
      wide=1
      scrollGear(-100)
      check(driveGear===2,'Rapport en vue extérieure')
      scrollGear(100,{ctrlKey:true})
      check(driveGear===2,'Modificateur clavier')
      menu.showModal()
      scrollGear(100)
      check(driveGear===2,'Pause')
      menu.close()
      launch(true)
      check(driveGear===1,'Nouveau service')
      scrollGear(-100)
      const save=captureCareer()
      check(save.driveGear===2 && validCareer(save),'Sauvegarde du rapport')
      check(!validCareer({...save,driveGear:-1}) && !validCareer({...save,driveGear:3}),'Rapports interdits')
      launch(true,save)
      check(driveGear===2,'Reprise')
      delete save.driveGear
      check(validCareer(save),'Ancienne carrière')
      launch(true,save)
      check(driveGear===1,'Première par défaut')
    }""")
    print('Hydraulique, poussoir, vues, pause, rapport sauvegardé et anciennes carrières OK')
    page.evaluate("""()=>{
      launch(false)
      const lever=partNamed('Sélecteur de marche'),hydraulic=partNamed('Commande de hauteur')
      const button=partNamed('Bouton rouge')
      const world=(m,h)=>m.localToWorld(new THREE.Vector3(0,h,0))
      const same=(a,b,what)=>check(a.distanceTo(b)<.005,what+' · '+Math.round(a.distanceTo(b)*1000)+' mm')
      for(const sex of [0,1]) {
        uniforms.apply(uniforms.outfit(sex?18:0,false,sex))
        for(const {id} of yard.catalog) {
          selectVehicle(id)
          startLine()
          driveGear=1
          if(id==='tracteur') yard.displayTrailer.attached=false
          heading=.67
          alignForks()
          wide=sex?0:driverView
          animateWheels(1,0,0,0)
          animateControls()
          walking.prepare(16/9)
          const actor=scene.getObjectByName('Cariste 07')
          const hand=s=>world(actor.getObjectByName('gant'+s),-.331)
          const neutral=hand(1)
          const fixed=id==='elec' || id==='tracteur'
          let shifts=0,strokes=0,clicks=0
          function sample(turn) {
            const prev=[lever.rotation.z,hydraulic.rotation.z,button.position.y]
            animateWheels(1,turn,0,0)
            animateControls()
            walking.prepare(16/9)
            yard.draw(wide===driverView)
            const bar=scene.getObjectByName('Parc de véhicules')?.children
              .find(m=>m.visible && m.position.distanceTo(truck.position)<.001)?.getObjectByName('Timon électrique')?.parent
            const right=hand(1)
            const grip=s=>bar.localToWorld(new THREE.Vector3(0,.092,s*.147))
            same(hand(-1),bar?grip(-1):wheel.localToWorld(new THREE.Vector3(-.132,.097,.060)),'Main gauche')
            check(cabControls.node.visible && hand(-1).distanceTo(right)>.10,'Poste ou mains superposées')
            if(!cabControls.hand.reach) {
              if(bar) same(right,grip(1),'Retour au guidon')
              else {
                const p=wheel.worldToLocal(right.clone())
                check(Math.abs(p.z)<.005 && Math.abs(Math.hypot(p.x,p.y)-.164)<.005,'Retour sur la jante')
              }
              if(Math.abs(turn)===1) check(right.distanceTo(neutral)>.035,'Main droite immobile')
            }
            if(prev[0]!==lever.rotation.z) {
              same(right,world(lever,.15),'Passage de vitesse')
              shifts++
            }
            if(prev[1]!==hydraulic.rotation.z) {
              check(!fixed,'Levier de hauteur absent')
              same(right,world(hydraulic,.129),'Course hydraulique')
              strokes++
            }
            if(prev[2]!==button.position.y) {
              same(right,fixed?world(button,.076):world(hydraulic,.129),'Poussoir')
              clicks++
            }
            fleetVisuals.end()
          }
          for(let t=-10;t<=10;t++) sample(t/10)
          scrollGear(-100)
          for(let i=0;i<20;i++) sample(1)
          check(shifts && !cabControls.hand.reach,'Retour après passage en deuxième')
          shifts=0
          if(id==='tracteur') yard.displayTrailer.attached=true
          else handle(0)
          for(let i=0;i<36;i++) {
            if(i===7) scrollGear(100)
            if(!fixed) liftSpeed=i<18?1:i<21?-1:0
            sample(-1)
          }
          check(shifts && clicks && (fixed || strokes) && !cabControls.moving && !cabControls.hand.reach,
            'Enchaînement et retour, modèle '+sex+' · mouvements '+[shifts,clicks,strokes,cabControls.hand.reach])
        }
      }
    }""")
    print('Deux caristes, sept engins · boule, jante, guidons, leviers et poussoirs pendant les mouvements OK')
    page.evaluate("""()=>{
      launch(false)
      check(exercices.start('elec'),'Démarrage du T18 dans Y')
      // L'exercice démarre en vue de suivi. Revenir aux instruments.
      wide=driverView
      const run=n=>{for(let i=0;i<n;i++) simulate(physicsStep)}
      keys.add('z');keys.add('shift')
      for(let i=0;i<500 && x>pallets[0].x+2.04;i++) run(1)
      keys.clear();run(90)
      handle(0);run(140)
      check(cargo?.mass===740,'Prise du colis L001')
      showControls()
      check(partNamed('Bouton rouge').position.y<0,'Poussoir fixe en charge')
      keys.add('s');run(620);keys.clear();run(100)
      keys.add('z');run(160)
      const ratio=1200/(1200+740)
      check(near(velocity*3.6,10*ratio),'Première en charge')
      scrollGear(-100);run(120)
      check(cargo?.mass===740 && near(velocity*3.6,15*ratio),'Deuxième en charge')
      keys.clear()
      run(100)
      setTrialBattery(true)
      shift.energy=0
      keys.add('z');run(75)
      check(driveGear===2 && near(velocity,.65),'Batterie vide')
    }""")
    assert not errors, errors
    print('T18 en charge · L001, 740 kg, 6,19 puis 9,28 km/h, limitation à batterie vide OK')
    browser.close()
