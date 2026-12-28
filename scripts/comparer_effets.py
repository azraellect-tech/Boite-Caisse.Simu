"""Captures 1080p des effets isolés, mêmes poses et horloge dans chaque groupe."""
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
views = {
    'generale': ['ssao','gtao','steps','all'],
    'cabine': ['ssao','gtao','dust','steps','all'],
    'quai': ['docks','beacons','impacts','all'],
    'protections': ['wear','all'],
    'baies': ['dust','steps','all'],
    'depose': ['ssao','gtao']
}
with sync_playwright() as pw, (out/'comparaison.csv').open('w', encoding='utf-8-sig', newline='') as report:
    writer = csv.writer(report, delimiter=';')
    writer.writerow(['Vue','Effet','Appels','Triangles','Appels ombres','Appels rétros','Occlusion','Pas','Palettes'])
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width':1280,'height':720})
    p.route(url+'**',lambda r:r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    errors=[]
    p.on('console', lambda m:errors.append(m.text[:900]) if m.type=='error' else None)
    p.on('pageerror', lambda e:errors.append(str(e)))
    p.goto(url)
    p.evaluate("""()=>new Promise(resolve=>{
      const view=document.createElement('iframe')
      view.onload=()=>resolve(true)
      view.src='?benchmark'
      document.body.append(view)
    })""")
    f = p.frames[1]
    assert f.evaluate('essaiReflets.ready')
    f.evaluate("""()=>{
      essaiReflets.prepare(1080)
      renderer.info.autoReset=false
      const task={mode:film.names.indexOf('AgX'),materials:'4',phase:'5',models:'6',
        count:144,leds:false,samples:film.samples}
      window.captureFX=(name,profile)=>{
        const cab=!['generale','depose'].includes(name)
        const dock=name==='quai'
        if(profile==='base'){
          resetPlacementView()
          resetDriver()
          essaiReflets.stage({...task,cab,dock,profile},true)
          if(name==='protections'){
            x=bays[2].x+spacing/2-.6
            z=bays[2].z+2.55
            head.tilt=-.67
            head.turn=-.20
            update()
          }
          if(name==='baies'){
            x=-9;z=-4;heading=Math.PI
            head.tilt=.28
            update()
          }
          if(name==='depose'){
            wide=0
            x=bays[2].x;z=bays[2].z+4.1
            update()
            placement.progress=.76
            fade(cabSurfaces,.34)
            cabDepth.visible=true
          }
        }
        film.test(task.mode,task.samples,'4','5','6',profile)
        particles.reset()
        essaiReflets.animate(0)
        essaiReflets.animate(.295)
        renderer.info.reset()
        draw()
        if(!graphics.enhanced || !workshop.active || !indirect.enabled || renderer.getContext().getError())
          throw Error('Rendu incomplet · '+name+' · '+profile)
        const stats=[renderer.info.render.calls,renderer.info.render.triangles,secondaryStats.shadows,
          secondaryStats.rear,film.fx.ao,film.fx.steps,pallets.filter(p=>p.active).length]
        return [stats,canvas.toDataURL().split(',')[1]]
      }
    }""")
    for view,profiles in views.items():
        for profile in ['base',*profiles]:
            stats,png = f.evaluate('args=>captureFX(...args)',[view,profile])
            assert not errors,errors
            assert stats[-1]==144
            writer.writerow([view,profile,*stats])
            print(view,profile,*stats,flush=True)
            (out/f'{view}-{profile}.png').write_bytes(base64.b64decode(png))
            if profile=='base':
                ref,previous=stats,png
            elif view=='depose':
                assert ref[:2]==stats[:2] and previous==png, 'AO en dépose transparente'
            else:
                assert png!=previous, (view,profile,'Rendu identique')
                if profile in ('ssao','gtao'):
                    assert stats[0]==ref[0]+2 and stats[1]==ref[1]+2
    browser.close()
