"""Achats en carrière, prix, palettes physiques, prévisions et sauvegardes."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route(url+'**', lambda r: r.fulfill(path=root / (r.request.url[len(url):] or 'index.html')))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.goto(url)
    ev = page.evaluate

    def click(selector):
        page.locator('#'+selector).dispatch_event('click')
        assert not errors, errors

    def shop():
        page.keyboard.press('Tab')
        click('show-shop')
        assert ev("orderTab==='shop' && !supplyPanel.hidden")

    def buy(sku,n):
        page.locator('#qty-'+sku).fill(str(n))
        assert not ev('checkout.disabled')
        click('buy-products')

    click('career')
    click('begin')
    assert ev('!dayPlan(1).times.length && nextEvent()===95*minuteMs')
    shop()
    assert page.locator('.shortage').all_text_contents()==['1','1','2','1','0']
    assert ev('new Set(products.map(p=>p.color)).size===5')
    for w,h in [(1920,1080),(1366,768),(1024,600),(800,450),(640,360),(568,320),(390,844),(320,568)]:
        page.set_viewport_size({'width':w,'height':h})
        assert ev("""[tablet,document.querySelector('#order-content'),...productRows,
          ...tablet.querySelectorAll('button')].every(e=>e.scrollWidth<=e.clientWidth+1)"""),(w,h)
    page.set_viewport_size({'width':1280,'height':800})
    for n in ('-1','1.5','4','100',''):
        page.locator('#qty-IN').fill(n)
        assert ev('checkout.disabled')
        click('buy-products')
        assert ev('!shift.supply.lots.length && statement(1).cash===200')
    page.locator('#qty-IN').fill('2')
    page.keyboard.press('ArrowDown')
    assert ev("orderTab==='shop' && quantities[2].value==='1'")
    for sku in ('FO','PA','IN','IM'):
        page.locator('#qty-'+sku+' + button').dispatch_event('click')
    ev("quantities[0].focus();advanceClock(minuteMs)")
    assert ev("document.activeElement===quantities[0] && basketTotals().cost===180")
    click('buy-products')
    click('buy-products')
    assert ev("""statement(1).cash===20 && statement(1).net===-180 &&
        shift.supply.lots.length===4 && dayPlan(1).times.length===5 && nextEvent()===11*minuteMs""")
    assert page.locator('.transit').all_text_contents()==['1','1','2','1','0']
    assert page.locator('.shortage').all_text_contents()==['0']*5
    click('show-finance')
    assert 'Achat · 2 × Informatique' in page.locator('#finance').inner_text()
    assert ev("""() => {
      const bad=captureCareer()
      bad.shift.supply.lots[0].qty=-1
      return !validCareer(bad) && validCareer(captureCareer())
    }""")
    page.reload()
    click('continue')
    ev('advanceClock(transit-1)')
    assert ev('!issuedCount(shift) && !stockItems().length')
    ev('advanceClock(1);unload(5);replenish()')
    assert ev("""shift.pending===3 && stockItems().length===2 && !assigned.size &&
      stockItems().every(p=>p.box.children[1].material.color.getHexString()===productFor(p.bill).color.slice(1))""")
    shop()
    assert page.locator('.free').all_text_contents()==['1','1','0','0','0']
    assert page.locator('.transit').all_text_contents()==['0','0','2','1','0']
    ev("""() => {
      const p=pallets[0],bay=bays.at(-1)
      Object.assign(p,{bay,x:bay.x,z:bay.z,stored:true})
      advanceClock(95*minuteMs-shift.elapsed)
    }""")
    assert ev("assigned.get(1)===0 && pallets[0].sorted && pallets[0].bill.dock==='E01'")
    assert page.locator('.shortage').all_text_contents()==['0']*5
    ev('replenish();unload(5);advanceClock(214*minuteMs-shift.elapsed)')
    assert ev("assigned.get(3)===2 && assigned.get(2)===1 && statement(1).cash===20")
    ev('advanceClock(595*minuteMs-shift.elapsed)')
    buy('PA',1)
    assert 'J2' in page.locator('#purchase-note').inner_text()
    ev('advanceClock(closing)')
    assert ev("statement(1).net===-455 && closingOrders().carry===6 && !tablet.open")
    shop()
    assert ev('checkout.disabled && quantities.every(i=>i.disabled)')
    page.keyboard.press('Escape')
    click('next-day')
    assert ev('nextEvent()===5*minuteMs && shift.pending===2')
    page.reload()
    click('continue')
    ev('advanceClock(5*minuteMs)')
    assert ev('shift.pending===3 && statement(2).net===0 && statement(2).cash===-255 && receiptFor(6).day===2')
    print('Panier, prix, commandes, reports, huit formats et débits uniques OK')

    # Simulate a v8 career with two blocked inlets and a third pallet queued.
    ev("""() => {
      launch(true)
      delete shift.supply
      advanceClock(95*minuteMs);unload(5)
      const data=captureCareer()
      data.version=8
      localStorage.setItem(saveKey,JSON.stringify(data))
    }""")
    page.reload()
    click('continue')
    assert ev("""shift.supply.base===3 && shift.pending===1 && assigned.get(1)===0 &&
      statement(1).cash===200 && nextEvent()===145*minuteMs""")
    shop()
    buy('TE',1)
    ev('advanceClock(transit)')
    assert ev("""receiptFor(3).goods==='Informatique' && receiptFor(4).goods==='Textiles' &&
      shift.pending===2 && validCareer(captureCareer())""")
    assert not errors, errors
    browser.close()
    print('Reprise v8, file conservée et nouveaux achats OK')
