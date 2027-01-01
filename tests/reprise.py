"""Troisième audit. Import d’anciennes parties, reprise, affichage et coût du journal."""
import json
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import board_vehicle, classic_calendar, clock_in

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1280, 'height': 720})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: d.accept())
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):] or 'index.html')))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    classic_calendar(page)
    page.goto(url)
    ev = page.evaluate
    press = page.keyboard.press

    def click(selector):
        page.locator(selector).dispatch_event('click')
        assert not errors, errors
        if selector=='#next-day':
            clock_in(page)

    def import_copy(data, expected):
        page.locator('#import-file').set_input_files({
            'name': 'copie.json', 'mimeType': 'application/json', 'buffer': json.dumps(data).encode()})
        page.wait_for_function('msg=>savesNote.textContent.includes(msg)', arg=expected, polling=50)

    click('#career')
    click('#begin')
    board_vehicle(page)
    ev("""renderer.render=()=>{}
      buySupplies([1,0,0,0,0,0,0]);advanceClock(95*minuteMs);unload(5);saveCareer()""")
    legacy = ev('captureCareer()')
    del legacy['companyId']
    ev("""buySupplies([1,0,0,0,0,0,0]);advanceClock(20*minuteMs);unload(5);saveCareer()""")
    press('Escape')
    click('#quit')
    click('#options')
    click('#solo-saves')
    before = ev('savedText')
    original = json.loads(before)
    bad = json.loads(before)
    bad['pallets'][0]['x'] = 40
    import_copy(bad, 'Q001')
    bad = json.loads(before)
    bad['z'] = -25
    import_copy(bad, 'Chariot')
    assert ev('localStorage.getItem(saveKey)') == before
    assert ev("!localStorage.getItem(saveKey+'.beforeRestore')")
    assert ev("""()=>{
      const copy=JSON.parse(savedText)
      copy.z=-25
      copy.pallets[0].z=-30.6
      copy.legacyRowC=true
      return !!parseCareer(JSON.stringify(copy))
    }""")
    assert ev("""()=>{
      const copy=JSON.parse(savedText)
      const dock=copy.exits[0],p=copy.pallets[0]
      // The trailer crosses the north wall. Its deposit must still originate
      // from the mark at the rear of the saved warehouse.
      copy.legacyRowC=true
      Object.assign(dock,{load:p.id,time:8.5,startX:exits[0].x,startZ:expandedNorth+1.96})
      p.x=dock.startX;p.z=expandedNorth-1
      if(!parseCareer(JSON.stringify(copy))) return false
      dock.startZ=compactNorth+1.96
      return !parseCareer(JSON.stringify(copy))
    }""")
    import_copy(legacy, 'restaurée')
    assert ev("suspended.companyId && suspended.companyId!==JSON.parse(localStorage.getItem(saveKey+'.beforeRestore')).companyId")
    click('#close-saves')
    press('Escape')
    click('#continue')
    ev('advanceClock(minuteMs);saveCareer();advanceClock(minuteMs);saveCareer()')
    assert ev("statement(1).cash===180 && stockItems().length===1")
    page.reload()
    click('#options')
    click('#solo-saves')
    assert ev("localStorage.getItem(saveKey+'.beforeRestore')") == before
    # A quota failure during restoration must preserve both sides of the swap.
    assert ev("""async()=>{
      const set=Storage.prototype.setItem
      const key=saveKey+'.beforeRestore',old=localStorage.getItem(key)
      try {
        Storage.prototype.setItem=function(k,v){
          if(k===saveKey) throw Error('Quota')
          set.call(this,k,v)
        }
        await restoreSlot(old)
        return localStorage.getItem(saveKey)===savedText && localStorage.getItem(key)===old
      } finally {Storage.prototype.setItem=set}
    }""")
    click('[data-restore=".beforeRestore"]')
    assert ev('suspended.companyId') == original['companyId']
    click('#close-saves')
    press('Escape')
    click('#continue')
    assert ev("clockLabel(shift.elapsed)==='09:55' && stockItems().length===2 && statement(1).cash===160")
    print('Import refusé hors dépôt, agrandissement reconnu, secours protégé après reprise, quota et redémarrage OK')

    ev('renderer.render=()=>{};advanceClock(closing)')
    click('#next-day')
    ev('advanceClock(closing)')
    click('#next-day')
    press('Escape')
    click('#quit')
    click('#options')
    click('#solo-saves')
    import_copy(legacy, 'restaurée')
    labels = page.locator('#saves-list').inner_text()
    assert 'Autre carrière · Dernier bilan' in labels and 'Autre carrière · Bilan précédent' in labels, labels
    click('#close-saves')
    press('Escape')
    click('#continue')
    ev("""const p=stockItems()[0],d=exits[0]
      Object.assign(p,{x:d.x,z:d.z});startShipment(d,p);dispatch(12.5);advanceClock(closing)""")
    click('#next-day')
    assert ev("campaign.chapter===2 && shift.day===2")
    ev("openOrders();selectOrderTab('shop');quantities[2].value='2';renderBasket();closeOrders()")
    press('Escape')
    click('#restart')
    board_vehicle(page)
    assert ev("""!menu.open && shift.day===1 && !basketTotals().count && !note.textContent &&
      document.querySelector('#game-mode').textContent===chapters[0].name &&
      parseCareer(localStorage.getItem(saveKey+'.archive')).campaign.chapter===2 && statement(1).cash===200""")
    print('Bilans signalés avant la reprise, panier et titre réinitialisés, archive intacte OK')

    ev('advanceClock(closing)')
    click('#rescue')
    click('#next-day')
    ev('advanceClock(240*minuteMs)')
    assert ev("""()=>{
      const expected=dispatchList(shift.day).filter(o=>unfinished(o) && !isLate(o,shift.day,shift.elapsed))
        .sort((a,b)=>priorityKey(a)-priorityKey(b)).slice(0,2)
      return deliveryRows.children.length===3 && expected.length===2 &&
        expected.every((o,i)=>deliveryRows.children[i].dataset.order===o.code) &&
        deliveryRows.querySelector('.backlog')?.textContent.includes('5 en retard')
    }""")
    # Le bandeau allégé laisse désormais assez de hauteur pour trois lignes à 380 px.
    # Quand la troisième ligne ne tient plus, le retard doit rester visible dans le titre.
    assert page.locator('#delivery-rows .backlog').is_visible()
    page.set_viewport_size({'width': 640, 'height': 320})
    assert page.locator('#delivery-rows .backlog').is_hidden()
    assert page.locator('#late-count').is_visible() and page.locator('#late-count').inner_text()=='5 en retard'
    press('l')
    assert ev('deliveryRows.hidden') and page.locator('#late-count').is_hidden()
    press('l')
    assert ev('!deliveryRows.hidden')
    print('Cinq retards regroupés, deux prochaines échéances et touche L OK')

    ev("""launch(true);buySupplies([1,0,0,0,0,0,0]);advanceClock(95*minuteMs);unload(5)
      x=inlets[0].x+3.1;z=inlets[0].z;heading=Math.PI;setInspection(true,pallets[0])""")
    for w,h in [(640,420),(680,460),(800,600),(960,540),(1024,600),(1024,768),
                (1152,648),(1280,720),(1366,768),(1440,900),(1600,900),(1920,1080)]:
        page.set_viewport_size({'width': w, 'height': h})
        for mode in range(2):
            assert ev("""mode=>{
              wide=mode;viewLabel();update();scene.updateMatrixWorld(true);draw()
              // The stubbed renderer does not refresh the viewing matrix.
              camera.updateMatrixWorld(true);updateInspection()
              const sizes=[inspection,guide,deliveryHud,ordersToggle].map(el=>el.getBoundingClientRect())
              return !ticket.hidden && sizes.every((a,i)=>a.width && a.height && a.bottom<=innerHeight &&
                sizes.slice(i+1).every(b=>a.left>=b.right || a.right<=b.left || a.top>=b.bottom || a.bottom<=b.top))
            }""",mode), (w,h,mode)
    print('Fiche colis, guide, livraisons et commandes dans les deux vues extérieures sur douze formats OK')

    # Measure ledger work rather than elapsed milliseconds on CI machines.
    ev("""()=>{
      launch(true)
      const s=captureCareer()
      s.shift.elapsed=transit
      for(let i=1;i<=256;i++){
        s.shift.supply.lots.push({first:i,product:0,qty:1,price:products[0].price,day:1,elapsed:0})
        s.outcomes.push({number:i,day:1,elapsed:transit,dock:null,sorted:false})
      }
      s.broken=256
      launch(true,parseCareer(JSON.stringify(s)))
      advanceClock(closing)
      document.querySelector('#rescue').click()
    }""")
    click('#next-day')
    assert ev("""()=>{
      const check=checkJournal,resolve=orderFor
      let runs=0,lookups=0
      checkJournal=(...args)=>{runs++;return check(...args)}
      orderFor=(...args)=>{lookups++;return resolve(...args)}
      try {
        const receipt=buySupplies([1,0,0,0,0,0,0])
        const current=statement(2)
        if(!receipt || storageIssue || runs || lookups>=256 || current.cash!==180) return false
        const copy=parseCareer(savedText)
        if(!copy || runs!==1) return false
        const damaged=structuredClone(copy)
        damaged.outcomes[0].day=0
        if(writeCareer(damaged) || runs!==2) return false
        const changed=structuredClone(copy)
        const lot=changed.shift.supply.lots[0]
        lot.product=1;lot.price=products[1].price
        if(!writeCareer(changed) || runs!==3) return false
        if(parseCareer(savedText).shift.supply.lots[0].product!==1) return false
        launch(true,copy)
        return statement(2).cash===current.cash && statement(2).rating===current.rating &&
          statement(2).xp===current.xp && !storageIssue
      } finally {checkJournal=check;orderFor=resolve}
    }""")
    print('Comptes des jours clos réutilisés, achat sans relecture générale, import et altération revérifiés OK')
    assert not errors, errors
    browser.close()
