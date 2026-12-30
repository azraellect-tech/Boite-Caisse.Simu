"""F10 17.7.10 · capteur et trajet à horloge contrôlée, sans coût du raster logiciel."""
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
        // 350 ms à la première activation, 17 ms à la suivante. La première
        // image n'est ni la plus lente ni la plus rapide du premier passage.
        const dt=({0:33,33:50,83:100,183:817,2000:2000,31000:350,31350:150,
                   32500:1000,33500:17,33517:483,35000:17,35017:1383,36400:600})[t]??1000
        cb(t)
        t+=dt
      })
    }else{
      document.addEventListener('DOMContentLoaded',()=>{
        let cold=true,panorama=0
        renderer.getContext().linkProgram=()=>{}
        const context=renderer.getContext()
        const methods=['linkProgram','createTexture','createBuffer','createVertexArray']
        const originals=methods.map(m=>context[m])
        parent.restored177=()=>methods.every((m,i)=>context[m]===originals[i]) && !renderProbe.active
        renderer.render=(world,eye)=>{
          if(eye===forkCamera) {
            renderer.info.render.calls+=7
            if(cold) renderer.getContext().linkProgram()
            cold=false
          }
        }
        renderer.compileAsync=async()=>{}
        const real=draw
        draw=()=>{
          real()
          const gl=renderer.getContext()
          gl.deleteTexture(gl.createTexture())
          if(renderProbe.active) {
            // Un seul pic décalé dans le panorama. La dernière image de la
            // scène a d'autres compteurs et ne doit pas écraser le pic.
            if(wide===1) {
              panorama++
              renderProbe.bays=panorama
              renderProbe.atlases=panorama===2?2:0
              if(panorama===1) gl.deleteBuffer(gl.createBuffer())
              if(panorama===2) {
                gl.linkProgram()
                gl.deleteTexture(gl.createTexture())
                gl.deleteVertexArray(gl.createVertexArray())
                gl.deleteBuffer(gl.createBuffer())
                gl.deleteBuffer(gl.createBuffer())
                renderer.info.render.calls+=131
              }
            }
          }
          parent.frames177.push([cour.state.gate,!!cargo,cargo?.bill?.ref,wide===driverView,!forkCameraScreen.hidden,
             lift,x,z,heading,lanOther?.x,cour.state.traffic.bypass.s,
             pallets.filter(p=>p.active).length,!!lanOther,cour.state.rain])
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
    assert p.locator('#bench-report tbody tr').count()==17
    assert p.locator('#bench-comparisons').is_visible()
    assert p.evaluate('restored177()')
    assert 'Ouverture est' in p.locator('#bench-diagnostic-title').inner_text()
    assert p.evaluate("document.activeElement.id")== 'bench-export'
    assert '350 → 17 ms (-333 ms)' in p.locator('#bench-fourches-diff').inner_text()
    assert '-1' in p.locator('#bench-porte-diff').inner_text()
    with p.expect_download() as save:
        p.keyboard.press('Enter')
    assert 'Transitions-17.7.10-720p-45s-144-LED-on-Nuit-Duo' in save.value.suggested_filename
    with save.value.path().open(encoding='utf-8-sig') as file:
        reader=csv.DictReader(file,delimiter=';')
        rows=list(reader)
        assert len(set(reader.fieldnames))==len(reader.fieldnames)
        assert reader.fieldnames[58]=='Écart max première seconde ms'
    def num(value):
        return float(value.replace(',','.'))
    assert len(rows)==17 and sum(num(r['Durée s']) for r in rows)==45
    assert (rows[1]['Scène'],rows[1]['Max ms'],rows[1]['Instant du pic s'])==('Ouverture est','2000','2')
    assert all(r['Max ms']=='1000' for i,r in enumerate(rows) if i not in (1,14))
    assert [rows[0][k] for k in ('Première image ms','Max première seconde ms','Images > 33 ms','Images > 50 ms','Images > 100 ms')]==['33','817','4','3','2']
    assert rows[1]['Première image ms']==rows[1]['Max première seconde ms']=='2000'
    assert rows[3]['Référence']=='Ouverture est' and rows[3]['Écart max première seconde ms']=='-1000'
    first,off,second=rows[11:14]
    assert [r['Début prévu s'] for r in (first,off,second,rows[14])]==['31','32,5','33,5','35']
    assert [r['Première image ms'] for r in (first,off,second)]==['350','1000','17']
    assert first['Écart première image ms']=='' and second['Écart première image ms']=='-333'
    assert second['Référence']==first['Scène']=='Caméra des fourches'
    assert first['Textures première seconde']=='3' and first['Textures première image']=='1'
    assert [r['Programmes première image'] for r in (first,off,second)]==['1','0','0']
    assert [r['Appels fourches première image'] for r in (first,off,second)]==['7','0','7']
    assert [r for r in rows if r['Caméra fourches']=='Oui']==[first,second]
    panorama=rows[14]
    assert panorama['Vue']=='Générale' and panorama['Instant du pic s']=='35,017'
    assert (panorama['Première image ms'],panorama['Max ms'],panorama['Écart pic et première image ms'])==('17','1383','1366')
    assert (panorama['N° image du pic dans l’action'],panorama['Délai du pic dans l’action ms'])==('2','17')
    assert (panorama['Programmes première image'],panorama['Programmes créés au pic'])==('0','1')
    assert (panorama['Textures première image'],panorama['Textures créées au pic'])==('1','2')
    assert (panorama['Lots recalculés première image'],panorama['Lots recalculés au pic'])==('1','2')
    assert (panorama['Atlas redessinés première image'],panorama['Atlas redessinés au pic'])==('0','2')
    assert (panorama['Tampons créés première image'],panorama['Tampons créés au pic'],panorama['Tampons créés'])==('1','2','3')
    assert (panorama['VAO créés première image'],panorama['VAO créés au pic'],panorama['VAO créés'])==('0','1','1')
    assert int(panorama['Appels au pic'])>=131
    for i,r in enumerate(rows):
        assert None not in r and None not in r.values() and r['Profil']=='Ultra' and r['Vue'] in ('Générale','Cabine')
        assert r['Palettes']=='144' and r['Rampes LED']=='Oui' and r['Chariots']=='2'
        if i: assert r['Images > 33 ms']==r['Images > 50 ms']==r['Images > 100 ms']==str(int(r['Images'])-(r in (second,panorama)))
        assert 0<=num(r['JS fourches première image ms'])<=num(r['JS première image ms'])<=num(r['JS max ms'])
        assert 0<=num(r['JS image du pic ms'])<=num(r['JS max ms'])
        for suffix,whole in [('première image','JS première image ms'),('au pic','JS image du pic ms')]:
            assert abs(num(r['JS Animation '+suffix+' ms'])+num(r['JS Rendu '+suffix+' ms'])-num(r[whole]))<.002
            assert r['Principal poste JS '+suffix]
            for name in ['Cour et météo','Stock','Rétroviseurs','Ombres','Reflet du sol',
                         'Vue principale','Post-traitement','Caméra des fourches','Autre rendu']:
                assert num(r['JS '+name+' '+suffix+' ms'])>=0
        assert r['Météo']=='Nuit pluvieuse' and r['Chargement et hall ms']
        assert r['Préparation cour ms'] and int(r['Textures créées'])>=int(r['Images'])
    n=sum(int(r['Images']) for r in rows)
    poses=p.evaluate('frames177')[-n:]
    fixed=poses[sum(int(r['Images']) for r in rows[:11])][5:]
    for r in rows:
        shot=poses[0]
        assert shot[-3:]==[144,True,True],shot
        assert shot[3]==(r['Vue']=='Cabine')
        assert shot[4]==(r['Caméra fourches']=='Oui')
        if r['Scène'] in ['Ouverture est','Réouverture est']: assert shot[0]==.06,shot
        if r['Scène'] in ['Prise de TU1','Reprise de TU1']: assert shot[1:3]==[True,'TU1'],shot
        if r['Scène']=='Dépose': assert not shot[1]
        if r in (first,off,second):
            for frame in poses[:int(r['Images'])]:
                assert frame[1:4]==[True,'TU1',True] and frame[5]>2 and frame[5:]==fixed
                assert frame[4]==(r is not off)
        if r['Scène']=='Vue générale': assert not shot[3]
        poses=poses[int(r['Images']):]
    assert not poses
    p.locator('#bench-report tbody tr').nth(14).locator('button').click()
    assert p.locator('#bench-diagnostic[open]').is_visible()
    assert 'Vue générale' in p.locator('#bench-diagnostic-title').inner_text()
    assert p.locator('#bench-diagnostic-work div').filter(has_text='Atlas redessinés').locator('span').all_inner_texts()==['Atlas redessinés','0','2']
    for w,h in [(640,480),(1280,720),(1920,1080)]:
        p.set_viewport_size({'width':w,'height':h})
        assert p.locator('#bench').evaluate('e=>e.scrollWidth<=e.clientWidth')
    p.locator('#bench-diagnostic-title').click()
    p.locator('#bench-export').focus()
    p.keyboard.press('Tab')
    assert p.evaluate("document.activeElement.id")=='bench-back'
    p.keyboard.press('Enter')
    assert p.evaluate("document.activeElement.id==='bench-test' && !document.querySelector('#bench').scrollTop")
    p.select_option('#bench-test','yard')
    assert p.locator('#bench-standard').is_visible() and p.locator('#bench-quick').is_hidden()
    assert p.locator('#bench-start').inner_text()=='Lancer les 4 mesures'
    assert before==p.evaluate('JSON.stringify(localStorage)')
    assert not errors, errors
    browser.close()
    print('F10 · 17 actions, TU1, deux activations, duo, nuit, diagnostic du pic décalé et CSV OK')
