"""Achats sur D01/D02 et déposes de conteneurs en parallèle, puis reprise sur cinq jours."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]/'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1366, 'height': 768}, offline=True)
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    p.goto(url)
    assert not errors, errors
    ev = p.evaluate
    ev("""()=>{
      launch(true)
      renderer.render=()=>{}
      const check=(v,text)=>{if(!v) throw Error(text+' '+JSON.stringify([shift.imports,shift.supply.lots,pallets.filter(p=>p.active||p.inbound).map(p=>p.bill),storageIssue]))}
      // Ne raccourcir que le trajet du transporteur. Les convoyeurs, la réception,
      // les mouvements de stock et le journal utilisent les règles du jeu.
      const where=(i,count)=>Array.from({length:count},(_,n)=>({x:27.5+i*7,z:-24.71-n*1.71,a:-Math.PI/2}))
      const buy=(i,skus)=>{
        const result=importsYard.control(cour.state,{type:'order',i,skus})
        check(result.ok,result.text)
        return importStock.get(cour.state.imports.slots[i].id)
      }
      const receive=e=>{
        const result=importStock.unload(e.id,where(e.bay,e.skus.length))
        check(result.ok,result.text)
        cour.state.imports.slots[e.bay].status='yard'
        importStock.refresh()
        return result
      }
      const save=()=>{
        saveCareer()
        check(!storageIssue && validCareer(captureCareer()),'Sauvegarde')
        const s=parseCareer(savedText)
        check(s,'Reprise invalide')
        launch(true,s)
      }
      const usual=['FO','FO','TE','PA']
      const glass=['VE','VI','EL'],metal=['BL','BL']
      check(!importStock.buy(0,glass).ok && !importStock.buy(0,['FO']).ok && !importStock.buy(1,glass).ok &&
        !importStock.buy(2,metal).ok && statement(1).cash===200,'Refus')
      check(!importStock.buy(0,Array(6).fill('IN')).ok,'Budget')
      const a=buy(0,usual)
      check(a.cost===68 && statement(1).cash===132 && importStock.pending()===4 &&
        !importStock.buy(0,usual).ok && !stockItems().length,'Débit, file')
      check(buySupplies([0,5,0,0,0,0,0]) && statement(1).cash===57,'Achat normal en parallèle')
      const plan=supplyNeeds(dispatchList(1))
      check(plan.rows[1].pending===6 && plan.rows[0].pending===2,'Prévisions')
      advanceClock(transit)
      check(shift.pending===3 && issuedCount(shift)===2,'Livraison partielle')
      save()
      check(!importStock.unload(1,[]).ok && !importStock.received(),'Manifeste incorrect')
      const result=receive(a)
      check(result.numbers.join()==='3,4,5,6' && !importStock.unload(1,where(0,4)).ok,'Dépose unique')
      check(importStock.origin(6)===importStock.get(1) && !importStock.origin(2) &&
        !importStock.origin(7) && !importStock.pending() && issuedCount(shift)===6,'Attribution')
      save()
      for(let k=0;k<4;k++) {
        unload(5)
        for(const [i,p] of stockItems().entries()) if(!importStock.origin(p.bill.number)) {
          Object.assign(p,{x:1+1.6*i,z:0})
          pose(p)
        }
        replenish()
      }
      check(shift.pending===0 && stockItems().length===9 && issuedCount(shift)===9 &&
        !supplyNeeds(dispatchList(1)).rows[1].pending,'Pas de doublon après dépose')
      for(let n=1;n<10;n++){
        const expected=n>=3 && n<=6?usual[n-3]:'PA'
        check(products[receiptFor(n).owner].sku===expected && productFor(stockItems().find(p=>p.bill.number===n).bill).sku===expected,'Produit '+n)
      }
      advanceClock(95*minuteMs-shift.elapsed)
      check(assigned.get(3)===0 && !assigned.has(4),'Réservation automatique')
      const cash=statement(1).cash
      const first=stockItems().find(p=>p.bill.number===3),d=exits.find(x=>x.id===first.bill.dock)
      Object.assign(first,{x:d.x,z:d.z,bay:null,tier:0})
      startShipment(d,first)
      dispatch(12.4)
      check(first.shipped && statement(1).cash===cash+50,'Vente')
      save()
      check(ordersOn(1).some(o=>orderRefs(o).includes(3)) && statement(1).cash===cash+50,'Facturation unique')
      const orphan=captureCareer()
      orphan.cour.imports.slots[0].id=54
      check(!validCareer(orphan),'Bon absent')
      const bad=captureCareer()
      bad.shift.imports[0].cost=0
      check(!validCareer(bad),'Fraude prix')
      // Crédit fictif uniquement pour débloquer les engins spécialisés.
      const prev=statement
      statement=day=>({...prev(day),cash:10000})
      for(const id of ['gerbeur','base','retract','diesel','pince']) check(yard.action(id,'buy').ok,id)
      const b=buy(1,glass),c=buy(2,metal)
      check(b.cost===206 && c.cost===252,'Tarification')
      receive(c);receive(b)
      statement=prev
      save()
      check(importsYard.clampOnly(stockItems().find(p=>p.bill.number===14)) && importStock.origin(10).bay===2 && importStock.origin(14).bay===1 && receiptFor(14).goods==='Électroménager','Origine et décalage')
      check(!importStock.fee(a.id).ok,'Délai de grâce')
      for(let i=1;i<=5;i++){
        advanceClock(closing-shift.elapsed)
        document.querySelector('#next-day').click()
        const balance=statement(shift.day).cash
        const charge=i>=2 && i<=4
        check(importStock.fee(a.id).ok===charge && !importStock.fee(a.id).ok && statement(shift.day).cash===balance-15*Number(charge),'Frais J'+shift.day)
        save()
      }
      // La dépose au lendemain conserve la dépense du jour de commande.
      launch(true)
      const delayed=buy(0,usual)
      advanceClock(closing)
      document.querySelector('#next-day').click()
      save()
      check(importStock.pending()===4 && !issuedCount(shift),'En attente au changement de jour')
      const previousBalance=statement(2).cash
      receive(delayed)
      check(statement(2).cash===previousBalance && receiptFor(1).day===2 &&
        stockItems().every(p=>p.bill.received===2),'Réception le lendemain sans double débit')
      save()

      // Franchir le seuil du journal compact avec quatre références importées
      // suivies de 256 réceptions classiques déjà soldées.
      launch(true)
      receive(buy(0,usual))
      const data=captureCareer()
      data.shift.elapsed=transit+100
      for(let i=0;i<256;i++) {
        data.shift.supply.lots.push({first:i+1,product:1,qty:1,price:products[1].price,day:1,elapsed:0})
        data.outcomes.push({number:i+5,day:1,elapsed:transit,dock:null,sorted:false})
      }
      data.broken=256
      check(writeCareer(data) && JSON.parse(savedText).version===11,'Compression du journal')
      const compact=parseCareer(savedText)
      check(compact && issuedCount(compact.shift)===260 && receiptFor(1,compact.shift).owner===0 &&
        receiptFor(260,compact.shift).owner===1,'Références après réouverture du journal compact')
      launch(false)
      const f=importStock.buy(1,glass)
      check(f.ok && !f.cost && importStock.unload(f.id,where(1,3)).ok,'Libre')
      check(importStock.validFree(shift.imports) && importStock.origin(7).bay===1 && shipment(7,740,false).goods==='Verrerie' &&
        shipment(8,740,false).goods==='Vitrage vertical' && shipment(9,740,false).dock==='E02','Identité libre')
    }""")
    assert not errors,errors
    print("Débit, livraisons croisées, affectations, vente, reprise, tarifs, location et mode libre OK")
    browser.close()
