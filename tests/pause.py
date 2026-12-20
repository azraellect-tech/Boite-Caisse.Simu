"""Check the game viewport and pause/resume flow using Chromium."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
html = (root / 'index.html').read_text()
for script in ('three.min.js', 'cannon.min.js', 'jeu.js'):
    html = html.replace(f'<script src="{script}"></script>',
                        f'<script>{(root / script).read_text()}</script>')

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1366, 'height': 768})
    page.set_content(html)
    page.evaluate("document.querySelector('#start').click()")
    page.wait_for_function('canvas.width===canvas.clientWidth')
    press = page.keyboard.press
    page.evaluate('unload(5);x=inlets[0].x+2.8;handle();handle(1);handle(1);update()')
    page.wait_for_function('cargo && lift>0.15 && lift<raised')
    press('Escape')
    assert page.get_by_role('dialog', name='Pause').is_visible()
    state = 'JSON.stringify([x,z,heading,velocity,wide,guideEnabled,lift,fork.base,fork.carry,cargo?.damage,broken])'
    frozen = page.evaluate(state)
    for k in ('z', 'd', 'f', 'v'):
        press(k)
    page.wait_for_timeout(500)
    assert frozen == page.evaluate(state)
    press('Escape')
    page.wait_for_function('lift===raised && cargo.damage>0')
    page.click('#pause')
    frozen = page.evaluate(state)
    for w,h in [(1920,1080),(1366,768),(1280,720),(1024,600),(800,450),
                (640,360),(568,320),(390,844),(320,568)]:
        page.set_viewport_size({'width':w,'height':h})
        assert page.evaluate("""() => {
          const fits=el=>el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1
          return fits(document.documentElement) && fits(menu) &&
            canvas.clientHeight>0 && [...document.querySelectorAll('header,footer,#view,.controls,button:not([hidden])')].every(el=>{
              const r=el.getBoundingClientRect()
              return r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight
            })
        }"""), (w,h)
    assert frozen == page.evaluate(state)
    page.click('#resume')
    page.wait_for_function('!menu.open')
    press('Escape')
    press('ArrowRight')
    press('Enter')
    assert page.locator('#start').is_visible()
    press('Escape')
    assert page.locator('#start').is_visible()
    page.click('#start')
    assert page.evaluate('!menu.open && !cargo && !lift && !delivered && !broken && x===inlets[0].x+4')
    browser.close()
    print('Pause, controls, quit, new game and 9 viewport sizes OK')
