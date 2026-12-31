"""Names follow visible remote helmets in the walking and driving cameras."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1120, 'height': 660}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(e.stack))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    p.goto(url)
    assert not errors, errors
    elapsed = p.evaluate("""()=>{
      launch(false)
      lanRole='host'
      const names=['Charly','Cassandre','Robin','Sam']
      lanLobby.name=i=>names[i]
      const all=[1,2,3],at=i=>walking.remoteAt(i)
      const pos=(x,z,yaw=0)=>({x,z,yaw,face:yaw,pitch:-.115,first:true,view:driverView})
      const check=(ok,msg)=>{if(!ok) throw Error(msg)}
      const frame=()=>{
        walking.prepare(viewport.clientWidth/viewport.clientHeight)
        const camera=walking.active?walking.camera:driver
        camera.updateWorldMatrix(true,false)
        all.forEach(i=>walking.helmet(i)?.updateWorldMatrix(true,false))
        drawLanTag(camera)
        return camera
      }
      ;({x,z,heading}=yard.home())
      walking.restore(pos(-5,3))
      forGuestSlots(i=>{
        lanPeer=lanOther={...readLanTruck(),...yard.home(yard.current(i),i)}
        paintLanTruck(lanPeer)
        uniforms.receive(uniforms.pack(uniforms.outfit([0,1,7,0][i],i===3,i%2)))
        walking.restore(pos(-1+(i===2?.7:0),3+1.86*(i-2),Math.PI),true)
      })
      const camera=frame()
      const bounds=viewport.getBoundingClientRect()
      check(lanTags[0].hidden,'Étiquette sur soi')
      for(const i of all) {
        const tag=lanTags[i],r=tag.getBoundingClientRect()
        const helmet=walking.helmet(i)
        const top=new THREE.Vector3(0,helmet.geometry.boundingBox.max.y,0).applyMatrix4(helmet.matrixWorld).project(camera)
        check(!tag.hidden && tag.textContent===names[i],'Pseudo J'+(i+1))
        check(Math.abs(r.left+r.width/2-bounds.left-(top.x+1)*bounds.width/2)<2,'Axe du casque')
        check(r.bottom<bounds.top+(1-top.y)*bounds.height/2 && r.height<29,'Hauteur de l’étiquette')
      }
      const t=performance.now()
      for(let n=0;n<200;n++) drawLanTag(camera)
      const ms=(performance.now()-t)/200
      Object.assign(at(1),pos(-7,3))
      Object.assign(at(2),pos(21,3))
      names[3]='<Robin>'
      frame()
      check(lanTags[1].hidden && lanTags[2].hidden,'Dos et distance')
      check(!lanTags[3].hidden && lanTags[3].textContent===names[3] && !lanTags[3].children.length,'Texte brut')
      Object.assign(at(1),pos(2,3))
      Object.assign(at(2),pos(-1,3))
      frame()
      check(lanTags[1].hidden && !lanTags[2].hidden,'Deux joueurs alignés')
      Object.assign(walking.state,pos(-14,17))
      Object.assign(at(2),pos(-10,17))
      frame()
      check(lanTags[2].hidden,'Cloison du garage')
      Object.assign(walking.state,pos(-14,18.75))
      Object.assign(at(2),pos(-10,18.75))
      frame()
      check(!lanTags[2].hidden,'Porte du personnel')
      const sight=(u,v)=>passages.visibleHead({x:u,y:1.62,z:depotPlan.gateZ},
        {x:v,y:1.62,z:depotPlan.gateZ},2)
      cour.state.gate=0
      check(!sight(14,20),'Rideau fermé')
      cour.state.gate=depotPlan.gateHeight
      check(sight(14,20),'Rideau ouvert')
      const point=passages.exit(0)
      Object.assign(walking.state,point)
      walking.toggle()
      for(let i=0;i<200;i++)walking.step(physicsStep)
      check(!walking.active,'Montée à bord')
      x=-5;z=3;heading=0
      Object.assign(at(2),pos(-1,3))
      driver.position.set(0,1.705,0)
      driver.rotation.set(-.12,-Math.PI/2,0,'YXZ')
      driver.aspect=bounds.width/bounds.height
      driver.updateProjectionMatrix()
      update()
      frame()
      check(!lanTags[2].hidden && lanTags[2].textContent===names[2],'Vue conducteur')
      Object.assign(at(1),pos(-1,4.7))
      frame()
      check(lanTags[1].hidden,'Montant du mât')
      lanWithPeer(2,()=>{
        walking.syncRemote(2,lanOther)
        Object.assign(lanOther,{x:1,z:3,heading:Math.PI})
        paintLanTruck(lanOther)
      })
      frame()
      check(!lanTags[2].hidden && lanTags[2].textContent===names[2],'Deux conducteurs')
      lanWithPeer(2,()=>{walking.disconnect();removeLanTruck();lanPeer=lanOther=null})
      frame()
      check(lanTags[2].hidden,'Déconnexion')
      return ms
    }""")
    assert not errors, errors
    print(f'Étiquettes à pied et en cabine, alignement, distance, occlusion et déconnexion OK · {elapsed:.3f} ms/appel JS')
    browser.close()
