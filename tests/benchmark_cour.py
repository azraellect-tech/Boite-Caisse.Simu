"""F10 de la cour 17.7 à horloge accélérée. Le rendu WebGL reste réel."""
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
      let time=0
      window.requestAnimationFrame=cb=>raf(()=>cb(time+=20000))
    }else{
      document.addEventListener('DOMContentLoaded',()=>{
        const resize=renderer.setSize.bind(renderer)
        renderer.setSize=(w,h)=>{parent.sizes.push([w,h]);resize(240,135,false)}
        sun.shadow.mapSize.set(256,256)
      })
    }""")
    p.goto(url)
    assert p.evaluate('workshop.ready')
    p.evaluate("""()=>{
      window.sizes=[]
      localStorage.setItem('quai07.career','témoin')
      localStorage.setItem('quai07.lanCareer','témoin')
    }""")
    before=p.evaluate('JSON.stringify(localStorage)')
    p.keyboard.press('F10')
    def select(key,value):
        p.select_option('#bench-'+key,value)
    def count(n):
        assert p.locator('#bench-start').inner_text()==f'Lancer les {n} mesures'
    select('test','yard')
    select('size','720')
    select('stock','144')
    select('duration','15')
    select('led','on')
    select('repeat','1')
    count(2)
    p.click('#bench-start')
    p.wait_for_function("""!document.querySelector('#bench-report').hidden ||
      document.querySelector('#bench-status').textContent.includes('Relance')""",timeout=395000)
    assert p.locator('#bench-report').is_visible(), (p.locator('#bench-status').inner_text(),errors)
    assert all(v==[1280,720] for v in p.evaluate('sizes'))
    with p.expect_download() as save:
        p.click('#bench-export')
    assert 'Cour-17.7-720p' in save.value.suggested_filename
    with save.value.path().open(encoding='utf-8-sig') as file:
        rows=list(csv.DictReader(file,delimiter=';'))
    assert [r['Effet'] for r in rows]==['Jour sec','Nuit pluvieuse'],rows
    for r in rows:
        assert r['Référence']=='Jour sec' and r['Profil']=='Ultra' and r['Vue']=='Cabine',r
        assert r['Palettes']=='144' and r['Durée s']=='15' and r['Rampes LED']=='Oui'
        assert int(r['Appels'])>0 and r['Écart appels %'] and r['Images']=='1'
    assert before==p.evaluate('JSON.stringify(localStorage)')
    assert not errors, errors
    browser.close()
    print('F10 · Cour de jour puis de nuit sous la pluie, deux rendus WebGL, CSV et sauvegardes isolées OK')
