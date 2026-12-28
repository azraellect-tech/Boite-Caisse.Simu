"""Précalcul hors ligne des trois sondes HDR du dépôt statique, avec et sans courant."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
import base64

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 640, 'height': 360})
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    errors = []
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url+'?sondes')
    page.click('#start')
    page.evaluate("""()=>{
      syncWarehouse(4)
      wide=driverView
      update()
      draw()
      if(!graphics.enhanced) throw Error('Matériaux enrichis requis')
      // Stock, véhicules, reflets planaires et composition écran exclus.
      lighting.disable()
      for(const p of pallets) p.model.visible=p.shade.visible=false
      truck.visible=truckShadow.visible=contactBatch.mesh.visible=halo.visible=false
      beam.intensity=0
      const target=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType})
      const eye=new THREE.CubeCamera(.08,100,target)
      const pmrem=new THREE.PMREMGenerator(renderer)
      const atlas=document.createElement('canvas')
      atlas.width=768
      atlas.height=6*512
      const ctx=atlas.getContext('2d')
      window.bake=index=>{
        const off=index>=3
        sun.intensity=off?.88:1.95
        graphics.active(material(0xffffef)).emissiveIntensity=off?0:4.7
        renderer.shadowMap.needsUpdate=index===0
        eye.position.set(...[[0,1.9,-12.6],[aisleX,2,north+4.4],[-4,1.9,south+3]][index%3])
        eye.update(renderer,scene)
        const map=pmrem.fromCubemap(target.texture)
        const {width:w,height:h}=map
        if(w!==384||h!==512) throw Error('Format PMREM')
        const raw=new Uint16Array(w*h*4)
        renderer.readRenderTargetPixels(map,0,0,w,h,raw)
        // Store half floats losslessly as two opaque RGB byte planes.
        const pixels=ctx.createImageData(2*w,h),p=pixels.data
        let peak=0
        for(let i=0;i<w*h;i++) {
          const j=4*(i+Math.floor(i/w)*w)
          for(let k=0;k<3;k++) {
            const v=raw[4*i+k]
            peak=Math.max(peak,THREE.DataUtils.fromHalfFloat(v))
            p[j+k]=v&255
            p[j+4*w+k]=v>>8
          }
          p[j+3]=p[j+4*w+3]=255
        }
        ctx.putImageData(pixels,0,index*h)
        map.dispose()
        if(!Number.isFinite(peak)||peak<=1) throw Error('Sonde sans HDR')
        return peak
      }
      window.encoded=()=>atlas.toDataURL().split(',')[1]
    }""")
    for i in range(6):
        print(i, page.evaluate('bake', i), flush=True)
    data = page.evaluate('encoded()')
    assert not errors, errors
    (root/'pbr/hangar-pmrem.png').write_bytes(base64.b64decode(data))
    browser.close()
