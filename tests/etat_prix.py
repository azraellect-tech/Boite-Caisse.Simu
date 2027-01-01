"""Settlement by delivery condition, penalties and historical ledgers."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import classic_calendar, root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 960, 'height': 540}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("""window.requestAnimationFrame=()=>0
      window.check=(ok,label)=>{if(!ok) throw Error(label)}
    """)
    classic_calendar(p)
    p.goto(url)
    ev = p.evaluate
    ev("""()=>{
      launch(true)
      shift.stockDay=shift.flowDay=2
      reservations.clear()
      updateClock()
      window.at=n=>{advanceClock(n*minuteMs-shift.elapsed);unload(5)}
      window.unit=n=>resting().find(p=>p.bill.number===n)
      window.deliver=(n,quay)=>{
        const d=exits[quay],p=unit(n)
        Object.assign(p,{x:d.x,z:d.z})
        startShipment(d,p)
        dispatch(12.4)
        replenish()
        unload(5)
      }
      at(60);at(82)
      markImpact(unit(1),.2)
      deliver(1,0)
      const fragile={mission:{rule:'intact',bonus:55}}
      check(outcomes.get(1).intact && outcomes.get(1).condition===undefined &&
        planning.bonus(fragile,outcomes.get(1))===55,'Contact léger sans perte de prime')
      at(105)
      unit(2).wear=parcelHealth.max(unit(2))*.3
      deliver(2,0)
      check(outcomes.get(2).condition===70 && !planning.bonus(fragile,outcomes.get(2)),'Seuil inclus')
      at(125)
      unit(3).wear=parcelHealth.max(unit(3))/2
      const order=orderFor(3)
      check(orderLine(order,3).text.includes('Décote −8 %'),'Commande à livrer')
      deliver(3,0)
      const day=statement(1),lines=day.entries.filter(e=>e.category==='delivery')
      check(lines.map(e=>e.amount).join()==='50,50,46' && day.sales===146 && day.net===146 &&
        lines[2].cut===4 && day.rating===315 && day.xp===30,'Une seule palette dépréciée')
      const card=orderCard(order).html
      check(!incidentsFor(1).length && card.includes('Décote −8 %') &&
        card.includes('Tarif initial '+euros.format(150)) && card.includes('Net versé '+euros.format(146)) &&
        !card.includes(' '+euros.format(46)),'Une seule somme nette sur la commande groupée')
      check(validCareer(captureCareer()),'Sauvegarde des trois valeurs')
      const data=JSON.parse(JSON.stringify(captureCareer()))
      for(const value of [-1,0,101,12.5,'70',null,true]) {
        data.outcomes[2].condition=value
        check(!validCareer(data),'État invalide '+value)
      }
      delete data.outcomes[2].condition
      check(validCareer(data),'Ancienne carrière')
      const save=parseCareer(serializeCareer(captureCareer()))
      launch(true,save)
      check(outcomes.get(3).condition===50 && statement(1).sales===146,'Reprise à prix net')
      launch(true,data)
      check(statement(1).sales===150,'Pas de décote rétroactive')
      launch(true,save)
    }""")
    ev("""()=>{
      at(300);at(322);at(391)
      unit(4).wear=parcelHealth.max(unit(4))-1
      deliver(4,1)
      const late=statement(1).entries.find(e=>e.label.startsWith('Q004'))
      check(late.amount===108 && late.cut===36 && late.label.includes('Retard') &&
        late.label.includes('Décote −25 %'),'Retard puis décote')
      const partial=orderCard(orderFor(4)).html
      check(partial.includes('Déjà versé '+euros.format(108)) && !partial.includes('Net versé') &&
        partial.includes('Livré en retard (−'+euros.format(36)+')') &&
        partial.includes('Décote −25 % (−'+euros.format(36)+')'),'Retenues et versement partiel')
      unit(5).wear=parcelHealth.max(unit(5))-1
      deliver(5,0)
      const wrong=statement(1).entries.find(e=>e.label.startsWith('Q005'))
      check(wrong.amount===-50 && !wrong.cut,'Mauvais quai')
      const q=unit(6)
      q.wear=parcelHealth.max(q)
      recordOutcome(q,null)
      recordOutcome(q,null)
      const lost=statement(1).entries.filter(e=>e.label.startsWith('Q006'))
      check(lost.length===1 && lost[0].amount===-100 && !lost[0].cut &&
        outcomes.get(6).condition===0 && orderLine(orderFor(6),6).text.includes('Perte'),'Casse unique')
      renderReport()
      const report=document.querySelector('#report').textContent
      check(report.includes('Décotes déjà déduites') && report.includes('40') &&
        report.includes('Q003 · État 50 %') && report.includes('Q006 cassé'),'Bilan détaillé')
      orderDay=1
      renderFinance()
      const finance=document.querySelector('#finance').textContent
      check(finance.includes('Décote −8 %') && finance.includes('Décote −25 %') &&
        finance.includes('Colis perdu'),'Journal financier')
    }""")
    ev("""()=>{
      launch(true)
      shift.day=3
      shift.contracts=[{slot:0,day:2,accepted:true}]
      const contract=specialOrders(3,shift).find(o=>o.slot===0)
      for(const [number,condition] of [[1,69],[2,100]]) {
        assigned.set(number,contract.index)
        outcomes.set(number,{number,day:3,elapsed:contract.arrival,dock:contract.dock,sorted:false,condition})
      }
      const account=statement(3)
      check(account.sales===169 && account.entries.filter(e=>e.cut).length===1,'Contrat à deux palettes')
      for(const rate of [45,50,85,155,305]) for(const day of [3,4]) for(let pct=0;pct<=100;pct++) {
        const result=deliveryPayment({...contract,rate},{day,elapsed:closing,condition:pct})
        const base=day===4?rate*.8:rate
        check(Number.isInteger(result.amount) && result.amount+result.cut===base &&
          result.cut<=base*.25 && (pct<70?result.cut>=1:!result.cut),'Arrondi et plafond')
      }
    }""")
    ev("""()=>{
      launch(true)
      const data=captureCareer()
      data.shift.elapsed=transit+100
      for(let i=0;i<256;i++) {
        data.shift.supply.lots.push({first:i+1,product:0,qty:1,price:products[0].price,day:1,elapsed:0})
        const e={number:i+1,day:1,elapsed:transit,dock:null,sorted:false}
        if(i) e.intact=false
        if(i>1) e.condition=0
        data.outcomes.push(e)
      }
      data.broken=256
      check(writeCareer(data),'Carrière longue')
      const compact=JSON.parse(savedText),full=parseCareer(savedText)
      check(compact.version===11 && compact.outcomes.slice(0,3).map(r=>r.length).join()==='5,6,7' &&
        full.outcomes[2].condition===0 && validCareer(full),'Trois formats de journal')
      data.outcomes[2].condition=50
      check(!validCareer(data,true),'Modification après mise en cache')
      compact.outcomes[2][6]=null
      check(!parseCareer(JSON.stringify(compact)),'Décodage compact strict')
    }""")
    assert not errors, errors
    browser.close()
    print('État des colis · paiement net, contrats, retards, pertes, bilan et historique vérifiés.')
