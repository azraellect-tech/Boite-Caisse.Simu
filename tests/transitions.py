"""F10 17.7 · capteur et trajet à horloge contrôlée, sans coût du raster logiciel."""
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
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' else None)
    p.add_init_script("""if(window===top){
      const raf=requestAnimationFrame
      window.frames177=[]
      let t=0
      window.requestAnimationFrame=cb=>cb.name!=='tickTransition'?raf(cb):raf(()=>{
        // Une seule image lente à l'ouverture, attribuée à l'image sortante.
        const dt=({0:33,33:50,83:100,183:817,2000:2000})[t]??1000
        cb(t)
        t+=dt
      })
    }else{
      document.addEventListener('DOMContentLoaded',()=>{
        renderer.render=()=>{}
        renderer.compileAsync=async()=>{}
        const real=draw
        draw=()=>{
          real()
          const gl=renderer.getContext()
          gl.deleteTexture(gl.createTexture())
          parent.frames177.push([cour.state.gate,!!cargo,cargo?.bill?.ref,wide===driverView,!forkCameraScreen.hidden,
             lift,pallets.filter(p=>p.active).length,!!lanOther,cour.state.rain])
        }
      })
    }""")
    p.goto(url)
    assert p.evaluate('workshop.ready')
    p.evaluate("""()=>{
      localStorage.setItem('quai07.career','témoin')
      localStorage.setItem('quai07.lanCareer','témoin')
    }""")
    before=p.evaluate('JSON.stringify(localStorage)')
    p.keyboard.press('F10')
    p.select_option('#bench-test','transitions')
    assert p.locator('#bench-quick').is_visible()
    assert p.locator('#bench-standard').is_hidden()
    assert p.locator('#bench-estimate').inner_text().startswith('Ultra · 45 s')
    p.select_option('#bench-quick-size','720')
    p.select_option('#bench-quick-stock','144')
    p.select_option('#bench-quick-rain','rain')
    p.select_option('#bench-quick-duo','2')
    p.click('#bench-start')
    p.wait_for_function("""!document.querySelector('#bench-report').hidden ||
      document.querySelector('#bench-status').textContent.includes('Relance')""",timeout=125000)
    assert p.locator('#bench-report').is_visible(), (p.locator('#bench-status').inner_text(),errors)
    assert p.locator('#bench-quick-head').is_visible()
    assert p.locator('#bench-report tbody tr').count()==15
    with p.expect_download() as save:
        p.click('#bench-export')
    assert 'Transitions-17.7-720p-45s-144-LED-on-Nuit-Duo' in save.value.suggested_filename
    with save.value.path().open(encoding='utf-8-sig') as file:
        rows=list(csv.DictReader(file,delimiter=';'))
    assert len(rows)==15 and sum(int(r['Durée s']) for r in rows)==45
    assert (rows[1]['Scène'],rows[1]['Max ms'],rows[1]['Instant du pic s'])==('Ouverture est','2000','2')
    assert all(r['Max ms']=='1000' for i,r in enumerate(rows) if i!=1)
    assert [rows[0][k] for k in ('Première image ms','Max première seconde ms','Images > 33 ms','Images > 50 ms','Images > 100 ms')]==['33','817','4','3','2']
    assert rows[1]['Première image ms']==rows[1]['Max première seconde ms']=='2000'
    for i,r in enumerate(rows):
        assert None not in r and r['Profil']=='Ultra' and r['Vue'] in ('Générale','Cabine')
        assert r['Palettes']=='144' and r['Rampes LED']=='Oui' and r['Chariots']=='2'
        if i: assert r['Images > 33 ms']==r['Images > 50 ms']==r['Images > 100 ms']==r['Images']
        assert r['Météo']=='Nuit pluvieuse' and r['Chargement et hall ms']
        assert r['Préparation cour ms'] and int(r['Textures créées'])>=int(r['Images'])
    n=sum(int(r['Images']) for r in rows)
    poses=p.evaluate('frames177')[-n:]
    for r in rows:
        shot=poses[0]
        assert shot[-3:]==[144,True,True],shot
        assert shot[3]==(r['Vue']=='Cabine')
        assert shot[4]==(r['Caméra fourches']=='Oui')
        if r['Scène'] in ['Ouverture est','Réouverture est']: assert shot[0]==.06,shot
        if r['Scène'] in ['Prise de TU1','Reprise de TU1']: assert shot[1:3]==[True,'TU1'],shot
        if r['Scène']=='Dépose': assert not shot[1]
        if r['Scène']=='Caméra des fourches': assert shot[4] and shot[5]>2
        if r['Scène']=='Vue générale': assert not shot[3]
        poses=poses[int(r['Images']):]
    assert not poses
    p.select_option('#bench-test','yard')
    assert p.locator('#bench-standard').is_visible() and p.locator('#bench-quick').is_hidden()
    assert p.locator('#bench-start').inner_text()=='Lancer les 4 mesures'
    assert before==p.evaluate('JSON.stringify(localStorage)')
    assert not errors, errors
    browser.close()
    print('F10 · 15 actions, intervalle lent, charge TU1, duo, nuit, fourches, vue générale et CSV isolé OK')
