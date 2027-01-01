"""Essai 7.1, réglages locaux, alternance à l'arrêt, passes HDR et cas limites."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]/'public'
url='http://quai.test/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(viewport={'width':1280,'height':720})
    p.route(url+'**',lambda r:r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:600]) if m.type=='error' else None)
    p.add_init_script('window.requestAnimationFrame=()=>0')
    p.goto(url)
    ev=p.evaluate
    assert ev('workshop.ready')
    assert ev("film.name==='AgX' && film.models==='6' && film.materials==='4' && film.light==='5' && film.profile==='ultra' && film.fx.ao==='gtao'")
    p.click('#options')
    p.click('#film-open')
    p.select_option('#film-preset','all')
    p.select_option('#film-steps','12')
    assert p.locator('#film-preset').input_value()=='custom'
    p.reload()
    assert ev('workshop.ready')
    assert ev("film.fx.ao==='gtao' && film.fx.steps===12 && film.fx.wear && film.fx.beacons")
    p.evaluate('launch(false)')
    p.wait_for_function('canvas.width===canvas.clientWidth',polling=50)
    ev("""()=>{
      renderer.setSize(361,203,false)
      wide=driverView
      unload(5)
      update()
      const render=renderer.render.bind(renderer)
      let ao,scatter,points
      renderer.render=(world,eye)=>{
        const target=renderer.getRenderTarget()
        const u=world.children[0]?.material?.uniforms
        if(u?.kind) ao=[u.kind.value,target.width,target.height]
        if(u?.lamps) scatter=[u.steps.value,u.ports.value,u.cast0.value,u.cast1.value]
        if(world===scene && target?.depthTexture) {
          points=[]
          scene.traverseVisible(o=>{if(o.isPoints) points.push(o.geometry.attributes.position.count)})
        }
        render(world,eye)
      }
      window.capture=()=>{
        ao=null
        draw()
        if(renderer.getContext().getError() || renderer.getRenderTarget()) throw Error('État WebGL')
        return [ao,scatter,points,guardWear.value]
      }
      window.state=[world.bodies.length,x,z,lift]
    }""")
    assert ev('capture()')==[[2,181,102],[12,True,False,False],[4608],True]
    p.keyboard.press('F3')
    assert ev('capture()')==[None,[20,False,False,False],[],False]
    p.keyboard.press('F3')
    assert ev('capture()')[0]==[2,181,102]
    p.keyboard.press('F2')
    assert ev("handlingView.open && film.fx.ao==='gtao'")
    p.keyboard.press('F2')
    assert ev("!handlingView.open && film.fx.ao==='gtao'")
    p.keyboard.press('Shift+F2')
    assert not ev('handlingView.open')
    assert ev('capture()')[0] is None
    p.keyboard.press('Shift+F2')
    assert ev('capture()')[0]==[1,181,102]
    ev("""()=>{
      placement.progress=.7
      for(let i=0;i<50;i++) effects.contact('choc '+i,'metal',1.8,700,{x,z},()=>[
        {x,y:.16,z,nx:1,ny:0,nz:0,surface:'metal',part:1}])
      lanOther={...readLanTruck(),x:x+2,cargo:{lost:false}}
      paintLanTruck(lanOther,true)
    }""")
    assert ev('capture()')[:2]==[None,[12,True,False,True]]
    ev('placement.progress=0')
    assert sorted(ev('capture()')[2])==[128,4608]
    ev("""()=>{
      removeLanTruck()
      lanOther=null
      particles.advance(.8)
      if(JSON.stringify(state)!==JSON.stringify([world.bodies.length,x,z,lift])) throw Error('Physique')
    }""")
    assert ev('capture()')[2]==[4608]
    assert ev("""()=>{lightingOption.checked=false;draw()
      return !lighting.enabled && !guardWear.value && !beam.castShadow}""")
    assert not errors,errors
    browser.close()
    print('SSAO / GTAO, demi-résolution, dépose, missions F2, Maj + F2 / F3, particules, gyro LAN et repli OK')
