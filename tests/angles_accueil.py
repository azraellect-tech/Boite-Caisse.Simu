"""Contrôler les chants et les dessus des quatre angles vitrés de l’accueil."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    p.goto(url, timeout=100000)
    result = p.evaluate("""()=>{
      renderer.render=()=>{}
      courPreparation.schedule=()=>{}
      launch(false,null,'accueil')
      const park=scene.getObjectByName('Cour extérieure')
      park.updateMatrixWorld(true)
      const ray=new THREE.Raycaster(),color=new THREE.Color()
      const navy=0x20384a,light=0xe6eee9,steel=0x48677b
      const samples=[ // hauteur, demi-épaisseur du profil, finition
        [.06,.0875,navy],[.22,.0875,navy],[.36,.0875,navy],
        [.53,.08,light],[.85,.08,light],[.905,.092,steel],[.95,.092,steel],
        [2.50,.092,navy],[2.64,.08,light]
      ]
      let count=0,overlap=0
      const errors=[]
      function probe(x,y,z,dx,dy,dz,distance,tone) {
        count++
        ray.ray.origin.set(x,y,z)
        ray.ray.direction.set(dx,dy,dz)
        ray.far=distance+.02
        const hits=ray.intersectObject(park),first=hits[0]
        // Ne pas compter deux fois une instance touchée sur la diagonale du cube.
        const doubled=hits.some(h=>h.distance-first.distance<.0002 &&
          (h.object!==first.object || h.instanceId!==first.instanceId))
        if(doubled) overlap++
        if(first) first.object.getColorAt(first.instanceId,color)
        if(doubled || !first || Math.abs(first.distance-distance)>.0001 || color.getHex()!==tone)
          errors.push([x,y,z,dx,dy,dz,doubled?'superposition':first?.distance,color.getHexString()])
      }
      for(const [x,sx] of [[-28.42,1],[-20.23,-1]]) for(const [z,sz] of [[4.38,1],[15.60,-1]]) {
        // Les deux faces extérieures de chaque coin, à trois abscisses distinctes.
        for(const [y,r,tone] of samples) for(const d of [-.05,.002,.05]) {
          probe(x+d,y,z-.4*sz,0,0,sz,.4-r,tone)
          probe(x-.4*sx,y,z+d,sx,0,0,.4-r,tone)
        }
        // Sur le rebord de 7,5 ou 12 mm, juste à la jonction des deux murs.
        for(const [y,tone] of [[.37,navy],[.9805,steel],[2.5125,navy]])
          for(const d of [-.042,.016,.047]) probe(x+.084*sx,y+.05,z+d,0,-1,0,.05,tone)
      }
      return {count,overlap,failed:errors.length,examples:errors.slice(0,5)}
    }""")
    browser.close()
    assert not result['failed'], result
    print('Accueil · 4 angles,', result['count'], 'rayons, teintes et raccords sans superposition OK')
