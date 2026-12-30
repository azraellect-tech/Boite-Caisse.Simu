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
      const liftTo=dir=>{handle(dir,false);run(290)}
      const grip=()=>{handle(0,false);run(140)}
      const advance=(k,stop,slow=true)=>{
        keys.add(k)
        if(slow) keys.add('shift')
        for(let i=0;i<1800 && !stop();i++) simulate(physicsStep)
        keys.clear();run(120)
        check(stop(),'Objectif de conduite inaccessible')
      }
      const recap=id=>{
        update();cour.draw()
        check(lab.done && lab.completed.includes(id) && document.getElementById('cour-hud').textContent.includes('réussi'),'Validation '+id)
        console.log(id+' · validé')
      }
      const next=id=>{
        const {x:ox,z:oz}=pallets[0]
        check(lab.next() && lab.id===id && lab.series && !lab.done,'Transition '+id)
        if(['pince','gerbeur','retract'].includes(id)) {
          check(ox===pallets[0].x && oz===pallets[0].z && pallets[0].bill.ref==='L001','Position du relais')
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
      advance('s',()=>cargo.x>=inlets[0].x+5.9)
      grip()
      check(!lab.done,'Sortie des lames requise')
      key('s',125);recap('elec')

      next('pince')
      grip()
      check(!cargo && lab.guide().text.includes('H'),'Prise décentrée refusée')
      key('h',125)
      grip()
      check(cargo && yard.pressure===1,'Serrage après recentrage')
      advance('s',()=>cargo.x>=inlets[0].x+11.9)
      grip();key('s',125)
      check(!yard.pressure,'Ouverture des mâchoires');recap('pince')

      next('gerbeur')
      advance('z',()=>z<=pallets[0].z+2.04)
      grip();check(cargo,'Prise au sol du gerbeur')
      liftTo(1);liftTo(1)
      check(fork.base===tiers[1],'Butée au 1er étage')
      // Placement latéral isolé dans l’allée, approche finale avec les commandes de conduite.
      const shelf=bays.find(b=>b.id==='A04')
      check(move(shelf.x-.85-x,0,0,physicsStep),'Alignement en A04')
      advance('z',()=>z<=shelf.z+2.28)
      grip();key('s',150);recap('gerbeur')
      next('retract')
      liftTo(1);advance('z',()=>z<=pallets[0].z+2.04)
      grip();check(cargo,'Reprise à hauteur')
      key('s',170);liftTo(1)
      handle(2,false);run(145)
      check(yard.out===1 && fork.base===tiers[2],'Déport du mât')
      advance('z',()=>z<=shelf.z+2.28+.65)
      grip();check(!lab.done,'Mât encore avancé')
      handle(2,false);run(145);key('s',140)
      check(!yard.out && pallets[0].tier===2,'Retrait du mât');recap('retract')

      next('tracteur')
      grip();check(yard.coupled,'Attelage')
      advance('z',()=>z<11,false)
      key('d',21);key('s',160);key('q',21)
      grip();check(!yard.coupled && !lab.done,'Dételage loin du but')
      grip();check(yard.coupled,'Réattelage')
      advance('z',()=>yard.displayTrailer.z<.4,false)
      grip();recap('tracteur')

      next('diesel')
      grip()
      check(!cargo && lab.guide().title.includes('refusée') && pallets[0].mass===1230,'Essai de surcharge')
      // Dégager l’axe de reprise. Utiliser la vraie transition à pied entre les postes.
      key('s',180)
      check(move(0,2.7,0,physicsStep),'Dégagement du 03')
      walking.toggle();run(160)
      const d=yard.position('diesel')
      Object.assign(walking.state,{x:d.x,z:d.z+1.2})
      walking.toggle();run(165)
      check(!walking.active && yard.current()==='diesel','Montée à bord du 06')
      check(move(0,-z,0,physicsStep),'Approche citerne')
      advance('z',()=>x<=pallets[0].x+2.04)
      grip();check(cargo?.special?.sku==='CI','Prise citerne')
      advance('s',()=>cargo.x>=inlets[0].x+5.9)
      grip();key('s',125);recap('diesel')
      check(lab.completed.length===6 && !lab.next(),'Bilan')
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
      lab.start('pince');launch(false)
      check(!lab.active && !purchases.has('sideshift'),'Équipement temporaire')
      launch(true)
      check(!lab.start('diesel') && careerMode,'Carrière protégée')
    }""")
    assert not errors, errors
    browser.close()
    print('Relais, citerne, porte est et sortie de l’atelier OK')
