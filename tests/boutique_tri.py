"""Tri et filtres de la boutique, panier indépendant de la vue et aller-retour par le manifeste."""
from os import getenv
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1280, 'height': 820}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(e.stack))
    p.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    p.goto(url, timeout=120000)
    p.set_default_timeout(12000)
    ev = p.evaluate
    ev('renderer.render=()=>{}; launch(true); openOrders()')
    p.locator('#show-shop').click()
    family, sort = p.locator('#product-type'), p.locator('#product-sort')
    rows = p.locator('#products .product:visible')

    def visible():
        return rows.evaluate_all("rows=>rows.map(r=>r.querySelector('input').id.slice(4))")

    def capture(name):
        if getenv('Q_STILLS'):
            p.locator('#tablet[open], #cour-dialog[open]').screenshot(path=Path(getenv('Q_STILLS'))/(name+'.png'))

    click = lambda name: p.locator('#'+name).click()
    def viewport():
        assert ev("""()=>{
          const d=document.querySelector('dialog[open]'),b=d.getBoundingClientRect()
          return !b.x && !b.y && b.width===innerWidth && b.height===innerHeight
        }""")
    def check_layout():
        viewport()
        overflow=ev("""[tablet,...tablet.querySelectorAll('#order-content,#supply-jump,.supply-nav,.product,.checkout,button')]
            .filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>[el.id||el.className,el.scrollWidth,el.clientWidth])""")
        assert not overflow,(p.viewport_size, overflow)

    catalog = ev('products.map(p=>p.sku)')
    assert visible()==catalog[:7] and family.locator('[value=BL]').evaluate('o=>o.disabled && o.hidden')
    for tab in ev('accessibleTabs()'):
        click('show-'+tab)
        viewport()
    click('show-shop')
    click('see-cart')
    assert p.locator('#basket-empty').is_visible() and p.locator('#buy-products').is_hidden()
    click('continue-shopping')
    alpha = ev("products.filter(p=>p.sku!=='BL').sort((a,b)=>a.goods.localeCompare(b.goods,'fr')).map(p=>p.sku)")
    sort.select_option('az')
    assert visible()==[sku for sku in alpha if sku in catalog[:7]]
    for sku in catalog[:7]:
        family.select_option(sku)
        assert visible()==[sku] and p.locator('#type-icon svg').get_attribute('data-product')==sku
    family.select_option('all')
    family.focus()
    p.keyboard.press('ArrowDown')
    assert family.input_value()==visible()[0] and ev("orderTab==='shop'")
    family.select_option('PA')
    p.locator('#qty-PA').fill('2')
    click('shop-special')
    assert visible()==[sku for sku in alpha if sku in catalog[7:]]
    p.locator('#qty-BO + button').click()
    assert ev('basketTotals().cost===140 && basketTotals().count===3')
    assert p.locator('#buy-products').is_hidden()
    capture('special')
    sort.select_option('za')
    assert visible()==[sku for sku in reversed(alpha) if sku in catalog[7:]]
    for sku in catalog[7:-1]:
        family.select_option(sku)
        assert visible()==[sku] and p.locator('#type-icon svg').get_attribute('data-product')==sku
    family.select_option('BO')
    click('shop-cartons')
    assert visible()==['PA']
    click('shop-special')
    assert visible()==['BO']
    family.select_option('all')
    sort.select_option('az')
    ev("document.querySelector('#order-content').scrollTop=72")
    offset=ev("document.querySelector('#order-content').scrollTop")
    assert offset>0
    for action in ['Retour','Escape','y']:
        click('show-imports')
        assert ev('importsUI.visible && !tablet.open')
        viewport()
        ev('contratsCour.draw(cour.state,1/60)')
        assert 'boutique' in p.locator('#cour-close').inner_text()
        if action=='Retour':
            p.locator('#cour-imports [data-select="1"]').click()
            capture('conteneurs')
            click('cour-close')
        else:
            assert p.locator('#cour-imports [data-select="1"]').get_attribute('aria-pressed')=='true'
            p.keyboard.press(action)
        assert ev("""tablet.open && !contratsCour.opened && orderTab==='shop' &&
            document.activeElement.id==='show-imports' && shopShelf==='special'"""),action
        assert ev("document.querySelector('#order-content').scrollTop")==offset
        assert family.input_value()=='all' and sort.input_value()=='az'
        assert ev('basketTotals().cost===140 && quantities[1].value==="2" && !shift.supply.lots.length')
    click('see-cart')
    assert set(visible())=={'BO','PA'} and p.locator('#basket-units').inner_text()=='3'
    assert '140' in p.locator('#basket').inner_text()
    assert '60' in p.locator('#basket-balance').inner_text()
    assert '30' in p.locator('.product:has(#qty-PA) .line-price').inner_text()
    assert p.locator('#delivery-time').inner_text()=='J1 à 08:10'
    capture('panier')
    for w,h in [(1920,1080),(960,600),(820,600),(768,540),(640,360),(568,320),(460,640),(390,844),(320,568)]:
        p.set_viewport_size({'width':w,'height':h})
        for tab in ['shop-cartons','shop-special','see-cart']:
            ev("id=>document.getElementById(id).click()",tab)
            check_layout()
        if w==390:
            capture('mobile')
    p.set_viewport_size({'width':1280,'height':820})
    click('show-imports')
    click('cour-close')
    assert ev("shopShelf==='cart' && document.activeElement.id==='show-imports'")
    p.locator('#qty-BO + button').click()
    assert ev('checkout.disabled && basketTotals().cost===250')
    assert 'insuffisante' in p.locator('#basket-alert').inner_text()
    p.locator('.product:has(#qty-BO) .remove-product').click()
    assert visible()==['PA'] and ev('!checkout.disabled && basketTotals().cost===30')
    p.locator('#qty-PA').fill('3')
    ev('advanceClock(minuteMs)')
    assert ev("document.activeElement.id==='qty-PA' && basketTotals().cost===45")
    assert p.locator('#delivery-time').inner_text()=='J1 à 08:11'
    p.locator('#qty-PA').fill('2')
    click('continue-shopping')
    assert visible()==[sku for sku in alpha if sku in catalog[7:]]
    p.locator('#qty-BO + button').click()
    click('see-cart')
    ev('advanceClock(590*minuteMs-shift.elapsed)')
    assert p.locator('#delivery-time').inner_text()=='J1 à 18:00'
    ev('advanceClock(1)')
    assert p.locator('#delivery-time').inner_text()=='J2 à 08:00'
    ev('advanceClock(595*minuteMs-shift.elapsed)')
    assert p.locator('#delivery-time').inner_text()=='J2 à 08:05'
    capture('demain')
    click('buy-products')
    assert ev('shift.supply.lots.map(l=>[products[l.product].sku,l.qty])')==[['PA',2],['BO',1]]
    assert ev('statement(1).cash===60 && basketTotals().count===0 && checkout.disabled')
    ev('advanceClock(minuteMs)')
    assert 'J2 à 08:05' in p.locator('#purchase-note').inner_text()
    assert p.locator('#delivery-time').is_hidden() and p.locator('#basket-empty').is_hidden()
    capture('recu')
    click('shop-cartons')
    family.select_option('all')
    sort.select_option('catalog')
    assert visible()==catalog[:7]
    capture('catalogue')
    # Le raccourci direct Y et la fermeture imposée par le jeu ne rouvrent jamais la tablette.
    p.locator('#show-imports').click()
    ev('contratsCour.close()')
    assert ev('!tablet.open && !contratsCour.opened')
    p.keyboard.press('y')
    p.locator('#cour-tab-imports').click()
    p.locator('#cour-close').click()
    assert ev('!tablet.open && !contratsCour.opened')
    # Le D50 débloque la fonte dans le filtre et dans la liste.
    ev('''()=>{
      const account=statement
      try {
        statement=day=>({...account(day),cash:10000})
        for(const id of ['gerbeur','base','retract','diesel'])
          if(!yard.action(id,'buy').ok) throw Error(id)
      } finally {statement=account}
      openOrders()
    }''')
    p.locator('#show-shop').click()
    click('shop-special')
    family.select_option('BL')
    assert visible()==['BL']
    assert not errors, errors
    browser.close()
    print('Boutique · tri, filtres, quantités, débits, neuf formats, retour du manifeste et arrivée J+1 OK')
