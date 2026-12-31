"""Visibilité réelle de la tenue, du plancher et des commandes dans les deux vues subjectives."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    page.goto(url)
    assert page.evaluate('workshop.ready')
    page.evaluate("""()=>{
      const check=(ok,message)=>{if(!ok) throw Error(yard.current()+' · '+message)}
      const ray=new THREE.Raycaster(), point=new THREE.Vector3()
      let inspect=null
      // Inspect the actual display pass before the fleet restores the parked meshes.
      renderer.render=(world,eye)=>{
        if(!inspect || world!==scene || eye!==driver && eye!==walking.camera) return
        scene.updateMatrixWorld(true)
        const actor=scene.getObjectByName('Cariste 07')
        const seen=[]
        for(const group of [actor,truck,scene.getObjectByName('Parc de véhicules'),operatorHands.view?.root])
          group?.traverseVisible(m=>{
            if(m.isMesh && m.layers.test(eye.layers) && m.material.visible && !m.userData.depthPass &&
              !m.material.transparent) seen.push(m)
          })
        ray.layers.mask=eye.layers.mask
        function first(p) {
          ray.setFromCamera(p,eye)
          return ray.intersectObjects(seen,false)[0]?.object
        }
        // A visible vertex must lie in the frustum, with no opaque mesh in front.
        function exposed(node) {
          const attr=node.geometry.attributes.position
          for(let i=0;i<attr.count;i+=7) {
            point.fromBufferAttribute(attr,i).applyMatrix4(node.matrixWorld).project(eye)
            if(Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))<.995 && first(point)===node)
              return true
          }
          return false
        }
        const body=name=>actor.getObjectByName(name)
        check(actor.visible && !seen.includes(body('casque')),'casque devant les yeux')
        check(body('veste').material===createOperator.uniform.material &&
          createOperator.uniform.look===uniforms.current(false),'tenue locale')
        inspect(eye,body,seen,first,exposed)
        inspect=null
      }
      function frame(test) {
        inspect=test
        update()
        draw()
        check(!inspect,'vue manquante')
      }
      launch(false)
      lightingOption.checked=false
      x=-1;z=2;heading=Math.PI
      for(const sex of [0,1]) {
        const look=uniforms.outfit(sex?2:0,false,sex)
        look.top[1]=0x447abe
        uniforms.apply(look)
        walking.restore({x:-6,z:1,face:0,yaw:0,pitch:-1.24,view:driverView,first:true,tool:'hands'})
        frame((eye,body,seen,first,exposed)=>{
          check(eye===walking.camera && !seen.includes(body('manche')),'bras dupliqués')
          check(exposed(body('veste')) && seen.filter(n=>n.name==='chaussure' && exposed(n)).length===2,
            'veste et chaussures à pied')
        })
        walking.reset()
        wide=driverView
        for(const {id} of yard.catalog) {
          const state=yard.wire()
          state.active[0]=id
          yard.sync(state)
          resetDriver()
          frame((eye,body,seen,first)=>{
            check(eye===driver && seen.includes(body('manche')),'bras du conducteur')
            check(!/veste|casque|manche/.test(first({x:0,y:0})?.name),'regard obstrué')
            for(const lens of [forkCamera,...mirrors.map(m=>m.lens)])
              check(lens.layers.test(body('casque').layers),'tête coupée dans une caméra auxiliaire')
            check(first(lcd.getWorldPosition(point).project(eye))===lcd && Math.abs(point.y)<1,'écran illisible')
          })
          head.tilt=-1.23
          frame((eye,body,seen,first,exposed)=>{
            check(exposed(body('cuisse-1')) && exposed(body('cuisse1')),'genoux cachés')
            check(seen.some(n=>n.name==='chaussure' && exposed(n)),'plancher devant les pieds')
          })
          for(const s of [-1,1]) {
            head.turn=s*Math.PI/2
            head.side=-s*.35
            frame(eye=>check(eye.position.z*s>.15,'regard à travers le cou'))
          }
        }
        wide=0
        walking.prepare(16/9)
        const headgear=scene.getObjectByName('Cariste 07').getObjectByName('casque')
        check(headgear.layers.test(camera.layers),'tête manquante en vue extérieure')
      }
    }""")
    assert not errors, errors
    browser.close()
    print('Deux tenues personnalisées, chaussures, poste de conduite et genoux des sept engins vérifiés par lancer de rayons.')
