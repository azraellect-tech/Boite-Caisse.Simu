"""Comparer les trois profils de la 7.2 et le rendu complet de référence en 1080p."""
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright
import base64
import csv

root=Path(__file__).resolve().parents[1]/'public'
out=Path(argv[1])
out.mkdir(parents=True,exist_ok=True)
url='http://quai.test/'
with sync_playwright() as pw, (out/'comparaison.csv').open('w', encoding='utf-8-sig',newline='') as report:
    writer=csv.writer(report,delimiter=';')
    writer.writerow(['Vue','Profil','MSAA demandé','MSAA','Occlusion','Matériaux','Éclairage','Appels',
                     'Triangles','Appels ombres','Appels rétros','Palettes'])
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(viewport={'width':1280,'height':720})
    p.route(url+'**',lambda r:r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    errors=[]
    p.on('console',lambda m:errors.append(m.text[:900]) if m.type=='error' else None)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)
    assert p.evaluate("workshop.ready")
    p.click('#options')
    p.locator('#settings').screenshot(path=out/'options.png')
    p.click('#film-open')
    p.locator('#film-dialog').screenshot(path=out/'rendu.png')
    p.keyboard.press('Escape')
    p.keyboard.press('Escape')
    p.keyboard.press('F10')
    p.select_option('#bench-stock','144')
    p.select_option('#bench-led','both')
    p.locator('#bench').screenshot(path=out/'benchmark.png')
    p.keyboard.press('Escape')
    p.evaluate("""()=>new Promise(resolve=>{
      const view=document.createElement('iframe')
      view.onload=()=>resolve(true)
      view.src='?benchmark'
      document.body.append(view)
    })""")
    f=p.frames[1]
    assert f.evaluate('essaiReflets.ready')
    f.evaluate("""()=>{
      essaiReflets.prepare(1080)
      renderer.info.autoReset=false
      window.captureProfile=(name,id)=>{
        const cab=!['generale','arriere'].includes(name)
        const dock=name==='quai'
        const task={...profileBenchmark(id==='all'?'ultra':id),count:144,cab,dock,leds:true}
        if(id==='all') task.profile='all'
        if(id==='ultra'){
          lift=0
          resetDriver()
          resetPlacementView()
          essaiReflets.stage(task,true)
          if(name==='hauteur'){
            lift=levels[3]
            head.tilt=.55
          }
          if(name==='arriere'){
            wide=0
            x=bays[2].x
            z=bays[2].z-2.7
          }
          // Stabiliser le niveau de détail à la pose finale et conserver
          // cette même caméra pour les trois profils.
          if(name==='hauteur' || name==='arriere'){
            update()
            draw()
          }
        } else {
          film.test(task.mode,task.samples,task.materials,task.phase,task.models,task.profile)
        }
        particles.reset()
        essaiReflets.animate(0)
        essaiReflets.animate(.295)
        renderer.info.reset()
        draw()
        if(!graphics.detailed || !workshop.active || !lighting.enabled ||
          indirect.enabled!==(task.phase==='5') || graphics.enhanced!==(task.materials==='4') ||
          renderer.getContext().getError()) throw Error('Rendu incomplet · '+id)
        const stats=[film.samples,film.fx.ao,film.materials,film.light,renderer.info.render.calls,
          renderer.info.render.triangles,secondaryStats.shadows,secondaryStats.rear,pallets.filter(p=>p.active).length]
        return [stats,canvas.toDataURL().split(',')[1]]
      }
    }""")
    for view in ['quai','approche','generale','hauteur','arriere']:
        images=set()
        ids=['ultra','balanced','eco']
        if view=='quai':
            ids.insert(1,'all')
        for profile in ids:
            stats,png=f.evaluate('a=>captureProfile(...a)',[view,profile])
            assert not errors,errors
            assert stats[-1]==144
            if profile=='all':
                assert png==ultra, 'Ultra doit conserver le rendu Tout · GTAO à MSAA égal'
                print('Ultra et Tout · GTAO identiques au quai',flush=True)
                continue
            if profile=='ultra':
                ultra=png
            assert png not in images, (view,profile,'Rendu identique')
            images.add(png)
            label,samples=f.evaluate('id=>[qualityProfiles.labels[id],qualityProfiles.preset(id).aa]',profile)
            writer.writerow([view,label,samples,*stats])
            print(view,profile,*stats,flush=True)
            (out/f'{view}-{profile}.png').write_bytes(base64.b64decode(png))
    browser.close()
