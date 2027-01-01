"""Modèles de la phase 6, pivots, chargement de secours, LOD et peinture LAN."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width':960, 'height':600})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text[:500]) if m.type == 'error' else None)
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):] or 'index.html')))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    p.goto(url)
    assert p.evaluate("workshop.ready")
    assert p.evaluate("film.models==='6' && film.light==='5' && film.materials==='4' && film.name==='AgX'")
    p.evaluate('launch(false)')
    p.wait_for_function('canvas.width===canvas.clientWidth',polling=50)
    p.evaluate("""()=>{
      renderer.setSize(400,224,false)
      wide=driverView
      unload(5)
      update()
      draw()
      const check=(v,msg)=>{if(!v) throw Error(msg)}
      const find=(p,n)=>p.children.find(c=>c.userData.glb && c.name===n)
      const tips=find(forks,'tines'),column=find(mastFrame,'frame')
      check(workshop.active && tips.visible && tines.every(m=>!m.visible),'Deux paires de fourches')
      check(find(wheel,'wheel').visible && !basicLevers.visible && lcd.visible,'Poste de conduite')
      check(find(mast,'cap').visible && find(middleMast,'ram').visible,'Glissières')
      check(find(fittings.pump[0],'pump') && !fittings.pump[0].visible,'Pompe sans achat')
      const geo=tips.children[0].geometry
      check(geo instanceof THREE.BufferGeometry && geo.index && geo.attributes.uv,'GLB')
      for(const side of [-1,1]) {
        const points=[]
        const p=geo.attributes.position
        for(let i=0;i<p.count;i++) if(p.getZ(i)*side>0)
          points.push(new THREE.Vector3().fromBufferAttribute(p,i))
        const b=new THREE.Box3().setFromPoints(points)
        check(b.min.distanceTo(new THREE.Vector3(0,-.08,side*.305-.0575))<1e-5 &&
              b.max.distanceTo(new THREE.Vector3(1.36,0,side*.305+.0575))<1e-5,'Gabarit des lames')
      }
      window.rigState=()=>{
        alignTruckColliders(cab,carriage,truck,forks,mast.position.y,mastTilt)
        return JSON.stringify([world.bodies.length,carriage.position,carriage.quaternion,
          cab.shapeOffsets,carriage.shapeOffsets,shapes(rect(x,z,heading)),mast.position,middleMast.position])
      }
      for(const height of [0,clearance,tiers[1],tiers[1]+clearance,tiers[2],raised]) {
        lift=height
        mastTilt=mastTiltLimit
        sideShift=sideShiftLimit
        bend=.002
        alignForks()
        truck.updateMatrixWorld(true)
        check(tips.matrixWorld.equals(forks.matrixWorld),'Déport ou inclinaison')
        check(find(mast,'cap').matrixWorld.equals(mast.matrixWorld) &&
          find(middleMast,'ram').matrixWorld.equals(middleMast.matrixWorld),'Vérin ou traverse')
        check(1.44>middleMast.position.y+.027,'Sortie du vérin')
      }
      window.raisedState=rigState()
      window.frontPair=tips
      draw()
      check(column.children.some(m=>m.material===truckPaintSurfaces[1]),'Peinture du mât')
      check(!standardLift.some(m=>m.visible),'Mât superposé')
    }""")
    p.keyboard.press('F4')
    assert p.evaluate("""()=>{draw();return film.models==='5' && !workshop.active &&
      rigState()===raisedState && !frontPair.visible && tines.every(t=>t.visible)}""")
    p.keyboard.press('F4')
    p.evaluate("""()=>{
      draw()
      if(!frontPair.visible || rigState()!==raisedState) throw Error('Bascule des modèles')
      wide=1
      draw()
      if(frontPair.visible || !forks.getObjectByName('tinesFar').visible) throw Error('LOD générale')
      wide=0
      lanOther={...readLanTruck(),x:x+3,paint:guestTruckPaint}
      paintLanTruck(lanOther,true)
      draw()
      const g=lanModel.kit.groups
      if(!g.frame.visible || g.frameFar.visible || g.tines.parent!==lanModel.forks ||
         g.ram.parent!==lanModel.middleMast || g.levers) throw Error('Pivots LAN')
      const paint=lanModel.paintSurfaces
      if(paint[2].color.getHex()!==0x35add2 || paint[2]===truckPaintSurfaces[2] ||
        !g.frame.children.some(m=>m.material===paint[2])) throw Error('Peinture LAN')
      fade(cabSurfaces,.44)
      if(!wheel.getObjectByName('wheel').children.every(m=>m.material.opacity===.44) ||
        frontPair.children[0].material.opacity!==1 || paint[2].opacity!==1) throw Error('Transparence')
      fade(cabSurfaces,1)
      lanOther.x=x+12
      paintLanTruck(lanOther,true)
      draw()
      if(g.frame.visible || !g.frameFar.visible) throw Error('LOD LAN')
      removeLanTruck()
      lanOther=null
      reset()
      unload(5)
      x=z=heading=0
      Object.assign(pallets[0],{x:2,z:0,a:0})
      purchases.set('pump',1)
      syncEquipment()
      for(const loaded of [true,false]) {
        handle()
        for(let i=0;i<100;i++) simulate(physicsStep)
        update()
        draw()
        if((cargo===pallets[0])!==loaded || !fittings.pump[0].visible ||
           !fittings.pump[0].getObjectByName('pump').visible) throw Error('Prise ou dépose avec pompe')
      }
      if(renderer.getContext().getError()) throw Error('WebGL')
    }""")
    p.keyboard.press('F4')
    p.reload()
    assert p.evaluate("film.models==='5' && film.name==='AgX' && film.light==='5' && film.materials==='4'")
    assert not errors, errors
    # A missing or unreadable local asset must leave the complete original rig playable.
    p.route(url+'modeles/quai07.glb',lambda r:r.fulfill(body=b'invalide'))
    p.evaluate("localStorage.removeItem('quai07.display')")
    p.reload()
    assert not p.evaluate('workshop.ready')
    p.evaluate('launch(false)')
    assert p.evaluate("""()=>{renderer.setSize(320,180,false);draw();return film.models==='5' &&
      !workshop.active && tines.every(m=>m.visible) && basicLevers.visible}""")
    assert not errors, errors
    browser.close()
    print('GLB hors ligne, six hauteurs, prise, transparence, LOD, peinture LAN et repli OK')
