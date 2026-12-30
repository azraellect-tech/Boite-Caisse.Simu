"""Recentrage des charges larges avant le passage des portiques E01 et E02."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 800, 'height': 480}, offline=True)
    url = 'http://quai.test/'
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.goto(url)
    page.evaluate("""()=>{
      renderer.render=()=>{}
      const check=(ok,name)=>{if(!ok) throw Error(name)}
      function run(n,...input) {
        for(const key of input) keys.add(key)
        for(let i=0;i<n;i++) simulate(physicsStep)
        keys.clear()
      }
      function passage(d,p) {
        const label=d.id+' '+(p.special?.sku||'standard')+' '+d.startAcross+' / '+p.a
        const a=p.a,w=.7*Math.abs(Math.cos(a))+freight.span(p)/2*Math.abs(Math.sin(a))
        const depth=.7*Math.abs(Math.sin(a))+freight.span(p)/2*Math.abs(Math.cos(a))
        const post=d.portal.children.find(m=>m.position.x>0 && m.scale.y>3 && m.position.z===0)
        const wall=d.shell.children.find(m=>m.position.x>1.7)
        check(post && wall,label+' · portique et paroi')
        const limit=Math.min(post.position.x-post.scale.x/2,wall.position.x-wall.scale.x/2)
        check(d.path.w-Math.abs(d.path.x-d.x)>=w-1e-8,label+' · couloir réservé trop étroit')
        // Tester le gabarit à chaque pas jusqu’à ce que l’arrière ait passé le seuil.
        const start=p.z
        for(let i=0;i<400 && d.time<6.4;i++) {
          dispatch(physicsStep)
          check(d.time>dockedAt,label+' · convoyeur bloqué')
          check(p.a===a && p.z<=start && !p.shipped,label+' · rotation, recul ou double comptage')
          if(d.time<=extendedAt) check(p.z===start,label+' · avance pendant le recentrage')
          else check(p.x===d.x,label+' · entrée sans recentrage')
          if(p.z-depth<=d.frame.z+post.scale.z/2)
            check(Math.abs(p.x-d.x)+w<=limit,label+' · traversée du montant à '+d.time)
        }
        check(p.x===d.x && p.z+depth<d.frame.z,label+' · entrée dans le tunnel')
        dispatch(leavingAt-d.time-.001)
        check(!p.shipped && !delivered,label+' · expédition prématurée')
        dispatch(.002)
        check(p.shipped && delivered===1,label+' · expédition')
        dispatch(closedAt-d.time+.01)
        check(!p.active && !d.load && delivered===1,label+' · libération du tapis')
      }
      for(const sku of ['TU','PD']) for(const d of baseExits) for(const offset of [.85,1]) {
        launch(false,null,driverView,sku)
        unload(5)
        const p=pallets[0]
        x=d.x-Math.sign(d.x)*offset
        z=d.z-.83+2.3+1.84
        heading=-Math.PI/2
        Object.assign(p,{x,z:z-1.84,a:heading})
        handle();run(170)
        check(cargo===p,'Prise '+sku)
        run(375,'shift','z');run(55)
        check(Math.abs(p.z-d.z+.83)<.01,'Approche profonde '+sku)
        handle();run(500)
        check(!cargo && d.load===p && d.time===dockedAt && p.x===d.startX,'Attente du recul')
        run(110,'s');run(45)
        check(d.time>dockedAt && d.time<extendedAt+1,'Dégagement des fourches')
        passage(d,p)
      }
      for(const sku of [null,'TU','PD']) for(const d of baseExits) for(const sign of [-1,1]) {
        launch(false,null,driverView,sku)
        unload(5)
        x=z=0
        const p=pallets[0]
        // Angle de largeur projetée maximale, de chaque côté de la ligne.
        Object.assign(p,{x:d.x+sign*.82,z:d.z,a:sign*Math.atan(freight.span(p)/1.4)})
        startShipment(d,p)
        dispatch(dockedAt)
        passage(d,p)
      }
      // Reconstituer la trajectoire à partir du dépôt d'origine, y compris
      // si la sauvegarde a lieu pendant le déplacement latéral.
      launch(true)
      check(buySupplies(products.map(p=>Number(p.sku==='TU'))),'Achat des tuyaux')
      advanceClock(transit);unload(5)
      x=z=0
      const d=baseExits[0],p=pallets[0]
      Object.assign(p,{x:d.x+.85,z:d.z-.83,a:-Math.PI/2})
      startShipment(d,p)
      dispatch(4.1)
      check(p.x>d.x && p.x<d.startX && p.z===d.startZ,'Charge en cours de recentrage')
      const before=[p.x,p.z,d.gag,d.time]
      const data=parseCareer(JSON.stringify(captureCareer()))
      check(data,'Sauvegarde invalide')
      launch(true,data)
      check([d.load.x,d.load.z,d.gag,d.time].every((v,i)=>v===before[i]),'Reprise décalée')
      passage(d,d.load)
    }""")
    assert not errors, errors
    print('Convoyeurs E01 et E02 · 8 déposes profondes, 12 passages obliques et reprise du recentrage OK')
    browser.close()
