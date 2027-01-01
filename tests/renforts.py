"""Présence des renforts dans le stock regroupé et lors des changements de détail."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 640, 'height': 360}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("""window.requestAnimationFrame=()=>0
      window.check=(ok,label)=>{if(!ok) throw Error(label)}
    """)
    p.goto(url)
    ev = p.evaluate
    ev("""()=>{
      launch(false)
      unload(5)
      const pair=pallets.slice(0,2),bay=bays[0]
      wide=0
      window.placeStock=(p,i)=>{
        recycle(p)
        const bay=bays[Math.floor(i/6)]
        Object.assign(p,{active:true,x:bay.x+(i%2?.84:-.84),z:bay.z,tier:Math.floor(i/2)%3,
          a:.13,bay,stored:true})
        assignShipment(p,shipment(p.id,p.mass,false))
        pose(p)
        p.model.visible=true
      }
      pair.forEach(placeStock)
      window.protect=(loads,mask)=>{
        controlDesk.sync(mask?loads.map(p=>[p.id,p.bill.number,mask]):null)
        controlDesk.draw()
      }
      window.batches=()=>scene.children.filter(m=>m.visible && m.name.startsWith('protection-'))
      window.rigVisible=(p,name)=>{
        const mesh=p.model.getObjectByName(name)
        return !!mesh && mesh.visible && mesh.parent.visible && p.model.visible
      }
      window.verifyBatch=(loads,sku,part)=>{
        const key='protection-'+sku+'-'+part
        const list=batches().filter(m=>m.name===key),mesh=list[0]
        check(list.length===(loads.length?1:0),key+' · nombre de lots')
        if(!loads.length) return
        check(mesh.isInstancedMesh && mesh.count===loads.length && mesh.material.isMeshStandardMaterial &&
          !mesh.geometry.morphAttributes.position?.length,key+' · géométrie statique')
        const actual=new THREE.Matrix4()
        loads.forEach((p,i)=>{
          mesh.getMatrixAt(i,actual)
          p.model.updateMatrix()
          check(actual.elements.every((v,k)=>Math.abs(v-p.model.matrix.elements[k])<1e-5),key+' · pose '+i)
          check(!rigVisible(p,part),key+' · doublon de proximité')
        })
      }
      // A low projected size forces instancing regardless of the viewport.
      const view=new THREE.OrthographicCamera(-12,12,10,-10,.1,100)
      const tickets=masked=>{
        const mesh=stockBatches.get(bay).meshes.get('ticket')
        check(mesh.count===10,'Cinq étiquettes par carton')
        const matrix=new THREE.Matrix4(),v=new THREE.Vector3()
        for(const [i,p] of pair.entries()) {
          const local=p.box.matrixWorld.clone().invert()
          for(let j=0;j<5;j++) {
            mesh.getMatrixAt(i*5+j,matrix)
            v.setFromMatrixPosition(matrix).applyMatrix4(local)
            const radius=Math.hypot(v.x,v.z)
            check(Math.abs(radius-(j===4?0:masked?.655:.638))<1e-5,'Étiquette '+i+'/'+j+' à '+radius)
          }
        }
      }
      const show=(distance,mask)=>{
        x=pair[0].x;z=pair[0].z+distance
        protect(pair,mask)
        const grouped=distance>=7
        withStockLevels(view,()=>{
          check(groupedStock===(grouped?2:0),'Regroupement à '+distance+' m')
          for(const [name,bit] of [['web',1],['film',2]]) {
            verifyBatch(grouped && mask&bit?pair:[],'box',name)
            for(const q of pair)
              check(rigVisible(q,name)===(!grouped && !!(mask&bit)),name+' à '+distance+' m')
          }
          if(grouped) tickets(!!(mask&2))
        })
        check(pair.every(p=>p.model.visible) && !stockInstances.parent,'Restauration du stock')
      }
      for(const d of [4,7,8,10,16,30,16,10,8,6,4]) show(d,3)
      wide=1
      controlDesk.draw()
      withStockLevels(view,()=>{
        check(groupedStock===2,'La vue générale garde les palettes proches dans leur lot')
        for(const part of ['web','film']) verifyBatch(pair,'box',part)
      })
      wide=0
      // No change in camera, ink or pallet transform. Only the film
      // changes the four side labels in the cached instance matrices.
      for(const mask of [1,2,3,0,2,1,3]) show(10,mask)
      const [a,b]=pair
      for(const mesh of [a.model,a.box]) {
        mesh.visible=false
        controlDesk.draw()
        for(const name of ['web','film']) verifyBatch([b],'box',name)
        mesh.visible=true
      }
      show(10,3)
      recycle(a)
      controlDesk.draw()
      for(const name of ['web','film']) verifyBatch([b],'box',name)
      placeStock(a,0)
      assignShipment(a,shipment(8,a.mass,false))
      controlDesk.draw()
      for(const name of ['web','film']) verifyBatch([b],'box',name)
      check(!a.model.getObjectByName('web'),'Aucun renfort hérité par le nouvel envoi')
      // A remote operator tightens a strap beyond the normal detail range.
      const priorMotion=floorWork.motion
      try {
        floorWork.motion=slot=>slot===1?{id:'strap-'+a.id+'-'+a.bill.number,progress:.4}:priorMotion(slot)
        controlDesk.draw()
        const web=a.model.getObjectByName('web')
        check(rigVisible(a,'web') && web.morphTargetInfluences.at(-1)>0 && !stableStock(a),'Sangle en cours')
        verifyBatch([b],'box','web')
      } finally {floorWork.motion=priorMotion}
    }""")
    ev("""()=>{
      launch(false,null,driverView,'FU')
      unload(5)
      const q=pallets[0]
      x=q.x;z=q.z+20
      update()
      protect([q],3)
      for(const part of ['web','film']) verifyBatch([q],'FU',part)
      freight.restore(q,[.03,0,-.02,0])
      controlDesk.draw()
      check(!batches().length,'Fûts en mouvement sans doublon')
      for(const part of ['web','film']) {
        const w=q.model.getObjectByName(part).morphTargetInfluences
        check(rigVisible(q,part) && w[0]===.03 && w[1]===-.02,'Oscillation des fûts · '+part)
      }
      freight.restore(q,[0,0,0,0])
      controlDesk.draw()
      for(const part of ['web','film']) verifyBatch([q],'FU',part)
    }""")
    # Count scene submissions before frustum culling, never simulated FPS.
    calls = ev("""()=>{
      launch(false)
      syncWarehouse(4)
      while(pallets.length<144) addPallet()
      const loads=pallets.slice(0,144)
      loads.forEach(placeStock)
      x=0;z=warehouseSouth()+8
      protect(loads,3)
      const meshes=batches()
      check(meshes.length===2,'Deux lots de renforts pour 144 cartons')
      for(const part of ['web','film']) verifyBatch(loads,'box',part)
      const versions=meshes.map(m=>m.instanceMatrix.version)
      controlDesk.draw()
      check(meshes.every((m,i)=>m.instanceMatrix.version===versions[i]),'Matrices stables au repos')
      controlDesk.sync(null)
      controlDesk.draw()
      check(!batches().length,'Aucun lot résiduel')
      return meshes.length
    }""")
    assert not errors, errors
    browser.close()
    print(f'Renforts à distance · 144 cartons, 288 protections, {calls} appels théoriques par vue.')
