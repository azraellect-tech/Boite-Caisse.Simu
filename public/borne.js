// Charger and diesel pump. Coordinates in metres. Each screen is redrawn when its
// displayed values change. Chassis, socket and connector each use one mesh.
const chargeVisual=(()=>{
  const V=THREE.Vector3,pi=Math.PI
  const navy=0x203747,dark=0x101e29,black=0x12191e,grey=0x536e7b,alloy=0xadbec3
  const ivory=0xe7eeea,teal=0x087470,green=0x32d4b8,gold=0xffac20,copper=0xd68237
  const shapes=new Map()
  let surface,station,electric,diesel,brokenEnd
  let elapsed=1,bursts=[]
  // Powder-coated steel and moulded grip. A fine, shared grain avoids seams
  // between the bent panels, unlike the large warehouse sheet-metal texture.
  function coating() {
    if(surface) return surface
    let seed=4707
    const n=96,grain=new Uint8Array(n*n*4)
    for(let i=0;i<grain.length;i+=4) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      grain[i]=grain[i+1]=grain[i+2]=230+(seed>>>28)
      grain[i+3]=255
    }
    const map=new THREE.DataTexture(grain,n,n)
    map.wrapS=map.wrapT=THREE.RepeatWrapping
    map.magFilter=THREE.LinearFilter
    map.minFilter=THREE.LinearMipmapLinearFilter
    map.generateMipmaps=true
    map.needsUpdate=true
    surface=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.18,
      map,bumpMap:map,bumpScale:.0005})
    return surface
  }
  function geometry(id,build) {
    if(shapes.has(id)) return shapes.get(id)
    const points=[],normals=[],uv=[],colors=[],faces=[]
    const color=new THREE.Color(),a=new V(),n=new V()
    function add(shape,tint,x,y,z) {
      const first=points.length/3,attr=shape.attributes
      color.setHex(tint)
      for(let i=0;i<attr.position.count;i++) {
        a.fromBufferAttribute(attr.position,i)
        n.fromBufferAttribute(attr.normal,i)
        points.push(a.x+x,a.y+y,a.z+z)
        normals.push(n.x,n.y,n.z)
        colors.push(color.r,color.g,color.b)
        uv.push(attr.uv.getX(i),attr.uv.getY(i))
      }
      for(const i of shape.index.array) faces.push(first+i)
    }
    function box(c,x,y,z,w,h,d,r=0) {
      const steps=r?3:1
      const g=new THREE.BoxGeometry(w,h,d,steps,steps,steps)
      if(r) {
        const {position,normal}=g.attributes
        const hi=new V(w/2-r,h/2-r,d/2-r),lo=hi.clone().negate()
        for(let i=0;i<position.count;i++) {
          a.fromBufferAttribute(position,i)
          for(const k of ['x','y','z']) if(Math.abs(a[k])<hi[k]+r/2) a[k]=Math.sign(a[k])*hi[k]
          n.copy(a).clamp(lo,hi)
          a.sub(n).normalize()
          normal.setXYZ(i,a.x,a.y,a.z)
          a.multiplyScalar(r).add(n)
          position.setXYZ(i,a.x,a.y,a.z)
        }
      }
      add(g,c,x,y,z)
    }
    function round(c,x,y,z,r,d,axis='z',segments=20) {
      const g=new THREE.CylinderGeometry(r,r,d,segments)
      if(axis==='z') g.rotateX(pi/2)
      if(axis==='x') g.rotateZ(-pi/2)
      add(g,c,x,y,z)
    }
    function bar(c,x,y,z,u,v,w,r,segments=12) {
      const dir=new V(u-x,v-y,w-z),g=new THREE.CylinderGeometry(r,r,dir.length(),segments)
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),dir.normalize()))
      add(g,c,(x+u)/2,(y+v)/2,(z+w)/2)
    }
    build(box,round,bar)
    const mesh=new THREE.BufferGeometry()
    for(const [name,list,size] of [['position',points,3],['normal',normals,3],['uv',uv,2],['color',colors,3]])
      mesh.setAttribute(name,new THREE.Float32BufferAttribute(list,size))
    mesh.setIndex(faces)
    shapes.set(id,mesh)
    return mesh
  }
  function part(parent,name,shape,paint=coating()) {
    const mesh=new THREE.Mesh(shape,paint)
    mesh.name=name
    mesh.receiveShadow=!paint.isMeshBasicMaterial
    mesh.userData.noShadow=true
    parent.add(mesh)
    return mesh
  }
  // Pivot in the palm. +X enters the socket. The rear boot leads into the
  // cable at (-.077,-.106,0), including on the first-person hand rig.
  function plug(parent,fuel=false) {
    const grip=new THREE.Group()
    parent.add(grip)
    setGrip(grip,fuel)
    return grip
  }
  function setGrip(grip,fuel) {
    if(grip.userData.fuel===fuel) return
    grip.userData.fuel=fuel
    grip.name=fuel?'Pistolet à gazole':'Fiche de recharge'
    const shape=fuel?geometry('nozzle',nozzle):geometry('plug',contacts)
    const head=grip.children[0] || part(grip,'',shape)
    head.name=fuel?'Pistolet B7':'Poignée isolée'
    head.geometry=shape
  }
  function contacts(box,round,bar) {
    round(navy,.089,.046,0,.061,.137,'x')
    round(teal,.077,.046,0,.063,.078,'x')
    round(black,.155,.046,0,.067,.039,'x')
    round(alloy,.178,.046,0,.051,.022,'x')
    round(black,.194,.046,0,.045,.026,'x')
    round(gold,.129,.046,0,.066,.016,'x')
    round(grey,.017,.046,0,.055,.022,'x')
    box(teal,.012,.057,0,.119,.095,.102,.017)
    bar(dark,.02,.055,0,-.055,-.065,0,.041)
    bar(black,-.029,-.021,0,-.062,-.075,0,.036)
    for(let i=0;i<4;i++) bar(grey,-.052-i*.006,-.056-i*.01,0,-.055-i*.006,-.061-i*.01,0,.032-i*.002)
    bar(black,-.05,-.055,0,-.077,-.106,0,.022)
    box(dark,.075,.111,0,.141,.02,.045,.005)
    box(gold,.032,.126,0,.059,.014,.036,.004)
    for(const s of [-1,1]) {
      round(alloy,.021,.063,s*.052,.009,.006,'z',8)
      box(ivory,.093,.047,s*.062,.03,.015,.006)
    }
    for(const [y,z] of [[.023,.013],[.069,.013],[.046,-.024]]) {
      round(brass,.206,y,z,.011,.003,'x',12)
      round(black,.208,y,z,.007,.003,'x',10)
    }
  }
  // The fuel spout uses the same palm, hose swivel and docking axis as the plug.
  function nozzle(box,round,bar) {
    const orange=0xf08a16
    bar(black,-.072,-.106,0,.002,.048,0,.029)
    bar(grey,-.063,-.086,0,-.045,-.05,0,.03)
    bar(black,-.077,-.106,0,-.095,-.153,0,.023)
    bar(alloy,-.073,-.097,0,-.082,-.121,0,.03,8)
    for(let i=0;i<4;i++) bar(dark,.003-i*.006,.043-i*.012,0,-.001-i*.006,.035-i*.012,0,.032)
    // Cast trigger guard, lever and latch.
    bar(orange,-.058,-.064,0,.052,-.064,0,.009)
    bar(orange,.05,-.065,0,.082,.021,0,.009)
    bar(alloy,.049,.022,0,.011,-.038,0,.009)
    bar(alloy,.01,-.037,0,-.013,-.042,0,.009)
    box(black,.024,-.055,0,.031,.013,.024,.004)
    box(orange,.031,.046,0,.148,.085,.081,.024)
    box(gold,.013,.083,0,.094,.017,.067,.006)
    round(black,.098,.046,0,.055,.036,'x')
    round(gold,.112,.046,0,.056,.011,'x')
    round(alloy,.133,.046,0,.032,.037,'x',12)
    round(steelPipe,.185,.046,0,.018,.112,'x')
    for(let j=0;j<5;j++) round(grey,.155+j*.008,.046,0,.021,.003,'x')
    round(dark,.241,.046,0,.014,.002,'x')
    for(const s of [-1,1]) {
      box(navy,.035,.046,s*.041,.076,.036,.005,.002)
      for(let j=0;j<3;j++) bar(gold,.009+.019*j,.036,s*.044,.018+.019*j,.056,s*.044,.003,6)
      round(dark,-.023,.047,s*.041,.009,.006,'z',8)
      round(alloy,-.023,.047,s*.044,.005,.003,'z',6)
    }
  }
  const steelPipe=0xcad3d6
  const brass=0xe0b05a
  // All coordinates on the cabinet are measured from the front, facing
  // the warehouse. The holster is on the operator's left, clear of the LCD.
  function cabinet(box,round,bar) {
    box(dark,0,.108,0,1.055,.15,.68,.032)
    box(alloy,0,.195,0,.908,.05,.507,.015)
    box(teal,0,.981,0,.944,1.55,.508,.043)
    box(navy,0,.69,.227,.86,.962,.106,.036)
    box(grey,0,.68,.278,.802,.845,.026,.008)
    box(dark,0,.683,.294,.772,.794,.018,.006)
    // The intake has a recessed grille and removable fasteners.
    box(black,0,.55,.305,.625,.368,.013,.004)
    for(let i=0;i<9;i++) box(grey,0,.395+i*.038,.316,.60,.014,.025)
    for(const s of [-1,1]) {
      box(navy,s*.474,.972,0,.041,1.57,.571,.016)
      box(ivory,s*.428,1.36,.268,.019,.566,.01)
      box(grey,s*.464,.213,.286,.041,.148,.026)
      for(const y of [.336,1.04]) round(alloy,.35*s,y,.308,.011,.014,'z',6)
      for(const t of [-1,1]) round(grey,.487*s,.188,t*.26,.022,.021,'y',6)
      // Lateral cooling channels remain legible on approach down the aisle.
      for(let j=0;j<7;j++) box(dark,s*.496,1.28+j*.046,0,.009,.021,.325)
    }
    box(navy,0,1.737,0,1.014,.156,.658,.036)
    box(teal,0,1.817,0,.943,.037,.566,.014)
    box(black,0,1.724,.33,.833,.061,.021,.008)
    box(navy,0,1.415,.264,.865,.537,.098,.027)
    box(grey,0,1.415,.305,.816,.478,.035,.01)
    box(black,0,1.415,.318,.799,.465,.023,.009)
    // Service stop with a yellow safety collar and a mushroom cap.
    round(black,.241,.91,.314,.087,.024)
    round(gold,.241,.91,.335,.078,.026)
    round(navy,.241,.91,.362,.039,.037)
    round(0xd23a2d,.241,.91,.39,.055,.03)
    round(0xff4631,.241,.91,.408,.049,.008)
    box(navy,-.52,1.065,.124,.248,.353,.296,.024)
    box(gold,-.569,1.08,.268,.198,.26,.026,.009)
    box(dark,-.57,1.08,.284,.182,.238,.024,.01)
    round(grey,-.57,1.08,.296,.084,.031)
    round(black,-.57,1.08,.309,.068,.017)
    round(0x040a10,-.57,1.08,.317,.057,.006)
    for(const y of [.976,1.184]) round(alloy,-.57,y,.299,.008,.01,'z',6)
    box(teal,-.57,1.257,.189,.251,.046,.342,.012)
    box(navy,-.485,.65,.092,.166,.233,.094,.022)
    round(black,-.51,.64,.144,.062,.032)
    round(alloy,-.51,.64,.165,.047,.03)
    for(let i=0;i<4;i++) round(black,-.51,.64,.187+.017*i,.04-i*.003,.014)
    // The outlet sits above the shorter of the two protective rails.
    for(const s of [-1,1]) {
      bar(gold,s*.505,.16,.29,s*.505,s<0?.505:.769,.29,.031)
      round(dark,s*.505,.39,.29,.032,.075,'y')
      if(s>0) round(dark,s*.505,.563,.29,.032,.075,'y')
      round(grey,s*.505,.193,.29,.045,.034,'y')
    }
  }
  // A separate mechanical dispenser, with a shorter orange body and a steel
  // spill tray. Its hose emerges through the swivel below the left holster.
  function dispenser(box,round,bar) {
    const orange=0xf28b16
    box(dark,0,.1,0,1.052,.126,.632,.026)
    box(alloy,0,.189,0,.99,.063,.583,.016)
    box(navy,0,.686,0,.844,.987,.482,.04)
    box(orange,0,.669,.208,.795,.846,.106,.022)
    box(gold,0,1.367,0,.974,.692,.555,.057)
    box(orange,0,1.706,0,.974,.12,.554,.044)
    box(black,0,1.754,0,1.021,.067,.593,.018)
    box(grey,0,1.4,.267,.877,.523,.05,.024)
    box(black,0,1.4,.29,.843,.487,.034,.012)
    box(navy,0,.892,.259,.788,.146,.048,.014)
    for(const s of [-1,1]) {
      box(grey,s*.447,.604,0,.073,.808,.53,.024)
      box(dark,s*.449,.624,.261,.052,.795,.034,.016)
      for(const z of [-.22,.22]) round(grey,s*.469,.225,z,.023,.013,'y',6)
      for(const y of [.394,.789]) round(dark,s*.354,y,.263,.013,.012,'z',6)
      for(let i=0;i<6;i++) box(black,s*.486,1.248+i*.048,0,.008,.019,.34)
    }
    for(let i=0;i<16;i++) bar(dark,-.407+.053*i,.282,.264,-.36+.053*i,.341,.264,.017,6)
    // Raised emergency stop and a barcode reader below the display.
    round(dark,.275,.897,.286,.06,.021)
    round(gold,.275,.897,.3,.052,.017)
    round(0xd52f1a,.275,.897,.322,.036,.035)
    box(black,-.138,.893,.288,.316,.079,.032,.012)
    box(grey,-.138,.893,.307,.248,.041,.016,.005)
    box(dark,-.138,.893,.317,.234,.019,.006)
    // Front socket and drip cradle, aligned with the two motion endpoints.
    box(dark,-.497,1.078,.13,.196,.347,.31,.022)
    box(orange,-.512,1.075,.282,.165,.29,.026,.008)
    box(black,-.531,1.082,.297,.128,.213,.023,.01)
    round(grey,-.55,1.08,.309,.041,.013)
    round(black,-.55,1.08,.318,.028,.008)
    box(grey,-.525,.96,.29,.143,.031,.067,.008)
    box(gold,-.504,1.257,.16,.19,.04,.32,.01)
    box(navy,-.502,.64,.088,.153,.207,.147,.023)
    round(alloy,-.51,.64,.165,.058,.048,'z',8)
    round(black,-.51,.64,.211,.041,.055)
  }
  function display(parent,w,h,x,y,z,width,height,lit,name) {
    const paper=document.createElement('canvas')
    paper.width=w
    paper.height=h
    const map=new THREE.CanvasTexture(paper)
    map.colorSpace=THREE.SRGBColorSpace
    map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
    const paint=lit?new THREE.MeshBasicMaterial({map,toneMapped:false}):
      new THREE.MeshStandardMaterial({map,roughness:.58,metalness:.1})
    const plane=part(parent,name || (lit?'Afficheur de charge':'Plaque de sécurité'),new THREE.PlaneGeometry(width,height),paint)
    plane.position.set(x,y,z)
    return {map,ctx:paper.getContext('2d')}
  }
  function icon(ctx,x,y,r,color) {
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(r,r)
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.moveTo(.12,-1)
    ctx.lineTo(-.64,.12)
    ctx.lineTo(-.1,.12)
    ctx.lineTo(-.27,1)
    ctx.lineTo(.64,-.18)
    ctx.lineTo(.07,-.18)
    ctx.lineTo(.38,-1)
    ctx.fill()
    ctx.restore()
  }
  function fuelLabel(pump) {
    const {ctx}=display(pump,600,300,0,.585,.264,.496,.248,false,'Plaque B7')
    ctx.fillStyle='#182a34'
    ctx.fillRect(0,0,600,300)
    ctx.fillStyle='#f8edd3'
    ctx.fillRect(13,13,574,274)
    ctx.fillStyle='#ffae1c'
    ctx.fillRect(13,13,574,66)
    ctx.fillStyle='#132530'
    ctx.font='900 48px system-ui'
    ctx.fillText('QUAI 07',30,63)
    ctx.font='800 38px monospace'
    ctx.fillText('D-07',478,59)
    ctx.lineWidth=7
    ctx.strokeStyle='#132530'
    ctx.strokeRect(40,109,142,142)
    ctx.font='900 72px system-ui'
    ctx.fillText('B7',59,205)
    ctx.font='900 71px system-ui'
    ctx.fillText('GAZOLE',208,184)
    ctx.font='bold 34px system-ui'
    ctx.fillText('MOTEUR COUPÉ',211,236)
  }
  function signPlate() {
    const {ctx}=display(station,600,194,-.106,.917,.306,.409,.132,false)
    ctx.fillStyle='#e2e8de'
    ctx.fillRect(0,0,600,194)
    ctx.fillStyle='#ffc132'
    ctx.fillRect(0,0,163,194)
    ctx.fillStyle='#132530'
    ctx.strokeStyle='#132530'
    ctx.lineWidth=7
    ctx.lineJoin='round'
    ctx.beginPath()
    ctx.moveTo(81,27);ctx.lineTo(151,158);ctx.lineTo(13,158);ctx.closePath();ctx.stroke()
    icon(ctx,81,106,38,'#132530')
    ctx.font='900 48px system-ui'
    ctx.fillText('QUAI 07',188,65)
    ctx.font='bold 34px system-ui'
    ctx.fillText('STATION DE CHARGE',188,113)
    ctx.font='bold 29px monospace'
    ctx.fillText('DC   /   B-07   /   01',188,162)
  }
  function updateDisplay({screen,lamp,fuel},{state,guest,percent,seconds,outage}) {
    const linked=fuel?state!=='free' && !outage:state==='connected',fault=state==='broken'
    const filling=state==='filling'
    const key=[state,guest,linked?percent:0,linked?seconds:0,outage].join('/')
    if(screen.key===key) return
    screen.key=key
    const c=screen.ctx
    const accent=outage?'#819099':fault?'#ff504b':fuel?'#ffbf43':state==='held'?'#ffbb46':linked?'#62f2b4':'#52e9e1'
    lamp.color.set(accent).multiplyScalar(outage?.08:1.55)
    c.fillStyle=outage?'#0c161d':'#081e2b'
    c.fillRect(0,0,720,400)
    function text(label,size,x,y,color,align='left',weight=750) {
      c.textAlign=align
      c.fillStyle=color
      c.font=weight+' '+size+'px system-ui'
      c.fillText(label,x,y)
    }
    if(fuel) {
      c.fillStyle=accent
      c.beginPath()
      c.moveTo(44,17)
      c.bezierCurveTo(35,32,24,43,24,51)
      c.arc(44,51,20,pi,0,true)
      c.bezierCurveTo(64,43,53,32,44,17)
      c.fill()
    } else icon(c,44,47,26,accent)
    text(fuel?'GAZOLE':'QUAI 07',34,78,59,accent,'left',900)
    const source=fuel?'D50   /   TR7':'RECHARGE'
    text(state==='free'?source:'CHARIOT 0'+(+guest+1),30,684,58,outage?accent:'#d0e3e7','right')
    c.fillStyle='#30505e'
    c.fillRect(30,83,660,3)
    if(linked) {
      text(percent+' %',127,32,231,'#f3fcff','left',850)
      const stage=fuel?(filling?'EN COURS':'RÉSERVOIR'):outage?'EN PAUSE':'EN CHARGE'
      text(percent===100?'PRÊT':stage,34,684,160,accent,'right')
      const detail=percent===100?(fuel?'Plein fait':'Charge finie'):fuel && !filling?'B7':seconds+' s'
      text(detail,42,684,219,'#d4e5e9','right')
      for(let i=0;i<20;i++) {
        c.fillStyle='#294855'
        c.fillRect(30+33*i,263,27,42)
        c.fillStyle=accent
        c.fillRect(30+33*i,263,27*THREE.MathUtils.clamp(percent/5-i,0,1),42)
      }
      const action=fuel?(percent===100?'Raccrochez le pistolet':filling?'Remplissage':'Trappe arrière gauche'):
        percent===100?'Débranchez la fiche':outage?'Hors tension · Temps de charge restant':'Chariot connecté'
      text(action,33,360,367,accent,'center')
    } else {
      const title=outage?'HORS TENSION':fault?'ERREUR':state==='held'?'EN MAIN':'DISPONIBLE'
      const hint=fuel?(outage?'Pompe indisponible':'Gazole B7'):
        outage?'Recharge suspendue':fault?'Câble arraché':state==='held'?'Branchez la fiche':'Aucun chariot connecté'
      text(title,68,360,222,accent,'center',850)
      text(hint,39,360,305,outage?accent:'#d8ebef','center',620)
      c.fillStyle=accent
      c.fillRect(308,350,104,7)
    }
    screen.map.needsUpdate=true
  }
  function fuelBody(box,round) {
    box(navy,0,0,-.045,.529,.25,.096,.018)
    box(grey,0,0,.002,.49,.225,.026,.012)
    box(dark,0,0,.011,.451,.201,.015,.006)
    round(gold,0,0,.021,.089,.015)
    round(alloy,0,0,.036,.068,.025,'z',12)
    round(black,0,0,.046,.048,.011)
    round(0x040a10,0,0,.053,.031,.004)
    for(const s of [-1,1]) {
      round(alloy,s*.112,.104,.04,.017,.089,'x')
      for(const t of [-1,1]) round(alloy,.214*s,.078*t,.023,.009,.012,'z',6)
      box(gold,s*.191,.002,.023,.012,.083,.012)
    }
  }
  function fuelLid(box,round) {
    round(dark,0,-.104,.006,.104,.044)
    round(gold,0,-.104,.026,.093,.017)
    round(black,0,-.104,.04,.074,.019)
    box(grey,0,-.104,.057,.118,.028,.023,.008)
    box(alloy,0,-.104,.068,.092,.008,.006)
    box(dark,0,-.03,.004,.087,.059,.024,.004)
    round(dark,0,0,0,.02,.133,'x')
    round(grey,0,-.104,-.018,.047,.024)
  }
  function portBody(box,round) {
    // Bridge the body panel and the optional H30 side cover.
    box(navy,0,0,-.055,.531,.267,.099,.022)
    box(grey,0,0,-.008,.497,.238,.024,.009)
    box(dark,0,0,.001,.465,.212,.016,.005)
    round(black,0,0,.012,.101,.022)
    round(green,0,0,.025,.089,.009)
    round(navy,0,0,.03,.079,.012)
    round(black,0,0,.038,.057,.006)
    for(const [x,y] of [[-.013,.023],[-.013,-.023],[.024,0]]) {
      round(grey,x,y,.042,.012,.004,'z',12)
      round(brass,x,y,.048,.007,.012,'z',12)
    }
    for(const s of [-1,1]) {
      round(alloy,.118*s,.111,.045,.02,.129,'x')
      for(const t of [-1,1]) round(alloy,.23*s,.097*t,.007,.009,.009,'z',6)
      for(let j=0;j<4;j++) box(grey,s*(.145+j*.016),0,.012,.007,.081,.006)
    }
  }
  function portLid(box,round,bar) {
    box(navy,0,-.121,.006,.398,.224,.036,.014)
    box(teal,0,-.115,.026,.356,.181,.024,.011)
    box(black,0,-.11,.04,.32,.153,.008,.003)
    for(const s of [-1,1]) {
      box(green,s*.127,-.11,.045,.014,.101,.006)
      round(alloy,.186*s,-.17,.026,.006,.005,'z',6)
    }
    bar(gold,.016,-.052,.049,-.023,-.113,.049,.012)
    bar(gold,-.03,-.112,.049,.029,-.112,.049,.012)
    bar(gold,.021,-.11,.049,-.018,-.169,.049,.012)
    box(grey,0,-.214,.023,.133,.029,.045,.006)
    box(black,0,-.214,.047,.098,.013,.008)
    // Inside the flap, a rubber gasket sits opposite the contact ring.
    round(black,0,-.111,-.013,.09,.009)
    round(grey,0,-.111,-.017,.074,.005)
    round(dark,0,-.111,-.02,.068,.004)
    round(dark,0,0,0,.022,.111,'x')
  }
  // Chaque véhicule a sa trappe. Le modèle LAN ne doit pas hériter
  // de l’ouverture du volet ou de la fiche du joueur local.
  function portal(fuel=false) {
    const mount=new THREE.Group(),face=new THREE.Group()
    mount.name=fuel?'Trappe de gazole':'Trappe arrière gauche'
    mount.visible=false
    scene.add(mount)
    mount.add(face)
    face.rotation.y=pi
    part(face,'Socle',fuel?geometry('tank',fuelBody):geometry('socket',portBody))
    const lid=part(face,fuel?'Bouchon':'Volet',fuel?geometry('tankCap',fuelLid):geometry('flap',portLid))
    lid.position.set(0,fuel?.104:.111,fuel?.04:.045)
    return {mount,face,lid,fuel}
  }
  const openLid=-165*pi/180
  function updatePort(port,guest,vehicle,held,occupied) {
    port.mount.visible=!!vehicle?.visible && yard.spec(yard.current(guest)).fuel===port.fuel
    if(!port.mount.visible) return
    port.face.position.copy(recharge.port(guest))
    port.mount.position.copy(vehicle.position)
    port.mount.quaternion.copy(vehicle.quaternion)
    // The automatic lid rises as the connector approaches. Drive it from
    // distance so both players see the same angle, even on a resumed game.
    const gap=held && held.getWorldPosition(point).distanceTo(port.face.getWorldPosition(anchor))
    port.lid.rotation.x=occupied?openLid:held?openLid*(1-THREE.MathUtils.smoothstep(gap,.77,1.31)):0
  }
  // Bright, stripped conductors mark the two disconnected ends.
  function ripped(box,round,bar) {
    round(black,0,-.026,0,.021,.067,'y')
    round(gold,0,-.024,0,.022,.012,'y')
    for(let i=0;i<3;i++) {
      const t=2*pi*i/3,x=Math.cos(t)*.018,z=Math.sin(t)*.018
      bar([0xcc4033,0x218cff,green][i],x*.4,-.052,z*.4,x,-.093+i*.009,z,.006,7)
      bar(copper,x,-.093+i*.009,z,x*1.6,-.127+i*.009,z*.84,.003,6)
    }
  }
  // Flexible lead. The same indexed tube and its parallel-transport frame
  // are reused through the transfer, hanging loop and taut positions.
  function cable(fuel) {
    const originZ=fuel?fuelZ:chargeZ
    const count=38,sides=10,vertices=(count+1)*sides
    const path=Array.from({length:8},()=>new V())
    const spine=new THREE.CatmullRomCurve3(path)
    const samples=Array.from({length:count+1},()=>new V())
    const tangent=new V(),lateral=new V(),binormal=new V(),normal=new V()
    const pos=new THREE.BufferAttribute(new Float32Array(vertices*3),3)
    const normals=new THREE.BufferAttribute(new Float32Array(vertices*3),3)
    const color=[],index=[]
    const yarn=Array.from({length:sides},(_,i)=>[Math.cos(2*pi*i/sides),Math.sin(2*pi*i/sides)])
    for(let i=0;i<=count;i++) for(let j=0;j<sides;j++) {
      const k=i*sides+j,l=i*sides+(j+1)%sides
      const ring=i===2 || i===count-3
      color.push(...new THREE.Color(ring?gold:j===3?0xd28031:0x202c36).toArray())
      if(i) index.push(k-sides,l-sides,k,l-sides,l,k)
    }
    const shape=new THREE.BufferGeometry()
    shape.setAttribute('position',pos.setUsage(THREE.DynamicDrawUsage))
    shape.setAttribute('normal',normals.setUsage(THREE.DynamicDrawUsage))
    shape.setAttribute('color',new THREE.Float32BufferAttribute(color,3))
    shape.setIndex(index)
    const mesh=part(charger,fuel?'Flexible de gazole':'Câble gainé',shape,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.52}))
    mesh.frustumCulled=false
    const [exit,neck,bend,middle,low,sweep,tail,end]=path
    exit.set(sideWall-.68,.64,originZ-.51)
    neck.set(sideWall-.78,.588,originZ-.55)
    const fractions=[.22,.47,.68,.87]
    const last=new V(Infinity,0,0),lastTail=last.clone(),anchor=new V()
    let lastVehicle
    function shapeLead() {
      for(let i=0;i<=count;i++) spine.getPoint(i/count,samples[i])
      lateral.set(0,0,1)
      for(let i=0;i<=count;i++) {
        const a=samples[i]
        tangent.subVectors(samples[Math.min(i+1,count)],samples[Math.max(0,i-1)]).normalize()
        binormal.crossVectors(tangent,lateral).normalize()
        lateral.crossVectors(binormal,tangent)
        for(let j=0;j<sides;j++) {
          const k=i*sides+j,[u,v]=yarn[j]
          normal.copy(lateral).multiplyScalar(u).addScaledVector(binormal,v)
          normals.setXYZ(k,normal.x,normal.y,normal.z)
          const r=.021
          pos.setXYZ(k,a.x+r*normal.x,Math.max(.061,a.y+r*normal.y),a.z+r*normal.z)
        }
      }
      pos.needsUpdate=normals.needsUpdate=true
    }
    function route(grip,vehicle,cut,guest) {
      if(cut) {
        const retract=Math.max(0,1-elapsed/.48)
        end.copy(cut).lerp(anchor.set(sideWall-1.10,.198,originZ-.725),1-retract*retract)
        end.y+=Math.sin(retract*pi)*.33
        tail.copy(end)
        tail.y+=.115
        brokenEnd.position.copy(end)
      } else {
        grip.localToWorld(end.set(-.077,-.106,0))
        grip.localToWorld(tail.set(-.119,-.215,0))
      }
      if(vehicle===lastVehicle && end.distanceToSquared(last)+tail.distanceToSquared(lastTail)<1e-8) return
      lastVehicle=vehicle
      last.copy(end)
      lastTail.copy(tail)
      const length=exit.distanceTo(end)
      const drop=THREE.MathUtils.clamp(1.05-.21*length,.06,.82)
      for(let i=0;i<fractions.length;i++) {
        const t=fractions[i],p=path[i+2].lerpVectors(neck,tail,t)
        p.y=Math.max(.098,p.y-4*t*(1-t)*drop)
        p.z-=Math.max(.06,.32-length*.10)*Math.sin(t*pi)
      }
      // A stowed lead hangs under the holster. Leave room for an operator's
      // fingers and for the strain-relief sleeve at each end.
      if(length<1.04) {
        const loop=1-THREE.MathUtils.smoothstep(length,.67,1.04)
        // The hose drops beside the plinth then returns on the outside
        // of a broad U. Keep the two legs apart as seen from the aisle.
        bend.lerp(anchor.set(sideWall-.844,.312,originZ-.55),loop)
        middle.lerp(anchor.set(sideWall-.877,.169,originZ-.628),loop)
        low.lerp(anchor.set(sideWall-.963,.17,originZ-.797),loop)
        sweep.lerp(anchor.set(sideWall-1.045,.337,originZ-.863),loop)
      }
      // The outlet can be on the opposite side of a parked truck. Guide
      // the cable around the rear bumper rather than through the engine.
      if(vehicle && !cut) {
        vehicle.worldToLocal(anchor.copy(exit))
        const {back,z}=recharge.port(guest)
        if(anchor.z>z+.04) {
          vehicle.localToWorld(low.set(back-.23,.126,z-.12))
          vehicle.localToWorld(middle.set(back-.24,.156,Math.min(.24-z,anchor.z)))
          vehicle.localToWorld(sweep.set(back+.09,.228,z-.33))
        }
      }
      shapeLead()
    }
    return {route}
  }
  // Short arcs burn out at the separation point. Hot fragments then travel
  // under gravity. Both emitters are pooled; no lights or extra shadow passes.
  let glow
  function arc(radius) {
    if(!glow) {
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=96
      const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48)
      for(const [t,col] of [[0,'#ffffff'],[.11,'#ebffff'],[.24,'#77dcffdf'],[.45,'#2e9eff83'],[1,'#0e68ff00']])
        g.addColorStop(t,col)
      ctx.fillStyle=g
      ctx.fillRect(0,0,96,96)
      glow=new THREE.CanvasTexture(canvas)
      glow.colorSpace=THREE.SRGBColorSpace
    }
    const group=new THREE.Group(),paint={blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}
    const flash=new THREE.Sprite(new THREE.SpriteMaterial({...paint,map:glow}))
    const core=part(group,'Arc',new THREE.IcosahedronGeometry(.15,0),new THREE.MeshBasicMaterial(paint))
    const bright=new THREE.MeshBasicMaterial(paint)
    const count=Math.floor(40*radius)
    const lines=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),bright,count)
    lines.frustumCulled=false
    lines.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    const rays=[]
    for(let i=0;i<count;i++) {
      const a=i*2.399963,span=1.3+1.35*Math.abs(Math.sin(i*3.18))
      const v=new V(Math.cos(a)*span,2.1*Math.sin(i*1.25)+.85,Math.sin(a)*span).multiplyScalar(radius)
      rays.push(v)
      lines.setColorAt(i,new THREE.Color(i%3===0?0xffad39:i%3===1?0x9feaff:0xfff9c2).multiplyScalar(5))
    }
    group.add(lines,flash)
    group.visible=false
    charger.add(group)
    const bolt=new THREE.Object3D(),axis=new V(0,0,1),tangent=new V()
    function emit(origin,t) {
      if(origin) group.position.copy(origin)
      group.visible=t<.72
      if(!group.visible) return
      const intensity=Math.max(0,1-t/.225)*(1+.18*Math.sin(t*90))
      flash.scale.setScalar(radius*(.83+t*9))
      flash.material.opacity=intensity
      core.scale.setScalar(intensity*radius)
      core.material.color.setRGB(3,6,9)
      bright.opacity=THREE.MathUtils.clamp((.72-t)*3,0,1)
      for(let i=0;i<count;i++) {
        const v=rays[i],age=t+.012
        const rise=v.y-9.81*age
        const y=v.y*age-4.905*age*age
        const heat=Math.max(0,1-t/(.34+.38*(i%7)/6))
        const size=y+group.position.y>.055?.017*heat*radius:0
        bolt.position.set(v.x*age,y,v.z*age)
        bolt.quaternion.setFromUnitVectors(axis,tangent.set(v.x,rise,v.z).normalize())
        bolt.scale.set(size,size,size*(5+4*Math.sin(i)))
        bolt.updateMatrix()
        lines.setMatrixAt(i,bolt.matrix)
      }
      lines.instanceMatrix.needsUpdate=true
    }
    return emit
  }
  const point=new V(),anchor=new V(),cutPoint=new V()
  let stub
  function burst(guest=false) {
    const tip=recharge.target('plug-connect',guest)
    if(!tip || !station) return
    if(!bursts.length) bursts=[arc(1),arc(.68)]
    elapsed=0
    cutPoint.set(tip.x-.282*Math.cos(tip.yaw),tip.y-.152,tip.z-.282*Math.sin(tip.yaw))
    bursts[0](cutPoint,elapsed)
    bursts[1](point.set(sideWall-.72,.64,chargeZ-.51),elapsed)
  }
  function step(dt) {
    if(elapsed>=.72) return false
    elapsed+=dt
    for(const emit of bursts) emit(null,elapsed)
    return true
  }
  function reset() {
    elapsed=1
    for(const emit of bursts) emit(null,elapsed)
  }
  function unit(screen,lamp,fuel) {
    const connector=plug(charger,fuel)
    const ports=Array.from({length:4},()=>portal(fuel))
    return {fuel,screen,lamp,connector,ports,lead:cable(fuel)}
  }
  function install() {
    if(station) return
    station=new THREE.Group()
    station.name='Borne 07'
    station.position.set(sideWall-.47,0,chargeZ)
    station.rotation.y=-pi/2
    charger.add(station)
    const base=part(station,'Caisson',geometry('station',cabinet))
    base.userData.noShadow=false
    base.castShadow=true
    const screen=display(station,720,400,0,1.415,.331,.775,.43,true)
    signPlate()
    const lamp=new THREE.MeshBasicMaterial()
    part(station,'État de la borne',new THREE.BoxGeometry(.764,.03,.012),lamp).position.set(0,1.724,.345)
    electric=unit(screen,lamp,false)
    stub=part(electric.connector,'Câble arraché',geometry('rip',ripped))
    stub.position.set(-.077,-.106,0)
    brokenEnd=part(charger,'Conducteurs coupés',geometry('rip',ripped))
    const pump=new THREE.Group()
    pump.name='Pompe à gazole'
    pump.position.set(sideWall-.47,0,fuelZ)
    pump.rotation.y=-pi/2
    charger.add(pump)
    const casework=part(pump,'Distributeur B7',geometry('dispenser',dispenser))
    casework.userData.noShadow=false
    casework.castShadow=true
    fuelLabel(pump)
    const meter=display(pump,720,400,0,1.4,.309,.804,.447,true,'Afficheur de gazole')
    const stripe=new THREE.MeshBasicMaterial()
    part(pump,'État de la pompe',new THREE.BoxGeometry(.758,.025,.014),stripe).position.set(0,1.694,.281)
    diesel=unit(meter,stripe,true)
    reset()
  }
  function show(unit,info,vehicles) {
    const {fuel,ports,connector,lead}=unit
    const {state}=info,guest=+info.guest,broken=state==='broken'
    const vehicle=vehicles[guest]
    const jammed=broken && recharge.phase(guest)==='broken'
    const connecting=!fuel && state==='held' && floorWork.motion(guest)?.id==='plug-connect'
    const mounted=(state==='connected' || state==='filling' || connecting || jammed) && vehicle
    let grip
    for(let n=0;n<ports.length;n++) {
      const hand=vehicles[n] && operatorPlug(n,fuel)
      if(hand) grip=hand
      updatePort(ports[n],n,vehicles[n],hand,n===guest && mounted)
    }
    connector.visible=!grip && (!broken || !!mounted)
    if(!fuel) {
      stub.visible=broken
      brokenEnd.visible=broken
    }
    if(connector.visible) {
      if(mounted) {
        const a=ports[+guest].face.position
        vehicle.localToWorld(connector.position.set(a.x,a.y-.046,a.z-.205))
        connector.quaternion.copy(vehicle.quaternion)
        connector.rotateY(-pi/2)
      } else {
        const holster=recharge.target(fuel?'fuel-take':'plug-take',guest)
        connector.position.set(holster.x-.205,holster.y-.046,holster.z)
        connector.rotation.set(0,0,0)
      }
    }
    lead.route(grip || connector,grip && !fuel?null:mounted,broken?cutPoint:null,guest)
    updateDisplay(unit,info)
  }
  function draw() {
    if(!station) return
    if(!charger.visible) {
      for(const unit of [electric,diesel]) for(const port of unit.ports) port.mount.visible=false
      return
    }
    const vehicles=[]
    vehicles[lanSelf()]=truck
    for(const {slot,model} of lanTrucks()) vehicles[slot]=model?.truck
    show(electric,recharge.status(),vehicles)
    show(diesel,recharge.fuelStatus(),vehicles)
  }
  return {install,plug,setGrip,draw,step,burst,reset}
})()
