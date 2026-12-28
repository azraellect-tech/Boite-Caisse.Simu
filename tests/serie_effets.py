"""F10, plans de mesure, référence par scène et CSV de la série 7.1."""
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
    p.on('console',lambda m:errors.append(m.text[:550]) if m.type=='error' else None)
    # Le temps mesuré est simulé. Le moteur, les variantes et la composition sont réels.
    p.add_init_script("""if(window===top){
      const raf=requestAnimationFrame
      let time=0
      window.requestAnimationFrame=cb=>raf(()=>cb(time+=20000))
    }else{
      document.addEventListener('DOMContentLoaded',()=>{
        const resize=renderer.setSize.bind(renderer)
        renderer.setSize=()=>resize(208,117,false)
        sun.shadow.mapSize.set(256,256)
      })
    }""")
    p.goto(url)
    p.keyboard.press('F10')
    p.select_option('#bench-stock','all')
    p.select_option('#bench-led','off')
    p.select_option('#bench-test','profiles')
    assert p.locator('#bench-start').inner_text()=='Lancer les 36 mesures'
    p.select_option('#bench-test','ao')
    assert p.locator('#bench-start').inner_text()=='Lancer les 18 mesures'
    for name in ['ssao','gtao','dust','impacts','wear','docks','beacons','steps','all']:
        p.select_option('#bench-test',name)
        assert p.locator('#bench-start').inner_text()=='Lancer les 12 mesures'
    p.select_option('#bench-test','suite')
    p.select_option('#bench-led','both')
    assert p.locator('#bench-start').inner_text()=='Lancer les 144 mesures'
    p.select_option('#bench-led','on')
    p.select_option('#bench-stock','144')
    assert p.locator('#bench-start').inner_text()=='Lancer les 24 mesures'
    assert '8 min' in p.locator('#bench-estimate').inner_text()
    before=p.evaluate('JSON.stringify(localStorage)')
    p.click('#bench-start')
    p.wait_for_function("""!document.querySelector('#bench-report').hidden ||
      document.querySelector('#bench-status').textContent.includes('Relance')""",timeout=420000)
    assert p.locator('#bench-report').is_visible(), (p.locator('#bench-status').inner_text(),errors)
    with p.expect_download() as save:
        p.click('#bench-export')
    with save.value.path().open(encoding='utf-8-sig') as file:
        rows=list(csv.DictReader(file,delimiter=';'))
    assert len(rows)==24
    for i,r in enumerate(rows):
        assert r['Palettes']=='144' and r['Rampes LED']=='Oui'
        assert (r['Mode'],r['Matériaux'],r['Éclairage'],r['Modèles'])==('AgX','4','5','6')
        assert r['Vue']==('Générale' if i<12 else 'Cabine')
        assert r['Gyrophare actif']==('Oui' if i%12>=8 else 'Non')
        assert r['Pas volumétriques']==('12' if i%12==5 else '20')
        if i%12 in (0,8):
            ref=r
            assert r['Effet']=='Phase 6' and r['Écart FPS %']=='0'
        assert r['Scène']==ref['Scène']
        assert abs(float(r['Écart appels %'].replace(',','.'))-100*(int(r['Appels'])/int(ref['Appels'])-1))<.001
        if i%12 in (1,2):
            assert r['Occlusion']==('SSAO' if i%12==1 else 'GTAO')
            assert int(r['Appels'])==int(ref['Appels'])+2
        if i%12 in (7,11):
            assert all(r[k]=='Oui' for k in ['Poussières','Impacts','Usure protections','Brume quais','Ombres gyrophares'])
    assert p.evaluate('JSON.stringify(localStorage)')==before
    assert not errors,errors
    browser.close()
    print('F10 · 8 tests isolés, série complète, références stock et quai, CSV de 24 passages OK')
