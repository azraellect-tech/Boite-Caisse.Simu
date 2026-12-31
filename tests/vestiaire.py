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

    def body():
        return p.locator('#wd-body [aria-pressed=true]').inner_text()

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
    assert len(original) == 88
    press('e')
    assert ev('fittingRoom.open && !driving()')
    assert body() == 'Masculin'
    p.wait_for_function("document.querySelector('#wd-list canvas:not([data-pending])')")
    assert ev("""()=>{
      const c=document.querySelector('#wd-stage')
      return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v)
    }""")
    ev("window.firstCard=document.querySelector('[data-id=\"0\"] canvas').toDataURL()")
    p.get_by_role('button', name='Féminin', exact=True).click()
    p.wait_for_function("""()=>{
      const card=document.querySelector('[data-id="0"] canvas:not([data-pending])')
      return card && card.toDataURL()!==window.firstCard
    }""")
    click('#wd-random')
    assert body() == 'Féminin'
    press('Escape')
    assert not ev('fittingRoom.open') and code() == original
    press('e')
    assert ev('fittingRoom.open && !driving()'), errors
    press('Escape')
    assert not ev('fittingRoom.open')
    # A key may still target the old button until the next paint.
    ev('''document.querySelector('#wardrobe [data-body="1"]').dispatchEvent(
        new KeyboardEvent('keydown', {key:'e', bubbles:true, cancelable:true}))''')
    assert ev('fittingRoom.open && !driving()'), errors
    assert body() == 'Masculin', (body(), errors)
    click('[data-id="15"]')
    click('[data-body="1"]')
    click('#wd-reset')
    assert body() == 'Masculin' and ev("document.querySelector('#wd-reset').disabled")
    for slot in ['head', 'top', 'legs', 'shoes', 'gloves', 'scanner']:
        click(f'[data-slot="{slot}"]')
        assert p.locator('#wd-list [data-id]').count() == 19
    click('[data-slot="head"]')
    click('[data-mode="face"]')
    assert 'Moustache' in p.locator('[data-trait]').all_inner_texts()
    assert p.locator('#wd-cut').is_hidden()
    click('[data-face="2"][data-value="2"]')
    click('[data-body="1"]')
    assert 'Taches de rousseur' in p.locator('[data-trait]').all_inner_texts()
    assert p.locator('[data-cut="0"][aria-pressed=true]').is_visible()
    assert p.locator('[data-face="1"][aria-pressed=true]').get_attribute('data-value') == '3'
    assert p.locator('#wd-hair-custom').input_value() == '#f6ce88'
    trait = p.locator('[data-trait][aria-pressed=true]')
    assert trait.inner_text() == 'Naturel'
    click('[data-face="2"][data-value="1"]')
    click('[data-body="0"]')
    assert trait.inner_text() == 'Barbe'
    click('[data-body="1"]')
    assert trait.inner_text() == 'Taches de rousseur'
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
    assert code() == original and body() == 'Féminin'
    click('#wd-heart')
    click('[data-slot="set"]')
    click('[data-id="16"]')
    click('[data-body="0"]')
    click('[data-mode="heart"]')
    p.wait_for_function("document.querySelector('#wd-list [data-look] canvas:not([data-pending])')")
    click('[data-look]')
    assert body() == 'Féminin'
    click('#wd-save')
    assert ev("""()=>{
      walking.prepare(16/9)
      const suit=uniforms.current(false)
      return !fittingRoom.open && suit.body===1 && suit.face.join('')==='253' &&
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
    # A favourite from 17.7.19 lacks the last character. Keep every colour
    # and face detail, and suppress duplicate entries when re-saving it.
    ev("""code=>{
      localStorage.setItem('quai07.vestiaire.v1',code)
      localStorage.setItem('quai07.favoris.v1',JSON.stringify([code,code+'0',code+'2']))
    }""", final[:-1])
    p.reload()
    assert code() == final[:-1]+'0'
    ev("""()=>{
      launch(true)
      walking.restore({x:-24.4,z:12.7,yaw:-Math.PI/2,face:-Math.PI/2,pitch:-.13,first:true,view:0})
      update()
    }""")
    press('e')
    click('[data-mode="heart"]')
    assert p.locator('#wd-list [data-look]').count() == 1
    assert p.locator('#wd-heart').get_attribute('aria-pressed') == 'true'
    assert body() == 'Masculin'
    # Each piece is independent. Check the two cuts and nail state, then
    # save a custom colour on bare hands with an ordinary work jacket.
    click('[data-mode="grid"]')
    click('[data-id="18"]')
    assert p.locator('#wd-status strong').inner_text() == 'Plage'
    def item(name, expected):
        click(f'[data-slot="{name}"]')
        assert p.locator('#wd-list [data-id="18"]').get_attribute('title') == expected
        assert p.locator('#wd-list [data-id="18"]').get_attribute('aria-pressed') == 'true'
    item('head','Casquette de plage')
    item('top','Torse nu')
    assert p.locator('[data-mode="color"]').is_hidden()
    item('legs','Slip de bain')
    item('shoes','Tongs')
    item('scanner','Seau de plage')
    item('gloves','Mains nues')
    assert p.locator('[data-mode="color"]').is_hidden()
    click('[data-body="1"]')
    item('head','Chapeau de paille')
    item('top','Haut de bikini')
    item('legs','Bas de bikini')
    click('[data-slot="set"]')
    click('[data-id="18"]')
    item('gloves','Mains nues')
    assert p.locator('[data-mode="color"]').get_attribute('aria-label') == 'Vernis'
    click('[data-mode="color"]')
    assert p.locator('#wd-match').is_hidden()
    click('[data-channel="2"]')
    assert p.locator('[data-channel="2"]').get_attribute('aria-pressed') == 'true'
    p.locator('#wd-hex').fill('#000000')
    assert p.locator('[data-channel="1"]').get_attribute('aria-pressed') == 'true'
    click('[data-channel="2"]')
    click('[data-channel="1"]')
    assert p.locator('#wd-hex').input_value() == '#000000'
    click('[data-body="0"]')
    assert p.locator('#wd-list').is_visible() and p.locator('[data-mode="color"]').is_hidden()
    click('[data-body="1"]')
    click('[data-slot="top"]')
    click('[data-id="0"]')
    click('[data-mode="color"]')
    click('#wd-match')
    click('[data-slot="set"]')
    click('[data-mode="color"]')
    click('[data-dye="1761c3"]')
    click('[data-channel="2"]')
    click('[data-dye="ff9e18"]')
    click('#wd-heart')
    click('#wd-save')
    beach = code()
    assert ev("""()=>{
      walking.prepare(16/9)
      const suit=uniforms.current(false)
      return suit.body===1 && suit.gloves.join(',')==='18,0,1' && suit.face.join('')==='253' &&
        uniforms.parts.every(k=>k==='gloves' || (suit[k][0]===(k==='top'?0:18) &&
          suit[k][1]===0x1761c3 && suit[k][2]===0xff9e18)) &&
        createOperator.uniform.look===suit &&
        operatorHands.view.root.getObjectByName('Main droite').material.userData.hand==='fine'
    }""")
    p.reload()
    assert code()==beach and ev("JSON.parse(localStorage.getItem('quai07.favoris.v1'))[0]")==beach
    assert len(beach) == 88
    # Keep an existing hair colour, even when it differs from the new
    # default. A covering helmet conceals the waves without erasing them.
    ev("launch(true,null,'accueil')")
    press('e')
    assert ev('fittingRoom.open'), errors
    click('[data-slot="head"]')
    click('[data-id="2"]')
    click('[data-mode="face"]')
    assert p.locator('[data-face="1"][aria-pressed=true]').get_attribute('data-value') == '5'
    click('[data-cut="1"]')
    assert p.locator('#wd-covered').is_visible()
    click('#wd-cap')
    assert p.locator('#wd-covered').is_hidden()
    p.locator('#wd-hair-custom').fill('#734f29')
    assert p.locator('#wd-hair-hex').input_value() == '#734F29'
    assert p.locator('[data-face="1"][aria-pressed=true]').count() == 0
    click('[data-face="1"][data-value="0"]')
    assert p.locator('#wd-hair-custom').input_value() == '#302529'
    p.locator('#wd-hair-hex').fill('#000000')
    press('Tab')
    click('[data-body="0"]')
    click('[data-body="1"]')
    assert p.locator('[data-cut="1"][aria-pressed=true]').is_visible()
    assert p.locator('#wd-hair-custom').input_value() == '#000000'
    click('[data-slot="set"]')
    click('[data-id="18"]')
    click('#wd-heart')
    click('#wd-reset')
    click('[data-mode="heart"]')
    click('[data-look$="w#000000"]')
    click('#wd-save')
    custom = code()
    assert custom.endswith('1w#000000')
    p.reload()
    assert code()==custom and ev("JSON.parse(localStorage.getItem('quai07.favoris.v1'))[0]")==custom
    assert ev("""()=>{
      const local=uniforms.current(false),code=uniforms.delta(true),plain=code.slice(0,88)
      if(!local.longHair || local.hairColor!==0 || uniforms.delta()!==undefined) return false
      for(const suffix of ['w','#00ffe1','w#ffffff','']) {
        if(!uniforms.receive(plain+suffix) || uniforms.pack(uniforms.current(true))!==plain+suffix) return false
      }
      return ['ww','w#abc','#abcdef0','#abcdeg','#000000w'].every(s=>!uniforms.receive(plain+s)) &&
        !uniforms.receive(plain.slice(0,-1)+'0w') && uniforms.current(false)===local &&
        !uniforms.current(true).longHair && uniforms.current(true).hairColor===null
    }""")

    ev("localStorage.setItem('quai07.vestiaire.v1','garbled')")
    p.reload()
    assert code() == original
    assert not errors, errors
    browser.close()
    print('Hall, casier, modèles, plage, ongles, vignettes, anciens favoris, coiffure, couleurs libres, visage, gants en FPS, persistance et échanges OK')
