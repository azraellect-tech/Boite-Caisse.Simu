"""F10 8.1. Rendu WebGL réel à taille réduite et horloge accélérée."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
import csv

root=Path(__file__).resolve().parents[1]/'public'
url='http://quai.test/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(viewport={'width':1280,'height':720})
    p.route(url+'**',lambda r:r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:550]) if m.type=='error' else None)
    p.add_init_script("""if(window===top){
      const raf=requestAnimationFrame
      let time=0
      window.framesSeen=[]
      // Le suivi du navigateur partage la même image avec le benchmark.
      // Deux callbacks de la même image reçoivent le même temps.
      let last
      window.requestAnimationFrame=cb=>raf(now=>{
        if(now!==last){last=now;time+=7500}
        cb(time)
      })
    }else{
      document.addEventListener('DOMContentLoaded',()=>{
        const resize=renderer.setSize.bind(renderer),render=renderer.render.bind(renderer)
        renderer.setSize=()=>resize(320,180,false)
        sun.shadow.mapSize.set(256,256)
        renderer.render=(s,c)=>{
          if(c===forkCamera && !renderer.info.autoReset){
            if(!renderer.getScissorTest() || forkCameraScreen.hidden || cargo && !cargo.model.visible)
              throw Error('Image de prise incomplète')
            parent.framesSeen.push([essaiReflets.legacyFork,scene.matrixWorldAutoUpdate,
              !!stockInstances.parent,!!cargo,lift,z,c.matrixWorld.toArray(),c.projectionMatrix.toArray()])
          }
          return render(s,c)
        }
      })
    }""")
    p.goto(url)
    assert p.evaluate("workshop.ready")
    original=p.evaluate("JSON.stringify(localStorage)")
    p.keyboard.press('F10')
    assert p.locator('#bench-test').input_value()=='fork'
    assert p.locator('#bench-stock').input_value()=='144'
    assert p.locator('#bench-led').input_value()=='both'
    assert p.locator('#bench-start').inner_text()=='Lancer les 4 mesures'
    assert '1 min 20 s' in p.locator('#bench-estimate').inner_text()
    p.select_option('#bench-stock','all')
    p.select_option('#bench-size','both')
    p.select_option('#bench-repeat','3')
    assert p.locator('#bench-start').inner_text()=='Lancer les 72 mesures'
    p.select_option('#bench-stock','144')
    p.select_option('#bench-size','1080')
    p.select_option('#bench-repeat','1')
    p.click('#bench-start')
    p.wait_for_function("""!document.querySelector('#bench-report').hidden ||
      document.querySelector('#bench-status').textContent.includes('Relance')""",timeout=385000)
    assert p.locator('#bench-fork-head').is_visible(), (p.locator('#bench-status').inner_text(),errors)
    assert p.locator('#bench-report tbody tr').count()==4
    frames=p.evaluate('framesSeen')
    assert len(frames)==12,[f[:6] for f in frames]
    with p.expect_download() as save:
        p.click('#bench-export')
    assert 'Fourches-8.1-1080p-15s-144-LED-both' in save.value.suggested_filename
    with save.value.path().open(encoding='utf-8-sig') as file:
        rows=list(csv.DictReader(file,delimiter=';'))
    assert len(rows)==4
    for i,r in enumerate(rows):
        assert None not in r and r['Profil']=='Ultra' and r['Caméra fourches']=='Oui'
        assert r['Référence']=='8.0 · Initiale' and r['Vue']=='Cabine'
        assert r['Rampes LED']==('Oui' if i>=2 else 'Non')
        assert r['Rendu fourches']==('8.1 · Optimisée' if i%2 else '8.0 · Initiale')
        assert r['Images > 20 ms %']=='100' and r['JS fourches ms']
        group=frames[3*i:3*i+3]
        assert [f[3] for f in group]==[False,True,False]
        assert all(f[:3]==[i%2==0,i%2==0,i%2==1] for f in group)
        if i%2:
            assert [f[3:] for f in group]==[f[3:] for f in frames[3*i-3:3*i]]
        for k in ('appels','triangles','appels fourches','triangles fourches'):
            value=int(r[k.capitalize()])
            ref=int(rows[i-i%2][k.capitalize()])
            diff=100*(value/ref-1)
            assert abs(float(r['Écart '+k+' %'].replace(',','.'))-diff)<.001
            assert value>0 and (not i%2 or diff<0),(k,r)
    p.keyboard.press('Escape')
    assert p.evaluate('JSON.stringify(localStorage)')==original
    assert p.evaluate("film.profile==='ultra' && !forkCameraEnabled && !lanRole")
    assert not errors,errors
    browser.close()
    print('Caméra active, poses identiques, lots partagés, comptages et CSV 8.0 / 8.1 OK')
