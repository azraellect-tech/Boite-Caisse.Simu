"""Station mixte · plein manuel du D50 et du TR7, prix et reprise de carrière."""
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
    p.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    p.goto(url)
    assert not errors, errors
    ev = p.evaluate
    ev("""()=>{
      renderer.render=()=>{}
      window.check=(ok,what)=>{if(!ok) throw Error(what)}
      window.run=n=>{for(let i=0;i<n;i++) simulate(physicsStep);update()}
      window.walkTo=(u,v)=>{
        const p=walking.state
        keys.add('walk:z')
        for(let i=0;i<500;i++) {
          const dx=u-p.x,dz=v-p.z
          if(Math.hypot(dx,dz)<.016) break
          check(i<499,'Passage bloqué '+[p.x,p.z,u,v])
          p.yaw=Math.atan2(dz,dx)
          simulate(physicsStep)
        }
        keys.clear()
        run(22)
      }
      window.hook=()=>walkTo(sideWall-1.42,fuelZ-.55)
      window.tank=()=>walkTo(x+1.5,z+recharge.port().x)
      window.performFuel=id=>{
        viewport.dispatchEvent(new MouseEvent('mousedown',{button:2,bubbles:true,cancelable:true}))
        check(floorWork.motion(false)?.id===id,'Action attendue '+id+' · '+JSON.stringify(recharge.actions(walking.state)))
      }
      window.reloadFuel=()=>{
        const s=parseCareer(JSON.stringify(captureCareer()))
        check(s,'Sauvegarde invalide '+JSON.stringify(recharge.save()))
        launch(true,s)
      }
      window.originalStatement=statement
      statement=day=>{const a=originalStatement(day);return {...a,cash:a.cash+10000}}
      window.prepare=id=>{
        launch(true)
        for(const v of yard.catalog.slice(1)) {
          check(yard.action(v.id,'buy').ok,'Achat '+v.id)
          if(v.id===id) break
        }
        const q=yard.position(id)
        yard.switchSeat(offset(rect(q.x,q.z,q.heading),-.055,-1.2),readLanTruck(),false)
        check(yard.current()===id,'Engin demandé '+id)
        x=chargeX-.55;z=chargeZ;heading=Math.PI/2;shift.energy=32
        const s=yard.wire()
        s.wear[id]=28
        yard.sync(s)
        update()
        check(validCareer(captureCareer()),'Carrière initiale')
      }
    }""")
    for vehicle in ['diesel', 'tracteur']:
        ev('id=>prepare(id)', vehicle)
        p.keyboard.press('x')
        ev("""()=>{
          run(168)
          check(walking.active,'Descente')
          hook()
          check(!passages.free(sideWall-.51,fuelZ),'Collision à pied')
          check(!recharge.perform('plug-take',walking.state),'Fiche sur thermique')
          const q=recharge.actions(walking.state)[0]
          check(q.id==='fuel-take' && !q.disabled,'Accès pompe')
          window.before=statement(shift.day).cash
          performFuel('fuel-take')
          run(98)
          check(recharge.fueling(false) && !recharge.fueling(true),'Exclusivité')
          check(!recharge.valid({...recharge.wire(),state:'held'}),'Deux outils sur le même joueur')
          check(floorWork.pose(false).fuel,'Pistolet en main')
          check(!floorWork.equip(false,'scanner'),'Changement d’outil')
          check(!recharge.inRange(sideWall-8,fuelZ),'Longueur du flexible')
          reloadFuel()
          check(recharge.fueling(false),'Reprise en main')
          tank()
          check(!recharge.perform('fuel-take',walking.state),'Prise à distance')
          performFuel('fuel-fill')
          run(155)
          const status=recharge.fuelStatus()
          check(status.state==='filling' && status.percent>32 && status.percent<100 && status.seconds>0,'Afficheur')
          check(shift.energy===32 && statement(shift.day).cash===before,'Paiement anticipé')
          walking.state.x+=.22
          run(5)
          check(!floorWork.motion(false) && shift.energy===32 && statement(shift.day).cash===before,'Plein interrompu')
          tank()
          performFuel('fuel-fill')
          run(42)
          const schedule=operationsEvent
          operationsEvent=()=>({...operatingEvents.find(e=>e.id==='outage'),at:0,until:120})
          check(activeEvent('outage'),'Coupure en carrière')
          run(5)
          check(!floorWork.motion(false) && shift.energy===32 && statement(shift.day).cash===before,'Coupure sans frais')
          check(!recharge.perform('fuel-fill',walking.state),'Pompe hors tension')
          operationsEvent=schedule
          performFuel('fuel-fill')
          run(710)
          check(shift.energy===100 && yard.position(yard.current()).wear===28,'Plein sans réparation')
          check(statement(shift.day).cash===before-43 && yard.cost(yard.current())===13,'Prix du plein')
          check(!recharge.perform('fuel-fill',walking.state),'Double paiement')
          check(yard.wire().ledger.filter(e=>e.type==='fuel').length===1,'Journal')
          reloadFuel()
          check(recharge.fueling(false) && shift.energy===100 && statement(shift.day).cash===before-43,'Reprise après plein')
          hook()
          performFuel('fuel-return')
          run(100)
          check(!recharge.held(false) && !recharge.save(),'Retour au support')
          check(validCareer(captureCareer()),'Reprise de la carrière')
        }""")
        print(vehicle, '· accès, clic droit, interruption, plein, prix et sauvegardes OK')
    ev("""()=>{
      prepare('diesel')
      const at={x:sideWall-1.42,z:fuelZ-.55}
      check(!recharge.validSave({recharge:{state:'held',guest:false},pedestrian:at,yard:yard.wire()}),'Fiche sur diesel')
      check(recharge.perform('fuel-take',at),'Prise diesel')
      recharge.drop(false)
      check(!recharge.held(false),'Chute')
      x=2
      check(!recharge.perform('fuel-take',at),'Stationnement hors zone')
      x=chargeX-.55
      const old=statement
      statement=()=>({cash:0})
      check(!recharge.perform('fuel-take',at),'Solde insuffisant')
      statement=old
      launch(false)
      setTrialBattery(true)
      check(!recharge.perform('fuel-take',at),'Gazole sur électrique')
      check(!recharge.validSave({recharge:{state:'free',guest:false,nozzle:false},pedestrian:at,yard:yard.wire()}),'Trappe incompatible')
    }""")
    assert not errors, errors
    print('Approvisionnement incompatible, sortie de zone, chute et trésorerie OK')
    browser.close()
