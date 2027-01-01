"""Carrière horaire, tri facultatif, prime, tablette et reports de file."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import board_vehicle, classic_calendar, clock_in

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route(url+'**', lambda r: r.fulfill(path=root / (r.request.url[len(url):] or 'index.html')))
    page.add_init_script("""window.requestAnimationFrame=()=>0
      window.run=n=>{for(let i=0;i<n;i++) simulate(physicsStep);update()}
      window.ship=(n,index)=>{
        const d=exits[index],p=resting().find(p=>p.bill.number===n)
        Object.assign(p,{x:d.x,z:d.z,bay:null,tier:0})
        startShipment(d,p);dispatch(12.4);update()
      }""")
    classic_calendar(page)
    page.goto(url)
    evaluate = page.evaluate

    # Exercise the historical hourly contracts and their original payouts.
    def choose(button):
        page.locator('#'+button).dispatch_event('click')
        if button in ('begin','next-day'):
            evaluate('shift.stockDay=shift.day+1;reservations.clear();updateClock()')
            if button == 'next-day':
                clock_in(page)
        assert not errors, errors

    def resume():
        evaluate('saveCareer()')
        before = evaluate('captureCareer()')
        page.reload()
        choose('continue')
        assert evaluate('captureCareer()') == before

    choose('career')
    choose('begin')
    board_vehicle(page)
    page.keyboard.press('Tab')
    assert page.locator('.flow-order').count() == 5
    assert page.locator('.order-row strong').all_text_contents() == [f'Q{i:03}' for i in range(1,11)]
    icons = page.locator('.flow-order .rack svg')
    assert icons.evaluate_all('icons=>icons.map(icon=>icon.dataset.product)') == ['FO','PA','IN','IM','TE']
    assert evaluate('ordersOn(1).every(o=>o.size===2 && o.ready-o.arrival===72000)')
    for w,h in [(1920,1080),(1366,768),(1024,600),(800,450),(640,360),(568,320),(390,844),(320,568)]:
        page.set_viewport_size({'width':w,'height':h})
        assert evaluate("""() => {
          const fits=el=>el.scrollWidth<=el.clientWidth+1
          return fits(tablet) && fits(document.querySelector('#order-content')) &&
            [...tablet.querySelectorAll('button,#order-content')].every(el=>{
              const r=el.getBoundingClientRect()
              return r.top>=0 && r.bottom<=innerHeight+1 && fits(el)
            })
        }"""), (w,h)
    page.keyboard.press('PageDown')
    assert evaluate("document.querySelector('#order-content').scrollTop>0")
    page.set_viewport_size({'width':1280,'height':720})
    page.keyboard.press('Escape')
    evaluate('advanceClock(5999)')
    assert evaluate('!issuedCount(shift) && task.hidden')
    evaluate('advanceClock(1)')
    assert evaluate("inlets[0].load.bill.code==='0041' && !inlets[1].load && task.textContent.includes('09:05')")
    # Place the first load on the upper deck using the actual forks.
    evaluate("""() => {
      yard.restore() // Ancien parc, exercice de rangement à deux étages sur E25
      run(620)
      const bay=bays[2]
      x=bay.x+.65;z=bay.z+5.4;heading=-Math.PI/2
      Object.assign(pallets[0],{x,z:bay.z+3.4,a:.07})
      handle();run(80);handle(1);run(460);handle(1);run(460)
      keys.add('z');run(250);keys.clear();run(40);handle();run(80)
      advanceClock(71999)
    }""")
    assert evaluate("!cargo && !pallets[0].sorted && task.textContent.includes('A03')")
    resume()
    evaluate('advanceClock(1)')
    assert evaluate("pallets[0].sorted && inlets[1].load.bill.ref==='Q002' && task.textContent.includes('E01')")
    resume()
    evaluate('run(620);ship(1,0);ship(2,0)')
    assert evaluate("outcomes.get(1).sorted && !outcomes.get(2).sorted && statement(1).cash===325")
    resume()
    assert evaluate('statement(1).cash===325')
    # The row is free even for historical contracts.
    evaluate("""() => {
      advanceClock(72000);unload(5)
      const p=resting()[0],bay=bays[0]
      Object.assign(p,{bay,x:bay.x,z:bay.z,tier:1,stored:true})
      advanceClock(72000);unload(5)
    }""")
    assert evaluate("""resting().filter(p=>p.sorted).length===1 && resting().every(p=>
      p.box.children[1].material.color.getHexString()===products[1].color.slice(1))""")
    evaluate('ship(3,1);ship(4,1)')
    assert evaluate('statement(1).cash===450 && !incidentsFor(1).length')
    # A late departure must not pay even after staging in the correct row.
    evaluate("""() => {
      advanceClock(72000);unload(5)
      const p=resting()[0],bay=bays[6]
      Object.assign(p,{bay,x:bay.x,z:bay.z,tier:1,stored:true})
      advanceClock(391*minuteMs-shift.elapsed);unload(5);ship(5,1)
    }""")
    assert evaluate('outcomes.get(5).sorted && statement(1).cash===594 && incidentsFor(1).length===1')
    evaluate('advanceClock(closing-shift.elapsed)')
    assert evaluate('shift.pending===3 && issuedCount(shift)===7')
    choose('next-day')
    assert evaluate("ordersOn(2)[0].code==='0046' && orderFor(11).day===2 && orderFor(10).day===1")
    evaluate('advanceClock(6000);ship(6,1);replenish();unload(0)')
    assert evaluate("inlets.some(d=>d.load?.bill.ref==='Q008') && shift.pending===3")
    resume()
    assert not errors, errors
    browser.close()
    print('Dix arrivages, cinq commandes, huit formats, tri, primes, départs directs et file du lendemain OK')
