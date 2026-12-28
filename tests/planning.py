"""Journées 17.1, choix des clients, lots fournis, migrations et comptes."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1366, 'height': 768}, offline=True)
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("""window.requestAnimationFrame=()=>0
      window.check=(ok,what)=>{if(!ok) throw Error(what+' J'+shift.day+' '+clockLabel(shift.elapsed))}
      window.nextDay=()=>document.querySelector('#next-day').click()
      window.opening=()=>planning.day(5).orders[2][0]*minuteMs
      window.work=()=>{
        // Only skip the actual driving. Allocate real receipts, load the
        // actual trucks and pay for the day's shortages through checkout.
        const plan=supplyNeeds(dispatchList(shift.day))
        check(buySupplies(plan.rows.map(r=>r.missing)),'Achat')
        while(nextEvent()<closing) {
          advanceClock(nextEvent()-shift.elapsed)
          for(let i=0;i<24 && inlets.some(d=>d.load);i++) {
            unload(5)
            for(const [index,p] of stockItems().entries()) {
              const bay=bays[Math.floor(index/2)]
              Object.assign(p,{x:bay.x+(index%2 ? .85 : -.85),z:bay.z,bay,tier:0,stored:true})
            }
            replenish()
          }
          for(const p of stockItems().filter(p=>p.bill.dock)) {
            const d=exits.find(d=>d.id===p.bill.dock)
            Object.assign(p,{x:d.x,z:d.z,bay:null,tier:0})
            startShipment(d,p)
            dispatch(12.4)
            check(p.shipped,'Départ')
          }
        }
        advanceClock(closing-shift.elapsed)
        check(!storageIssue && !stockItems().length && validCareer(captureCareer()),'Clôture '+storageIssue)
      }""")
    p.goto(url)
    ev = p.evaluate
    ev("""()=>{
      launch(true)
      const offers=new Set()
      for(const seed of [0,7,441,0xffffffff]) {
        const s={...shift,planning:{seed,from:5,choices:[]},supply:{base:0,lots:[]}}
        let previous='',event=null
        const seen={missing:0,groups:0,urgent:0,cancel:0}
        for(let d=5;d<=256;d++) {
          const info=planning.day(d,s),current=operationsEvent(d,s)
          const totals=planning.counts(d,s)
          for(const key in seen) check(seen[key]===totals[key],'Cumul '+key+' J'+d)
          check(previous!==info.name && !(current && event),'Répétition J'+d)
          previous=info.name
          event=current
          if(current?.id in seen) seen[current.id]++
          if(info.group) seen.groups++
          seen.missing+=6-info.orders.length
          if((d-5)%4===0) {
            const block=[0,1,2,3].map(i=>planning.day(d+i,s))
            check(new Set(block.map(i=>i.name)).size===4,'Profils')
          }
          const orders=ordersOn(d,s)
          const offer=freight.alternative(d,s)
          const changed=ordersOn(d,{...s,specials:[d]})
          const picked=changed.find(o=>o.special)
          check(offer && changed.length===orders.length && changed.filter(o=>o.special).length===1 &&
            picked.size===1 && picked.sku===freight.list[(d-5)%8].sku &&
            picked.index===beforeDay(d,s).orders+offer.slot &&
            changed.every((o,i)=>o.special?!o.cancelled && !o.mission && (!info.group || offer.slot>0) &&
              o.code===orders[i].code && o.arrival===orders[i].arrival && o.due===orders[i].due:
              JSON.stringify(o)===JSON.stringify(orders[i])),'Remplacement isolé J'+d)
          check(orders.every(o=>o.arrival<closing && o.size>0 && o.day===d && o.dock && o.rate),'Commande')
          const volume=info.orders.reduce((n,row)=>n+row[2],0)
          const [low,high]={Calme:[10,12],Régulière:[14,15],Soutenue:[16,18],Groupage:[19,21]}[info.name]
          check(volume>=low && volume<=high,'Quantités')
          if(info.mission) {
            const m=info.mission
            offers.add(m.client)
            check(planning.bonus({mission:m},{intact:true,sorted:true})===m.bonus,'Prime')
            check(planning.bonus({mission:m},{intact:false,sorted:false})===(m.rule==='express'?m.bonus:0),'Condition')
          }
        }
      }
      check(offers.size===6,'Clients')
      shift.planning.seed=171
      check(!planning.decide(5,true),'Hors calendrier')
      for(let d=1;d<=4;d++) {
        work()
        if(d<4) nextDay()
      }
      window.legacy=captureCareer()
      delete legacy.shift.planning
      check(validCareer(legacy),'Ancienne carrière')
      const expected=[4,5,6,7].map(d=>ordersOn(d,legacy.shift))
      window.original=captureCareer()
      launch(true,legacy)
      check(planning.start(shift)===8 && !!planning.day(8)?.mission,'Transition')
      check(JSON.stringify(expected)===JSON.stringify([4,5,6,7].map(d=>ordersOn(d))),'Prévisions existantes')
      launch(true,original)
    }""")
    assert not errors, errors
    print('1 008 journées, prévisions historiques, six clients et imprévus espacés OK')
    p.locator('#review-tomorrow').dispatch_event('click')
    assert ev("orderDay===5 && !planning.canDecide(5) && !document.querySelector('[data-mission]')")
    ev('closeOrders();nextDay();openOrders()')
    assert ev("planning.canDecide(5) && !planning.canDecide(6) && !planning.decide(5,1)")
    for w,h in [(320,568),(390,844),(800,450),(1366,768)]:
        p.set_viewport_size({'width': w, 'height': h})
        assert ev("""[calendar,servicePlan,document.querySelector('#order-content')]
          .every(el=>el.scrollWidth<=el.clientWidth+1)"""), (w,h)
    ev("""()=>{
      window.morning=captureCareer()
      window.ordinary=ordersOn(5)
      window.cost=supplyNeeds(dispatchList(5)).cost
      check(shift.elapsed===0 && dayPlan(5).events.includes(opening()-45*minuteMs),'Alerte')
    }""")
    p.locator('[data-mission="no"]').dispatch_event('click')
    assert ev("""planning.choice(5)===false && !planning.decide(5,true) &&
      JSON.stringify(ordinary)===JSON.stringify(ordersOn(5)) && !storageIssue""")
    ev('closeOrders();launch(true,morning);advanceClock(opening())')
    assert ev("!planning.decide(5,true) && JSON.stringify(ordinary)===JSON.stringify(ordersOn(5))")
    ev('launch(true,morning);openOrders()')
    p.locator('[data-mission="yes"]').dispatch_event('click')
    assert ev("""planning.choice(5)===true && !planning.decide(5,false) && !storageIssue &&
      !dayPlan(5).events.includes(opening()-45*minuteMs) && supplyNeeds(dispatchList(5)).cost===cost""")
    p.locator('[data-special="5"]').dispatch_event('click')
    assert ev("""shift.specials?.includes(5) && !freight.accept(5) &&
      supplyNeeds(dispatchList(5)).rows[7].missing===1 && !storageIssue""")
    forecast = ev('[5,6,7,8].map(d=>ordersOn(d))')
    p.reload()
    p.locator('#continue').dispatch_event('click')
    assert forecast == ev('[5,6,7,8].map(d=>ordersOn(d))')
    ev("""()=>{
      const order=ordersOn(5).find(o=>o.mission)
      check(order && planning.choice(5),'Décision')
      work()
      const entries=statement(5).entries.filter(e=>e.label.includes('Mission ·'))
      const special=ordersOn(5).find(o=>o.special)
      check(special.sku==='TU' && statement(5).entries.some(e=>e.label.includes(special.client) &&
        e.amount===special.rate),'Paiement spécial')
      check(entries.length===order.size && entries.every(e=>e.amount===order.mission.bonus),'Règlement')
      const cash=statement(5).cash,budget=tomorrowBudget(cash)
      check(!bankrupt(0),'Arrivage garanti le lendemain')
      check(budget.count===requested(ordersOn(6))-6 && budget.covered===6,'Prévision du budget')
      nextDay()
      check(shift.day===6 && statement(6).cash===cash && supplyNeeds(dispatchList(6)).cost===budget.cost,'Marchandises fournies')
      const lot=shift.supply.lots.at(-1)
      check(lot.price===0 && lot.qty===6 && lot.day===6 && dayPlan(6).times.length===6,'Lot')
      advanceClock(transit)
      check(shift.pending===4 && inlets.every(d=>d.load) && validCareer(captureCareer()),'Tapis')
      for(const mutate of [
        s=>s.specials.push(5),
        s=>s.specials.push(10),
        s=>s.planning.choices.push({day:5,accepted:false}),
        s=>s.planning.choices.push({day:6,accepted:true}),
        s=>s.planning.seed=-1,
        s=>s.supply.lots.at(-1).qty++,
        s=>s.supply.lots.at(-1).price=products[lot.product].price,
        s=>s.supply.lots[0].price=0
      ]) {
        const bad=captureCareer()
        mutate(bad.shift)
        check(!validCareer(bad),'Données incohérentes acceptées')
      }
      saveCareer()
    }""")
    p.reload()
    p.locator('#continue').dispatch_event('click')
    assert ev("""shift.pending===4 && inlets.every(d=>d.load) && shift.supply.lots.filter(l=>!l.price).length===1 &&
      shift.supply.lots.at(-1).qty===6 && !storageIssue && validCareer(captureCareer())""")
    assert not errors, errors
    print('Offre acceptée, refusée et expirée, paiement, groupage, reprise et tablette OK')
    browser.close()
