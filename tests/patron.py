"""Dernier passage du badge, appel personnel à 18 h et retour au bilan."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root, clock_in

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    p.goto(url, wait_until='domcontentloaded', timeout=120000)
    assert not errors, errors
    ev, press = p.evaluate, p.keyboard.press
    ev('renderer.render=()=>{};courPreparation.schedule=()=>{};launch(true,null,"accueil")')
    clock_in(p)
    ev('advanceClock(closing-30*minuteMs-1)')
    assert ev('!exitOpen() && !registerClock(0).ok && !signedOut()')
    ev('advanceClock(1); saveCareer(); window.evening=savedText')
    assert ev("exitOpen() && !!parseCareer(evening) && !bossCall.open"), ev('storageIssue')
    press('Tab')
    assert ev('tablet.open')
    ev('advanceClock(30*minuteMs-1)')
    assert ev('tablet.open && !bossCall.open')
    ev('advanceClock(1)')
    assert ev("""!tablet.open && bossCall.open && screenId==='complete' && shift.elapsed===closing &&
        document.activeElement.id==='boss-confirm' && !!parseCareer(savedText)"""), errors
    ev('advanceClock(10)')
    assert ev('bossCall.open')
    assert p.locator('#boss-line').text_content() == 'Eh oh, va pointer, je ne veux pas payer les heures supplémentaires'
    assert ev("document.querySelector('.qboss-mouth').getAnimations().length===1")
    for w,h in [(1920,1080),(1280,720),(1024,600),(640,360),(568,320),(390,844),(320,568)]:
        p.set_viewport_size(dict(width=w,height=h))
        assert ev("""()=>{
          const d=document.getElementById('boss-call')
          const rect=document.getElementById('boss-confirm').getBoundingClientRect()
          return d.scrollHeight<=innerHeight+1 && d.scrollWidth<=innerWidth+1 &&
            rect.bottom<=innerHeight && rect.right<=innerWidth && rect.top>0
        }"""), (w,h)
    p.set_viewport_size(dict(width=1280,height=720))
    end = ev('savedText')
    for key in ['Escape','Tab','y','ArrowDown']:
        press(key)
        assert ev("bossCall.open && !tablet.open && screenId==='complete'")
    press('Enter')
    assert ev("""!bossCall.open && screenId==='complete' && shift.day===1 &&
        document.activeElement.id==='next-day'""")
    assert ev('savedText') == end
    p.locator('#open-campaign').click()
    p.locator('#back-campaign').click()
    assert ev("screenId==='complete' && !bossCall.open")
    ev('launch(true,parseCareer(savedText))')
    assert ev("!bossCall.open && screenId==='complete' && shift.day===1")
    # Une sortie est confirmée au contact, indépendamment du message du matin.
    ev('launch(true,parseCareer(evening))')
    press('e')
    ev('badgeSwipe.step(.89)')
    assert ev('badgeSwipe.active(0) && !signedOut()')
    ev('badgeSwipe.step(.01)')
    assert ev('signedOut() && badgeSwipe.confirmation().exit && !!parseCareer(savedText)'), ev('storageIssue')
    assert ev("""()=>{
      const s=JSON.parse(savedText)
      return [['solo','solo'],['absent'],1,null].every(bad=>{
        s.attendance.departures=bad
        return !parseCareer(JSON.stringify(s))
      })
    }""")
    ev('launch(true,parseCareer(savedText))')
    assert ev('signedOut() && !registerClock(0).ok')
    ev('advanceClock(closing-shift.elapsed)')
    assert ev("!bossCall.open && screenId==='complete' && !storageIssue")
    press('Enter')
    assert ev('shift.day===2 && !signedOut() && !mayWork() && !bossCall.open')
    # À la dernière image, le contact à 18 h pile est valable, 1 ms après est trop tard.
    for remaining in [900,899]:
        ev(f"launch(true,parseCareer(evening));advanceClock(closing-shift.elapsed-{remaining})")
        press('e')
        ev('for(let i=0;i<45;i++)stepFrame(20)')
        assert ev('signedOut()') == (remaining==900)
        assert ev('bossCall.open') == (remaining==899)
    p.locator('#boss-confirm').click()
    assert ev("screenId==='complete' && !bossCall.open")
    p.emulate_media(reduced_motion='reduce')
    ev("launch(true,parseCareer(evening));advanceClock(closing-shift.elapsed)")
    assert ev("bossCall.open && document.querySelector('.qboss-mouth').getAnimations().length===0")
    press('Space')
    assert ev("screenId==='complete' && !bossCall.open")
    ev("launch(false,null,'accueil')")
    assert ev('!exitOpen() && !bossCall.open')
    assert not errors, errors
    print('Sortie à 17 h 30, sauvegarde, tablette, bilan unique, sept formats et contact limite OK')
    browser.close()
