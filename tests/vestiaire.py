"""Fitting room in the actual game. Keep the simulation clock under test control."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    p = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("""window.raf=requestAnimationFrame.bind(window)
      window.requestAnimationFrame=()=>0
      Element.prototype.requestPointerLock=undefined""")
    p.set_default_timeout(60000)
    p.goto(url)
    ev, press = p.evaluate, p.keyboard.press

    def click(selector):
        p.locator('#wardrobe '+selector).dispatch_event('click')

    def code():
        return ev('uniforms.pack(uniforms.current(false))')

    ev("""()=>{
      launch(true)
      if(fittingRoom.available()) throw Error('En cabine')
      const a={x:-9,z:18.75},b={x:-24.4,z:18.75},c={x:-24.4,z:12.7}
      for(const [u,v] of [[a,b],[b,c],[c,b],[b,a]]) {
        const p=passages.move(u.x,u.z,v.x-u.x,v.z-u.z)
        if(!passages.path(u,v) || Math.hypot(p.x-v.x,p.z-v.z)>.001) throw Error('Accès au hall')
      }
      if(staffHall.near(b) || staffHall.near({x:c.x,z:9.6}) || passages.free(c.x,11) ||
        Math.abs(passages.move(c.x,c.z,0,-13).z-11.53)>.001) throw Error('Obstacle du casier')
      walking.restore({...c,yaw:-Math.PI/2,face:-Math.PI/2,pitch:-.13,first:true,view:0})
      walking.prepare(16/9)
      update()
      window.requestAnimationFrame=window.raf
    }""")
    assert ev('parseCareer(JSON.stringify(captureCareer())).pedestrian.x===-24.4 && fittingRoom.available()')
    original = code()
    press('e')
    assert ev('fittingRoom.open && !driving()')
    p.wait_for_function("document.querySelector('#wd-list canvas:not([data-pending])')")
    assert ev("""()=>{
      const c=document.querySelector('#wd-stage')
      return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v)
    }""")
    click('#wd-random')
    press('Escape')
    assert not ev('fittingRoom.open') and code() == original
    press('e')
    click('[data-id="15"]')
    click('#wd-reset')
    assert ev("document.querySelector('#wd-reset').disabled")
    for slot in ['head', 'top', 'legs', 'shoes', 'gloves', 'scanner']:
        click(f'[data-slot="{slot}"]')
        assert p.locator('#wd-list [data-id]').count() == 18
    click('[data-slot="head"]')
    click('[data-mode="face"]')
    click('[data-face="1"][data-value="5"]')
    click('[data-face="2"][data-value="3"]')
    click('[data-slot="set"]')
    click('[data-id="14"]')
    click('[data-slot="scanner"]')
    click('[data-id="7"]')
    click('[data-mode="color"]')
    click('[data-dye="1761c3"]')
    click('[data-channel="2"]')
    p.locator('#wd-hex').fill('#000000')
    click('#wd-match')
    click('[data-slot="gloves"]')
    click('[data-mode="color"]')
    click('[data-dye="ff9e18"]')
    click('#wd-fit')
    press('ArrowRight')
    assert code() == original
    click('#wd-heart')
    click('[data-slot="set"]')
    click('[data-id="16"]')
    click('[data-mode="heart"]')
    p.wait_for_function("document.querySelector('#wd-list [data-look] canvas:not([data-pending])')")
    click('[data-look]')
    click('#wd-save')
    assert ev("""()=>{
      walking.prepare(16/9)
      const suit=uniforms.current(false)
      return !fittingRoom.open && suit.face.join('')==='253' &&
        uniforms.parts.every(k=>suit[k][0]===(k==='scanner'?7:14) &&
          suit[k][1]===(k==='gloves'?0xff9e18:0x1761c3) && suit[k][2]===0) &&
        createOperator.uniform.look===suit &&
        operatorHands.view.root.getObjectByName('Main droite').material===createOperator.uniform.mitts.material
    }""")
    final = code()
    ev("document.querySelector('#view').dispatchEvent(new MouseEvent('mousedown',{button:2}))")
    assert ev('fittingRoom.open')
    click('[data-mode="heart"]')
    assert ev("document.querySelector('#wd-heart').getAttribute('aria-pressed')==='true'")
    click('#wd-heart')
    assert p.locator('#wd-empty').is_visible()
    click('#wd-empty')
    click('[data-mode="grid"]')
    click('[data-id="16"]')
    click('#wd-cancel')
    assert code() == final
    p.reload()
    assert code() == final
    assert ev("JSON.parse(localStorage.getItem('quai07.favoris.v1'))")==[final]
    ev("localStorage.setItem('quai07.vestiaire.v1','garbled')")
    p.reload()
    assert code() == original
    assert not errors, errors
    browser.close()
    print('Hall, casier, essayage, couleurs, visage, gants en FPS, annulation et persistance OK')
