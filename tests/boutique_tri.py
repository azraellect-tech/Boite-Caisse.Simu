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

    catalog = ev('products.map(p=>p.sku)')
    assert visible()==catalog[:-1] and family.locator('[value=BL]').evaluate('o=>o.disabled && o.hidden')
    alpha = ev("products.filter(p=>p.sku!=='BL').sort((a,b)=>a.goods.localeCompare(b.goods,'fr')).map(p=>p.sku)")
    sort.select_option('az')
    assert visible()==alpha
    family.select_option('cartons')
    assert visible()==[sku for sku in alpha if sku in catalog[:7]]
    p.locator('#qty-PA').fill('2')
    family.select_option('special')
    assert visible()==[sku for sku in alpha if sku in catalog[7:]]
    p.locator('#qty-BO + button').click()
    assert ev('basketTotals().cost===140 && basketTotals().count===3')
    assert '2 × Papeterie' in p.locator('#filtered-cart').inner_text()
    capture('special')
    sort.select_option('za')
    assert visible()==[sku for sku in reversed(alpha) if sku in catalog[7:]]
    for sku in catalog[:-1]:
        family.select_option(sku)
        assert visible()==[sku]
        assert p.locator('#type-icon svg').get_attribute('data-product')==sku
    family.select_option('BO')
    capture('bobine')
    for w,h in [(1920,1080),(960,600),(768,540),(568,320),(390,844),(320,568)]:
        p.set_viewport_size({'width':w,'height':h})
        assert ev("""[tablet,...tablet.querySelectorAll('#order-content,#supply-jump,#filtered-cart,.product,.checkout,button')]
            .every(el=>el.scrollWidth<=el.clientWidth+1)"""),(w,h)
        if w==390:
            capture('mobile')
    p.set_viewport_size({'width':1280,'height':820})
    p.locator('#filtered-cart button').click()
    assert visible()==list(reversed(alpha))
    family.focus()
    p.keyboard.press('ArrowDown')
    assert family.input_value()=='cartons' and ev("orderTab==='shop'")
    family.select_option('special')
    sort.select_option('az')
    ev("document.querySelector('#order-content').scrollTop=72")
    for action in ['Retour','Escape','y']:
        p.locator('#show-imports').click()
        assert ev('importsUI.visible && !tablet.open')
        ev('contratsCour.draw(cour.state,1/60)')
        assert 'boutique' in p.locator('#cour-close').inner_text()
        if action=='Retour':
            p.locator('#cour-imports [data-select="1"]').click()
            capture('conteneurs')
            p.locator('#cour-close').click()
        else:
            assert p.locator('#cour-imports [data-select="1"]').get_attribute('aria-pressed')=='true'
            p.keyboard.press(action)
        assert ev("""tablet.open && !contratsCour.opened && orderTab==='shop' &&
            document.activeElement.id==='show-imports' && document.querySelector('#order-content').scrollTop===72"""), action
        assert family.input_value()=='special' and sort.input_value()=='az'
        assert ev('basketTotals().cost===140 && quantities[1].value==="2" && !shift.supply.lots.length')
    # Une actualisation du stock ne modifie ni l'ordre, ni les références du panier.
    ev('renderOrders(true)')
    assert visible()==[sku for sku in alpha if sku in catalog[7:]]
    p.locator('#see-cart').click()
    p.locator('#buy-products').click()
    assert ev('shift.supply.lots.map(l=>[products[l.product].sku,l.qty])')==[['PA',2],['BO',1]]
    assert ev('statement(1).cash===60 && basketTotals().count===0 && checkout.disabled')
    family.select_option('all')
    sort.select_option('catalog')
    assert visible()==catalog[:-1]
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
    family.select_option('BL')
    assert visible()==['BL']
    assert not errors, errors
    browser.close()
    print('Boutique · tri, filtres, quantités, débits, six formats et retour du manifeste OK')
