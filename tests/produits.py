"""Achats en carrière, prix, palettes physiques, prévisions et sauvegardes."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import board_vehicle, classic_calendar, clock_in, confirm_boss

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route(url+'**', lambda r: r.fulfill(path=root / (r.request.url[len(url):] or 'index.html')))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    classic_calendar(page)
    page.goto(url)
    ev = page.evaluate

    def click(selector):
        page.locator('#'+selector).dispatch_event('click')
        assert not errors, errors

    def shop():
        page.keyboard.press('Tab')
        click('show-shop')
        assert ev("orderTab==='shop' && !supplyPanel.hidden")

    def confirm_basket():
        button = page.locator('#buy-products')
        assert button.is_hidden()
        page.locator('#see-cart').click()
        assert button.is_visible() and button.is_enabled()
        button.click()
        assert not errors, errors

    def buy(sku,n):
        page.locator('#qty-'+sku).fill(str(n))
        confirm_basket()

    # Saved purchases keep their product indices, including the optional D50 load.
    skus = 'FO PA IN IM TE EL VE TU BO FU CI VI MA PD SA BL'.split()

    def check_counts(selector, *units):
        expected = [str(n) for n in units] + ['0'] * (len(skus)-len(units))
        actual = page.locator('#products .product '+selector).all_text_contents()
        assert actual == expected, (selector, actual)

    click('career')
    click('begin')
    board_vehicle(page)
    assert ev('!dayPlan(1).times.length && nextEvent()===closing && reservations.size===5')
    shop()
    assert ev('products.map(p=>p.sku)') == skus
    assert ev('new Set(products.map(p=>p.color)).size') == len(skus)
    check_counts('.shortage',1,1,2,1)
    for w,h in [(1920,1080),(1366,768),(1024,600),(800,450),(640,360),(568,320),(390,844),(320,568)]:
        page.set_viewport_size({'width':w,'height':h})
        assert ev("""[tablet,document.querySelector('#order-content'),...productRows,
          ...tablet.querySelectorAll('button')].every(e=>e.scrollWidth<=e.clientWidth+1)"""),(w,h)
    page.set_viewport_size({'width':1280,'height':800})
    for n in ('-1','1.5','4','100',''):
        page.locator('#qty-IN').fill(n)
        click('see-cart')
        assert ev('checkout.disabled')
        click('buy-products')
        assert ev('!shift.supply.lots.length && statement(1).cash===200')
        click('shop-cartons')
    page.locator('#qty-IN').fill('2')
    page.keyboard.press('ArrowDown')
    assert ev("orderTab==='shop' && quantities[2].value==='1'")
    for sku in ('FO','PA','IN','IM'):
        page.locator('#qty-'+sku+' + button').dispatch_event('click')
    ev("quantities[0].focus();advanceClock(minuteMs)")
    assert ev("document.activeElement===quantities[0] && basketTotals().cost===180")
    confirm_basket()
    # Un second clic sur le bouton désactivé ne doit pas encaisser deux fois.
    click('buy-products')
    assert ev("""statement(1).cash===20 && statement(1).net===-180 &&
        shift.supply.lots.length===4 && dayPlan(1).times.length===5 && nextEvent()===11*minuteMs""")
    check_counts('.transit',1,1,2,1)
    check_counts('.shortage')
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
    assert ev("""shift.pending===3 && stockItems().length===2 && assigned.size===2 &&
      stockItems().every(p=>p.box.children[1].material.color.getHexString()===productFor(p.bill).color.slice(1))""")
    shop()
    check_counts('.free')
    check_counts('.transit',0,0,2,1)
    ev("""() => {
      const p=pallets[0],bay=bays.at(-1)
      Object.assign(p,{x:bay.x,z:bay.z,a:0})
      locateStock(p)
    }""")
    assert ev("assigned.get(1)===0 && pallets[0].sorted && pallets[0].bill.dock==='E01'")
    check_counts('.shortage')
    ev('replenish();unload(5)')
    assert ev("assigned.get(3)===2 && assigned.get(2)===1 && statement(1).cash===20")
    ev('advanceClock(595*minuteMs-shift.elapsed)')
    buy('PA',1)
    receipt = page.locator('#purchase-note')
    assert receipt.is_visible() and 'J2' in receipt.inner_text() and '08:05' in receipt.inner_text()
    ev('advanceClock(closing)')
    assert ev("statement(1).net===-455 && closingOrders().carry===6 && !tablet.open")
    confirm_boss(page)
    shop()
    assert ev('tablet.open && checkout.disabled && quantities.every(i=>i.disabled)')
    page.keyboard.press('Escape')
    click('next-day')
    clock_in(page)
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
      reservations.clear()
      reservations.set(0,[]) // Seule la commande 0041 était ouverte à 09:35 dans la v8.
      delete shift.dailyOrdersFrom
      advanceClock(95*minuteMs);unload(5)
      const data=captureCareer()
      data.version=8
      localStorage.setItem(saveKey,JSON.stringify(data))
    }""")
    page.reload()
    click('continue')
    assert ev("""shift.supply.base===3 && shift.pending===1 && assigned.get(1)===0 &&
      statement(1).cash===200 && nextEvent()===closing && assigned.size===2""")
    shop()
    buy('TE',1)
    ev('advanceClock(transit)')
    assert ev("""receiptFor(3).goods==='Informatique' && receiptFor(4).goods==='Textiles' &&
      shift.pending===2 && validCareer(captureCareer())""")
    print('Reprise v8, file conservée et nouveaux achats OK')

    # A v9 career already past day 5 keeps its original order history.
    ev("""() => {
      launch(true)
      shift.freightDay=999
      shift.planning.from=9
    }""")
    for day in range(1,6):
        ev('advanceClock(closing)')
        if day<5:
            click('next-day')
            clock_in(page)
    ev("""() => {
      const record=captureCareer()
      record.version=9
      delete record.legacyRowC
      delete record.shift.freightDay
      delete record.shift.planning
      localStorage.setItem(saveKey,JSON.stringify(record))
    }""")
    page.reload()
    click('continue')
    assert ev("""screenId==='complete' && shift.freightDay===6 &&
      ordersOn(5)[0].goods==='Fournitures' && ordersOn(6)[0].goods==='Électroménager'""")

    # Use the original E25 for the first-tier lift and braking comparison.
    ev('launch(true);yard.restore()')
    shop()
    page.locator('#qty-EL').fill('1')
    page.locator('#qty-VE').fill('1')
    confirm_basket()
    page.keyboard.press('Escape')
    ev('advanceClock(transit);unload(5)')
    page.reload()
    click('continue')
    assert ev("""yard.current()==='base' && pallets[0].mass===1300 && pallets[1].mass===740 &&
      pallets[1].bill.fragility==='Très élevée' && statement(1).cash===65""")
    assert ev("""() => {
      const [heavy,glass]=pallets
      const rise=p=>{
        cargo=p
        lift=liftSpeed=0
        fork.base=tiers[1];fork.carry=true
        for(let i=0;i<120;i++) advanceLift(1/120)
        return lift
      }
      return rise(heavy)<.8*rise(glass)
    }""")
    assert ev("""() => {
      const [heavy,glass]=pallets
      const brakingDistance=p=>{
        cargo=p
        x=0;z=2;heading=0;omega=0;velocity=1.5
        for(let i=0;i<240 && velocity;i++) drive(1/120)
        return x
      }
      return brakingDistance(heavy)>1.1*brakingDistance(glass)
    }""")
    assert ev("""() => {
      const [heavy,glass]=pallets
      if(parcelHealth.max(glass)!==100 || parcelHealth.max(heavy)!==180) return false
      for(let i=0;i<360;i++) {
        strain(heavy,.22,1/120)
        strain(glass,.22,1/120)
      }
      if(heavy.damage!==0 || glass.damage!==0) return false
      strain(heavy,.4,1)
      strain(glass,.4,1)
      return glass.damage>0 && heavy.damage>glass.damage && heavy.damage<glass.damage*1.15 &&
        !heavy.wear && !glass.wear
    }""")
    assert not errors,errors
    print('Migration des commandes, reprise du lot, levée, freinage et fragilité OK')
    browser.close()
