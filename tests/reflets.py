"""Contrôler le remplacement temporaire, les exclusions et les raccourcis d'essai."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width':830,'height':512})
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):] or 'index.html')))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.goto(url)
    page.evaluate('launch(false)')
    page.wait_for_function('canvas.width===canvas.clientWidth',polling=50)
    ev=page.evaluate
    ev("""()=>{
      unload(5)
      const p=pallets[0],bay=bays[0]
      Object.assign(p,{active:true,inbound:false,x:bay.x,z:bay.z,tier:1,bay,a:.32})
      wide=1
      x=0;z=6
      update()
      draw()
      if(!lighting.enabled || !p.model.visible || stockMirror.parent) throw Error('Restauration')
      const pair=stockMirror.children[0]
      if(pair.children.length!==2 || !pair.matrix.equals(p.model.matrix) ||
         pair.children[1].material!==p.box.children[0].material) throw Error('Formes')
      if(stockLevel(2,50)!==2 || stockLevel(1,50)!==1 ||
         stockLevel(0,130)!==0 || stockLevel(1,130)!==1) throw Error('Hystérésis')
      const original=p.box.children[0].geometry
      const scale=camera.projectionMatrix.elements[5]
      for(const [pixels,level] of [[185,0],[90,1],[25,2]]) {
        camera.projectionMatrix.elements[5]=2*pixels/(canvas.height*palletWidth)
        withStockLevels(camera,()=>{
          if(stockCounts[level]<1 || stockLevels.get(p).history[wide]!==level) throw Error('Taille projetée '+pixels)
          if(level && stockLevels.get(p).legs.parent.parent!==p.model) throw Error('Pieds')
          if(!p.box.children.filter(o=>o.geometry===ticketShape && o.visible).length) throw Error('Étiquettes')
        })
        if(p.box.children[0].geometry!==original || stockLevels.get(p).frame.parent) throw Error('Retour LOD')
      }
      camera.projectionMatrix.elements[5]=scale
      function excluded() {
        if(stableStock(p)) throw Error('Charge protégée')
        const hidden=[]
        prepareStockMirror(hidden)
        if(hidden.includes(p.model)) throw Error('Détail perdu')
      }
      for(const field of ['pushed','fall','loose','lanBroken','lanLoose','lost','outbound','vx']) {
        const previous=p[field]
        p[field]=true
        excluded()
        p[field]=previous
      }
      cargo=p;excluded();cargo=null
      lanOther={cargo:p};excluded()
      lanOther={x:p.x,z:p.z};excluded();lanOther=null
      const oldX=x,oldZ=z
      x=p.x;z=p.z;excluded();x=oldX;z=oldZ
      const render=renderer.render
      renderer.render=()=>{throw Error('interruption')}
      try { draw();throw Error('interruption attendue') }
      catch(e) { if(e.message!=='interruption') throw e }
      finally {renderer.render=render;renderer.setRenderTarget(null)}
      if(!p.model.visible || stockMirror.parent || scene.overrideMaterial) throw Error('Nettoyage')
    }""")
    ev("""()=>{
      const [a,b]=pallets,bay=bays[0]
      for(const [i,p] of [a,b].entries()) {
        recycle(p)
        Object.assign(p,{active:true,bay,x:bay.x+(i?.84:-.84),z:bay.z,tier:1,a:.05})
        assignShipment(p,shipment(i+1,p.mass,false))
      }
      update()
      function check(count) {
        withStockLevels(camera,()=>{
          if(groupedStock!==count) throw Error('Effectif '+groupedStock+' attendu '+count)
          if(count && (a.model.visible || b.model.visible)) throw Error('Double rendu')
        })
        if(!a.model.visible || !b.model.visible || stockInstances.parent || mirrorInstances.parent)
          throw Error('Sortie du lot')
      }
      check(2)
      function silhouettes(n) {
        prepareSecondary()
        const {group,items}=secondaryRows.get(bay.row)
        if(items.length!==n) throw Error('Effectif secondaire')
        try {
          withSilhouettes(()=>{
            if(!group.parent || b.model.visible || (a.model.visible!==(n===1))) throw Error('Visibilité')
            throw Error('interruption')
          })
        } catch(e) {if(e.message!=='interruption') throw e}
        if(group.parent || !a.model.visible || !b.model.visible) throw Error('Restauration des silhouettes')
        return group.children[0].instanceMatrix.version
      }
      if(silhouettes(2)!==silhouettes(2)) throw Error('Cache secondaire')
      const batch=stockBatches.get(bay)
      if(batch.meshes.get('ticket').count!==10 || batch.meshes.get('reflection').count!==4)
        throw Error('Étiquettes ou reflet incomplet')
      const first=batch.atlas.version
      check(2)
      if(batch.atlas.version!==first) throw Error('Atlas réécrit sans changement')
      assignShipment(a,shipment(8,a.mass,false))
      check(2)
      if(batch.atlas.version===first || batch.slots[0].version!==a.ticket.version)
        throw Error('Étiquette périmée')
      const color=new THREE.Color()
      batch.meshes.get('pbrband').getColorAt(0,color)
      if(!color.equals(a.box.children[1].material.color) &&
         color.clone().sub(a.box.children[1].material.color).toArray().some(v=>Math.abs(v)>1e-5))
        throw Error('Couleur de sangle')
      for(const field of ['pushed','fall','loose','lanBroken','lanLoose','lost','outbound','vx','hit','damage','lanMoving']) {
        const previous=a[field]
        a[field]=true
        check(0)
        silhouettes(1)
        a[field]=previous
      }
      fade(a.surfaces,.5);check(0);fade(a.surfaces,1)
      cargo=a;check(0);silhouettes(1);cargo=null
      selected=a;check(0);selected=null
      a.model.position.x+=.2
      check(2)
      if(!batch.slots[0].matrix.equals(a.model.matrix)) throw Error('Position périmée')
      try {withStockLevels(camera,()=>{throw Error('interruption')})}
      catch(e) {if(e.message!=='interruption') throw e}
      check(2)
    }""")
    assert ev("film.name==='AgX'")
    page.keyboard.press('F8')
    assert ev("film.name==='Actuel'")
    page.keyboard.press('F8')
    assert ev("film.name==='ACES' && film.contacts")
    page.keyboard.press('F8')
    assert ev("film.name==='AgX' && film.contacts")
    page.keyboard.press('F7')
    assert ev("film.mode===3 && !document.querySelector('#film-strip').hidden")
    page.keyboard.press('F7')
    assert ev('film.mode===2')
    page.keyboard.press('F8')
    assert ev("film.name==='Actuel'")
    page.keyboard.press('F9')
    # Horloge simulée uniquement pour vérifier le panneau et la remise à zéro.
    assert ev('essaiReflets.measure(100) && essaiReflets.measure(60100)')
    assert 'P99' in page.locator('output[data-result]').inner_text()
    page.keyboard.press('F9')
    assert ev('renderer.info.autoReset && !essaiReflets.measure(60200)')
    ev("""()=>{
      for(const size of [2,3,4,2]) {
        syncWarehouse(size)
        for(const immersive of [true,false]) {
          fitSun(immersive,true)
          sun.updateMatrixWorld()
          sun.target.updateMatrixWorld()
          sun.shadow.updateMatrices(sun)
          if(shadowCoverage()[0]!==size*6) throw Error('Couverture '+size)
          const axis=sun.position.clone().sub(sun.target.position).normalize()
          const old=immersive?new THREE.Vector3(-21,19,15):new THREE.Vector3(-13,31,9)
          if(axis.distanceTo(old.normalize())>1e-6) throw Error('Direction du soleil')
        }
      }
      fitSun(true,false)
      if(sun.target.position.z!==-12 || sun.shadow.camera.left!==-26) throw Error('Retour 1.4')
      const row=rows[0],p=pallets[0]
      row.alpha=1
      row.frame.visible=true
      for(const item of pallets) item.model.visible=item===p
      p.model.rotation.set(0,0,0)
      function check(y,z,count) {
        p.model.position.set(0,ground+y,z)
        contactBatch.update(true)
        const [feet,wheels]=contactBatch.counts()
        if(feet!==count || wheels!==4) throw Error('Contacts '+[feet,wheels,count])
      }
      check(0,0,9)
      check(.32,0,0)
      check(tiers[1],0,0)
      check(tiers[1],row.z,9)
      check(tiers[2],row.z+.75,6)
      row.frame.visible=false
      check(tiers[2],row.z,0)
      contactBatch.update(false)
      if(contactBatch.mesh.visible || truckShadow.material.opacity!==.95) throw Error('Contacts 1.4')
    }""")
    browser.close()
    print('Reflets, exclusions, restauration et commandes de mesure OK')
