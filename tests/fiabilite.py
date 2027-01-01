"""Cas reproduits par le deuxième audit de Quai 07."""
import json
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import clock_in, classic_calendar

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda dialog: dialog.accept())
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):] or 'index.html')))
    page.add_init_script("""window.requestAnimationFrame=()=>0
      window.run=(n,key)=>{
        if(key) keys.add(key)
        for(let i=0;i<n;i++) simulate(physicsStep)
        keys.clear()
        update();updateClock()
      }""")
    classic_calendar(page)
    page.goto(url, wait_until="domcontentloaded", timeout=120000)
    ev = page.evaluate
    press = page.keyboard.press

    def click(selector):
        page.locator(selector).dispatch_event('click')
        assert not errors, errors

    click('#career')
    click('#begin')
    clock_in(page)
    ev('renderer.render=()=>{};buySupplies([0,1,0,0,0,0,0]);advanceClock(transit);unload(5)')
    assert not page.locator('#skip,#skip-warning').count()
    for minute in [95,145,214,265,282]:
        ev('n=>advanceClock(n*minuteMs-shift.elapsed)',minute)
        press('t')
        assert ev('shift.elapsed/minuteMs') == minute
        assert ev("ordersOn(1).every(o=>o.arrival===0 && o.due==='18:00')")
    print('Commandes ouvertes sur toute la journée, aucune avance par T OK')

    ev('launch(true);buySupplies([1,0,0,0,0,0,0]);advanceClock(transit);unload(5);saveCareer()')
    press('Escape')
    click('#quit')
    click('#options')
    click('#solo-saves')
    before = ev('localStorage.getItem(saveKey)')
    data = json.loads(before)
    item = next(p for p in data['pallets'] if p['active'])
    item.update(active=False, bill=None)
    page.locator('#import-file').set_input_files({
        'name': 'incomplete.json', 'mimeType': 'application/json', 'buffer': json.dumps(data).encode()})
    page.wait_for_function("savesNote.textContent.includes('illisible')", polling=50)
    assert ev('localStorage.getItem(saveKey)') == before
    click('#close-saves')
    press('Escape')
    click('#continue')
    assert ev("stockItems().length===1 && statement(1).cash===180")
    assert ev("""()=>{
      const bad=captureCareer()
      bad.pallets[0].active=false
      return !writeCareer(bad) && !parseCareer(JSON.stringify(bad))
    }""")
    print('Réserve absente ou désactivée refusée, copie et solde intacts OK')

    ev("""()=>{
      const p=stockItems()[0]
      x=p.x+1.79;z=p.z;heading=Math.PI
      handle();run(130)
      if(cargo!==p) throw Error('Prise manquée')
      rupture(p);run(500);advanceClock(closing)
    }""")
    assert ev("incidentsFor(1).length===1 && statement(1).cash===-180 && !!parseCareer(savedText)")
    assert page.locator('#issues').inner_text() == '1'
    assert 'Retards · 0' in page.locator('#report').inner_text()
    assert 'Casses · 1' in page.locator('#report').inner_text()
    print('Casse sans réservation, un incident et une seule pénalité OK')

    click('#next-day')
    clock_in(page)
    ev('advanceClock(closing)')
    click('#next-day')
    clock_in(page)
    assert ev("shift.day===3 && !!localStorage.getItem(saveKey+'.yesterday')")
    old_company = ev('companyId')
    press('Escape')
    click('#restart')
    clock_in(page)
    assert ev("shift.day===1 && !localStorage.getItem(saveKey+'.closing') && !localStorage.getItem(saveKey+'.yesterday')")
    ev('advanceClock(closing)')
    assert ev("""id=>companyId!==id && parseCareer(localStorage.getItem(saveKey+'.archive')).companyId===id &&
      parseCareer(localStorage.getItem(saveKey+'.closing')).companyId===companyId &&
      !localStorage.getItem(saveKey+'.yesterday')""", old_company)
    print('Bilans distincts par entreprise, ancienne carrière archivée OK')

    # Count full validations instead of imposing a machine-dependent time limit.
    assert ev("""()=>{
      launch(true)
      buySupplies([1,0,0,0,0,0,0]);advanceClock(transit);unload(5)
      advanceClock(95*minuteMs-shift.elapsed);saveCareer()
      const check=checkJournal,parse=parseCareer
      let runs=0,reads=0
      checkJournal=(...args)=>{runs++;return check(...args)}
      parseCareer=(...args)=>{reads++;return parse(...args)}
      try {
        for(let i=0;i<5;i++) {advanceClock(2000);saveCareer()}
        if(runs || reads || storageIssue) return false
        const saved=savedText,bad=captureCareer()
        bad.reservations[0][1][0]=2
        if(writeCareer(bad) || !runs || saved!==localStorage.getItem(saveKey)) return false
        const p=stockItems()[0],d=exits[0]
        Object.assign(p,{x:d.x,z:d.z})
        startShipment(d,p);dispatch(9.1);saveCareer()
        const loaded=parseCareer(savedText)
        return loaded.outcomes.length===1 && loaded.pallets[0].shipped && !storageIssue &&
          !!parseCareer(localStorage.getItem(saveKey+'.previous'))
      } finally {checkJournal=check;parseCareer=parse}
    }""")
    print('Journal inchangé réutilisé, référence modifiée revérifiée, camion en partance valide OK')

    # Cross the local packing threshold, including a legacy result with no
    # intact flag. An exported file must remain usable independently.
    assert ev("""()=>{
      launch(true)
      const data=captureCareer()
      data.shift.elapsed=transit+100
      for(let i=0;i<256;i++) {
        data.shift.supply.lots.push({first:i+1,product:0,qty:1,price:products[0].price,day:1,elapsed:0})
        const event={number:i+1,day:1,elapsed:transit,dock:null,sorted:false}
        if(i) event.intact=false
        data.outcomes.push(event)
      }
      data.broken=256
      if(!writeCareer(data)) return false
      const compact=JSON.parse(savedText),full=parseCareer(savedText)
      if(compact.version!==11 || savedText.length>=JSON.stringify(data).length ||
        !full || full.outcomes.length!==256 || full.outcomes[0].intact!==undefined ||
        full.outcomes[255].intact!==false || !validCareer(full)) return false
      compact.outcomes.pop()
      if(parseCareer(JSON.stringify(compact))) return false
      restoreCareer(full)
      return outcomes.size===256 && issuedCount(shift)===256
    }""")
    press('Escape')
    click('#quit')
    click('#options')
    click('#solo-saves')
    with page.expect_download() as download:
        page.locator('#saves-list button').first.dispatch_event('click')
    export = json.loads(download.value.path().read_text())
    assert export['version'] == 10 and export['outcomes'][255]['number'] == 256
    assert export['shift']['supply']['lots'][255]['first'] == 256
    click('#close-saves')
    press('Escape')
    click('#continue')
    assert ev("outcomes.size===256 && !!parseCareer(savedText)")
    print('Journal compact, lecture, rejet de ligne manquante, export autonome et reprise OK')

    ev("""()=>{
      launch(true);yard.restore();buySupplies([2,0,0,0,0,0,0]);advanceClock(transit);unload(5)
      x=inlets[0].x+2;handle();handle(1);run(270)
      z=inlets[1].z;move(0,0,0,physicsStep)
      handle(-1);run(270);handle();run(70)
      run(120,'s');run(150);handle(-1);run(260)
    }""")
    assert ev('pallets[0].loose && !cargo && !broken && Math.abs(pallets[0].loose.body.velocity.y)<.1')
    ev('advanceClock(95*minuteMs-shift.elapsed);saveCareer()')
    assert ev("clockLabel(shift.elapsed)==='09:35'")
    ev('launch(true,parseCareer(savedText));run(90)')
    assert ev('pallets[0].loose && Math.abs(pallets[0].loose.body.velocity.y)<.1')
    ev('pallets[1].x+=4;run(15)')
    assert ev('pallets[0].loose.body.velocity.y<-.5')
    print('Pile stable, reprise et perte de l’appui physique OK')

    ev("""launch(true);buySupplies([1,0,0,0,0,0,0]);advanceClock(transit);unload(5)
      advanceClock(95*minuteMs-shift.elapsed)
      purchases.set('forkcam',{...equipment.find(i=>i.id==='forkcam'),day:1});syncEquipment()
      x=inlets[0].x+3.1;z=inlets[0].z;heading=Math.PI;update();draw()""")
    for key in ['b','i']:
        press(key)
    sizes = [(640,420),(640,480),(800,600),(1024,600),(1280,720),(1366,720),(1366,768),(1920,1080)]
    for w,h in sizes:
        page.set_viewport_size({'width':w,'height':h})
        assert ev("""()=>{
          update();scene.updateMatrixWorld(true);draw()
          // With rendering stubbed, refresh the driver's matrix as WebGL would.
          driver.updateMatrixWorld(true);draw()
          const panels=[inspection,guide,forkCameraScreen,deliveryHud,ordersToggle,document.querySelector('#reticle')]
          const sizes=panels.map(el=>el.getBoundingClientRect())
          return !ticket.hidden && inspection.scrollWidth<=inspection.clientWidth &&
            inspection.scrollHeight<=inspection.clientHeight &&
            sizes.every((a,i)=>a.width && a.height && a.bottom<=innerHeight &&
            sizes.slice(i+1).every(b=>a.left>=b.right || a.right<=b.left || a.top>=b.bottom || a.bottom<=b.top))
        }"""), (w,h,ev("""[ticket.hidden,...[inspection,guide,forkCameraScreen,deliveryHud,ordersToggle,
          document.querySelector('#reticle')].map(e=>[e.id,e.getBoundingClientRect().toJSON()])]"""))
    assert not errors, errors
    print(f'Cabine avec fiche, guide, caméra, commandes et réticule sur {len(sizes)} formats OK')
    browser.close()
