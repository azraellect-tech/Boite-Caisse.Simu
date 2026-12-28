"""Check the game viewport and pause/resume flow using Chromium."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
html = (root / 'index.html').read_text()
for script in ('three.min.js', 'cannon.min.js', 'matieres.js', 'impacts.js', 'effets.js', 'eclairage.js', 'mesures.js', 'sons.js', 'jeu.js'):
    html = html.replace(f'<script src="{script}"></script>',
                        f'<script>{(root / script).read_text()}</script>')

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1366, 'height': 768})
    url = 'http://quai.test/'
    page.route(url, lambda route: route.fulfill(body=html, content_type='text/html; charset=utf-8'))
    page.route(url+'musique/**', lambda route: route.fulfill(path=root / route.request.url[len(url):]))
    page.goto(url)
    # ResizeObserver sizes the play area behind the menu. Wait for it before
    # compiling the PBR shaders so the first frame uses the correct viewport.
    page.wait_for_function('canvas.clientWidth>0 && canvas.width===canvas.clientWidth', polling=50)
    page.evaluate("document.querySelector('#start').click()")
    press = page.keyboard.press
    page.evaluate('unload(5);x=inlets[0].x+2.8;handle();handle(1);handle(1);update()')
    page.wait_for_function('canvas.width===canvas.clientWidth && cargo && lift>0.15 && lift<raised', polling=50)
    press('Escape')
    assert page.get_by_role('dialog', name='Pause').is_visible()
    state = 'JSON.stringify([x,z,heading,velocity,wide,guideEnabled,lift,fork.base,fork.carry,cargo?.damage,broken])'
    frozen = page.evaluate(state)
    for k in ('z', 'd', 'f', 'v'):
        press(k)
    page.wait_for_timeout(500)
    assert frozen == page.evaluate(state)
    # The same audio inputs are moved into the modal while the load is frozen.
    page.click('#pause-options')
    assert page.get_by_role('dialog', name='Options').is_visible()
    assert page.locator('#music-volume').count() == 1
    assert page.locator('#pause-settings #music-volume').count() == 1
    press('ArrowRight')
    assert page.locator('#music-percent').text_content() == '46 %'
    page.locator('#music-muted').check()
    page.locator('#effects-volume').focus()
    press('Home')
    assert page.locator('#effects-percent').text_content() == '0 %'
    for w,h in [(1920,1080),(568,320),(320,568)]:
        page.set_viewport_size({'width':w,'height':h})
        assert page.evaluate("""() => {
          const fits=el=>el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1
          const back=document.querySelector('#pause-options-back').getBoundingClientRect()
          return fits(menu) && back.bottom<innerHeight && back.right<innerWidth
        }"""), (w,h)
    assert frozen == page.evaluate(state)
    press('Escape')
    assert page.get_by_role('dialog', name='Pause').is_visible()
    assert frozen == page.evaluate(state)
    assert page.evaluate("document.activeElement.id==='pause-options'")
    page.click('#pause-trial-equipment')
    for w,h in [(1280,720),(568,320),(320,568)]:
        page.set_viewport_size({'width':w,'height':h})
        assert page.evaluate("""() => {
          const list=document.querySelector('#trial-list')
          const play=document.querySelector('#trial-equipment-play').getBoundingClientRect()
          return list.scrollWidth<=list.clientWidth+1 && play.bottom<innerHeight && play.right<innerWidth
        }"""), (w,h)
    press('Escape')
    assert page.evaluate("document.activeElement.id==='pause-trial-equipment'")
    page.click('#pause-options')
    page.click('#pause-options-back')
    assert page.get_by_role('dialog', name='Pause').is_visible()
    press('Escape')
    page.wait_for_function('lift===raised && cargo.damage>0')
    press('v')
    page.click('#pause')
    frozen = page.evaluate(state)
    for font in ('system-ui', '"DejaVu Sans",system-ui'):
        style = page.add_style_tag(content=f'#pause-main .actions button{{font-family:{font}}}')
        for w,h in [(1920,1080),(1366,768),(1280,720),(1024,600),(800,450),
                    (640,360),(568,320),(390,844),(375,667),(320,568)]:
            page.set_viewport_size({'width':w,'height':h})
            assert page.evaluate("""() => {
              const fits=el=>el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1
              return fits(document.documentElement) && fits(menu) && fits(menu.querySelector("#pause-main .actions")) &&
                canvas.clientHeight>0 && [...document.querySelectorAll('header,footer,#view,.controls,button:not([hidden])')].every(el=>{
                  const r=el.getBoundingClientRect()
                  return r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight
                })
            }"""), (font,w,h)
        style.evaluate('el=>el.remove()')
    assert frozen == page.evaluate(state)
    page.click('#resume')
    page.wait_for_function('!menu.open')
    press('Escape')
    press('ArrowRight')
    press('Enter')
    assert page.locator('#start').is_visible()
    page.click('#options')
    assert page.locator('#settings #music-volume').input_value() == '46'
    assert page.locator('#settings #music-muted').is_checked()
    assert page.locator('#settings #effects-volume').input_value() == '0'
    page.reload()
    page.click('#options')
    assert page.locator('#settings #music-volume').input_value() == '46'
    assert page.locator('#settings #music-muted').is_checked()
    assert page.locator('#settings #effects-volume').input_value() == '0'
    press('Escape')
    page.click('#start')
    assert page.evaluate('!menu.open && !cargo && !lift && !delivered && !broken && x===inlets[0].x+4')
    browser.close()
    print('Pause, équipement d’essai, réglages audio, reprise et dix formats OK')
