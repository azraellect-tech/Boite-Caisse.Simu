"""R20 en carrière · deux palettes dans la même demi-travée d’A04."""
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
    page.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    page.goto(url)
    assert not errors, errors
    page.evaluate("""()=>{
      renderer.render=()=>{}
      launch(true)
      const check=(v,msg)=>{
        if(!v) throw Error(msg+' '+JSON.stringify([instruction,x,z,lift,yard.out,cargo?.id,
          pallets.filter(p=>p.active).map(p=>[p.bill.ref,p.x,p.z,p.tier,p.bay?.id,p.wear,!!p.loose])]))
      }
      const run=n=>{for(let i=0;i<n;i++) simulate(physicsStep)}
      const press=(step,n=150)=>{handle(step,false);run(n)}
      const drive=(k,goal)=>{
        keys.add(k);keys.add('shift')
        for(let i=0;i<1200 && !goal();i++) run(1)
        keys.clear();run(90)
        check(goal(),'Approche inaccessible')
      }
      // Crédit de test uniquement pour l’achat des trois engins du parcours.
      const account=statement
      statement=day=>({...account(day),cash:10000})
      check(buySupplies([2,0,0,0,0,0,0]),'Commande')
      advanceClock(transit);unload(5)
      const loads=pallets.filter(p=>p.active)
      check(loads.length===2,'Deux palettes reçues')
      const places=storageCapacity()
      for(const id of ['gerbeur','base','retract']) check(yard.action(id,'buy').ok,'Achat '+id)
      statement=account
      check(storageCapacity()===places+24,'Extension des 6 travées de A')
      walking.toggle();run(160)
      const truck=yard.position('retract')
      const door=offset(rect(truck.x,truck.z,truck.heading),-.055,-1.2)
      Object.assign(walking.state,{x:door.x,z:door.z})
      walking.toggle();run(190)
      check(yard.current()==='retract' && !walking.active,'Montée à bord du R20')

      const bay=bays.find(b=>b.id==='A04')
      const [rear,front]=loads
      const centre=bay.x-.85
      function store(p,deep) {
        // Préparer au sol dans l’axe, puis exécuter la manœuvre complète.
        x=centre;z=bay.z+7;heading=-Math.PI/2
        Object.assign(p,{x,z:z-2,a:heading})
        locateStock(p)
        press(0)
        check(cargo===p,'Prise au sol')
        for(let i=0;i<3;i++) press(1,430)
        check(lift===tiers[3]+clearance,'Montée au troisième étage')
        drive('z',()=>z<=bay.z+2.28)
        if(deep) press(2)
        press(0)
        check(!cargo && p.tier===3 && p.bay===bay && !p.loose && !p.wear,'Dépose en A04')
        if(deep) {
          press(2)
          drive('s',()=>z>=bay.z+6.9)
          for(let i=0;i<3;i++) press(-1,360)
          check(!lift && !yard.out,'Retour au sol')
        }
      }
      store(rear,true)
      store(front,false)
      const pose=()=>loads.map(p=>[p.bill.ref,p.x,p.z,p.tier,bayLabel(p)])
      const snapshot=JSON.stringify(pose())
      check(bayLabel(rear)==='A04 · fond' && bayLabel(front)==='A04 · avant' &&
        Math.abs(rear.x-front.x)<.001 && front.z-rear.z>palletWidth,'Deux rangs distincts')
      function resume() {
        saveCareer()
        const data=parseCareer(savedText)
        check(data && validCareer(data) && !storageIssue,'Sauvegarde en hauteur')
        launch(true,data)
        run(30)
        check(yard.current()==='retract' && lift===tiers[3] && stockCount()===2 &&
          JSON.stringify(pose())===snapshot,'Reprise des deux rangs')
      }
      resume()
      press(2)
      check(yard.out>0 && yard.out<1 && yard.wire().pausedReach &&
        JSON.stringify(pose())===snapshot,'Le tablier doit buter sur la palette avant')
      const stop=yard.out
      resume()
      check(yard.out===stop && yard.wire().pausedReach,'Mât interrompu après reprise')
      press(2)
      check(!yard.out && !yard.busy,'Retrait du mât')
      press(0)
      check(cargo===front && rear.tier===3 && !rear.wear,'Prise de la palette avant uniquement')
    }""")
    assert not errors, errors
    browser.close()
    print('R20 · double profondeur, sauvegarde, arrêt du déport et reprise de la palette avant OK')
