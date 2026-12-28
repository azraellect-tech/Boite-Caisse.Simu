"""Caméra 8.0 / 8.1 aux mêmes instants. Les compteurs ne mesurent pas les FPS."""
import base64
import csv
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]/'public'
out=Path(argv[1])
out.mkdir(parents=True,exist_ok=True)
height=int(argv[2]) if len(argv)>2 else 1080
url='http://quai.test/'
dates=[0,1.3,2,5,7.5,12.1]
with sync_playwright() as pw, (out/'comparaison.csv').open('w',encoding='utf-8-sig',newline='') as report:
    writer=csv.writer(report,delimiter=';')
    writer.writerow(['Caméra','Seconde','Appels','Triangles','Appels fourches','Triangles fourches',
                     'Appels rétros','Appels ombres','MSAA','Pixels différents hors caméra','Pixels différents dans la caméra'])
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(viewport={'width':1280,'height':720})
    p.route(url+'**',lambda r:r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:550]) if m.type=='error' else None)
    p.goto(url)
    assert p.evaluate('workshop.ready')
    p.keyboard.press('F10')
    assert p.locator('#bench-test').input_value()=='fork'
    p.locator('#bench').screenshot(path=out/'F10.png')
    p.keyboard.press('Escape')
    p.evaluate("""()=>new Promise(resolve=>{
      const view=document.createElement('iframe')
      view.onload=()=>resolve(true)
      view.src='?benchmark'
      document.body.append(view)
    })""")
    f=p.frames[1]
    assert f.evaluate('essaiReflets.ready')
    f.evaluate("""height=>{
      essaiReflets.prepare(height)
      renderer.info.autoReset=false
      const {tasks}=validation8.plan({test:'fork',sizes:[144],lights:[false]})
      const {width:w,height:h}=canvas
      const x=Math.round(w*.02),y=Math.round(h*.03)
      const right=x+Math.round(w*.30),top=y+Math.round(h*.27)
      const source=new Map()
      window.begin=i=>essaiReflets.stage(tasks[i],true)
      window.capture=t=>{
        essaiReflets.animate(t)
        renderer.info.reset()
        draw()
        const gl=renderer.getContext(),stats=renderer.info.render
        if(!lighting.enabled || film.profile!=='ultra' || forkCameraScreen.hidden || renderer.getScissorTest() ||
           !scene.matrixWorldAutoUpdate || stockInstances.parent || gl.getError())throw Error('Rendu incomplet')
        const pixels=new Uint8Array(4*w*h)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        const words=new Uint32Array(pixels.buffer)
        let inside=0,outside=0
        if(essaiReflets.legacyFork)source.set(t,words)
        else {
          const ref=source.get(t)
          for(let k=0;k<words.length;k++) if(words[k]!==ref[k]){
            const a=k%w,b=Math.floor(k/w)
            if(a>=x && a<right && b>=y && b<top) inside++
            else outside++
          }
          source.delete(t)
        }
        const {forkCalls,forkTriangles,rear,shadows}=secondaryStats
        return [canvas.toDataURL().split(',')[1],stats.calls,stats.triangles,forkCalls,forkTriangles,
          rear,shadows,film.samples,outside,inside]
      }
    }""",height)
    baseline={}
    for i,version in enumerate(['8.0','8.1']):
        f.evaluate('i=>begin(i)',i)
        for t in dates:
            png,*data=f.evaluate('t=>capture(t)',t)
            print(version,t,*data,flush=True)
            writer.writerow([version,t,*data])
            (out/f'Fourches-{version}-{t}s.png').write_bytes(base64.b64decode(png))
            assert not errors,errors
            assert data[2]>0 and data[3]>0
            if i==0:
                baseline[t]=data
                continue
            before=baseline[t]
            assert data[2]<before[2] and data[3]<before[3]
            assert data[4:7]==before[4:7]
            assert data[0]-data[2]==before[0]-before[2]
            assert data[1]-data[3]==before[1]-before[3]
            assert data[7]==0,('Modification hors caméra',t,data[7])
    browser.close()
