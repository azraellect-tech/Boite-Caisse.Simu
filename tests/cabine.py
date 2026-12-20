"""Driver controls, mirrored views and browser input isolation in Chromium."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
html = (root / 'index.html').read_text()
for script in ('three.min.js', 'cannon.min.js', 'jeu.js'):
    html = html.replace(f'<script src="{script}"></script>',
                        f'<script>{(root / script).read_text()}</script>')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1280, 'height': 720})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.evaluate('window.requestAnimationFrame=()=>0')
    page.set_content(html)
    page.evaluate("""() => {
      unload(5)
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
    page.mouse.move(588, 352)
    for i in range(3):
        page.mouse.click(588, 352)
        assert page.evaluate('fork.target===0')
        press('v')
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
    assert page.evaluate('contexts.length===6 && contexts.every(Boolean)')
    page.mouse.move(695, 310)
    page.evaluate('run(140)')
    assert page.evaluate('head.turn>.3 && head.tilt>lookHeight()')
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
    page.click('#pause')
    assert page.evaluate('menu.open && !fork.base')
    page.mouse.click(100, 100)
    page.mouse.click(100, 100, button='right')
    assert page.evaluate('menu.open && !fork.base && contexts.every(Boolean)')
    press('Escape')
    page.mouse.click(590,345)
    assert page.evaluate('fork.base===tiers[1]')
    press('v')
    page.evaluate('run(5)')
    page.mouse.click(590,345,button='right')
    assert page.evaluate("""wide===0 && !interior.visible && !hall.visible &&
      outerCab.every(m=>m.visible) && fork.base===tiers[1] && contexts.every(Boolean)""")
    for _ in range(3):
        press('v')
    for w,h in [(1920,1080),(1024,600),(721,640),(568,320),(390,844),(320,568)]:
        page.set_viewport_size({'width':w,'height':h})
        assert page.evaluate("""() => {
          const fits=el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1
          return fits(document.documentElement) && fits(document.querySelector('header'))
        }"""), (w,h)
    page.click('#restart')
    page.evaluate('run(1)')
    assert page.evaluate('wide===0 && !cargo && !fork.target && !interior.visible')
    assert not errors, errors
    print('Cab, mouse buttons, context menu, load, look, tilt, mirrors, pause and reset OK')
    browser.close()
