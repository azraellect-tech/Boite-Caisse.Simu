"""Parcours solo, missions de semi, choix facultatifs et aiguillage des activités du menu Y."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    page.goto(url)
    assert not errors, errors
    ev = page.evaluate
    ev("""()=>{
      renderer.render=()=>{}
      window.check=(ok,what)=>{if(!ok) throw Error('J'+shift.day+' · '+what)}
      // Appeler chaque service en isolation sans simuler l'économie des journées passées.
      window.morning=(step,seconds=45)=>{
        if(tablet.open) closeOrders()
        contratsCour.close()
        launch(true)
        shift.day=step
        shift.paliers={seconds,days:Array.from({length:step},(_,i)=>({step:i+1,carry:0}))}
        shift.planning.seed=321
        schedules.delete(shift.supply)
        reservations.clear()
        openDailyOrders()
        openOrders()
        return paliers.day(step)
      }
      window.click=sel=>{
        const el=document.querySelector(sel)
        check(el && !el.disabled && !el.closest('[hidden]'),sel)
        el.click()
      }
    }""")
    ev("""()=>{
      for(const [date,id,port,drive,n,fixed,extra] of [
        [6,7,'E04',2,2,30,20],[8,8,undefined,0,3,45,40],[17,9,'E04',0,3,45,35],
        [24,10,undefined,0,4,75,35],[28,8,'E04',2,3,30,20]
      ]) {
        const d=morning(date,date===24?75:45)
        const before=JSON.stringify(ordersOn(date))
        check(d.technical===n && d.total===d.ordinary*d.seconds+fixed+n*(extra+d.seconds),'Budget')
        check(date!==24 || before==='[]','Double tournée sans commande disponible')
        check(handling.seconds(id,port,date)===fixed+n*(extra+d.seconds),'Temps du chantier')
        check(!freight.accept(date) && !handling.begin(date,0),'Pas de substitution')
        check(!handling.begin(date,id,port?undefined:'E04'),'Quai étranger')
        click('[data-pal="semi"]')
        click('#job-offer button.primary')
        const j=handling.current()
        check(j?.id===id && j.dock===port && (j.drive||0)===drive,'Quai et équipement')
        if(d.level===3) check(!paliers.status().mastered,'Pas de maîtrise à l’ouverture')
        check(handling.size(j)===n && !handling.begin(date),'Un seul chargement')
        check(JSON.stringify(ordersOn(date))===before && !handling.removed(shift),'Appels conservés')
        const snapshot=captureCareer()
        check(handling.valid(snapshot.shift) && handling.validLoads(snapshot),'Chantier sauvegardé')
        snapshot.shift.jobs[0].drive=drive?undefined:1
        check(!handling.valid(snapshot.shift),'Équipement modifié')
        closeOrders()
        // Seuls les trajets au chariot sont raccourcis. Le pont, les tapis, le
        // manifeste et la clôture du chargement utilisent les commandes du jeu.
        const {from,to}=handling.plan(j)
        for(const bay of semi.bays(j)) {
          x=bay.side*11;z=bay.z+3.45;heading=velocity=omega=0
          check(handling.act(date,readLanTruck()),'Ouverture '+bay.id)
          handling.advanceDock(3)
          for(let i=0;i<n;i++) {
            if(semi.assigned(j,i)!==bay) continue
            const p=handling.unit(i)
            if(drive && from[i].depth) {
              handling.advanceDock(10)
              check(semi.onPad(p,bay),'Déchargement automatique')
            }
            const site=drive && to[i].depth?semi.pad(bay):to[i]
            Object.assign(p,{x:site.x,z:site.z,a:site.a})
            if(drive && to[i].depth) handling.advanceDock(10)
            check(semi.placed(p,to[i]),'Emplacement '+i)
          }
          check(handling.act(date,readLanTruck()),'Fermeture '+bay.id)
          handling.advanceDock(3)
          handling.advanceDock(4)
        }
        check(j.done===date && !handling.current() && handling.valid(shift),'Fin de mission')
        check(!handling.removed(shift) && JSON.stringify(ordersOn(date))===before,'Clôture')
        if(d.level===3) check(paliers.status().mastered,'Maîtrise des semi')
      }
    }""")
    assert not errors, errors
    print('Cinq chantiers de semi, tapis, double tournée, manifestes et budgets OK')
    ev("""()=>{
      const d=morning(7)
      const before=ordersOn(7),slot=freight.alternative(7)
      check(!freight.available(11) && !handling.begin(11),'Pas de réservation anticipée')
      click('[data-start-job="7"]')
      const j=handling.current(),after=ordersOn(7)
      check(j && !freight.accept(7) && after.length===before.length-1,'Mission facultative')
      check(after.every(o=>o.index!==before[slot.slot].index),'Seul le lot proposé est remplacé')
      check(paliers.brief(7).total===d.total-slot.qty*d.seconds+handling.seconds(j.id,j.dock,7),'Budget réel')
      check(handling.removed(shift)===1 && !reservations.has(before[slot.slot].index),'Retrait immédiat de la réservation')
      morning(7)
      check(freight.accept(7) && !handling.begin(7) && freight.valid(shift),'Lot spécial')
      check(paliers.brief(7).count===d.count-slot.qty+1,'Quantité de substitution')
      morning(7,75)
      check(!handling.begin(7,handling.doubleId),'Hors budget')
      for(let date=1;date<=5;date++) check(!freight.alternative(date),'Début de parcours')
      shift.paliers.days.at(-1).pause=true
      check(!freight.alternative(7) && !handling.begin(7),'Consolidation')
    }""")
    assert not errors, errors
    print('Options de manutention, marchandises spéciales et consolidation OK')
    ev("""()=>{
      for(const date of [12,14,18,27]) {
        const {activity,orders}=morning(date),index=Number(activity.slice(1))-1
        const goods=orders.flatMap(([,owner,qty])=>Array(qty).fill(products[owner].sku))
        for(const sku of paliers.manifests[activity]) {
          check(goods.includes(sku),'Référence '+sku)
          goods.splice(goods.indexOf(sku),1)
        }
        click('[data-pal="'+activity+'"]')
        check(importsUI.visible && document.querySelector('#cour-imports [aria-pressed=true]').dataset.select==index,'Conteneur '+activity)
        click('#cour-imports [data-step="-1"]:enabled')
        const other=(index+1)%3
        click('#cour-imports [data-select="'+other+'"]')
        click('#cour-close')
        check(tablet.open && orderTab==='shop' && !contratsCour.opened,'Retour boutique depuis '+activity)
        closeOrders()
        contratsCour.open()
        click('#cour-tab-imports')
        check(document.querySelector('#cour-imports [aria-pressed=true]').dataset.select==other,'Choix volontaire conservé')
        click('#cour-imports [data-select="'+index+'"]')
        check(document.querySelector('#cour-imports [data-cmd=reset]'),'Brouillon conservé')
        click('#cour-imports [data-cmd=reset]')
        const counts=Array.from(document.querySelectorAll('#cour-imports .im-row b'),e=>+e.textContent)
        check(counts.every((n,i)=>n===paliers.manifests[activity].filter(v=>v===importsYard.types[index].skus[i]).length),'Lot du jour')
        check(!shift.imports?.length && !cour.state.imports.slots[index],'Aucun achat automatique')
      }
      for(const date of [16,22]) {
        const {activity}=morning(date)
        click('[data-pal="'+activity+'"]')
        const b=document.querySelector('#cour-contrats .planned [data-task]')
        check(contratsCour.opened && b?.dataset.task===activity && b.disabled,'Engin requis')
        check(!cour.state.job.kind,'Pas de démarrage automatique')
      }
    }""")
    assert not errors, errors
    print('Raccourcis court et long trajet en cour, C01, C02 et C03 OK')
    browser.close()
