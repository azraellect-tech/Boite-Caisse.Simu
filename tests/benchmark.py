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
    page.click('#open-bench')
    page.select_option('#bench-size','720')
    page.click('#bench-start')
    page.wait_for_selector('#bench-report',timeout=150000)
    assert page.evaluate('testSize') == [1280,720]
    assert page.evaluate('pallets.length===freeLoads && JSON.stringify(localStorage)===beforeTest')
    with page.expect_download() as save:
        page.click('#bench-export')
    with save.value.path().open(encoding='utf-8-sig') as file:
        rows=list(csv.DictReader(file,delimiter=';'))
    assert [r['Palettes'] for r in rows]==['2','2','72','72','144','144']
    assert [r['Stock'] for r in rows]==['Individuel','Groupé']*3
    for i,r in enumerate(rows):
        counts=[int(r[k]) for k in ('Proches','Intermédiaires','Lointaines')]
        assert sum(counts)==int(r['Palettes'])
        if i%2==0:
            assert int(r['Regroupées'])==0
        else:
            assert counts==[int(rows[i-1][k]) for k in ('Proches','Intermédiaires','Lointaines')]
            assert int(r['Regroupées'])>0
    assert int(rows[5]['Lointaines'])>0
    # Le frustum élimine une travée entière ou la conserve, ombres comprises.
    assert int(rows[5]['Triangles'])<=1.03*int(rows[4]['Triangles'])
    assert int(rows[5]['Appels'])<.8*int(rows[4]['Appels'])
    page.keyboard.press('Escape')
    page.click('#start')
    assert page.evaluate('!front.hidden') is False
    assert not errors,errors
    browser.close()
    print('Six mesures, CSV, annulation et isolation du stock et des sauvegardes OK')
