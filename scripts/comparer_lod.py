"""Captures 1080p par paire, sans avancer le temps de simulation."""
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright
import base64
import csv

root = Path(__file__).resolve().parents[1] / 'public'
out = Path(argv[1])
out.mkdir(parents=True, exist_ok=True)
url = 'http://quai.test/'
with sync_playwright() as pw, (out/'comparaison.csv').open('w', encoding='utf-8-sig', newline='') as report:
    writer = csv.writer(report, delimiter=';')
    writer.writerow(['Vue', 'Mode', 'Appels', 'Triangles', 'Reflet appels', 'Reflet triangles',
                     'Proches', 'Intermédiaires', 'Lointaines','Appels ombres','Appels rétros'])
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width':1280, 'height':720})
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):] or 'index.html')))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    errors=[]
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    page.goto(url)
    page.click('#start')
    page.wait_for_function('canvas.width===canvas.clientWidth', polling=50)
    page.evaluate("""()=>{
      unload(5)
      syncWarehouse(4)
      while(pallets.length<144) recycle(addPallet())
      pallets.forEach((p,i)=>{
        const bay=bays[Math.floor(i/6)]
        Object.assign(p,{active:true,inbound:false,x:bay.x+(i%2?.84:-.84),z:bay.z,
          tier:Math.floor(i/2)%3,a:.02,bay,stored:true})
        assignShipment(p,shipment(p.id,p.mass,false))
      })
      const render=renderer.render.bind(renderer)
      renderer.render=(world,eye)=>{
        const {calls,triangles}=renderer.info.render
        render(world,eye)
        if(renderer.getRenderTarget()?.texture.generateMipmaps) {
          window.reflection=[renderer.info.render.calls-calls,renderer.info.render.triangles-triangles]
        }
      }
      renderer.info.autoReset=false
      window.captureStock=(view,enabled)=>{
        renderer.setSize(1920,1080,false)
        const bay=bays[2]
        x=view==='generale'?0:bay.x
        z=view==='generale'?warehouseSouth()-3:bay.z+(view==='derriere'?-4:5)
        heading=-Math.PI/2
        lift=view==='hauteur'?tiers[2]:0
        wide=view==='generale'?1:view==='cabine'?driverView:0
        update()
        if(essaiReflets.secondary!==enabled)
          window.dispatchEvent(new KeyboardEvent('keydown',{key:'F8'}))
        if(essaiReflets.secondary!==enabled) throw Error('Bascule des vues secondaires')
        renderer.info.reset()
        window.reflection=null
        draw()
        const {calls,triangles}=renderer.info.render
        return {stats:[calls,triangles,...window.reflection,...stockCounts,secondaryStats.shadows,secondaryStats.rear],
          png:canvas.toDataURL().split(',')[1]}
      }
      wide=1
      update()
      draw()
      if(!lighting.enabled) throw Error('Éclairage immersif indisponible')
    }""")
    for view in ('generale','cabine','approche','hauteur','derriere'):
        for enabled in (False,True):
            mode = '1.4' if enabled else '1.3'
            result = page.evaluate('args=>captureStock(...args)',[view,enabled])
            stats = result['stats']
            writer.writerow([view,mode,*stats])
            print(view,mode,*stats,flush=True)
            (out/f'{view}-{mode}.png').write_bytes(base64.b64decode(result['png']))
            if not enabled:
                baseline=stats
            else:
                assert stats[2:7]==baseline[2:7], 'LOD différents'
                if view in ('generale','cabine'):
                    assert stats[0]<baseline[0] and 0<stats[7]<baseline[7]
                if view=='cabine':
                    assert 0<stats[8]<baseline[8]
    assert not errors,errors
    browser.close()
