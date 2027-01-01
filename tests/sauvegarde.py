"""Reprendre une carrière dans Chromium après fermeture du navigateur."""
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
from standalone import board_vehicle, clock_in

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
errors = []

with TemporaryDirectory() as profile, sync_playwright() as pw:
    def open_game():
        browser = pw.chromium.launch_persistent_context(profile, executable_path=which('chromium'))
        browser.route(url + '**', lambda r: r.fulfill(path=root / (r.request.url[len(url):] or 'index.html')))
        tab = browser.pages[0]
        tab.on('pageerror', lambda e: errors.append(str(e)))
        tab.add_init_script("""window.requestAnimationFrame=()=>0
          window.run=n=>{for(let i=0;i<n;i++) simulate(physicsStep);update()}""")
        tab.goto(url)
        return tab

    def choose(button):
        page.locator('#' + button).dispatch_event('click')
        assert not errors, errors

    def resume():
        assert page.evaluate("!continueCareer.disabled && document.activeElement===continueCareer"), (
            page.evaluate("storageIssue"), errors)
        choose('continue')

    def reload_game():
        before = page.evaluate('captureCareer()')
        page.reload()
        resume()
        assert page.evaluate('captureCareer()') == before

    page = open_game()
    choose('career')
    choose('begin')
    board_vehicle(page)
    page.evaluate("openOrders();document.querySelector('#show-shop').click();quantities[0].value=1;quantities[1].value=1;renderBasket();checkout.click();closeOrders()")
    page.evaluate('advanceClock(transit)')
    page.evaluate('run(200);frame(nextSave+1)')
    assert page.evaluate('JSON.parse(localStorage.getItem(saveKey)).inlets.every(i=>i.load && i.time>1)')
    reload_game()
    assert page.evaluate("yard.current()==='elec'")
    # Continue with the historical fleet to test the second shelf on an E25.
    page.evaluate("""() => {
      const legacy=captureCareer()
      delete legacy.yard
      launch(true,parseCareer(JSON.stringify(legacy)))
      if(yard.current()!=='base') throw Error('E25 manquant à la migration')
      run(450)
      const bay=bays[2]
      x=bay.x+.65;z=bay.z+5.4;heading=-Math.PI/2
      Object.assign(pallets[0],{x,z:bay.z+3.4,a:.07})
      handle();run(80);handle(1);run(460);handle(1);run(460)
      keys.add('z');run(250);keys.clear();run(40);handle();run(80)
      x=inlets[1].x+2;z=inlets[1].z;heading=Math.PI
      lift=fork.base=0
      handle();run(80);handle(1);run(25)
      update()
    }""")
    assert page.evaluate("""pallets[0].bay===bays[2] && Math.abs(pallets[0].a-.07)<1e-10 && pallets[0].tier===2 &&
        cargo===pallets[1] && fork.carry && liftSpeed>0"""), page.evaluate("[savePallet(pallets[0]),cargo?.id,fork.carry,liftSpeed]")
    before = page.evaluate('captureCareer()')
    assert page.evaluate('parseCareer(JSON.stringify({...captureCareer(),wide:2})).wide===driverView')
    assert page.evaluate('parseCareer(JSON.stringify({...captureCareer(),wide:4}))===null')
    page.close()
    page.context.close()
    page = open_game()
    choose('career')
    assert page.evaluate("document.activeElement.id==='cancel-career'")
    page.keyboard.press('Enter')
    choose('start')
    page.evaluate('run(800)')
    page.reload()
    resume()
    assert page.evaluate('captureCareer()') == before
    assert page.evaluate('pallets[0].bay===bays[2] && cargo===pallets[1]')
    # Cancelling a career restart keeps the pause dialog and the current save.
    page.keyboard.press('v')
    page.keyboard.press('Escape')
    before_cancel = page.evaluate('captureCareer()')
    page.once('dialog', lambda d: d.dismiss())
    choose('restart')
    assert page.evaluate('captureCareer()') == before_cancel
    assert page.evaluate("menu.open && saveStatus.textContent==='Carrière sauvegardée'")
    page.keyboard.press('Escape')
    page.keyboard.press('v')
    page.keyboard.press('v')
    assert page.evaluate('driving()')
    print('Fermeture de Chromium, stock de travers, levée, mode libre et annulation OK')

    # Two distinct ways to lose a load, with a loose body and a detached box.
    page.evaluate("""() => {
      const p=pallets[0]
      p.x=0;p.z=1;freePallet(p,tiers[2])
      rupture(cargo)
      run(15)
    }""")
    assert page.evaluate('cargo.fall && !!pallets[0].loose')
    reload_game()
    page.evaluate('run(140)')
    assert page.evaluate('cargo.fall.landed && pallets[0].loose.broken && broken===2')
    reload_game()
    page.evaluate('run(480)')
    assert page.evaluate('!cargo.fall && !cargo.box.visible && !pallets[0].loose && broken===2')
    print('Chute, casse et disparition OK')

    page.keyboard.press('v')
    page.keyboard.press('Escape')
    page.once('dialog', lambda d: d.accept())
    choose('restart')
    board_vehicle(page)
    assert page.evaluate('driving() && !head.yaw && head.tilt===lookHeight()')
    page.evaluate("openOrders();document.querySelector('#show-shop').click();quantities[0].value=1;quantities[1].value=1;renderBasket();checkout.click();closeOrders()")
    page.evaluate('advanceClock(transit)')
    page.evaluate("""() => {
      run(600)
      for(let i=0;i<2;i++){
        const d=exits[i]
        x=d.x;z=d.z+2;heading=-Math.PI/2
        Object.assign(pallets[i],{x:x+.03,z:z-2,a:.02})
        handle();run(60);handle();run(35)
      }
      x=z=0
      run(610)
    }""")
    assert page.evaluate('exits.every(d=>d.belt.visible && d.area && d.load && !d.load.shipped)')
    reload_game()
    assert page.evaluate('exits.every(d=>d.area===d.path && d.load.outbound===d && d.belt.visible)')
    page.evaluate('run(470)')
    assert page.evaluate('delivered===2 && exits.every(d=>d.load.shipped)')
    reload_game()
    page.evaluate('run(500);frame(last+50)')
    assert page.evaluate("front.hidden && delivered===2 && exits.every(d=>!d.load)")
    page.evaluate('advanceClock(closing-shift.elapsed)')
    assert page.evaluate("screenId==='complete' && delivered===2 && JSON.parse(localStorage.getItem(saveKey)).shift.elapsed===closing")
    reload_game()
    assert page.evaluate("screenId==='complete' && delivered===2")
    choose('next-day')
    assert page.evaluate("shift.day===2 && !delivered && !shift.elapsed")
    print('Deux expéditions simultanées, reprise avant et après départ, clôture et lendemain OK')

    for data in ('{', '{"version":42}', '{"version":1,"pallets":[]}'):
        page.evaluate('value=>localStorage.setItem(saveKey,value)', data)
        page.reload()
        assert page.evaluate("continueCareer.disabled && storageIssue==='Sauvegarde illisible'")
        choose('career')
        page.keyboard.press('Enter')
        assert page.evaluate("screenId==='choices' && localStorage.getItem(saveKey)") == data
    choose('career')
    choose('begin')
    page.evaluate("localStorage.setItem(saveKey,'autre onglet')")
    page.keyboard.press('Escape')
    assert page.evaluate("localStorage.getItem(saveKey)==='autre onglet' && saveStatus.textContent.includes('onglet')")
    page.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error('bloqué')}})")
    page.reload()
    choose('career')
    choose('begin')
    clock_in(page)
    page.evaluate("openOrders();document.querySelector('#show-shop').click();quantities[0].value=1;quantities[1].value=1;renderBasket();checkout.click();closeOrders()")
    page.evaluate('advanceClock(transit)')
    page.evaluate('run(123)')
    page.keyboard.press('Escape')
    choose('quit')
    choose('continue')
    assert page.evaluate('inlets[0].time>1 && !!storageIssue')
    assert not errors, errors
    page.context.close()
    print('Données illisibles, autre onglet et stockage indisponible OK')
