"""17.7.12. Déposes, reprises, chargements arrimés et anciennes sauvegardes."""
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
    p.add_init_script('window.requestAnimationFrame=()=>0')
    classic_calendar(p)
    p.goto(url)
    ev = p.evaluate
    ev("""()=>{
      renderer.render=()=>{}
      window.check=(ok,what)=>{
        if(!ok) throw Error([what,unit?.special?.sku,x,z,lift,fork.target,cargo?.bill?.ref,instruction].join(' · '))
      }
      window.tick=n=>{for(let i=0;i<n;i++) stepFrame(1000/60,true);update()}
      window.stroke=(key=0,n=42)=>{handle(key);tick(n)}
      window.testDrive=(key,n)=>{
        if(key==='z') keys.add('shift')
        keys.add(key);tick(n);keys.clear();tick(50)
      }
      window.setup=({job,sku,career=false,own=false,offsetX=0}={})=>{
        launch(career,null,driverView,sku)
        if(career) {
          // Cette migration vérifie un ancien dépôt avec l'électrique classique.
          const legacy=captureCareer()
          delete legacy.yard
          launch(true,legacy)
          check(yard.current()==='base','Poste historique')
          shift.stockDay=shift.flowDay=2
          reservations.clear()
          updateClock()
          for(const m of [60,82]) {advanceClock(m*minuteMs-shift.elapsed);unload(5)}
        } else unload(5)
        if(job) check(cour.order(job).ok,'Démarrage '+job)
        const c=cour.state,t=yard.motion().trailer
        if(job==='transfert') {
          x=t.x-5;z=t.z;heading=0
        } else {
          Object.assign(c.traffic.l1,{s:29+15*Math.PI/2+23.25,docked:true,curtain:1,v:0,wait:42})
          cour.sync(c)
          x=62+offsetX;z=-36.4;heading=-Math.PI/2
        }
        const q=own?pallets.find(contratsCour.is):pallets.find(p=>p.active && p.bill?.number===1)
        check(q && (!sku || q.special?.sku===sku),'Marchandise '+sku)
        Object.assign(q,{x:x+2*Math.cos(heading),z:z+2*Math.sin(heading),a:heading})
        locateStock(q);pose(q);tick(1)
        window.unit=q
        stroke();stroke(1,210)
        check(cargo===q && lift===tiers[1]+clearance,'Prise au sol et levée')
        testDrive('z',400)
        check(!velocity && (job==='transfert' || overlaps(footprint(q),trafic.platform(c))),'Approche')
      }
    }""")
    # Même touche et même recul que le joueur. Les tuyaux ordinaires et TU1
    # ont la même géométrie, mais deux références et deux destinations.
    for job in [None, 'lateral']:
        for sku in [None, 'TU', 'BO', 'FU', 'CI', 'VI', 'MA', 'PD', 'SA']:
            ev('o=>setup(o)', dict(job=job, sku=sku))
            p.keyboard.press('Space')
            ev("""job=>{
              tick(45)
              const c=cour.state,j=c.job,q=unit
              check(!cargo && q.active && q.tier===1 && !q.loose && !q.shipped,'Dépose')
              check(!j.loaded && !j.ledger.length && j.phase===(job?'quai':'libre'),'Validation indue')
              const px=q.x,pz=q.z,before=z
              stroke(-1)
              check(lift===tiers[1] && fork.target===lift,'Plancher')
              testDrive('s',70)
              check(z>before+3 && !cargo && px===q.x && pz===q.z,'Retrait à vide')
              if(!job) {
                c.traffic.l1.wait=0
                cour.step(1/60)
                check(c.traffic.l1.brake && trafic.ready(c),'Départ avec une charge étrangère')
              }
              contratsCour.draw(c)
              check(document.querySelector('#cour-hud').textContent.includes(q.bill.ref),'Référence hors commande')
              testDrive('z',400);stroke()
              check(cargo===q && lift===tiers[1]+clearance,'Reprise à hauteur')
              // La palette double limite la vitesse à 0,75 m/s, même en marche arrière.
              testDrive('s',q.special?.sku==='PD'?760:168)
              check(z>before+3 && cargo===q,'Recul chargé')
              if(!job) {
                for(let i=0;i<180;i++) cour.step(1/60)
                check(!c.traffic.l1.docked,'Départ après reprise')
              }
            }""", job)
        print('Dépose et reprise de neuf marchandises OK', job or 'hors contrat')

    ev("""()=>{
      setup({career:true})
      stroke(1,145)
      check(lift===tiers[1]+clearance && cargo===unit,'Toit en charge')
      stroke(-1,180)
      check(cargo===unit && fork.carry && lift===tiers[1]+clearance,'Descente en mode Porter')
      stroke()
      check(!cargo && !cour.state.job.ledger.length && unit.tier===1,'Pose en carrière')
      openOrders()
      document.getElementById('show-contracts').click()
      document.querySelector('[data-contract-cour]').click()
      contratsCour.draw(cour.state)
      check(document.getElementById('cour-hud').hidden,'Bandeau en campagne')
      check(document.querySelector('.cour-conditions strong').textContent.includes(unit.bill.ref),'Alerte L1 sur la tablette')
      contratsCour.back()
      closeOrders()
      const s=captureCareer(),id=unit.id
      for(const legacy of [false,true]) {
        if(legacy) {
          s.base=s.lift=0
          s.pallets[id-1].tier=0
        }
        const parsed=parseCareer(JSON.stringify(s))
        check(parsed,'Sauvegarde illisible')
        launch(true,parsed);tick(4)
        const q=pallets[id-1],before=z
        check(lift===tiers[1] && q.tier===1 && q.active && !q.loose,'Reprise de carrière')
        testDrive('s',70)
        check(!cargo && z>before+3,'Retrait après reprise')
        testDrive('z',400);stroke()
        check(cargo===q,'Récupération après reprise')
      }
    }""")
    print('Toit, plancher, flèches et reprises de carrière 17.7.11 et 17.7.12 OK')
    ev("""()=>{
      setup({job:'lateral',own:true,offsetX:-1})
      const c=cour.state,t=trafic.slot(c),p=pallets.find(q=>q.active && q.bill?.number===1)
      // TU1 est décalée mais encore dans la tolérance du contrat. Le
      // recentrage sur le repère la ferait chevaucher une palette voisine.
      Object.assign(p,{x:t.x+1.8,z:t.z,a:t.a,tier:1})
      locateStock(p);pose(p)
      check(!overlaps(footprint(unit),footprint(p)),'Préparation du voisinage')
      stroke()
      check(cargo===unit && fork.carry && !c.job.loaded && c.job.phase==='quai' &&
        instruction.includes('occupé'),'Arrimage sur un emplacement occupé')
      p.x+=1;pose(p)
      stroke()
      check(!cargo && c.job.loaded && p.active && p.tier===1,'Arrimage sur une place libre')
      testDrive('s',140)
      for(let i=0;i<180;i++) cour.step(1/60)
      check(trafic.ready(c) && c.traffic.l1.brake,'Départ avec une palette voisine')
    }""")
    print('Contrôle de la place finale et maintien à quai après livraison de TU1 OK')
    for job in ['lateral', 'transfert']:
        ev("""job=>{
          setup({job,own:true})
          const c=cour.state,lateral=job==='lateral'
          stroke()
          check(!cargo && (lateral?c.job.loaded:c.job.phase==='route'),'Arrimage '+job)
          const t=yard.motion().trailer
          const a=lateral?trafic.slot(c):{x:t.x,z:t.z,a:t.heading+Math.PI/2}
          const b=rect(a.x,a.z,a.a,.7,lateral?1.26:.7)
          const inserted=()=>shapes(rect(x,z,heading)).blades.some(f=>overlaps(f,b))
          testDrive('s',60)
          check(!inserted(),'Retrait après arrimage')
          testDrive('z',230)
          check(inserted(),'Passages des lames')
          for(const k of [1,0]) {
            stroke(k,65)
            check(!cargo && !fork.carry && lift===tiers[1] && fork.target===lift,'Butée verticale')
          }
          testDrive('s',60)
          check(!inserted(),'Retrait après butée')
          stroke()
          testDrive('z',230)
          check(!inserted() && !cargo,'Butée horizontale en mode Porter')
        }""", job)
        print('Volumes arrimés, retrait et réinsertion OK', job)
    assert not errors, errors
    browser.close()
