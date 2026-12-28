"""Driver controls, mirrored views and browser input isolation in Chromium."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
html = (root / 'index.html').read_text()
for script in ('three.min.js', 'cannon.min.js', 'matieres.js', 'impacts.js', 'effets.js', 'eclairage.js', 'mesures.js', 'sons.js', 'jeu.js'):
    html = html.replace(f'<script src="{script}"></script>',
                        f'<script>{(root / script).read_text()}</script>')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, device_scale_factor=.5)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.evaluate('window.requestAnimationFrame=()=>0')
    page.set_content(html)
    page.evaluate("document.querySelector('#start').click()")
    page.evaluate("""() => {
      unload(5)
      window.centered=()=>{
        const cross=document.querySelector('#reticle').getBoundingClientRect()
        const frame=canvas.getBoundingClientRect()
        return cross.width>0 && cross.height>0 &&
          Math.abs(cross.x+cross.width/2-frame.x-frame.width/2)<.1 &&
          Math.abs(cross.y+cross.height/2-frame.y-frame.height/2)<.1
      }
      window.contexts=[]
      window.addEventListener('contextmenu',e=>contexts.push(e.defaultPrevented))
      window.run=n=>{
        for(let i=0;i<n;i++) simulate(1/120)
        update()
        draw()
      }
      window.mirrorSamples=()=>mirrors.map(({target})=>{
        const pixels=new Uint8Array(4*target.width*target.height)
        renderer.readRenderTargetPixels(target,0,0,target.width,target.height,pixels)
        return new Set(new Uint32Array(pixels.buffer)).size
      })
    }""")
    press = page.keyboard.press

    def check_pointer(captured):
        # Chromium can set pointerLockElement before it delivers pointerlockchange.
        # Wait for the game to acknowledge capture before simulating a loss.
        state = ("document.pointerLockElement===viewport && pointerState==='locked'"
                 if captured else '!document.pointerLockElement')
        page.wait_for_function(state, polling=20, timeout=3000)
        assert page.evaluate('centered()') == captured
        assert page.evaluate("getComputedStyle(canvas).cursor==='none'") == captured

    check_pointer(True)
    assert page.evaluate('wide===driverView && head.tilt===lookHeight() && !head.yaw')
    for mode, label in [(0,'Vue trois-quarts'),(1,'Vue générale')]:
        press('v')
        check_pointer(False)
        assert page.evaluate('wide') == mode
        assert page.locator('canvas').first.get_attribute('aria-label') == label
        page.mouse.click(588, 352)
        assert page.evaluate('fork.target===0')
    press('v')
    check_pointer(True)
    page.evaluate('run(1)')
    assert page.evaluate("""wide===3 && driver.isPerspectiveCamera && interior.visible &&
      hall.visible && rows.every(row=>row.frame.visible) && !guide.hidden &&
      mirrors.length===2 && mirrorSamples().every(count=>count>5)""")
    assert page.evaluate('driver.getWorldDirection(new THREE.Vector3()).x<-.9')
    for loaded in (False, True):
        if loaded:
            page.evaluate('x=inlets[0].x+2;run(1)')
            press('Space')
            page.evaluate('run(80)')
            assert page.evaluate('cargo===pallets[0]')
        for button, tier in [('left',1),('left',2),('left',2),('right',1),('right',0),('right',0)]:
            page.mouse.click(588,352,button=button)
            page.evaluate('run(230)')
            assert page.evaluate("""([tier,loaded])=>fork.base===tiers[tier] &&
              lift===fork.target && fork.carry===loaded && !!cargo===loaded""",[tier,loaded])
    # Chromium suppresses the event altogether under pointer lock.
    assert page.evaluate('contexts.every(Boolean)')
    assert page.evaluate('''!canvas.dispatchEvent(new MouseEvent('contextmenu',
        {button:2, bubbles:true, cancelable:true}))''')
    page.mouse.move(695, 310)
    page.evaluate('run(140)')
    assert page.evaluate('head.turn>.3 && head.tilt>lookHeight() && centered() && heading===Math.PI')
    page.mouse.click(695,310,button='middle')
    page.evaluate('run(180)')
    assert page.evaluate('!head.yaw && !head.pitch && fork.base===0')
    page.mouse.move(580,310)
    press('c')
    assert page.evaluate('!head.yaw && !head.pitch')
    for key, sign in [('ArrowLeft',-1),('ArrowRight',1)]:
        page.keyboard.down(key)
        page.evaluate('run(70)')
        assert page.evaluate('s=>driver.position.z*s>.25 && heading===Math.PI', sign)
        page.keyboard.up(key)
    page.keyboard.down('d')
    page.evaluate('run(30)')
    assert page.evaluate('wheel.rotation.z<-.4 && heading>Math.PI')
    page.keyboard.up('d')
    press('Escape')
    check_pointer(False)
    assert page.evaluate('menu.open && !fork.base')
    page.mouse.click(100, 100)
    page.mouse.click(100, 100, button='right')
    assert page.evaluate('menu.open && !fork.base && contexts.every(Boolean)')
    page.click('#pause-options')
    check_pointer(False)
    assert page.get_by_role('dialog', name='Options').is_visible()
    press('Escape')
    check_pointer(False)
    assert page.get_by_role('dialog', name='Pause').is_visible()
    page.click('#resume')
    check_pointer(True)
    page.evaluate('document.exitPointerLock()')
    page.wait_for_function('menu.open', polling=20, timeout=3000)
    check_pointer(False)
    press('Escape')
    check_pointer(True)
    page.mouse.click(590,345)
    assert page.evaluate('fork.base===tiers[1]')
    press('v')
    check_pointer(False)
    page.evaluate('run(5)')
    page.mouse.click(590,345,button='right')
    assert page.evaluate("""wide===0 && !interior.visible && !hall.visible &&
      outerCab.every(m=>m.visible) && fork.base===tiers[1] && contexts.every(Boolean)""")
    for _ in range(2):
        press('v')
    for w,h in [(1920,1080),(1024,600),(721,640),(568,320),(390,844),(320,568)]:
        page.set_viewport_size({'width':w,'height':h})
        check_pointer(True)
        assert page.evaluate("""() => {
          const fits=el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1
          return fits(document.documentElement) && fits(document.querySelector('header'))
        }"""), (w,h)
    page.evaluate('reset()')
    check_pointer(True)
    press('v')
    check_pointer(False)
    # A browser that denies capture must still hide the moving cursor.
    page.evaluate("()=>{viewport.requestPointerLock=()=>Promise.reject(new Error('Denied'))}")
    for _ in range(2):
        press('v')
    page.mouse.move(110,200)
    page.mouse.move(150,230)
    assert page.evaluate('!document.pointerLockElement && centered() && head.yaw!==0')
    page.mouse.click(150,230,button='right')
    assert page.evaluate('contexts.length>1 && contexts.every(Boolean)')
    press('v')
    page.click('#restart')
    page.evaluate('run(1)')
    assert page.evaluate('wide===driverView && !cargo && !fork.target && interior.visible && !head.yaw && !head.pitch')
    assert not errors, errors
    print('Cab, mouse buttons, context menu, load, look, tilt, mirrors, pause and reset OK')
    browser.close()
