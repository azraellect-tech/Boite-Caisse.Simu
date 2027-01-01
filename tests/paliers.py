"""Parcours, budget et économie. Circulation accélérée, sans modifier les prix."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: print(m.text) if m.type=='log' else None)
    p.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    p.goto(url)
    assert not errors, errors
    ev = p.evaluate
    print(ev("""()=>{
      renderer.render=()=>{}
      launch(true)
      window.check=(ok,what)=>{if(!ok) throw Error(what+' J'+shift.day+' '+clockLabel(shift.elapsed))}
      check(shift.paliers.seconds===45 && closing===720000,'réglages')
      const expected=[5,6,7,8,6,6,9,6,7,7,10,6,8,6,10,7,8,6,10,8,11,5,10,7,8,12,6,9]
      for(let sec=30;sec<=75;sec+=5) {
        const s=structuredClone(shift)
        s.paliers=paliers.create(sec)
        for(let date=1; date<=28; date++) {
          const info=paliers.day(date,s),actual=ordersOn(date,s)
          const units=actual.reduce((n,o)=>n+o.size,0)
          const jobs=['load','unload','swap','double','lateral','transfert']
          check(info.count===units+(jobs.includes(info.activity)?info.technical:0),'colis J'+date+' '+sec)
          check(info.total<=540 && info.total>=units*sec && !info.overflow,'marge J'+date)
          if(sec===45) check(expected[date-1]===info.count,'volume J'+date)
          check(actual.every(o=>o.goods && o.rate>0 && o.size>0 &&
            o.due==='18:00' && o.dueDay===date && o.arrival===0),'service complet J'+date)
          if(date===24 && sec===75) check(units===0,'double seule')
        }
      }
      const s=captureCareer()
      for(const path of [null,{seconds:0,days:[]},{seconds:45,days:[{step:9,carry:0}]},
          {seconds:45,days:[{step:1,carry:3}]},{seconds:40,days:[null]}])
        check(!validCareer({...s,shift:{...s.shift,paliers:path}}),'journal altéré')
      check(validCareer(s),'départ')
      // Même avec plusieurs signatures successives, la semi de 515 s doit pouvoir passer.
      const stress=structuredClone(shift)
      stress.paliers=paliers.create(75)
      stress.contracts=[{slot:0,day:2,accepted:true},{slot:1,day:3,accepted:true},
        {slot:2,day:4,accepted:true}]
      stress.day=5
      check(!paliers.canSign(contractOffers[4],stress),'réserver une rotation')
      stress.day++
      check(paliers.canSign(contractOffers[4],stress),'représenter le contrat')
      stress.contracts.push({slot:4,day:6,accepted:true})
      stress.campaignDockDay=8
      stress.day=24
      stress.paliers.days=Array.from({length:24},(_,i)=>({step:i+1,carry:0}))
      let found=false
      for(let date=24;date<28;date++) {
        const d=paliers.day(date,stress)
        check(d.total<=540 && !d.overflow,'marge sous contrats')
        if(!d.pause) {
          check(!d.contracts && d.activity==='double' && d.total===515,'double en solo')
          found=true
          break
        }
        stress.paliers.days.at(-1).pause=true
        stress.paliers.days.push({step:24,carry:0})
        stress.day++
      }
      check(found,'aucune journée pour les tournées')
      advanceClock(closing)
      document.querySelector('#next-day').click()
      check(shift.day===2 && paliers.day(2).carry===5 && requested(ordersOn(2))===1,'report')
      window.punch=()=>{
        if(mayWork()) return
        Object.assign(walking.state,{x:depotPlan.left-1.10,z:depotPlan.staffZ})
        pressClock()
        badgeSwipe.step(1.81)
        check(mayWork(),'Pointage')
      }
      punch()
      advanceClock(closing)
      document.querySelector('#next-day').click()
      check(paliers.status().level===1 && paliers.day(3).carry===6 && !ordersOn(3).length,'attente sans achat')
      saveCareer()
      check(!storageIssue && validCareer(captureCareer()),'reprise à zéro appel')
      return '280 journées, calendrier plafonné, reports, engagements et journal vérifiés'
    }"""))
    assert not errors, errors
    ev("""()=>{
      window.service=(sign)=>{
        // Ce parcours simule la conduite. Le pointage, les réservations,
        // le passage au lendemain, les contrats et les paiements sont réels.
        punch()
        const date=shift.day
        if(sign) for(const offer of contractOffers) decideContract(offer.slot,true)
        const d=paliers.day(date),level=d.level
        check(!d.overflow && d.carry===0 && d.total<=540,'charge '+JSON.stringify(d))
        const list=dispatchList(date),shop=supplyNeeds(list)
        if(d.activity==='rack' || d.activity==='deep') {
          const order=list.find(o=>o.index===beforeDay(date).orders)
          check(!paliers.premium(order,{sorted:false}) && paliers.premium(order,{sorted:true})===
            (d.activity==='rack'?40:65),'prime de stockage')
        }
        if(shop.count) check(buySupplies(shop.rows.map(r=>r.missing)),'budget '+shop.cost+' € pour '+statement(date).cash)
        if(date===1) check(shop.cost===180,'panier initial')
        // Simuler le geste de maîtrise, sans créditer aucune prime de mission.
        if(level===2 || level===4 || level===5 || level===6) {
          const v=paliers.stages[level-1].id
          const load={bay:true,mass:1850}
          paliers.deposit(load,level===4?3:1,'elec')
          if(d.step===paliers.stages[level-1].from) check(!paliers.status().mastered,'mauvais engin')
          paliers.deposit(load,level===4?3:1,v)
        } else if(level===3 || level===7) shift.paliers.days.at(-1).skill=true
        while(nextEvent()<closing) {
          advanceClock(nextEvent()-shift.elapsed)
          for(let i=0;i<24 && inlets.some(d=>d.load) && !activeEvent('outage');i++) {
            unload(5)
            for(const [index,p] of stockItems().entries())
              Object.assign(p,{x:2+index%4*2,z:4-Math.floor(index/4)*2,bay:null})
            replenish()
          }
          for(const p of stockItems().filter(p=>p.bill.dock)) {
            const exit=exits.find(d=>d.id===p.bill.dock)
            if(dockWaiting(exit)) continue
            Object.assign(p,{x:exit.x,z:exit.z,bay:null,tier:0})
            startShipment(exit,p)
            dispatch(12.4)
            check(p.shipped,'départ '+p.bill.ref)
          }
        }
        if(paliers.status().waiting && !paliers.status().owned) {
          const id=paliers.stages[level].id
          const purchase=yard.action(id,'buy')
          check(purchase.ok,'achat '+id+' '+purchase.text)
        }
        advanceClock(closing-shift.elapsed)
        check(!storageIssue && suspended?.shift.day===date,'bilan '+storageIssue)
        check(paliers.status().mastered,'maîtrise '+level)
        if(date<=28 && !sign) check(d.step===date,'décalage')
        if(date===28 || date===3) check(validCareer(structuredClone(suspended)),'relecture J'+date)
        if(mayPurchase() && statement(date).cash>=purchaseBalance()) {
          showCampaignPage()
          document.querySelector('[data-acquire=review]').click()
          document.querySelector('[data-acquire=confirm]').click()
          check(campaign.acquiredDay===date,'rachat')
        } else document.querySelector('#next-day').click()
        return [date,d.step,statement(shift.day).cash,campaign.chapter]
      }
    }""")
    for sign in [False, True]:
        ev('()=>{launch(true);shift.planning.seed=171}')
        results = ev("""sign=>{
          const results=[]
          for(let i=0;i<(sign?125:30) && !campaign.acquiredDay;i++) results.push(service(sign))
          check(yard.owned('tracteur') && paliers.status().level===7,'parc')
          if(sign) check(!!campaign.acquiredDay,'rachat '+JSON.stringify(results.at(-1)))
          return results
        }""",sign)
        print('Avec contrats' if sign else 'Sans contrats',results[0],results[27],results[-1])
        assert not errors, errors
    browser.close()
