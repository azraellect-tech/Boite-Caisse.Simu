"""Contrôler la pause, les deux guides, le bandeau et le mode AFK de l’hôte."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root, clock_in

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(offline=True, viewport={'width': 1280, 'height': 720})
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(e.stack))
    p.add_init_script("""window.requestAnimationFrame=()=>0
      localStorage.setItem('quai07.music',JSON.stringify({volume:45,muted:true}))""")
    p.goto(url, timeout=100000)
    ev, press = p.evaluate, p.keyboard.press

    def click(selector):
        p.locator(selector).dispatch_event('click')
        assert not errors, errors

    def fits():
        return ev("""()=>{
          const panel=menu.querySelector('.guide-panel:not([hidden])')
          const nodes=[menu,panel,...panel.querySelectorAll('.guide-bar,.guide-content,summary,p,dd,kbd')]
          return nodes.filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.id||n.tagName+' '+n.className+' '+n.textContent.slice(0,45))
        }""")

    ev("draw=()=>{};courPreparation.schedule=()=>{};launch(true,null,'accueil')")
    clock_in(p)
    assert ev("""!game.querySelector('header output, #restart') &&
      !/km.h|Expédiés|En stock|Cassés|À vide/.test(game.querySelector('header').innerText) &&
      !!game.querySelector('footer #fleet-toggle')""")
    p.keyboard.down('z')
    press('Escape')
    p.keyboard.up('z')
    assert ev("""menu.open && !keys.size && !walking.mask() && !pauseMain.hidden &&
      !pauseMain.querySelector('.tool-help') && !pauseMain.innerText.includes('Scanette') &&
      document.activeElement===resume && !pauseMain.querySelector('#restart').hidden""")
    frozen = ev('shift.elapsed')
    press('ArrowDown')
    press('Enter')
    assert p.locator('#pause-keys-panel').is_visible()
    for name in ['keys', 'manual']:
        panel = '#pause-'+name+'-panel'
        if name == 'manual':
            click('#pause-manual')
        nav = p.locator(panel+' nav button')
        assert nav.count() >= 10
        for width, height in [(1920,1080), (1280,720), (800,450), (568,320), (390,844), (320,568)]:
            p.set_viewport_size({'width':width,'height':height})
            for i in range(nav.count()):
                nav.nth(i).dispatch_event('click')
                assert nav.nth(i).get_attribute('aria-pressed') == 'true'
                assert p.locator(panel+' .guide-content h3').text_content() == nav.nth(i).text_content()
                bad = fits()
                assert not bad, (name,width,height,i,bad)
        nav.first.focus()
        press('ArrowDown')
        assert nav.nth(1).get_attribute('aria-pressed') == 'true'
        search = p.locator(panel+' input')
        search.fill('zzzzzz')
        assert 'Aucun résultat' in p.locator(panel+' .guide-content').inner_text()
        search.fill('')
        assert nav.nth(1).get_attribute('aria-pressed') == 'true'
        if name == 'manual':
            for term, text in [('voyant','rouge'),('scanette','inspecter'),('rouleau film','deux tours'),
                               ('mains libres','sangler'),('energie','gazole'),('pointeuse','garage sud')]:
                search.fill(term)
                assert text in p.locator(panel+' .guide-content').text_content().lower(), term
            assert p.locator(panel+' details[open]').count() == 1
            click(panel+' details[open] summary')
            assert p.locator(panel+' details[open]').count() == 0
            click(panel+' .guide-back')
        else:
            search.fill('Y')
            assert p.locator(panel+' .guide-content kbd').all_text_contents() == ['Y']
            search.fill('molette')
            assert p.locator(panel+' .guide-content kbd').count() >= 2
            press('Escape')
        assert ev("menu.open && !pauseMain.hidden && document.activeElement.id")==('pause-'+name)
        ev('frame(last+150)')
        assert ev('shift.elapsed') == frozen
    press('Escape')
    assert ev('!menu.open && front.hidden')
    ev("frame(last+150)")
    assert ev('shift.elapsed') > frozen
    ev("lanRole='host';pauseGame();clearTimeout(lanFrameTimer)")
    click('#pause-manual')
    press('z')
    press('y')
    press('p')
    assert ev("""()=>{
      const t=shift.elapsed
      frame(last+150)
      clearTimeout(lanFrameTimer)
      return menu.open && !walking.mask() && !keys.size && shift.elapsed>t &&
        document.querySelector('#menu-title').textContent==='Mode AFK' &&
        document.querySelector('#restart').hidden && !pausePaint.hidden && !tablet.open && !fleetUI.open
    }""")
    ev("lanRole=null; showScreen('complete')")
    assert ev("!menu.open && !pauseMain.hidden && !currentPanel")
    assert not errors, errors
    print('Pause solo, AFK hôte, horloge, 2 guides sur 6 formats, recherche et retours OK')
    browser.close()
