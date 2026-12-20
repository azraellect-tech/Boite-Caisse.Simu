"""Achats, sauvegarde et mesures à charge identique sur le chariot de carrière."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route(url+'**', lambda r: r.fulfill(path=root / (r.request.url[len(url):] or 'index.html')))
    page.add_init_script("""window.requestAnimationFrame=()=>0
      window.perfectDay=()=>{
        for(const [i,at] of arrivals.entries()) {
          advanceClock(at-shift.elapsed);unload(5)
          for(let j=0;j<3;j++) {
            const d=exits[i],p=resting().find(p=>p.bill.dock===d.id)
            Object.assign(p,{x:d.x,z:d.z})
            startShipment(d,p);dispatch(12.4);replenish();unload(5)
          }
        }
        advanceClock(closing-shift.elapsed)
      }
      window.measure=()=>{
        const before=captureCareer()
        x=-6;z=4;heading=0
        const p=pallets[0]
        recycle(p)
        Object.assign(p,{active:true,x:x+2,z,a:0})
        handle()
        for(let i=0;i<85;i++)simulate(physicsStep)
        if(cargo!==p) throw Error('Prise manquée')
        keys.add('z')
        for(let i=0;i<60;i++)drive(physicsStep)
        keys.clear()
        const speed=velocity,start=x
        velocity=4
        for(let i=0;i<300 && velocity>0;i++)drive(physicsStep)
        if(velocity!==0) throw Error('Freinage')
        const distance=x-start
        handle(1);handle(1)
        let steps=0
        while(lift!==raised && steps++<500) simulate(physicsStep)
        if(lift!==raised || cargo!==p || p.lost) throw Error('Levée')
        const result={mass:p.mass,speed,distance,seconds:steps*physicsStep}
        launch(true,before)
        return result
      }""")
    page.goto(url)
    evaluate = page.evaluate
    press = page.keyboard.press

    def choose(button):
        page.locator('#'+button).dispatch_event('click')
        assert not errors, errors

    def account(balance, spent=0):
        data = evaluate('statement(shift.day)')
        assert (data['cash'],data['spent']) == (balance,spent), data
        assert sum(entry['amount'] for entry in data['entries']) == data['net']-spent
        assert not errors, errors

    def layout():
        for w,h in [(1920,1080),(1366,768),(1024,600),(800,450),(640,360),(568,320),(390,844),(320,568)]:
            page.set_viewport_size({'width':w,'height':h})
            assert evaluate("""() => {
              const fits=el=>el.scrollWidth<=el.clientWidth+1
              return fits(front) && fits(document.querySelector('#report-body')) &&
                [...document.querySelectorAll('.report-actions button,#report-body')].every(el=>{
                  const r=el.getBoundingClientRect()
                  return fits(el) && r.top>=0 && r.left>=0 && r.bottom<=innerHeight+1 && r.right<=innerWidth+1
                })
            }"""), (w,h)
        page.set_viewport_size({'width':1440,'height':900})

    choose('career')
    choose('begin')
    stock = evaluate('measure()')
    evaluate('perfectDay()')
    choose('shop')
    layout()
    account(880)
    assert page.locator('#buy-pump').count()==0
    assert evaluate('!canBuy(equipment[2])')
    choose('buy-brakes')
    layout()
    press('Escape')
    assert evaluate('!selection && !purchases.size && !catalog.hidden')
    account(880)
    choose('buy-brakes')
    assert evaluate("document.activeElement.id==='cancel-purchase'")
    press('ArrowDown')
    press('Enter')
    account(80,800)
    assert evaluate("purchases.size===1 && !canBuy(equipment[1]) && statement(1).net===680")
    assert page.locator('#buy-brakes').count()==0
    page.reload()
    choose('continue')
    account(80,800)
    assert evaluate("screenId==='complete' && purchases.has('brakes')")
    choose('review-day')
    assert page.locator('.posting').filter(has_text='Achat').count()==1
    press('Escape')
    choose('next-day')
    account(80)
    brakes = evaluate('measure()')
    print('Origine',stock,'Freins',brakes)
    assert stock['mass']==brakes['mass'] and .70<brakes['distance']/stock['distance']<.78
    assert brakes['speed']==stock['speed'] and brakes['seconds']==stock['seconds']
    evaluate('perfectDay()')
    choose('shop')
    choose('buy-tires')
    choose('confirm-purchase')
    account(260,500)
    choose('next-day')
    tires = evaluate('measure()')
    assert abs(tires['speed']/stock['speed']-1.2)<.001
    evaluate('perfectDay()')
    choose('shop')
    account(940)
    assert evaluate('!canBuy(equipment[2])')
    choose('next-day')
    evaluate('perfectDay()')
    choose('shop')
    choose('buy-pump')
    choose('confirm-purchase')
    account(420,1200)
    assert page.locator('.installed').count()==3
    assert evaluate('statement(1).cash===80 && statement(2).cash===260 && statement(3).cash===940')
    page.reload()
    choose('continue')
    choose('next-day')
    account(420)
    full = evaluate('measure()')
    print('Pneus et freins',tires,'Équipement complet',full)
    assert full['seconds']<stock['seconds']*.9 and full['mass']==stock['mass']
    assert evaluate('Object.values(fittings).flat().every(part=>part.visible)')
    press('Escape')
    choose('quit')
    choose('start')
    assert evaluate('!purchases.size && Object.values(fittings).flat().every(part=>!part.visible)')
    press('Escape')
    choose('quit')
    choose('continue')
    assert evaluate('purchases.size===3')
    account(420)
    press('Escape')
    choose('quit')
    choose('career')
    choose('begin')
    account(200)
    assert evaluate('!purchases.size')
    assert not errors, errors
    browser.close()
    print('Achats, annulation, huit formats, débit unique, persistance, mode libre et remise à zéro OK')
