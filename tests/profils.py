"""Essai 7.2. Vérifier les profils en conduite, leur mémoire et l’export F10."""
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
    p.on('console',lambda m:errors.append(m.text[:800]) if m.type=='error' else None)
    # Horloge accélérée pour le plan et le CSV. Le rendu WebGL s’exécute réellement.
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
    ev=p.evaluate
    assert ev('workshop.ready')
    levels=ev('lighting.levels')
    def supported(n):
        return max(v for v in levels if v<=n)
    assert ev('film.profile')=='ultra' and ev('film.samples')==supported(4)
    assert ev("qualityProfiles.samples('4',{levels:[0,2]})===2 && qualityProfiles.samples('2',{levels:[0,4]})===0")
    assert ev("film.custom===null && !localStorage.getItem('quai07.display')")
    p.keyboard.press('F10')
    p.select_option('#bench-test','profiles-custom')
    assert p.locator('#bench-start').is_disabled()
    p.keyboard.press('Escape')
    # Une installation 7.1 retrouve ses choix en Personnalisé, sans écrasement.
    ev("""()=>{
      localStorage.setItem('quai07.display',JSON.stringify({tone:'ACES',aa:'0',materials:'3',fx:{steps:12}}))
      localStorage.setItem('quai07.career','témoin')
    }""")
    p.reload()
    assert ev('workshop.ready')
    assert ev("film.profile==='ultra' && film.name==='AgX' && film.custom.tone==='ACES'")
    p.click('#options')
    p.select_option('#graphics-profile','custom')
    assert ev("film.name==='ACES' && film.fx.steps===12 && film.materials==='3' && film.samples===0")
    p.select_option('#graphics-profile','eco')
    p.click('#film-open')
    assert p.locator('#film-profile').input_value()=='eco'
    assert ev("film.name==='AgX' && film.light==='4' && film.models==='6' && film.materials==='3' && !film.samples")
    assert ev("film.fx.ao==='off' && film.fx.impacts && film.fx.wear && !film.fx.dust && !film.fx.docks && !film.fx.beacons")
    p.select_option('#film-profile','balanced')
    assert ev("film.fx.ao==='ssao' && film.fx.dust && film.fx.docks && !film.fx.beacons && film.light==='5'")
    assert ev('film.samples')==supported(2)
    p.select_option('#film-profile','ultra')
    p.select_option('#film-tone','ACES')
    p.select_option('#film-steps','12')
    p.select_option('#film-glow','0.5')
    p.select_option('#film-aa','0')
    p.uncheck('#film-contact')
    assert p.locator('#graphics-profile').input_value()=='custom'
    p.keyboard.press('Escape')
    p.uncheck('#shadow-option')
    p.select_option('#graphics-profile','balanced')
    p.reload()
    assert ev("film.profile==='balanced' && film.name==='AgX' && renderer.shadowMap.enabled && film.contacts")
    assert ev("film.custom.tone==='ACES' && !film.custom.shadows && !film.custom.contact && film.custom.fx.steps===12")
    before=ev('JSON.stringify(localStorage)')
    p.keyboard.press('F10')
    p.select_option('#bench-test','profiles')
    p.select_option('#bench-stock','144')
    p.select_option('#bench-led','both')
    assert p.locator('#bench-start').inner_text()=='Lancer les 24 mesures'
    assert '8 min' in p.locator('#bench-estimate').inner_text()
    p.select_option('#bench-test','custom')
    assert p.locator('#bench-start').inner_text()=='Lancer les 16 mesures'
    p.select_option('#bench-test','profiles-custom')
    assert p.locator('#bench-start').inner_text()=='Lancer les 32 mesures'
    p.select_option('#bench-led','on')
    assert p.locator('#bench-start').inner_text()=='Lancer les 16 mesures'
    p.click('#bench-start')
    p.wait_for_function("""!document.querySelector('#bench-report').hidden ||
      document.querySelector('#bench-status').textContent.includes('Relance')""",timeout=350000)
    assert p.locator('#bench-report').is_visible(), (p.locator('#bench-status').inner_text(),errors)
    with p.expect_download() as save:
        p.click('#bench-export')
    assert 'Quatre-Profils-8.1-' in save.value.suggested_filename
    with save.value.path().open(encoding='utf-8-sig') as file:
        rows=list(csv.DictReader(file,delimiter=';'))
    assert len(rows)==16
    for i,r in enumerate(rows):
        j=i%4
        assert r['Profil']==['Ultra','Équilibré','Économique','Personnalisé'][j] and r['Référence']=='Ultra'
        assert (r['Vue'],r['Scène'])==('Générale' if i<8 else 'Cabine','Stock' if i%8<4 else 'Quai · gyrophare')
        assert r['Palettes']=='144' and r['Rampes LED']=='Oui'
        assert r['Mode']==('ACES' if j==3 else 'AgX')
        assert int(r['MSAA'])==[supported(4),supported(2),0,0][j]
        assert int(r['MSAA demandé'])==[4,2,0,0][j]
        assert r['Occlusion']==['GTAO','SSAO','Sans','GTAO'][j]
        assert r['Modèles']=='6' and r['Matériaux']==('3' if j==2 else '4')
        assert r['Éclairage']==('4' if j==2 else '5')
        assert r['Ombres gyrophares']==('Oui' if j==0 else 'Non')
        assert r['Ombres dynamiques']==r['Contacts détaillés']==('Non' if j==3 else 'Oui')
        assert r['Halos']==('0,5' if j==3 else '1')
        assert r['Pas volumétriques']==('12' if j==3 else '20')
        assert r['Usure protections']==r['Impacts']=='Oui'
        assert r['Poussières']==r['Brume quais']==('Non' if j==2 else 'Oui')
        ref=rows[i-j]
        if not j:
            assert r['Écart FPS %']==r['Écart JS %']==r['Écart P99 %']=='0'
        diff=100*(int(r['Appels'])/int(ref['Appels'])-1)
        assert abs(diff-float(r['Écart appels %'].replace(',','.')))<.001
    p.keyboard.press('Escape')
    assert ev('JSON.stringify(localStorage)')==before
    assert ev("film.profile==='balanced' && film.name==='AgX'")
    assert not errors,errors
    browser.close()
    print('Ultra par défaut, trois profils fixes, migration et rappel du profil personnel, CSV et isolation F10 OK')
