"""Parcours du menu, de la mission et du mode libre sur une seule page."""
from base64 import b64encode
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import board_vehicle, root, standalone_html

html = standalone_html()
cover = b64encode((root / 'accueil.webp').read_bytes()).decode()
html = html.replace('url(accueil.webp)', f'url(data:image/webp;base64,{cover})')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(offline=True, viewport={'width': 1280, 'height': 720})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.evaluate('window.requestAnimationFrame=()=>0')
    page.set_content(html)
    press = page.keyboard.press
    evaluate = page.evaluate

    def choose(button):
        page.locator('#' + button).dispatch_event('click')

    def check_layout():
        for width, height in [(1920,1080),(1366,768),(1024,600),(800,450),
                              (640,360),(568,320),(390,844),(320,568)]:
            page.set_viewport_size({'width':width, 'height':height})
            assert evaluate("""() => {
              const fits=el=>el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1
              return fits(front) && fits(document.documentElement) &&
                [...front.querySelectorAll('button,label,input,.wordmark,#shortcuts')].every(el=>{
                  // The next-day preview lives inside the scrollable report.
                  // Ensure its controls can be brought fully into view.
                  const report=el.closest('#report-body')
                  if(report) {
                    el.scrollIntoView({block:'nearest',behavior:'instant'})
                    const box=report.getBoundingClientRect(),r=el.getBoundingClientRect()
                    if(r.top<box.top-1 || r.bottom>box.bottom+1) return false
                  }
                  const r=el.getBoundingClientRect()
                  return r.left>=0 && r.top>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1
                })
            }"""), (width, height, evaluate('screenId'))
        page.set_viewport_size({'width':1280, 'height':720})

    assert evaluate("!front.hidden && game.inert && continueCareer.disabled && document.activeElement.id==='career'")
    check_layout()
    press('ArrowDown')
    assert evaluate("document.activeElement.id==='start'")
    press('ArrowDown')
    press('Enter')
    assert evaluate("screenId==='settings'")
    check_layout()
    press('Space')
    press('ArrowDown')
    press('Space')
    press('ArrowDown')
    press('ArrowRight')
    assert evaluate('!forkOption.checked && !renderer.shadowMap.enabled && sensitivity.valueAsNumber===105')
    press('Escape')
    press('ArrowDown')
    press('Enter')
    assert evaluate("screenId==='farewell'")
    press('Escape')
    choose('start')
    assert evaluate('front.hidden && !careerMode && !guideEnabled && deliveryGoal()===6 && driving()')
    evaluate('unload(5);x=3;update()')
    press('Escape')
    press('ArrowUp')
    assert evaluate("document.activeElement.id==='quit'")
    press('Enter')
    assert evaluate('!front.hidden && !menu.open && continueCareer.disabled')
    choose('career')
    check_layout()
    press('Enter')
    board_vehicle(page)
    assert evaluate('careerMode && front.hidden && x===inlets[0].x+4 && deliveryGoal()===5 && !shift.elapsed && !inlets.some(d=>d.load)')
    assert evaluate('driving()')
    evaluate('''window.buyTwo=()=>{
      openOrders();document.querySelector('#show-shop').click()
      quantities[0].value=1;quantities[1].value=1;renderBasket();checkout.click();closeOrders()
    }''')
    evaluate('buyTwo()')
    assert not page.locator('#skip').count()
    evaluate("""() => {
      advanceClock(dayPlan(shift.day).times[1]-shift.elapsed)
      window.run=n=>{for(let i=0;i<n;i++) simulate(physicsStep);update()}
      run(620)
      x=inlets[0].x+2
      handle()
      run(80)
    }""")
    press('v')
    press('v')
    evaluate('draw()')
    assert evaluate('wide===1')
    assert evaluate('cargo===pallets[0] && pallets.filter(p=>p.active).length===2')
    saved = evaluate('[x,z,heading,lift,cargo.x,cargo.z,cargo.a]')
    press('Escape')
    choose('quit')
    assert evaluate('!continueCareer.disabled && !front.hidden')
    choose('career')
    assert evaluate("document.activeElement.id==='cancel-career'")
    press('Escape')
    choose('start')
    evaluate('run(700)')
    assert evaluate('!cargo && !lift && !delivered && deliveryGoal()===6')
    press('Escape')
    choose('quit')
    choose('continue')
    assert evaluate('[x,z,heading,lift,cargo.x,cargo.z,cargo.a]') == saved
    assert evaluate('driving() && !head.yaw && head.tilt===lookHeight()')
    # Return to the menu during loading and finish both deliveries.
    evaluate("""() => {
      launch(true);buyTwo();advanceClock(dayPlan(shift.day).times[1])
      run(600)
      for(let i=0;i<2;i++){
        const d=exits[i]
        x=d.x;z=d.z+2;heading=-Math.PI/2
        Object.assign(pallets[i],{x,z:z-2,a:0})
        handle();run(60);handle();run(35)
      }
      x=z=0
      run(610)
    }""")
    times = evaluate('exits.map(d=>d.time)')
    assert evaluate('exits.every(d=>d.load && d.belt.visible)')
    press('Escape')
    choose('quit')
    evaluate('frame(performance.now()+1000)')
    assert times == evaluate('exits.map(d=>d.time)')
    choose('continue')
    assert times == evaluate('exits.map(d=>d.time)')
    evaluate('run(1000); frame(last+50)')
    assert evaluate("delivered===2 && front.hidden && exits.every(d=>!d.load)")
    evaluate('advanceClock(closing-shift.elapsed)')
    assert evaluate("screenId==='complete' && !front.hidden && shift.elapsed===closing")
    check_layout()
    press('Enter')
    assert evaluate("front.hidden && shift.day===2 && !shift.elapsed && !delivered")
    press('Escape')
    choose('quit')
    assert evaluate("screenId==='choices' && !continueCareer.disabled")
    assert not errors, errors
    browser.close()
    print('Menu, options, clavier, 8 formats, mission, reprise, indépendance et fin OK')
