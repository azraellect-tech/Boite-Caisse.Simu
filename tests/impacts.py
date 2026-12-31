"""Impacts réels de la fourche. Les captures facultatives proviennent du jeu."""
from base64 import b64decode
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
out = Path(argv[1]) if len(argv) > 1 else None
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1280, 'height': 720})
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:900]) if m.type == 'error' else None)
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.goto(url)
    ev = page.evaluate
    page.evaluate('launch(false)')
    page.wait_for_function('canvas.width===canvas.clientWidth',polling=50)
    ev("""()=>{
      const preset=document.querySelector('#film-preset')
      preset.value='impacts'
      preset.onchange()
      renderer.setSize(400,225,false)
      wide=driverView
      unload(5)
      update()
      draw()
      if(!lighting.enabled || !film.fx.impacts) throw Error('Effets désactivés')
      const row=rows[0],post=row.posts[7],payload=resting()[0],dt=1/120
      const events=[],hit=particles.hit
      particles.hit=(key,speed,point)=>{events.push(point);hit(key,speed,point)}
      function start(px,pz,h=0,angle=-Math.PI/2) {
        events.length=0
        particles.reset()
        x=px; z=pz; heading=angle; lift=h
        velocity=2.4; mastTilt=sideShift=0
        payload.active=false
      }
      window.postHit=(side,shift=0)=>{
        start(post.x-side-shift,post.z+post.d+2.404)
        sideShift=shift
        if(move(0,-.02,0,dt)) throw Error('Montant traversé')
        return events
      }
      window.loadHit=(h,px,tier=0)=>{
        start(px,2.4+(h>.095?.7:.69)+.004,h+tiers[tier])
        Object.assign(payload,{x:0,z:0,a:0,tier,active:true,vx:0,vz:0})
        move(0,-.02,0,dt)
        return events
      }
      window.checkContacts=()=>{
        function check(ok,label) {
          if(!ok) throw Error(label+' '+JSON.stringify(events))
        }
        const near=(a,b)=>Math.abs(a-b)<.0001
        const buffer=()=>{
          let found
          scene.traverse(o=>{if(o.isPoints && o.geometry.attributes.flake) found=o.geometry.attributes})
          return found
        }
        function checkBatch(kinds) {
          const {position,motion,flake}=buffer()
          const seen=new Set()
          for(let i=0;i<position.count;i++) {
            if(motion.getW(i)<0) continue
            seen.add(flake.getX(i))
            check(events.some(p=>near(position.getX(i),p.x+.004*p.nx) &&
              near(position.getY(i),p.y+.004*p.ny) && near(position.getZ(i),p.z+.004*p.nz)),'Origine GPU')
          }
          check(seen.size===kinds.length && kinds.every(k=>seen.has(k)),'Textures')
        }
        for(const [side,part] of [[-.305,1],[.305,2]]) {
          postHit(side,.12)
          checkBatch([0])
          const [p]=events
          check(events.length===1 && p.part===part && p.surface==='metal' &&
            near(p.x,post.x) && near(p.z,post.z+post.d) && near(p.y,.15) && near(p.nz,1),'Montant')
        }
        // En braquant, le coin avant droit de la lame frappe le flanc du poteau.
        start(post.x-post.w-.305-.0575-.005,post.z+2.35)
        omega=1.6
        move(0,0,omega*dt,dt)
        check(events.length===1 && events[0].part===2 && near(events[0].x,post.x-post.w) &&
          Math.abs(events[0].z-post.z)<=post.d && events[0].nx<-.99,'Braquage')
        const end=row.posts[1]
        start(end.x-1.6,end.z+end.d+.305+.0575+.004,0,0)
        move(0,-.02,0,dt)
        check(events.length===1 && events[0].part===1 && near(events[0].x,end.x) &&
          near(events[0].z,end.z+end.d),'Flanc de lame')
        for(const up of [true,false]) {
          start(row.bays[2].x,row.z+halfDepth+1.85,up?1.61:1.839)
          liftSpeed=up?.98:-.84
          fork.base=up?tiers[1]:0
          advanceLift(dt)
          check(events.length===2 && events.every(p=>p.surface==='metal' && p.ny===(up?-1:1) &&
            near(p.y,ground+tiers[1]-(up?deck:0)) && Math.abs(p.z-row.z)<=halfDepth),'Tablette')
        }
        loadHit(0,0)
        check(!events.length,'Insertion dans les passages libres')
        for(const tier of [0,1,2]) {
          loadHit(0,-.915,tier)
          checkBatch([1,3])
          check(events.length===1 && events[0].part===2 && events[0].surface==='wood' &&
            near(events[0].x,-.61) && near(events[0].z,.69) && near(events[0].y,tiers[tier]+.15),'Pied')
          loadHit(.195,0,tier)
          check(events.length===2 && events.every(p=>p.surface==='wood' && near(p.z,.7)),'Planche')
          loadHit(.6,0,tier)
          checkBatch([2])
          check(events.length===2 && events.every(p=>p.surface==='cardboard' &&
            near(p.z,.635) && near(p.y,tiers[tier]+.75) && near(Math.abs(p.x),.305)),'Carton')
        }
        start(0,warehouseSouth()-.2-1.254)
        move(0,.02,0,dt)
        check(events.length===1 && events[0].part===0 && events[0].surface==='mineral' &&
          near(events[0].z,warehouseSouth()-.2),'Châssis en marche arrière')
        checkBatch([4])
        // Contact Cannon réel sur le colis d'une charge libre.
        start(-.915,3.025,.6)
        Object.assign(payload,{active:true,x:0,z:0,tier:0,a:0,vx:0,vz:2})
        freePallet(payload,0)
        stepLoose(dt)
        check(events.some(p=>p.surface==='cardboard' && p.nz>.99 && Math.abs(p.x+.61)<.08),'Charge libre')
        removeBody(payload)
        // Même événement sur le poste distant, même si les effets de l’hôte sont coupés.
        preset.value='base';preset.onchange()
        lanRole='host';lanConnected=true
        postHit(.305)
        const packet=JSON.parse(JSON.stringify(impactEvents))
        lanRole=null;lanConnected=false
        preset.value='impacts';preset.onchange()
        events.length=0
        particles.reset()
        playLanImpacts(packet)
        checkBatch([0])
        check(events.length===1 && events[0].part===2 && near(events[0].x,post.x),'Transmission LAN')
      }
      window.photoImpact=(what,age)=>{
        renderer.setSize(1920,1080,false)
        if(what==='metal') postHit(.305)
        else loadHit(what==='bois'?0:.6,-.915)
        head.tilt=what==='carton'?-.34:-.52
        head.turn=.09
        update()
        particles.advance(age)
        draw()
        if(renderer.getContext().getError()) throw Error('WebGL')
        return canvas.toDataURL().split(',')[1]
      }
    }""")
    ev('checkContacts()')
    if out:
        out.mkdir(parents=True, exist_ok=True)
        for surface in ('metal','bois','carton'):
            for age in (.075, .145):
                png = ev('a=>photoImpact(...a)', [surface,age])
                (out/f'{surface}-{round(age*1000)}ms.png').write_bytes(b64decode(png))
                print(surface, age, flush=True)
    assert not errors, errors
    browser.close()
    print('Lames gauche et droite, flanc, levage, châssis, passages, trois niveaux et transmission LAN OK')
