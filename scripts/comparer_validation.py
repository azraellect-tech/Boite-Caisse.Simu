"""F10 8. Captures à caméra identique et vérification des parcours horodatés."""
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright
import base64
import csv

root=Path(__file__).resolve().parents[1]/'public'
out=Path(argv[1])
out.mkdir(parents=True,exist_ok=True)
url='http://quai.test/'
height=1080 if len(argv)<3 else int(argv[2])
with sync_playwright() as pw, (out/'comparaison.csv').open('w',encoding='utf-8-sig',newline='') as report:
    writer=csv.writer(report,delimiter=';')
    writer.writerow(['Moteur','Scène','Palettes','Seconde','Appels','Triangles','MSAA','Gyrophares','Coupure','Caméra fourches'])
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(viewport={'width':1280,'height':720})
    p.route(url+'**',lambda r:r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    errors=[]
    p.on('console',lambda m:errors.append(m.text[:600]) if m.type=='error' else None)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)
    assert p.evaluate("workshop.ready && film.profile==='ultra'")
    p.keyboard.press('F10')
    p.select_option('#bench-test','final')
    p.select_option('#bench-stock','144')
    p.select_option('#bench-led','both')
    p.locator('#bench').screenshot(path=out/'bilan.png')
    p.select_option('#bench-test','circuit')
    p.select_option('#bench-quality','fixed')
    p.select_option('#bench-route','duo')
    p.locator('#bench').screenshot(path=out/'parcours.png')
    p.keyboard.press('Escape')
    baseline={}
    for original in [True,False]:
        p.evaluate("""original=>new Promise(resolve=>{
          const view=document.createElement('iframe')
          view.onload=()=>resolve(true)
          view.src=original?'phase0/index.html?benchmark':'?benchmark'
          document.body.append(view)
        })""",original)
        f=p.frames[1]
        assert f.evaluate('essaiReflets.ready')
        f.evaluate('height=>essaiReflets.prepare(height)',height)
        f.evaluate("""()=>{
          renderer.info.autoReset=false
          window.startView=(route,count)=>{
            const task=reference0?{original:true}:profileBenchmark('ultra')
            essaiReflets.stage({...task,route,count,leds:false,dock:false,cab:route==='cabin'},true)
          }
          window.captureView=t=>{
            essaiReflets.animate(t)
            renderer.info.reset()
            draw()
            const stats=renderer.info.render
            if(!lighting.enabled || renderer.getContext().getError()) throw Error('Rendu incomplet')
            const gl=renderer.getContext()
            const levels=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)
            const samples=reference0?(levels?.includes(2)?2:levels?.includes(4)?4:0):film.samples
            const lights=Number(beam.intensity>0)+Number((lanModel?.beam.intensity||0)>0)
            return [canvas.toDataURL().split(',')[1],pallets.filter(p=>p.active).length,
              stats.calls,stats.triangles,samples,lights,activeEvent('outage'),!forkCameraScreen.hidden]
          }
        }""")
        scenes=[(n,key,[0]) for n in (2,72,144) for key in ('general','cabin')]
        if not original:
            scenes.extend([(144,'lift',[2,7.5]),(144,'deposit',[12.1]),
                           (144,'turn',[7.5]),(144,'outage',[0,7.5,15]),(144,'duo',[4.2])])
        for n,key,dates in scenes:
            f.evaluate('a=>startView(...a)',[key,n])
            for sec in dates:
                png,count,*stats=f.evaluate('t=>captureView(t)',sec)
                assert not errors,errors
                assert count==n and stats[0]>0
                assert stats[-1]==(key=='lift')
                assert stats[-2]==(key=='outage' and sec==7.5)
                if key=='duo':
                    assert stats[-3]==2 and f.evaluate('!lanRole && lanModel.truck.visible && beam.castShadow && lanModel.beam.castShadow')
                if key=='deposit':
                    assert f.evaluate('placement.progress>.5 && !!cargo && cabDepth.visible')
                if key=='lift':
                    assert f.evaluate('!cargo && !lift' if sec==2 else 'cargo===pallets[0] && lift===raised')
                name='phase0' if original else 'ultra'
                if original:
                    baseline[n,key]=stats[0]
                elif (n,key) in baseline:
                    assert stats[0]<baseline[n,key],(n,key,stats[0],baseline[n,key])
                print(name,key,n,sec,*stats,flush=True)
                writer.writerow([name,key,n,sec,*stats])
                (out/f'{key}-{n}-{name}-{sec}.png').write_bytes(base64.b64decode(png))
        p.locator('iframe').evaluate('el=>el.remove()')
    assert not errors,errors
    browser.close()
