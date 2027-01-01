"""Vues secondaires de la cour et niveaux de détail des cartons posés au sol."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 640, 'height': 360}, offline=True)
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.goto(url)
    page.evaluate("""()=>{
      const check=(ok,message)=>{if(!ok) throw Error(message)}
      renderer.render=()=>{}
      launch(false)
      unload(5)
      heading=0
      x=34
      z=-12.6
      update()
      draw()
      const crown=courVisuel.root.children.find(m=>m.isInstancedMesh && m.geometry.type==='DodecahedronGeometry')
      const full=crown.geometry,initialCount=crown.count
      const rack=rows[0].frame
      check(rack.visible && courVisuel.visible && !courVisuel.gate,'Cabine dans la cour')
      function verify(gate,hidden,failAt=0) {
        cour.state.gate=gate
        cour.draw()
        renderProbe.reset()
        renderProbe.active=true
        let passes=0
        renderer.render=(s,v)=>{
          check(mirrors.some(m=>m.lens===v),'Caméra inattendue')
          check(s.matrixWorldAutoUpdate===(passes===0),'Un seul calcul des matrices pour la paire')
          if(s.matrixWorldAutoUpdate) s.updateMatrixWorld()
          const fixtures=rearBatches.filter(b=>b.mesh.parent)
          check(fixtures.length>0 && fixtures.every(({mesh,parent,nodes})=>
            mesh.visible && mesh.parent===parent && mesh.material===nodes[0].material &&
            !mesh.castShadow && mesh.receiveShadow===nodes[0].receiveShadow &&
            mesh.geometry.index.count===nodes.length*cube.index.count &&
            nodes.every(n=>!n.visible && n.material===mesh.material && rearHidden.includes(n))
          ),'Pièces regroupées sans perte de triangles ni doublon des ombres')
          check(rack.visible===!hidden && westDock.site.visible===!hidden,'Occultation de façade')
          check(crown.geometry.attributes.position.count<full.attributes.position.count &&
            crown.count===initialCount,'Conserver les arbres et alléger leur maillage')
          check(truck.visible && baseExits.every(d=>d.tunnel.visible),'Chariot et tunnels conservés')
          passes++
          if(failAt===passes) throw Error('interruption')
        }
        try {renderRearViews()}
        catch(e) {if(!fail || e.message!=='interruption') throw e}
        finally {renderer.render=()=>{}; renderer.setRenderTarget(null); renderProbe.active=false}
        check(passes===(failAt || 2) && renderProbe.mirrorPasses===passes,'Nombre de rétros')
        check(scene.matrixWorldAutoUpdate && rearBatches.every(b=>!b.mesh.parent) &&
          rack.visible && westDock.site.visible && !rearHidden.length && crown.geometry===full,
          'Restauration de la vue principale')
      }
      verify(0,true)
      verify(0,true,1)
      verify(0,true,2)
      verify(.06,false)
      verify(4.5,false)
      z=north-4
      update()
      verify(0,false)
      z=-12.6
      x=13
      update()
      verify(.06,false)

      const peer={...readLanTruck(),x:8,z:-12,heading:Math.PI,carry:true,cargo:pallets[0]}
      lanOther=peer
      paintLanTruck(peer,true)
      check(![...lanModel.parts.keys()].some(n=>n.userData.depthPass),'Pas de doublure de cabine distante')
      for(const px of [8,7.8]) {
        peer.x=px
        paintLanTruck(peer,true)
        const positions=[]
        renderer.render=(s,v)=>{
          if(s.matrixWorldAutoUpdate) s.updateMatrixWorld()
          const glow=lanModel.halo
          const point=new THREE.Vector3().setFromMatrixPosition(glow.matrixWorld)
          check(glow.visible && point.distanceTo(glow.position)<1e-6,'Halo distant à jour')
          check(Math.abs(lanModel.truck.matrixWorld.elements[12]-px)<1e-6,'Pose du collègue à jour')
          positions.push(point)
        }
        renderRearViews()
        check(positions.length===2 && positions[0].distanceTo(positions[1])>.001,
          'Halo orienté indépendamment vers chaque rétroviseur')
      }
      renderer.render=()=>{}
      renderer.setRenderTarget(null)
      removeLanTruck()
      lanOther=null

      const loads=pallets.slice(0,2)
      loads.forEach((p,i)=>{
        recycle(p)
        Object.assign(p,{active:true,x:36+i*2,z:-14,tier:0,a:.41})
        assignShipment(p,shipment(p.id,p.mass,false))
        pose(p)
        p.model.visible=true
      })
      const [a,b]=loads
      selected=null
      const view=new THREE.OrthographicCamera(-12,12,10,-10,.1,100)
      controlDesk.sync(loads.map(p=>[p.id,p.bill.number,3]))
      controlDesk.draw()
      const protectedStock=()=>['web','film'].every(name=>{
        const mesh=scene.getObjectByName('protection-box-'+name)
        return mesh?.visible && mesh.count===2
      })
      withStockLevels(view,()=>{
        check(!stockBatches.has(null) && !groupedStock && !a.bay,'Aucune travée fictive')
        check(loads.every(p=>stockLevels.get(p)?.frame.parent===p.model),'Niveau de détail au sol')
        check(protectedStock(),'Sangles et film de loin')
      })
      prepareSecondary()
      withSilhouettes(()=>{
        const batch=secondaryRows.get(null)
        check(batch.group.parent===scene && batch.items.length===2 && !a.model.visible &&
          !b.model.visible && protectedStock(),'Lot secondaire et renforts')
      })
      check(a.model.visible && b.model.visible && !secondaryRows.get(null).group.parent,'Restauration du lot')
      for(const field of ['lanMoving','loose','hit','damage','fall','pushed','lost','vx','outbound','inbound','destination','tier']) {
        const previous=a[field]
        a[field]=1
        check(!stableStock(a),'Exclure '+field)
        a[field]=previous
      }
      selected=a
      check(!stableStock(a),'Exclure la sélection')
      selected=null
      lanOther={cargo:a}
      check(!stableStock(a),'Exclure la prise du collègue')
      lanOther=null
      x=a.x;z=a.z
      check(!stableStock(a),'Conserver le détail à proximité')
    }""")
    assert not errors, errors
    browser.close()
    print('Rétros, matrices partagées, décor regroupé, pose et halo LAN, façade et renforts OK')
