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
      cabControls.update=(...args)=>updateControls(...args,clock+=50)
      window.showControls=()=>{
        update()
        draw()
        for(let i=0;dirty && i<6;i++) draw()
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
