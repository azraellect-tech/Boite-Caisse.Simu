"""F10 de la phase 8 à horloge accélérée. Le rendu WebGL reste réel."""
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
    select('test','final')
    select('led','off')
    select('stock','all')
    count(27)
    select('stock','144')
    count(9)
    select('led','both')
    select('size','both')
    select('repeat','3')
    count(108)
    select('test','origin')
    count(48)
    select('test','circuit')
    select('quality','fixed')
    count(252)
    select('route','duo')
    count(36)
    select('quality','four')
    assert p.locator('#bench-start').is_disabled()
    select('test','final')
    select('size','720')
    select('led','on')
    select('repeat','1')
    count(9)
    p.click('#bench-start')
    p.wait_for_function("""!document.querySelector('#bench-report').hidden ||
      document.querySelector('#bench-status').textContent.includes('Relance')""",timeout=395000)
    assert p.locator('#bench-report').is_visible(), (p.locator('#bench-status').inner_text(),errors)
    assert p.evaluate('sizes')==[[1280,720]]*4
    with p.expect_download() as save:
        p.click('#bench-export')
    assert 'Bilan-8.1-720p' in save.value.suggested_filename
    with save.value.path().open(encoding='utf-8-sig') as file:
        rows=list(csv.DictReader(file,delimiter=';'))
    assert len(rows)==9
    for i,r in enumerate(rows):
        assert None not in r and r['Passage']=='1' and r['Images']=='1'
        assert (r['Largeur'],r['Hauteur'],r['Palettes'],r['Rampes LED'])==('1280','720','144','Oui')
        assert r['Profil']==('Phase 0' if i in (0,2) else 'Ultra')
        assert r['Référence']==('Phase 0' if i<4 else '')
        if i in (0,2):
            assert r['Révision moteur']=='9e77418' and r['Appels ombres']=='' and r['Écart FPS %']=='0'
        elif i in (1,3):
            assert r['Mode']=='AgX' and r['Occlusion']=='GTAO'
            d=100*(int(r['Appels'])/int(rows[i-1]['Appels'])-1)
            assert d<0 and abs(float(r['Écart appels %'].replace(',','.'))-d)<.001
        else:
            assert r['Écart FPS %']==r['Écart JS %']==r['Écart P95 %']==''
        assert r['Chariots']==('2' if i==8 else '1')
        assert r['Coupure E03']==('Oui' if i==7 else 'Non')
        assert r['Caméra fourches']==('Oui' if i==4 else 'Non')
        assert int(r['Appels'])>0 and r['Préparation ms']
    assert [r['Vue'] for r in rows]==['Générale']*2+['Cabine']*3+['Suivi','Suivi','Cabine','Suivi']
    select('test','circuit')
    select('quality','ultra')
    assert p.locator('#bench-start').inner_text()=='Lancer la mesure'
    select('repeat','3')
    select('size','both')
    count(6)
    p.click('#bench-start')
    p.wait_for_function("""!document.querySelector('#bench-report').hidden ||
      document.querySelector('#bench-status').textContent.includes('Relance')""",timeout=170000)
    assert p.locator('#bench-report').is_visible(), (p.locator('#bench-status').inner_text(),errors)
    with p.expect_download() as save:
        p.click('#bench-export')
    assert '1080p-720p' in save.value.suggested_filename and '-x3' in save.value.suggested_filename
    with save.value.path().open(encoding='utf-8-sig') as file:
        seq=list(csv.DictReader(file,delimiter=';'))
    assert [(r['Hauteur'],r['Passage']) for r in seq]==[(h,i) for h in ('1080','720') for i in ('1','2','3')]
    assert p.evaluate('sizes.slice(4)')==[[1920,1080],[1280,720]]
    assert all(r['Chariots']=='2' and r['Référence']=='' for r in seq)
    p.keyboard.press('Escape')
    assert p.evaluate('JSON.stringify(localStorage)')==before
    assert p.evaluate("film.profile==='ultra' && pallets.length===freeLoads && !lanRole")
    assert not errors, errors
    browser.close()
    print('Bilan phase 8, référence historique, 7 scènes, profils et CSV isolé OK')
