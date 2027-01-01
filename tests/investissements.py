"""Jours 1 à 4, achats échelonnés et budget de reprise du lendemain."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import classic_calendar, clock_in

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1366, 'height': 768}, offline=True)
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("""window.requestAnimationFrame=()=>0
      window.check=(ok,what)=>{if(!ok) throw Error(what)}
      window.buyMissing=()=>{
        openOrders()
        selectOrderTab('shop')
        productRows.forEach((row,i)=>quantities[i].value=row.querySelector('.shortage').textContent)
        renderBasket()
        check(!checkout.disabled,'Panier J'+shift.day)
        checkout.click()
        closeOrders()
      }
      window.receiveGoods=(sorted=false)=>{
        for(let i=0;i<20 && inlets.some(d=>d.load);i++) {
          unload(5)
          for(const [index,p] of stockItems().entries()) {
            const bay=sorted?bays[index]:null
            Object.assign(p,{x:bay?bay.x-.85:2+index%4*2,z:bay?bay.z:4-Math.floor(index/4)*2,a:0,tier:0})
            if(bay) locateStock(p)
          }
          replenish()
        }
      }
      window.serveUntil=(end=closing,sorted=false)=>{
        while(shift.elapsed<end) {
          advanceClock(Math.min(end,nextEvent())-shift.elapsed)
          if(shift.elapsed===closing) break
          receiveGoods(sorted)
          for(const p of stockItems().filter(p=>p.bill.dock)) {
            const d=exits.find(d=>d.id===p.bill.dock)
            Object.assign(p,{x:d.x,z:d.z,bay:null,tier:0})
            startShipment(d,p)
            dispatch(12.4)
            check(p.shipped,'Départ '+p.bill.ref)
          }
        }
      }""")
    classic_calendar(p)
    p.goto(url)
    ev = p.evaluate

    def choose(selector):
        p.locator('#'+selector).dispatch_event('click')
        assert not errors, errors
        if selector=='next-day':
            clock_in(p)

    for sorted_goods, balance, gap in [(True, 245, 95), (False, 120, 220)]:
        ev("""sorted=>{
          launch(true)
          buyMissing()
          serveUntil(closing,sorted)
          check(delivered===5 && validCareer(captureCareer()),'bilan J1')
        }""", sorted_goods)
        before = ev('localStorage.getItem(saveKey)')
        choose('shop')
        choose('buy-tires')
        text = p.locator('#catalog .tomorrow').inner_text().replace('\xa0',' ')
        assert all(t in text for t in (f'{balance} €', '11 palettes', '340 €', f'{gap} €',
                                         '2 × Imprimés', '50 €', 'Studio Rivage', '0046', 'J2')), text
        assert ev("""!tomorrowBudget(14).suggestion && tomorrowBudget(15).suggestion.cost===15 &&
          tomorrowBudget(25).suggestion.qty===1 && tomorrowBudget(25).suggestion.item.sku==='IM' &&
          tomorrowBudget(340).shortage===0""")
        for w,h in [(1366,768),(800,450),(390,844),(320,568)]:
            p.set_viewport_size({'width':w,'height':h})
            assert ev("""[...document.querySelectorAll('#report-body,#catalog,.tomorrow,.purchase-actions')]
              .every(el=>el.scrollWidth<=el.clientWidth+1)"""), (w,h)
        p.set_viewport_size({'width':1366,'height':768})
        choose('cancel-purchase')
        assert ev('localStorage.getItem(saveKey)') == before
        choose('buy-tires')
        choose('confirm-purchase')
        assert ev('statement(1).cash') == balance
        assert ev('campaign.pace.marks.equipment.ms===closing')
        choose('next-day')
        ev("""()=>{
          check(buySupplies([0,0,0,2,0,0,0]).cost===50,'Imprimés')
          serveUntil(23*minuteMs)
          check(delivered===2,'Studio Rivage')
          if(statement(2).cash<290) {
            check(buySupplies([0,0,2,0,0,0,0]).cost===120,'Informatique')
            serveUntil(72*minuteMs)
            check(statement(2).cash===510,'Technova')
          }
          buyMissing()
          serveUntil()
        }""")
        for day in [3,4]:
            choose('next-day')
            ev('buyMissing();serveUntil()')
        assert ev("""outcomes.size===45 && campaignMetrics().shipped===45 &&
          !outstandingOrders().length && !storageIssue && validCareer(captureCareer())""")
        print('Pneus, solde',balance,'€, écart',gap,'€, 45 livraisons à J4')

    # J2 closes with a signed contract for J3, a broken pallet, three
    # reserved loads and one free item, plus the belts, queue and late lot.
    ev("""()=>{
      launch(true)
      buyMissing()
      serveUntil(closing,true)
    }""")
    choose('next-day')
    ev("""()=>{
      check(decideContract(0,true),'signature')
      check(buySupplies([0,0,0,5,0,0,0]),'achat')
      advanceClock(transit);receiveGoods()
      advanceClock(23*minuteMs-shift.elapsed)
      const brokenLoad=stockItems().find(p=>p.bill.code==='0046')
      brokenLoad.lost=true
      broken++
      recordOutcome(brokenLoad,null)
      recycle(brokenLoad)
      advanceClock(580*minuteMs-shift.elapsed)
      check(buySupplies([3,0,0,0,0,0,0]),'tapis')
      advanceClock(15*minuteMs)
      check(inlets.filter(d=>d.load).length===2 && shift.pending===1,'file')
      check(buySupplies([0,2,0,0,0,0,0]),'en route')
      advanceClock(closing-shift.elapsed)
      check(validCareer(captureCareer()) && !storageIssue,'sauvegarde')
    }""")
    # J2 leaves FO2 PA3 IN3. J3 adds FO3 PA3 IN4 IM3 and the signed FO2.
    # Subtract the 3 FO at receiving, the late 2 PA and 1 free IM, once.
    def check_needs():
        data = ev("""()=>{
          const plan=tomorrowBudget(1000)
          return [plan.rows.map(r=>r.missing),plan.covered,plan.cost,plan.shortage]
        }""")
        assert data == [[4,4,7,2]+[0]*12,6,610,0], data
    check_needs()
    p.reload()
    choose('continue')
    check_needs()
    choose('next-day')
    ev("openOrders();selectOrderTab('shop')")
    assert ev("productRows.map(row=>Number(row.querySelector('.shortage').textContent))") == [4,4,7,2]+[0]*12
    assert not errors, errors
    print('Reports, casse, réserve, contrat, tapis, file, trajet et reprise OK')
    browser.close()
