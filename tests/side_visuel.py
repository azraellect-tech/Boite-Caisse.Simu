"""Visuels du Side Loader, calage, sens de la dépose et axes des six vantaux."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 640, 'height': 360}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    p.goto(url)
    assert not errors, errors
    p.evaluate("""()=>{
      const check=(v,name)=>{if(!v) throw Error(name)}
      const near=(a,b)=>Math.abs(a-b)<.0001
      renderer.render=()=>{}
      launch(false)
      const c=cour.state
      x=26;z=-21;c.rain=true
      const root=courVisuel.root,truck=root.getObjectByName('Side Loader')
      const at=(obj,a=0)=>obj.localToWorld(new THREE.Vector3(a,0,0))
      const sync=()=>{
        cour.sync(c)
        courVisuel.draw(c)
        root.updateMatrixWorld(true)
      }
      for(const b of importsYard.bays) {
        const {x,z,i,code}=b
        const box=root.getObjectByName('Conteneur '+code)
        const g=root.getObjectByName('Appui '+code)
        const slot=c.imports=importsYard.initial()
        sync()
        check(!truck.visible && !box.visible && !g.visible && cour.wet(x,z),'Emplacement vide '+code)
        const s=slot.slots[i]=importsYard.initial(true).slots[i]
        Object.assign(s,{id:0,status:'arrival',doors:[0,0]})
        const r=sideRoute.initial(i)
        const trip=slot.trip={i,r,p:0,back:false,blocked:false,phase:'in'}
        sync()
        check(!truck.visible && !box.visible,'Pas de caisse avant le portail')
        r.s=18+15*Math.PI/2+80-(x-3.20)-12+12*Math.PI/2+z+5.70+53-12
        for(const [phase,p] of [['pads',.2],['pads',.8],['lift',0],['lift',.18],['lift',.48],['lift',.75],['lift',1]]) {
          Object.assign(trip,{phase,p})
          sync()
          const pose=importsYard.scene(c)
          const b=pose.boxes[i],reference=at(box)
          check(truck.visible && box.visible && near(reference.x,b.x) && near(reference.y,b.y) &&
            near(reference.z,b.z),code+' · '+phase+' '+p)
          check(near(at(box,1).x,reference.x+1),'Portes vers le sud')
          for(const m of truck.getObjectByName('Remorque latérale').children)
            if(m.isInstancedMesh)
              check(m.instanceMatrix.array.every(Number.isFinite),'Transformations invalides sur le porte-conteneur')
        }
        check(near(at(box).x,x) && near(at(box).z,z) && near(at(box).y,0),code+' · dépose')
        slot.trip=null;s.status='yard'
        for(const door of [0,.15,.46,.91,1]) {
          s.doors=[door,1-door]
          sync()
          check(box.visible && !truck.visible && g.visible && !cour.wet(x,z),'À terre et à couvert')
          for(const k of [0,1]) {
            const leaf=box.getObjectByName(code+' · vantail '+(k?'droit':'gauche'))
            const d=importsYard.door(i,k,importsYard.scene(c).boxes[i].doors[k])
            const centre=at(leaf),end=at(leaf,d.w)
            check(near(centre.x,d.x) && near(centre.z,d.z) &&
              near(end.x,d.x+d.c*d.w) && near(end.z,d.z+d.s*d.w),'Axe de porte '+code)
          }
        }
      }
    }""")
    assert not errors, errors
    browser.close()
    print('Side Loader · gabarits 20 et 40 pieds, portage, dépose, six vantaux et abris OK')
