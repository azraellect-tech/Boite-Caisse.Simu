"""Vérifier l’écran 3D de la scanette avec les vrais gestes de l’atelier."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1440, 'height': 850}, offline=True)
    url = 'http://quai.test/'
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    page.goto(url)
    ev = page.evaluate
    ev("""()=>{
      renderer.render=()=>{}
      launch(false,null,driverView,null,{field:1})
      window.check=(ok,what)=>{if(!ok) throw Error(what)}
      window.useReader=()=>viewport.dispatchEvent(new MouseEvent('mousedown',{button:2,bubbles:true,cancelable:true}))
      window.display=()=>{
        update()
        walking.prepare(canvas.clientWidth/canvas.clientHeight)
        return showScannerScreen.panel
      }
      const screen=display()
      check(screen.layers.mask===1 && screen.userData.label.startsWith('scan|ready'),'Lecteur en suivi')
      walking.state.first=true
      check(display()===screen && screen.layers.mask===2 && screen.parent===operatorHands.view.tool,'Même écran en vue subjective')
      const version=screen.material.map.version
      display()
      check(screen.material.map.version===version,'Aucune réécriture sans changement')
      floorWork.input('r')
      check(display().userData.label.startsWith('inspect|ready'),'R pour inspecter')
      floorWork.input('r')
      useReader()
      floorWork.step(.34)
      check(display().userData.label.startsWith('scan|busy|50|'),'Lecture à mi-course')
      walking.state.x+=.22
      floorWork.step(.5)
      walking.state.x-=.22
      check(display().userData.label.startsWith('scan|ready') && !floorWork.training.done.length,'Aucun reçu en cas d’annulation')
      useReader()
      floorWork.step(1)
      check(display().userData.label.startsWith('scan|accepted|0|L001|E01|180 / 180|740'),'Référence, destination et masse')
      check(floorWork.training.done.join()==='scan','Validation unique')
      window.report=controlDesk.report('scan-1-1')
    }""")
    for w,h in [(1440,850),(1280,720),(1024,600),(800,450)]:
        page.set_viewport_size({'width':w,'height':h})
        assert ev("""()=>{
          const panel=display(),bounds=canvas.getBoundingClientRect()
          walking.camera.updateMatrixWorld()
          panel.updateWorldMatrix(true,false)
          const report=document.getElementById('field-report').getBoundingClientRect()
          const deck=document.getElementById('field-deck').getBoundingClientRect()
          const corners=panel.geometry.attributes.position
          for(let i=0;i<corners.count;i++){
            const p=new THREE.Vector3().fromBufferAttribute(corners,i).applyMatrix4(panel.matrixWorld).project(walking.camera)
            const x=bounds.left+(1+p.x)*bounds.width/2,y=bounds.top+(1-p.y)*bounds.height/2
            if(Math.abs(p.x)>1 || Math.abs(p.y)>1 || x>report.left && y<report.bottom || x>deck.left && y>deck.top)
              return false
          }
          return true
        }"""), (w,h)
    page.keyboard.press('i')
    ev("""()=>{
      check(display().userData.label.startsWith('inspect|ready'),'Retour au geste suivant du parcours')
      useReader()
      floorWork.step(2)
      check(display().userData.label.startsWith('inspect|accepted|0|L001||180 / 180'),'État après inspection')
      floorWork.equip(false,'film')
      check(!display().visible,'Aucun écran sur le rouleau')
      floorWork.equip(false,'scanner')
      check(display().userData.label.startsWith('scan|ready'),'Aucun ancien reçu après changement d’outil')
      // Only a validated host result should light the visitor's screen.
      const packet={...floorWork.wire(true),training:{n:1,done:['scan']},result:{serial:1,msg:'',report:window.report}}
      check(floorWork.acceptable(packet),'Réponse LAN')
      const bad=structuredClone(packet)
      bad.result.report.screen.destination=5
      check(!floorWork.acceptable(bad),'Refus des données invalides')
      lanRole='guest'
      floorWork.sync(packet,false)
      check(display().userData.label.startsWith('scan|accepted|0|L001|E01|180 / 180|740'),'Confirmation personnelle de l’invité')
      floorWork.input('i')
      check(display().userData.label.startsWith('inspect|ready'),'Mode suivant de l’invité')
      packet.result.serial++
      floorWork.sync(packet,false)
      assignShipment(pallets[0],shipment(2,masses[0],false))
      check(!display().userData.label.includes('accepted'),'Aucun reçu périmé sur le même support')
      walking.state.x-=4
      check(display().userData.label.startsWith('scan|idle'),'Aucune cible')
      lanRole=''
      launch(false,null,driverView,null,5)
      for(let i=0;i<3;i++) {
        const q=handling.unit(i),ref=handling.ref(i)
        const actor={x:q.x,z:q.z+1.48,yaw:-Math.PI/2,face:-Math.PI/2,pitch:q.tier?.59:0,
          first:true,view:driverView,tool:'scanner'}
        if(!walking.active) walking.restore(actor)
        Object.assign(walking.state,actor)
        display()
        useReader()
        floorWork.step(1)
        const panel=display()
        check(panel.layers.mask===2 && panel.userData.label.startsWith('scan|accepted|0|'+ref+'|'),
          'Maintien du reçu lors de l’inventaire '+ref+' · '+panel.userData.label)
      }
      check(shift.exercise.done && shift.exercise.scans===7,'Inventaire complet')
    }""")
    assert not errors, errors
    browser.close()
    print('Scanette, progression, réception LAN, annulation et changement de colis vérifiés.')
