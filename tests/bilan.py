"""Bilan de 18 h, reports entre journées et consultation de la boutique."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import classic_calendar, clock_in, confirm_boss

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route(url+'**', lambda r: r.fulfill(path=root / (r.request.url[len(url):] or 'index.html')))
    page.add_init_script("""window.requestAnimationFrame=()=>0
      window.send=(n,quay,seconds)=>{
        const d=exits[quay],p=resting().find(p=>p.bill.number===n)
        Object.assign(p,{x:d.x,z:d.z})
        startShipment(d,p)
        dispatch(seconds)
      }""")
    classic_calendar(page)
    page.goto(url)
    evaluate = page.evaluate
    press = page.keyboard.press

    # Exercise the historical hourly contracts and their original payouts.
    def choose(button):
        page.locator('#'+button).dispatch_event('click')
        if button in ('begin','next-day'):
            evaluate('shift.stockDay=shift.day+1;reservations.clear();updateClock()')
            clock_in(page)
        assert not errors, errors

    def value(selector):
        return page.locator(selector).inner_text().replace('\xa0',' ').replace('\u202f',' ')

    def verify_resume():
        before = value('#report')
        snapshot = evaluate('captureCareer()')
        page.reload()
        choose('continue')
        assert evaluate("screenId==='complete' && document.activeElement.id==='next-day'")
        assert value('#report') == before and evaluate('captureCareer()') == snapshot

    def layout():
        for w,h in [(1920,1080),(1366,768),(1024,600),(800,450),(640,360),(568,320),(390,844),(320,568)]:
            page.set_viewport_size({'width':w,'height':h})
            assert evaluate("""() => {
              const fits=el=>el.scrollWidth<=el.clientWidth+1
              return fits(front) && fits(document.querySelector('#report-body')) &&
                [...document.querySelectorAll('#complete button,#report-body')].every(el=>{
                  const r=el.getBoundingClientRect()
                  return fits(el) && r.top>=0 && r.left>=0 && r.bottom<=innerHeight+1 && r.right<=innerWidth+1
                })
            }"""), (w,h)
        page.set_viewport_size({'width':1440,'height':900})

    choose('career')
    choose('begin')
    # One paid departure, one shipment inside the trailer at closing, and
    # a third load still on the inbound conveyor when the clock stops.
    evaluate("""() => {
      advanceClock(hourlyPlan.times[1]);unload(5)
      send(1,0,12.4);advanceClock(hourlyPlan.times[2]-shift.elapsed);unload(1)
      send(2,0,6);advanceClock(closing-shift.elapsed)
    }""")
    confirm_boss(page)
    assert value('#sent')=='1' and value('#carry')=='9'
    assert all(q in value('#report') for q in ('Q002','Q003')) and 'Historique' not in value('#report')
    assert value('#net')=='-60 €' and value('#end-cash')=='140 €'
    layout()
    verify_resume()
    choose('review-day')
    assert page.locator('.posting').count()==5
    press('Escape')
    choose('shop')
    assert page.locator('.catalog-item').count()==4 and '360 €' in value('#catalog')
    layout()
    press('Escape')
    assert evaluate("catalog.hidden && screenId==='complete'")
    choose('shop')
    choose('next-day')
    evaluate('dispatch(6.4);unload(5);send(3,1,12.4);advanceClock(closing)')
    confirm_boss(page)
    assert value('#sent')=='2' and value('#issues')=='2'
    assert value('#carry')=='17' and '1 / 10 terminées' in value('#report'), (value('#report'), evaluate('closingOrders()'))
    assert value('#net')=='-30 €' and value('#end-cash')=='110 €'
    assert evaluate('outcomes.size===3 && outcomes.get(2).day===2')
    verify_resume()
    print('Deux clôtures, départ à cheval sur deux jours, reports et paiements uniques OK')

    # Orders can stay queued for days. Every unprocessed load counts once.
    for day in range(3,8):
        choose('next-day')
        evaluate('advanceClock(closing)')
        confirm_boss(page)
        assert int(value('#carry'))==day*10-3
    layout()
    page.set_viewport_size({'width':568,'height':320})
    press('PageDown')
    assert evaluate("document.querySelector('#report-body').scrollTop>0")
    press('PageUp')
    assert evaluate("document.querySelector('#report-body').scrollTop===0")
    page.set_viewport_size({'width':1440,'height':900})
    verify_resume()
    press('Escape')
    choose('career')
    choose('begin')
    evaluate("""() => {
      advanceClock(hourlyPlan.times[0]);unload(5);send(1,1,12.4)
      replenish();unload(5);advanceClock(closing-shift.elapsed)
    }""")
    confirm_boss(page)
    assert value('#issues')=='1' and value('#carry')=='9'
    assert 'Q001 mauvais quai' in value('#report') and 'Erreurs de quai · 1' in value('#report')
    assert value('#net')=='-310 €'
    assert not errors, errors
    browser.close()
    print('Huit formats, boutique sans achat, file sur sept jours et erreur de quai OK')
