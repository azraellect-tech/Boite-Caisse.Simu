"""Passage sous la porte est en mouvement, gabarits et priorité LAN."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 800, 'height': 480}, offline=True)
    url = 'http://quai.test/'
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.goto(url)
    assert not errors, errors
    page.evaluate("""()=>{
      renderer.render=()=>{}
      const {gateZ,gateHeight}=depotPlan
      const check=(ok,name)=>{if(!ok) throw Error(name)}
      const tick=n=>{for(let i=0;i<n;i++) cour.step(physicsStep)}
      const run=n=>{for(let i=0;i<n;i++) simulate(physicsStep)}
      function start(dir,loaded=false,closing=false) {
        launch(false)
        unload(5)
        x=sideWall-dir*3.6
        z=gateZ
        const c=cour.state
        if(closing) {
          c.gate=gateHeight
          heading=Math.PI/2
          for(let i=0;i<120 && c.gate>2.9;i++) tick(1)
        }
        heading=dir>0?0:Math.PI
        if(loaded) {
          Object.assign(pallets[0],{x:x+dir*1.84,z,a:heading})
          handle(0,false);run(150)
          check(cargo===pallets[0] && lift===fork.target,'Prise de la palette')
        }
        return c
      }
      function roll(dir,steps=180) {
        for(let i=0;i<steps;i++) if(!move(dir*.04,0,0,physicsStep)) return false
        return true
      }
      // Le joint du premier panneau décrit une courbe près du plafond.
      // Mesurer le bas du maillage dans les deux sens, linteau compris.
      const door=scene.getObjectByName('Accès cour · porte est')
      const panel=door.children.find(o=>o.children.some(m=>m.isInstancedMesh))
      const travel=[0,.5,1.45,2,2.1,2.9,3.8,4,4.35,gateHeight]
      const preview=start(1)
      const bar=scene.children.find(o=>o.userData.stop && o.position.x===sideWall)
      const signal=go=>{
        const lamps=bar.children.filter(o=>o!==bar.userData.stop)
        check(bar.userData.stop.visible===!go && lamps.length===2 &&
          lamps.every(o=>o.material.color.getHex()===(go?0x42ff98:0xff391e)),'Signalisation du seuil')
      }
      const solid=world.bodies.find(b=>b.position.x===sideWall && b.position.z===gateZ &&
        b.shapes[0]?.halfExtents?.y===gateHeight/2)
      check(solid,'Tablier physique introuvable')
      for(const h of [...travel,...travel.slice().reverse()]) {
        preview.gate=h
        garageVisuals.opening(preview,0)
        cour.syncPhysics()
        door.updateWorldMatrix(true,true)
        const bottom=new THREE.Box3().setFromObject(panel,true).min.y
        const gap=Math.min(gateHeight,bottom)
        check(Math.abs(gap-depotPlan.gateClearance(h))<=(h===0?.000501:.000001),'Écart du joint à '+h)
        check(Math.abs(solid.position.y-gateHeight/2-depotPlan.gateClearance(h))<1e-6,'Collision physique à '+h)
        signal(gap>=2.32)
        check(cour.hint({x,z}).includes('Passage libre')===(gap>=2.32),'Consigne à '+h)
      }
      // La commande de secours applique le même seuil malgré sa course plus lente.
      const manual=start(1)
      manual.fault=manual.manual=true
      tick(260)
      check(manual.gate>2.9 && manual.gate<3 && roll(1),'Franchissement en ouverture manuelle')
      const train=start(1)
      train.gate=2.9
      const trailer=phase=>({...rect(sideWall,gateZ,0,1.9,.97),
        gateTop:yard.trailerTop({job:{kind:'transfert',phase}})})
      check(!cour.blocked(trailer('quai')) && cour.blocked(trailer('route')),'Navette vide puis chargée')
      train.gate=gateHeight
      const rider=shapes(rect(sideWall,gateZ,0),{u:1.84,v:0,angle:0},0,0,1.90)
      check(!cour.high(rider,1.90,false) && cour.high(rider,1.90,false,1.75),'Colis sur chariot porté')
      const partial=start(1,true)
      partial.gate=2.9
      check(roll(1,45),'Approche sous le tablier')
      const low=lift
      handle(1,false)
      advanceLift(physicsStep)
      check(lift===low && fork.target===low,'Levée à travers le tablier')
      // Figer la course à une hauteur intermédiaire pour isoler la collision
      // du seul tablier. La porte reprend sa course une fois le seuil occupé.
      for(const dir of [1,-1]) for(const loaded of [false,true]) for(const closing of [false,true]) {
        const c=start(dir,loaded,closing)
        if(!closing) for(let i=0;i<120 && c.gate<2.9;i++) tick(1)
        alignForks()
        const mastTop=new THREE.Box3().setFromObject(mastFrame,true).max.y
        const label=[dir,loaded,closing?'fermeture':'ouverture','porte',c.gate,'mât',mastTop].join(' ')
        check(mastTop>2 && mastTop<c.gate && c.gate<gateHeight,'Gabarit du cas '+label)
        check(roll(dir,90),'Arrêt injustifié avant le seuil '+label+' à x='+x)
        check(Math.abs(x-sideWall)<.001,'Seuil non atteint')
        const before=c.gate
        tick(1)
        check(c.gate>before,'Le tablier doit remonter au passage du chariot')
        check(roll(dir,90) && dir*(x-sideWall)>3 && !!cargo===loaded,'Sortie '+label)
      }
      for(const dir of [1,-1]) {
        const c=start(dir)
        c.gate=2
        check(!roll(dir) && dir*(x-sideWall)<0,'Le mât traverse le tablier bas')
        check(shapes(rect(x,z,heading)).blades.every(b=>dir*(b.x-sideWall)>0) &&
          dir*(x-sideWall)+pivotX<0,'Les lames basses doivent passer avant le mât')
        c.gate=2.9
        check(roll(dir),'Reprise après ouverture partielle')
      }
      // Rejouer aussi la conduite et la course du tablier en parallèle.
      // Le mât doit franchir le plan de la porte avant la butée haute.
      for(const loaded of [false,true]) {
        const c=start(1,loaded)
        tick(48)
        velocity=3.4
        keys.add('z')
        let crossedAt
        for(let i=0;i<260 && x<sideWall+3;i++) {
          tick(1);run(1)
          check(velocity>0,'Arrêt parasite en roulant sous la porte')
          if(x+pivotX>=sideWall && !crossedAt) crossedAt=c.gate
        }
        keys.clear()
        check(crossedAt<gateHeight && x>=sideWall+3 && !!cargo===loaded,'Franchissement en marche')
      }
      for(const level of [1,2]) {
        const c=start(1,true)
        for(let i=0;i<level;i++) {handle(1,false);run(450)}
        check(cargo && lift===tiers[level]+clearance,'Montée à vide ou incomplète')
        c.gate=2.9
        check(!roll(1) && x<sideWall,'Charge élevée sous un tablier trop bas')
        c.gate=gateHeight
        check(roll(1)===(level===1),'Gabarit sous le linteau au niveau '+level)
      }
      const laneZ=gateZ+2.35
      const walk=(dir,guest=false)=>passages.path({x:sideWall-dir,z:laneZ},{x:sideWall+dir,z:laneZ},guest)
      const c=start(1)
      x=6
      // Le cylindre du piéton debout mesure 1,80 m au-dessus de la dalle.
      c.gate=1.45
      check(!walk(1) && !walk(-1),'Piéton sous un tablier trop bas')
      c.gate=2.1
      check(walk(1) && walk(-1),'Passage à pied avant ouverture complète')
      walking.restore({x:sideWall,z:laneZ,yaw:Math.PI/2,face:0,pitch:0,first:true,view:driverView})
      check(walking.state?.x===sideWall,'Piéton déplacé hors du seuil')
      tick(360)
      check(walking.active && c.gate===gateHeight,'Fermeture sur un piéton')
      walking.reset()
      Object.assign(pallets[0],{x:sideWall,z:gateZ,a:0})
      tick(360)
      check(c.gate===gateHeight,'Fermeture sur une palette au sol')
      pallets[0].x=0
      tick(360)
      check(!c.gate,'Fermeture après dégagement complet')

      // L’invité attend côté cour pendant le croisement du pilote vers E02.
      x=sideWall-3.6;heading=Math.PI/2
      lanPeer={...readLanTruck(),x:sideWall+5,heading:Math.PI}
      tick(120)
      check(!c.gate,'Priorité de la traversée parallèle E02')
      x=6
      tick(100)
      check(c.owner===1 && c.gate>2.9 && c.gate<gateHeight,'Réservation de l’invité')
      garageVisuals.opening(c,0)
      signal(false)
      x=sideWall-3.6;heading=0
      check(!roll(1) && !walk(1) && walk(-1,true),'Respect de la priorité LAN en ouverture')
      tick(120)
      check(c.owner===1 && !roll(1),'Passage anticipé malgré la réservation')
      lanPeer=null
      tick(1)
      check(c.owner===0 && roll(1),'Passage après libération par l’invité')
    }""")
    assert not errors, errors
    browser.close()
    print('Porte mobile · joint, huit traversées, conduite, gabarits, piéton, sécurité et priorité LAN OK')
