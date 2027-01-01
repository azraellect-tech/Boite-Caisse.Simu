"""Atelier Y · relais du colis L001, gestes de conduite et passages de la porte."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: print(m.text) if m.type == 'log' else None)
    page.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    page.goto(url)
    assert not errors, errors
    page.evaluate("""()=>{
      renderer.render=()=>{}
      launch(false)
      const lab=exercices
      const info=()=>JSON.stringify([lab.id,lab.guide(),x,z,heading,lift,!!cargo,instruction,
        pallets[0].x,pallets[0].z,pallets[0].tier,pallets[0].wear,sideShift])
      const check=(v,msg)=>{if(!v) throw Error(msg+' '+info())}
      const run=n=>{for(let i=0;i<n;i++) simulate(physicsStep)}
      const key=(k,n)=>{keys.add(k);run(n);keys.clear();run(90)}
      const liftTo=dir=>{handle(dir,false);run(395)}
      const grip=()=>{handle(0,false);run(140)}
      const advance=(k,stop,slow=true)=>{
        keys.add(k)
        if(slow) keys.add('shift')
        for(let i=0;i<3000 && !stop();i++) simulate(physicsStep)
        keys.clear();run(120)
        check(stop(),'Objectif de conduite inaccessible')
      }
      const recap=id=>{
        update();cour.draw()
        check(lab.done && lab.completed.includes(id) && document.getElementById('cour-hud').textContent.includes('réussi'),'Validation '+id)
        if(lab.series) check(document.getElementById('cour-hud').textContent.includes((lab.index+1)+'/7'),'Compteur Y')
        console.log(id+' · validé')
      }
      const next=id=>{
        const {x:ox,z:oz,tier:ot,a:oa}=pallets[0]
        check(lab.next() && lab.id===id && lab.series && !lab.done,'Transition '+id)
        if(['gerbeur','base','retract'].includes(id)) {
          check(ox===pallets[0].x && oz===pallets[0].z && ot===pallets[0].tier && oa===pallets[0].a && pallets[0].bill.ref==='L001','Position du relais')
        }
      }
      check(lab.start('elec',true) && yard.current()==='elec' && !lab.next(),'Départ du relais')
      check(!yard.action('elec','mission').ok,'Concurrence avec le défi P')
      check(pallets.filter(p=>p.active||p.inbound).length===1 && pallets[0].mass===740,'Arrivage parasite')
      advance('z',()=>x<=pallets[0].x+2.04)
      grip();liftTo(1)
      check(cargo && fork.base===0,'Butée du 03')
      grip()
      check(!lab.done,'Pose sans déplacement')
      grip()
      const shelf=bays.find(b=>b.id==='A04')
      advance('s',()=>cargo.x>=shelf.x-.85)
      grip()
      check(!lab.done,'Sortie des lames requise')
      key('s',125);recap('elec')

      next('gerbeur')
      advance('z',()=>z<=pallets[0].z+2.04)
      grip();check(cargo,'Prise au sol du gerbeur')
      liftTo(1);liftTo(1)
      check(fork.base===tiers[1],'Butée au 1er étage')
      advance('z',()=>z<=shelf.z+2.28)
      grip();key('s',150);recap('gerbeur')

      next('base')
      check(yard.current()==='base' && !yard.wire().parked.some(p=>p.id==='base'),'Siège du classique')
      liftTo(1)
      advance('z',()=>z<=pallets[0].z+2.04)
      grip();check(cargo && cargo.withdrawing,'Reprise à hauteur')
      key('s',170);liftTo(1);liftTo(1)
      check(fork.base===tiers[2],'Butée du classique')
      advance('z',()=>z<=shelf.z+2.28)
      grip();key('s',150);recap('base')

      next('retract')
      liftTo(1);liftTo(1);advance('z',()=>z<=pallets[0].z+2.04)
      grip();check(cargo && cargo.tier===2,'Reprise au deuxième')
      key('s',170);liftTo(1)
      check(lab.guide().title.includes('1,60'),'Consigne du mât')
      handle(2,false);run(145)
      check(yard.out===1 && fork.base===tiers[3],'Déport du mât')
      advance('z',()=>z<=shelf.z+3.68)
      check(!lab.guide().text.includes('Posez'),'Le premier rang ne suffit pas')
      grip()
      check(!cargo && !lab.done && !lab.guide().title.includes('validée'),'Refus de la place avant')
      grip();check(cargo,'Reprise à hauteur sans relancer')
      advance('z',()=>z<=shelf.z+2.28)
      check(cargo.z<shelf.z-.9 && lab.guide().text.includes('Posez'),'Position au fond')
      grip();check(!lab.done,'Mât encore avancé')
      handle(2,false);run(145);key('s',140)
      check(!yard.out && pallets[0].tier===3 && pallets[0].z<shelf.z-.9,'Retrait du mât');recap('retract')

      // Une dépose au fond ne doit pas rendre le colis inaccessible.
      handle(2,false);run(145)
      advance('z',()=>z<=pallets[0].z+2.04+yard.boost('retract'))
      grip();check(cargo===pallets[0] && cargo.tier===3,'Reprise du rang arrière')
      handle(2,false);run(145)
      key('s',170)
      check(!yard.out && cargo && !cargo.withdrawing && !cargo.wear,'Retrait en charge')
      next('diesel')
      grip()
      check(!cargo && lab.guide().title.includes('refusée') && pallets[0].mass===1850 && pallets[0].bill.mass===1850,'Essai de surcharge')
      // Dégager l’axe de reprise. Utiliser la vraie transition à pied entre les postes.
      key('s',180)
      check(move(0,2.7,0,physicsStep),'Dégagement du 03')
      walking.toggle();run(160)
      const d=yard.position('diesel')
      Object.assign(walking.state,{x:d.x,z:d.z+1.36})
      check(passages.boardingPoint(walking.state.x,walking.state.z,false,d),'Marchepied du diesel')
      walking.toggle();run(200)
      check(!walking.active && yard.current()==='diesel','Montée à bord du 06')
      check(move(0,-z,0,physicsStep),'Approche charge lourde')
      advance('z',()=>x<=pallets[0].x+2.04)
      grip();check(cargo?.mass===1850 && cargo.special?.sku==='BL','Prise charge lourde')
      advance('s',()=>cargo.x>=inlets[0].x+5.9)
      grip();key('s',125);recap('diesel')

      next('pince')
      grip()
      check(!cargo && lab.guide().text.includes('H'),'Prise décentrée refusée')
      key('h',125)
      grip()
      check(cargo && yard.pressure===1,'Serrage après recentrage')
      advance('s',()=>cargo.x>=inlets[0].x+11.9)
      grip();key('s',125)
      check(!yard.pressure,'Ouverture des mâchoires');recap('pince')

      next('tracteur')
      grip();check(yard.coupled,'Attelage')
      advance('z',()=>z<11,false)
      key('d',21);key('s',160);key('q',21)
      grip();check(!yard.coupled && !lab.done,'Dételage loin du but')
      grip();check(yard.coupled,'Réattelage')
      advance('z',()=>yard.displayTrailer.z<.4,false)
      grip();recap('tracteur')

      check(lab.completed.length===7 && !lab.next(),'Bilan')
      contratsCour.open()
      check(document.getElementById('cour-exercices').textContent.includes('Relais terminé'),'Bilan dans Y')
      contratsCour.close()

      lab.start('porte')
      const cross=k=>{
        keys.add(k)
        const out=k==='s'
        for(let i=0;i<1700 && (out?x<sideWall+7.5:x>sideWall-7.5);i++){
          cour.step(physicsStep);simulate(physicsStep)
        }
        keys.clear();run(100)
        check(out?x>sideWall+7.25:x<sideWall-7.25,'Passage '+k)
        for(let i=0;i<190;i++) cour.step(physicsStep)
      }
      cross('s');cross('z')
      check(!lab.done,'Deux traversées à vide')
      advance('z',()=>x<=pallets[0].x+2.04)
      grip();check(cargo,'Citerne au seuil')
      cross('s');cross('z');recap('porte')
      lab.stop()
      check(!lab.active && yard.current()==='base' && !freight.trial,'Fin de séance')
      for(const id of ['base','retract']) {
        lab.start(id)
        const p=pallets[0]
        check(yard.current()===id && p.bay.id==='A04' && p.tier===(id==='base'?1:2),'Départ individuel '+id)
        lab.retry();check(!lab.series && lab.id===id,'Relance individuelle '+id)
      }
      lab.start('pince');launch(false)
      check(!lab.active && !purchases.has('sideshift'),'Équipement temporaire')
      lab.start('elec',true)
      launch(true)
      const before=JSON.stringify(captureCareer())
      for(const {id} of lab.list) {
        check(!lab.start(id) && !lab.start(id,true),'Lancement interdit en carrière · '+id)
        lab.prepare({id})
        check(!lab.active && !lab.retry() && !lab.next() && careerMode,'Carrière protégée · '+id)
      }
      check(JSON.stringify(captureCareer())===before,'Partie inchangée')
    }""")
    assert not errors, errors
    browser.close()
    print('Relais, bloc de fonte, porte est et sortie de l’atelier OK')
