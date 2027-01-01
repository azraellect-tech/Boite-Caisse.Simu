"""Benchmark en horloge accélérée. Les FPS simulés ne servent pas à évaluer le GPU."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
import csv

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width':1280,'height':720})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    page.add_init_script("""if(window===top){
      const raf=requestAnimationFrame
      let time=0
      window.requestAnimationFrame=callback=>raf(()=>callback(time+=30000))
    } else {
      // Réduire le coût du raster logiciel en CI. Conserver la projection et le vrai rendu.
      document.addEventListener('DOMContentLoaded',()=>{
        const resize=renderer.setSize.bind(renderer)
        renderer.setSize=(w,h)=>{parent.testSize=[w,h];resize(320,180,false)}
      })
    }""")
    page.goto(url)
    page.evaluate("""()=>{
      localStorage.setItem('quai07.career','témoin solo')
      localStorage.setItem('quai07.immersive','off')
      window.beforeTest=JSON.stringify(localStorage)
    }""")
    page.keyboard.press('F10')
    page.click('#bench-start')
    page.keyboard.press('Escape')
    page.wait_for_selector('#bench iframe',state='detached')
    page.keyboard.press('F10')
    page.select_option('#bench-size','720')
    page.select_option('#bench-test','models')
    page.select_option('#bench-stock','all')
    page.select_option('#bench-led','on')
    page.click('#bench-start')
    page.wait_for_selector('#bench-report',timeout=300000)
    assert page.evaluate('testSize') == [1280,720]
    assert page.evaluate('pallets.length===freeLoads && JSON.stringify(localStorage)===beforeTest')
    with page.expect_download() as save:
        page.click('#bench-export')
    with save.value.path().open(encoding='utf-8-sig') as file:
        rows=list(csv.DictReader(file,delimiter=';'))
    assert [r['Palettes'] for r in rows]==['2','2','72','72','144','144']*2
    assert [r['Mode'] for r in rows]==['AgX']*12
    assert [r['Matériaux'] for r in rows]==['4']*12
    assert [r['Éclairage'] for r in rows]==['5']*12
    assert [r['Modèles'] for r in rows]==['5','6']*6
    assert all(r['Rampes LED']=='Oui' for r in rows)
    assert 'Modeles-8' in save.value.suggested_filename
    assert [r['Vue'] for r in rows]==['Générale']*6+['Cabine']*6
    for i,r in enumerate(rows):
        before=rows[i-i%2]
        assert r['Référence']==before['Référence'] and 'Origine' in before['Référence']
        for key in ('Proches','Intermédiaires','Lointaines','Regroupées','MSAA'):
            assert r[key]==before[key]
        for key in ('Appels','Triangles'):
            diff=100*(int(r[key])/int(before[key])-1)
            assert abs(float(r['Écart '+key.lower()+' %'].replace(',','.'))-diff)<.001
        if i%2:
            assert r['Triangles']!=before['Triangles']
            assert int(r['Appels'])<int(before['Appels'])
        assert int(r['Travées couvertes'])==24 and int(r['Travées D couvertes'])==6
        assert int(r['Contacts pneus'])==4 and int(r['Contacts pieds'])==9*int(r['Palettes'])
        assert (int(r['Appels rétros'])>0)==(r['Vue']=='Cabine')
        assert int(r['Appels ombres'])>0
        if not int(r['Mesures GPU']):
            assert r['GPU ms']==r['Écart GPU %']==''
        if not i%2:
            assert r['Écart FPS %']==r['Écart JS %']=='0'
    page.keyboard.press('Escape')
    # Première compilation des programmes Ultra après la série sur GPU logiciel.
    page.click('#start',timeout=90000)
    assert page.evaluate('!front.hidden') is False
    assert not errors,errors
    browser.close()
    print('Douze mesures, CSV, annulation et isolation du stock et des sauvegardes OK')
