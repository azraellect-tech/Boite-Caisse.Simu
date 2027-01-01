"""Jauges individuelles, stock, fiche épinglée et rapport de la scanette."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import classic_calendar, root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1152, 'height': 690}, offline=True)
    url = 'http://quai.test/'
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    classic_calendar(page)
    page.goto(url)
    ev = page.evaluate
    ev("""()=>{
      launch(true)
      shift.stockDay=shift.flowDay=2
      reservations.clear()
      advanceClock(60*minuteMs)
      unload(5)
      const [a,b]=pallets
      wide=0
      x=z=heading=0
      Object.assign(a,{x:2,z:0,a:0})
      Object.assign(b,{x:2,z:-4,a:0,wear:18})
      update()
      camera.position.set(6,10,8)
      camera.lookAt(0,0,0)
      camera.updateMatrixWorld()
      indicators()
      window.tags=()=>[...document.querySelectorAll('.parcel-tag:not([hidden])')]
    }""")
    assert ev("""()=>{
      const [a,b]=tags().map(t=>t.getBoundingClientRect())
      return tags().length===2 && (a.right<=b.left || b.right<=a.left || a.bottom<=b.top || b.bottom<=a.top)
    }""")
    ev("""()=>{
      cargo=pallets[0]
      Object.assign(cargo,{damage:.27,wear:54})
      indicators()
      setInspection(true,cargo)
      updateInspection()
      indicators()
    }""")
    assert ev("!tags().length && !ticket.querySelector('.parcel-discount')")
    ev("cargo.wear++;updateInspection();renderStock(document.querySelector('#stock-list'))")
    for selector in ('#ticket-state', '.stock-line .stock-state'):
        state = page.locator(selector).first
        assert '125 / 180' in state.locator('.parcel-vitals').text_content()
        assert '73 %' in state.locator('.parcel-straps').text_content()
        assert '−1 %' in state.locator('.parcel-discount').text_content()
    page.set_viewport_size({'width': 640, 'height': 360})
    ev('setInspection(false);indicators()')
    assert ev("tags().length===1 && tags()[0]===cargo.tag && cargo.tag.textContent.includes('125 / 180')")
    ev('cargo.wear=180;cargo.lost=true;cargo.box.visible=false;indicators()')
    assert ev("!cargo.tag.hidden && cargo.tag.textContent==='😡'")
    ev("""()=>{
      const p=cargo
      p.wear=0
      p.box.visible=true
      scene.attach(p.box)
      p.fall={landed:true}
      lower(0)
      update()
      indicators()
    }""")
    assert ev("!pallets[0].model.visible && !pallets[0].tag.hidden && pallets[0].tag.textContent==='😡'")
    ev("""()=>{
      launch(false,null,driverView,null,{field:2})
      floorWork.equip(false,'scanner')
      pallets[0].wear=59
      const scan=controlDesk.actions(walking.state).find(a=>a.id.startsWith('scan-'))
      floorWork.start(false,scan.id)
      floorWork.step(scan.seconds+.05)
      update()
    }""")
    report = page.locator('#field-report .parcel-vitals')
    assert report.is_visible() and '121 / 180' in report.text_content()
    assert not errors, errors
    browser.close()
    print('État et sangles distincts, seuil de décote, priorité de la charge, casse et rapport vérifiés.')
