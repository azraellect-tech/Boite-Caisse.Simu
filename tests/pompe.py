"""Fixation de la pompe, repère d’entretien et empreintes des roues des sept engins."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 960, 'height': 640}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    p.goto(url)
    assert not errors, errors
    p.evaluate("""()=>{
      renderer.render=()=>{}
      launch(false,null,'accueil')
      lightingOption.checked=false
      const vec=()=>new THREE.Vector3()
      const check=(ok,message)=>{if(!ok) throw Error(yard.current()+' · '+heading+' · '+message)}
      const service=(p,guest=false)=>interventions.actions(p,guest).find(a=>a.id.startsWith('service-'))
      const rear=(t,back)=>({x:t.x-back*Math.cos(t.heading),z:t.z-back*Math.sin(t.heading),yaw:t.heading})
      function verify(id) {
        let model
        renderer.render=(s,c)=>{
          if(s===scene && c===walking.camera)
            model=id==='base'?truck:scene.getObjectByName('Châssis '+id)?.parent
        }
        update()
        draw()
        check(model?.visible,'châssis absent')
        model.updateWorldMatrix(true,true)
        const box=scene.getObjectByName('Contrôle hydraulique')
        const t={x,z,heading}
        if(id==='tracteur') {
          check(!box.visible && !service(rear(t,2)),'pompe sur le tracteur')
        } else {
          check(box.visible,'boîtier absent')
          const centre=box.getWorldPosition(vec())
          const forward=new THREE.Vector3(Math.cos(heading),0,Math.sin(heading))
          check(box.getWorldDirection(vec()).dot(forward)<-.999,'boîtier retourné')
          check(Math.abs(model.worldToLocal(centre.clone()).z)<.001,'boîtier décentré')
          // Mesurer le contact avec les triangles de la carrosserie, indépendamment
          // des cotes du catalogue et du calcul du point de fixation.
          const shell=box.children[0]
          shell.geometry.computeBoundingBox()
          const back=shell.geometry.boundingBox.min.z
          const chassis=id==='base'?model:model.getObjectByName('Châssis '+id)
          for(const side of [-.16,0,.16]) {
            // Au-dessus du cabochon rond de l’E25, sur le plat du pare-chocs.
            const origin=shell.localToWorld(new THREE.Vector3(side,.025,back)).addScaledVector(forward,-1)
            const hit=new THREE.Raycaster(origin,forward).intersectObject(chassis,true)[0]
            const gap=hit?.distance-1
            check(gap<=.001 && gap>=-.05,'écart au pare-chocs '+gap)
          }
          const point={x:centre.x,z:centre.z,heading}
          const p=rear(point,.49),a=service(p)
          check(a?.id==='service-check' && Math.hypot(a.x-centre.x,a.z-centre.z)<.001,'cible décalée')
          check(!service({...p,yaw:heading+Math.PI}) && !service(rear(point,1.8)),'intervention hors portée')
          check(!service({...rear(point,-.3),yaw:heading+Math.PI}),'intervention depuis le côté cabine')
          interventions.exercise('pumpFault')
          for(const step of ['service-check','service-repair','service-test'])
            check(interventions.perform(step,p),step)
          check(interventions.pumpBoost()===1.05,'pression non rétablie')
          interventions.reset()
          const mount=truck.worldToLocal(centre.clone())
          lean.q=.02; nose.q=-.01
          alignForks()
          interventions.draw()
          check(box.getWorldPosition(vec()).distanceTo(truck.localToWorld(mount))<.001,'jeu en roulis')
          lean.q=nose.q=0
          truckPose={y:.75,q:[0,0,0,1]}
          interventions.draw()
          check(!box.visible && !service(p),'entretien en l’air')
          truckPose=null
          alignForks()
        }
        const wheels=id==='base'?tyres.map(t=>t.knuckle):[]
        if(id!=='base') model.traverse(o=>{if(o.name.startsWith('Roue ')) wheels.push(o)})
        check(wheels.length===4 && contactBatch.counts()[1]===4,'nombre d’empreintes')
        const marks=wheels.map((_,i)=>{
          const matrix=new THREE.Matrix4()
          contactBatch.mesh.getMatrixAt(i,matrix)
          return vec().setFromMatrixPosition(matrix)
        })
        for(const wheel of wheels) {
          const w=wheel.getWorldPosition(vec())
          check(marks.some(m=>Math.hypot(w.x-m.x,w.z-m.z)<.001),'ombre décalée')
        }
      }
      for(const {id} of yard.catalog) {
        const q=yard.position(id)
        if(!q.active) {
          const approach=offset(rect(q.x,q.z,q.heading),-.055,-1.2)
          yard.switchSeat(approach,readLanTruck(),false)
        }
        check(yard.current()===id && walking.active,'changement de véhicule')
        verify(id)
        x=2; z=3; heading=-.79
        verify(id)
        x=q.x; z=q.z; heading=q.heading
      }
      // L’hôte valide les gestes des deux joueurs. Chaque poste ne dessine
      // que son propre boîtier, même si les châssis sont de tailles opposées.
      const state=yard.wire()
      state.active=['elec','diesel']
      state.parked=state.parked.filter(p=>!state.active.includes(p.id))
      yard.sync(state)
      lanRole='host'
      x=z=heading=0
      const host=readLanTruck()
      const guest={...host,vehicle:'diesel',x:7,z:3,heading:Math.PI/2}
      lanOther=lanPeer=guest
      const p=rear(host,1.04),q=rear(guest,2.24)
      const a=service(p),b=service(q,true)
      check(a && b && !service(q) && !service(p,true),'accès croisé aux pompes')
      function localBox(action) {
        alignForks()
        interventions.draw()
        const node=scene.getObjectByName('Contrôle hydraulique')
        const v=node.getWorldPosition(vec())
        check(node.visible && Math.hypot(action.x-v.x,action.z-v.z)<.001,'cible LAN')
        paintLanTruck(lanOther)
        yard.draw(false)
        contactBatch.update(true)
        check(contactBatch.counts()[1]===8,'empreintes du duo')
        fleetVisuals.end()
      }
      localBox(a)
      check(interventions.perform('service-check',q,true) &&
        service(q,true)?.id==='service-maintain' && service(p)?.id==='service-check','entretien distinct')
      lanRole='guest'
      switchLanSlot(0)
      lanOther=lanPeer=host
      setLanTruck(guest)
      localBox(b)
    }""")
    print('Six boîtiers au contact, tracteur sans pompe, empreintes des sept véhicules et rôles LAN simulés OK')
    assert not errors, errors
    browser.close()
