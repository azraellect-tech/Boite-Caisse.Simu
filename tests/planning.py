"""Journées 17.1, choix des clients, lots fournis, migrations et comptes."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import classic_calendar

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
      window.nextDay=()=>{
        document.querySelector('#next-day').click()
        Object.assign(walking.state,{x:depotPlan.left-1.10,z:depotPlan.staffZ})
        pressClock()
        badgeSwipe.step(1.81)
        check(mayWork(),'Pointage')
      }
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
              Object.assign(p,{x:bay.x+(index%2 ? .85 : -.85),z:bay.z,bay,tier:0})
              locateStock(p)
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
    classic_calendar(p)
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
          const task=handling.idFor(d,s)
          const alt=ordersOn(d,{...s,jobs:[{day:d,id:task}]})
          check(task===(d-5)%7 && alt.length===orders.length-1 && JSON.stringify(alt)===
            JSON.stringify(orders.filter(o=>o.index!==beforeDay(d,s).orders+offer.slot)),'Manutention J'+d)
          const changed=ordersOn(d,{...s,specials:[d]})
          const picked=changed.find(o=>o.special)
          check(offer && changed.length===orders.length && changed.filter(o=>o.special).length===1 &&
            picked.size===1 && picked.sku===freight.list[(d-5)%8].sku &&
            picked.index===beforeDay(d,s).orders+offer.slot &&
            changed.every((o,i)=>o.special?!o.cancelled && !o.mission && (!info.group || offer.slot>0) &&
              o.code===orders[i].code && o.arrival===orders[i].arrival && o.due===orders[i].due:
              JSON.stringify(o)===JSON.stringify(orders[i])),'Remplacement isolé J'+d)
          check(orders.every(o=>o.arrival===0 && o.dueDay===d && o.due==='18:00' &&
            o.size>0 && o.day===d && o.dock && o.rate),'Commande')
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
      check(shift.elapsed===0 && !dayPlan(5).events.includes(opening()-45*minuteMs) &&
        ordinary.every(o=>reservations.has(o.index)),'Réservation de toutes les commandes dès le matin')
    }""")
    assert 'E03 · Au chariot' in p.locator('[data-start-semi="5"]').inner_text()
    assert 'E04 · Tapis embarqué' in p.locator('[data-start-west="5"]').inner_text()
    assert 'Tapis vers traitement' in p.locator('#order-content').inner_text()
    p.locator('[data-start-semi="5"]').dispatch_event('click')
    ev("""()=>{
      const step=()=>handling.act(5,readLanTruck())
      const run=n=>{for(let i=0;i<n;i++) simulate(physicsStep)}
      const j=handling.current()
      check(j.id===7 && handling.semiFor(6,shift)===8 && handling.semiFor(7,shift)===9 &&
        !handling.begin(5) && !freight.accept(5) && !storageIssue,'Rotation E03 et offre exclusive')
      closeOrders()
      x=12;z=heading=0
      const start=captureCareer()
      check(validCareer(start) && j.ramp===-1,'Quai fermé')
      for(const mutate of [
        j=>j.ramp=2.5,j=>j.ramp=5,j=>j.id=9,j=>delete j.ramp
      ]) {
        const data=structuredClone(start)
        mutate(data.shift.jobs[0])
        check(!validCareer(data),'Import E03 incohérent '+mutate)
      }
      check(step(),'Déployer')
      run(110)
      check(handling.current().ramp>0 && validCareer(captureCareer()),'Sauvegarde en mouvement')
      launch(true,captureCareer())
      run(150)
      x=18.6
      const inside=captureCareer()
      check(semi.open() && validCareer(inside),'Reprise sur le pont')
      const closed=structuredClone(inside)
      closed.shift.jobs[0].ramp=-1
      check(!validCareer(closed),'Chariot dans une remorque fermée')
      launch(true,inside)
      const job=handling.current(),{items}=handling.progress(job,readLanTruck())
      for(const {p,target} of items) Object.assign(p,{x:target.x,z:target.z})
      check(!step(),'Sécurité de fermeture')
      x=12
      const cash=statement(5).cash,xp=statement(5).xp
      check(step(),'Premier retrait')
      items[0].p.x-=1
      run(250)
      check(!job.done && job.ramp===2 && statement(5).cash===cash,'Réception déplacée pendant le retrait')
      items[0].p.x+=1
      check(step() && !step(),'Second retrait')
      run(110)
      check(validCareer(captureCareer()),'Sauvegarde avant paiement')
      launch(true,captureCareer())
      run(150)
      check(!handling.current() && !step() && statement(5).cash-cash===280 && statement(5).xp-xp===10 &&
        !storageIssue && validCareer(captureCareer()),'Paiement E03 unique')
      launch(true,parseCareer(savedText))
      run(370)
      check(statement(5).cash-cash===280 && !semi.active() && !pallets.some(handling.taskLoad),'Départ repris')
      const closedDock=()=>manualDock.site.visible && !manualDock.vehicle.visible &&
        manualDock.door.children.every(panel=>panel.visible) && manualDock.plate.rotation.x>1.5
      check(closedDock(),'Porte E03 après départ')
      launch(true,captureCareer())
      check(closedDock(),'Porte E03 après rechargement')
      launch(true,morning)
      check(closedDock(),'Porte E03 avant toute mission')
      openOrders()
    }""")
    print('E03 en carrière, reprise sur le pont et pendant le retrait, sécurité et paiement unique OK')
    p.locator('[data-start-west="5"]').dispatch_event('click')
    ev("""()=>{
      closeOrders()
      const step=()=>handling.act(5,readLanTruck())
      const run=n=>{for(let i=0;i<n;i++) simulate(physicsStep)}
      const j=handling.current(),d=semi.west
      check(j.dock==='E04' && j.id===7 && validCareer(captureCareer()),'Offre sur le quai ouest')
      x=-12;z=d.z;heading=Math.PI
      check(step(),'Pont ouest')
      run(255)
      x=-9
      run(75)
      const inside=captureCareer()
      check(j.feed2===1 && validCareer(inside),'Déchargement automatique E04')
      launch(true,inside)
      run(275)
      check(semi.onPad(handling.unit(0),d) && !handling.current().feed2,'Reprise du tapis E04')
      const trapped=captureCareer()
      trapped.x=-18.7
      check(!validCareer(trapped),'Interdiction de pénétrer dans le camion équipé')
      inside.shift.jobs[0].dock='E03'
      check(!validCareer(inside),'Import mauvais quai')
      launch(true,morning)
      openOrders()
    }""")
    p.locator('[data-start-pair="5"]').dispatch_event('click')
    ev("""()=>{
      closeOrders()
      const step=()=>handling.act(5,readLanTruck())
      const run=n=>{for(let i=0;i<n;i++) simulate(physicsStep)}
      const j=handling.current(),{cash,xp}=statement(5)
      check(semi.double(j) && !handling.begin(5) && validCareer(captureCareer()),'Deux tournées')
      x=12;z=heading=0
      check(step(),'Pont est')
      run(115)
      x=-12;z=semi.west.z;heading=Math.PI
      check(step() && j.ramp>0 && j.ramp2===0,'Pont ouest indépendant')
      run(145)
      const start=captureCareer()
      check(validCareer(start) && j.ramp===2 && j.ramp2<2,'Deux ponts décalés')
      for(const mutate of [j=>delete j.ramp2,j=>j.ramp2=5,j=>j.ramp2=2.2,j=>j.dock='E04']) {
        const s=structuredClone(start)
        mutate(s.shift.jobs[0])
        check(!validCareer(s),'État double invalide '+mutate)
      }
      launch(true,start)
      run(135)
      const unload=()=>{
        for(const {p,target} of handling.progress(handling.current(),readLanTruck()).items)
          Object.assign(p,{x:target.x,z:target.z})
      }
      x=12;z=heading=0
      unload()
      check(step(),'Premier départ')
      run(260)
      check(statement(5).cash===cash && handling.current() && pallets.filter(handling.taskLoad).length===2 &&
        !storageIssue && validCareer(captureCareer()),'Reprise après départ à E03')
      launch(true,parseCareer(savedText))
      run(400)
      x=-12;z=semi.west.z;heading=Math.PI
      check(!manualDock.vehicle.visible && semi.open(semi.west) && !step(),'Manifeste repris à E04')
      unload()
      check(step(),'Deuxième départ')
      run(630)
      launch(true,captureCareer())
      check(!step() && !handling.current() && !semi.active() && !pallets.some(handling.taskLoad) &&
        statement(5).cash===cash+480 && statement(5).xp===xp+10 && !storageIssue,'Forfait unique')
      launch(true,morning)
      openOrders()
    }""")
    print('E04 et deux tournées, sauvegarde entre les départs, vérification des manifestes et forfait unique OK')
    p.locator('[data-start-job="5"]').dispatch_event('click')
    ev("""()=>{
      const j=handling.current(),slot=freight.alternative(5)
      check(j?.id===0 && !handling.begin(5) && !freight.accept(5) && !handling.begin(6) &&
        !document.querySelector('[data-special]') && !storageIssue,'Choix exclusif')
      check(ordersOn(5).length===ordinary.length-1 && !reservations.has(beforeDay(5).orders+slot.slot) &&
        !stockItems().length && pallets.filter(handling.taskLoad).length===2,'Stock client')
      closeOrders()
      check(planning.decide(5,true),'Mission ponctuelle conservée')
      const before=captureCareer()
      for(const mutate of [
        s=>s.shift.specials=[5],s=>s.shift.jobs.push(s.shift.jobs[0]),s=>s.shift.jobs[0].id=1,
        s=>s.shift.jobs[0].done=8,s=>s.shift.jobs[0].start=slot.at,
        s=>s.pallets.find(handling.taskLoad).bill.mass=2,
        s=>s.pallets.find(handling.taskLoad).bill.number=-8,
        s=>s.pallets.find(handling.taskLoad).bill.received=5
      ]) {
        const data=structuredClone(before)
        mutate(data)
        check(!validCareer(data),'Import incohérent '+mutate)
      }
      const first=pallets.find(handling.taskLoad),target=handling.plan(j).to[0]
      Object.assign(first,{x:target.x,z:target.z})
      locateStock(first)
      advanceClock(closing)
      check(validCareer(captureCareer()) && !storageIssue && screenId==='complete','Clôture en mission')
      nextDay()
      check(shift.day===6 && !handling.eligible(6) && !storageIssue,'Report J6')
      const save=parseCareer(savedText)
      check(save && save.shift.jobs.length===1,'Relecture')
      launch(true,save)
      const driver=readLanTruck(),job=handling.current()
      check(handling.progress(job,driver).count===1 && !handling.act(5,driver),'Avancement conservé')
      const other=pallets.find(p=>p.bill?.number===-2),t=handling.plan(job).to[1]
      Object.assign(other,{x:t.x,z:t.z})
      locateStock(other)
      const cash=statement(6).cash,xp=statement(6).xp
      check(handling.act(5,driver) && !handling.act(5,driver),'Clôture unique')
      check(statement(6).cash-cash===205 && statement(6).xp-xp===10 && !storageIssue,'Rémunération')
      launch(true,parseCareer(savedText))
      check(statement(6).cash-cash===205 && !handling.current() && !pallets.some(handling.taskLoad),
        'Paiement et retrait après reprise')
      // La réorganisation de J6 requiert le premier étage depuis le départ au T18.
      check(!handling.begin(6) && yard.action('gerbeur','buy').ok,'Gerbeur requis pour le rangement')
      check(handling.begin(6) && validCareer(captureCareer()),'Nouvelle mission après paiement')
      launch(true,morning)
      advanceClock(slot.at)
      check(handling.begin(5) && validCareer(captureCareer()),'Mission disponible après l’ancien créneau')
      launch(true,morning)
      openOrders()
    }""")
    print('Manutention, report au lendemain, contrôle des imports et paiement unique OK')
    p.locator('[data-mission="no"]').dispatch_event('click')
    assert ev("""planning.choice(5)===false && !planning.decide(5,true) &&
      JSON.stringify(ordinary)===JSON.stringify(ordersOn(5)) && !storageIssue""")
    ev('closeOrders();launch(true,morning);advanceClock(opening())')
    assert ev("planning.decide(5,true) && ordersOn(5).some(o=>o.mission) && validCareer(captureCareer())")
    ev('launch(true,morning);openOrders()')
    p.locator('[data-mission="yes"]').dispatch_event('click')
    assert ev("""planning.choice(5)===true && !planning.decide(5,false) && !storageIssue &&
      !dayPlan(5).events.includes(opening()-45*minuteMs) && supplyNeeds(dispatchList(5)).cost===cost""")
    p.locator('[data-special="5"]').dispatch_event('click')
    assert ev("""shift.specials?.includes(5) && !freight.accept(5) && !handling.begin(5) &&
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
    print('Offre acceptée ou refusée sans créneau, paiement, groupage, reprise et tablette OK')
    browser.close()
