"""Cour 17.7 · préparation hors écran, gyrophares et rattrapage des pas fixes."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 960, 'height': 540}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    p.goto(url)
    p.evaluate("""async()=>{
      const check=(test,msg)=>{if(!test) throw Error(msg)}
      await workshop.ready
      const seen=[]
      renderer.render=()=>{}
      renderer.compileAsync=async()=>{}
      renderer.initTexture=()=>{}
      launch(false)
      unload(5)
      purchases.set('forkcam',1)
      x=13;z=-12.6;heading=0
      update()
      draw()
      const fog=scene.fog
      check(film.profile==='ultra' && beam.castShadow && !beam.shadow.autoUpdate,'Ultra')
      check(!courVisuel.visible && fog.near>camera.far,'brouillard intérieur')
      const state=()=>JSON.stringify([x,z,heading,wide,lift,cour.state,shift.elapsed,
        pallets.map(p=>[p.x,p.z,p.tier,p.active]),localStorage.getItem('quai07.career')])
      const before=state()
      const paint=truckPaintSurfaces[1]
      const chassis=cabParts.find(m=>m.material===paint && m.children.some(c=>c.userData.depthPass))
      check(chassis && !halo.visible && !forkCameraEnabled,'châssis et caméra au repos')
      const children=[...chassis.children],parent=chassis.parent
      let preparedPaint=false,preparedHalo=false
      renderer.compileAsync=async(root,view,world)=>{
        if(view===forkCamera) {
          check(!renderer.getRenderTarget() && world===scene,'préparation sRGB')
          root.traverse(o=>{
            if(o.material===paint && !o.children.length) preparedPaint=true
            check(!o.isLight && o.material!==cabDepth,'lumière ou doublure dupliquée')
          })
        }
        if(root===halo) {
          const target=renderer.getRenderTarget()
          preparedHalo=view===camera && !halo.visible && target?.texture.type===THREE.HalfFloatType
        }
      }
      renderer.render=()=>{
        check(renderer.getRenderTarget() && courVisuel.visible,'rendu de chauffe hors écran')
        seen.push(renderer.getRenderTarget())
      }
      await Promise.all([courPreparation.prepare(),courPreparation.prepare()])
      const count=seen.length
      await courPreparation.prepare()
      check(count>=4 && seen.length===count,'préparation unique')
      check(preparedPaint && preparedHalo,'peinture des fourches et halo du panorama')
      check(seen[0].texture.type===THREE.HalfFloatType && seen[0].samples===film.samples &&
        seen.some(t=>t.texture.type===THREE.UnsignedByteType),'seuil HDR avec MSAA et rétros légers')
      check(chassis.parent===parent && chassis.children.length===children.length &&
        children.every((c,i)=>chassis.children[i]===c && c.parent===chassis) &&
        !halo.visible && !forkCameraEnabled,'ni déplacement des pièces ni activation des accessoires')
      check(state()===before && !courVisuel.visible && !trafic.root.visible &&
        !renderer.getRenderTarget() && !scene.overrideMaterial,'état après préparation')
      courPreparation.invalidate()
      renderer.render=()=>{throw Error('interruption')}
      let failed=false
      try { await courPreparation.prepare() } catch(e) {failed=e.message==='interruption'}
      check(failed && !courVisuel.visible && !renderer.getRenderTarget() &&
        !scene.overrideMaterial && before===state(),'annulation propre')
      renderer.render=()=>{}
      const bay=bays[0],items=pallets.slice(0,2)
      selected=null
      for(const [i,p] of items.entries()) {
        recycle(p)
        Object.assign(p,{active:true,bay,tier:1,x:bay.x+(i?.84:-.84),z:bay.z,a:0})
        assignShipment(p,shipment(p.id,p.mass,false))
      }
      update()
      const saved=()=>JSON.stringify([state(),stockCounts,groupedStock,
        items.map(p=>[p.model.visible,p.box.children[0].geometry.id,stockLevels.get(p)?.history??[]])])
      const stored=saved(),textures=new Set(),groups=new Set()
      renderer.initTexture=t=>textures.add(t)
      renderer.compileAsync=async g=>groups.add(g)
      let shadow=false,preview=false,reflected=false
      renderer.render=(world,eye)=>{
        if(world!==scene) return
        if(renderer.shadowMap.needsUpdate && secondaryRows.get(bay.row)?.group.parent===scene)
          shadow=true
        if(eye.isOrthographicCamera && stockInstances.parent===scene) {
          if(scene.overrideMaterial) reflected=mirrorInstances.parent===stockMirror
          else preview=stockInstances.visible && !!renderer.getRenderTarget()
        }
      }
      await courPreparation.prepare()
      const batch=stockBatches.get(bay)
      check(batch && batch.slots.length===2 && textures.has(batch.atlas) && groups.has(batch.main),
        'préparation des étiquettes et des pieds du lot')
      check(!stockInstances.parent && !mirrorInstances.parent && saved()===stored,
        'compteurs, modèles et distances des palettes inchangés')
      check(shadow && reflected && preview,'préparation des ombres, du reflet et du panorama')
      const untouched=()=>[batch.atlas.version,batch.label.attributes.ticketOffset.version,
        ...['pbrfeet','pbrbox','ticket','reflection'].map(k=>batch.meshes.get(k).instanceMatrix.version)].join('/')
      const distant=untouched()
      const original=projectedStockSize
      projectedStockSize=()=>94
      withStockLevels(camera,()=>check(batch.meshes.get('pbrboards').count===2 &&
        !batch.meshes.get('pbrdeck').visible,'planches intermédiaires'))
      projectedStockSize=()=>15
      withStockLevels(camera,()=>check(batch.meshes.get('pbrdeck').count===2 &&
        !batch.meshes.get('pbrboards').visible,'plateaux lointains'))
      projectedStockSize=original
      check(untouched()===distant,'seuls les plateaux de bois changent de tampon')
      const tiles=batch.current.slice(),version=batch.atlas.version
      batch.current.reverse()
      updateBayBatch(batch)
      check(batch.atlas.version===version && batch.label.attributes.ticketOffset.getX(0)>.3,
        'ordre des palettes indépendant des cases imprimées')
      batch.current=tiles
      updateBayBatch(batch)
      check(batch.atlas.version===version && batch.label.attributes.ticketOffset.getX(0)<.1,
        'retour aux étiquettes initiales')
      let interrupted=false
      try {previewStock(()=>{throw Error('interruption panorama')})}
      catch(e) {interrupted=e.message==='interruption panorama'}
      check(interrupted && !stockInstances.parent && !mirrorInstances.parent &&
        items.every(p=>p.model.visible) && !scene.overrideMaterial,'sortie du panorama')
      renderer.render=()=>{}
      cour.step(1/60)
      draw()
      check(scene.fog===fog && fog.near<100 && courVisuel.visible,'porte')
      cour.state.gate=0
      draw()
      check(scene.fog===fog && fog.near>camera.far,'retour')
      paintLanTruck({...readLanTruck(),x:7,z:-12,cargo:null},true)
      // Simuler les cartes existantes, sans solliciter le moteur logiciel.
      for(const b of [beam,lanModel.beam]) b.shadow.map=new THREE.WebGLRenderTarget(1,1)
      draw()
      for(const b of [beam,lanModel.beam]) check(b.castShadow && !b.shadow.needsUpdate,'repos')
      paintLanTruck({...readLanTruck(),x:7,z:-12,cargo:pallets[0]},true)
      draw()
      check(lanModel.beam.shadow.needsUpdate && !beam.shadow.needsUpdate,'gyrophares indépendants')
      film.fx.beacons=false
      draw()
      for(const b of [beam,lanModel.beam]) check(!b.castShadow && !b.shadow.map,'libération')
      removeLanTruck()
      launch(true)
      keys.add('z')
      let frames=0,steps=0
      const refresh=update,sim=simulate
      update=()=>{frames++;refresh()}
      simulate=dt=>{steps++;sim(dt)}
      const elapsed=shift.elapsed
      frame(last+250)
      check(frames===1 && steps===30 && shift.elapsed===elapsed+250,
        'rattrapage solo '+[frames,steps,shift.elapsed-elapsed])
      const prev=campaign.peakStock
      simulate=()=>{}
      for(const p of pallets.slice(0,2)) Object.assign(p,{active:true,bay:bays[0]})
      stepFrame(1000/60,true)
      for(const p of pallets.slice(0,2)) p.bay=null
      stepFrame(1000/60,true)
      update()
      check(campaign.peakStock>prev,'record entre deux images')
    }""")
    assert not errors, errors
    browser.close()
    print('Préparation unique et réversible, brouillard, deux gyrophares, profil et 30 pas physiques OK')
