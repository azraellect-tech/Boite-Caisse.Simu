"""Gabarits de la cour, vantaux et concordance du plateau L1 avec le rendu."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 640, 'height': 360}, offline=True)
    url = 'http://quai.test/'
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.goto(url)
    assert not errors, errors
    page.evaluate("""()=>{
      renderer.render=()=>{}
      launch(false)
      unload(5)
      const check=(ok,name)=>{if(!ok) throw Error(name)}
      const near=(a,b)=>Math.abs(a-b)<1e-6
      const northward=-Math.PI/2
      function place(px,pz,angle,h) {
        x=px; z=pz; heading=angle
        lift=fork.base=h
        fork.carry=false
        velocity=omega=liftSpeed=0
      }
      // Avancer de 5,60 m depuis l'allée, puis vérifier que le retrait reste
      // possible, y compris au contact d'un montant ou d'un vantail.
      function enter() {
        const dx=.04*Math.cos(heading),dz=.04*Math.sin(heading)
        let n=0
        while(n<140 && move(dx,dz,0,1/30)) n++
        check(n>0 && move(-dx,-dz,0,1/30),'Recul bloqué à '+[x,z])
        return n===140
      }
      const c=cour.state
      // Les trois conteneurs ouverts d’une sauvegarde antérieure.
      c.imports=importsYard.initial(true)
      cour.step(1/60)
      c.gate=4.5
      c.owner=0
      for(const [name,px,pz,container] of [
        ['Est',17.15,-12.6,false],['Hall 02',78,-12.6,false],
        ['C01',27.5,-23.61,true],['C02',34.5,-23.61,true],['C03',41.5,-23.61,true]
      ]) {
        const angle=container?northward:0
        function approach(side,h=0) {
          place(container?px+side:px-4,container?pz+4:pz+side,angle,h)
          return enter()
        }
        const margin=(container?1.14:3.2)-.71
        for(const s of [-1,1]) {
          check(approach(s*(margin-.001)),name+' · passage avec 1 mm de marge')
          check(!approach(s*(margin+.001)),name+' · pénétration du montant')
          if(container) check(!approach(s*1.80),name+' · vantail traversé')
        }
        check(approach(0,tiers[1])===!container && !approach(0,tiers[2]),name+' · niveaux en approche')
        const t=rect(px,pz,angle)
        for(const load of [null,{u:2,v:0,angle:0}]) {
          const limit=(container?2.67:4.5)-(load?palletHeight+.12:.86)
          const high=h=>cour.high(shapes(t,load,0,0,h),h,false)
          check(!high(limit-.001) && high(limit+.001),name+' · hauteur limite en millimètres')
        }
        const safe=container?0:tiers[1]
        place(px,pz,angle,safe)
        handle(1)
        advanceLift(physicsStep)
        check(lift===safe && fork.target===safe,name+' · levée sous le linteau')
      }

      // Placer L1 exactement à son arrêt, avec son angle résiduel après le virage.
      place(62,-37,northward,0)
      check(cour.order('lateral').ok,'Démarrage du contrat L1')
      Object.assign(c.traffic.l1,{s:29+15*Math.PI/2+23.25,docked:true,curtain:1,v:0,wait:42})
      cour.sync(c)
      cour.step(1/60)
      update()
      draw()
      const bed=trafic.platform(c)
      const deck=trafic.root.getObjectByName('Semi à rideau · L1').getObjectByName('Plateau de chargement')
      const center=deck.getWorldPosition(new THREE.Vector3())
      const axis=deck.localToWorld(new THREE.Vector3(.5,0,0)).sub(center)
      check(near(center.x,bed.x) && near(center.z,bed.z) && near(center.y+deck.scale.y/2,ground+bed.y) &&
        near(axis.x,bed.w*bed.c) && near(axis.z,bed.w*bed.s) && near(deck.scale.z,2*bed.d),
        'Position, hauteur, angle ou dimensions du plateau L1')
      // Les deux premières poses reproduisent le plancher fantôme de 17.7.11.
      // Les deux autres imposent de suivre l'angle réel aux deux bouts de L1.
      for(const [px,pz,inserted] of [[62,-38.335,false],[67,-38.335,false],
                                      [67,-38.55,false],[58,-38.42,true]]) {
        place(px,pz,northward,tiers[1])
        const blades=shapes(rect(x,z,heading)).blades
        check(blades.every(b=>overlaps(b,bed)===inserted),'Pointes mal placées à '+[px,pz])
        handle(-1)
        for(let i=0;i<180;i++) stepFrame(1000/60)
        check(lift===(inserted?tiers[1]:0) && move(0,.01,0,physicsStep),'Contact avec L1 à '+[px,pz])
      }
    }""")
    assert not errors, errors
    browser.close()
    print('Gabarit des deux portes, trois conteneurs, six vantaux et repère du plateau L1 OK')
