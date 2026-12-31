"""Four independent operators in the same warehouse. Exercise real controls and poses."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 960, 'height': 540}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(e.stack))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    p.goto(url)
    assert not errors, errors
    p.evaluate("""()=>{
      launch(false)
      lanRole='host'
      Object.assign(window,{
        check(ok,msg){if(!ok) throw Error(msg)},
        players:[0,1,2,3],
        avatars:()=>scene.children.filter(g=>g.name==='Cariste 07' && g.visible),
        ticks(n) {for(let j=0;j<n;j++){walking.step(physicsStep);floorWork.step(physicsStep)}}
      })
      ;({x,z,heading}=yard.home())
      walking.arrive()
      forGuestSlots(i=>{
        lanPeer=lanOther={...readLanTruck(),...yard.home(yard.current(i),i)}
        paintLanTruck(lanPeer)
        walking.arrive(true)
      })
      check(new Set(players.map(i=>uniforms.current(i).top[1])).size===4,'Quatre tenues distinctes')
      check(new Set(players.map(i=>walking.remoteAt(i)?.x)).size===4,'Quatre places à l’accueil')
      for(const i of players) {
        const p=walking.remoteAt(i)
        check(staffHall.near(p) && passages.free(p.x,p.z,i),'Accès casier J'+(i+1))
      }
      forGuestSlots(i=>{
        const suit=uniforms.outfit(i,false,i%2)
        uniforms.receive(uniforms.pack(suit))
        check(uniforms.current(true).body===i%2,'Morphologie')
      })
      walking.prepare(1.7)
      check(avatars().map(g=>g.userData.slot).sort().join()==='0,1,2,3','Modèles')
      for(const i of players) {
        const key=operatorKey(i)
        check(createOperator[key].look===uniforms.current(i),'Cache de tenue J'+(i+1))
        const point=passages.exit(i)
        check(point && passages.canBoard(point.x,point.z,i),'Accès cabine J'+(i+1))
        Object.assign(walking.remoteAt(i),point)
        const transfer=()=>{
          if(i) walking.receive({request:'board',view:driverView})
          else walking.toggle()
        }
        if(i) lanWithPeer(i,transfer)
        else transfer()
      }
      ticks(200)
      check(!players.some(walking.remoteAt),'Montée simultanée')
      walking.toggle()
      forGuestSlots(i=>walking.receive({request:'exit',view:i===2?0:driverView}))
      ticks(140)
      check(players.every(i=>walking.remoteAt(i)?.first===(i!==2)),'Caméras indépendantes')
    }""")
    p.evaluate("""()=>{
      // Give each operator a parallel path, then stop the middle guest alone.
      for(const i of players) Object.assign(walking.remoteAt(i),{x:-8,z:3+1.8*i,yaw:0,face:0})
      keys.add('walk:z')
      forGuestSlots(i=>walking.receive({foot:true,first:true,mask:1,yaw:0,pitch:0,tool:'jack'}))
      ticks(90)
      check(players.every(i=>walking.remoteAt(i).x>-7),'Quatre marches simultanées')
      lanWithPeer(2,()=>walking.expire())
      ticks(75)
      const stop=walking.remoteAt(2).x
      check(players.every(i=>i===2 || walking.remoteAt(i).x>stop+.5),'Expiration isolée')
      keys.clear()
      forGuestSlots(()=>walking.expire())
      ticks(60)
      floorWork.equip(false,'jack')
      floorWork.start(false,'jack-grab')
      forGuestSlots(()=>floorWork.start(true,'jack-grab'))
      ticks(120)
      const mid=floorWork.wire(true)
      check(mid.active?.length===4 && mid.active.every(r=>r?.progress>.5),'Quatre gestes')
      ticks(100)
      check(players.every(i=>jack.state(i)?.owner===i),'Quatre transpalettes')
      const w=floorWork.wire(true)
      check(!w.result && !w.results,'Aucun reçu dans le monde partagé')
      const receipts=players.map(i=>i===2?null:floorWork.forSlot(w,i))
      // J3 was temporarily skipped by the transport. Send its next full state.
      const later=floorWork.wire(true)
      receipts[2]=floorWork.forSlot(later,2)
      check(players.every(i=>!floorWork.forSlot(later,i).result),'Aucun reçu en double')
      check(receipts.every(r=>!r.results && floorWork.acceptable(r)),'Validation des états')
      check(!receipts[0].result && new Set(receipts.slice(1).map(r=>r.result.serial)).size===3,
        'Chaque invité reçoit seulement son résultat')
      const units=jack.save()
      check(jack.valid(units) && !jack.valid([units[0],units[1],units[3],units[2]]),'Propriétés des outils')
      jack.sync(null)
      jack.sync(units)
      for(const i of players) check(jack.held(i),'Restauration J'+(i+1))
      jack.draw()
      check(scene.children.filter(g=>g.name.startsWith('Transpalette ')).length===4,'Quatre modèles')
      lanWithPeer(2,()=>{
        floorWork.disconnect()
        walking.disconnect()
        uniforms.drop(2)
        removeLanTruck()
        lanPeer=lanOther=null
      })
      walking.prepare(1.7)
      check(avatars().length===3 && !walking.remoteAt(2) && !jack.held(2),'Déconnexion J3')
      check([0,1,3].every(i=>jack.held(i) && uniforms.current(i).top[0]===i),'Aucun autre joueur affecté')
      lanWithPeer(2,()=>{
        lanPeer=lanOther={...readLanTruck(),...yard.home(yard.current(2),2)}
        paintLanTruck(lanPeer)
        walking.arrive(true)
        check(!walking.remoteMoving && !walking.reply && !uniforms.code(2),'Aucune entrée héritée')
      })
      walking.prepare(1.7)
      check(avatars().length===4 && staffHall.near(walking.remoteAt(2)),'Retour J3')
      for(const i of players) {
        floorWork.release(i)
        Object.assign(walking.remoteAt(i),{x:1,z:4+.65*i})
      }
      for(const middle of [5.625,4.325])
        walking.truckHit(shapes(rect(1,middle,0)),shapes(rect(-3,middle,0)),.1)
      check(players.every(i=>walking.remoteAt(i).fall),'Quatre impacts')
      ticks(540)
      check(players.every(i=>{
        const p=walking.remoteAt(i)
        return !p.fall && passages.free(p.x,p.z,i)
      }),'Relevage sans chevauchement')
    }""")
    p.evaluate("""()=>{
      // A technician can service a shared truck and let a different driver use it.
      const id='elec',home=yard.home(id,0)
      function borrow(i) {
        const p=walking.remoteAt(i)
        Object.assign(p,{x:home.x-yard.runningGear(id).step,z:home.z+1.04})
        const reason=yard.switchSeat(p,lanTruckAt(i),i)
        check(!reason && yard.current(i)===id,'Passage du T18 à J'+(i+1)+' '+reason)
      }
      borrow(2)
      const rear=interventions.pumpTarget(2)
      const p=walking.remoteAt(2)
      Object.assign(p,{x:rear.x-.6*rear.c,z:rear.z-.6*rear.s,yaw:home.heading})
      check(interventions.perform('service-check',p,2) && interventions.perform('service-maintain',p,2),
        'Entretien du T18 par J3')
      const serviced=interventions.save()
      check(interventions.valid(serviced) && !interventions.valid({...serviced,shared:{elec:9}}),
        'Validation de la pompe')
      check(interventions.pumpBoost(2)===1.05 && interventions.pumpBoost(1)===1,'Entretien isolé')
      borrow(1)
      interventions.restore(serviced)
      check(interventions.pumpBoost(1)===1.05 && interventions.pumpBoost(2)===1,
        'T18 repris par J2 avec son entretien')
    }""")
    assert not errors, errors
    browser.close()
    print('Quatre caristes, tenues, cabines, entrées, outils, reçus privés, reconnexion et collisions validés.')
