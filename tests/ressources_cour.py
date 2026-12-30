"""F10 Ultra · contrôler le travail WebGL à 144 palettes, sans chronométrer le GPU."""
import csv
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

url='http://quai.test/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(viewport={'width':1280,'height':720},offline=True)
    p.route(url+'**',lambda r:r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' else None)
    # Une image par action, trois au changement de vue. Ne pas interpréter
    # les durées de ce test. Three.js soumet les vrais lots et lie les programmes.
    p.add_init_script("""if(window===top){
      const raf=requestAnimationFrame
      const times=[0,2000,4000,6000,9000,12000,16000,20000,23000,25000,27000,
        31000,32500,33500,35000,35017,35034,39000,41000,45000]
      window.requestAnimationFrame=cb=>cb.name==='tickTransition'?raf(()=>cb(times.shift())):raf(cb)
    }else{
      document.addEventListener('DOMContentLoaded',()=>{
        const gl=renderer.getContext()
        for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']) gl[k]=()=>{}
        const real=draw
        draw=()=>{
          real()
          const issue=gl.getError()
          if(issue) throw Error('WebGL '+issue)
        }
      })
    }""")
    p.goto(url)
    assert p.evaluate('workshop.ready')
    p.keyboard.press('F10')
    p.select_option('#bench-test','transitions')
    for field,value in [('size','1080'),('rain','rain'),('stock','144'),('duo','2'),('led','on')]:
        p.select_option('#bench-quick-'+field,value)
    p.click('#bench-start')
    p.wait_for_function("""!document.querySelector('#bench-report').hidden ||
      document.querySelector('#bench-status').textContent.includes('Relance')""",timeout=240000)
    assert p.locator('#bench-report').is_visible(), (p.locator('#bench-status').inner_text(),errors)
    with p.expect_download() as save:
        p.click('#bench-export')
    with save.value.path().open(encoding='utf-8-sig') as file:
        rows={r['Scène']:r for r in csv.DictReader(file,delimiter=';')}
    assert len(rows)==17 and not errors,errors
    for name in ['Hall au repos','Ouverture est','Réouverture est','Prise de TU1','Levée de 1,90 m',
                 'Caméra des fourches','Caméra réactivée','Vue générale']:
        r=rows[name]
        assert r['Profil']=='Ultra' and r['Chariots']=='2' and r['Palettes']=='144'
        assert r['Programmes créés']==r['Textures créées']=='0',name
        assert int(r['Appels'])>0 and int(r['Triangles'])>0
    hall=rows['Hall au repos']
    assert int(hall['Tampons préparation'])>0 and int(hall['VAO préparation'])>0
    gate=rows['Ouverture est']
    assert int(gate['Rétros rendus première image'])==2 and 0<int(gate['Appels rétros'])<1286
    plan=rows['Vue générale']
    assert plan['Images']=='3' and plan['Rétros rendus première image']=='0'
    assert plan['Tampons créés']==plan['Atlas redessinés première image']=='0'
    assert int(plan['VAO créés'])<64 and int(plan['Lots recalculés première image'])>0
    print('Hall, seuil et panorama OK · appels rétros',gate['Appels rétros'],
          '· tampons et VAO du panorama',plan['Tampons créés'],plan['VAO créés'])
    browser.close()
