"""Tester les deux côtés de la commande avec un transport LAN en mémoire."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1180, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(e.stack))
    p.add_init_script("""window.requestAnimationFrame=()=>0
      window.quaiLan={receive(){},sendCommand(c){testCommands.push(c)},sendReceipt(r){testReceipts.push(r)}}
      window.testCommands=[];window.testReceipts=[]""")
    p.goto(url, timeout=120000)
    assert not errors, errors
    ev = p.evaluate
    ev("""()=>{
      renderer.render=()=>{}
      launch(true)
      lanRole='guest'
      openOrders()
      selectOrderTab('shop')
      quantities[1].value=2
      quantities[8].value=1
      document.getElementById('see-cart').click()
      checkout.click()
    }""")
    assert ev("""testCommands.length===1 && testCommands[0].action==='supplies' && testCommands[0].qty.length===16 &&
      testCommands[0].qty[1]===2 && testCommands[0].qty[8]===1 && checkout.disabled && quantities.every(input=>input.disabled)""")
    ev("""()=>{
      checkout.click()
      document.querySelector('#qty-PA + button').click()
      document.querySelector('.product:has(#qty-BO) .remove-product').click()
      showLanReceipt({id:testCommands[0].id,ok:false,text:'Achat refusé.'})
    }""")
    assert ev("""!lanPendingOrder && testCommands.length===1 && basketTotals().cost===140 &&
      !checkout.disabled && !quantities[1].disabled && lanMarketNote.textContent==='Achat refusé.'""")
    # Horloges décalées. Le reçu doit garder la date de livraison calculée par l’hôte.
    ev("""()=>{
      checkout.click()
      lanRole='host'
      lanConnected=true
      shift.elapsed=595*minuteMs
      doLanCommand(testCommands[1])
      doLanCommand(testCommands[1])
    }""")
    assert ev("""testCommands.length===2 && testReceipts.length===2 && testReceipts[0].ok && testReceipts[1].ok &&
      shift.supply.lots.length===2 && statement(1).cash===60 && testReceipts[0].text.includes('J2 à 08:05')""")
    ev("""()=>{
      lanRole='guest'
      shift.elapsed+=minuteMs
      showLanReceipt(testReceipts[0])
      showLanReceipt(testReceipts[1])
    }""")
    assert ev("""checkout.disabled && !basketTotals().count && !lanPendingOrder &&
      note.textContent.includes('J2 à 08:05') && !basketView.checkVisibility()""")
    assert p.locator('#purchase-note').is_visible() and p.locator('#lan-market-note').is_hidden()
    assert not errors, errors
    browser.close()
    print('Panier LAN · attente, refus sans perte, nouvelle validation, rejeu, débit unique et horaire de l’hôte OK')
