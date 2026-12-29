"""Reprendre l’état des colis au sol, sur les fourches et après une casse."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 960, 'height': 540}, offline=True)
    url = 'http://quai.test/'
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("""window.requestAnimationFrame=()=>0
      window.run=n=>{for(let i=0;i<n;i++) simulate(physicsStep);update()}
      window.statusOf=p=>[p.bill.number,p.wear,parcelHealth.max(p),parcelHealth.points(p),
        parcelHealth.percent(p),parcelHealth.discount(p),p.damage,p.hit]
    """)
    page.goto(url)
    ev = page.evaluate

    def reload_game():
        ev('saveCareer()')
        assert ev('!storageIssue && !!parseCareer(savedText)')
        page.reload()
        page.locator('#continue').dispatch_event('click')
        assert ev('careerMode && front.hidden && !storageIssue')

    # Keep two different products in flight. Wear must not be rounded to
    # the displayed percentage or confused with strain on the straps.
    before = ev("""()=>{
      launch(true)
      if(!buySupplies([1,0,1,0,0,0,0])) throw Error('Achat initial')
      advanceClock(transit)
      run(640)
      x=inlets[1].x+1.79;z=inlets[1].z;heading=Math.PI
      handle();run(80)
      if(cargo!==pallets[1]) throw Error('Prise de Q002')
      Object.assign(pallets[0],{wear:59,damage:.13,hit:true})
      Object.assign(cargo,{wear:23,damage:.41,hit:true})
      return pallets.slice(0,2).map(statusOf)
    }""")
    assert before[0][2:4] == [180, 121] and before[1][2:4] == [140, 117]
    assert before[0][5] > 0 and before[1][5] == 0
    reload_game()
    assert ev('cargo===pallets[1] && pallets.slice(0,2).map(statusOf)') == before

    # A missing property is legal in an older save. An invalid value is
    # never silently converted into a fresh parcel.
    assert ev("""()=>{
      const copy=captureCareer(),p=copy.pallets[1],limit=parcelHealth.max(p)
      return [-1,.5,'1',null,false,limit,limit+1].every(value=>{
        p.wear=value
        return !parseCareer(JSON.stringify(copy))
      })
    }""")
    legacy = ev("""()=>{
      const old=captureCareer()
      for(const q of old.pallets) delete q.wear
      for(const q of [pallets[0],cargo]) {
        q.wear=parcelHealth.max(q)-1
        markImpact(q,3)
      }
      parcelHealth.resolve()
      return JSON.stringify(old)
    }""")
    assert ev('cargo.lost && pallets[0].loose.broken && broken===2')
    reload_game()
    assert ev('cargo.lost && pallets[0].loose.broken && broken===2 && !cargo.box.visible')
    assert ev('pallets.slice(0,2).every(p=>p.wear===parcelHealth.max(p))')
    assert ev("""copy=>{
      const old=parseCareer(copy)
      if(!old) throw Error('Ancienne sauvegarde refusée')
      launch(true,old)
      return cargo===pallets[1] && cargo.damage===.41 && cargo.hit &&
        pallets.slice(0,2).every(p=>p.wear===0 && parcelHealth.percent(p)===100)
    }""", legacy)
    assert not errors, errors
    browser.close()
    print('État des colis au sol, en transport et après casse, reprise ancienne et valeurs invalides OK')
