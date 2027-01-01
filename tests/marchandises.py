"""F1, carrière et physique des huit marchandises, commandes et portage à deux."""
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
    p.add_init_script("""window.requestAnimationFrame=()=>0
      window.quaiLan={receive(){},sendState(){},sendInput(){}}
      window.check=(ok,name)=>{if(!ok) throw Error(name+' · '+instruction)}
      window.run=n=>{for(let i=0;i<n;i++) simulate(physicsStep)}
    """)
    p.goto(url)
    ev = p.evaluate
    p.locator('#start').dispatch_event('click')
    p.keyboard.press('Escape')
    assert p.locator('#open-freight').is_visible()
    p.locator('#open-freight').dispatch_event('click')
    assert ev("freightUi.open && document.querySelectorAll('[data-load]').length===8")
    for w,h in [(320,568),(800,450),(1280,720)]:
        p.set_viewport_size({'width':w,'height':h})
        assert ev("""[...document.querySelectorAll('#freight-dialog,#freight-grid,[data-load]')]
                      .every(el=>el.scrollWidth<=el.clientWidth+1)"""), (w,h)
    for sku in ('TU','BO','FU','CI','VI','MA','PD','SA'):
        if not ev('freightUi.open'):
            p.keyboard.press('F1')
        p.locator('[data-load='+sku+']').dispatch_event('click')
        assert not errors, errors
        ev("""sku=>{
          const p=pallets[0],item=freight.bySku(sku)
          unload(5)
          update()
          check(freight.trial===item && deliveryGoal()===1 && p.special===item && p.active &&
            p.mass===item.mass && p.bill.goods===item.goods && p.rig.object.parent===p.box &&
            (p.rig.items.tour || p.rig.object).children.filter(o=>o.geometry===ticketShape).length===4,sku+' arrivage')
          check(footprint(p).d===item.span/2 && neighbours[0].shapes[0].halfExtents.z===item.span/2,sku+' largeur')
          if(sku==='MA') check(p.cg.z===.2,'Moteur décentré')
          strain(p,.22,.2)
          check(!p.damage && !p.wear,sku+' mêmes sangles sous le seuil')
          if(sku==='VI') check(parcelHealth.points(p)===100,'Résistance du verre')
          if(sku==='TU') {
            z=.99;x=p.x+1.84
            const grip=support(0)
            check(!grip || grip.right-grip.left<.12,'Ne pas soulever par les tuyaux')
          }
          x=p.x+4;z=sku==='MA'?.14:0
          keys.add('z');keys.add('shift');run(355);keys.clear();run(40)
          check(Math.abs(x-p.x-1.84)<.08 && support(0)?.p===p,sku+' entrée des lames')
          handle();run(180)
          check(cargo===p && lift===fork.target && !p.lost,sku+' prise')
          keys.add('s');run(34);keys.clear()
          if(p.motion) {
            check(Math.abs(p.cg.x)>.001 && freight.validMotion(p.motion),sku+' inertie')
            if(sku==='CI') check(p.rig.liquid.getY(0)!==.5,'Ballottement')
            if(sku==='BO') check(p.rig.items.tour.rotation.z!==0,'Roulement')
            if(sku==='FU') check(p.rig.items.futs.rotation.z!==0,'Roulis')
            if(sku==='SA') check(p.rig.items.rang4.position.x!==0,'Décalage')
          }
          run(130)
          check(cargo===p && !broken,sku+' transport')
          const d=exits.find(d=>d.id===item.dock)
          heading=d.frame.a-Math.PI/2
          x=d.x-p.u*Math.cos(heading);z=d.z-p.u*Math.sin(heading)
          p.x=d.x;p.z=d.z;p.a=heading+p.angle
          handle();run(140)
          check(!cargo && d.load===p,sku+' dépose')
          x=0;z=0;dispatch(12.4);replenish()
          check(delivered===1 && freight.result===item.dock && !broken && !inlets.some(d=>d.load),sku+' départ')
        }""",sku)
    ev("""()=>{
      launch(false,null,driverView,'TU');unload(5)
      x=z=0
      startShipment(exits[1],Object.assign(pallets[0],{x:exits[1].x,z:exits[1].z}))
      dispatch(12.4)
      check(freight.hint().includes('Erreur de quai'),'Essai au mauvais quai')
      launch(false);unload(5)
      check(!freight.trial && !pallets[0].special && !pallets[0].rig && pallets[0].box.children.length>5 &&
        pallets[1].active && !localStorage.getItem(saveKey),'Retour au mode libre')
      launch(true)
      for(const item of freight.list) {
        launch(true)
        check(buySupplies(products.map(p=>Number(p===item))),'Achat '+item.sku)
        advanceClock(transit);unload(5)
        const p=pallets[0]
        check(p.special===item && !p.bill.dock && p.active,'Réception '+item.sku)
        freight.react(p,.06,2,1)
        const snapshot=captureCareer()
        check(validCareer(snapshot),'Sauvegarde '+item.sku)
        launch(true,parseCareer(JSON.stringify(snapshot)))
        check(p.special===item && JSON.stringify(p.motion??null)===JSON.stringify(snapshot.pallets[0].motion??null),
          'Reprise '+item.sku)
        snapshot.pallets[0].motion=[.1,0,10,1]
        check(!validCareer(snapshot),'Rejet mouvement invalide')
      }
    }""")
    print('F1, encombrement, inertie, huit prises et expéditions, achats et reprises OK')
    ev("""()=>{
      lanRole='host'
      lanHostId='a356ab90-be23-4321-8000-772d951a0111'
      lanConnectionId='a356ab90-be23-4321-8000-772d951a0222'
      lanConnected=true
      for(const test of ['guest','host','disconnect','save']) {
        const save=test==='save'
        launch(save,null,driverView,save?null:'PD')
        if(save) {
          // En carrière, le second pilote rejoint la partie à pied à l’accueil.
          // Le faire monter dans son T18 avant d’aligner les deux véhicules.
          check(staffHall.near(walking.remote),'Accueil de l’invité')
          Object.assign(walking.remote,passages.exit(true))
          walking.receive({request:'board',view:driverView})
          for(let i=0;i<180;i++) walking.step(physicsStep)
          check(!walking.remote && !walking.active,'Deux pilotes au volant')
          check(buySupplies(products.map(p=>Number(p.sku==='PD'))),'Achat double')
          advanceClock(transit)
          z=-.79;lanPeer.z=.79;lanPeer.heading=heading
        }
        unload(5)
        const p=pallets[0]
        check(p.special.sku==='PD' && z===-.79 && lanPeer.z===.79 && lanPeer.heading===heading,'Alignement')
        x=lanPeer.x=p.x+4
        lanHeld=['z','shift'];keys.add('z');keys.add('shift');run(355)
        lanHeld=[];keys.clear();run(40)
        check(Math.abs(x-p.x-1.84)<.08 && Math.abs(x-lanPeer.x)<.01,'Approche en parallèle')
        handle();run(100)
        check(!cargo && !lanPeer.cargo && !tandem.active && fork.carry,'Attente partenaire')
        lanActions.push(0);run(180)
        check(tandem.active && cargo===p && !lanPeer.cargo && lift===fork.target &&
          lanPeer.lift===lift && !p.lost,'Double prise')
        const before=x
        keys.add('s');run(160);keys.add('d');run(60);keys.clear();run(60)
        check(x>before+.5 && Math.abs(heading-Math.PI)>.1 &&
          Math.abs(Math.hypot(x-lanPeer.x,z-lanPeer.z)-1.58)<.001 && !broken,'Trajet commun')
        if(save) {
          const s=captureCareer()
          check(!s.cargo && !s.fleet.guest.cargo && !s.lift && !s.fleet.guest.lift &&
            validCareer(s) && tandem.active,'Reprise à plat')
          launch(true,parseCareer(JSON.stringify(s)))
        } else if(test==='disconnect') dropDisconnectedLoad()
        else {
          if(test==='host') handle()
          else lanActions.push(0)
          run(180)
        }
        check(!cargo && !lanPeer?.cargo && !tandem.active && p.active && !p.outbound &&
          !p.loose && !p.lost && !broken && delivered===0,'Dépose '+test)
      }
    }""")
    assert not errors, errors
    print('Palette double à deux, dépose depuis chaque poste, déconnexion et sauvegarde OK')
    browser.close()
