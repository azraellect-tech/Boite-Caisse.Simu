"""Comparer les pixels d'une scène immobile et vérifier les préférences locales."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width':960,'height':640})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:400]) if m.type=='error' else None)
    page.route(url+'**',lambda r:r.fulfill(path=root/(r.request.url[len(url):] or 'index.html')))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.goto(url)
    ev=page.evaluate
    assert ev("film.name==='AgX' && film.materials==='4'")
    for mode in ('Actuel','ACES'):
        page.click('#options')
        page.click('#film-open')
        page.select_option('#film-tone',mode)
        page.reload()
        assert ev('film.name')==mode
    page.click('#options')
    page.click('#film-open')
    page.select_option('#film-tone','AgX')
    page.select_option('#film-materials','3')
    page.select_option('#film-aa','0')
    page.select_option('#film-glow','0')
    page.uncheck('#film-contact')
    page.keyboard.press('Escape')
    page.uncheck('#shadow-option')
    page.reload()
    assert ev("film.name==='AgX' && film.materials==='3' && film.samples===0 && !film.glow && !film.contacts && !renderer.shadowMap.enabled")
    page.evaluate('launch(false)')
    page.wait_for_function('canvas.width===canvas.clientWidth',polling=50)
    ev("""()=>{
      renderer.setSize(360,204,false)
      // Keep the driver's breathing and animated controls in the same pose for every comparison.
      const instant=performance.now()
      performance.now=()=>instant
      wide=driverView
      update()
      const gl=renderer.getContext()
      const original=renderer.render.bind(renderer)
      let samples,glows
      renderer.render=(world,eye)=>{
        const target=renderer.getRenderTarget()
        if(target?.depthTexture) samples=target.samples
        if(world.children[0]?.material?.uniforms?.extract) glows++
        original(world,eye)
      }
      window.captureFilm=()=>{
        glows=0
        draw()
        if(samples!==film.samples || glows!==(film.glow?3:0)) throw Error('Passes HDR')
        const data=new Uint8Array(canvas.width*canvas.height*4)
        gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,data)
        if(gl.getError()!==gl.NO_ERROR) throw Error('WebGL')
        return data
      }
      window.outputs=[]
      outputs[film.mode]=captureFilm()
    }""")
    for mode in ('Actuel','ACES'):
        page.keyboard.press('F8')
        assert ev('film.name')==mode
        ev('()=>{outputs[film.mode]=captureFilm()}')
    page.keyboard.press('F7')
    ev("""()=>{
      const mix=captureFilm()
      for(let j=0;j<3;j++) {
        let changes=0
        for(let x=j*120+3;x<(j+1)*120-3;x++) for(let y=0;y<204;y++) {
          const i=4*(y*360+x)
          if(Math.abs(mix[i]-outputs[j][i])>1) throw Error('Comparateur '+j)
          if(Math.abs(mix[i]-outputs[(j+1)%3][i])>3) changes++
        }
        if(changes<100) throw Error('Courbe absente '+j)
      }
    }""")
    page.keyboard.press('F7')
    page.keyboard.press('Escape')
    page.click('#pause-options')
    page.click('#film-open')
    page.select_option('#film-glow','0.5')
    levels=ev('lighting.levels')
    for level in levels+[0]:
        page.select_option('#film-aa',str(level))
        ev('()=>{captureFilm()}')
    page.click('#film-dialog button')
    assert ev('menu.open && film.glow===.5 && film.name==="ACES"')
    assert not errors,errors
    browser.close()
    print('Comparateur HDR, options, persistance, halos et MSAA',levels)
