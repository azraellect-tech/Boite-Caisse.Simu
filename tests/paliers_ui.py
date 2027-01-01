"""Carrière solo · programme par date, paliers consultables et accès au garage."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent/'public'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    p.goto(url)
    assert not errors, errors
    ev, press = p.evaluate, p.keyboard.press

    def click(selector):
        p.locator(selector).dispatch_event('click')
        assert not errors, errors

    assert p.locator('#progressive').is_checked()
    ev('renderer.render=()=>{}; launch(true); openOrders()')
    brief = p.locator('#pal-plan')
    assert brief.is_visible()
    assert p.locator('#calendar button').count() == 2
    for day in [1, 2, 1]:
        click(f'#calendar [data-day="{day}"]')
        plan = ev(f'paliers.brief({day})')
        text = brief.inner_text()
        assert plan['title'] in text and f"{plan['count']} colis" in text
        assert '45 s / trajet' in text and '12 min' in text and 'Marge' in text
        assert ('Le programme peut évoluer' in text) == (day > 1)
        if day > 1:
            assert brief.locator('button').count() == 1
            assert p.locator('#following-day').is_disabled()
            press('ArrowRight')
            assert ev('orderDay===2 && !assigned.size')
            assert p.locator('#next-stock').is_visible()
            assert p.locator('#order-list .forecast').count()==ev('ordersOn(2).length')
            assert ev('[...deliveryRows.querySelectorAll("[data-order]")].every(e=>ordersOn(1).some(o=>o.code===e.dataset.order))')
            click('#next-shop')
            assert ev("""orderTab==='shop' && orderDay===1 && !nextStock.checkVisibility() &&
              productRows.reduce((n,r)=>n+Number(r.querySelector('.shortage').textContent),0)===5 &&
              productRows.reduce((n,r)=>n+(parseInt(r.querySelector('.for-tomorrow').textContent)||0),0)===6""")
            click('#show-orders')
        else:
            assert p.locator('#previous-day').is_disabled()
            assert p.locator('#next-stock').is_hidden()
            assert not p.locator('#order-list .forecast').count()
    click('#pal-plan [data-pal=campaign]')
    assert not brief.is_visible()
    track = p.locator('#campaign-tab .pal-track')
    assert track.locator('button').count() == 7
    assert track.locator('[aria-current]').get_attribute('data-pal') == '1'
    for i, stage in enumerate(ev('paliers.stages'), 1):
        click(f'#campaign-tab .pal-track [data-pal="{i}"]')
        assert track.locator('[aria-pressed=true]').get_attribute('data-pal') == str(i)
        assert stage['name'] in p.locator('#campaign-tab .pal-road').inner_text()
        assert ev('paliers.status().level') == 1
    track.locator('[data-pal="7"]').focus()
    press('ArrowLeft')
    assert ev('document.activeElement.dataset.pal==="6" && orderDay===1')
    click('#campaign-tab .pal-goal [data-pal="1"]')
    ev("renderCampaign(document.getElementById('campaign-content'))")
    assert p.locator('#campaign-content .pal-track button').count() == 7
    assert not p.locator('#campaign-content [data-pal=garage]').count()

    for w,h in [(1920,1080),(1280,720),(800,450),(640,420),(375,700),(320,568)]:
        p.set_viewport_size({'width': w, 'height': h})
        for tab in ['orders', 'shop', 'campaign']:
            click('#show-'+tab)
            if tab=='orders':
                click('#calendar [data-day="2"]')
                assert ev("orderDay===2 && !nextStock.hidden")
            assert ev("""()=>{
              const items=[tablet,...document.querySelectorAll('#order-content, #order-content .pal-ui, #order-content button, .flow-order,.product')]
                .filter(el=>el.clientWidth)
              return items.length>0 && items.every(el=>el.scrollWidth<=el.clientWidth+1)
            }"""), (tab,w,h)
    click('#campaign-tab [data-pal=garage]')
    assert ev('fleetUI.open && !tablet.open && !yard.owned("gerbeur")')
    assert p.locator('#fleet-list [aria-pressed=true]').get_attribute('data-vehicle') == 'gerbeur'
    press('Escape')
    p.set_viewport_size({'width': 1280, 'height': 720})
    ev("""() => {
      window.atDay=(day,carry=0)=>{
        shift.day=day
        shift.paliers.days=Array.from({length:day},(_,i)=>({step:i+1,carry:0}))
        shift.paliers.days.at(-1).carry=carry
        orderDay=day
      }
      atDay(13)
      const unmet=planning.day(14)
      if(unmet.step!==10 || unmet.step!==paliers.advance().days.at(-1).step)
        throw Error('Le palier a changé avant la maîtrise')
      shift.paliers.days.at(-1).skill=true
      if(planning.day(14).step!==13 || ordersOn(14).some(o=>o.goods===freight.block.goods))
        throw Error('Le programme prévoit de la fonte sans diesel')
      if(ordersOn(14).length!==planning.day(14).orders.length)
        throw Error('Prévision précédente encore en cache')
      atDay(1)
      openOrders()
      const tempos=Array.from(document.querySelectorAll('#trip-seconds option'),o=>Number(o.value))
      if(tempos.length!==10 || tempos.some((n,i)=>n!==30+i*5)) throw Error('Rythmes du menu incomplets')
      for(const seconds of tempos) {
        shift.paliers.seconds=seconds
        for(let date=1;date<=28;date++) {
          atDay(date)
          paliersUI.orders(date,true)
          const d=paliers.brief(date),card=document.getElementById('pal-plan')
          if(!card.textContent.includes(d.title) || !card.textContent.includes(seconds+' s / trajet') ||
            card.querySelector('[data-pal=campaign]').dataset.stage!==String(d.level) ||
            Math.abs(parseFloat(card.querySelector('.pal-meter i').style.width)-d.total/7.2)>.001 ||
            card.textContent.includes('par colis')!==!!paliers.rate(d.activity))
            throw Error('Estimation incorrecte à '+seconds+' s au jour '+date)
        }
      }
      atDay(5,14)
      paliersUI.orders(5,true)
    }""")
    assert 'au-delà du volume conseillé' in brief.inner_text()
    ev('shift.paliers.seconds=45; atDay(6); renderOrders()')
    click('#pal-plan [data-pal=semi]')
    assert ev('document.activeElement.matches("#job-offer button") && tablet.open')
    for day, slot in [(12,0),(14,2),(18,1)]:
        ev(f'atDay({day}); renderOrders()')
        click(f'#pal-plan [data-pal=C0{slot+1}]')
        assert ev('importsUI.visible && !tablet.open')
        assert p.locator('#cour-imports [aria-pressed=true][data-select]').get_attribute('data-select') == str(slot)
        press('Escape')
        assert ev("tablet.open && orderTab==='shop' && !contratsCour.opened")
        click('#show-orders')
    for day, action in [(16,'lateral'),(22,'transfert')]:
        ev(f'atDay({day}); renderOrders()')
        click(f'#pal-plan [data-pal={action}]')
        assert ev('contratsCour.opened && !importsUI.visible && !tablet.open')
        assert p.locator(f'#cour-dialog [data-task={action}]').is_visible()
        press('Escape')
        ev('openOrders()')
    ev('closeOrders()')
    ev("document.getElementById('progressive').checked=false; launch(true); openOrders()")
    assert not brief.is_visible()
    click('#show-campaign')
    assert p.locator('#campaign-tab .campaign-grid').is_visible()
    assert not p.locator('#campaign-tab .pal-road').count()
    assert not errors, errors
    browser.close()
    print('Carrière solo · journal du jour, réserves du lendemain, 28 étapes, 10 rythmes, 7 paliers, raccourcis, 6 tailles et calendrier historique OK')
