"""Tester les deux entrées du mode libre et les retours sans relancer le service."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(offline=True, viewport={'width': 1280, 'height': 720})
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(e.stack))
    p.add_init_script("""window.requestAnimationFrame=()=>0
      Element.prototype.requestPointerLock=undefined
      localStorage.setItem('quai07.music',JSON.stringify({volume:45,muted:true}))""")
    p.goto(url, timeout=100000)
    ev, press = p.evaluate, p.keyboard.press

    def click(selector):
        p.locator(selector).dispatch_event('click')
        assert not errors, errors

    def blocked():
        for key in ('F1', 'F2'):
            press(key)
            assert ev('!freightUi.open && !handlingView.open')

    ev("draw=()=>{};courPreparation.schedule=()=>{}")
    assert not p.locator('#open-bench,#open-gags').count()
    assert p.locator('#tutorials button:visible').count() == 0
    blocked()
    press('F10')
    assert ev("document.querySelector('#bench').open")
    press('Escape')
    click('#start')
    assert ev("front.hidden && !careerMode")
    for key, dialog in [('F1', 'freightUi'), ('F2', 'handlingView')]:
        press(key)
        assert ev(dialog+'.open && !menu.open')
        press(key)
        assert ev('!'+dialog+'.open && !menu.open')

    press('Escape')
    assert p.locator('#tutorials button:visible').count() == 2
    click('#pause-manual')
    blocked()
    press('Escape')
    ev("shift.elapsed=123")
    for button, dialog in [('open-freight', 'freightUi'), ('open-jobs', 'handlingView')]:
        click('#'+button)
        assert ev(dialog+'.open && menu.open')
        press('Escape')
        assert ev('menu.open && !'+dialog+'.open && shift.elapsed===123')
        assert ev('document.activeElement.id') == button
    press('F1')
    click('[data-load=TU]')
    assert ev("!menu.open && !freightUi.open && freight.trial===freight.bySku('TU')")
    press('Escape')
    click('#open-jobs')
    click('#field-tab')
    click('[data-field="0"]')
    click('#job-start')
    assert ev('!menu.open && !handlingView.open && floorWork.training.n===0 && walking.active')

    ev("lanRole='guest';pauseGame()")
    assert p.locator('#tutorials').is_hidden()
    blocked()
    press('Escape')
    blocked()
    ev("lanRole='host';pauseGame()")
    assert p.locator('#tutorials').is_visible()
    press('F2')
    assert 'toute l’équipe' in p.locator('#job-note').text_content()
    press('Escape')
    click('#open-freight')
    click('[data-load=BO]')
    assert ev("!menu.open && freight.trial===freight.bySku('BO')")
    assert p.locator('#game-mode').text_content() == 'Coop LAN'
    ev("lanRole=null;launch(true,null,'accueil')")
    blocked()
    press('Escape')
    assert ev('menu.open && careerMode')
    assert p.locator('#tutorials').is_hidden()
    blocked()
    assert not errors, errors
    print('Accueil, F10, accès F1 et F2, annulation, lancement, LAN et carrière OK')
    browser.close()
