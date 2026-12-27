"""Rejouer les mêmes scènes sans minuterie de simulation, sur la version de référence puis l'essai."""
from pathlib import Path
import base64, json, shutil, sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':1280,'height':720})
    page.on('pageerror', lambda e: print(e))
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):] or 'index.html')))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.goto(url)
    page.click('#start')
    page.wait_for_function('canvas.width===canvas.clientWidth',polling=50)
    ev=page.evaluate
    print(ev("""() => {
      unload(5)
      syncWarehouse(4)
      x=0;z=warehouseSouth()-3;heading=-Math.PI/2
      purchases.set('forkcam',1)
      const gl=renderer.getContext()
      return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),canvas.width,canvas.height]
    }"""))
    for n in ((144,) if len(sys.argv)>2 else (2,72,144)):
        ev("""n=>{
          while(pallets.length<n) recycle(addPallet())
          pallets.forEach((p,i)=>{
            const bay=bays[Math.floor(i/6)]
            Object.assign(p,{active:i<n,inbound:false,x:bay.x+(i%2?.84:-.84),z:bay.z,
              tier:Math.floor(i/2)%3,a:.02,bay,stored:true,bill:p.bill||pallets[0].bill})
          })
          update()
        }""",n)
        for view in (('720','1080') if len(sys.argv)>2 else ('generale','cabine','suivi','fourches','duo')):
            data=ev("""view=>{
              if(Number(view)) {
                renderer.setPixelRatio(1)
                renderer.setSize(Number(view)*16/9,Number(view),false)
                for(const p of pallets) assignShipment(p,shipment(p.id,p.mass,false))
              }
              wide=view==='generale'||Number(view)?1:view==='suivi'?0:driverView
              forkCameraEnabled=view==='fourches'
              if(view==='duo' && lanModel) lanModel.truck.visible=true
              if(view==='duo') paintLanTruck({...readLanTruck(),x:x+2,z:z-2,paint:['#14648c','#364356','#315692','#051444','#23acfc']},true)
              if(typeof stockMirror!=="undefined" && stockMirror.parent) throw Error("Stock resté dans la scène")
              draw()
              if(!lighting.enabled) throw Error('HDR indisponible')
              const stats=renderer.info,render=renderer.render
              stats.autoReset=false
              stats.reset()
              const passes=[]
              renderer.render=function(world,eye){
                const {calls,triangles}=stats.render
                render.call(this,world,eye)
                const t=this.getRenderTarget()
                passes.push([t?.texture.generateMipmaps?'reflet':t?.depthTexture?'hdr':t?'effet':'écran',
                  stats.render.calls-calls,stats.render.triangles-triangles])
              }
              if(typeof stockMirror!=="undefined" && stockMirror.parent) throw Error("Stock resté dans la scène")
              draw()
              renderer.render=render
              stats.autoReset=true
              const result={calls:stats.render.calls,triangles:stats.render.triangles,passes,
                png:canvas.toDataURL().split(',')[1]}
              if(view==='duo') lanModel.truck.visible=false
              return result
            }""",view)
            name=f'{n}-{view}'
            (out/(name+'.png')).write_bytes(base64.b64decode(data.pop('png')))
            (out/(name+'.json')).write_text(json.dumps(data))
            print(name,data['calls'],data['triangles'],[p for p in data['passes'] if p[0]=='reflet'])
    browser.close()
