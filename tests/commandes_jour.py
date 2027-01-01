"""Calendrier journalier, départ à la demande et reprise d'un journal horaire."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import classic_calendar, clock_in

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(offline=True)
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    classic_calendar(p)
    p.goto(url, timeout=120000)
    assert not errors, errors
    ev = p.evaluate
    ev("""()=>{
      renderer.render=()=>{}
      window.check=(ok,what)=>{if(!ok) throw Error(what+' J'+shift.day+' '+clockLabel(shift.elapsed))}
      window.two=(sku,qty=2)=>{
        const basket=products.map(item=>item.sku===sku?qty:0)
        check(buySupplies(basket),'Achat')
        advanceClock(transit-1)
        check(!stockItems().length && inlets.every(d=>!d.load),'Délai de réception')
        advanceClock(1)
        unload(5)
        check(stockItems().length===qty,'Réception')
        return stockItems()
      }
      window.send=(p,id=p.bill.dock)=>{
        const d=exits.find(d=>d.id===id)
        Object.assign(p,{x:d.x,z:d.z,bay:null,tier:0})
        cargo=p
        lower(0)
        dispatch(12.4)
        return outcomes.get(p.bill.number)
      }
      launch(true)
      check(reservations.size===5 && ordersOn(1).every(o=>reservations.has(o.index) &&
        o.arrival===0 && o.day===o.dueDay && o.due==='18:00') &&
        ordersOn(2).every(o=>!reservations.has(o.index)),'Réservations de J1')
      const [early,late]=two('IN')
      check(early.bill.code==='0043' && late.bill.code==='0045','Attribution dès réception')
      check(send(late) && statement(1).sales===180 && !incidentsFor(1).length,'Dernière commande en premier')
      advanceClock(599*minuteMs-shift.elapsed)
      check(send(early) && statement(1).sales===360 && !incidentsFor(1).length,'Tarif plein en fin de service')
      check(validCareer(captureCareer()),'Journal de caisse')
      const missing=captureCareer()
      missing.reservations.pop()
      check(!validCareer(missing),'Rejet des journaux incomplets')
      launch(true)
      const [wrong]=two('FO',1)
      const event=send(wrong,'E02')
      check(event && incidentText(event).includes('Mauvais quai') && !statement(1).sales,'Mauvais quai')
    }""")
    print('Départs libres, prix plein, quai obligatoire et intégrité des réservations OK')
    ev("""()=>{
      launch(true)
      const [,damaged]=two('IN')
      const order=orderFor(damaged.bill.number)
      check(order.code==='0045' && order.rate===180,'Tarif informatique avant livraison')
      damaged.wear=Math.floor(parcelHealth.max(damaged)*.44)
      const before=statement(1)
      check(send(damaged)?.condition===56,'État conservé au départ')
      const after=statement(1)
      const payments=after.entries.filter(e=>e.category==='delivery')
      check(payments.length===1 && payments[0].cut===9 && payments[0].amount===171 &&
        after.sales-before.sales===171,'Un seul versement net')
      const bonuses=after.entries.filter(e=>e.category==='bonus')
      check(bonuses.length===1 && bonuses[0].amount===100 && after.cash-before.cash===271,
        'Prime de ponctualité comptabilisée séparément')
      check(validCareer(captureCareer()),'Sauvegarde avec décote')
      launch(true,parseCareer(serializeCareer(captureCareer())))
      check(statement(1).cash===after.cash,'Reprise sans nouvelle retenue')
    }""")
    clock_in(p)
    ev('openOrders()')
    card = p.locator('#order-list [data-order-code="0045"]')
    text = ' '.join(card.inner_text().split())
    assert 'Tarif initial 180 €' in text and 'Décote −5 % (−9 €)' in text, text
    assert 'Net versé 171 €' in text and text.count('171 €') == 1, text
    assert not p.locator('#order-list [data-order-code="0043"] .order-paid').count()
    assert 'hors primes' in p.locator('#tablet-hint').text_content()
    ev('closeOrders()')
    print('Commande 0045 · 180 € au départ, 9 € de décote et 171 € versés une seule fois après reprise OK')
    ev("""()=>{
      launch(true)
      const [today,extra]=two('IM')
      check(!heldForTomorrow(today) && heldForTomorrow(extra),'Réserve')
      check(!send(extra,'E01') && extra.active && !extra.destination && !extra.outbound &&
        !outcomes.size && !incidentsFor(1).length && instruction.includes('demain'),'Départ anticipé refusé')
      const bay=bays[0]
      Object.assign(extra,{x:bay.x-.85,z:bay.z,a:0,tier:0})
      locateStock(extra)
      check(extra.stored && !extra.sorted && send(today),'Rangement la veille')
      window.number=extra.bill.number
      advanceClock(closing-shift.elapsed)
      document.querySelector('#next-day').click()
      check(shift.day===2 && !storageIssue,'Passage au lendemain')
    }""")
    clock_in(p)
    ev("""()=>{
      const prepared=stockItems().find(item=>item.bill.number===number)
      check(prepared?.bill.day===2 && prepared.sorted && !heldForTomorrow(prepared),'Préparation reconnue')
      check(send(prepared) && !incidentsFor(2).length && statement(2).sales>0,'Expédition le bon jour')
      check(validCareer(captureCareer()),'Relecture du lendemain')
    }""")
    print('Préparation de J+1, blocage du départ sans débit et expédition le lendemain OK')
    ev("""()=>{
      launch(true)
      const [paid]=two('FO',1)
      advanceClock(440*minuteMs-shift.elapsed)
      check(send(paid) && statement(1).sales===50,'Vente du nouveau calendrier')
      // Reconstituer une partie de la version horaire. La dernière commande
      // n’existait pas encore et le tarif du premier envoi était déjà réduit.
      const old=structuredClone(captureCareer())
      delete old.shift.dailyOrdersFrom
      delete old.shift.onDuty
      delete old.attendance
      old.reservations=old.reservations.filter(([idx])=>orderInfo(idx,old.shift).arrival<=old.shift.elapsed)
      for(const p of old.pallets) if(p.bill?.received && p.bill.code)
        p.bill=shipment(p.bill.number,p.bill.mass,true,old.shift)
      const save=parseCareer(JSON.stringify(old))
      check(save && old.reservations.length===4,'Ancien journal')
      launch(true,save)
      check(reservations.size===5 && statement(1).sales===40 && incidentsFor(1).length===1 &&
        shift.timedThrough===shift.elapsed,'Migration sans modifier les ventes')
      const migrated=parseCareer(savedText)
      check(migrated && validCareer(migrated) && !storageIssue,'Écriture après migration')
      launch(true,migrated)
      check(reservations.size===5 && statement(1).sales===40 && !storageIssue,'Migration non répétée')
      const card=orderCard(orderInfo(0)).html
      check(card.includes('Tarif initial '+euros.format(50)) && card.includes('Net versé '+euros.format(40)) &&
        card.includes('Livré en retard (−'+euros.format(10)+')'),'Retard sans dégâts')
    }""")
    print('Compatibilité des parties horaires et conservation des paiements OK')
    assert not errors, errors
    browser.close()
