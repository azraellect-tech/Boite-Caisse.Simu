"""Vérifier l’achat et l’usage des accessoires du chariot."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import board_vehicle, clock_in

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1150, 'height': 800})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route(url+'**', lambda route: route.fulfill(path=root / (route.request.url[len(url):] or 'index.html')))
    page.add_init_script("""window.requestAnimationFrame=()=>0
      window.run=n=>{for(let i=0;i<n;i++) simulate(physicsStep);update()}
      window.allowPurchases=()=>{
        const realStatement=statement
        statement=day=>{const account=realStatement(day);return {...account,cash:account.cash+8500}}
      }
    """)
    page.goto(url)
    evaluate = page.evaluate

    def choose(button):
        page.locator('#'+button).dispatch_event('click')
        if button == 'next-day':
            clock_in(page)
            evaluate('walking.vacate()')
        assert not errors, errors

    def hold(key, frames=125):
        page.keyboard.down(key)
        evaluate(f'run({frames})')
        page.keyboard.up(key)

    choose('career')
    choose('begin')
    board_vehicle(page)
    evaluate('allowPurchases()')
    for day in (1, 2):
        evaluate('advanceClock(closing-shift.elapsed)')
        choose('next-day')
    evaluate('advanceClock(closing-shift.elapsed)')
    choose('shop')
    for item in ('sideshift', 'tilt', 'forkcam', 'regen'):
        choose('buy-'+item)
        choose('confirm-purchase')
    assert evaluate('purchases.size===4 && statement(shift.day).spent===4300 && validCareer(captureCareer())')
    choose('next-day')

    evaluate('x=0;z=4;heading=0')
    hold('j')
    assert evaluate('sideShift===-sideShiftLimit && forks.position.z===sideShift && x===0 && z===4')
    hold('h')
    assert evaluate('sideShift===0')
    evaluate('rackSolids.push(rect(1.7,4.45,0,.1,.04))')
    hold('k')
    assert evaluate('sideShift>0 && sideShift<.10 && instruction.includes("Dégagez les fourches")')
    evaluate('rackSolids.pop()')
    hold('h')

    evaluate("""() => {
      if(!buySupplies([1,0,0,0,0,0,0])) throw Error('Achat de la palette')
      advanceClock(10*minuteMs);unload(5)
      const p=stockItems().find(p=>p.bill.goods==='Fournitures')
      Object.assign(p,{x:2,z:4,a:0})
      handle();run(115)
    }""")
    assert evaluate('cargo && lift===clearance')
    hold('k')
    assert evaluate('sideShift===sideShiftLimit && Math.abs(cargo.z-4.15)<1e-8')
    hold('u')
    assert evaluate('mastTilt===mastTiltLimit && mastPivot.rotation.z===mastTilt && cargo.model.position.z>4.14')
    evaluate('saveCareer()')
    page.reload()
    choose('continue')
    assert evaluate('purchases.size===4 && sideShift===sideShiftLimit && mastTilt===mastTiltLimit && !!cargo')
    hold('o')
    assert evaluate('mastTilt===0 && mastPivot.rotation.z===0 && !!cargo')
    hold('u')
    evaluate('handle();run(210)')
    assert evaluate('!cargo && !mastTilt && stockItems().some(p=>Math.abs(p.z-4.15)<1e-8)')
    print('Déport, butée, mât, dépose et sauvegarde OK')

    evaluate('wide=driverView;viewLabel()')
    page.keyboard.press('b')
    evaluate('draw()')
    assert page.locator('#fork-camera-screen').is_visible()
    assert evaluate('forkCamera.parent===forks && !renderer.getScissorTest()')
    # La vue en jeu utilise le rendu 8.1. Une interruption de la vignette
    # doit laisser la cabine et les vues extérieures prêtes à redessiner.
    assert evaluate("""()=>{
      const render=renderer.render
      let interrupted=false
      renderer.render=(s,c)=>{
        if(c!==forkCamera)return
        if(scene.matrixWorldAutoUpdate || !renderer.getScissorTest())throw Error('Caméra initiale en jeu')
        throw Error('Interruption de la vignette')
      }
      try { draw() }
      catch(e){
        if(e.message!=='Interruption de la vignette')throw e
        interrupted=true
      }finally{renderer.render=render}
      const v=renderer.getViewport(new THREE.Vector4())
      return interrupted && scene.matrixWorldAutoUpdate && !renderer.getScissorTest() &&
        v.equals(new THREE.Vector4(0,0,canvas.width,canvas.height)) && !stockInstances.parent &&
        rows.every(r=>r.instanceGroups.every(g=>!g.mesh.parent))
    }""")
    page.keyboard.press('b')
    evaluate('draw()')
    assert page.locator('#fork-camera-screen').is_hidden()

    energies = evaluate("""() => {
      const regen=purchases.get('regen')
      const brake=()=>{
        x=3;z=3;heading=0;velocity=3;omega=0;shift.energy=55
        run(90)
        return shift.energy
      }
      purchases.delete('regen')
      const stock=brake()
      purchases.set('regen',regen)
      return [stock,brake()]
    }""")
    assert energies[0] < energies[1] < 100 and energies[1]-energies[0] > .05, energies
    assert not errors, errors
    browser.close()
    print('Caméra réelle en cabine et récupération d’énergie au freinage OK')
