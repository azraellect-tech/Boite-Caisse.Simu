"""Descente des sept engins, choix du côté, appuis et retour à la bonne caméra."""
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
    count = page.evaluate("""()=>{
      launch(false)
      const eye=walking.camera,pt=new THREE.Vector3()
      let n=0
      for(const side of [-1,1]) {
        uniforms.apply(uniforms.outfit(side===1?2:0,false,side===1?1:0))
        for(const {id} of yard.catalog) for(const view of [driverView,0,1]) {
          const check=(ok,why)=>{if(!ok) throw Error([id,side,view,why].join(' · '))}
          walking.reset()
          x=z=0
          heading=view===1?Math.PI/2:0
          wide=view
          const fleet=yard.wire()
          fleet.active[0]=id
          fleet.parked=[]
          yard.sync(fleet)
          // Contraindre une sortie à droite en plaçant une vraie palette à gauche.
          for(const item of pallets) item.active=item.inbound=false
          if(side===1) Object.assign(pallets[0],{x:1.54*Math.sin(heading),z:-1.54*Math.cos(heading),
            a:heading,active:true,tier:0})
          update()
          walking.toggle()
          const p=walking.state,first=view===driverView
          check(p?.seat===1 && p.side===side && !p.board,'départ du siège')
          const tick=k=>{for(let i=0;i<k;i++) walking.step(physicsStep)}
          let previous,planted,belt=0
          for(let k=0;k<=123;k+=3) {
            if(k) tick(3)
            walking.prepare(16/9)
            const body=scene.getObjectByName('Cariste 07')
            body.updateMatrixWorld(true)
            eye.updateMatrixWorld(true)
            const get=name=>body.getObjectByName(name)
            const size=get('ceinture').visible?get('ceinture').scale.x:0
            check(size>=belt && size-belt<.16 && (k<90 || size===1),'apparition des étuis')
            belt=size
            check(body.visible && ['casque','manche','veste','cuisse1','cuisse-1'].every(
              name=>get(name).layers.test(eye.layers)) && !operatorHands.view?.root.visible,'corps entier')
            check(p.seat>0 && p.first===first && p.view===view && !p.speed,'mode ou vitesse')
            const hip=get('bassin').getWorldPosition(pt)
            check(!previous || hip.distanceTo(previous)<.13,'saut du bassin à '+k)
            previous=hip.clone()
            const foot=s=>get('cuisse'+s).getObjectByName('chaussure')
            const sole=s=>foot(s).localToWorld(new THREE.Vector3(0,-.084,0))
            const a=sole(side),b=sole(-side)
            check(Math.min(a.y,b.y)>ground-.006,'pied sous le sol à '+k)
            check(a.distanceTo(b)<.88,'écart des pieds à '+k)
            for(const v of [hip,a.clone(),b.clone(),get('casque').getWorldPosition(new THREE.Vector3())]) {
              v.project(eye)
              check(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<1,'hors cadre à '+k)
            }
            if(k===93) {
              check(Math.abs(a.y-ground)<.005 && b.y>ground+.13,'ordre des appuis')
              planted=a
            }
            if(planted) check(a.distanceTo(planted)<.006,'le pied posé glisse à '+k)
            if(k===114) check(Math.abs(b.y-ground)<.005,'second appui')
            if(k===60) {
              walking.toggle()
              check(walking.state===p && !p.board && !('seat' in walking.save()),'interruption ou sauvegarde')
            }
          }
          tick(6)
          walking.prepare(16/9)
          check(!p.seat && p.first===first && eye.fov===(first?68:58) &&
            !!operatorHands.view?.root.visible===first && passages.canBoard(p.x,p.z),'retour à pied')
          check(!x && !z && !velocity && !omega,'déplacement du véhicule')
          n++
        }
      }
      // Une palette contre l'allée limite le recul de la caméra sans
      // condamner la descente. Le plan de côté doit alors pivoter.
      walking.reset()
      x=z=heading=0
      wide=driverView
      const fleet=yard.wire()
      fleet.active[0]='base'
      yard.sync(fleet)
      Object.assign(pallets[0],{x:0,z:-2.56,a:0,active:true,tier:0})
      update()
      walking.toggle()
      for(let i=0;i<60;i++) walking.step(physicsStep)
      walking.prepare(4/3)
      const p=walking.state,dx=eye.position.x-p.x,dz=eye.position.z-p.z,d=Math.hypot(dx,dz)
      if(p.side!==-1 || Math.abs(dx)<1 || d<2 || passages.cameraDistance(p.x,p.z,dx/d,dz/d,d)<d-.001)
        throw Error('caméra obstruée')
      walking.restore(walking.save())
      walking.prepare(4/3)
      if(walking.state.seat || eye.fov!==68) throw Error('descente rejouée à la reprise')
      return n
    }""")
    assert not errors, errors
    assert count == 42
    print('42 descentes validées sur 7 véhicules, 2 côtés et 3 vues')
    browser.close()
