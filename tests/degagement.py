"""Reprise au contact des rayonnages et dépannage depuis la fiche colis."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import board_vehicle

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
    page.locator('#start').dispatch_event('click')
    page.evaluate("""() => {
      const check=(v,label)=>{if(!v) throw Error(label)}
      function run(n,k) {
        if(k) keys.add(k)
        for(let i=0;i<n;i++) simulate(1/120)
        keys.clear()
        update()
      }
      for(const row of rows) for(const side of [-1,1]) for(const tier of [0,1,2]) {
        reset();unload(5)
        const p=pallets[0]
        // A pre-existing save can be clear of the old 11 cm upright
        // but touch the 15 cm collision guard when lifted.
        x=.76*side;z=row.z+2.42;heading=-Math.PI/2
        Object.assign(p,{x,z:z-2,a:0,tier})
        lift=fork.base=tiers[tier]
        handle();run(40)
        check(cargo===p,'prise')
        check(!move(-side*.005,0,0,1/120),'ne pas aggraver le contact')
        const before=p.z
        run(165,'s')
        check(cargo===p && p.z>before+1.5 && !inRack(footprint(p)),'retrait le long du montant '+tier)
        check(Math.abs(p.x-.76*side)<.00001 && !p.a,'prise conservée')
      }
      // A load resting a centimetre inside the back stop can move out,
      // but cannot be pushed any further through it.
      for(const row of rows) {
        const b=rect(spacing/2,row.z-halfDepth+.77,0,.7,.7)
        check(palletBlocked(b),'contact arrière initial')
        check(palletBlocked(offset(b,0,-.005,.7,.7),b),'butée arrière')
        check(!palletBlocked(offset(b,0,.005,.7,.7),b),'sortie de la butée')
      }
      // Two pallets touching after settlement must not be dragged together.
      reset();unload(5)
      const [p,q]=pallets
      const bay=bays[2]
      x=bay.x-.69;z=bay.z+2.35;heading=-Math.PI/2
      Object.assign(p,{x,z:z-2,a:0,bay})
      Object.assign(q,{x:x+1.38,z:p.z,a:0,bay})
      const original=[q.x,q.z,q.a]
      handle();run(40);run(165,'s')
      check(cargo===p && !inRack(footprint(p)),'retrait au contact de la voisine')
      check(original.every((v,i)=>v===[q.x,q.z,q.a][i]),'voisine immobile')
      check(!recoveryRow(cargo),'pas de dépannage en charge')
      // Backing out after depositing with a foot resting against a blade.
      reset();unload(5)
      x=bay.x;z=bay.z+3;heading=-Math.PI/2
      Object.assign(p,{x:x+.305,z:z-2,a:0})
      const start=p.z
      run(145,'s')
      check(p.z===start && z>bay.z+4.4,'retrait à vide sans entraîner la palette')
      // A regular, accessible pallet should be retrieved with the forks.
      Object.assign(p,{x:bay.x,z:bay.z,bay,tier:2})
      check(!recoveryRow(p),'rangement normal')
      for(const row of rows) for(const side of [-1,1]) for(const tier of [0,1,2]) {
        Object.assign(p,{x:side*(rowHalfWidth-.6),z:row.z+.65,a:side*.41,tier,bay:null})
        const spot=recoverySpot(p,recoveryRow(p))
        check(spot && !blocked(footprint({...spot,a:p.a})),'emplacement de secours')
      }
    }""")
    page.reload()

    def click(name):
        page.locator('#'+name).dispatch_event('click')
        assert not errors, errors

    def press(key):
        page.keyboard.press(key)
        page.evaluate('update();draw()')
        assert not errors, errors

    click('career')
    click('begin')
    board_vehicle(page)
    page.evaluate("openOrders();document.querySelector('#show-shop').click();quantities[0].value=1;renderBasket();checkout.click();closeOrders()")
    page.evaluate('advanceClock(transit)')
    press('v')
    page.evaluate("""() => {
      unload(5)
      const p=pallets[0],bay=bays[2]
      x=bay.x-1.32;z=bay.z+4.2;heading=-Math.PI/2
      Object.assign(p,{x,z:bay.z+.29,a:.06,bay,tier:1,stored:true,damage:.08})
      update();draw()
      window.original=savePallet(p)
    }""")
    press('i')
    assert page.evaluate('selected===pallets[0] && !recoverButton.hidden')
    press('r')
    assert page.evaluate('recoveryBill && message.textContent.includes("confirmer")')
    page.keyboard.press('i')
    assert page.evaluate('!recoveryBill && pallets[0].bay && !message.textContent.includes("confirmer")')
    press('i')
    click('recover')
    assert page.evaluate('pallets[0].bay && recoveryBill')
    press('r')
    assert page.evaluate("""() => {
      const p=pallets[0]
      return !recoveryBill && !p.bay && !p.tier && !blocked(footprint(p)) &&
        shapes(rect(x,z,heading)).all.every(b=>!overlaps(b,footprint(p))) &&
        p.a===original.a && p.damage===original.damage && !broken && !delivered &&
        JSON.stringify(p.bill)===JSON.stringify(original.bill) &&
        JSON.parse(localStorage.getItem(saveKey)).pallets[0].z===p.z
    }""")
    after = page.evaluate('savePallet(pallets[0])')
    page.reload()
    click('continue')
    assert page.evaluate('savePallet(pallets[0])') == after
    assert not errors, errors
    browser.close()
