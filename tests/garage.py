"""Plan 17.6 · garage, passage sud, fermeture est et agrandissements nord."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    p.goto(url)
    assert not errors, errors
    p.evaluate("""()=>{
      renderer.render=()=>{}
      launch(false)
      unload(5)
      const check=(ok,name)=>{if(!ok) throw Error(name)}
      const {axis,left,right,bottom,gateZ,gateWidth,gateHeight}=depotPlan
      check(Math.abs((bottom-south)*(right-left)-296)<1e-6,'Surface du garage')
      for(const id of ['diesel','pince']) {
        const {x,z,heading}=depotPlan.slot(id)
        const box=fleetChassis(rect(x,z,heading),id)
        check(!outside(box) && box.x-box.w>left+.2,'Mur ouest du garage · '+id)
        const old={depotLayout:2,yard:{active:[id,'base'],parked:[{id,x:-10.66,z,heading}]},
          x:-10.66,z,heading}
        migrateDepot(old)
        check(old.x===x && old.yard.parked[0].x===x,'Migration de la place · '+id)
      }
      const frame=scene.getObjectByName('Accès cour · porte est')
      check(frame && gateWidth===6.4 && gateHeight===4.5,'Porte est')
      check(outside(rect(sideWall-.5,gateZ,0,.4,.4)) &&
        !passages.path({x:sideWall-1,z:gateZ},{x:sideWall+.2,z:gateZ}),'Cour fermée')
      // Depuis le passage, une seule face doit border chaque côté de la baie,
      // même à la hauteur des bandeaux et dans l'épaisseur du bardage.
      function posts(name,parent,cx,cz,alongX,half,heights,depths) {
        for(const sign of [-1,1]) {
          const dir=alongX?new THREE.Vector3(sign,0,0):new THREE.Vector3(0,0,sign)
          const ray=new THREE.Raycaster(new THREE.Vector3(),dir,0,half+.001)
          for(const y of heights) for(const d of depths) {
            ray.ray.origin.set(cx+(alongX?0:d),y,cz+(alongX?d:0))
            const hits=ray.intersectObject(hall)
            check(hits.length===1 && hits[0].object.parent===parent &&
              Math.abs(hits[0].distance-half)<.0001,'Montant '+name+' '+[sign,y,d,hits.length])
          }
        }
      }
      draw() // Positionne le mur sud comme dans le jeu.
      garageVisuals.opening({...cour.state,gate:gateHeight},0)
      hall.updateMatrixWorld(true)
      posts('est',frame,sideWall,gateZ,false,gateWidth/2,[.64,1.26,2.61,4.23],[-.109,-.013,.044,.186,.309])
      const room=hall.getObjectByName('Garage sud'),passage=18.75
      posts('garage',room,axis,south+.09,true,3.2,
        [.14,.59,1.21,1.28,1.77,4.65,6.58],[-.156,-.121,-.044,.027,.093,.117,.157])
      // La pointeuse doit être visible et accessible depuis la passerelle,
      // sans empiéter sur le passage ni fonctionner à travers le mur.
      const reader=room.getObjectByName('Pointeuse · Garage sud')
      const screen=reader.getObjectByName('Afficheur de pointage')
      const aim=screen.getWorldPosition(new THREE.Vector3())
      const bounds=new THREE.Box3().setFromObject(reader)
      check(bounds.max.z<passage-depotPlan.staffHalf && bounds.min.y>1.13 &&
        bounds.max.x<left-.2,'Encombrement de la pointeuse')
      check(!depotPlan.nearClock({x:left+.6,z:passage}) &&
        !depotPlan.nearClock({x:left-3,z:passage}), 'Pointage hors zone')
      for(const depth of [.35,1.1,1.6]) {
        const x=left-depth
        check(passages.free(x,passage) && depotPlan.nearClock({x,z:passage}), 'Accès pointeuse '+depth)
        const eyes=new THREE.Vector3(x,1.64,passage)
        const sight=new THREE.Raycaster(eyes,aim.clone().sub(eyes).normalize(),0,2)
        check(sight.intersectObject(room)[0]?.object===screen,'Lecteur masqué '+depth)
      }
      // Deux rangs de deux caristes de 56 cm de diamètre tiennent dans la zone.
      for(const depth of [.5,1.15]) for(const side of [-.32,.32]) {
        const x=left-depth,z=passage+side
        check(passages.free(x,z) && depotPlan.nearClock({x,z}),'Pointage à quatre')
      }
      const lcd=screen.material.map
      const revision=lcd.version
      garageVisuals.opening(cour.state,0)
      check(lcd.version===revision,'Actualisation inutile de la pointeuse')
      // Vantail fermé, à mi-course, puis escamoté dans le mur, dans les deux sens.
      function staff(dt,blocked) {
        garageVisuals.opening(cour.state,dt)
        hall.updateMatrixWorld(true)
        for(const s of [-1,1]) {
          const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(-s,0,0),0,.8)
          function across(d,y) {
            ray.ray.origin.set(left-.1+s*.4,y,passage+d)
            return ray.intersectObject(room)[0]
          }
          for(const side of [-1,1]) {
            check(!!across(.41*side,1.55)===blocked.includes(side),'Porte du personnel '+[s,side,dt])
            check(across(.728*side,2.54),'Jour au-dessus du montant '+side)
          }
          for(const d of [1.01,1.65]) for(const y of [.9,1.55]) {
            const wallFace=s>0 && y<1.1?.267:.30 // Plinthe intérieure de 33 mm.
            check(Math.abs(across(d,y)?.distance-wallFace)<.0001,'Vantail en saillie '+[s,d,y])
          }
        }
      }
      staff(0,[-1,1])
      walking.restore({x:left+1,z:passage,yaw:0,face:0,pitch:0,first:true,view:driverView})
      staff(.135,[1])
      staff(1,[])
      posts('personnel',room,left-.1,passage,false,.705,
        [.14,.58,1.08,1.25,1.72,2.39],[-.145,-.081,-.02,.047,.108,.124,.147])
      // Les trois lisses de la passerelle arrivent au sabot sans ressortir
      // dans le passage ni traverser le montant jusqu'au côté garage.
      const park=scene.getObjectByName('Cour extérieure')
      park.updateMatrixWorld(true)
      for(const sign of [-1,1]) {
        const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,0,sign),0,.81)
        for(const y of [.137,.572,1.068]) {
          ray.ray.origin.set(left-.265,y,passage)
          const end=ray.intersectObject(park)[0]
          check(end && end.distance>=.705,'Raccord de la lisse '+[sign,y])
          ray.ray.origin.x=left-.1
          check(!ray.intersectObject(park).length,'Lisse dans le montant '+[sign,y])
        }
      }
      walking.reset()
      staff(.135,[1])
      staff(1,[-1,1])
      for(const px of [left-2,right+2,-9.5,0]) {
        check(outside(rect(px,south,Math.PI/4,.3,.2)),'Mur sud à '+px)
        check(!passages.path({x:px,z:south-1},{x:px,z:south+1}),'Traversée du mur à pied')
      }
      for(const px of [left,right]) {
        check(outside(rect(px,20,Math.PI/4,.3,.2)),'Flanc du garage')
        check(!passages.path({x:axis,z:19.8},{x:px,z:19.8}),'Sortie latérale')
      }
      check(!passages.free(10,18) && !passages.free(-14,18),'Hors du garage')
      check(passages.path({x:axis,z:6},{x:axis,z:18}),'Marche dans l’allée')
      check(!outside(rect(axis,8,Math.PI/2,2.4,.78)) &&
        outside(rect(axis,bottom-1,Math.PI/2,1.1,.78)),'Ouverture et fond')
      for(const n of [2,3,4,2]) {
        syncWarehouse(n)
        check(north===4-n*12 && warehouseSouth()===8 && baseExits.every(d=>d.frame.z===north),'Murs et quais')
        check(world.bodies.includes(garageConcrete),'Dalle du garage retirée')
        check(outside(rect(0,north,0,.4,.4)) && !outside(rect(0,north+6,0,.4,.4)),'Limite nord')
        x=axis; z=4; heading=Math.PI/2
        for(const sign of [1,-1]) for(let i=0;i<240;i++)
          check(move(0,sign*.05,0,1/60),'Franchissement du seuil · '+n+' rangées')
        wide=1
        update()
        draw()
        camera.updateMatrixWorld()
        for(const [px,pz] of [[left,bottom],[right,bottom],[-sideWall,north],[sideWall,north],
          [-sideWall,south],[sideWall,south]]) {
          const pt=new THREE.Vector3(px,0,pz).project(camera)
          check([pt.x,pt.y,pt.z].every(v=>Math.abs(v)<1),'Vue générale rognée '+px+' / '+pz)
        }
      }
      launch(true)
      x=axis; z=16
      const data=captureCareer()
      check(parseCareer(JSON.stringify(data))?.z===16,'Reprise dans le garage')
      for(const [px,pz] of [[-13,16],[6,16],[axis,29],[0,-25],[103,gateZ],[18,-2.5]]) {
        const bad={...data,x:px,z:pz}
        check(!parseCareer(JSON.stringify(bad)),'Position hors du dépôt acceptée')
      }
      const sample={purchases:[{id:'annex'}],x:-7,z:10,cargo:{id:1},
        fleet:{guest:{x:1,z:16,pedestrian:{x:2,z:17}}},
        yard:{parked:[{x:0,z:16}],trailer:{x:5,z:18}},
        pallets:[{id:1,z:11},{id:2,z:14,loose:{body:[[0,1,14]],carton:[[0,1,14]]}}],
        exits:[{id:'E01',load:3,startZ:-31},{id:'E02',load:4,startZ:-30},{id:'E03',load:5,startZ:0}]}
      const across={purchases:sample.purchases,x:10,z:7.45,heading:Math.PI/2,pallets:[],exits:[]}
      migrateDepot(across)
      check(across.z< -32 && across.z> -40,'Ancien chariot à cheval sur le mur')
      migrateDepot(sample)
      check(sample.exits.map(d=>d.startZ).join(',')==='-43,-42,0','Tapis et quai latéral')
      check(sample.pallets[0].z-sample.z===1 && sample.pallets[1].loose.carton[0][2]===storageRows[3].z &&
        sample.fleet.guest.z===sample.yard.parked[0].z && sample.fleet.guest.pedestrian.z< -32 &&
        sample.yard.trailer.z< -32,'Ancienne annexe et positions LAN')
    }""")
    assert not errors, errors
    print('Garage · plan, franchissements, montants est/garage/personnel, pointeuse, vantail, caméra, extensions et reprise OK')
    browser.close()
