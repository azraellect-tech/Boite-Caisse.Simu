"""Contrôler les images réellement produites par le rendu HDR et le retour au PBR seul."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 830, 'height': 512})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.route(url + '**', lambda r: r.fulfill(path=root / (r.request.url[len(url):] or 'index.html')))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.goto(url)
    option = page.locator('#lighting-option')
    page.click('#options')
    assert option.is_enabled() and option.is_checked()
    option.uncheck()
    page.reload()
    assert not option.is_checked()
    page.evaluate('launch(false)')
    page.wait_for_function('canvas.width===canvas.clientWidth', polling=50)
    ev = page.evaluate
    ev("""() => {
      unload(5)
      const render=renderer.render.bind(renderer)
      const gl=renderer.getContext()
      let targets={}
      renderer.render=(world,view)=>{
        render(world,view)
        const target=renderer.getRenderTarget()
        if(!target) return
        const shader=world.children[0]?.material?.uniforms
        if(target.texture.generateMipmaps) {
          targets.reflection=target
          targets.y=view.matrixWorld.elements[13]
        }
        if(target.depthTexture) targets.hdr=target
        if(shader?.lamps) {
          targets.volume=target
          window.volumetricPower=shader.lamps.value.map(light=>light.power.getHex())
        }
        if(shader?.extract?.value) targets.glow=target
      }
      window.sample=()=>{
        targets={}
        draw()
        const {hdr,reflection,volume,glow,y}=targets
        if(renderer.getRenderTarget() || renderer.getScissorTest() || scene.overrideMaterial)
          throw Error('État du rendu non rétabli')
        if(!lighting.enabled && (hdr || reflection || volume || glow)) throw Error('Effets restés actifs')
        if(lighting.enabled) {
          const eye=wide===driverView?driver:camera
          if(Math.abs(y+eye.matrixWorld.elements[13]-.008)>1e-5) throw Error('Plan de réflexion')
          if(hdr.width!==canvas.width || hdr.height!==canvas.height || reflection.width>640 ||
             volume.width!==Math.ceil(canvas.width/3)) throw Error('Résolution')
          // Half-float channel bit patterns are ordered for positive finite values.
          const pixels=target=>{
            const data=new Uint16Array(target.width*target.height*4)
            renderer.readRenderTargetPixels(target,0,0,target.width,target.height,data)
            let min=0x7c00,max=0
            for(let i=0;i<data.length;i+=4) {
              min=Math.min(min,data[i])
              max=Math.max(max,data[i])
            }
            return [min,max]
          }
          for(const [name,target] of Object.entries({reflection,volume,glow})) {
            const [low,high]=pixels(target)
            if(!(high>low && high>0x1400 && high<0x7c00)) throw Error(name+' '+[low,high])
          }
        }
        if(gl.getError()!==gl.NO_ERROR) throw Error('WebGL')
        return {...renderer.info.memory}
      }
    }""")
    before = ev('sample()')
    page.keyboard.press('Escape')
    page.click('#pause-options')
    option.check()
    enhanced = ev('sample()')
    assert enhanced['textures'] > before['textures']
    option.uncheck()
    # La caméra du premier reflet découvre jusqu'à quatre géométries des
    # verrières hautes. Elles appartiennent au dépôt, les textures HDR
    # doivent en revanche être toutes libérées dès la première bascule.
    warmed = ev('sample()')
    assert warmed['textures'] == before['textures'], (before, warmed)
    assert before['geometries'] <= warmed['geometries'] <= before['geometries'] + 4, (before, warmed)
    option.check()
    assert ev('sample()') == enhanced
    option.uncheck()
    assert ev('sample()') == warmed
    option.check()
    assert ev('sample()') == enhanced
    page.get_by_role('radio', name='Classique').check()
    assert option.is_disabled() and not option.is_checked()
    page.get_by_role('radio', name='Détaillé · PBR').check()
    assert option.is_checked()
    page.locator('#shadow-option').uncheck()
    page.set_viewport_size({'width': 992, 'height': 560})
    page.wait_for_function('canvas.width===canvas.clientWidth && canvas.width>830', polling=50)
    ev('wide=0;viewLabel();update();sample()')
    # Render a replica through the actual LAN paint path. Its beam follows
    # the partner's colour and disappears when the partner leaves.
    ev("""() => {
      lanOther={...readLanTruck(),x:x+2,z:z-2,cargo:pallets[1],
        paint:['#14648c','#364356','#315692','#051444','#23acfc']}
      paintLanTruck(lanOther,true)
      sample()
    }""")
    assert ev('volumetricPower') == [0, 0x23acfc]
    ev('removeLanTruck();lanOther=null;sample()')
    assert ev('volumetricPower') == [0, 0]
    page.reload()
    assert option.is_checked()
    assert not errors, errors
    print('PBR', before, 'Éclairage immersif', enhanced, 'Reflets, volume, bloom et redimensionnement OK')
    browser.close()
