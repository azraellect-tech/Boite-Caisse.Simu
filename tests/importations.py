"""Importer depuis la tablette, sauvegarder en vol, vider et faire reprendre C01."""
import os
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]/'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(e.stack))
    p.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    p.goto(url)
    ev = p.evaluate

    def click(selector):
        p.locator(selector).click(timeout=15000)
        assert not errors, errors

    def capture(name):
        if os.getenv('Q_STILLS'):
            p.screenshot(path=str(Path(os.environ['Q_STILLS'])/(name+'.jpg')), quality=88)

    assert not errors, errors
    ev('renderer.render=()=>{}; launch(true); openOrders()')
    click('#show-shop')
    click('#show-imports')
    assert ev('importsUI.visible && !tablet.open')
    click('[data-select="1"]')
    assert p.locator('[data-cmd=order]').is_disabled()
    click('[data-select="0"]')
    click('[data-sku=TE][data-step="1"]')
    click('[data-sku=PA][data-step="1"]')
    assert p.locator('[data-sku=TE][data-step="1"]').is_disabled()
    capture('manifest')
    for w,h in [(800,450),(960,540),(1280,720)]:
        p.set_viewport_size({'width':w,'height':h})
        assert ev("document.querySelector('#cour-dialog').scrollWidth<=document.querySelector('#cour-dialog').clientWidth+1")
    click('[data-cmd=order]')
    click('[data-cmd=cancel]')
    assert ev('!shift.imports?.length && statement(1).cash===200')
    click('[data-cmd=order]')
    click('[data-cmd=commit]')
    assert ev('shift.imports.length===1 && statement(1).cash===100 && !pallets.some(q=>q.active)')
    capture('reserved')
    p.keyboard.press('y')
    assert ev('importsUI.visible && !tablet.open')
    p.keyboard.press('Escape')
    assert ev("tablet.open && orderTab==='shop' && !contratsCour.opened && basketTotals().cash===100")
    p.keyboard.press('Tab')
    assert ev('!tablet.open && !contratsCour.opened')
    ev("""()=>{
      window.check=(ok,what)=>{if(!ok) throw Error(what+' '+JSON.stringify([cour.state.imports,storageIssue,instruction]))}
      window.until=test=>{
        let n=0
        while(!test() && n++<9000) cour.step(1/30)
        check(test(),'Délai de manœuvre')
      }
      window.waitTime=n=>{for(let k=0;k<n*30;k++) cour.step(1/30)}
      window.d=()=>cour.state.imports
      window.trip=()=>d().trip
      window.slot=()=>d().slots[0]
      window.faceAt=(x,z)=>walking.restore({x,z,yaw:-Math.PI/2,face:0,pitch:0,first:true,view:driverView})
      window.resumeImport=()=>{
        const s=captureCareer(),copy=parseCareer(JSON.stringify(s))
        check(copy,'Sauvegarde')
        const before=JSON.stringify(importsYard.scene(cour.state))
        launch(true,copy)
        check(before===JSON.stringify(importsYard.scene(cour.state)),'Reprise à la même pose')
      }
      window.doorAction=(k,end)=>{
        faceAt(27.5+(k?.57:-.57),-21.45)
        check(cour.manual(),'Commande à pied')
        waitTime(2)
        check(slot().doors[k]===end,'Battant '+k)
      }
      until(()=>trip()?.phase==='pads')
      faceAt(27.5,-25)
      waitTime(3)
      check(trip().blocked && !trip().p,'Sécurité piéton')
      walking.reset()
      until(()=>trip().phase==='lift' && trip().p>.38)
      check(!pallets.some(p=>p.active),'Marchandise prématurée')
      const invalid=structuredClone(d())
      invalid.trip.r.s-=2
      check(!importsYard.valid(invalid),'Levage en marche')
      resumeImport()
      until(()=>trip().phase==='fold')
      faceAt(27,-21.45)
      check(cour.manual() && !slot().targets[0],'Verrouillage pendant le repli')
      walking.reset()
      until(()=>!trip())
      check(slot().status==='yard' && stockItems().length===6 && !slot().doors.some(Boolean),'Réception')
      check(!importsYard.request({type:'collect',i:0,n:1}).ok,'Enlèvement à plein')
      resumeImport()
      check(shift.imports[0].first===1 && statement(1).cash===100,'Comptabilisation unique')
    }""")
    print('Tablette, réservation, arrêt de sécurité, dépose et reprise en vol OK')
    p.keyboard.press('Tab')
    click('#show-shop')
    click('#show-imports')
    capture('arrived')
    assert p.locator('[data-cmd=collect]').is_disabled()
    p.keyboard.press('Escape')
    p.keyboard.press('Tab')
    ev("""()=>{
      faceAt(27,-22.95)
      check(cour.manual(),'Déverrouillage')
      waitTime(1)
      check(slot().stuck && slot().doors[0]<1,'Protection du débattement')
      faceAt(27,-21.45)
      waitTime(2)
      check(slot().doors[0]===1,'Reprise de l’ouverture')
      doorAction(1,1)
      walking.reset()
      resumeImport()
      check(slot().doors.every(q=>q===1),'Portes après reprise')
      // Replacer le transpalette dans l’axe après chaque dépôt hors zone.
      const simulateFor=n=>{for(let i=0;i<n;i++) simulate(physicsStep)}
      for(const [k,p] of stockItems().sort((a,b)=>b.z-a.z).entries()){
        x=p.x;z=-18.7;heading=-Math.PI/2
        keys.add('z');keys.add('shift')
        for(let i=0;i<2300 && z>p.z+2.06;i++) simulate(physicsStep)
        keys.clear();simulateFor(90)
        check(!rackBlocks(shapes(rect(x,z,heading))),'Accès '+k)
        handle(0,false);simulateFor(140)
        check(cargo===p,'Prise T18 '+k)
        keys.add('s');keys.add('shift')
        for(let i=0;i<2200 && z< -19.2;i++) simulate(physicsStep)
        keys.clear();simulateFor(110)
        check(z> -19.25 && cargo===p,'Retrait '+[k,x,z,cargo?.id,p.id,p.wear,p.z,velocity,heading,lift])
        x=49+k*3;z=-20.5;heading=0
        check(move(0,0,0,physicsStep),'approche dépose')
        simulateFor(10)
        handle(0,false);simulateFor(130)
        check(!cargo && !importsYard.at(p),'Dépose '+k)
      }
      doorAction(0,0);doorAction(1,0);walking.reset()
      check(!importsYard.lockout(0),'Prêt au retour')
    }""")
    print('Sécurité des deux portes, six retraits au T18 dont le fond et fermeture OK')
    p.keyboard.press('Tab')
    click('#show-shop')
    click('#show-imports')
    click('[data-cmd=collect]')
    click('[data-cmd=commit]')
    p.keyboard.press('Escape')
    p.keyboard.press('Tab')
    ev("""()=>{
      check(slot().status==='return','Bon de reprise')
      until(()=>trip()?.phase==='in' && trip().r.s>25)
      const box=importsYard.scene(cour.state).boxes[0]
      check(box.x===27.5 && box.y===0,'Le vide attend le camion')
      resumeImport()
      until(()=>trip().phase==='lift' && trip().p>.55)
      resumeImport()
      check(importsYard.scene(cour.state).boxes[0].y>0,'Reprise physique')
      until(()=>!trip())
      check(!slot() && validCareer(captureCareer()) && stockItems().length===6,'Emplacement libre')
      check(!importsYard.request({type:'collect',i:0,n:2}).ok,'Pas de double reprise')
    }""")
    assert not errors, errors
    print('Enlèvement à vide, recharge en cours de levage, sortie et conservation du stock OK')
    ev('''()=>{
      launch(true)
      const old=captureCareer()
      delete old.cour.imports
      const copy=parseCareer(JSON.stringify(old))
      check(copy,'Ancienne carrière illisible')
      launch(true,copy)
      check(d().slots.every(s=>s.id===-1 && s.doors.every(v=>v===1)),'Cour existante')
      for(const k of [0,1]) doorAction(k,0)
      walking.reset()
      check(importsYard.request({type:'collect',i:0,n:slot().n}).ok,'Retour ancien conteneur')
      until(()=>!slot())
      check(d().slots[1] && d().slots[2] && validCareer(captureCareer()),'Autres conteneurs conservés')
      launch(false)
      const lots=[['FO','PA','IN','TE'],['EL','VI','VE'],['BL','BL']]
      for(const i of [2,0,1])
        check(importsYard.control(cour.state,{type:'order',i,skus:lots[i]}).ok,'File de commandes')
      check(!cour.order('conteneur').ok,'Aucune place pour BC1')
      let count=0
      for(const i of [2,0,1]) {
        until(()=>d().slots[i].status==='yard')
        count+=lots[i].length
        check(importStock.received()===count && trip().i===i,'Ordre de service')
        until(()=>!trip())
      }
      check(d().slots.every(s=>s.status==='yard'),'Trois conteneurs en place')
    }''')
    assert not errors, errors
    print('Retour d’un ancien conteneur et livraison des trois lots dans l’ordre des demandes OK')
    browser.close()
