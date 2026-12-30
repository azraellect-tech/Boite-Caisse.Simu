"""Parc 17.7.15 · emprise des roues, trappe, double T18 et déport du R20."""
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
      launch(true)
      window.check=(ok,what)=>{if(!ok) throw Error(what)}
      window.vec3=()=>new THREE.Vector3()
      window.at=(id,reach=0)=>{
        const state=yard.wire()
        state.active[0]=id
        state.reach=reach
        yard.sync(state)
        alignForks()
      }
      window.park3D=()=>scene.getObjectByName('Parc de véhicules')
    }""")
    ev("""()=>{
      const v=vec3()
      for(const {id,length,width,fuel} of yard.catalog) {
        const model=fleetVisuals.preview(id)
        model.updateMatrixWorld(true)
        let wheels=0
        model.traverse(o=>{
          if(!o.name.startsWith('Roue ')) return
          ++wheels
          const box=new THREE.Box3().setFromObject(o,true)
          const out=id==='retract' && box.min.x>1
          // The reach truck has two rollers on its forward outriggers.
          check(box.min.x>=1.07-length-.001 && (out || box.max.x<=1.071),id+' · empattement')
          // The E25 reuses the original track, with protruding hub caps.
          const hub=id==='base'?.027:0
          check(Math.max(Math.abs(box.min.z),Math.abs(box.max.z))<=width/2+hub+.001,id+' · voie')
          check(box.min.y>-.005 && box.min.y<.024,id+' · appui')
        })
        check(wheels===4,id+' · roues')
        x=chargeX-.45; z=chargeZ-.5; heading=Math.PI/2
        at(id)
        recharge.restore(fuel?null:{state:'connected',guest:false,x,z,heading})
        chargeVisual.draw()
        const port=scene.getObjectByName('Trappe arrière gauche')
        check(port.visible===!fuel,id+' · visibilité de la prise')
        if(fuel) continue
        const target=recharge.target('plug-connect',false)
        const lead=charger.getObjectByName('Fiche de recharge')
        const face=port.children[0].getWorldPosition(vec3())
        const tip=lead.localToWorld(v.set(.205,.046,0))
        check(tip.distanceTo(face)<.001 && tip.distanceTo(target)<.001,id+' · prise')
        const point=truck.worldToLocal(face)
        check(point.x-.265>=1.07-length && Math.abs(point.z+width/2-.01)<.001,id+' · trappe')
      }
      recharge.reset()
    }""")
    print('Sept trains roulants et alignement trappe, fiche et cible sur les cinq électriques OK')

    ev("""()=>{
      const home=cluster.position.clone()
      at('elec')
      fleetVisuals.draw({id:'elec',guest:false},null,[{id:'elec',guest:true,x:3,z:2,heading:1}],true)
      const t=park3D().children.filter(o=>o.visible && o.name==='Parc · T18')
      check(t.length===2 && t[0].position.distanceTo(t[1].position)>1,'Deux postes T18')
      check(cluster.visible && cluster.position.y>1,'Tableau de bord')
      fleetVisuals.end()
      check(home.equals(cluster.position),'Retour à la cabine standard')
    }""")
    print('Deux transpalettes électriques distincts et restauration des instruments de cabine OK')

    ev("""()=>{
      for(const fraction of [0,.25,.65/1.60,.55,1,.4,0]) {
        lift=5.70+clearance; sideShift=.12; mastTilt=-.074; bend=.003
        at('retract',fraction)
        yard.draw(false)
        const truck3d=park3D().getObjectByName('Parc · R20')
        const body=truck3d.getObjectByName('Mât retract')
        const steel=truck3d.getObjectByName('Lames acier')
        const slide=truck3d.getObjectByName('Tablier télescopique R20')
        const travel=fraction*1.60
        check(Math.abs(body.parent.parent.position.x-1.04-Math.min(.65,travel))<1e-6,'Course du mât')
        check(slide.visible===(travel>.65),'Déploiement du tablier')
        for(const z of [-.305,.305]) {
          const tip=steel.localToWorld(vec3().set(1.36,-.04,z))
          check(tip.distanceTo(forks.localToWorld(vec3().set(1.36,-.04,z)))<1e-5,'Pointe de lame')
        }
        let last=0
        for(const layer of [2,0,1]) {
          const rail=truck3d.getObjectByName('Glissières '+layer).parent.position.y
          check(rail>last && rail-last<2,'Recouvrement des rails')
          last=rail
        }
        fleetVisuals.end()
      }
    }""")
    print('R20 au troisième étage · trois glissières, tablier et pointes des lames au déploiement et au retour OK')
    assert not errors, errors
    browser.close()
