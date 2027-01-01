"""Deux carrières accélérées jusqu'au rachat, sans changer l'économie du jeu."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import classic_calendar
import csv

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1366, 'height': 768}, offline=True)
    p.set_default_navigation_timeout(120000)
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("""window.requestAnimationFrame=()=>0
      window.quaiLan={receive(){},sendState(){},sendInput(){}}
      window.check=(ok,what)=>{if(!ok) throw Error(what+' J'+shift.day+' '+clockLabel(shift.elapsed))}
      window.workDay=()=>{
        // Only the driving and the clock are simulated. The calendar,
        // checkout, contracts, stock, trucks and ledger are the game's.
        if(!mayWork()) {
          for(let i=0;i<(lanRole?2:1);i++) {
            Object.assign(walking.remoteAt(i),{x:depotPlan.left-1.10,z:depotPlan.staffZ})
            check(registerClock(i).ok,'pointage '+i)
          }
          check(mayWork(),'ouverture du service')
        }
        for(const offer of contractOffers) decideContract(offer.slot,true)
        const plan=supplyNeeds(dispatchList(shift.day))
        check(buySupplies(plan.rows.map(r=>r.missing)),'budget '+plan.cost)
        while(nextEvent()<closing) {
          advanceClock(nextEvent()-shift.elapsed)
          for(let i=0;i<24 && inlets.some(d=>d.load) && !activeEvent('outage');i++) {
            unload(5)
            for(const [index,p] of stockItems().entries())
              Object.assign(p,{x:2+index%4*2,z:4-Math.floor(index/4)*2,bay:null})
            replenish()
          }
          for(const p of stockItems().filter(p=>p.bill.dock)) {
            const d=exits.find(d=>d.id===p.bill.dock)
            if(dockWaiting(d)) continue
            Object.assign(p,{x:d.x,z:d.z,bay:null,tier:0})
            startShipment(d,p)
            dispatch(12.4)
            check(p.shipped,'départ '+p.bill.ref)
          }
        }
        advanceClock(closing-shift.elapsed)
        check(!storageIssue && suspended.shift.day===shift.day,'bilan '+storageIssue)
        if(shift.day===2) {
          document.querySelector('#shop').click()
          document.querySelector('#buy-tires').click()
          document.querySelector('#confirm-purchase').click()
          check(purchases.has('tires'),'équipement')
        }
        if(mayPurchase() && statement(shift.day).cash>=purchaseBalance()) {
          showCampaignPage()
          document.querySelector('[data-acquire=review]').click()
          document.querySelector('[data-acquire=confirm]').click()
          check(campaign.acquiredDay===shift.day,'rachat')
        } else document.querySelector('#next-day').click()
      }""")
    classic_calendar(p)
    p.goto(url)
    ev = p.evaluate
    ev("""()=>{
      renderer.render=()=>{}
      launch(true)
      stepFrame(1000)
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyT'}))
      check(shift.elapsed===1000 && campaign.pace.ms===1000,'pas de saut avec T')
      pauseGame()
      frame(last+100)
      check(campaign.pace.ms===1000,'pause')
      playGame()
      saveCareer()
    }""")
    p.reload()
    ev("renderer.render=()=>{}")
    p.locator('#continue').dispatch_event('click')
    assert ev('campaign.pace.ms===1000')
    # One uninterrupted timeline, then the same schedule with a guest after
    # minute 5. This is a clock test, not a playing speed.
    runs = []
    for online in [False, True]:
        results = ev("""online=>{
          if(online) {
            savedText=null
            lanRole='host'
            lanHostId='a356ab90-be23-4321-8000-772d951a0111'
          }
          launch(true)
          shift.planning.seed=171  // Identical draws for solo and host.
          advanceClock(5*minuteMs)
          if(online) {
            lanConnectionId='a356ab90-be23-4321-8000-772d951a0222'
            lanConnected=true
            lanLobby.ids.push(lanHostId,lanConnectionId)
            lanLobby.players.push({name:'Hôte',ready:true,code:''},{name:'Invité',ready:true,code:''})
            spawnLanPeer()
          }
          const skipped=shift.elapsed-campaign.pace.ms
          for(let i=0;i<70 && !campaign.acquiredDay;i++) workDay()
          clearTimeout(lanFrameTimer)
          const {marks}=campaign.pace
          check(!!marks.depot && marks.depot.day===campaign.acquiredDay,'fin')
          check(marks.equipment.day===2 && marks.cash.ms<marks.dock.ms && marks.dock.ms<marks.depot.ms,'ordre')
          for(const m of Object.values(marks)) {
            check(m.ms===(m.day-1)*closing+m.at-skipped,'temps')
            check(m.duo===(online?m.ms-5*minuteMs:0),'temps à deux')
          }
          const saved=parseCareer(localStorage.getItem(currentSaveKey()))
          check(JSON.stringify(saved.campaign.pace)===JSON.stringify(campaign.pace),'relecture')
          const bad=structuredClone(saved)
          bad.campaign.pace.marks.cash.duo=bad.campaign.pace.ms+1
          check(!validCareer(bad),'temps incohérent accepté')
          return {marks,count:outcomes.size,cash:statement(shift.day).cash,skipped}
        }""",online)
        runs.append(results)
        print('LAN simulé' if online else 'Solo simulé',results)
        assert not errors, errors
    assert runs[0]['count'] == runs[1]['count'] and runs[0]['cash'] == runs[1]['cash']
    assert runs[0]['skipped'] == runs[1]['skipped'] == 0
    p.locator('#ending-pace').click()
    assert p.locator('#campaign-content .pace-fast').count() == 4
    for w,h in [(1366,768),(800,450),(390,844),(320,568)]:
        p.set_viewport_size({'width':w,'height':h})
        assert ev("""[...document.querySelectorAll('#campaign-content,.pace:has(table) th,.pace td')]
          .every(el=>!el.clientWidth || el.scrollWidth<=el.clientWidth+1)"""), (w,h)
    with p.expect_download() as downloading:
        p.locator('#campaign-content [data-export-pace]').dispatch_event('click')
    with downloading.value.path().open(encoding='utf-8-sig') as file:
        data=list(csv.reader(file, delimiter=';'))
    assert len(data)==9 and all(len(row)==11 for row in data)
    assert all(row[10]=='0' and int(row[8])-int(row[9])==6 for row in data[2::2])
    ev("""()=>{
      const lanSave=localStorage.getItem(lanSaveKey)
      const old=captureCareer()
      delete old.campaign.pace
      launch(true,old)
      clearTimeout(lanFrameTimer)
      check(campaign.pace.partial && Object.values(campaign.pace.marks).length===4 &&
        Object.values(campaign.pace.marks).every(v=>v===null),'ancienne carrière')
      check(validCareer(captureCareer()),'migration')
      showCampaignPage()
      check(!document.querySelector('#campaign-content .pace-fast'),'comparaison partielle')
      lanRole=null
      localStorage.setItem(lanSaveKey,lanSave)
      launch(true,parseCareer(localStorage.getItem(saveKey)))
      showCampaignPage()
      check(document.querySelectorAll('#campaign-content .pace-fast').length===4,'comparaison depuis le solo')
      const onlyHost=parseCareer(localStorage.getItem(lanSaveKey))
      for(const m of Object.values(onlyHost.campaign.pace.marks)) m.duo=0
      onlyHost.campaign.pace.duo=0
      localStorage.setItem(lanSaveKey,JSON.stringify(onlyHost))
      showCampaignPage()
      check(document.querySelector('#campaign-content [data-lan]') &&
        !document.querySelector('#campaign-content .pace-fast'),'LAN sans partenaire')
    }""")
    assert not errors, errors
    print('Temps actif, pointage, pause, reprise, quatre jalons, comparaison, CSV et migration OK')
    browser.close()
