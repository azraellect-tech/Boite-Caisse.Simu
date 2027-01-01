// Le badge utilise le buste du vestiaire, y compris les couleurs personnalisées.
// Les deux faces lisibles partagent une impression, même quand la main pivote.
const badgeArt=(()=>{
  const yaw=-Math.PI/2+.61, readerY=1.52
  const anchor={x:depotPlan.timeClock.x+.114*Math.sin(yaw),y:readerY-.19,
    z:depotPlan.timeClock.z+.114*Math.cos(yaw),yaw}
  const ink='#0b2130',cream='#f2faf7',gold='#ffbb36',green='#4df592'
  const slots=[]
  let shell,edge
  function rounded(c,x,y,w,h,r,color) {
    c.fillStyle=color
    c.beginPath()
    c.roundRect(x,y,w,h,r)
    c.fill()
  }
  function text(c,value,x,y,size,color,limit) {
    c.fillStyle=color
    c.font='900 '+size+'px sans-serif'
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillText(value,x,y,limit)
  }
  function photo(c,image,x,y,w,h) {
    const sky=c.createLinearGradient(x,y,x+w,y+h)
    sky.addColorStop(0,'#e1f4ef')
    sky.addColorStop(1,'#77adbd')
    c.save()
    rounded(c,x,y,w,h,16,sky)
    c.clip()
    c.drawImage(image,x,y,w,h)
    c.restore()
  }
  function print(c,identity,image) {
    const {name,slot}=identity
    c.fillStyle=cream
    c.fillRect(0,0,768,488)
    c.fillStyle=ink
    c.fillRect(0,0,768,118)
    c.fillStyle=gold
    c.fillRect(0,118,768,9)
    c.save()
    c.transform(1,0,-.3,1,0,0)
    for(let i=0;i<3;i++) c.fillRect(62+25*i,30,16,60)
    c.restore()
    text(c,'QUAI',240,63,74,cream)
    text(c,'07',405,63,74,gold)
    // Logo du lecteur sans contact, répété au bas de la borne.
    c.strokeStyle=gold
    c.lineWidth=9
    c.lineCap='round'
    for(const r of [22,44,66]) {
      c.beginPath()
      c.arc(650,60,r,-.62,.62)
      c.stroke()
    }
    photo(c,image,26,148,280,320)
    text(c,'CARISTE',493,204,36,'#176366')
    rounded(c,628,173,104,57,14,ink)
    text(c,'J'+(slot+1),680,205,36,cream)
    text(c,name,533,300,76,ink,404)
    // Bande de lecture décorative, sans encoder de donnée personnelle.
    c.fillStyle=ink
    for(let x=350,i=0;x<723;i++){
      const width=[6,3,9,4,3,12,4,6,9,3,3][i%11]
      c.fillRect(x,388,width,52)
      x+=width+4
    }
  }
  function blank() {
    const x=.0725,y=.046,r=.006
    const s=new THREE.Shape()
    s.moveTo(-x+r,-y)
    s.lineTo(x-r,-y)
    s.quadraticCurveTo(x,-y,x,-y+r)
    s.lineTo(x,y-r)
    s.quadraticCurveTo(x,y,x-r,y)
    s.lineTo(-x+r,y)
    s.quadraticCurveTo(-x,y,-x,y-r)
    s.lineTo(-x,-y+r)
    s.quadraticCurveTo(-x,-y,-x+r,-y)
    // Imprimer directement sur les faces évite le scintillement à distance.
    // Inverser le U du verso pour que le nom ne s'y lise pas en miroir.
    shell=new THREE.ExtrudeGeometry(s,{depth:.002,curveSegments:5,bevelEnabled:false})
    shell.translate(0,0,-.001)
    const {uv,position}=shell.attributes
    for(let i=0;i<shell.groups[0].count;i++) {
      const side=position.getZ(i)<0?-1:1
      uv.setXY(i,.5+side*position.getX(i)/(2*x),.5+position.getY(i)/(2*y))
    }
    edge=new THREE.MeshStandardMaterial({color:0xe9efe9,roughness:.36})
  }
  function makeCard() {
    if(!shell) blank()
    const model=new THREE.Group(),canvas=document.createElement('canvas')
    canvas.width=768
    canvas.height=488
    const map=new THREE.CanvasTexture(canvas)
    map.colorSpace=THREE.SRGBColorSpace
    map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
    const laminate=new THREE.MeshStandardMaterial({map,roughness:.48,emissive:0x798795,emissiveMap:map})
    model.name='Badge Quai 07'
    model.add(new THREE.Mesh(shell,[laminate,edge]))
    return {model,map,image:document.createElement('canvas')}
  }
  function prepare(identity) {
    if(serverOnly) return
    const {name,outfit,slot}=identity
    const entry=slots[slot]??=makeCard()
    if(entry.name===name && entry.outfit===outfit) return entry
    if(entry.outfit!==outfit || !entry.name)
      fittingRoom.portrait(entry.image,outfit,slot)
    print(entry.map.image.getContext('2d'),identity,entry.image)
    entry.map.needsUpdate=true
    entry.outfit=outfit
    entry.name=name
    return entry
  }
  function confirm(c,identity) {
    const {image}=prepare(identity)
    c.save()
    c.fillStyle=ink
    c.fillRect(0,0,512,576)
    photo(c,image,144,22,224,256)
    // Une coche sur le coin du cadre laisse le visage entièrement découvert.
    rounded(c,316,189,108,108,54,ink)
    rounded(c,324,197,92,92,46,green)
    c.beginPath()
    c.moveTo(347,243)
    c.lineTo(363,259)
    c.lineTo(393,226)
    c.lineCap=c.lineJoin='round'
    c.lineWidth=13
    c.strokeStyle=ink
    c.stroke()
    text(c,identity.name,256,342,72,cream,478)
    c.fillStyle=green
    c.fillRect(0,401,512,175)
    text(c,identity.exit?'Sortie pointée':'Au boulot',256,451,62,ink,462)
    text(c,identity.exit?'Bonne soirée !':'Feignasse !!!',256,531,68,ink,480)
    c.restore()
    return green
  }
  return {anchor,readerY,prepare,card:identity=>prepare(identity)?.model,confirm}
})()

// Fixed signs and structure. The floor markings live outside the cutaway,
// so empty bays stay identifiable from both exterior cameras.
const garageVisuals=(()=>{
  const navy=0x143348,beam=0x395469
  const ink='#102d3e',mint='#76fae0',ivory='#f1fff7',amber='#ffbd30'
  const halfTurn=Math.PI,quarter=halfTurn/2
  const bayZ=i=>depotPlan.slot('base').z+2.9*i
  const number=i=>String(i).padStart(2,'0')

  // Keep the paint and hatching in a single draw per floor area. The thin
  // translucent base lets the concrete and its expansion joints show through.
  function canvasMap(width,height,paint) {
    const canvas=document.createElement('canvas')
    canvas.width=width
    canvas.height=height
    paint(canvas.getContext('2d'),width,height)
    const map=new THREE.CanvasTexture(canvas)
    map.colorSpace=THREE.SRGBColorSpace
    map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
    return map
  }
  function lettering(c,text,x,y,size,colour,max) {
    c.fillStyle=colour
    c.font='900 '+size+'px sans-serif'
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillText(text,x,y,max)
  }
  function paintFloor(name,x,z,w,d,draw) {
    const map=canvasMap(Math.round(w*72),Math.round(d*72),(c,a,b)=>{
      c.scale(a/w,b/d)
      c.translate(-x+w/2,-z+d/2)
      draw(c)
    })
    const paint=new THREE.MeshStandardMaterial({map,roughness:.86,depthWrite:false,transparent:true})
    const strip=part(scene,x,.023,z,paint,new THREE.PlaneGeometry(w,d))
    strip.name=name
    strip.rotation.x=-quarter
    strip.receiveShadow=true
  }
  function bayMarkings() {
    const {left,right,entryL,entryR,axis,bottom}=depotPlan
    paintFloor('Garage sud · places 01–09 et 03B',axis,(bottom+south)/2,right-left,bottom-south,c=>{
      function bay(x,z,w,d,n,dx,dz) {
        c.fillStyle='#12968255'
        c.fillRect(x-w/2,z-d/2,w,d)
        c.lineWidth=.084
        c.strokeStyle=mint
        c.strokeRect(x-w/2,z-d/2,w,d)
        c.fillStyle=ivory
        for(const s of [-1,1]) for(const t of [-1,1]) {
          c.fillRect(x+s*(w/2-.155)-.19,z+t*d/2-.068,.38,.136)
          c.fillRect(x+s*w/2-.068,z+t*(d/2-.155)-.19,.136,.38)
        }
        c.save()
        c.translate(dx,dz)
        c.rotate(halfTurn)
        c.fillStyle=ink
        c.fillRect(-.52,-.38,1.04,.76)
        c.fillStyle=mint
        c.fillRect(-.52,.32,1.04,.06)
        lettering(c,number(n),0,.005,.54,ivory,.87)
        c.restore()
      }
      for(let i=0;i<4;i++) {
        const z=bayZ(i)
        bay((entryR+right)/2,z,right-entryR,2.9,i+1,entryR-.74,z)
        if(i<3) bay((entryL+left)/2,z,entryL-left,2.9,i+5,entryL+.74,z)
      }
      const extra=depotPlan.slot('elec',true)
      bay((entryR+right)/2,extra.z,right-entryR,2.9,extra.num,entryR-.74,extra.z)
      const west=depotPlan.slot('base',3)
      bay((entryL+left)/2,west.z,entryL-left,2.9,west.num,entryL+.74,west.z)
      bay(axis,24,3.2,7.5,8,axis-2.3,21.58)
      // Preserve the clear approach to the personnel door on the west.
      c.setLineDash([.32,.19])
      c.strokeStyle=ivory
      c.lineWidth=.065
      c.strokeRect(left+.2,bayZ(3)-1.26,3.8,2.52)
      c.setLineDash([])
      for(let i=0;i<8;i++) {
        c.fillStyle='#e4ffff8c'
        c.fillRect(left+.44+i*.444,bayZ(3)-.87,.215,1.74)
      }
      c.fillStyle=ivory
      for(let i=0;i<6;i++) c.fillRect(axis-.04,south+2.6+i*1.35,.08,.72)
      for(const s of [-1,1]) {
        c.save()
        c.translate(axis,s>0?south+1.24:18.97)
        if(s>0) c.rotate(halfTurn)
        c.fillStyle=ink
        c.fillRect(-1.75,-.39,3.5,.78)
        lettering(c,s>0?'GARAGE SUD':'DÉPÔT',0,.025,.486,ivory,3.1)
        c.beginPath()
        c.moveTo(-.47,-.57)
        c.lineTo(0,-1.02)
        c.lineTo(.47,-.57)
        c.strokeStyle=mint
        c.lineWidth=.14
        c.stroke()
        c.restore()
      }
    })
  }
  function crossing() {
    const {gateZ,gateWidth}=depotPlan
    const a=sideWall-5.22,b=gateZ-gateWidth/2,w=4.88
    paintFloor('Croisement E02 · cour',a+w/2,gateZ,w,gateWidth,c=>{
      c.fillStyle='#ffc22822'
      c.fillRect(a,b,w,gateWidth)
      c.lineWidth=.088
      c.strokeStyle=amber
      c.strokeRect(a+.045,b+.045,w-.09,gateWidth-.09)
      c.beginPath()
      for(let t=-gateWidth;t<w;t+=.94) {
        c.moveTo(a+t,b)
        c.lineTo(a+t+gateWidth,b+gateWidth)
      }
      c.stroke()
      c.fillStyle=ink
      c.fillRect(a+w-.23,b,.14,gateWidth)
      c.fillStyle=amber
      for(let i=0;i<16;i++) c.fillRect(a+w-.23,b+i*.4,.14,.2)
    })
  }

  // Repeated profiles share both geometry and finish, including in Classique.
  function fittings(group) {
    const sets=new Map()
    const pose=new THREE.Object3D()
    function bar(x,y,z,w,h,d,m,roll=0) {
      if(!sets.has(m)) sets.set(m,[])
      pose.position.set(x,y,z)
      pose.rotation.z=roll
      pose.scale.set(w,h,d)
      pose.updateMatrix()
      sets.get(m).push(pose.matrix.clone())
    }
    function finish() {
      for(const [m,matrices] of sets) {
        const mesh=new THREE.InstancedMesh(cube,material(m),matrices.length)
        matrices.forEach((value,i)=>mesh.setMatrixAt(i,value))
        mesh.receiveShadow=true
        group.add(mesh)
      }
    }
    return {bar,finish}
  }

  function plaque(parent,text,x,y,z,yaw,w,h,small=false) {
    const map=canvasMap(small?192:640,128,(c,a,b)=>{
      c.fillStyle=ink
      c.fillRect(0,0,a,b)
      c.fillStyle=small?mint:amber
      c.fillRect(0,0,small?12:19,b)
      c.fillRect(a-(small?12:19),0,small?12:19,b)
      lettering(c,text,a/2,68,small?108:83,ivory,a-(small?48:96))
    })
    const print=new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0x9ca7a9,roughness:.63})
    const plate=new THREE.Group()
    parent.add(plate)
    plate.position.set(x,y,z)
    plate.rotation.y=yaw
    box(plate,0,0,0,w+.048,h+.048,.085,navy)
    part(plate,0,0,.044,print,new THREE.PlaneGeometry(w,h))
  }

  // Le boîtier surplombe la lisse, sans rétrécir le passage. Son support
  // oriente le lecteur vers les caristes qui arrivent de l'accueil.
  function timeClock(room) {
    const {x,z}=depotPlan.timeClock
    const shell=material(navy,'enamel'),metal=material(0x899aa4,'metal')
    const mount=box(room,depotPlan.left-.223,1.52,z,.05,.42,.34,metal)
    mount.userData.bevel=.012
    box(room,x+.135,1.52,z,.19,.27,.15,shell)
    const reader=new THREE.Group()
    reader.name='Pointeuse · Garage sud'
    reader.position.set(x,badgeArt.readerY,z)
    reader.rotation.y=badgeArt.anchor.yaw
    room.add(reader)
    box(reader,0,0,0,.512,.634,.112,shell).userData.bevel=.029
    box(reader,0,.01,.059,.468,.556,.042,rubber).userData.bevel=.016
    box(reader,0,.305,.06,.515,.025,.13,yellow).userData.bevel=.009
    const led=new THREE.MeshBasicMaterial({toneMapped:false})
    part(reader,0,.275,.081,led,new THREE.BoxGeometry(.37,.012,.007))
    detailParts(reader,'pointeuse',(bar,pin)=>{
      for(const side of [-1,1]) {
        pin(side*.213,-.286,.056,.008,.006,metal,'z')
        for(let i=0;i<6;i++) bar(side*(.026+i*.019),-.286,.056,.011,.019,.005,rubber)
      }
    })
    // Une seule texture pour l'afficheur et le pictogramme sans contact.
    // Aucun changement de texture tant que le même message reste affiché.
    const map=canvasMap(512,576,()=>{})
    const screen=part(reader,0,-.006,.082,new THREE.MeshBasicMaterial({map,toneMapped:false}),
      new THREE.PlaneGeometry(.432,.486))
    screen.name='Afficheur de pointage'
    const c=map.image.getContext('2d')
    const dot=(a,b,r,col)=>{
      c.fillStyle=col
      c.beginPath()
      c.arc(a,b,r,0,2*halfTurn)
      c.fill()
    }
    let previous,shown
    return ()=>{
      const ticket=careerMode && badgeSwipe.confirmation()
      if(ticket) {
        if(shown && ticket.slot===shown.slot && ticket.exit===shown.exit && ticket.name===shown.name && ticket.outfit===shown.outfit) return
        shown=ticket
        led.color.set(badgeArt.confirm(c,ticket))
        previous=undefined
        map.needsUpdate=true
        return
      }
      shown=null
      const state=careerMode?clockInStatus(exitOpen()):null
      if(previous===state || state && previous && state.day===previous.day &&
         state.exit===previous.exit && state.active===previous.active && state.mine===previous.mine &&
         state.count===previous.count && state.total===previous.total) return
      previous=state?{...state}:null
      const {day,active,mine,count,total}=state || {}
      const ready=mine || (active && !state.exit)
      const tone=!state?'#9fb5bd':ready?mint:amber
      led.color.set(tone)
      c.fillStyle='#0a1a25'
      c.fillRect(0,0,512,576)
      c.fillStyle=tone
      c.fillRect(0,0,512,96)
      dot(61,48,32,ink)
      dot(61,48,26,tone)
      c.lineCap=c.lineJoin='round'
      c.lineWidth=7
      c.strokeStyle=ink
      c.beginPath()
      c.moveTo(61,31)
      c.lineTo(61,48)
      c.lineTo(75,55)
      c.stroke()
      lettering(c,state?.exit?'SORTIE':'POINTAGE',291,52,58,ink,355)
      lettering(c,state?'JOUR '+day:'QUAI 07',256,166,68,ivory,446)
      if(!state || ready) {
        lettering(c,!state?'EN VEILLE':state.exit?'À DEMAIN':active?'EN SERVICE':'POINTÉ',256,269,68,tone,448)
      } else {
        c.fillStyle=tone
        c.beginPath()
        c.roundRect(45,228,78,78,12)
        c.fill()
        lettering(c,'E',84,271,59,ink,66)
        lettering(c,'POINTER',303,271,64,tone,304)
      }
      lettering(c,state?'ÉQUIPE   '+count+' / '+total:'MODE LIBRE',256,377,46,ivory,408)
      c.fillStyle=ink
      c.fillRect(0,435,512,141)
      c.strokeStyle=tone
      c.lineWidth=8
      c.beginPath()
      c.roundRect(178,473,91,65,8)
      c.moveTo(180,493)
      c.lineTo(267,493)
      c.stroke()
      for(const r of [22,43,64]) {
        c.beginPath()
        c.arc(276,505,r,-.72,.72)
        c.stroke()
      }
      map.needsUpdate=true
    }
  }

  let staffDoor,refreshClock
  function garage() {
    const {left,right,entryL,entryR,axis,bottom,entryPostL,entryPostR,entryPostWidth,
      staffZ:passage,staffPostAxis,staffPostWidth}=depotPlan
    const width=right-left,length=bottom-south
    const room=new THREE.Group()
    room.name='Garage sud'
    hall.add(room)
    const {bar,finish}=fittings(room)
    // Ce bleu sert aussi aux vitrages. Les profilés sont en acier peint.
    const painted=material(navy,'enamel'),centre=south+.09
    bar(axis,7.4,centre,entryR-entryL,1.2,.34,beam)
    for(const s of [-1,1]) {
      const post=s>0?entryPostR:entryPostL,edge=s>0?right:left
      const face=s>0?entryR:entryL
      // Une seule face à chaque hauteur, y compris sur les bandes de protection.
      // Les pièces restent instanciées par matériau avec les autres profilés.
      const guardHeight=1.36
      bar(post,(8+guardHeight)/2,centre,entryPostWidth,8-guardHeight,.35,painted)
      function band(low,high,colour) {
        bar(face+s*.13,(low+high)/2,centre,.26,high-low,.44,colour)
      }
      let low=0
      for(let j=0;j<5;j++) {
        const start=.0855+j*.253
        band(low,start,rubber)
        band(start,start+.119,yellow)
        low=start+.119
      }
      band(low,guardHeight,rubber)
      bar((post+edge)/2,.55,south+.2,Math.abs(edge-post),1.1,.04,beam)
      bar((post+edge)/2,1.25,south+.2,Math.abs(edge-post),.12,.04,yellow)
      plaque(room,s>0?'DÉPÔT':'GARAGE SUD',axis,7.4,centre+s*.2125,s>0?0:halfTurn,4.52,.83)
    }
    function wall(x,z,yaw,w,count,first) {
      const face=new THREE.Group()
      room.add(face)
      face.position.set(x,0,z)
      face.rotation.y=yaw
      const sheet=box(face,0,4,-.1,w,8,.2,0x9caeb6)
      sheet.geometry=cube.clone()
      const uv=sheet.geometry.attributes.uv
      for(let i=0;i<uv.count;i++) uv.setX(i,uv.getX(i)*w/32)
      hallWindows(face,0,-.10,0,w)
      box(face,0,.55,.013,w,1.1,.04,beam)
      box(face,0,1.25,.013,w,.12,.04,yellow)
      box(face,0,5.27,.013,w,.42,.04,beam)
      for(let i=0;i<count;i++) {
        const along=first===9?depotPlan.slot('base',3).z:bayZ(i)
        const u=yaw===halfTurn?0:(along-z)*Math.sign(-yaw)
        const label=i===4?depotPlan.slot('elec',true).num:number(i+first)
        plaque(face,label,u,3.32,.067,0,1.3,.86,true)
      }
    }
    // The existing south cladding already occupies the first 18 cm. Terminate
    // the two side panels against its back face, not on its visible front.
    const mid=(south+bottom)/2
    const near=passage-staffPostAxis,far=passage+staffPostAxis,track=left-.1
    wall(left,(south+.18+near)/2,quarter,near-south-.18,3,5)
    wall(left,(bottom+far)/2,quarter,bottom-far,1,9)
    bar(track,5.25,passage,.2,5.5,far-near,beam)
    bar(left-.04,.012,passage,.48,.024,1.42,painted)
    for(const s of [-1,1]) {
      const z=passage+s*staffPostAxis
      bar(track,1.83,z,.31,1.34,staffPostWidth,painted)
      bar(track,.58,z,.32,1.16,staffPostWidth,yellow)
      plaque(room,s>0?'PERSONNEL':'GARAGE',track+s*.1425,2.82,passage,s*quarter,1.85,.46)
    }
    staffDoor=new THREE.Group()
    staffDoor.name='Porte du personnel'
    room.add(staffDoor)
    staffDoor.position.set(track,0,passage)
    // Le vantail ferme derrière les montants. Poignées et vitrage doivent
    // tenir dans les 20 cm du mur, même à mi-course.
    box(staffDoor,0,1.255,0,.09,2.51,1.44,beam)
    for(const s of [-1,1]) {
      box(staffDoor,.054*s,1.58,0,.02,1.05,1.15,painted)
      box(staffDoor,.068*s,1.58,0,.017,.95,1.05,0x83a6b0)
      box(staffDoor,.068*s,.9,0,.046,.065,1.04,yellow)
    }
    if(!serverOnly) refreshClock=timeClock(room)
    wall(right,mid+.09,-quarter,length-.18,5,1)
    wall(axis,bottom,halfTurn,width,1,8)
    for(const x of [left+.054,right-.054]) {
      for(const z of [8.6,11.5,14.4,17.3,20.2,24,27.8]) bar(x,4,z,.087,8,.125,beam)
    }
    box(room,axis,8.1,mid,width+.4,.22,length,material(0x71899a,'ceiling'))
    for(let i=0;i<4;i++) {
      const z=south+2.5+5*i
      bar(axis,7.7,z,width,.38,.2,beam)
      for(const dx of [-3.75,3.75]) hallLamps.push(box(room,axis+dx,7.47,z,3.7,.1,.32,0xffffef))
    }
    finish()
    bayMarkings()
  }

  // Six panneaux guidés dans deux rails. En fin de course, chaque
  // panneau se couche sous le plafond au lieu de traverser le toit.
  const sections=[],signals=[]
  let overhead
  function gate() {
    const {gateZ,gateWidth:w,gateHeight:h,gatePostWidth,gatePostAxis}=depotPlan
    const frame=new THREE.Group()
    frame.name='Accès cour · porte est'
    frame.rotation.y=-quarter
    frame.position.set(sideWall,0,gateZ)
    hall.add(frame)
    const {bar,finish}=fittings(frame)
    const glass=material(0x94cfe0,'glass')
    glass.emissive.setHex(0x29414a)
    const red=new THREE.MeshBasicMaterial({color:0xff391e,toneMapped:false})
    const green=new THREE.MeshBasicMaterial({color:0x42ff98,toneMapped:false})
    const dark=new THREE.MeshBasicMaterial({color:0x203841})
    for(let i=0;i<6;i++) {
      const strip=new THREE.Group()
      frame.add(strip)
      sections.push(strip)
      const fittingsRow=fittings(strip)
      const rail=fittingsRow.bar
      rail(0,0,0,w,h/6-.009,.116,0xaecbc9)
      rail(0,-.343,0,w-.016,.04,.143,0x8294a0)
      if(!i) {
        const {y,h,d}=depotPlan.seal
        rail(0,y,0,w,h,d,rubber)
      }
      for(const side of [-1,1]) {
        if(i===2) for(const x of [-1.96,0,1.96]) {
          rail(x,0,side*.075,1.78,.642,.055,rubber)
          rail(x,0,side*.105,1.66,.536,.024,glass)
          rail(x-.49,0,side*.119,.112,.50,.003,0xc0e4eb,-.43*side)
        }
      }
      fittingsRow.finish()
    }
    // Les indications restent lisibles même quand le tablier roule au plafond.
    bar(0,h+.65,0,w+.52,.55,.44,navy)
    plaque(frame,'ACCÈS COUR',0,h+.65,.26,0,3.18,.57)
    plaque(frame,'HALL 01',0,h+.65,-.26,halfTurn,3.18,.57)
    const lens=new THREE.CylinderGeometry(.075,.075,.026,24)
    for(const s of [-1,1]) {
      const x=s*gatePostAxis
      // Le mur va de −20 à 0 cm. Le profil dépasse de 11 cm sur chaque
      // face pour recevoir les feux et les protections du hall et de la cour.
      bar(x,h/2,-.10,gatePostWidth,h,.42,navy)
      bar(x,4.94,2.4,.136,.14,4.8,navy)
      for(const d of [-1,1]) {
        const a=d<0?-.2:0
        bar(x,.761,a+.079*d,.218,1.522,.158,rubber)
        for(let i=0;i<6;i++) bar(x,.115+.25*i,a+.161*d,.215,.13,.025,yellow)
        bar(x,2.615,a+.147*d,.22,.626,.079,rubber)
        for(const k of [-1,1]) {
          const y=2.615+k*.133
          bar(x,y+.101,a+.213*d,.207,.027,.072,navy)
          const light=part(frame,x,y,a+.197*d,dark,lens)
          light.rotation.x=quarter
          signals.push({light,red,green,dark,k,d})
        }
        if(s===1) {
          bar(3.77,1.29,a+.1*d,.34,.54,.19,navy)
          bar(3.77,1.29,a+.22*d,.265,.44,.062,0xd73122)
          bar(3.77,1.3,a+.29*d,.19,.075,.09,0xffefcf)
          plaque(frame,'SECOURS',3.79,1.78,a+.108*d,d===1?0:halfTurn,.96,.235)
        }
      }
    }
    finish()
    crossing()
    // La vue en coupe masque le bardage. Garder la limite mobile et ses feux.
    overhead=new THREE.Group()
    scene.add(overhead)
    overhead.position.set(sideWall,0,gateZ)
    const stop=box(overhead,0,.27,0,.15,.54,w,navy)
    for(let i=0;i<14;i++) box(stop,0,0,(i-6.5)/14,1.06,.4,.037,yellow)
    overhead.userData.stop=stop
    for(const d of [-1,1]) {
      const light=box(overhead,0,.32,3.29*d,.38,.7,.25,red)
      signals.push({light,red,green,dark,k:0,d:0})
    }
  }
  function opening(c,dt) {
    if(!overhead) return
    refreshClock?.()
    let nearby=false
    for(let n=0;n<4 && !nearby;n++) {
      const p=walking.remoteAt(n)
      nearby=!!p && Math.abs(p.x-depotPlan.left)<2.1 && Math.abs(p.z-depotPlan.staffZ)<1.46
    }
    const dest=depotPlan.staffZ+(nearby?1.48:0)
    staffDoor.position.z=approach(staffDoor.position.z,dest,dt*5.5)
    if(staffDoor.position.z!==dest) dirty=true
    const clear=depotPlan.gateClearance(c.gate)>=cour.required(c)
    overhead.visible=!hall.visible
    const owner=lanSelf()
    overhead.userData.stop.visible=!clear || (c.owner>=0 && c.owner!==owner)
    for(const {light,red,green,dark,k,d} of signals) {
      const go=clear && (d?(!c.from || d===-c.from || c.owner<0):c.owner<0 || owner===c.owner)
      light.material=!k?(go?green:red):k>0?(go?dark:red):(go?green:dark)
    }
    for(let i=0;i<sections.length;i++) {
      const p=sections[i],{y,z,a}=depotPlan.gateSection(c.gate,i)
      p.position.y=y
      p.position.z=z
      p.rotation.x=a
    }
  }
  return {build(){garage();gate()},opening}
})()
