"""Parc 17.7.15 — garage, devis, guidage et raccourcis à pied ou au volant."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import board_vehicle, root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    p.goto(url)
    ev, press = p.evaluate, p.keyboard.press

    def click(selector):
        p.locator(selector).dispatch_event('click')
        assert not errors, errors

    assert not errors, errors
    press('p')
    assert not ev('fleetUI.open')
    click('#start')
    board_vehicle(p)
    press('p')
    assert ev('fleetUI.open && !driving() && !walking.active')
    assert p.locator('[data-vehicle]').count() == 7
    assert p.locator('#fleet-image small').inner_text() == 'PLACE 01'
    press('End')
    assert ev('document.activeElement.dataset.vehicle==="tracteur"')
    assert p.locator('#fleet-image small').inner_text() == 'PLACE 08'
    assert 'Au garage' in p.locator('[data-vehicle=tracteur]').inner_text()
    press('ArrowRight')
    press('ArrowUp')
    assert ev('document.activeElement.dataset.vehicle==="pince" && !keys.size')
    assert p.locator('#fleet-image canvas').count() == 1
    click('[data-vehicle=retract]')
    for w,h in [(1920,1080),(1280,720),(1024,600),(800,500),(640,420)]:
        p.set_viewport_size({'width': w, 'height': h})
        assert ev("""()=>{
          const ids=['fleet-dialog','fleet-list','fleet-detail','fleet-main','fleet-actions']
          const fits=el=>el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1
          return ids.every(id=>fits(document.getElementById(id))) && [...document.querySelectorAll(
            '#fleet-dialog button:not([hidden])')].every(el=>{
              const r=el.getBoundingClientRect()
              return r.x>=0 && r.y>=0 && r.right<=innerWidth && r.bottom<=innerHeight
            })
        }"""), (w,h)
    click('[data-vehicle=elec]')
    click('#fleet-mission')
    assert ev('!fleetUI.open && yard.job?.id==="elec" && yard.target?.id==="elec"')
    assert p.locator('#fleet-route').is_visible()
    press('x')
    ev('for(let i=0;i<190;i++) simulate(physicsStep);update()')
    assert ev('walking.active && yard.current()==="base"')
    assert '03 · Transpalette' in p.locator('#fleet-route').inner_text()
    press('p')
    assert ev('fleetUI.open && document.activeElement.dataset.vehicle==="elec"')
    click('#fleet-mission')
    assert ev('yard.job?.id==="elec"')
    click('#fleet-main')
    assert ev('!yard.job')
    press('Escape')
    assert ev('!fleetUI.open && !menu.open && walking.active && !keys.size')
    print('Garage · 7 modèles, 5 tailles, mission, flèche, accès à pied et abandon confirmé OK')

    ev('launch(true)')
    click('#fleet-toggle')
    assert ev("yard.current()==='elec' && yard.owned('elec') && !yard.owned('base')")
    assert p.locator('[data-vehicle]').evaluate_all('(rows)=>rows.map(r=>r.dataset.vehicle)') == [
        'elec','gerbeur','base','retract','diesel','pince','tracteur']
    assert '1,65' in p.locator('#fleet-size').inner_text()
    click('[data-vehicle=diesel]')
    assert p.locator('#fleet-main').is_disabled()
    assert 'Gerbeur' in p.locator('#fleet-notice').inner_text()
    click('[data-vehicle=gerbeur]')
    assert 'Trésorerie' in p.locator('#fleet-notice').inner_text()
    ev("""window.realStatement=statement
      statement=day=>{const account=realStatement(day);return {...account,cash:account.cash+1000}}""")
    cash = ev('statement(shift.day).cash')
    price = ev('yard.spec("gerbeur").price')
    press('Home')
    press('ArrowDown')
    press('Enter')
    assert ev('fleetUI.open && !yard.owned("gerbeur") && !document.getElementById("fleet-cancel").hidden')
    press('Escape')
    assert ev('fleetUI.open && !yard.owned("gerbeur")')
    press('Enter')
    press('Enter')
    assert ev("""()=>{
        const q=yard.position('gerbeur'),s=depotPlan.slot('gerbeur')
        return yard.owned('gerbeur') && q && q.x===s.x && q.z===s.z && q.heading===s.heading
    }""")
    assert 'place 04' in p.locator('#fleet-notice').inner_text()
    assert 'Prochain' in p.locator('[data-vehicle=base]').inner_text()
    assert ev('statement(shift.day).cash') == cash-price
    click('#fleet-main')
    assert ev('!fleetUI.open && yard.target?.id==="gerbeur" && yard.current()==="elec"')
    assert ev('statement(shift.day).cash') == cash-price
    assert not errors, errors
    print('Garage · T18 offert, devis refusé et annulé, achat unique et livraison en place 04 OK')
    browser.close()
