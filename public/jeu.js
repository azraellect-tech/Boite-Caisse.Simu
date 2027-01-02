// Les places réseau sont fixes pendant la connexion. L'hôte garde la place zéro.
// Un contexte de conduite n'est actif que pendant un appel synchrone.
const lanRoster=Array.from({length:4},()=>({
  lanPeer:null,lanOther:null,lanModel:null,peerControls:null,lastReceipt:null,lanActions:[],lanHeld:[],
  lastInput:0,lanGuestId:null,lanConnectionId:null,lanParked:null,ackFrame:0,stream:null,inventory:new Map()
}))
const serverOnly=window.quaiLan?.server===true
let lanDedicated=serverOnly
let localLanSlot=1,selectedLanSlot=1
const localPilot=()=>lanRole==='guest' && lanDedicated && localLanSlot===0
const receivedWorld=()=>!!lanOther || (localPilot() && seenFrame>0)
const lanSelf=()=>lanRole==='guest'?localLanSlot:0
const lanRemoteSlot=()=>lanRole==='guest' && selectedLanSlot===localLanSlot?0:selectedLanSlot
const lanSlot=g=>Number.isInteger(g)?g:g?(lanRole==='guest'?localLanSlot:selectedLanSlot || 1):0
const lanGuestKey=g=>lanSlot(g)>1?lanSlot(g):!!lanSlot(g)
function lanWithPeer(slot,fn) {
  const prior=selectedLanSlot
  if(slot===prior) return fn(slot)
  switchLanSlot(slot)
  try {return fn(slot)} finally {switchLanSlot(prior)}
}
function lanTruckAt(i) {
  if(i<0 || i>3) return null
  return i===selectedLanSlot?lanOther || lanPeer:lanRoster[i].lanOther || lanRoster[i].lanPeer
}
function lanEachPeer(fn) {
  const self=lanSelf()
  for(let i=0;i<4;i++) if(i!==self && lanTruckAt(i)) lanWithPeer(i,fn)
}
function lanTrucks() {
  const result=[],self=drivingGuestTruck?selectedLanSlot:lanSelf()
  if(!lanRole && !lanOther && !lanPeer) return result
  for(let slot=0;slot<4;slot++) {
    if(slot===self) continue
    const t=drivingGuestTruck && !slot?lanOther:lanTruckAt(slot)
    if(!t) continue
    result.push({slot,truck:t,model:slot===selectedLanSlot?lanModel:lanRoster[slot].lanModel,
      pedestrian:lanRole==='guest'?t.pedestrian:slot?walking.remoteAt(slot):walking.state})
  }
  return result
}
function lanCarrying(p) {
  if(!p) return false
  if(lanOther?.cargo===p) return true
  if(!lanRole) return false
  for(let i=1;i<=3;i++) if(i!==selectedLanSlot && i!==lanSelf() && lanRoster[i].lanOther?.cargo===p) return true
  return false
}
function lanInventory(slot) {
  if(slot===0) return purchases
  if(localPilot()) return lanRoster[slot].inventory
  return slot===(lanSelf() || selectedLanSlot)?guestPurchases:lanRoster[slot].inventory
}
function lanProfile(slot) {
  return slot===0?lanHostId:slot===selectedLanSlot?lanGuestId:lanRoster[slot].lanGuestId
}
const gameVersion=window.quaiLan?.version || document.querySelector('meta[name=quai-version]').content
for(const label of document.querySelectorAll('.version')) label.textContent='v'+gameVersion
if(window.quaiLan?.revision) {
  for(const label of document.querySelectorAll('#front .version')) label.append(' · '+window.quaiLan.revision)
}
document.title='Quai 07 · v'+gameVersion
const canvas = document.querySelector('canvas')
// Les collisions et les poses utilisent les matrices de Three, indépendantes du GPU.
const renderer = serverOnly ? {
  domElement:canvas,capabilities:{isWebGL2:false,getMaxAnisotropy:()=>1},
  shadowMap:{render(){}},getContext:()=>null,setSize(){},
  info:{render:{calls:0,triangles:0},memory:{}}
} : new THREE.WebGLRenderer({canvas, antialias:true})

canvas.addEventListener('webglcontextrestored',()=>{
  dirty=true
  courPreparation.invalidate()
})
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x15252e)
const lighting=createWarehouseLighting(renderer,scene)
const indirect=createIndirectLighting()
const particles=createAirEffects(scene)
const camera = new THREE.OrthographicCamera(-10,10,5.6,-5.6,.1,270)
const sky=new THREE.HemisphereLight(0xe4efff,0xc0b4a9,1.66)
scene.add(sky)
const sun = new THREE.DirectionalLight(0xfff0d8,2.36)
sun.position.set(-13,31,-3)
sun.target.position.set(0,0,-12)
scene.add(sun,sun.target)
const fill=new THREE.DirectionalLight(0xaccfff,.88)
fill.position.set(4,4,-6)
scene.add(fill)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=THREE.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-26,right:26,bottom:-26,top:26,near:1,far:65})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(2048,2048)
sun.shadow.normalBias=.026
sun.shadow.bias=-.00015

// One set of locally generated textures, shared by every instance and camera.
// The fixed seed keeps marks in the same place after a restart.
function buildFinishes() {
  let seed=707
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function surface(w,h,paint) {
    const c=document.createElement('canvas')
    c.width=w
    c.height=h
    paint(c.getContext('2d'),w,h)
    const map=new THREE.CanvasTexture(c)
    map.colorSpace=THREE.SRGBColorSpace
    map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
    return map
  }
  function noise(ctx,w,h,base,amount) {
    const img=ctx.createImageData(w,h)
    for(let i=0;i<img.data.length;i+=4) {
      const v=base+amount*(rand()-.5)
      img.data[i]=img.data[i+1]=img.data[i+2]=v
      img.data[i+3]=255
    }
    ctx.putImageData(img,0,0)
  }
  function edge(ctx,w,h,alpha) {
    for(let i=0;i<2;i++) {
      const g=ctx.createLinearGradient(0,0,i?0:w,i?h:0)
      for(const [t,a] of [[0,alpha],[.018,.04],[.18,0],[.8,0],[1,alpha]])
        g.addColorStop(t,'rgba(22,16,14,'+a+')')
      ctx.fillStyle=g
      ctx.fillRect(0,0,w,h)
    }
  }
  function glow(ctx,x,y,r,color) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color)
    g.addColorStop(1,'transparent')
    ctx.fillStyle=g
    ctx.fillRect(x-r,y-r,2*r,2*r)
  }
  const slab=surface(2048,2048,(ctx,w,h)=>{
    noise(ctx,w,h,198,54)
    // Mottled concrete, from pour-scale variations down to sand grains.
    for(const n of [16,64,256,1024]) {
      const layer=document.createElement('canvas')
      layer.width=layer.height=n
      noise(layer.getContext('2d'),n,n,187,172)
      ctx.globalAlpha=.16
      ctx.drawImage(layer,0,0,w,h)
    }
    ctx.globalAlpha=1
    for(let i=0;i<12000;i++) {
      ctx.fillStyle=rand()<.5?'#4a403239':'#ffffff41'
      ctx.fillRect(rand()*w,rand()*h,rand()*3,rand()*2)
    }
    for(let i=0;i<42;i++) {
      const x=rand()*w,y=rand()*h,r=110+rand()*200,a=rand()*6.28,angle=.25+rand()*1.5
      for(const offset of [0,65]) for(let j=0;j<6;j++) {
        ctx.beginPath()
        ctx.arc(x,y,r+offset+rand()*11,a+rand()*.1,a+angle)
        ctx.lineWidth=1+rand()*4
        ctx.strokeStyle='rgba(35,30,27,.042)'
        ctx.stroke()
      }
    }
    for(let y=120;y<h;y+=360) for(let x=180;x<w;x+=416)
      glow(ctx,x,y,305,'#fff7dd63')
    edge(ctx,w,h,.44)
  })
  const steelGrain=surface(256,128,(ctx,w,h)=>{
    noise(ctx,w,h,241,26)
    for(let i=0;i<150;i++){
      ctx.fillStyle=rand()<.5?'#2329280b':'#ffffff46'
      ctx.fillRect(rand()*w,rand()*h,rand()*128,1)
    }
    edge(ctx,w,h,.23)
  })
  const timber=surface(128,512,(ctx,w,h)=>{
    noise(ctx,w,h,230,50)
    for(let i=0;i<430;i++){
      const x=rand()*w,y=rand()*h
      ctx.fillStyle=rand()<.5?'#7329002b':'#fff4c752'
      ctx.fillRect(x,y,rand()*2,rand()*260-130)
    }
    for(const y of [26,256,486]) for(const x of [30,98]) {
      ctx.fillStyle='#504438'
      ctx.beginPath()
      ctx.arc(x,y,4,0,Math.PI*2)
      ctx.fill()
    }
    edge(ctx,w,h,.38)
  })
  const paper=surface(512,512,(ctx,w,h)=>{
    noise(ctx,w,h,237,42)
    ctx.fillStyle='#60350c0d'
    for(let x=0;x<w;x+=4) ctx.fillRect(x,0,1,h)
    for(let i=0;i<2300;i++) ctx.fillRect(rand()*w,rand()*h,rand()*7,1)
    edge(ctx,w,h,.4)
  })
  const carton=surface(512,512,(ctx,w,h)=>{
    ctx.drawImage(paper.image,0,0)
    ctx.fillStyle='#c79046'
    ctx.globalCompositeOperation='multiply'
    ctx.fillRect(0,0,w,h)
    ctx.globalCompositeOperation='source-over'
    ctx.fillStyle='#ffe0a872'
    ctx.fillRect(229,0,54,60)
    ctx.fillRect(229,475,54,37)
    ctx.fillStyle='#553918'
    for(const x of [368,404]) {
      ctx.fillRect(x-5,400,10,40)
      ctx.beginPath()
      ctx.moveTo(x,375)
      ctx.lineTo(x-15,403)
      ctx.lineTo(x+15,403)
      ctx.fill()
    }
    ctx.fillRect(351,445,70,6)
    ctx.strokeStyle=ctx.fillStyle
    ctx.lineWidth=4
    ctx.strokeRect(343,367,86,94)
    ctx.fillRect(0,5,w,3)
    ctx.fillRect(0,h-8,w,3)
  })
  // Le carton lointain du rétro conserve le contraste du papier sans
  // inventer de référence. Les palettes proches gardent leur vraie étiquette.
  const rearCarton=surface(128,128,(ctx,w,h)=>{
    ctx.drawImage(carton.image,0,0,w,h)
    ctx.fillStyle='#fffcf0'
    ctx.fillRect(30,28,68,56)
    ctx.fillStyle='#f6ad38'
    ctx.fillRect(30,28,68,10)
    ctx.fillStyle='#493f37'
    for(const x of [38,46,54,67,74,83]) ctx.fillRect(x,68,3,12)
  })
  const lid=surface(512,512,(ctx,w,h)=>{
    ctx.drawImage(paper.image,0,0)
    ctx.fillStyle='#d19951'
    ctx.globalCompositeOperation='multiply'
    ctx.fillRect(0,0,w,h)
    ctx.globalCompositeOperation='source-over'
    ctx.fillStyle='#f9cf88b0'
    ctx.fillRect(229,0,54,h)
    ctx.fillStyle='#5e401c'
    ctx.fillRect(255,0,2,h)
  })
  const upright=surface(32,1024,(ctx,w,h)=>{
    noise(ctx,w,h,245,18)
    for(let y=4;y<h;y+=23) for(const x of [6,21]) {
      ctx.fillStyle='#ffffff'
      ctx.fillRect(x,y,6,14)
      ctx.fillStyle='#22282d'
      ctx.fillRect(x,y,6,11)
    }
    edge(ctx,w,h,.47)
  })
  const siding=surface(512,128,(ctx,w,h)=>{
    noise(ctx,w,h,235,16)
    for(let i=0;i<w;i+=16) {
      ctx.fillStyle='#121f3345'
      ctx.fillRect(i,0,3,h)
      ctx.fillStyle='#ffffff'
      ctx.fillRect(i+3,0,3,h)
    }
    edge(ctx,w,h,.25)
  })
  const shutter=surface(512,64,(ctx,w,h)=>{
    noise(ctx,w,h,231,15)
    for(let y=5;y<h;y+=18){
      ctx.fillStyle='#26344845'
      ctx.fillRect(0,y,w,3)
      ctx.fillStyle='white'
      ctx.fillRect(0,y+3,w,2)
    }
    edge(ctx,w,h,.28)
  })
  const tread=surface(1024,128,(ctx,w,h)=>{
    noise(ctx,w,h,215,48)
    for(let x=-32;x<=w;x+=32) {
      ctx.beginPath()
      ctx.moveTo(x,0)
      ctx.lineTo(x+23,64)
      ctx.lineTo(x,128)
      ctx.strokeStyle='#ffffff'
      ctx.lineWidth=15
      ctx.stroke()
      ctx.strokeStyle='#333333'
      ctx.lineWidth=11
      ctx.stroke()
    }
    ctx.fillStyle='#292929'
    ctx.fillRect(0,60,w,8)
    edge(ctx,w,h,.45)
  })
  // The lens wraps once around the lamp. Its brightest strip faces local +Z.
  const reflector=surface(256,64,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,w,0)
    for(const [t,color] of [[0,'#292929'],[.32,'#666666'],[.44,'#bdbdbd'],[.5,'#ffffff'],
                            [.56,'#bdbdbd'],[.68,'#666666'],[1,'#292929']])
      g.addColorStop(t,color)
    ctx.fillStyle=g
    ctx.fillRect(0,0,w,h)
    for(let i=0;i<h;i+=8) {
      ctx.fillStyle='#24242455'
      ctx.fillRect(0,i,w,2)
      ctx.fillStyle='#d9d9d929'
      ctx.fillRect(0,i+2,w,1)
    }
  })
  const bloom=surface(256,256,(ctx,w,h)=>{
    const glow=ctx.createRadialGradient(128,128,0,128,128,128)
    for(const [t,color] of [[0,'#ffffffff'],[.065,'#ffffffef'],[.16,'#ffffffa3'],
                            [.36,'#ffffff44'],[.7,'#ffffff0d'],[1,'#ffffff00']])
      glow.addColorStop(t,color)
    ctx.fillStyle=glow
    ctx.fillRect(0,0,w,h)
    // A soft horizontal glint at the centre of the hotspot.
    ctx.translate(128,128)
    ctx.scale(1,.045)
    ctx.globalAlpha=.38
    ctx.drawImage(ctx.canvas,0,0,w,h,-128,-128,w,h)
  })
  const contact=surface(128,128,ctx=>{
    const g=ctx.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#080e15eb')
    g.addColorStop(.64,'#090e1692')
    g.addColorStop(1,'#090e1600')
    ctx.fillStyle=g
    ctx.fillRect(0,0,128,128)
  })
  const footShade=surface(128,128,ctx=>{
    glow(ctx,64,64,65,'#09111bea')
    for(const x of [20,64,108]) for(const y of [20,64,108]) glow(ctx,x,y,20,'#030915f5')
  })
  const hazard=surface(256,32,(ctx,w,h)=>{
    ctx.fillStyle='#ffb914'
    ctx.fillRect(0,0,w,h)
    ctx.transform(1,0,-.58,1,0,0)
    ctx.fillStyle='#20262e'
    for(let i=0;i<=w;i+=32) ctx.fillRect(i,0,16,h)
  })
  const badge=surface(256,96,ctx=>{
    ctx.fillStyle='#182027'
    ctx.fillRect(0,0,256,96)
    ctx.fillStyle='#f5b017'
    for(let i=0;i<3;i++){
      ctx.save()
      ctx.transform(1,0,-.4,1,44+i*22,0)
      ctx.fillRect(0,0,12,96)
      ctx.restore()
    }
    ctx.fillStyle='white'
    ctx.font='italic 900 84px sans-serif'
    ctx.fillText('07',111,79)
  })
  return {slab,steelGrain,timber,paper,carton,rearCarton,lid,upright,siding,shutter,tread,contact,footShade,hazard,badge,reflector,bloom}
}

const finish=serverOnly?Object.fromEntries(
  'slab steelGrain timber paper carton rearCarton lid upright siding shutter tread contact footShade hazard badge reflector bloom'
    .split(' ').map(key=>[key,new THREE.Texture()])):buildFinishes()
const cube = new THREE.BoxGeometry()
const graphics=createGraphics(renderer,finish,cube)
const materials = new Map()
const steel=0x304052, rubber=0x20232a, yellow=0xffb113, orange=0xf86c23
const metalColours=new Set([0x91a1ac,0x8294a0,0x879baa,0xb7c5c6,0xc1cfdd,0x899aa4,0x9aaab0,
  0xb9c9cc,0x728697,0x8cabb5,0xb7c7cf,0x98aaba,0x89959e,0xdbe0de,0xe3e6e1,0xc3cdd5,0x899cac])
function material(color,surface) {
  if(color.isMaterial) return color
  const key=surface?color+'/'+surface:color
  if(!materials.has(key)) {
    const wood=color===0x98592c || color===0xe4ac69
    const map=wood?finish.timber:color===0x244864?finish.upright:
      color===0x9caeb6?finish.siding:[0x7890a0,0x718494,0xc0ccd0].includes(color)?finish.shutter:finish.steelGrain
    const matte=wood || color===rubber || color===0x101b23
    const lamp=color===0xffffef || color===0xffffdc
    const m=new THREE.MeshPhongMaterial({color,map,shininess:matte?8:40,
      specular:matte?0x111111:0x505560,emissive:lamp?0xfffce5:0})
    if(!surface && map===finish.steelGrain) {
      if(metalColours.has(color)) surface='metal'
      else if([rubber,0x272a2c,0x141b21,0x142029].includes(color)) surface='rubber'
      else if([0x101b23,0x223342].includes(color)) surface='resin'
      else if([0x143348,0x58a4bd].includes(color)) surface='glass'
      else if(lamp || color===0xf4321e || color===0xfc4737) surface='lens'
    }
    if(surface) m.userData.surface=surface
    materials.set(key,m)
  }
  return materials.get(key)
}
function part(parent,x,y,z,color,geometry=cube) {
  const mesh = new THREE.Mesh(geometry,material(color))
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
}
function box(parent,x,y,z,w,h,d,color) {
  const mesh=part(parent,x,y,z,color)
  mesh.scale.set(w,h,d)
  return mesh
}
function floor(x,z,w,d,color,height=.012) {
  return box(scene,x,height,z,w,.008,d,material(color,'paint'))
}
function sign(text,x,y,z,width,color,flat=false) {
  const c=document.createElement('canvas')
  c.width=512
  c.height=96
  const ctx=c.getContext('2d')
  ctx.font='900 72px sans-serif'
  ctx.textAlign='center'
  ctx.fillStyle=color
  ctx.fillText(text,256,75)
  const map=new THREE.CanvasTexture(c)
  map.colorSpace=THREE.SRGBColorSpace
  const label=new THREE.Mesh(new THREE.PlaneGeometry(width,width*96/512),new THREE.MeshBasicMaterial({map,transparent:true}))
  label.position.set(x,y,z)
  if(flat) label.rotation.x=-Math.PI/2
  scene.add(label)
  return label
}

// Floor coordinates in metres. The receiving apron stays at z = 0.
// Two 1.40 m pallets with 30 cm between them and at each upright.
const palletWidth=1.4, margin=.30, postWidth=.15
const spacing=2*palletWidth+3*margin+postWidth
const rowHalfWidth=3*spacing, aisleX=rowHalfWidth+2.5
const sideWall=rowHalfWidth+5.6, dockX=sideWall-4
const expansionDepth=12, compactNorth=-20, expandedNorth=compactNorth-expansionDepth, south=8
const annexNorth=expandedNorth-expansionDepth, centreZ=(compactNorth+south)/2
const depth=south-compactNorth
const garageWalls=depotPlan.walls()
let north=compactNorth, legacyRowC=false
const northExtension=new THREE.Group(), annex=new THREE.Group(), backWall=new THREE.Group()
scene.add(northExtension,annex,backWall)
northExtension.visible=annex.visible=false
backWall.position.z=north
const paving=new THREE.MeshPhongMaterial({color:0xb1b5b7,map:finish.slab,shininess:14,specular:0x31343a})
function buildFloor(parent,start,end,x=0,width=2*sideWall) {
  const centre=(start+end)/2,length=end-start
  box(parent,x,-.22,centre,width,.44,length,steel)
  const slab=floor(x,centre,width,length,paving,0)
  const shape=slab.userData.slab=cube.clone()
  const {uv,position}=shape.attributes
  const lightUv=uv.clone()
  for(let i=0;i<uv.count;i++) {
    const z=centre+position.getZ(i)*length
    const u=.5+(x+position.getX(i)*width)/(2*sideWall)
    lightUv.setXY(i,u,(z-annexNorth)/(depotPlan.bottom-annexNorth))
    uv.setXY(i,u,(depotPlan.bottom-z)/(depotPlan.bottom-annexNorth))
  }
  shape.setAttribute('quaiLightUv',lightUv)
  slab.userData.plain=cube.clone().setAttribute('quaiLightUv',lightUv.clone())
  parent.add(slab)
  lighting.registerSlab(slab)
  for(let i=Math.ceil((x-width/2)/4)*4;i<x+width/2;i+=4) parent.add(floor(i,centre,.022,length,0x71838e))
  for(let i=start+2;i<end;i+=4) parent.add(floor(x,i,width,.022,0x71838e))
  if(start>=south) return
  for(const s of [-1,1]) {
    parent.add(floor(s*(sideWall-.3),centre,.1,length,yellow))
    for(let i=annexNorth+4;i<-4;i+=1.5)
      if(i-.36>=start && i+.36<=end) parent.add(floor(s*aisleX,i,.08,.72,0xf5ebca))
  }
}
buildFloor(scene,compactNorth,south)
buildFloor(northExtension,expandedNorth,compactNorth)
buildFloor(annex,annexNorth,expandedNorth)
buildFloor(scene,south,depotPlan.bottom,depotPlan.axis,depotPlan.right-depotPlan.left)
backWall.add(floor(0,.3,2*sideWall-.5,.10,yellow))
for(const [a,b] of [[-sideWall+.25,depotPlan.entryL],[depotPlan.entryR,sideWall-.25]])
  floor((a+b)/2,south-.3,b-a,.10,yellow)
box(backWall,0,1.5,0,2*(aisleX-1.77),3,.18,steel)
sign('QUAI  07',8,.04,7.3,5,'white',true)
for(const s of [-1,1]) {
  for(let i=.6-rowHalfWidth;i<rowHalfWidth;i+=1.2) floor(i,s*1.65,.68,.07,0xf5ebca)
  const edge=sideWall-aisleX-1.77
  box(backWall,(sideWall-edge/2)*s,1.5,0,edge,3,.18,steel)
}

const safetyStrip=new THREE.MeshPhongMaterial({map:finish.hazard})
const ground=.045, pitchHeight=1.90, deck=.14, palletHeight=1.38
const tiers=[0,pitchHeight,2*pitchHeight,5.70]
// Le porte-à-faux est réservé au haut de A, avec deux zones utiles de
// 1,50 m. Les passages et les places des trois niveaux d’origine restent libres.
const upperExtra=1.5
const halfDepth=1.05, bayHalfWidth=(spacing-postWidth)/2, floorStripe=.10
const rackMark='#b6cbd6'
function buildRow(letter,z,parent=scene) {
  const markFloor=(...args)=>parent.add(floor(...args))
  const floorLabel=(...args)=>parent.add(sign(...args))
  const edge=parseInt(rackMark.slice(1),16)
  const frame=new THREE.Group()
  parent.add(frame)
  const row={frame,z,bays:[],posts:[],guards:[],bounds:rect(0,z,0,rowHalfWidth+postWidth/2,halfDepth)}
  row.levels=letter==='A'?tiers:tiers.slice(0,3)
  if(letter==='A') row.upper=rect(0,z-upperExtra/2,0,row.bounds.w,halfDepth+upperExtra/2)
  for(let i=0;i<=6;i++) {
    const x=(i-3)*spacing
    if(row.upper) {
      // Consoles triangulées, arrêt arrière et lisse orange de repérage.
      box(frame,x,5.49,z-halfDepth-upperExtra/2,.12,.17,upperExtra,0x244864)
      box(frame,x,5.03,z-halfDepth-.65,.10,.10,1.58,0x647987).rotation.x=.57
      box(frame,x,5.88,z-halfDepth-upperExtra+.05,.11,.73,.11,0x244864)
    }
    for(const side of [-1,1]) {
      const rail=z+side*(halfDepth-.055)
      box(frame,x,2.9,rail,.11,5.8,.11,0x244864)
      row.guards.push(box(parent,x,.24,rail,postWidth,.48,postWidth,material(yellow,'guard')))
      row.posts.push(rect(x,rail,0,postWidth/2,postWidth/2))
    }
    for(let j=0;j<3;j++)
      box(frame,x,.998+j*1.9,z,.054,.064,2.52,0x647987).rotation.x=j===1?.7:-.7
    for(const h of [.14,1.85,3.75,5.65]) box(frame,x,h,z,.085,.08,2,steel)
  }
  for(let i=0;i<6;i++) {
    const x=(i-2.5)*spacing
    const id=letter+'0'+(i+1)
    // Include exact edge and corner contact in stock without changing the
    // strict collision checks used by the truck.
    const zone=rect(x,z,0,bayHalfWidth+1e-10,halfDepth+1e-10)
    const upper=row.upper && rect(x,row.upper.z,0,zone.w,row.upper.d+1e-10)
    row.bays.push({x,z,id,row,zone,upper})
    markFloor(x,z,2*bayHalfWidth,2*halfDepth,0x37637a,.031)
    for(const side of [-1,1]) markFloor(x+side*(spacing/2-.2),z+1.36,.06,.6,0xf6ca64)
    // Painted reference marks only. Placement stays continuous.
    for(const side of [-1,1]) {
      const centre=x+side*(palletWidth+margin)/2
      markFloor(centre,z+halfDepth+.12,.18,.22,0xfff1cc)
      for(const y of row.levels.slice(1))
        box(frame,centre,ground+y-deck/2,z+halfDepth+.024,.18,.095,.006,0xfff1cc)
    }
    for(const y of row.levels.slice(1)) {
      const extra=y===tiers[3]?upperExtra:0
      box(frame,x,ground+y-deck/2,z-extra/2,spacing,deck,2*halfDepth+extra,0x587184)
      if(extra) {
        box(frame,x,ground+y+.002,z-extra/2,spacing,.004,.055,yellow)
        box(frame,x,ground+y+.26,z-halfDepth-extra+.04,spacing,.08,.08,orange)
      }
      box(frame,x,ground+y-deck/2,z+halfDepth,spacing,deck,.045,edge)
      box(frame,x,ground+y+.08,z-halfDepth-extra+.04,spacing,.16,.08,steel)
    }
    for(const side of [-1,1]) for(const y of row.levels.slice(1)) {
      const pin=x+side*(spacing/2-.121)
      box(frame,pin,ground+y-.069,z+halfDepth+.027,.124,.211,.015,orange)
      box(frame,pin,ground+y-.069,z+halfDepth+.04,.047,.047,.015,0x9aaab0)
    }
    box(frame,x,5.65,z+halfDepth-.055,spacing,.24,.1,0x1b3649)
    frame.add(sign(id,x,5.65,z+halfDepth+.01,1.6,rackMark))
    markFloor(x,z+halfDepth-floorStripe/2,2*bayHalfWidth,floorStripe,edge,.035)
    floorLabel(id,x,.055,z+1.41,2,'white',true)
  }
  for(const s of [-1,1]) floorLabel(letter,s*(rowHalfWidth+1.18),.04,z+2,4.5,rackMark,true)
  rackHardware(frame,parent,z,row.levels)
  // Keep opacity independent of shared forklift and warehouse materials.
  const surfaces=new Map()
  for(const mesh of frame.children) {
    if(!surfaces.has(mesh.material)) surfaces.set(mesh.material,mesh.material.clone())
    mesh.material=surfaces.get(mesh.material)
  }
  row.surfaces=[...surfaces.values()]
  return row
}
const storageRows=[buildRow('A',-6.6),buildRow('B',-18.6),
  buildRow('C',-30.6,northExtension),buildRow('D',annexNorth+1.4,annex)]
const rows=storageRows.slice(0,2)
const bays=rows.flatMap(row=>row.bays)
const posts=rows.flatMap(row=>row.posts)
function storageRowCount(legacy,owned) {
  if(!legacy && !owned('rackc')) return 2
  return owned('annex')?4:3
}
function warehouseSouth() {
  return south
}
// Both shutters roll into their lintel, one panel at a time.
function shutter(parent,width,height,z,color) {
  const door=new THREE.Group()
  parent.add(door)
  const n=12, step=height/n
  for(let i=0;i<n;i++) {
    const panel=box(door,0,(i+.5)*step,z,width,step-.012,.065,i===0?yellow:color)
    if(color===0x718494) doorHardware(panel,false,i)
  }
  return door
}
function openShutter(door,height,progress) {
  door.position.y=height*progress
  for(const panel of door.children) panel.visible=panel.position.y+door.position.y<height
}
// A full-length rig can have a plain deck or an integrated powered bed.
// The batch rotates only while the load is actually travelling.
function rollerBed(parent,length) {
  const radius=.058,count=Math.floor(length/.14)
  const bank=new THREE.InstancedMesh(new THREE.CylinderGeometry(radius,radius,2.29,12),
    material(0x99acba,'metal'),count)
  const axle=new THREE.Matrix4().makeRotationZ(Math.PI/2),spin=new THREE.Matrix4()
  let previous
  const turn=advance=>{
    if(previous===advance) return
    previous=advance
    spin.makeRotationX(-advance/radius).multiply(axle)
    for(let i=0;i<count;i++) bank.setMatrixAt(i,spin.setPosition(0,ground-radius,-.09-i*.14))
    bank.instanceMatrix.needsUpdate=true
  }
  turn(0)
  bank.name='Plancher à rouleaux'
  bank.userData.noShadow=true
  parent.add(bank)
  return turn
}
function semiTrailer(side,cutSide=1) {
  const vehicle=new THREE.Group()
  const paint=side<0 ? 0x00899d : 0xe95529
  const ivory=0xe6ece7, glass=0x143348
  const wheels=[]
  const cutaway=new THREE.Group(),cab=new THREE.Group()
  vehicle.add(cutaway,cab)
  const bodyLength=semi.length,extension=bodyLength-4.69
  cab.position.z=-extension
  const center=-2.35-extension/2
  box(vehicle,0,-.933,-3.6-extension/2,2.52,.009,6.81+extension,0x1d303b)
  box(vehicle,0,-.25,-3.6-extension/2,1.64,.34,6.98+extension,steel)
  const deck=box(vehicle,0,-.065,-2.36-extension/2,2.72,.21,4.76+extension,0x617484)
  const powered=new THREE.Group()
  vehicle.add(powered)
  const turnRollers=rollerBed(powered,bodyLength-.14)
  for(const s of [-1,1]) box(powered,1.16*s,.026,-bodyLength/2,.045,.054,bodyLength-.14,0x4bddab)
  powered.add(sign('TAPIS',0,1.73,-bodyLength+.15,1.58,'#8fffd0'))
  function equip(enabled) {
    powered.visible=enabled
    deck.position.y=enabled?-.13:-.065
  }
  box(vehicle,0,1.38,-4.66-extension,2.72,2.76,.12,0x51677a)
  box(cutaway,0,2.76,center,2.8,.12,bodyLength+.09,ivory)
  for(let i=0;i<Math.round(bodyLength/.93);i++) box(cutaway,0,2.83,-.47-i*.93,2.59,.025,.052,0xb7c7cf)
  panelBox(cab,0,1.16,-5.95,2.52,2.5,1.98,.14,paint)
  panelBox(cab,0,2.39,-5.94,2.58,.2,2.02,.094,paint)
  box(cab,0,1.57,-6.96,2.33,.91,.06,glass)
  box(cab,0,.4,-6.98,1.56,.54,.08,rubber)
  box(cab,0,-.14,-7,2.56,.28,.13,steel)
  const tyre=new THREE.CylinderGeometry(.43,.43,.32,20)
  const hub=new THREE.CylinderGeometry(.24,.24,.34,16)
  for(const s of [-1,1]) {
    const wall=s===cutSide?cutaway:vehicle
    box(wall,s*1.30,1.37,center,.12,2.74,bodyLength,new THREE.MeshPhongMaterial({color:ivory,map:finish.siding}))
    box(wall,s*1.23,1.37,center,.025,2.72,4.6+extension,0x455b70)
    for(const y of [.42,1.93]) box(wall,s*1.205,y,center,.036,.065,4.57+extension,0x899cac)
    box(wall,s*1.37,1.2,center,.025,.75,4.65+extension,paint)
    box(wall,s*1.37,.64,center,.025,.09,4.65+extension,steel)
    for(let i=0;i<Math.floor(bodyLength/.75);i++) box(wall,s*1.37,.178,-.42-.75*i,.018,.072,.44,0xffc442)
    box(wall,s*1.294,2.58,.067,.088,.26,.024,0xfc4737)
    for(let i=0;i<3;i++)
      box(wall,s*1.39,1.2,-3.67+.4*i,.025,.62,.18,ivory).rotation.x=.4
    box(wall,s*1.3,1.39,0,.15,2.78,.11,steel)
    box(wall,s*1.12,-.09,.04,.32,.13,.06,0xff402a)
    box(cab,s*1.27,1.61,-6.13,.05,.85,1.25,glass)
    box(cab,s*1.28,.75,-6.05,.05,.1,.4,ivory)
    box(cab,s*1.39,1.52,-6.68,.22,.46,.17,steel)
    box(cab,s*1.04,.34,-7,.35,.2,.08,ivory)
    for(const z of [-2.2,-3.25,-4.3,-4.14-extension,-6.18-extension]) {
      const axle=new THREE.Group()
      axle.position.set(s*1.16,-.51,z)
      vehicle.add(axle)
      part(axle,0,0,0,rubber,tyre).rotation.z=Math.PI/2
      part(axle,0,0,0,0x98aaba,hub).rotation.z=Math.PI/2
      box(axle,s*.18,0,0,.03,.31,.06,steel)
      wheels.push(axle)
    }
  }
  const rear=shutter(vehicle,2.47,2.68,.02,0xc0ccd0)
  return {vehicle,rear,wheels,cutaway,turnRollers,equip,surfaces:fadeMaterials(vehicle)}
}
const exitWidth=3.06, exitDepth=2.68
const sideDockZ=0,westDockZ=-12.6
// The two processing lines continue through the back wall. Cut away
// their roof and near walls in exterior views so the load stays visible.
function processingLine(portal) {
  const tunnel=new THREE.Group(),shell=new THREE.Group()
  portal.add(tunnel)
  tunnel.add(shell)
  const length=19,mid=-length/2
  box(tunnel,0,-.17,mid,3.54,.32,length,steel)
  box(tunnel,0,.012,mid,2.84,.041,length,0x172a31)
  box(shell,0,3.16,mid,3.56,.16,length,steel)
  for(const s of [-1,1]) {
    box(shell,1.74*s,1.53,mid,.10,3.08,length,0x9caeb6)
    box(tunnel,1.49*s,.076,mid,.12,.17,length,0x526472)
    box(tunnel,1.49*s,.166,mid,.076,.02,length,0x75edc1)
    for(let i=0;i<5;i++) {
      const along=-1.9-i*3.47
      box(shell,1.64*s,1.56,along,.1,3.12,.14,steel)
      box(shell,1.41*s,2.96,along,.22,.07,1.62,0xffffef)
      box(tunnel,1.49*s,.18,along,.088,.012,.43,yellow)
    }
  }
  const backdrop=tunnelGags.installBackdrop(tunnel,length)
  const strips=new THREE.InstancedMesh(cube,material(0x617d82,'rubber'),63)
  const m=new THREE.Matrix4().makeScale(2.76,.009,.071)
  for(let i=0;i<strips.count;i++) strips.setMatrixAt(i,m.setPosition(0,.039,-.1-i*.28))
  strips.userData.noShadow=true
  tunnel.add(strips)
  return {tunnel,shell,strips,backdrop,surfaces:[]}
}
function shippingDock(id,side,wallX=side*aisleX,wallZ=north,angle=0) {
  const frame=rect(wallX,wallZ,angle)
  const {x,z}=offset(frame,0,1.96)
  const portal=new THREE.Group()
  portal.position.set(wallX,0,wallZ)
  portal.rotation.y=-angle
  scene.add(portal)
  const processing=angle===0
  const green=0x39ffac
  const door=shutter(portal,3.54,3.15,0,0x718494)
  dockHardware(portal,'out',0,0,0)
  box(portal,0,3.32,0,4,.46,.43,0x193b48)
  box(portal,0,3.074,.095,3.54,.114,.05,safetyStrip)
  for(const s of [-1,1]) box(portal,1.584*s,3.32,.236,.502,.123,.082,0xffffef)
  portal.add(sign(id+(processing?' / TRI':' / TAPIS'),0,3.32,.22,2.4,'#7cffc0'))
  portal.add(floor(0,1.96,exitWidth,exitDepth,green,.018))
  portal.add(floor(0,1.96,2.85,2.47,0x23505a,.024))
  portal.add(sign(processing?'TRAITEMENT':'CAMION',0,.030,2.9,2.34,'white',true))
  for(const s of [-1,1]) {
    box(portal,1.86*s,1.58,0,.22,3.16,.44,steel)
    for(let j=0;j<5;j++) box(portal,1.86*s,.14+j*.26,.24,.22,.13,.07,yellow)
    for(let j=0;j<2;j++)
      box(portal,.23*s,.030,1.18+j*.42,.57,.003,.12,green).rotation.y=-s*.51
  }
  let transport
  if(processing) {
    transport=processingLine(portal)
    openShutter(door,3.15,1)
  } else {
    transport=semiTrailer(side)
    transport.equip(true)
    box(portal,0,-1.03,-17,6.6,.18,34,0x354854)
    for(const s of [-1,1]) box(portal,1.67*s,-.93,-16,.09,.01,31,0xffd57a)
    portal.add(transport.vehicle)
  }
  const belt=new THREE.Group()
  portal.add(belt)
  box(belt,0,.032,.5,2.66,.006,1,rubber)
  for(const s of [-1,1]) box(belt,1.34*s,.038,.5,.065,.01,1,yellow)
  const slats=Array.from({length:24},()=>box(portal,0,.04,0,2.58,.008,.083,0x8cabb5))
  return {id,x,z,frame,portal,door,belt,slats,...transport}
}
const baseExits=[shippingDock('E01',-1),shippingDock('E02',1)]
const reliefDock=shippingDock('E03',1,sideWall,sideDockZ,Math.PI/2)
const exits=baseExits.slice()
reliefDock.portal.visible=false
function dockHasOpened(s) {
  return s.campaignDockDay!==undefined
}
function syncCampaignDock(open=careerMode && dockHasOpened(shift)) {
  if(open===exits.includes(reliefDock)) return
  reliefDock.portal.visible=open
  dirty=true
  if(open) {
    resetExit(reliefDock)
    exits.push(reliefDock)
  } else {
    resetExit(exits.pop())
  }
}
function receivingDock(id,z) {
  const x=-dockX
  const door=new THREE.Group(),belt=new THREE.Group()
  scene.add(door,belt)
  floor(x,z,2.3,2.36,yellow,.018)
  floor(x,z,2.12,2.18,steel,.025)
  sign(id,x,.046,z+.9,1.95,'white',true)
  box(scene,x-3.93,1.62,z,.12,3.24,3.2,0x12202a)
  for(const s of [-1,1]) {
    box(scene,x-2.97,1.65,z+s*1.52,1.95,3.3,.16,steel)
    box(scene,x-1.97,1.6,z+s*1.41,.2,3.2,.22,0x263645)
    for(let i=0;i<3;i++) box(scene,x-1.84,.18+i*.36,z+s*1.41,.12,.19,.23,yellow)
  }
  box(scene,x-2.95,3.29,z,2.14,.2,3.35,0x41586b)
  for(const s of [-1,1]) {
    box(scene,x-2.95,3.409,z+s*1.41,2.12,.052,.09,0x657889)
    box(scene,x-1.715,3,z+s*1.335,.06,.126,.408,0xffffef)
  }
  box(scene,x-1.765,2.699,z,.045,.112,2.66,safetyStrip)
  box(scene,x-1.87,2.99,z,.25,.58,3.3,0x203446)
  sign(id,x-1.73,3,z,3,'#ffcf68').rotation.y=Math.PI/2
  for(let i=0;i<12;i++) {
    const panel=box(door,x-2.06,.115+i*.228,z,.09,.216,2.64,0x7890a0)
    doorHardware(panel,true,i)
  }
  dockHardware(scene,'in',x-1.955,z,Math.PI/2)
  box(door,x-2,.07,z,.12,.11,2.65,yellow)
  // The conveyor slides out of the sill and its slats run towards the aisle.
  belt.position.set(x-1.93,0,z)
  box(belt,.5,.015,0,1,.04,1.72,0x142029)
  for(const s of [-1,1]) box(belt,.5,.044,s*.9,1,.08,.09,0xb9c9cc)
  const slats=Array.from({length:15},()=>box(scene,0,.04,z,.064,.009,1.68,0x728697))
  return {x,z,id,door,belt,slats,area:rect(x-0.49,z,0,1.51,1.27)}
}
const inlets=[receivingDock('D01',0),receivingDock('D02',4.4)]
const kraftTones=[0xfffefa,0xf5ebd9,0xffe6ce,0xe8ecf1,0xffefd9,0xf5eee9]
const cardboard=new THREE.MeshLambertMaterial({map:finish.carton})
const cartonLid=new THREE.MeshLambertMaterial({map:finish.lid})
const straps=new THREE.MeshPhongMaterial({color:0xffe6a8,map:finish.paper})
// A model slot can be reused by several deliveries. The number belongs to
// the arriving load and follows it through storage, transport and dispatch.
const masses=[740,940,650,850,1020,780]
// The contents lose points permanently. Strap strain is independent and
// can recover while the load is upright. Both travel with the same bill.
const parcelHealth=(()=>{
  const max=p=>p.bill?.fragility==='Très élevée'?100:p.bill?.fragility==='Élevée'?140:180
  const points=p=>Math.max(0,max(p)-(p.wear||0))
  const percent=p=>points(p)?Math.max(1,Math.floor(100*points(p)/max(p))):0
  const rate=pct=>pct>=70?0:Math.min(25,Math.ceil((70-pct)*25/70))
  const discount=p=>rate(percent(p))
  let time=0
  const recent=new WeakMap(),depleted=new Set()
  function reset(p) {
    p.wear=0
    recent.delete(p)
    depleted.delete(p)
  }
  function hit(p,speed) {
    if(!p?.bill || !p.active || p.lost || p.shipped || p.loose?.broken || p.fall ||
       lanRole==='guest' || !Number.isFinite(speed) || speed<1) return
    // Both tines, multiple contact points and the slide immediately after
    // a shove describe one blow. Charge only the strongest impulse.
    const loss=Math.max(1,Math.round(Math.min(38,(speed-.9)*(2+speed))*controlDesk.impact(p)))
    const last=recent.get(p)
    const prior=last && time-last.time<.35?last.loss:0
    recent.set(p,{time,loss:Math.max(loss,prior)})
    if(loss<=prior) return
    p.hit=true
    p.wear=Math.min(max(p),(p.wear||0)+loss-prior)
    tabletDirty=true
    if(!points(p)) depleted.add(p)
  }
  // Never add a rigid body inside a Cannon contact callback. Finish the
  // movement first, then invalidate the load before it can be delivered.
  function resolve() {
    for(const p of depleted) {
      if(!p.active || p.lost || p.loose?.broken || p.shipped || points(p)) continue
      if(p.outbound) {
        resetExit(p.outbound)
        p.outbound=null
      }
      p.destination=null
      if(jack.carries(p)) jack.release(jack.state(true)?.load===p.id)
      if(p===cargo || lanCarrying(p)) {
        // Keep the empty pallet on its actual driver's forks.
        p.lost=true
        p.box.visible=false
      } else {
        if(!p.loose) freePallet(p,tiers[p.tier])
        p.loose.broken=true
        p.loose.age=0
        locateStock(p,[])
      }
      for(const band of p.box.children.slice(1,3)) band.visible=false
      broken++
      playSharedSound('carton',.9,p)
      recordOutcome(p,null)
    }
    depleted.clear()
  }
  return {max,points,percent,rate,discount,hit,reset,resolve,advance(dt){time+=dt}}
})()
const destinations=[
  {client:'Ateliers Marceau',goods:'Fournitures',value:1250,fragility:'Standard',dock:'E01',due:'11:00'},
  {client:'Technova',goods:'Informatique',value:4800,fragility:'Élevée',dock:'E02',due:'14:30'}
]
function shipment(number,mass,career,s=shift,links=assigned) {
  const order=career?orderFor(number,s,links):importStock.freeOrder(number,s) || freight.trial || destinations[Math.floor((number-1)/3)%destinations.length]
  const {client,goods,value,fragility,dock}=order
  mass=productFor(order)?.mass ?? mass
  const ref=(career?'Q':'L')+String(number).padStart(3,'0')
  const bill={client,goods,value,fragility,dock,ref,number,mass,day:career?order.day:null,due:career?order.due:null}
  const receipt=career && receiptFor(number,s)
  if(receipt) Object.assign(bill,{received:receipt.day,code:order.code??null,dueDay:order.dueDay??null})
  else if(career && order.day>=s.flowDay) Object.assign(bill,{code:order.code,sort:number===order.first})
  return bill
}
const ticketShape=new THREE.PlaneGeometry(1,1)
function attachTickets(carton) {
  const paper=document.createElement('canvas')
  paper.width=384
  paper.height=256
  const map=new THREE.CanvasTexture(paper)
  map.colorSpace=THREE.SRGBColorSpace
  map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  const ink=new THREE.MeshBasicMaterial({map})
  // Fit between the straps. A single print is shared by all five faces.
  for(const side of [-1,1]) {
    const end=part(carton,.638*side,.066,0,ink,ticketShape)
    end.rotation.y=side*Math.PI/2
    end.scale.set(.92,.61,1)
    const face=part(carton,0,.066,.638*side,ink,ticketShape)
    face.rotation.y=side<0?Math.PI:0
    face.scale.set(.67,.45,1)
  }
  const top=part(carton,0,.524,0,ink,ticketShape)
  top.rotation.x=-Math.PI/2
  top.scale.set(.67,.45,1)
  return map
}
function assignShipment(p,bill) {
  p.bill=bill
  const product=productFor(bill)
  freight.setup(p,product)
  importsYard.packaging(p)
  handling.collar(p,bill?.half)
  p.box.scale.y=bill?.half ? .52 : 1
  if(p.box.parent===p.model) p.box.position.y=bill?.half ? .5904 : .84
  if(!bill) return
  p.mass=bill.mass
  for(const band of p.box.children.slice(1,3)) {
    band.material.color.set(product.color)
    band.scale.x=.095
  }
  const ctx=p.ticket.image.getContext('2d')
  const dark='#101c27'
  ctx.fillStyle='#fffcf0'
  ctx.fillRect(0,0,384,256)
  ctx.fillStyle=product.color
  ctx.fillRect(0,0,384,68)
  ctx.fillStyle=dark
  goodsIcon.draw(ctx,product.sku,8,4,60)
  ctx.font='900 48px sans-serif'
  const route=handling.taskLoad(p)?(bill.s01 || (bill.half?'½ LOT':bill.incident?'SOS':'MISSION')):bill.dock || 'STOCK'
  if(!p.special) for(const side of p.box.children) {
    if(side.geometry!==ticketShape || side.rotation.x) continue
    const w=side.position.x ? .92 : .67
    side.scale.x=bill.half?w*.66:w
    side.scale.y=(side.position.x ? .61 : .45)*(bill.half?1.26:1)
  }
  ctx.fillText(route,82,52,155)
  ctx.font='bold 30px sans-serif'
  ctx.textAlign='right'
  ctx.fillText(bill.mass+' kg',370,45,120)
  ctx.textAlign='center'
  // Laisser de la place à la descendante du Q avant les barres et l'alerte fragile.
  ctx.font='900 126px sans-serif'
  ctx.fillText(bill.ref,192,172,365)
  ctx.textAlign='left'
  // Decorative routing bars below the human-readable identifier.
  if(bill.code) {
    ctx.font='bold 41px sans-serif'
    ctx.textAlign='right'
    ctx.fillText('N° '+bill.code,370,240,185)
    ctx.textAlign='left'
  }
  if(bill.incident) {
    ctx.fillStyle='#ffae22'
    ctx.fillRect(0,204,384,52)
    ctx.fillStyle=dark
    ctx.font='900 30px sans-serif'
    ctx.textAlign='center'
    ctx.fillText('⚠  VERRE  /  FRAGILE',192,242)
    ctx.textAlign='left'
  }
  if(bill.s01) {
    ctx.font='900 41px sans-serif'
    ctx.fillText(bill.semiDock || 'E03',270,240,105)
  }
  for(let i=0;!bill.incident && i<(bill.s01?32:bill.code?22:48);i++) {
    const w=2+(bill.ref.charCodeAt(i%bill.ref.length)+i)%5
    ctx.fillRect(16+i*7.4,206,w,36)
  }
  p.ticket.needsUpdate=true
}

function parcel() {
  const p=new THREE.Group()
  for(const u of [-.61,0,.61]) for(const v of [-.61,0,.61])
    box(p,u,.12,v,.16,.24,.16,material(0x98592c,'woodBlock')).userData.bevel=.006
  for(let i=-3;i<=3;i++) {
    const plank=k=>material(0xe4ac69,'wood'+((i+3+k)%3))
    const board=box(p,i*.2,.28,0,.192,.08,1.4,plank(0))
    board.userData.bevel=.004
    board.userData.planks=[board.material,plank(pallets.length)]
  }
  p.userData.mirrorDeck=p.children.at(-1)
  const carton=new THREE.Group()
  p.add(carton)
  p.userData.carton=carton
  carton.position.y=.84
  box(carton,0,0,0,1.27,1.04,1.27,cardboard).userData.bevel=.018
  for(const s of [-1,1]) box(carton,s*.38,.005,0,.055,1.054,1.285,straps)
  part(carton,0,.521,0,cartonLid,new THREE.PlaneGeometry(1.27,1.27)).rotation.x=-Math.PI/2
  parcelDetails(p,carton)
  for(const node of p.children) if(node!==carton) node.userData.deck=true
  scene.add(p)
  return p
}

const truck=new THREE.Group()
const forks=new THREE.Group()
const mastPivot=new THREE.Group(),mastFrame=new THREE.Group()
const pivotX=1.04,pivotY=.19
mastPivot.position.set(pivotX,pivotY,0)
mastFrame.position.set(-pivotX,-pivotY,0)
truck.add(mastPivot)
mastPivot.add(mastFrame)
mastFrame.add(forks)
scene.add(truck)
// Round painted edges without changing the collision envelope.
function panelBox(parent,x,y,z,w,h,d,r,color) {
  const shape=new THREE.BoxGeometry(w,h,d,5,5,5)
  const {position,normal}=shape.attributes
  const p=new THREE.Vector3(),core=new THREE.Vector3(),n=new THREE.Vector3()
  const limit=new THREE.Vector3(w/2-r,h/2-r,d/2-r)
  const min=limit.clone().negate()
  for(let i=0;i<position.count;i++) {
    p.fromBufferAttribute(position,i)
    // Move intermediate vertices to the two curved strips at each edge.
    for(const axis of ['x','y','z']) {
      const t=p[axis]/(limit[axis]+r)
      p[axis]=Math.sign(t)*(limit[axis]+r*Math.max(0,(Math.abs(t)-.2)/.8))
    }
    core.copy(p).clamp(min,limit)
    n.subVectors(p,core).normalize()
    p.copy(core).addScaledVector(n,r)
    position.setXYZ(i,p.x,p.y,p.z)
    normal.setXYZ(i,n.x,n.y,n.z)
  }
  return part(parent,x,y,z,color,shape)
}
function contactPatch(w,d,opacity,map=finish.contact) {
  const patch=new THREE.Mesh(new THREE.PlaneGeometry(w,d),
    new THREE.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false}))
  patch.rotation.x=-Math.PI/2
  scene.add(patch)
  return patch
}
const truckShadow=contactPatch(3.55,2.38,.95)
// One purchase per slot. Geometry stays attached to the relevant moving part.
const equipment=[
  {id:'tires',name:'Pneus renforcés',price:500,boost:1.2,
    stat:'Motricité',description:'Démarrage plus vif et rotation mieux freinée en sortie de virage.'},
  {id:'brakes',name:'Freins améliorés',price:800,boost:1.35,
    stat:'Décélération',description:'Arrêt plus court au relâchement ou en inversant la marche.'},
  {id:'pump',name:'Pompe hydraulique',price:1200,boost:1.3,
    stat:'Débit en montée',description:'Montée des fourches plus rapide, à vide comme en charge.'},
  {id:'counterweight',name:'Contrepoids renforcé',price:1500,boost:1.55,
    benefit:'Moins de tangage et de roulis',description:'Stabilise le chariot, notamment avec une charge haute.'},
  {id:'traction',name:'Moteur de traction rapide',price:1800,boost:1.25,
    stat:'Vitesse de pointe en marche avant',
    description:'Accélère les trajets dans les allées. Les palettes lourdes continuent de ralentir le chariot.'},
  {id:'sideshift',name:'Déport latéral des fourches',price:950,
    benefit:'Course latérale de 15 cm de chaque côté',
    description:'Maintenez J ou K pour décaler les fourches. Maintenez H pour les recentrer.'},
  {id:'tilt',name:'Mât inclinable',price:1350,
    benefit:'Inclinaison arrière jusqu’à 5° en charge',
    description:'Maintenez U pour caler la palette contre le mât, O pour la remettre à plat.'},
  {id:'forkcam',name:'Caméra de fourches',price:750,
    benefit:'Vue au ras des fourches en cabine',
    description:'Appuyez sur B en vue cabine pour afficher ou masquer l’image.'},
  {id:'regen',name:'Freinage régénératif',price:1250,
    benefit:'Récupération d’énergie au ralentissement',
    description:'Rend une partie de l’énergie à la batterie lors du freinage.'},
  {id:'truck',name:'Chariot haute capacité',price:8000,boost:1.30,
    benefit:'Capacité hydraulique et accélération accrues',description:'Améliore le classique E25 (modèle bleu H30), sans changer sa charge nominale de 1 350 kg.'},
  {id:'rackc',name:'Agrandissement nord · Rayonnage C',price:1600,
    benefit:'+36 places · +12 m de profondeur',description:'Ajoute une rangée et recule les deux quais de départ.'},
  {id:'annex',name:'Extension nord et rayonnage D',price:3200,
    benefit:'+36 places · +12 m de profondeur',description:'Prolonge le hall au nord après l’installation du rayonnage C.'},
  {id:'conveyor',name:'Portes et tapis motorisés',price:1800,boost:1.25,
    benefit:'Cycles des quais accélérés de 25 %',description:'Accélère les portes et les transferts. Les sécurités de dégagement restent actives.'},
  {id:'lighting',name:'Éclairage LED du dépôt',price:950,
    benefit:'Éclairage plus clair dans les allées',description:'Installe des rampes lumineuses blanches dans le dépôt.'},
  {id:'scanner',name:'Inventaire assisté',price:450,
    benefit:'Recherche et filtres dans Stock',description:'Retrouve un colis par référence, produit, client ou travée.'},
  {id:'battery',name:'Batterie haute capacité',price:2000,
    benefit:'Autonomie accrue de 50 %',description:'Réservée à l’électrique classique E25. Reste disponible dès son acquisition.'}
]
const purchases=new Map()
let guestPurchases=lanRoster[1].inventory
let guestPastPurchases=[]
const personalEquipment=new Set(['tires','brakes','pump','counterweight','traction','sideshift','tilt','forkcam','regen','truck','battery'])
let drivingGuestTruck=false
function partInventory(id,guest=drivingGuestTruck || lanRole==='guest') {
  return guest && personalEquipment.has(id)?lanInventory(lanSlot(guest)):purchases
}
const fittings={tires:[],brakes:[],pump:[]}
const upgradedPart={counterweight:[],traction:[],sideshift:[],tilt:[],forkcam:[],regen:[],
  truck:[],rackc:[],annex:[],conveyor:[],lighting:[],scanner:[],battery:[]}
const counterweight=fitting('counterweight',truck)
box(counterweight,-1.18,.59,0,.14,.46,1.26,0x354854)
box(counterweight,-1.257,.59,0,.015,.08,.56,0xf4cb57)
const tractionMotor=fitting('traction',truck)
panelBox(tractionMotor,-1.235,1.005,0,.096,.19,.53,.024,0x40525e)
box(tractionMotor,-1.284,1.005,0,.016,.139,.46,rubber)
for(let i=-3;i<=3;i++)
  box(tractionMotor,-1.297,1.005,i*.057,.018,.118,.023,0xb7c5c6)
const heavyTruck=fitting('truck',truck)
for(const side of [-1,1]) {
  box(heavyTruck,-.58,.81,side*.655,1.14,.36,.055,0x17608a)
  box(heavyTruck,-.58,.57,side*.655,1.14,.067,.06,0x55c5ee)
}
heavyTruck.add(sign('H30',-1.23,.86,0,.44,'#edf5ff'))
heavyTruck.children.at(-1).rotation.y=-Math.PI/2
for(const dock of [...inlets,...exits]) {
  const motor=fitting('conveyor',scene)
  motor.position.set(dock.x,.02,dock.z)
  box(motor,1.15,.42,.9,.42,.76,.31,0x2475a0)
  box(motor,1.15,.82,.9,.44,.065,.33,0x5dccf0)
}
const extendedBattery=fitting('battery',truck)
box(extendedBattery,-.8,.89,0,.52,.085,.38,0x297967)
box(extendedBattery,-.8,.95,0,.36,.04,.16,0x72ebad)
const recoveryUnit=fitting('regen',truck)
panelBox(recoveryUnit,-.57,.96,.46,.24,.13,.23,.023,0x287067)
for(const z of [.41,.46,.51]) box(recoveryUnit,-.57,1.035,z,.17,.028,.021,0x9fe0bb)
const charger=new THREE.Group(),chargeX=sideWall-3,chargeZ=5.1,fuelZ=chargeZ+1.65
const chargerBase=rect(sideWall-.51,chargeZ-.07,0,.32,.61)
const stationBases=[chargerBase,rect(sideWall-.51,fuelZ-.05,0,.32,.61)]
scene.add(charger)
charger.add(floor(chargeX,chargeZ,3.8,3.0,0x205d57,.025))
charger.add(floor(chargeX+.93,chargeZ+1.295,1.82,.38,0x573b1d,.032))
charger.add(sign('RECHARGE',chargeX-.93,.042,chargeZ+1.295,1.84,'#a1fadb',true))
charger.add(sign('GAZOLE',chargeX+.93,.042,chargeZ+1.295,1.84,'#ffd174',true))
chargeVisual.install()
charger.visible=false
function batteryCapacity(guest) {
  if(yard.current(guest)!=='base') return 100
  return partInventory('battery',guest).has('battery')?150:100
}
function batteryActive() {
  return careerMode || trialBattery
}
function batteryEmpty() {
  return batteryActive() && shift.energy<=0
}
const onCharger=(px,pz)=>Math.abs(px-chargeX)<1.9 && Math.abs(pz-chargeZ)<1.5
function charging() {
  return !truckPose && batteryActive() && recharge.phase()==='connected' && !velocity && !omega &&
    !liftSpeed && (lift===fork.target || (lift<fork.target && shift.energy<2))
}
function updateBattery(dt,previousLift) {
  yard.condition(dt,previousLift)
  if(!batteryActive()) return
  const charge=charging() && !activeEvent('outage')?recharge.rate:0
  const consumption=(.082*Math.abs(velocity)+.033*Math.abs(omega))*dt+.27*Math.abs(lift-previousLift)
  shift.energy=clamp(shift.energy+charge*dt-consumption,0,batteryCapacity())
}
const led=fitting('lighting',scene)
const ledFill=new THREE.HemisphereLight(0xd2ecff,0xa99779,.65)
const ledStrip=new THREE.MeshBasicMaterial({color:0xe5faff})
led.add(ledFill)
for(const [i,row] of storageRows.entries()) {
  const lights=i<2?led:fitting('lighting',i===2?northExtension:annex)
  for(const side of [-1,1])
    box(lights,side*5,7.36,row.z+3,4,.09,.16,ledStrip)
}
function fitting(slot,parent) {
  const group=new THREE.Group()
  group.visible=false
  const parts=fittings[slot] || upgradedPart[slot]
  parts.push(group)
  parent.add(group)
  return group
}
function syncEquipment() {
  for(const item of equipment)
    for(const group of fittings[item.id] || upgradedPart[item.id]) group.visible=partInventory(item.id).has(item.id)
  syncWarehouse(storageRowCount(legacyRowC,id=>purchases.has(id)))
  if(lanModel) lanEachPeer(i=>{if(lanModel) syncLanTruckEquipment(i!==0)})
  if(!benchmarkScene && front.hidden && partInventory('forkcam').has('forkcam')) courPreparation.schedule()
  dirty=true
}
function multiplier(slot) {
  return partInventory(slot).get(slot)?.boost ?? 1
}
const tyres=[],tyreRadius=.33,halfTrack=.57,rearAxle=-.76,frontAxle=.66
const wheelbase=frontAxle-rearAxle
let steeringInput=0
const treadMaterial=new THREE.MeshPhongMaterial({color:0x36393b,map:finish.tread,specular:0x222222})
const treadWidth=.21
const treadShape=new THREE.CylinderGeometry(tyreRadius,tyreRadius,treadWidth,48,1,true)
const shoulder=new THREE.TorusGeometry(.298,.032,8,48)
const rimLip=new THREE.TorusGeometry(.182,.011,8,40)
const bolt=new THREE.CylinderGeometry(.017,.017,.024,6)
const truckPaintFinishes=[yellow,steel,yellow].map(color=>material(color,'lacquer').clone())
const [bodyPaint,framePaint,trimPaint]=truckPaintFinishes
function roadWheel(x,side) {
  const knuckle=new THREE.Group(),rim=new THREE.Group()
  truck.add(knuckle)
  knuckle.position.set(x,.343,side*halfTrack)
  knuckle.add(rim)
  tyres.push({knuckle,rim,side,rear:x<0})
  const disc=(r,w,z,color)=>part(rim,0,0,z*side,color,new THREE.CylinderGeometry(r,r,w,40))
  disc(.305,.247,0,rubber).rotation.x=Math.PI/2
  part(rim,0,0,0,treadMaterial,treadShape).rotation.x=Math.PI/2
  for(const s of [-1,1]) part(rim,0,0,s*.103,0x272a2c,shoulder)
  disc(.19,.012,.129,0x89959e).rotation.x=Math.PI/2
  part(rim,0,0,.138*side,0xdbe0de,rimLip)
  disc(.155,.012,.138,0x4b5560).rotation.x=Math.PI/2
  disc(.087,.045,.147,trimPaint).rotation.x=Math.PI/2
  disc(.057,.014,.174,steel).rotation.x=Math.PI/2
  for(let i=0;i<6;i++) {
    const a=i*Math.PI/3
    part(rim,.121*Math.cos(a),.121*Math.sin(a),.15*side,0xe3e6e1,bolt).rotation.x=Math.PI/2
  }
  // Reinforced sidewall, painted wear ring, ventilated disc and fixed caliper.
  const casing=fitting('tires',rim)
  part(casing,0,0,.127*side,0x141b21,new THREE.TorusGeometry(.292,.022,8,48))
  part(casing,0,0,.142*side,0x51ddcf,new THREE.TorusGeometry(.284,.008,6,48))
  const rotor=fitting('brakes',rim)
  part(rotor,0,0,.155*side,0xc3cdd5,new THREE.RingGeometry(.103,.171,48)).rotation.y=side<0?Math.PI:0
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6
    part(rotor,.145*Math.cos(a),.145*Math.sin(a),.157*side,steel,
      new THREE.CircleGeometry(.011,8)).rotation.y=side<0?Math.PI:0
  }
  const caliper=fitting('brakes',knuckle)
  panelBox(caliper,-.138,.025,side*.174,.092,.183,.043,.018,0xf13921).rotation.z=-.18
  box(caliper,-.14,.026,side*.197,.018,.095,.006,0xffdbac).rotation.z=-.18
  // Alignment paint on the sidewall makes slow rolling easy to read.
  box(rim,0,.247,.126*side,.036,.088,.006,0xffcf59)
  box(rim,.04,.241,.126*side,.013,.077,.006,0xffedd4).rotation.z=-.16
}
function animateWheels(dt,turn,travel,yaw) {
  // Integrate the accepted motion, including short slides along obstacles.
  // The two sides follow different arcs, even when pivoting on the spot.
  steeringInput=approach(steeringInput,turn,dt*4)
  for(const {knuckle,rim,rear,side} of tyres) {
    // The inside rear wheel steers more tightly than its outside neighbour.
    if(rear) {
      const tangent=steeringInput*.86
      knuckle.rotation.y=Math.atan2(wheelbase*tangent,wheelbase-side*halfTrack*tangent)
    }
    rim.rotation.z-=(travel-side*halfTrack*yaw)/tyreRadius
  }
  wheel.rotation.z=-steeringInput*2.54
}
const body=(...args)=>box(truck,...args)
const shell=(...args)=>panelBox(truck,...args)
// Recess the tread between the seat pedestal and the dashboard. The
// driver's soles sit at 520 mm, as on the other six chassis.
shell(-.12,.346,0,2.12,.30,.71,.065,framePaint)
shell(-.09,.454,0,2.18,.102,1.22,.041,bodyPaint)
shell(.091,cabFit.floor-.011,0,.44,.022,.84,.009,rubber)
shell(-.646,.604,0,1.068,.26,.866,.048,framePaint)
shell(.546,.592,0,.488,.244,.61,.032,framePaint)
// A raised steering boss covers the shaft in both cabin views.
shell(.561,.937,cabFit.wheel.z,.228,.164,.206,.032,rubber)
shell(-.86,.914,0,.71,.472,1.22,.115,bodyPaint)
const rearBumper=yard.runningGear('base').bumper
shell(rearBumper.x,rearBumper.y,0,rearBumper.depth,.22,1.16,.06,rubber)
shell(-.36,.812,0,.51,.205,.68,.076,rubber)
shell(-.58,1.129,0,.15,.65,.66,.07,rubber).rotation.z=.085
shell(-.611,1.444,0,.14,.17,.43,.045,rubber)
for(let i=0;i<5;i++) body(-1.216,.882+i*.038,0,.015,.022,.508,rubber)
const standardLift=[],standardSlides=[]
const outerCab=[shell(.404,.849,0,.342,.277,1.068,.052,framePaint),
  shell(.34,1.033,.224,.17,.205,.355,.028,rubber)]
outerCab[1].rotation.z=-.35
const decal=new THREE.MeshPhongMaterial({map:finish.badge})
for(const s of [-1,1]) {
  for(const x of [-.67,.56]) body(x,1.29,s*.51,.085,1.42,.085,rubber)
  standardLift.push(box(mastFrame,.98,1.16,s*.44,.13,2.26,.12,framePaint))
  standardLift.push(box(mastFrame,1.047,1.16,s*.44,.009,2.24,.058,0x91a1ac))
  const blade=box(forks,.68,-.04,s*.305,1.36,.08,.115,material(0x8294a0,'blade'))
  Object.assign(blade.userData,{blade:true,bevel:.009})
  shell(-1.201,.983,s*.406,.062,.141,.196,.03,rubber)
  shell(-1.237,.988,s*.406,.026,.097,.159,.012,0xf4321e)
  const badge=part(truck,-.858,.928,s*.612,decal,new THREE.PlaneGeometry(.492,.185))
  if(s<0) badge.rotation.y=Math.PI
  shell(-.055,.459,s*.485,.511,.27,.25,.034,bodyPaint)
  shell(-.055,.438,s*.617,.399,.139,.028,.012,rubber)
  for(let i=0;i<6;i++) body(-.205+.06*i,.439,s*.635,.028,.102,.008,steel)
  shell(-.055,.301,s*.52,.51,.069,.271,.022,0x495760)
  for(const x of [rearAxle,frontAxle]) {
    roadWheel(x,s)
    shell(x,.712,s*.51,.76,.092,.341,.036,rubber)
  }
  outerCab.push(shell(.65,1.87,s*.44,.15,.17,.226,.045,rubber),
    shell(.73,1.87,s*.44,.035,.117,.166,.017,0xffffdc))
}
// Keep the exterior roof line at 2.07 m and clear tall headgear inside.
outerCab.push(shell(0,2.016,0,1.54,.108,1.24,.05,trimPaint))
for(let i=-2;i<=2;i++) outerCab.push(shell(0,2.075,i*.19,.98,.025,.094,.012,steel))
part(truck,-.59,2.105,.44,rubber,new THREE.CylinderGeometry(.107,.114,.071,20))
const beacon=new THREE.Group()
beacon.position.set(-.59,2.226,.44)
truck.add(beacon)
const beaconLens=part(beacon,0,0,0,new THREE.MeshPhongMaterial({
  color:0xca5906,emissive:0xff9508,emissiveMap:finish.reflector,emissiveIntensity:0,shininess:85
}),new THREE.CylinderGeometry(.087,.098,.175,40,1,false,-Math.PI))
beaconLens.material.userData.surface='lens'
part(beacon,0,-.076,0,rubber,new THREE.CylinderGeometry(.102,.102,.016,32))
function makeBeaconEffects(rotor) {
  const beam=new THREE.SpotLight(0xff9508,0,7.6,.47,.86,.35)
  beam.target.position.set(0,-.56,1)
  beam.shadow.mapSize.set(256,256)
  beam.shadow.camera.near=.23
  beam.shadow.bias=-.0006
  beam.shadow.normalBias=.018
  rotor.add(beam,beam.target)
  // Keep the halo out of the truck's depth prepass.
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({
    color:0xff9508,map:finish.bloom,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true
  }))
  halo.renderOrder=4
  halo.visible=false
  scene.add(halo)
  return {beam,halo}
}
const {beam,halo}=makeBeaconEffects(beacon)
const beaconAxis=new THREE.Vector3(),towardEye=new THREE.Vector3()
function animateBeacon(dt) {
  const turn=2*Math.PI
  beacon.rotation.y=carryingTruck || cargo && !cargo.lost ? (beacon.rotation.y+dt*turn/1.2)%turn : 0
}
function lightBeacon(seated) {
  const loaded=carryingTruck || (!!cargo && !cargo.lost) || (benchmarkScene && essaiReflets.beacon)
  // Zero intensity keeps the light count constant when picking up a pallet.
  beam.intensity=loaded?(seated?3.5:10):0
  halo.visible=loaded && !seated
  beaconLens.material.emissiveIntensity=loaded?1.8:0
}
function drawHalo(view,rotor,glow,lens) {
  if(!glow.visible) return
  rotor.getWorldPosition(glow.position)
  if(view.isOrthographicCamera) view.getWorldDirection(towardEye).negate()
  else view.getWorldPosition(towardEye).sub(glow.position).normalize()
  rotor.getWorldDirection(beaconAxis)
  const alignment=beaconAxis.dot(towardEye)/(Math.hypot(towardEye.x,towardEye.z) || 1)
  const flash=THREE.MathUtils.smoothstep(alignment,.53,1)
  glow.position.addScaledVector(towardEye,.15).addScaledVector(beaconAxis,.047)
  const size=1.04+flash*.72
  glow.scale.set(size,size,1)
  glow.material.opacity=(.54+flash*.55)*lens.material.opacity
}
function drawTruckHalos(view) {
  drawHalo(view,beacon,halo,beaconLens)
  for(const {model} of lanTrucks()) if(model) drawHalo(view,model.beacon,model.halo,model.lens)
}
for(const h of [.4,1.15,2.2]) outerCab.push(box(mastFrame,.99,h,0,.14,.12,1.02,steel))
const yellowTrim=0xffad11, panel=0x223342, silver=0x879baa
function instrument(x,y,z,angle,parent=interior) {
  const group=new THREE.Group()
  group.position.set(x,y,z)
  group.rotation.set(angle,-Math.PI/2,0,'YXZ')
  parent.add(group)
  return group
}
const column=instrument(cabFit.wheel.x,cabFit.wheel.y,cabFit.wheel.z,cabFit.wheel.angle,truck)
box(column,0,0,-.1975,.102,.107,.385,steel)
const wheel=new THREE.Group()
column.add(wheel)
part(wheel,0,0,0,0x101b23,new THREE.TorusGeometry(cabFit.wheel.radius,.019,10,48))
for(let i=0;i<3;i++) {
  const a=i*2*Math.PI/3
  box(wheel,.082*Math.sin(a),-.082*Math.cos(a),0,.037,.155,.018,steel).rotation.z=a
}
for(const [r,h,c] of [[.056,.012,rubber],[.039,.028,yellowTrim],[.03,.036,steel]])
  part(wheel,0,0,h,c,new THREE.CylinderGeometry(r,r,.021,24)).rotation.x=Math.PI/2
box(wheel,0,.164,0,.024,.042,.042,yellowTrim)
const wheelGrip=cabFit.wheel.spinner
part(wheel,wheelGrip.x,wheelGrip.y,.023,steel,new THREE.CylinderGeometry(.013,.013,.046,10)).rotation.x=Math.PI/2
part(wheel,wheelGrip.x,wheelGrip.y,wheelGrip.z,rubber,new THREE.SphereGeometry(.029,16,12))
// Sliding inner mast and fork carriage.
const mast=new THREE.Group(), middleMast=new THREE.Group()
mastFrame.add(middleMast,mast)
for(const side of [-1,1]) {
  const hydraulic=fitting('pump',mastFrame)
  part(hydraulic,.84,.57,side*.42,0x157abd,new THREE.CylinderGeometry(.062,.062,1.02,20))
  for(const h of [.12,.94,1.07])
    part(hydraulic,.84,h,side*.42,0xb8deee,new THREE.CylinderGeometry(.069,.069,.055,20))
  part(hydraulic,.84,1.65,side*.42,0xc1cfdd,new THREE.CylinderGeometry(.027,.027,1.12,16))
  standardSlides.push(box(middleMast,.96,1.14,side*.33,.105,2.24,.105,0x556b7c))
  standardSlides.push(box(mast,.96,1.14,side*.23,.095,2.24,.095,0x899aa4))
  standardLift.push(box(forks,-.025,.22,side*.305,.09,.58,.115,steel))
}
box(mast,.97,2.22,0,.12,.10,.78,steel)
standardLift.push(box(forks,-.055,.23,0,.10,.13,1.04,steel))
const sideCarriage=fitting('sideshift',forks)
box(sideCarriage,-.105,.307,0,.072,.062,1.12,0x597789)
box(sideCarriage,-.113,.352,0,.067,.041,.86,0xb7d3dd)
const tiltHinges=fitting('tilt',mastFrame)
for(const side of [-1,1]) {
  const pin=part(tiltHinges,pivotX,pivotY,side*.5,0x598391,new THREE.CylinderGeometry(.094,.094,.085,18))
  pin.rotation.x=Math.PI/2
}
const cameraBody=fitting('forkcam',forks)
panelBox(cameraBody,.07,.235,0,.12,.098,.18,.021,0x1d343c)
box(cameraBody,.134,.235,0,.02,.055,.07,0x58a4bd)
truckHardware(truck,mastFrame,forks,wheel)
const keys=new Set()
let lanRole=null,lanPeer=null,lanOther=null,lanModel=null
// A suspended vehicle is still driven by its own pilot. Only the host
// integrates its support or fall. The renderer on both PCs uses this pose.
let truckPose=null,carryingTruck=false
const pallets=[]
const freeLoads=6
// Grow the model pool when yesterday’s stock still occupies the original slots.
const poolLimit=176
const message=document.querySelector('footer p')
let careerMode=false,freeSerial=0
let trialBattery=false,trialRecovered=0
const deliveryGoal=()=>careerMode?requested(ordersOn(shift.day)):freight.trial?1:freeLoads+importStock.received()
let x,z,heading,cargo,delivered,wide,dirty,lift,velocity,omega,broken
let driveGear=1
let sideShift=0,mastTilt=0,forkCameraEnabled=false
const sideShiftLimit=.15,mastTiltLimit=THREE.MathUtils.degToRad(5)
const slack=ground+.24-.19
const clearance=slack+.10
// At each tier the empty tines enter below the deck, then lift by the
// same small clearance. The arrows preserve this offset between tiers.
const fork={
  base:0,
  carry:false,
  get target(){return this.base+(this.carry?clearance:0)}
}
const levels=[0,...tiers.map(y=>y+clearance)]
const raised=levels[3],highReach=levels[4]
const tierFor=h=>clamp(Math.round(h/pitchHeight),0,3)
const tierName=['Sol','1er étage','2e étage','3e étage · A']
let instruction=''
const modeMeter=document.querySelector('#mode-meter')
const modeLabel=document.querySelector('#mode')
const levelMeter=document.querySelector('#level-meter')
const travelLabel=document.querySelector('#travel')
const heightLabel=document.querySelector('#height')
const resting=()=>pallets.filter(p=>p.active && !p.loose && p!==cargo && !lanCarrying(p) && !jack.carries(p))
function onExit(p,d) {
  const {c,s}=d.frame,dx=p.x-d.x,dz=p.z-d.z
  return Math.abs(dx*c+dz*s)<=exitWidth/2 && Math.abs(dz*c-dx*s)<=exitDepth/2
}
function newCompanyId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
}
function reset(keepTrialEquipment=false,exercise=null,reception=false) {
  exercices.reset()
  yard.reset()
  cour.reset()
  cour.init()
  contratsCour.syncMode()
  fittingRoom.close()
  fleetUI.reset()
  walking.reset()
  cabControls.reset()
  recharge.reset()
  floorWork.reset()
  tandem.reset()
  truckPose=null
  carryingTruck=false
  particles.reset()
  resetShop()
  freeSerial=0
  freight.result=null
  if(!keepTrialEquipment) {
    purchases.clear()
    trialBattery=false
  }
  trialRecovered=0
  guestPurchases.clear()
  guestPastPurchases=[]
  if(lanRole==='host') resetLanFleet()
  for(const d of exits) resetExit(d)
  for(const p of pallets) recycle(p)
  legacyRowC=false
  syncEquipment()
  reservations.clear()
  assigned.clear()
  outcomes.clear()
  handledIncidents.clear()
  economyStart=1
  legacyThrough=0
  updateOrderAlert()
  setInspection(false)
  companyId=newCompanyId()
  shift=newShift()
  dailyPunches.clear()
  departures.clear()
  // Les scènes de conduite ouvertes directement sans accueil utilisent un service en cours.
  if(!reception) delete shift.onDuty
  if(careerMode) {
    shift.planning=planning.create(shift.stockDay+4)
    if(document.getElementById('progressive').checked) shift.paliers=paliers.create(+document.getElementById('trip-seconds').value)
  }
  charger.visible=batteryActive()
  shift.energy=batteryCapacity()
  campaign=newCampaign()
  syncCampaignDock()
  remainder=0
  resetPlacementView()
  x=inlets[0].x+4
  z=freight.trial?.sku==='PD' && lanRole==='host' && lanConnected?-.79:0
  heading=Math.PI
  for(const {rim} of tyres) rim.rotation.z=0
  steeringInput=0
  driveGear=1
  animateWheels(0,0,0,0)
  fork.base=0
  fork.carry=false
  sideShift=mastTilt=0
  yawTransfer=liftSpeed=bend=velocity=omega=broken=delivered=lift=0
  wide=driverView
  resetDriver()
  instruction=''
  viewLabel()
  cargo=null
  animateBeacon(0)
  lightBeacon(false)
  for(const axis of axes) axis.q=axis.v=0
  keys.clear()
  for(const inlet of inlets) {
    Object.assign(inlet,{time:0,load:null,moving:false})
    conveyor(inlet,0,0)
  }
  if(reception && lanRole!=='guest' && !benchmarkScene && !exercise && !freight.trial) {
    // The active truck is already a physical vehicle. Keep it out of the
    // shared parked pool and place it before saving the first snapshot.
    ({x,z,heading}=yard.home())
    walking.arrive()
  }
  if(exercise?.field!=null) floorWork.practice(exercise.field)
  else if(!exercise?.fleet) handling.practice(exercise)
  if(!benchmarkScene && !careerMode && lanRole!=='guest') yard.stockGarage()
  if(exercise?.fleet && !benchmarkScene && !careerMode && !lanRole) exercices.prepare(exercise.fleet)
  replenish()
  unload(0)
  update()
}

// Oriented rectangles, with half-extents in the object's local frame.
function rect(x,z,a,w,d) {
  return {x,z,a,w,d,c:Math.cos(a),s:Math.sin(a)}
}
function offset(p,u,v,w,d) {
  return rect(p.x+u*p.c-v*p.s,p.z+u*p.s+v*p.c,p.a,w,d)
}
function overlaps(a,b) {
  const x=b.x-a.x,z=b.z-a.z
  const c=Math.abs(a.c*b.c+a.s*b.s),s=Math.abs(a.s*b.c-a.c*b.s)
  return Math.abs(x*a.c+z*a.s)<a.w+c*b.w+s*b.d &&
    Math.abs(z*a.c-x*a.s)<a.d+s*b.w+c*b.d &&
    Math.abs(x*b.c+z*b.s)<b.w+c*a.w+s*a.d &&
    Math.abs(z*b.c-x*b.s)<b.d+s*a.w+c*a.d
}
// Use the original separating axis throughout the step. A load settling
// against a guard may already intersect it by a few millimetres. It must
// be able to slide along that face or back away, never move deeper.
function obstructs(next,solid,previous) {
  if(!overlaps(next,solid)) return false
  if(!previous || !overlaps(previous,solid)) return true
  const radius=(b,u,v)=>b.w*Math.abs(u*b.c+v*b.s)+b.d*Math.abs(v*b.c-u*b.s)
  let depth=Infinity,change=0
  for(const {c,s} of [previous,solid]) for(const [u,v] of [[c,s],[-s,c]]) {
    const gap=(previous.x-solid.x)*u+(previous.z-solid.z)*v
    const extent=radius(previous,u,v)
    const overlap=extent+radius(solid,u,v)-Math.abs(gap)
    if(overlap>=depth) continue
    depth=overlap
    const travel=(next.x-previous.x)*u+(next.z-previous.z)*v
    change=radius(next,u,v)-extent-Math.sign(gap)*travel
  }
  return change>1e-9
}
function footprint(p) {
  const area=rect(p.x,p.z,p.a,palletWidth/2,freight.span(p)/2)
  if(p.special) area.special=p.special
  return area
}
const inRack=b=>rows.some(row=>overlaps(row.bounds,b))
const housing=rect(-dockX-3,2.2,0,1.22,3.83)
function outside(b,guest) {
  if(cour.east(b)) return cour.blocked(b,guest)
  const extent=Math.abs(b.s)*b.w+Math.abs(b.c)*b.d
  return (Math.abs(b.x)+Math.abs(b.c)*b.w+Math.abs(b.s)*b.d>sideWall-.2 && !semi.inside(b)) ||
    b.z-extent<north+.2 || (b.z+extent>south-.2 && (!depotPlan.inside(b.x,b.z,north) ||
      garageWalls.some(wall=>overlaps(wall,b)))) || overlaps(housing,b) || semi.protectedArea(b) ||
    exits.some(d=>d.area && overlaps(d.area,b)) ||
    inlets.some(inlet=>inlet.load && overlaps(inlet.area,b))
}
const blocked=b=>outside(b)||inRack(b)
function onShelf(b,tier) {
  return tier===3?overlaps(storageRows[0].upper,b):inRack(b)
}
function fullyInside(b,bay,tier=0) {
  const zone=tier===3?bay.upper:bay.zone
  if(!zone) return false
  const width=Math.abs(b.c)*b.w+Math.abs(b.s)*b.d
  const depth=Math.abs(b.s)*b.w+Math.abs(b.c)*b.d
  return Math.abs(b.x-bay.x)+width<=bayHalfWidth && Math.abs(b.z-zone.z)+depth<=(tier===3?halfDepth+upperExtra/2:halfDepth)
}
// Polygon of the intersection, in the coordinates of the fixed box.
// Also used by the visual effects, including oblique and side contacts.
function clippedFootprint(b,box) {
  const x=b.x-box.x,z=b.z-box.z
  const c=b.c*box.c+b.s*box.s,s=b.s*box.c-b.c*box.s
  let points=[[-b.w,-b.d],[b.w,-b.d],[b.w,b.d],[-b.w,b.d]].map(([u,v])=>
    [x*box.c+z*box.s+u*c-v*s,z*box.c-x*box.s+u*s+v*c])
  for(const [axis,limit] of [[0,box.w],[1,box.d]]) for(const sign of [-1,1]) {
    const clipped=[]
    let prev=points[points.length-1]
    let from=limit-sign*prev[axis]
    for(const next of points) {
      const to=limit-sign*next[axis]
      if((from<0)!==(to<0)) {
        const t=from/(from-to)
        clipped.push([prev[0]+t*(next[0]-prev[0]),prev[1]+t*(next[1]-prev[1])])
      }
      if(to>=0) clipped.push(next)
      prev=next
      from=to
    }
    if(clipped.length<3) return []
    points=clipped
  }
  return points
}
function coverage(b,bay,tier=0) {
  if(fullyInside(b,bay,tier)) return 1
  const points=clippedFootprint(b,tier===3?bay.upper:rect(bay.x,bay.z,0,bayHalfWidth,halfDepth))
  let twiceArea=0
  for(let i=0;i<points.length;i++) {
    const [x1,z1]=points[i], [x2,z2]=points[(i+1)%points.length]
    twiceArea+=x1*z2-z1*x2
  }
  return Math.abs(twiceArea)/(8*b.w*b.d)
}
// A corner is enough at every level. Compare actual clipped areas, not
// rounded percentages. Allow only floating point noise in a symmetric tie.
function baysFor(b,tier=0) {
  const ties=[],epsilon=64*Number.EPSILON
  let largest=0
  for(const bay of bays) {
    const zone=tier===3?bay.upper:bay.zone
    if(!zone || !overlaps(b,zone)) continue
    const share=coverage(b,bay,tier)
    if(share<largest-epsilon) continue
    if(share>largest+epsilon) ties.length=0
    ties.push(bay)
    largest=Math.max(largest,share)
  }
  return ties
}
function locateStock(p,matches=baysFor(footprint(p),p.tier)) {
  // At most two neighbouring bays fit under a pallet. Keep one primary
  // reference for the camera and older saves. Both follow the actual pose.
  const [bay=null,tiedBay=null]=matches
  if(p.bay!==bay || p.tiedBay!==tiedBay) tabletDirty=true
  p.bay=bay
  p.tiedBay=tiedBay
  if(p.bay) {
    p.stored=true
    // A prepared pallet can be stored before or after being assigned.
    if(p.bill?.received && p.bill.code && p.bill.day>=shift.dailyOrdersFrom) p.sorted=true
  }
}
const bayLabel=p=>(p.tiedBay?p.bay.id+' / '+p.tiedBay.id:p.bay.id)+
  (p.tier===3?(p.z<p.bay.upper.z?' · fond':' · avant'):'')
const storageCapacity=()=>bays.length*6+(yard.owned('retract')?24:0)
function stockCount() {
  let n=0
  for(const p of pallets) if(p.active && p!==cargo && p.bay && !handling.taskLoad(p)) n++
  return n
}
function inserted(parts) {
  const tier=tierFor(parts.height)
  return parts.blades.some(b=>onShelf(b,tier)) || (parts.load && onShelf(parts.load,tier))
}
// Block solid intersections rather than requiring exact lift presets.
function intersectsDeck(parts,h,report,tilt=mastTilt) {
  const under=h*Math.cos(tilt)+.11, top=under+.08+1.36*Math.sin(tilt)
  for(let i=1;i<tiers.length;i++) {
    const y=tiers[i],surface=ground+y
    if(under<surface && top>surface-deck && parts.blades.some(b=>onShelf(b,i))) {
      if(!report) return true
      for(const blade of parts.blades) report(blade,surface)
    }
    if(parts.load && onShelf(parts.load,i) && h<y+slack-.001 &&
       h-slack+palletHeight+1.36*Math.sin(tilt)>y-deck) {
      if(!report) return true
      report(parts.load,surface)
    }
  }
  return false
}
// The same physical limits apply to pallets on the floor, on the forks
// and in the rigid-body simulation, including the two ends of each row.
const rowStops=row=>[
  rect(0,row.z-halfDepth+.04,0,rowHalfWidth,.04),
  ...[-1,1].map(side=>rect(side*rowHalfWidth,row.z,0,postWidth/2,halfDepth))
]
for(const row of storageRows) row.solids=[...row.posts,...rowStops(row)]
const rackSolids=rows.flatMap(row=>row.solids)
const upperStops=[
  rect(0,storageRows[0].z-halfDepth-upperExtra+.04,0,rowHalfWidth,.04),
  ...[-1,1].map(side=>rect(side*rowHalfWidth,storageRows[0].upper.z,0,postWidth/2,storageRows[0].upper.d))
]
// À pleine hauteur les lames peuvent dépasser la butée du deuxième étage.
// La butée du fond et les rives du nouveau plateau restent solides.
function rackContact(b,previous,h=0) {
  if(h>=tiers[3]-.04) return upperStops.some(s=>obstructs(b,s,previous))
  return charger.visible && stationBases.some(s=>obstructs(b,s,previous)) || rackSolids.some(s=>obstructs(b,s,previous))
}
function rackBlocks(parts,previous,canHit=false) {
  const towing=yard.current()==='tracteur' && yard.coupled
  const raisedForTrailer=contratsCour.approachDeck()
  if(parts.all.some((b,i)=>yard.blocks(b,previous?.all[i],towing || i>0 && raisedForTrailer))) return true
  if(contratsCour.blocks(parts,previous)) return true
  if(passages.blocks(parts,previous,null,null,canHit)) return true
  if(semi.tooHigh(parts,Math.max(lift,fork.target),carryingTruck) || cour.high(parts,Math.max(lift,fork.target),carryingTruck)) return true
  if(inRack(parts.chassis) || parts.all.some(b=>outside(b))) return true
  // The host solves both vehicle motions together, after both drivers have moved.
  if(parts.all.some((b,i)=>rackContact(b,previous?.all[i],i?parts.height:0))) return true
  return intersectsDeck(parts,lift)
}
function opposingTruck() {
  if(!lanOther && !lanPeer) return null
  const remotes=lanTrucks().map(({truck:t})=>({...shapes(rect(t.x,t.z,t.heading),t.cargo,
    t.sideShift,t.mastTilt,t.lift,t.vehicle),vehicleState:t}))
  if(!remotes.length) return null
  return {...remotes[0],remotes,all:remotes.length===1?remotes[0].all:remotes.flatMap(r=>r.all)}
}
function forkReach(u,height,tilt) {
  return pivotX+(u-pivotX)*Math.cos(tilt)-height*Math.sin(tilt)
}
// Garder le tablier à la même abscisse sur chaque modèle. Le contrepoids
// et les flancs changent de place, sans décaler le point de prise des lames.
function fleetChassis(t,vehicle) {
  const {length,width}=yard.spec(vehicle)
  return offset(t,1.07-length/2,0,length/2,width/2)
}
function shapes(t,loadOnForks=cargo,side=sideShift,tilt=mastTilt,height=lift,vehicle=yard.current()) {
  const chassis=fleetChassis(t,vehicle)
  const extension=yard.boost(vehicle)
  const reach=extension+forkReach(pivotX+.68,height,tilt)
  const blades=[-.305,.305].map(v=>vehicle==='tracteur'?offset(t,0,v,.01,.01):offset(t,reach,v+side,.68*Math.cos(tilt),.0575))
  const load=loadOnForks && footprint({
    ...offset(t,extension+forkReach(loadOnForks.u,height,tilt),loadOnForks.v+side),a:t.a+loadOnForks.angle,special:loadOnForks.special
  })
  if(height>=pitchHeight && height<=pitchHeight+clearance) {
    for(const blade of blades) blade.overBed=true
    if(load && height>=pitchHeight+slack) load.overBed=true
  }
  const backplate=vehicle==='retract' && extension>0?
    offset(t,extension+forkReach(pivotX-.095,height,tilt),side,.04,.48):null
  const parts={chassis,blades,load,vehicle,height,backplate,all:[chassis,...blades,...(load?[load]:[])]}
  if(Math.abs(t.x-sideWall)<6 && Math.abs(t.z-depotPlan.gateZ)<9) cour.gauge(parts,height,vehicle,tilt)
  return parts
}
// When requested, visit every blocking pair at the attempted pose. In
// ordinary physics checks stop as soon as the first obstruction is found.
function hits(parts,b,tier=0,previous,report,height=lift,base=0) {
  function touches(part,solid,before) {
    if(!obstructs(part,solid,before)) return false
    if(!report) return true
    report(part,solid)
    return false
  }
  if((tier!==3 || base+Math.max(2.4,height+.92)>ground+tiers[tier]) && base<ground+tiers[tier]+palletHeight && touches(parts.chassis,b,previous?.chassis)) return true
  const difference=height-tiers[tier]
  if(parts.load && difference>slack-palletHeight && difference<slack+palletHeight && touches(parts.load,b,previous?.load)) return true
  if(difference>1.32 || difference<-.14) return false
  if(parts.backplate && touches(parts.backplate,b,previous?.backplate)) return true
  const forkTouches=solid=>parts.blades.some((f,i)=>touches(f,solid,previous?.blades[i]))
  if(difference>slack+.0001) return forkTouches(b)
  if(!parts.blades.some(f=>overlaps(f,b))) return false
  for(const u of [-.61,0,.61]) for(const v of freight.feet(b)) {
    const foot=offset(b,u,v,.08,.08)
    if(forkTouches(foot)) return true
  }
  return false
}
// A dock reserves a single pallet until it reaches the pickup position.
// Only the exposed area is locked while the conveyor is extending.
function replenish() {
  if(exercices.active) return
  const demo=floorWork.training?.n===7
  if(shift.exercise || floorWork.training && (!demo || freeSerial)) return
  if(!careerMode && freight.trial && freeSerial) return
  if(careerMode && (!shift.pending || activeEvent('outage'))) return
  const parts=shapes(rect(x,z,heading))
  const alternate=careerMode && dayPlan(shift.day)!==legacyPlan && issuedCount(shift)%2
  for(const inlet of alternate?[inlets[1],inlets[0]]:inlets) {
    if(!careerMode && (freight.trial || demo) && freeSerial) break
    if(inlet.moving || yard.blocks(inlet.area) || jack.intersects(inlet.area) || parts.all.some(b=>overlaps(inlet.area,b)) ||
      opposingTruck()?.all.some(b=>overlaps(inlet.area,b)) || resting().some(p=>overlaps(inlet.area,footprint(p)))) continue
    if(careerMode && !shift.pending) break
    let next=pallets.find(p=>!p.active && !p.outbound && !p.fall && !p.inbound &&
      (careerMode || (p.id<=freeLoads && !p.shipped)))
    if(!next && careerMode && pallets.length<poolLimit) next=addPallet()
    if(!next) break
    if(careerMode) {
      shift.pending--
      if(lanRole==='host') notifyLanBusiness()
      recycle(next)
    }
    const serial=careerMode?issuedCount(shift):++freeSerial
    assignShipment(next,shipment(serial,masses[(next.id-1)%masses.length],careerMode))
    next.inbound=true
    tabletDirty=true
    inlet.load=next
    inlet.moving=true
    inlet.time=0
  }
}
function conveyor(inlet,open,length) {
  inlet.door.position.y=2.74*open
  for(const panel of inlet.door.children) {
    panel.visible=panel.position.y+inlet.door.position.y<2.82
  }
  inlet.belt.visible=length>0
  inlet.belt.scale.x=length
  inlet.slats.forEach((slat,i)=>{
    const offset=i*.19+(inlet.time*1.42)%.19
    slat.visible=offset<length
    slat.position.x=inlet.belt.position.x+offset
  })
}
function paintReceiving(inlet) {
  const t=inlet.time
  const open=THREE.MathUtils.smoothstep(Math.min(t,4.9-t),0,.85)
  const extension=clamp(Math.min((t-.70)/2.0,(4.05-t)/.90),0,1)
  conveyor(inlet,open,2.76*extension)
}
function unload(dt) {
  if(dt>0 && activeEvent('outage')) return
  for(const inlet of inlets) {
    if(!inlet.moving) continue
    inlet.time+=dt*multiplier('conveyor')
    const t=inlet.time
    const progress=clamp((t-.85)/2.3,0,1)
    paintReceiving(inlet)
    const p=inlet.load
    if(p) {
      // Reconstruct the start of this belt stroke, even if a recycled
      // pallet record still contains the coordinates of an old delivery.
      const last=clamp((t-dt*multiplier('conveyor')-.85)/2.3,0,1)
      p.x=inlet.x-3.25*(1-progress)
      p.z=inlet.z
      p.a=0
      if(progress>last) walking.palletHit(p,inlet.x-3.25*(1-last),inlet.z,dt)
      if(progress===1) {
        p.inbound=false
        p.active=true
        if(lanRole==='host') notifyLanBusiness()
        if(activeEvent('damaged') && !shift.damagedReceipt && p.bill.received) {
          shift.damagedReceipt=p.bill.number
          p.damage=.42
          instruction=p.bill.ref+' · Sangles fragilisées à la réception'
        }
        inlet.load=null
        tabletDirty=true
        if(p.bill?.received) reserveStock()
      }
    }
    if(t>=4.9) inlet.moving=false
  }
}
// The hangar can open while the blades are still under the load. Stop the
// clock at docking until the whole travel path of the belt is clear.
const dockedAt=3.3, extendedAt=4.4, loadedAt=6.9, stowedAt=7.8
const sealedAt=8.7, leavingAt=9, goneAt=11.35, closedAt=12.35
function resetExit(d) {
  Object.assign(d,{time:0,load:null,area:null})
  if(d.tunnel) d.gag=undefined
  openShutter(d.door,3.15,d.tunnel?1:0)
  if(d.vehicle) {
    openShutter(d.rear,2.68,1)
    d.vehicle.visible=false
  }
  d.belt.visible=false
  for(const slat of d.slats) slat.visible=false
}
function heldForTomorrow(p,orders=null) {
  const b=p?.bill
  return careerMode && b?.received && !b.code && shift.day>=shift.stockDay &&
    (orders || ordersOn(shift.day+1)).some(order=>order.goods===b.goods)
}
function offerShipment(p) {
  const d=exits.find(d=>d.portal.visible && onExit(p,d))
  if(!d) return
  if(heldForTomorrow(p)) {
    p.destination=null
    return p.bill.ref+' · Départ demain. Reprenez la palette pour dégager le quai.'
  }
  if(!d.load && !dockWaiting(d)) startShipment(d,p)
  else p.destination=d
}
function startShipment(d,p,gag) {
  d.load=p
  if(d.tunnel) d.gag=gag??tunnelGags.roll()
  d.startX=p.x
  d.startZ=p.z
  const {frame}=d,dx=p.x-frame.x,dz=p.z-frame.z
  d.startAcross=dx*frame.c+dz*frame.s
  d.startDepth=dz*frame.c-dx*frame.s
  const angle=p.a-frame.a
  const reach=freight.span(p)/2*Math.abs(Math.cos(angle))+.7*Math.abs(Math.sin(angle))
  const halfWidth=.7*Math.abs(Math.cos(angle))+freight.span(p)/2*Math.abs(Math.sin(angle))
  d.length=d.startDepth+reach+.04
  // Réserver aussi le gabarit une fois centré. Des tuyaux en biais
  // peuvent dépasser les 1,42 m de demi-largeur du tapis.
  const corridor=d.tunnel?Math.max(1.42,halfWidth):1.42
  const left=Math.min(d.startAcross-halfWidth,-corridor),right=Math.max(d.startAcross+halfWidth,corridor)
  d.path=offset(frame,(left+right)/2,d.length/2,(right-left)/2,d.length/2)
  p.destination=null
  p.outbound=d
}
function paintDeparture(d) {
  const t=d.time
  const phase=(a,b)=>THREE.MathUtils.smoothstep(t,a,b)
  let distance=0
  if(d.vehicle) {
    openShutter(d.door,3.15,phase(0,1)-phase(goneAt,closedAt))
    distance=12*(1-phase(1,dockedAt)+phase(leavingAt,goneAt))
    d.vehicle.visible=distance<12
    d.vehicle.position.z=-.08-distance
    if(d.vehicle.visible) {
      fade(d.surfaces,1-THREE.MathUtils.smoothstep(distance,9,12))
      for(const wheel of d.wheels) wheel.rotation.x=-distance/.43
    }
    openShutter(d.rear,2.68,1-phase(stowedAt,sealedAt))
  }
  // E01/E02 déploient le tapis puis recentrent la charge sur place pendant
  // la mise en route. À extendedAt, elle peut avancer droit sous le portique.
  const deployedAt=d.tunnel?(dockedAt+extendedAt)/2:extendedAt
  const length=d.length*(phase(dockedAt,deployedAt)-phase(loadedAt,stowedAt))
  d.belt.visible=length>0
  d.belt.scale.z=length
  const travel=phase(extendedAt,loadedAt)
  // The same clock and payment boundary survive old careers. The
  // downstream belt carries the load all the way under the sorting hood.
  const advance=d.tunnel?(d.startDepth+18)*clamp((t-extendedAt)/(goneAt-extendedAt),0,1):
    (d.startDepth+6.75)*travel
  if(d.tunnel) d.strips.position.z=.14-advance%.28
  else d.turnRollers(advance)
  d.slats.forEach((slat,i)=>{
    const offset=(i+1)*.18-advance%.18
    slat.position.z=offset
    slat.visible=offset<length
  })
  const centering=d.tunnel?phase(deployedAt,extendedAt):phase(extendedAt,extendedAt+.76)
  return {advance,distance,centering}
}
function playSharedSound(kind,level,point) {
  effects.play(kind,level,point)
  if(lanRole==='host') queueLanSound(kind,level,point)
}
function dispatch(dt) {
  if(dt>0 && activeEvent('outage')) return
  for(const d of exits) {
    if(!d.load && d.portal.visible && !dockWaiting(d)) {
      const queued=resting().find(p=>p.destination===d && p.tier===0 && onExit(p,d))
      if(queued) instruction=offerShipment(queued) || instruction
    }
    const p=d.load
    if(!p) continue
    let t=d.time+dt*multiplier('conveyor')
    if(d.time<=dockedAt && t>dockedAt) {
      if(dockWaiting(d)) {
        if(d.time===dockedAt) continue
        t=dockedAt
      }
      const parts=shapes(rect(x,z,heading))
      if(jack.intersects(d.path) || parts.all.some(b=>overlaps(d.path,b)) || opposingTruck()?.all.some(b=>overlaps(d.path,b)) ||
        pallets.some(q=>q!==p && q.active && overlaps(d.path,footprint(q)))) {
        if(d.time===dockedAt) continue
        t=dockedAt
      } else if(t>dockedAt) d.area=d.path
    }
    d.time=t
    const {advance,distance,centering}=paintDeparture(d)
    // Guide an off-centre pallet into the trailer without snapping or
    // changing its angle. It travels with the truck once loaded.
    const across=d.startAcross*(1-centering)
    const depth=d.startDepth-advance-(t>leavingAt?distance:0)
    const position=offset(d.frame,across,depth)
    const oldX=p.x,oldZ=p.z
    p.x=position.x
    p.z=position.z
    if(dt>0 && !p.shipped && (p.x!==oldX || p.z!==oldZ)) walking.palletHit(p,oldX,oldZ,dt)
    if(t>=stowedAt) d.area=null
    if(t>=leavingAt && !p.shipped) {
      p.shipped=true
      delivered++
      if(!careerMode && freight.trial) freight.result=d.id
      if(careerMode && p.bill?.dock===d.id) playSharedSound('confirm',.48,d)
      recordOutcome(p,d.id)
    }
    if(p.shipped && (d.tunnel?t>=goneAt:distance>=9)) p.active=false
    if(t>=closedAt) {
      p.outbound=null
      resetExit(d)
      // A new deposit made after retraction waits for the hangar to close.
      const next=resting().find(q=>q.destination===d && q.tier===0 && onExit(q,d))
      if(next && !dockWaiting(d)) instruction=offerShipment(next) || instruction
    }
  }
  tunnelGags.pair()
}
function departureHint(d) {
  if(activeEvent('outage')) return d.id+' · Chargement suspendu par la coupure électrique.'
  if(dockWaiting(d)) return d.id+' · '+operationsEvent(shift.day).title+'.'
  const t=d.time
  if(t<=dockedAt && shapes(rect(x,z,heading)).all.some(b=>overlaps(d.path,b)))
    return d.id+' · Reculez avec S pour dégager le tapis.'
  if(d.tunnel) return d.id+' · '+(t<=dockedAt?'Contrôle de la zone':t<extendedAt?'Mise en route du tapis':
    t<leavingAt?'Transfert vers le traitement':'Colis transmis au traitement')
  const status=t<1?'Ouverture du hangar':t<dockedAt?'Mise à quai du camion':
    t===dockedAt?'Dégagez le tapis':t<extendedAt?'Déploiement du tapis':
    t<loadedAt?'Chargement par tapis embarqué':t<stowedAt?'Retrait du tapis':
    t<leavingAt?'Fermeture de la remorque':t<goneAt?'Départ du camion':'Fermeture du hangar'
  return d.id+' · '+status
}
// SI units. The drive transmits only a fraction of the truck inertia through
// the mast on impact. Tyre traction then competes with pallet floor friction.
const gravity=9.81, truckMass=2800, friction=.48
const clamp=THREE.MathUtils.clamp
let liftSpeed, bend, yawTransfer
function approach(value,target,step) {
  return value+clamp(target-value,-step,step)
}
// On a grazing contact, let the truck and load move together along the
// touching face. Never change their relative pose or bypass a solid post.
function slideAlongPost(load,dx,dz,previous,canHit) {
  const travel=Math.hypot(dx,dz)
  for(const [u,v] of [[load.c,load.s],[-load.s,load.c],[0,1],[1,0]]) {
    const tangent=dx*u+dz*v
    if(Math.abs(tangent)<.95*travel) continue
    const sx=tangent*u,sz=tangent*v
    const t=rect(x+sx,z+sz,heading)
    const parts=shapes(t)
    if(!rackBlocks(parts,previous,canHit)) return {t,parts,dx:sx,dz:sz}
  }
}
function move(dx,dz,da,dt,deferHit=false) {
  if(dx||dz||da) instruction=''
  const previous=shapes(rect(x,z,heading))
  let t=rect(x+dx,z+dz,heading+da)
  let parts=shapes(t)
  if(tandem.active && !tandem.clear(t)) return false
  const canHit=dt>0 && Math.hypot(dx,dz,da*1.2)>=dt*.02
  if(rackBlocks(parts,previous,canHit)) {
    const speed=Math.hypot(dx,dz,da*(cargo?2:1.2))/dt
    if(contratsCour.blocks(parts,previous)) return false
    if(passages.blocks(parts,previous,null,null,canHit)) {
      if(canHit) jack.struck(parts,previous,speed,cargo)
      return false
    }
    if(cour.high(parts,Math.max(lift,fork.target),carryingTruck) && !parts.all.some(cour.panelHits)) {
      instruction=cour.hint({x,z}) || 'Hauteur limitée · Abaissez le mât avant de franchir le passage.'
      return false
    }
    if(semi.tooHigh(parts,Math.max(lift,fork.target),carryingTruck)) {
      instruction=semi.wall({x}).id+' · Abaissez les fourches avant d’entrer dans la semi.'
      return false
    }
    const metal=parts.all.some((b,i)=>rackContact(b,previous.all[i],i?parts.height:0)) || inRack(parts.chassis) || intersectsDeck(parts,lift)
    // A counterweight or a blade can hit first without touching the
    // goods. Use the actual face and its normal, even with particles off.
    const faces=cargo && speed>=1?impactContacts.truck(parts,previous):null
    if(faces) for(const hit of faces) if(hit.part===3) {
      const vx=dx-da*(hit.z-z),vz=dz+da*(hit.x-x)
      markImpact(cargo,Math.abs(vx*hit.nx+vz*hit.nz)/dt)
    }
    effects.contact('chariot contre obstacle',metal?'metal':'wall',speed,truckMass+loadMass(),cargo || {x,z},
      ()=>faces || impactContacts.truck(parts,previous))
    if(!cargo || tandem.active || da || velocity>=0 || !posts.some(p=>overlaps(parts.load,p))) return false
    const glide=slideAlongPost(parts.load,dx,dz,previous,canHit)
    if(!glide) {
      instruction='Vérifiez les montants. Si la palette reste coincée, déposez-la puis ouvrez sa fiche avec I.'
      return false
    }
    t=glide.t
    parts=glide.parts
    dx=glide.dx
    dz=glide.dz
  }
  const tow=yard.current()==='tracteur' && yard.coupled
  const trailer=tow?yard.follow(t):null
  if(trailer===false) {instruction='Remorque bloquée · Redressez le tracteur.';return false}
  // Rejeter les colis éloignés avant les tests orientés. L'enveloppe
  // inclut les fourches, les rallonges, le tablier et les charges longues.
  let reach=0
  for(const b of parts.all) reach=Math.max(reach,Math.abs(b.x-t.x)+b.w+b.d,Math.abs(b.z-t.z)+b.w+b.d)
  if(parts.backplate) reach=Math.max(reach,Math.abs(parts.backplate.x-t.x)+1,Math.abs(parts.backplate.z-t.z)+1)
  const contacts=[]
  for(const p of pallets) {
    if(!p.active || p.loose || p===cargo) continue
    const limit=reach+(palletWidth+freight.span(p))*.5
    if(Math.abs(p.x-t.x)>limit || Math.abs(p.z-t.z)>limit || lanCarrying(p) || jack.carries(p)) continue
    if(hits(parts,footprint(p),p.tier,previous)) contacts.push(p)
  }
  if(tow && contacts.length || contacts.some(contratsCour.onDeck)) return false
  if(contacts.length) {
    const mass=contacts.reduce((sum,p)=>sum+p.mass,0)
    const radius=da?Math.max(...contacts.map(p=>Math.hypot(p.x-x,p.z-z))):1
    const speed=Math.abs(da?omega*radius:velocity)
    const inertia=truckMass*(da?.085:.16)
    const resistance=mass*gravity*friction
    const creep=clamp((5900-resistance)/15000,.035,.23)
    // Inelastic impact, then sustained low-speed pushing. A pallet already
    // sliding with the truck does not receive another full impact each step.
    const carried=contacts.reduce((sum,p)=>sum+p.mass*Math.max(0,
      da?Math.sign(da)*((p.x-x)*p.vz-(p.z-z)*p.vx)/radius:
      Math.sign(velocity)*(p.vx*t.c+p.vz*t.s)),0)
    if(canHit) for(const p of contacts) {
      const relative=da?Math.hypot(dx/dt-omega*(p.z-z)-p.vx,dz/dt+omega*(p.x-x)-p.vz):
        Math.hypot(dx/dt-p.vx,dz/dt-p.vz)
      markImpact(p,relative)
      if(parts.load && Math.abs(lift-slack-tiers[p.tier])<palletHeight &&
         obstructs(parts.load,footprint(p),previous.load)) markImpact(cargo,relative)
    }
    effects.contact('chariot contre palette','carton',speed-carried/mass,mass,contacts[0],
      ()=>impactContacts.truck(parts,previous,{pallets:contacts}))
    if(contacts.some(p=>p.outbound)) return false
    const shared=(inertia*speed+carried)/(inertia+mass)
    const limited=Math.min(speed,Math.max(creep,shared-resistance*dt/(mass+inertia)))
    const ratio=limited/(speed||1)
    if(da) omega*=ratio
    else velocity*=ratio
    dx*=ratio
    dz*=ratio
    da*=ratio
    t=rect(x+dx,z+dz,heading+da)
    parts=shapes(t)
    if(rackBlocks(parts,previous,canHit)) return false
    const pushed=[],others=resting()
    for(const p of contacts) {
      const px=p.x+dx+(Math.cos(da)-1)*(p.x-x)-Math.sin(da)*(p.z-z)
      const pz=p.z+dz+(Math.cos(da)-1)*(p.z-z)+Math.sin(da)*(p.x-x)
      const b=footprint({x:px,z:pz,a:p.a+da,special:p.special})
      const before=footprint(p)
      if(passages.blocksPallet(b,before,p.tier,canHit) || palletBlocked(b,before,p.tier) || others.some(q=>q.tier===p.tier &&
        !contacts.includes(q) && obstructs(b,footprint(q),before))) return false
      pushed.push({p,px,pz})
    }
    for(const {p,px,pz} of pushed) {
      const oldX=p.x,oldZ=p.z,oldAngle=p.a
      Object.assign(p,{vx:(px-p.x)/dt,vz:(pz-p.z)/dt,x:px,z:pz,a:p.a+da,pushed:true})
      if(canHit) walking.palletHit(p,oldX,oldZ,dt,oldAngle)
    }
  }
  yard.followCommit(trailer)
  if(canHit && !deferHit) walking.truckHit(parts,previous,dt)
  x=t.x
  z=t.z
  heading=t.a
  if(cargo) Object.assign(cargo,{x:parts.load.x,z:parts.load.z,a:parts.load.a})
  return true
}
function palletBlocked(b,previous,tier=0) {
  return yard.blocks(b,previous) || outside(b) || rackContact(b,previous,tiers[tier]) ||
    !!opposingTruck()?.all.some(solid=>obstructs(b,solid,previous))
}
// Contact determines the inventory entry, never the physical support.
// An overhanging load must still be able to slide, tip and fall.
function reassessSupport(p,base=tiers[p.tier]) {
  const b=footprint(p)
  locateStock(p,base===tiers[p.tier]?baysFor(b,p.tier):[])
  if(p.tier>0 && !contratsCour.onDeck(p) && (!p.bay || !fullyInside(b,p.bay,p.tier))) freePallet(p,base)
}
function slide(dt) {
  if(!pallets.some(p=>p.active && (p.pushed || p.vx || p.vz))) return
  const others=resting()
  const other=opposingTruck()
  const parts=shapes(rect(x,z,heading))
  for(const p of others) {
    if(p.pushed) {p.pushed=false;reassessSupport(p);continue}
    const speed=Math.hypot(p.vx,p.vz)
    if(!speed) continue
    const k=Math.max(0,1-friction*gravity*dt/speed)
    p.vx*=k
    p.vz*=k
    const b=footprint({x:p.x+p.vx*dt,z:p.z+p.vz*dt,a:p.a,special:p.special})
    const before=footprint(p)
    const blockedByRack=rackContact(b,before,tiers[p.tier])
    const atLimit=outside(b)
    const hitPeer=other?.all.some(solid=>obstructs(b,solid,before))
    if(passages.blocksPallet(b,before,p.tier,true)) {p.vx=p.vz=0;continue}
    const target=others.find(q=>q!==p&&q.tier===p.tier&&obstructs(b,footprint(q),before))
    if(blockedByRack || atLimit || hitPeer || hits(parts,b,p.tier) || target) {
      markImpact(p,speed)
      if(target) markImpact(target,speed)
      if(parts.load && Math.abs(lift-slack-tiers[p.tier])<palletHeight &&
         obstructs(b,parts.load,before)) markImpact(cargo,speed)
      for(const peer of other?.remotes || []) if(peer.load && Math.abs(peer.vehicleState.lift-slack-tiers[p.tier])<palletHeight &&
         obstructs(b,peer.load,before)) markImpact(peer.vehicleState.cargo,speed)
      effects.contact('palette '+p.id,blockedByRack || hitPeer?'metal':atLimit?'wall':'carton',speed,p.mass,p,
        ()=>impactContacts.sliding(p,b,before,parts,other,others))
      p.vx=p.vz=0
    } else {
      p.x=b.x
      p.z=b.z
      walking.palletHit(p,before.x,before.z,dt)
      reassessSupport(p)
    }
  }
}
// S tire le sélecteur en arrière sans effacer le rapport avant choisi.
function leverGear() {
  return (keys.has('s') && !keys.has('z')) || velocity<-.01 ? -1 : driveGear
}
function drive(dt,worldStep=true) {
  const startX=x,startZ=z,startAngle=heading
  const turn=Number(keys.has('d'))-Number(keys.has('q'))
  const speed=Number(keys.has('z'))-Number(keys.has('s'))
  const slow=keys.has('shift') || tandem.active || cargo?.special?.sku==='PD'
  const v=yard.spec(),base=v.id==='base',towing=v.id==='tracteur' && yard.coupled
  const mass=v.id==='diesel'?4400:v.id==='elec'?1200:truckMass
  const ratio=mass/(mass+loadMass()+(towing?1900:0)+(carryingTruck?lanPhysics.mass(lanTruckAt(lanPhysics.riderSlot(lanSlot(drivingGuestTruck))) || lanOther):0))
  // La seconde modifie la vitesse de pointe, jamais le couple ni les
  // limites d'approche. Le recul garde la démultiplication d'origine.
  const ratedSpeed=driveGear===2 && speed>0?v.secondSpeed/3.6:base?5.025:v.speed/3.6
  const topSpeed=ratedSpeed*ratio*(base && partInventory('truck').has('truck')?1.12:1)*yard.health()
  const limit=batteryEmpty()?.65:slow || yard.boost(v.id)>.03 ? .75 : topSpeed*(speed>0 && base?multiplier('traction'):1)
  const steering=(slow?.42:1.75*ratio)*v.steer
  const braking=!speed || speed*velocity<0 || Math.abs(velocity)>limit
  const wet=cour.wet(x,z)
  const gain=multiplier(braking?'brakes':'tires')*(wet?(braking?.64:.80):1)
  const initialSpeed=velocity
  const coasting=lanPeer && lanPhysics.coasting(drivingGuestTruck)
  velocity=approach(velocity,speed*limit,(speed?3.6*v.accel*(base?multiplier('truck'):1):coasting?1.65:6)*ratio*gain*dt)
  if(truckPose) {
    // Let the motor and wheels spin, without driving the centre of mass.
    omega=0
    animateWheels(dt,turn,velocity*dt,0)
    return
  }
  if(batteryActive() && !v.fuel && braking && recharge.phase()!=='broken' && partInventory('regen').has('regen')) {
    // Measure controlled deceleration before obstacle contact can alter speed.
    const remaining=initialSpeed*velocity>0?velocity:0
    const recovered=.0065*Math.max(0,initialSpeed**2-remaining**2)
    const stored=Math.min(batteryCapacity()-shift.energy,recovered)
    shift.energy+=stored
    if(trialBattery) trialRecovered+=stored
  }
  // Reversing changes yaw, while the steering wheel and rear tyres keep their angle.
  // Ease the reverse steering lock as forward torque arrests the rollback.
  // Leave some angular momentum across zero, and retain the pivot at rest.
  const rollback=speed>0 && velocity<0
  const reverseGain=rollback ? .32+.20*Math.min(1,-velocity/limit) : 1
  const yawInput=velocity<0?-turn*reverseGain:turn
  omega=approach(omega,yawInput*steering,(turn?4.8:9*multiplier('tires'))*(wet?.74:1)*dt)
  if(omega&&!move(0,0,omega*dt,dt,!worldStep)) omega=0
  if(velocity&&!move(velocity*dt*Math.cos(heading),velocity*dt*Math.sin(heading),0,dt,!worldStep)) velocity=0
  if(cargo?.withdrawing && !inserted(shapes(rect(x,z,heading)))) cargo.withdrawing=false
  if(worldStep) slide(dt)
  const forward=(x-startX)*Math.cos(heading)+(z-startZ)*Math.sin(heading)
  animateWheels(dt,turn,forward,heading-startAngle)
  if(worldStep) replenish()
}
const axes=Array.from({length:4},()=>({q:0,v:0}))
const [pitch,roll,nose,lean]=axes
function loadMass() {
  return cargo?(cargo.lost?30:cargo.mass*(tandem.active?.5:1)):0
}
function addPallet() {
  const index=pallets.length%kraftTones.length
  const p={id:pallets.length+1,model:parcel(),wear:0}
  p.shade=contactPatch(1.81,1.81,.94,finish.footShade)
  p.mass=masses[index]
  // Local centre of mass in metres from the pallet base.
  const [x,z,height]=[[0,0,.76],[.04,-.03,.86],[-.03,.02,.69],
    [.02,.05,.79],[-.04,-.02,.92],[0,.03,.74]][index]
  p.cg={x,z,height}
  p.baseCg={...p.cg}
  p.special=null
  p.box=p.model.userData.carton
  p.tag=document.createElement('div')
  p.tag.className='parcel-tag'
  p.tag.hidden=true
  document.querySelector('#view').append(p.tag)
  p.model.traverse(configureShadows)
  p.ticket=attachTickets(p.box)
  p.surfaces=fadeMaterials(p.box)
  for(const m of p.surfaces) if(m.map===finish.carton || m.map===finish.lid) m.color.setHex(kraftTones[index])
  if(graphics.detailed) {
    graphics.apply(p.model)
    graphics.update(p.surfaces)
  }
  neighbours.push(obstacle(palletWidth,palletHeight,palletWidth,0,-10,0))
  pallets.push(p)
  return p
}
// Local bundle of cannon-es 0.20.0 (MIT), exporting World, Body, Box and Vec3.
// Unsecured pallets use rigid bodies. The same nine feet, deck and carton
// used for rendering bear on the rails, forks and nearby loads. Positions
// of dynamic bodies are relative to the measured centre of mass.
const world=new CANNON.World({gravity:new CANNON.Vec3(0,-gravity,0)})
world.solver.iterations=18
world.defaultContactMaterial.friction=.46
world.defaultContactMaterial.restitution=.025
world.defaultContactMaterial.contactEquationStiffness=1e9
const vec=(x,y,z)=>new CANNON.Vec3(x,y,z)
function solid(w,h,d,surface='metal') {
  const shape=new CANNON.Box(vec(w/2,h/2,d/2))
  shape.impactSurface=surface
  return shape
}
function obstacle(w,h,d,x,y,z) {
  const body=new CANNON.Body({shape:solid(w,h,d),position:vec(x,y,z)})
  world.addBody(body)
  return body
}
const concrete=obstacle(2*sideWall,.2,depth,0,ground-.1,centreZ)
const northConcrete=obstacle(2*sideWall,.2,expansionDepth,0,ground-.1,compactNorth-expansionDepth/2)
const annexConcrete=obstacle(2*sideWall,.2,expansionDepth,0,ground-.1,expandedNorth-expansionDepth/2)
const garageConcrete=obstacle(depotPlan.right-depotPlan.left,.2,depotPlan.bottom-south,
  depotPlan.axis,ground-.1,(south+depotPlan.bottom)/2)
for(const wall of garageWalls) obstacle(2*wall.w,8,2*wall.d,wall.x,4,wall.z)
const warehouseFloors=[concrete,northConcrete,annexConcrete,garageConcrete]
const [manualDock,westDock]=semi.docks.map(createManualDock)
for(const [i,row] of storageRows.entries()) {
  row.decks=row.levels.map(height=>height===0?warehouseFloors[Math.max(0,i-1)]:
    height===tiers[3]?obstacle(2*rowHalfWidth,deck,2*row.upper.d,0,ground+height-deck/2,row.upper.z):
    obstacle(2*rowHalfWidth,deck,2*halfDepth,0,ground+height-deck/2,row.z))
  row.bodies=[...row.decks.slice(i<2?1:0),
    obstacle(2*rowHalfWidth,.24,.1,0,5.65,row.z+halfDepth-.055),
    ...row.solids.map(b=>obstacle(2*b.w,5.74,2*b.d,b.x,2.87,b.z)),
    ...(row.upper?upperStops.map(b=>obstacle(2*b.w,.34,2*b.d,b.x,ground+tiers[3]+.17,b.z)):[])]
  if(i>=2) for(const body of row.bodies) world.removeBody(body)
}
function syncWarehouse(count) {
  if(count===rows.length) return
  for(let i=2;i<storageRows.length;i++) {
    if((i<count)===(i<rows.length)) continue
    for(const body of storageRows[i].bodies) {
      if(i<count) world.addBody(body)
      else world.removeBody(body)
    }
  }
  rows.splice(0,rows.length,...storageRows.slice(0,count))
  bays.splice(0,bays.length,...rows.flatMap(row=>row.bays))
  posts.splice(0,posts.length,...rows.flatMap(row=>row.posts))
  rackSolids.splice(0,rackSolids.length,...rows.flatMap(row=>row.solids))
  northExtension.visible=count>=3
  annex.visible=count===4
  const nextNorth=northFor(count)
  moveBackDocks(nextNorth-north)
  backWall.position.z=north=nextNorth
  tabletDirty=true
}
function moveBackDocks(distance) {
  if(!distance) return
  for(const d of baseExits) {
    d.frame.z+=distance
    d.z+=distance
    d.portal.position.z+=distance
    if(d.load) {
      // The occupied dock and its conveyor keep their progress during construction.
      d.load.z+=distance
      d.startZ+=distance
      d.path.z+=distance
    }
    // A pallet waiting on the old loading mark can be collected for the new dock.
    for(const p of pallets) if(p.destination===d) p.destination=null
  }
}
function createTruckColliders() {
  const carriage=new CANNON.Body()
  for(const side of [-1,1]) carriage.addShape(solid(1.36,.08,.115),vec(.68,-.04,side*.305))
  const cab=new CANNON.Body()
  cab.addShape(solid(2.1,2,1.22),vec(-.1,1,0))
  for(const side of [-1,1]) cab.addShape(solid(.125,4.9,.12),vec(.98,2.45,side*.36))
  return {cab,carriage}
}
const {cab,carriage}=createTruckColliders()
world.addBody(cab)
world.addBody(carriage)
const neighbours=[]

function syncCollider(body,model) {
  body.position.copy(model.position)
  body.quaternion.copy(model.quaternion)
  body.aabbNeedsUpdate=true
}
function listenToLoad(p,body) {
  body.addEventListener('collide',event=>{
    const target=event.body
    const speed=Math.abs(event.contact.getImpactVelocityAlongNormal())
    const sound=warehouseFloors.includes(target)?(speed>1.45?'drop':'floor'):
      (target.mass>0 || neighbours.includes(target)?'carton':'metal')
    markImpact(p,speed)
    const other=neighbours.indexOf(target)
    if(other>=0) markImpact(pallets[other],speed)
    effects.contact('palette '+p.id,sound,speed,body.mass,p,()=>{
      const hit=event.contact,first=hit.bi===body
      const {x,y,z}=body.position.vadd(first?hit.ri:hit.rj)
      // Cannon oriente la normale de bi vers bj. La faire ressortir de
      // la surface touchée, y compris si la fourche heurte une charge libre.
      const striker=target===carriage || target===cab ||
        lanTrucks().some(({model:m})=>target===m?.colliders?.carriage || target===m?.colliders?.cab)
      const sign=(first?-1:1)*(striker?-1:1)
      const shape=first===striker?hit.si:hit.sj
      const surface=warehouseFloors.includes(target)?'mineral':
        neighbours.includes(target)?(y-target.position.y+palletHeight/2>.32?
          pallets[neighbours.indexOf(target)].special?.surface || 'cardboard':'wood'):
        shape.impactSurface
      return [{x,y,z,nx:sign*hit.ni.x,ny:sign*hit.ni.y,nz:sign*hit.ni.z,surface,part:3}]
    })
  })
}
function freePallet(p,base) {
  const cg=p.cg
  const body=new CANNON.Body({mass:p.mass,position:vec(p.x,ground+base,p.z)})
  body.quaternion.setFromAxisAngle(vec(0,1,0),-p.a)
  body.position.vadd(body.quaternion.vmult(vec(cg.x,cg.height,cg.z)),body.position)
  const add=(w,h,d,x,y,z,surface='wood')=>body.addShape(solid(w,h,d,surface),vec(x-cg.x,y-cg.height,z-cg.z))
  for(const a of [-.61,0,.61]) for(const b of freight.feet(p)) add(.16,.24,.16,a,.12,b)
  add(palletWidth,.08,freight.depth(p),0,.28,0)
  add(1.27,1.06,freight.bodyDepth(p),0,.85,0,p.special?.surface || 'cardboard')
  body.velocity.set(p.vx,0,p.vz)
  body.angularDamping=.16
  listenToLoad(p,body)
  world.addBody(body)
  p.loose={body,still:0,stackRest:0,age:0,broken:false,base}
  p.vx=p.vz=0
}
function removeBody(p) {
  if(p.loose?.carton) world.removeBody(p.loose.carton)
  if(p.loose) world.removeBody(p.loose.body)
  p.loose=null
}
// A foot may catch on a shelf while the carton hangs over the aisle.
// When the straps fail, preserve the carton’s pose and momentum.
function splitLoad(p) {
  const {body}=p.loose
  scene.attach(p.box)
  const carton=new CANNON.Body({mass:p.mass-30,shape:solid(1.27,1.04,freight.bodyDepth(p),p.special?.surface || 'cardboard')})
  syncCollider(carton,p.box)
  body.getVelocityAtWorldPoint(carton.position,carton.velocity)
  carton.angularVelocity.copy(body.angularVelocity)
  body.mass=30
  body.removeShape(body.shapes.at(-1))
  listenToLoad(p,carton)
  world.addBody(carton)
  p.loose.carton=carton
}
function bodyPose(p) {
  const {body,carton}=p.loose
  if(carton) {
    p.box.position.copy(carton.position)
    p.box.quaternion.copy(carton.quaternion)
  }
  const cg=p.cg
  p.model.quaternion.copy(body.quaternion)
  p.model.position.set(-cg.x,-cg.height,-cg.z).applyQuaternion(p.model.quaternion).add(body.position)
  p.x=p.model.position.x
  p.z=p.model.position.z
  const forward=new THREE.Vector3(1,0,0).applyQuaternion(p.model.quaternion)
  p.a=Math.atan2(forward.z,forward.x)
}
function trackLooseStock(p,upright,touching) {
  const level=tiers[p.tier]
  const flat=upright>.999 && Math.abs(p.model.position.y-ground-level)<.012
  const matches=!p.loose.broken && p.loose.base===level ? baysFor(footprint(p),p.tier) : []
  // A tilted pallet can still be touching the shelf. When resuming a save,
  // keep its last contact until the solver refreshes its contact list.
  if(!flat && matches.length) {
    const onDeck=touching ? touching(matches[0].row.decks[p.tier]) : p.bay
    if(!onDeck) matches.length=0
  }
  locateStock(p,matches)
  return flat && !!p.bay
}
const mastAxis=vec(0,0,1)
function alignTruckColliders(cab,carriage,model,tines,mastHeight,tilt,vehicle=yard.current()) {
  const noMast=vehicle==='tracteur' || vehicle==='elec'
  carriage.collisionFilterMask=vehicle==='tracteur'?0:-1
  syncCollider(cab,model)
  const {length,width}=yard.spec(vehicle)
  const body=cab.shapes[0]
  if(body.halfExtents.x!==length/2 || body.halfExtents.z!==width/2) {
    body.halfExtents.x=length/2
    body.halfExtents.z=width/2
    cab.shapeOffsets[0].x=1.07-length/2
    body.updateConvexPolyhedronRepresentation()
    body.updateBoundingSphereRadius()
  }
  cab.shapes.slice(1).forEach((shape,i)=>{
    const y=1.15+mastHeight/2
    if(shape.halfExtents.y!==y) {
      shape.halfExtents.y=y
      shape.updateConvexPolyhedronRepresentation()
      shape.updateBoundingSphereRadius()
    }
    const rail=cab.shapeOffsets[i+1]
    rail.x=Math.min(.65,yard.boost(vehicle))+forkReach(.98,y-pivotY,tilt)
    rail.y=noMast?-y:pivotY+(y-pivotY)*Math.cos(tilt)+(.98-pivotX)*Math.sin(tilt)
    cab.shapeOrientations[i+1].setFromAxisAngle(mastAxis,tilt)
  })
  cab.updateBoundingRadius()
  carriage.position.copy(tines.getWorldPosition(new THREE.Vector3()))
  carriage.quaternion.copy(tines.getWorldQuaternion(new THREE.Quaternion()))
  carriage.aabbNeedsUpdate=true
}
function stepLoose(dt) {
  if(!pallets.some(p=>p.loose) && !(lanPeer && lanPhysics.falling())) return
  yard.syncObstacles()
  cour.syncPhysics()
  alignForks()
  alignTruckColliders(cab,carriage,truck,forks,mast.position.y,mastTilt)
  for(const {truck:lanOther,model:lanModel} of lanTrucks()) if(lanModel?.colliders) {
    const {cab,carriage}=lanModel.colliders
    alignTruckColliders(cab,carriage,lanModel.truck,lanModel.forks,lanModel.mast.position.y,lanOther.mastTilt,lanOther.vehicle)
  }
  pallets.forEach((p,i)=>{
    const body=neighbours[i]
    body.collisionFilterMask=p.active&&!p.loose ? -1 : 0
    if(body.collisionFilterMask) {
      pose(p)
      syncCollider(body,p.model)
      body.position.y+=palletHeight/2
    }
  })
  world.step(dt)
  if(lanPeer && lanPhysics.falling()) lanPhysics.afterWorld(dt)
  for(const p of pallets) {
    if(!p.loose) continue
    const state=p.loose, body=state.body
    bodyPose(p)
    const upright=body.quaternion.vmult(vec(0,1,0)).y
    const touching=other=>world.contacts.some(c=>
      (c.bi===body && c.bj===other) || (c.bj===body && c.bi===other))
    if(!state.broken) {
      const tilt=Math.acos(clamp(upright,-1,1))
      strain(p,tilt,dt)
      const impact=warehouseFloors.some(touching) && state.base>.5
      if(impact || p.damage>=1) {
        if(!impact) {
          playSharedSound('strap',.53,p)
          splitLoad(p)
        }
        state.broken=true
        p.damage=1
        broken++
        recordOutcome(p,null)
        for(const band of p.box.children.slice(1,3)) band.visible=false
      }
    }
    const supported=trackLooseStock(p,upright,touching)
    if(state.broken) {
      state.age+=dt
      if(state.age>3.5) recycle(p)
      continue
    }
    // A small overhang can remain stable. Keep its exact location and
    // yaw when returning it to the regular pickup and collision system.
    const calm=body.velocity.length()<.04 && body.angularVelocity.length()<.06 &&
      !touching(carriage) && !lanTrucks().some(({model:m})=>touching(m?.colliders?.carriage))
    state.still=calm && supported ? state.still+dt : 0
    // A stack must keep its rigid body so that moving its support can topple it.
    // Recheck actual contact after loading a save and after every physics step.
    const onBox=calm && upright>.999 && Math.abs(p.model.position.y-ground-palletHeight)<.012 &&
      pallets.some((q,i)=>q!==p && q.active && !q.tier && !q.loose && !q.outbound &&
        q!==cargo && !lanCarrying(q) && touching(neighbours[i]))
    state.stackRest=onBox?state.stackRest+dt:0
    if(state.still>.45) removeBody(p)
  }
}
function recycle(p) {
  parcelHealth.reset(p)
  controlDesk.recycle(p)
  const shape=stockLevels.get(p)
  if(shape) shape.history.length=0
  removeBody(p)
  handling.collar(p,false)
  if(p.special) freight.setup(p,null)
  p.bill=null
  importsYard.packaging(p)
  p.lanIdentity=null
  p.lanMoving=p.lanLoose=p.lanBroken=false
  Object.assign(p,{x:0,z:0,a:0,inbound:false,outbound:null,destination:null,bay:null,tiedBay:null,tier:0,vx:0,vz:0,pushed:false,active:false,stored:false,shipped:false,fall:null,damage:0,hit:false,lost:false})
  p.model.add(p.box)
  p.box.scale.y=1
  p.box.position.set(0,.84,0)
  p.box.rotation.set(0,0,0)
  p.box.visible=true
  p.tag.hidden=true
  p.sorted=false
  for(const band of p.box.children.slice(1,3)) band.visible=true
}
function support(tier,base=tiers[tier]) {
  if(yard.current()==='tracteur') return
  const extension=yard.boost(yard.current())
  const t=rect(x,z,heading)
  for(const p of pallets) {
    if(!p.active || p===cargo || lanCarrying(p) || jack.carries(p) || p.outbound || p.tier!==tier) continue
    if((p.loose?.base ?? tiers[tier])!==base) continue
    if(p.loose && (p.loose.broken || Math.abs(p.model.position.y-ground-base)>.12 ||
      p.loose.body.quaternion.vmult(vec(0,1,0)).y<.975)) continue
    const u=(p.x-x)*t.c+(p.z-z)*t.s-extension
    const v=(p.z-z)*t.c-(p.x-x)*t.s-sideShift
    const angle=p.a-heading
    const b=freight.plate(p)
    // Sample the portions of each tine actually under the deck.
    const contacts=[]
    for(const side of [-.305,.305]) {
      for(let i=0;i<=34;i++) {
        const d=1.04+i*.04
        if(overlaps(b,offset(t,extension+d,side+sideShift,.019,.055))) contacts.push([d,side])
      }
    }
    if(!contacts.length) continue
    const sides=contacts.map(c=>c[1])
    return {p,u,v,angle,back:Math.min(...contacts.map(c=>c[0])),front:Math.max(...contacts.map(c=>c[0])),
      left:Math.min(...sides)-.0575,right:Math.max(...sides)+.0575}
  }
}
function handle(step=0,render=true) {
  if(walking.parked) return
  if(lanRole==='guest' && render) return queueLanFork(step)
  if(Math.abs(step)===3) {
    const next=step>0?2:1
    if(next===driveGear) return
    driveGear=next
    if(render) update()
    return
  }
  if(yard.command(step)) {if(render) update();return}
  if(tandem.active) {
    if(!step) tandem.release()
    else instruction='Transport en tandem · Gardez la charge basse.'
    return
  }
  instruction=''
  if(step>0 && shapes(rect(x,z,heading)).all.some(semi.enters)) {
    instruction=semi.wall({x}).id+' · Gardez les fourches basses sous le toit de la semi.'
    if(render) update()
    return
  }
  if(batteryEmpty() && (step>0 || (!step && !fork.carry))) {
    if(render) update()
    return
  }
  if(!step) {
    // Space only changes the short stroke, even in the middle of a lift.
    fork.carry=!fork.carry
  } else {
    const tier=tierFor(fork.base)
    const next=fork.base===palletHeight ? (step>0?1:0) : clamp(tier+step,0,yard.spec().tier)
    if(!truckPose && !carryingTruck && step>0 && !fork.carry && support(tier,fork.base)) {
      instruction='Espace pour passer en mode Porter avant de monter.'
    } else if(!truckPose && !carryingTruck && step<0 && fork.carry && tier>0 && inserted(shapes(rect(x,z,heading))) &&
              (cargo || support(tier,fork.base))) {
      instruction='Reculez avec S avant de descendre la palette avec ↓.'
    } else {
      fork.base=tiers[next]
    }
  }
  if(render) update()
}
function lower(tier,base=tiers[tier],{requestShipment=true}={}) {
  tabletDirty=true
  if(tandem.active) tandem.finish()
  if(cargo.lost) {
    cargo.active=false
    if(!cargo.fall) recycle(cargo)
  } else {
    cargo.tier=tier
    // Transfer momentum only when the load is released onto partial support.
    cargo.vx=velocity*Math.cos(heading)-omega*(cargo.z-z)
    cargo.vz=velocity*Math.sin(heading)+omega*(cargo.x-x)
    reassessSupport(cargo,base)
    if(cargo.loose) cargo.loose.body.angularVelocity.y=-omega
    else {
      const surface=base===0?'floor':base===palletHeight?'carton':'rack'
      playSharedSound(surface,clamp(.24+Math.abs(liftSpeed)*.30+cargo.mass/4300,.24,.85),cargo)
      cargo.vx=cargo.vz=0
      noteCleanStorage(cargo)
    }
    if(requestShipment) yard.deposit(cargo,tier)
    cargo.destination=null
    if(requestShipment && tier===0 && !handling.taskLoad(cargo))
      instruction=offerShipment(cargo) || instruction
  }
  cargo=null
}
// A flat pallet stays in hard contact while the resultant force intersects
// the support interval. Outside it, integrate torque about the loaded edge.
function tip(axis,center,height,low,high,inertia,mass,g,accel,limit,dt) {
  const line=center+height*accel/g
  const sign=Math.sign(axis.q)||Math.sign(line-clamp(line,low,high))
  if(!sign) {axis.v=0;return}
  const arm=center-(sign>0?high:low)
  const c=Math.cos(axis.q),s=Math.sin(axis.q)
  const torque=mass*(g*(arm*c+height*s)+accel*(height*c-arm*s))
  const moment=inertia+mass*(arm*arm+height*height)
  axis.v+=(torque/moment-3.8*axis.v)*dt
  axis.q+=axis.v*dt
  if(axis.q*sign<=0) axis.q=axis.v=0
  if(Math.abs(axis.q)>limit) {
    axis.q=sign*limit
    axis.v=0
  }
}
function rackBase() {
  return cargo && onShelf(footprint(cargo),tierFor(lift)) ? tiers[tierFor(lift)] : 0
}
// Critically damped chassis response. Integrate the step exactly so a
// steering reversal changes the torque, never the angle instantaneously.
function settle(axis,goal,rate,dt) {
  const offset=axis.q-goal
  const impulse=axis.v+rate*offset
  const decay=Math.exp(-rate*dt)
  axis.q=goal+(offset+impulse*dt)*decay
  axis.v=(axis.v-rate*impulse*dt)*decay
}
function balance(dt,accel,angularAccel,verticalAccel) {
  const p=cargo
  // Free-spinning wheels cannot transmit traction to a pallet.
  if(truckPose) accel=angularAccel=0
  if(!p) {
    yawTransfer=0
    pitch.q=pitch.v=roll.q=roll.v=0
    settle(lean,0,14,dt)
    settle(nose,0,18,dt)
    bend=0
    return
  }
  const h=Math.max(0,lift-slack)
  const contact=clamp((h-rackBase())/.065,0,1)
  const mass=loadMass()
  const g=gravity+verticalAccel
  const weight=mass*g*contact
  const cg=p.lost?{x:0,z:0,height:.15}:p.cg
  const c=Math.cos(p.angle),s=Math.sin(p.angle)
  if(p.motion) freight.inertia(p,dt,omega*omega*p.u-accel,omega*omega*p.v-angularAccel*p.u-omega*velocity,c,s)
  const u=p.u+cg.x*c-cg.z*s,v=p.v+cg.z*c+cg.x*s
  // Short steering impulses transfer progressively through the mast.
  // Leave sustained cornering and braking forces intact.
  yawTransfer+=(angularAccel-yawTransfer)*(-Math.expm1(-dt/.085))
  const side=v+sideShift
  const ax=omega*omega*u+yawTransfer*side-accel
  const az=(omega*omega*side-yawTransfer*u-omega*velocity)*(yard.current()==='pince'?1-.68*yard.pressure:1)
  const reach=clamp(u,p.back,p.front)-1.04
  // Equivalent cantilever slope from deflection F L³ / (3 EI).
  const stiffness=1.25e6*(p.right-p.left>.2?2:1)
  bend=clamp(weight*reach*reach/(3*stiffness),0,.009)
  const arm=h+cg.height
  const forwardMoment=weight*(u+yard.boost(yard.current())-.66)+mass*ax*arm*contact
  const lateralMoment=weight*side+mass*az*arm*contact
  settle(nose,clamp(forwardMoment/(1.1e6*multiplier('counterweight')),-.012,.03),18,dt)
  settle(lean,clamp(lateralMoment/(1.6e6*multiplier('counterweight')),-.025,.025),14,dt)
  const inertia=mass*(freight.span(p)**2+1.36**2)/12
  const height=cg.height-.24
  // Floor and fork stops limit travel as the pallet first leaves the ground.
  const travelAboveSupport=Math.max(0,h-rackBase())
  const frontDrop=.7+Math.abs(p.u-p.front)
  const sideDrop=freight.depth(p)/2+Math.max(0,p.v-p.right,p.left-p.v)
  tip(pitch,u,height,p.back,p.front,inertia,mass,g,ax+g*(nose.q+bend-mastTilt),
    Math.min(.78,Math.asin(Math.min(1,travelAboveSupport/frontDrop))),dt)
  tip(roll,v,height,p.left,p.right,inertia,mass,g,az+g*lean.q,
    Math.min(.74,Math.asin(Math.min(1,travelAboveSupport/sideDrop))),dt)
  if(p.lost) return
  const tilt=Math.hypot(pitch.q+nose.q+bend-mastTilt,roll.q+lean.q)
  if(p.damage<1) strain(p,tilt,dt)
  if(p.damage>=1) rupture(p)
}
function cargoWarning(p) {
  return productFor(p.bill)?.glass ?
    (p.special?'Vitrage en danger. Abaissez la charge et ralentissez.':'Verrerie en danger. Ralentissez et abaissez les fourches.') :
    'Charge instable ! Ralentissez et abaissez les fourches pour préserver les sangles.'
}
function strain(p,tilt,dt) {
  // Braking and steering already affect tilt through the fork supports.
  // The same straps hold all goods. Weight changes wear by at most 8%.
  const weight=clamp(1+(p.mass-900)/5000,.92,1.08)
  const stress=tilt>.29?(.125+tilt*.3)*weight:-.23
  p.damage=clamp(p.damage+controlDesk.strain(p,stress,0)*dt,p.bill?.incident ? .52 : 0,1)
}
function setChassisPose(model,px,pz,angle,roll,pitch,air) {
  if(air) {
    model.quaternion.fromArray(air.q)
    model.position.set(px,air.y,pz)
  } else {
    model.rotation.set(roll,-angle,-pitch,'YXZ')
    model.position.set(px,Math.abs(roll)*halfTrack+Math.abs(pitch)*.7,pz)
  }
}
function alignForks() {
  setChassisPose(truck,x,z,heading,lean.q,nose.q,truckPose)
  mastPivot.position.x=pivotX+yard.boost(yard.current())
  alignMast(mastPivot,mast,middleMast,forks,lift,sideShift,mastTilt,bend)
  forks.updateWorldMatrix(true,false)
}
function alignMast(pivot,top,mid,tines,height,side,tilt,flex) {
  pivot.rotation.z=tilt
  top.position.y=Math.max(0,height-1.44)
  mid.position.y=top.position.y/2
  tines.position.set(pivotX,height+pivotY,side)
  tines.rotation.z=-flex
}
function pose(p) {
  if(p.loose) return bodyPose(p)
  if(jack.carries(p)) return jack.pose(p)
  const other=lanCarrying(p) && lanTrucks().find(e=>e.truck.cargo===p && e.model)
  if(p!==cargo && !other) {
    p.model.position.set(p.x,ground+tiers[p.tier],p.z)
    p.model.rotation.set(0,-p.a,0,'YXZ')
    return
  }
  // Match a point on the underside of the deck to the same point on the
  // forks. Even when tipping, the pallet pivots about this contact.
  const pitchAngle=other?other.truck.axes[0][0]:pitch.q
  const rollAngle=other?other.truck.axes[1][0]:roll.q
  const tines=other?other.model.forks:forks
  const u=pitchAngle>0?p.front:pitchAngle<0?p.back:p.u
  const v=rollAngle>0?p.right:rollAngle<0?p.left:p.v
  const tilt=new THREE.Quaternion().setFromEuler(new THREE.Euler(rollAngle,0,-pitchAngle,'YXZ'))
  const anchor=new THREE.Vector3(u-1.04,0,v).applyMatrix4(tines.matrixWorld)
  tines.getWorldQuaternion(p.model.quaternion)
  p.model.quaternion.multiply(tilt)
  const delta=new THREE.Vector3(p.u-u,-.24,p.v-v).applyQuaternion(p.model.quaternion)
  p.model.position.copy(anchor).add(delta)
  p.model.rotateY(-p.angle)
  const m=new THREE.Matrix4().makeRotationFromQuaternion(p.model.quaternion).elements
  const base=other?(onShelf(footprint(p),tierFor(other.truck.lift))?tiers[tierFor(other.truck.lift)]:0):rackBase()
  p.model.position.y=Math.max(p.model.position.y,ground+base+.7*Math.abs(m[1])+freight.depth(p)/2*Math.abs(m[9]))
}
function rupture(p) {
  alignForks()
  pose(p)
  scene.attach(p.box)
  p.lost=true
  broken++
  playSharedSound('strap',.6,p)
  recordOutcome(p,null)
  for(const band of p.box.children.slice(1,3)) band.visible=false
  const angle=heading+Math.atan2(roll.q+lean.q,pitch.q+nose.q)
  const dir=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle))
  p.fall={dir,axis:new THREE.Vector3(dir.z,0,-dir.x),vy:0,speed:2.9,age:0,landed:false}
}
function fall(p,dt) {
  const f=p.fall,box=p.box
  if(!f.landed) {
    const next=box.position.clone().addScaledVector(f.dir,f.speed*dt)
    const area=rect(next.x,next.z,p.a,.8,Math.max(.8,freight.bodyDepth(p)/2))
    const rot=new THREE.Matrix4().makeRotationFromQuaternion(box.quaternion)
    const axis=rot.elements
    area.gateTop=next.y+.635*Math.abs(axis[1])+.52*Math.abs(axis[5])+freight.bodyDepth(p)/2*Math.abs(axis[9])
    if(blocked(area)) f.speed=0
    else box.position.copy(next)
    box.rotateOnWorldAxis(f.axis,2.4*dt)
    f.vy-=gravity*dt
    box.position.y+=f.vy*dt
    const m=rot.makeRotationFromQuaternion(box.quaternion).elements
    const bottom=.045+.635*Math.abs(m[1])+freight.bodyDepth(p)/2*Math.abs(m[9])+.52*Math.abs(m[5])
    if(box.position.y<=bottom) {
      effects.contact('chute '+p.id,'drop',Math.abs(f.vy),p.mass,box.position,()=>{
        const corner=new THREE.Vector3(-.635*Math.sign(m[1]),-.52*Math.sign(m[5]),-.635*Math.sign(m[9]))
        const {x,z}=corner.applyQuaternion(box.quaternion).add(box.position)
        return [{x,y:ground,z,nx:0,ny:1,nz:0,surface:p.special?.surface || 'cardboard',part:3}]
      })
      box.position.y=bottom
      f.start=box.quaternion.clone()
      f.end=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,p.a*-1,Math.PI/2,'YXZ'))
      f.y=bottom
      f.landed=true
    }
  } else if((f.age+=dt)<.32) {
    const t=Math.sin(f.age/.32*Math.PI/2)
    box.quaternion.slerpQuaternions(f.start,f.end,t)
    box.position.y=THREE.MathUtils.lerp(f.y,.68,t)
  } else if(f.age>3.5) {
    box.visible=false
    p.fall=null
    if(!p.active) recycle(p)
  }
}
function advanceLift(dt) {
  if(truckPose && truckPose.phase!=='carried') {liftSpeed=0;return}
  const target=fork.target
  const old=lift
  const gap=target-lift
  if(gap>0 && x>13 && cour.high(shapes(rect(x,z,heading),cargo,sideShift,mastTilt,target),target,carryingTruck)) {
    fork.base=tiers[Math.min(1,tierFor(lift))]
    if(fork.target>lift+.2) fork.base=0
    liftSpeed=0
    instruction='Hauteur limitée · Sortez du passage avant de lever le mât.'
    return
  }
  // On a flat battery, build a small reserve before resuming a stalled ascent.
  if((gap>0 && (batteryEmpty() || (shift.energy<2 && charging()))) || (!fork.carry && mastTilt>0)) {
    liftSpeed=0
    return
  }
  // Hydraulic force reserve and pump flow limit the loaded ascent.
  const mass=loadMass()
  const capacity=yard.current()==='base'?14500*multiplier('truck'):Math.max(14500,(yard.spec().capacity+150)*11)
  const speed=gap>0 ? .98*yard.spec().pump*yard.health()*(activeEvent('pumpFault')?.55:1)*multiplier('pump')*interventions.pumpBoost()*(1-mass*gravity/(2*capacity)) : .84
  const acceleration=gap>0 ? Math.min(3.2,capacity/(mass+100)-gravity) : 3.2
  // The cooperative lift has a reduced flow, independent of pallet ratings.
  const desired=Math.sign(gap)*Math.min(speed*(carryingTruck ? .61 : 1),Math.sqrt(2*3.2*Math.abs(gap)))
  liftSpeed=approach(liftSpeed,desired,acceleration*dt)
  // Stop exactly at intermediate levels, even with a fractional frame.
  const travel=liftSpeed*dt
  const next=lift+travel
  lift=gap>0 ? Math.min(next,target) : Math.max(next,target)
  lift=clamp(lift,0,yard.current()==='retract'?highReach:raised)
  if(lift===target) liftSpeed=0
  // A suspended truck can move its mast but cannot pick up a pallet
  // several metres below it, or put a carried load through the floor.
  if(truckPose || carryingTruck) {
    if(cargo && lift<slack) {lift=slack;liftSpeed=0}
    return
  }
  const moving=shapes(rect(x,z,heading))
  if(lift<old && passages.blocks(moving)) {lift=old;liftSpeed=0;return}
  if(contratsCour.deckContact(moving,old)) return
  const tier=tierFor(lift)
  const contactHeight=tiers[tier]+slack
  // The feet touch the shelf before the blades do. Transfer the load
  // before checking whether the forks themselves would cross the deck.
  if(cargo && old>=contactHeight && lift<=contactHeight &&
     (tier===0 || onShelf(moving.load,tier) || baysFor(moving.load,tier).length)) {
    // Also cover entering the rack during a descent started in the aisle.
    if(tier>0 && fork.carry) {
      lift=old
      liftSpeed=0
      fork.base=tiers[tier]
      return
    }
    lower(tier)
    moving.load=null
  }
  if(intersectsDeck(moving,lift)) {
    markImpact(cargo,Math.abs(liftSpeed))
    effects.contact('fourches contre rayon','metal',Math.abs(liftSpeed),430,cargo || {x,z},
      ()=>impactContacts.truck(moving,null,{vertical:lift-old}))
    const current=clamp(Math.floor((old+.07)/pitchHeight),0,yard.spec().tier)
    lift=old
    liftSpeed=0
    fork.base=tiers[current]
    return
  }
  // A carton in the aisle can also carry weight. Let the top pallet
  // settle on it and leave the blades in its slots for a possible retry.
  const stackedHeight=palletHeight+slack
  const stackStop=palletHeight+(fork.carry?clearance:0)
  if(lift<old && old>=palletHeight && lift<=Math.max(stackStop,stackedHeight)) {
    const below=resting().filter(p=>p.tier===0).map(footprint)
    const overBox=cargo && below.some(b=>overlaps(moving.load,b))
    // Preserve the selected mode at the physical stop. Space can then
    // set down or retrieve the upper pallet without changing levels.
    if(overBox && !fork.carry && old>=stackedHeight && lift<=stackedHeight) {
      lower(1,palletHeight)
      fork.base=palletHeight
    }
    if(lift<=stackStop && (overBox || moving.blades.some(f=>below.some(b=>overlaps(f,b))))) {
      fork.base=palletHeight
      lift=stackStop
      liftSpeed=0
    }
  }
  const stack=old<=stackedHeight && lift>stackedHeight
  if(!cargo && (stack || (old<=contactHeight && lift>contactHeight))) {
    const g=support(tier,stack?palletHeight:tiers[tier])
    if(g) {
      const {p,...contact}=g
      if(yard.refuse(g)) {lift=old;liftSpeed=0;return}
      if(tandem.wait(g,tier)) {
        lift=old
        liftSpeed=0
        return
      }
      removeBody(p)
      cargo=p
      yard.pick(p)
      tabletDirty=true
      cargo.destination=null
      cargo.withdrawing=onShelf(footprint(p),tier)
      Object.assign(cargo,{...contact,bay:null,tiedBay:null,moved:true,vx:0,vz:0,pushed:false})
    }
  }
  if(cargo && mastTilt) {
    const {load}=shapes(rect(x,z,heading))
    Object.assign(cargo,{x:load.x,z:load.z})
  }
}
function advanceForkAdjustments(dt) {
  yard.adjustment(dt)
  if(yard.current()==='tracteur') return
  const powered=!batteryEmpty()
  const slide=Number(keys.has('k'))-Number(keys.has('j'))
  const shiftTarget=keys.has('h')?0:clamp(sideShift+slide*.18*dt,-sideShiftLimit,sideShiftLimit)
  const side=powered && partInventory('sideshift').has('sideshift')?
    approach(sideShift,shiftTarget,.18*dt):sideShift
  const tiltTarget=!fork.carry || !cargo || cargo.lost || keys.has('o')?0:
    powered && keys.has('u') && partInventory('tilt').has('tilt')?mastTiltLimit:mastTilt
  const tilt=approach(mastTilt,tiltTarget,.17*dt)
  if(side===sideShift && tilt===mastTilt) return
  const pose=rect(x,z,heading)
  const previous=shapes(pose)
  const oldSide=sideShift,oldTilt=mastTilt
  sideShift=side
  mastTilt=tilt
  const moved=shapes(pose)
  if(rackBlocks(moved,previous) || resting().some(p=>hits(moved,footprint(p),p.tier,previous))) {
    sideShift=oldSide
    mastTilt=oldTilt
    instruction='Dégagez les fourches avant d’ajuster le tablier.'
    return
  }
  instruction=''
  if(cargo) Object.assign(cargo,{x:moved.load.x,z:moved.load.z})
}
function simulate(dt) {
  if(careerMode && shift.onDuty===false) {walking.step(dt);return}
  parcelHealth.advance(dt)
  handling.advanceDock(dt)
  const pair=lanRole==='host' && lanPeer?lanPhysics.beforeStep():null
  if(pair) lanEachPeer(slot=>{
    if(slot===tandem.slot) tandem.input()
    else stepLanDriver(dt)
  })
  // Run the full hydraulic profile twice as fast, including both ramps.
  // Keep the contact checks at their original resolution.
  const previous=liftSpeed,previousLift=lift
  const before=velocity,yaw=omega
  if(walking.active) {
    // Keep freight moving, with no input to the parked vehicle.
    if(!pair) {slide(dt);replenish()}
  } else {
    if(!tandem.active) advanceForkAdjustments(dt)
    advanceLift(dt)
    advanceLift(dt)
    drive(dt,!pair)
  }
  updateBattery(dt,previousLift)
  if(pair) {
    if(tandem.active) lanWithPeer(tandem.slot,slot=>tandem.sync(dt,pair[slot]))
    lanPhysics.resolve(pair,dt)
    lanEachPeer(slot=>{
      if(slot!==tandem.slot) {
        finishLanDriver(dt,pair[slot])
        if(!tandem.active) tandem.join()
      }
    })
    if(tandem.active) switchLanSlot(tandem.slot)
    slide(dt)
    replenish()
  }
  recharge.step()
  parcelHealth.resolve()
  unload(dt)
  dispatch(dt)
  balance(dt,clamp((velocity-before)/dt,-12,12),clamp((omega-yaw)/dt,-10,10),
    clamp((liftSpeed-previous)/dt,-3.2,3.2))
  stepLoose(dt)
  parcelHealth.resolve()
  for(const p of pallets) if(p.motion && p.active && !p.loose && p!==cargo && !lanCarrying(p) && !jack.carries(p) &&
    p.motion.some(Boolean)) freight.react(p,dt,0,0)
  for(const p of pallets) if(p.fall) fall(p,dt)
  animateBeacon(dt)
  walking.step(dt)
  parcelHealth.resolve()
  floorWork.step(dt)
  if(exercices.active) exercices.step(dt)
  if(walking.active) return
  if(wide===driverView) moveHead(dt,(velocity-before)/dt)
  else trackPlacement(dt)
}
function parcelMeter(points,max,ref='') {
  const ratio=100*points/max
  const color=ratio<35?'#ff8372':ratio<70?'#ffbf47':'#66e6bc'
  return `<span class="parcel-vitals" data-points="${points}" data-max="${max}" style="--level:${ratio}%;--ink:${color}">
    ${ref?`<strong>${ref.replace(/[^\w-]/g,'')}</strong>`:''}État <em>${points} / ${max}</em></span>`
}
function parcelMeters(p,tag=false) {
  const straps=clamp(100-Math.round(100*p.damage),0,100)
  const discount=!tag && careerMode && !handling.taskLoad(p)?parcelHealth.discount(p):0
  return parcelMeter(parcelHealth.points(p),parcelHealth.max(p),tag?p.bill.ref:'')+
    `<span class="parcel-straps" style="--level:${straps}%;--ink:${straps<35?'#ff8372':'#91cdee'}">Sangles <em>${straps} %</em></span>`+
    (discount?`<span class="parcel-discount">Décote −${discount} %</span>`:'')
}
function refreshMeters(node,p,tag=false) {
  const key=[p.bill.ref,parcelHealth.points(p),parcelHealth.max(p),Math.round(100*p.damage)].join(':')
  if(node.dataset.reading===key) return
  node.dataset.reading=key
  node.innerHTML=parcelMeters(p,tag)
}
const markerPoint=new THREE.Vector3()
const markerObstacles=document.querySelectorAll('#inspection,#pin,#orders-toggle,#delivery-hud,#guide,#fork-camera-screen,'+
  '#job-hud,#task,#walk-notice,#field-action,#field-report,#field-tools,#field-guide,#reticle')
let activeTags=[]
function indicators() {
  const foot=walking.state,guest=lanRole==='guest',cab=!foot && wide===driverView
  const load=foot?jack.state(guest)?.load:cargo?.id
  const px=foot?.x??x,pz=foot?.z??z,c=Math.cos(heading),s=Math.sin(heading)
  const view=foot?walking.camera:cab?driver:camera
  const candidates=[]
  let focus
  // Only project local stock. A stopped carrier keeps its own readout even
  // with the forks above the windscreen. The open ticket replaces the tags.
  if(!benchmarkScene && !foot?.fall && !foot?.board && !foot?.seat) for(const p of pallets) {
    // A fallen carton remains attached to the scene for 3.5 s even if
    // the empty pallet has already been released and hidden.
    const landed=p.fall?.landed
    if(!landed && (!p.active || !p.bill || p.shipped || !p.model.visible)) continue
    const carried=p.id===load
    const dx=p.x-px,dz=p.z-pz,d2=dx*dx+dz*dz
    if(!landed && !carried && d2>49) continue
    const angry=landed || p.loose?.broken || (guest && p.lanBroken) || (p.lost && !parcelHealth.points(p))
    if(!angry && (!info.hidden || p.lost || p.outbound || !p.box.visible)) continue
    const worn=angry || parcelHealth.points(p)<parcelHealth.max(p) || p.damage>=.25 || (p.loose && p.damage>0)
    const target=foot && p.id===floorWork.focus
    const forward=dx*c+dz*s,lateral=dz*c-dx*s
    const near=!foot && forward>0 && forward<4.3 && Math.abs(lateral)<1.25
    if(!carried && !worn && !target && !near && !cab) continue
    const point=p.box.getWorldPosition(markerPoint)
    const {x:worldX,y:height,z:worldZ}=point
    point.project(view)
    if(!carried && (Math.abs(point.x)>1 || Math.abs(point.y)>1 || Math.abs(point.z)>1)) continue
    const aim=cab && Math.abs(point.x)<.17 && Math.abs(point.y)<.22
    const picked=target || aim || near
    if(!carried && !worn && !picked) continue
    const score=carried?-100:target?-90:angry?-80:aim?-60+Math.hypot(point.x,point.y):
      near?-40+Math.hypot(forward-2,lateral,tiers[p.tier]-lift):d2
    const outside=carried && (Math.abs(point.x)>1 || Math.abs(point.z)>1)
    const u=outside?.5:(1+point.x)/2
    const rear=p===placement.load ? .40*placement.progress : 0
    point.set(worldX,height+.86+rear,worldZ).project(view)
    const item={p,angry,score,u,v:outside?0:(1-point.y)/2}
    if(carried || worn) candidates.push(item)
    else if(!focus || score<focus.score) focus=item
  }
  if(focus) candidates.push(focus)
  const shown=[]
  if(candidates.length) {
    const bounds=viewport.getBoundingClientRect()
    const {width,height}=bounds
    const small=width<700 || height<390
    const limit=small?1:width<950 || height<550?2:3
    const occupied=[]
    // Le bandeau Y est construit à la première partie, après markerObstacles.
    const course=document.getElementById('cour-hud')
    if(course && !course.hidden) occupied.push(course.getBoundingClientRect())
    if(lanRole) for(const tag of lanTags) if(!tag.hidden) occupied.push(tag.getBoundingClientRect())
    for(const node of markerObstacles) if(!node.hidden) {
      const r=node.getBoundingClientRect()
      if(r.width && r.height) occupied.push(r)
    }
    for(const {p,angry,u,v} of candidates.sort((a,b)=>a.score-b.score)) {
      const w=angry?66:small?130:152,h=angry?54:small?45:54
      const left=Math.round(clamp(u*width-w/2,6,width-w-6))
      const y=Math.round(clamp(v*height-h-6,6,height-h-6))
      // Stay above the same carton. Suppress a secondary label rather than
      // letting it cover a neighbour, the aiming cross or another instrument.
      const options=p.id===load?[y,y-h-8,y+h+8,8,height-h-8]:[y,y-h-8]
      const top=options.find(t=>{
        if(t<6 || t+h>height-6) return false
        const l=bounds.left+left,b=bounds.top+t
        return !occupied.some(r=>r.left<l+w+5 && r.right>l-5 && r.top<b+h+5 && r.bottom>b-5)
      })
      if(top===undefined) continue
      const tag=p.tag
      if(angry) {
        if(tag.dataset.reading!=='lost') {
          tag.dataset.reading='lost'
          tag.textContent='😡'
        }
      } else refreshMeters(tag,p,true)
      if(tag.hidden) tag.hidden=false
      tag.style.transform='translate3d('+left+'px,'+top+'px,0)'
      shown.push(tag)
      occupied.push({left:bounds.left+left,right:bounds.left+left+w,top:bounds.top+top,bottom:bounds.top+top+h})
      if(shown.length===limit) break
    }
  }
  for(const tag of activeTags) if(!shown.includes(tag)) tag.hidden=true
  activeTags=shown
}
function updateForkMeters(tier,target) {
  const towing=yard.current()==='tracteur'
  if(towing!==levelMeter.hasAttribute('data-towing')) {
    levelMeter.toggleAttribute('data-towing',towing)
    levelMeter.querySelector('small').innerHTML=towing?'ACTION <kbd>Espace</kbd>':'NIVEAU <kbd>↑ ↓</kbd>'
    modeMeter.querySelector('small').innerHTML=towing?'ATTELAGE':'MODE <kbd>Espace</kbd>'
  }
  const mode=towing?(yard.coupled?'Attelé':'Libre'):fork.carry?'Porter':'Déposer'
  const height=towing?(yard.coupled?'Dételer':'Atteler'):fork.base===palletHeight?'Sur colis':tierName[tier]
  const travel=target===lift?'':target>lift?'↑':'↓'
  if(modeLabel.textContent!==mode) {
    modeLabel.textContent=mode
    modeMeter.toggleAttribute('data-carry',towing?yard.coupled:fork.carry)
  }
  if(heightLabel.textContent!==height) heightLabel.textContent=height
  if(travelLabel.textContent!==travel) travelLabel.textContent=travel
  const current=String(tierFor(lift))
  const max=String(yard.spec().tier)
  if(levelMeter.dataset.max!==max) levelMeter.dataset.max=max
  if(levelMeter.dataset.level!==current) levelMeter.dataset.level=current
}
// En rattrapage, un plein suivi d'un retrait peut avoir lieu entre deux images.
function recordOccupancy(count) {
  if(!careerMode || lanRole==='guest') return
  const occupancy=clamp(Math.floor(count/storageCapacity()*100),0,100)
  if(occupancy>campaign.peakStock) {
    campaign.peakStock=occupancy
    if(lanRole==='host') notifyLanBusiness()
  }
}
function arrivalsHint() {
  const next=dayPlan(shift.day).times.find(t=>t>shift.elapsed)
  if(next) return 'Prochain arrivage à '+clockLabel(next)+' à la réception.'
  return shift.day>=shift.stockDay?'Tab · Consultez les commandes du jour et préparez le stock de demain.':
    'Plus d’arrivage prévu. Fermeture à 18 h.'
}
function update() {
  dirty=true
  // The E03 contract lane and its booked trailer share one opening.
  reliefDock.portal.visible=exits.includes(reliefDock) && !semi.active(handling.latest(),semi.east)
  manualDock.site.visible=!reliefDock.portal.visible
  manualDock.update()
  westDock.update()
  alignForks()
  const parts=shapes(rect(x,z,heading))
  for(const p of pallets) {
    p.model.visible=p.active || p.inbound
    if(p.model.visible && lanRole!=='guest') pose(p)
  }
  recordOccupancy(stockCount())
  if(serverOnly) return
  const target=fork.target
  const tier=tierFor(fork.base)
  updateForkMeters(tier,target)
  updateTask()
  floorWork.hud()
  fleetUI.update()
  if(walking.active) return walking.hud()
  const jobHint=handlingView.update()
  const working=inserted(parts)
  const nearbyExit=exits.find(d=>d.load && Math.hypot(d.x-x,d.z-z)<7)
  const hint=recoveryBill ? recoveryBill.ref+' · Reposer au sol dans l’allée ? R pour confirmer, I pour annuler.' :
    (truckPose?.phase==='carried'?'Chariot soulevé · Les roues tournent à vide. Les fourches restent commandables.':
      truckPose?'Chariot en chute · Redressement automatique.':
      carryingTruck?'Chariot sur les fourches · Roulez doucement. Reposez-le au sol en mode Déposer.':'') ||
    (batteryActive() && recharge.phase()==='connected'?'Câble branché · X pour descendre et débrancher avant de rouler.':'') ||
    (!working && cour.hint({x,z})) || jobHint || (!exercices.active && freight.hint()) || (lanRole && lanOther && lanTrucks().map(e=>lanPhysics.hint(readLanTruck(),e.truck)).find(Boolean)) ||
    instruction || recharge.hint() || (exercices.active && 'Atelier · Maj pour manœuvrer lentement · Y pour les étapes et la relance.') ||
    (!careerMode && delivered===deliveryGoal()?'Service terminé !':cargo?.lost?
      (cargo.wear>=parcelHealth.max(cargo)?'Colis cassé !':'Sangles rompues !')+' Espace pour libérer la palette.':
    cargo?.damage>.05?cargoWarning(cargo):
    nearbyExit && !cargo?departureHint(nearbyExit):
    fleetUI.hint()?fleetUI.hint():
    !cargo && lift===target && (lift===palletHeight || tiers.includes(lift)) && support(tierFor(lift),lift)?'Espace pour reprendre la palette ou reculez pour retirer les fourches.':
    lift!==target?'Fourches en mouvement…':
    cargo && !fork.carry?'Palette sur les fourches. ↓ pour descendre ou Espace pour repasser en mode Porter.':
    working && cargo && (cargo.withdrawing || velocity<0 || keys.has('s'))?
      'Palette soulevée. Reculez avec S pour la sortir.':
    working && cargo?'Espace pour poser la palette ou S pour reculer avec elle.':
    working?'Reculez pour changer d’étage.':
    !cargo && fork.carry?'Pour prendre une palette, engagez les fourches en mode Déposer.':
    cargo && tier>0?'Pour expédier, revenez au sol avec ↓. Pour stocker, avancez vers une étagère.':
    cargo && !handling.taskLoad(cargo) && semi.active(handling.latest(),semi.east) && onExit(cargo,reliefDock)?
      'E03 réservé à la mission. Attendez le départ de la semi avant de déposer une commande.':
    cargo?.bill?.received && !cargo.bill.code && exits.some(d=>onExit(cargo,d))?
      (heldForTomorrow(cargo)?'Stock pour demain · Départ bloqué, rangez la palette.':
        'Aucune commande · Un départ maintenant coûte 50 €.'):
    cargo && exits.some(d=>onExit(cargo,d))?'Espace pour déposer le colis, puis S pour dégager le tapis.':
    cargo?.bill?.received && !cargo.bill.code?cargo.bill.ref+' · '+cargo.bill.goods+' · Stockage libre en rayon.':
    cargo?.bill?.code?cargo.bill.ref+' · '+cargo.bill.goods+' · Quai '+cargo.bill.dock+'.':
    cargo && careerMode && cargo.bill?cargo.bill.ref+' · Quai '+cargo.bill.dock+' au fond, ou stockage en rayon avec ↑ ↓.':
    cargo?'Livrez au fond sur E01 ou E02, ou rangez la palette en rayon avec ↑ ↓.':
    target?'Sélectionnez l’étage avec ↑ ↓ et engagez les fourches sous la palette.':
    inlets.some(i=>i.load) && !resting().some(p=>!p.bay)?'Déchargement en cours · Attendez la sortie de la palette.':
    careerMode && !resting().length && !inlets.some(d=>d.moving) && !exits.some(d=>d.load)?arrivalsHint():
    'Engagez les fourches sous une palette et appuyez sur Espace.')
  if(message.textContent!==hint) message.textContent=hint
}
// Plan view in truck coordinates. Forward stays up, even on the far side
// of the warehouse. Read only the same rectangles used for collisions.
const guide=document.querySelector('#guide')
const pen=guide.getContext('2d')
let guideEnabled=true
function drawGuide() {
  if(walking.active || yard.current()==='tracteur') {guide.hidden=true;return}
  const t=rect(x,z,heading)
  const local=(b)=>({
    u:(b.x-x)*t.c+(b.z-z)*t.s,
    v:(b.z-z)*t.c-(b.x-x)*t.s,
    angle:b.a-heading
  })
  const nearby=pallets.filter(p=>{
    if(!p.active || p===cargo || p.loose?.broken) return false
    if(p.loose && Math.abs(p.model.position.y-ground-lift)>.12) return false
    const {u,v}=local(p)
    return !p.outbound && p.tier===tierFor(lift) && u>1 && u<4.2 && Math.abs(v)<1.55
  })
  guide.hidden=!guideEnabled || placement.progress>0 || !!cargo || !nearby.length
  if(guide.hidden) return
  guide.classList.toggle('left',wide===1 && truck.position.clone().project(camera).x>.25)
  const blades=shapes(t).blades
  const grip=lift===palletHeight ? support(1,palletHeight) : support(tierFor(lift))
  const p=grip?.p || nearby.reduce((best,p)=>{
    const score=b=>Math.hypot(local(b).u-2.4,local(b).v)
    return score(p)<score(best)?p:best
  })
  const {u,v,angle}=local(p)
  const scale=Math.min(192,390/(u+.1),220/(Math.abs(v)+Math.max(1,freight.span(p)/2)))
  const origin=115+(u+1.92)*scale/4
  pen.clearRect(0,0,guide.width,guide.height)
  pen.save()
  pen.scale(2,2)
  pen.fillStyle='#203440'
  pen.fillRect(10,10,240,210)
  pen.beginPath()
  pen.rect(10,10,240,210)
  pen.clip()
  pen.translate(130,origin)
  pen.scale(scale/2,scale/2)
  pen.save()
  pen.translate(v,-u)
  pen.rotate(angle)
  pen.fillStyle='#b48b5638'
  pen.strokeStyle='#e3b67d'
  pen.lineWidth=.025
  const width=freight.depth(p)
  pen.fillRect(-width/2,-.7,width,1.4)
  pen.strokeRect(-width/2,-.7,width,1.4)
  pen.fillStyle='#ebbb7b'
  for(const a of [-.61,0,.61]) for(const b of freight.feet(p)) {
    pen.fillRect(b-.08,-a-.08,.16,.16)
  }
  if(p.special?.sku==='TU') {
    pen.strokeStyle=p.special.color
    pen.setLineDash([.07,.05])
    pen.strokeRect(-p.special.span/2,-.48,p.special.span,.96)
  }
  if(p.special?.sku==='PD' || p.special?.sku==='MA') {
    pen.fillStyle='#ffcb54'
    for(const mark of p.special.sku==='PD'?[-.79,.79]:[.14]) {
      for(const sign of [-1,1]) pen.fillRect(mark-.055,sign*.721-.036,.11,.072)
    }
  }
  pen.restore()
  pen.lineWidth=.02
  pen.strokeStyle='#b6d2e0'
  pen.setLineDash([.07,.06])
  for(const blade of blades) {
    const {v}=local(blade)
    pen.beginPath()
    pen.moveTo(v,-2.4)
    pen.lineTo(v,-(origin-10)*2/scale)
    pen.stroke()
  }
  pen.setLineDash([])
  pen.fillStyle='#ffb52e'
  pen.fillRect(-.56,-1.06,1.12,.13)
  pen.fillStyle='#ebf5fa'
  for(const blade of blades) pen.fillRect(local(blade).v-blade.d,-2.4,blade.d*2,blade.w*2)
  pen.restore()
}
// The cab and each carton share colours with other objects. Give just
// the meshes that fade their own materials, once, outside the render loop.
function fadeMaterials(group,copies=new Map()) {
  group.traverse(mesh=>{
    if(!mesh.isMesh || mesh.userData.blade) return
    if(!copies.has(mesh.material)) copies.set(mesh.material,mesh.material.clone())
    mesh.material=copies.get(mesh.material)
  })
  return [...copies.values()]
}
// Cast from structural pieces, never from the cutaway depth pass or hall roof.
// The three driver cameras share a single shadow map per rendered frame.
function configureShadows(mesh) {
  if(!mesh.isMesh || mesh.material.isMeshBasicMaterial) return
  mesh.receiveShadow=true
  mesh.castShadow=!mesh.userData.detail && !mesh.userData.noShadow &&
    (mesh.parent!==scene || (mesh.scale.y>.1 && mesh.position.y>0))
}
scene.traverse(configureShadows)
const cabCopies=new Map(),cabSurfaces=fadeMaterials(truck,cabCopies)
const truckPaintSurfaces=truckPaintFinishes.map(finish=>cabCopies.get(finish))
// Only blend the nearest truck surface at each pixel. Otherwise the
// overlapping roof, seat, wheels and mast turn opaque over the pallet.
const cabDepth=new THREE.MeshBasicMaterial({transparent:true,colorWrite:false,visible:false})
const cabParts=[]
truck.traverse(mesh=>{
  if(mesh.isMesh && !mesh.userData.blade) cabParts.push(mesh)
})
for(const mesh of cabParts) addCabDepth(mesh)
function addCabDepth(mesh) {
  const depth=new THREE.Mesh(mesh.geometry,cabDepth)
  depth.userData.depthPass=true
  mesh.add(depth)
  depth.renderOrder=2
  depth.layers.mask=mesh.layers.mask
  mesh.renderOrder=3
}
const outline=new THREE.LineSegments(new THREE.EdgesGeometry(cube),
  new THREE.LineBasicMaterial({color:0xffe6af,transparent:true,depthWrite:false}))
outline.renderOrder=1
for(let i=0;i<freeLoads;i++) addPallet()
function fade(surfaces,opacity) {
  for(const material of surfaces) {
    material.opacity=opacity*(material.userData.originalOpacity ?? 1)
    material.visible=opacity>0
    if(material.transparent!==(material.opacity<1)) material.needsUpdate=true
    material.transparent=material.opacity<1
    material.depthWrite=material.opacity===1
  }
}
const placement={active:false,manual:false,progress:0,load:null,focus:new THREE.Vector3(),eye:new THREE.Vector3()}
function resetPlacementView(manual=false) {
  if(placement.load) fade(placement.load.surfaces,1)
  fade(cabSurfaces,1)
  cabDepth.visible=false
  outline.removeFromParent()
  placement.active=false
  placement.manual=manual
  placement.progress=0
  placement.load=null
}
function trackPlacement(dt) {
  const v=placement
  if(!cargo && !v.load && !v.manual) return
  // Measure from the leading corner to the open face. Wider exit limits
  // prevent repeated transitions during small steering corrections.
  const forward=-Math.sin(heading)
  const reach=cargo && (freight.span(cargo)*Math.abs(Math.cos(cargo.a))+palletWidth*Math.abs(Math.sin(cargo.a)))/2
  // A pickup in the rack and a reverse manoeuvre need the same view as
  // a first approach. Only geometry and the presence of a load matter.
  const close=v.active || v.manual
  const facing=forward>(close ? .55 : .72)
  const nearby=!!cargo && !cargo.lost && facing &&
    rows.some(row=>{
      const lip=row.z+halfDepth
      const gap=cargo.z-reach-lip
      const aim=cargo.x+Math.max(0,gap)*Math.cos(heading)/forward
      return z>lip && gap<(close?2.55:2) && Math.abs(aim)<rowHalfWidth+reach
    })
  if(v.manual && nearby) return
  v.manual=false
  v.active=nearby
  if(v.active && v.load!==cargo) {
    if(v.load) fade(v.load.surfaces,1)
    outline.position.y=cargo.special?.52:0
    if(cargo.special) outline.scale.set(1.27,1.04,freight.bodyDepth(cargo))
    else outline.scale.setScalar(1)
    cargo.box.children[0].add(outline)
    v.load=cargo
  }
  if(cargo && v.load===cargo && forward>0) {
    // Follow the fork axis, leaving any lateral pickup error visible.
    const c=Math.cos(heading)
    v.focus.set(x+2*c, .47+lift/2, z-2*forward)
    v.eye.set(-c,.36,forward).normalize()
  }
  v.progress=approach(v.progress,v.active?1:0,dt/.48)
  if(!v.progress && v.load) resetPlacementView()
}
function placeCamera(focus,eye,aspect) {
  const v=placement
  const t=THREE.MathUtils.smoothstep(v.progress,0,1)
  if(v.load) {
    // The cab sits directly over the pallet on screen at ground level.
    const fadeAmount=.72-.28*THREE.MathUtils.smoothstep(lift,0,2)
    const cabOpacity=1-fadeAmount*THREE.MathUtils.smoothstep(t,.12,.87)
    fade(cabSurfaces,cabOpacity)
    cabDepth.visible=cabOpacity<1
    fade(v.load.surfaces,1-.72*t)
    outline.material.opacity=.85*t
    focus.lerp(v.focus,t)
    eye.lerp(v.eye,t).normalize()
    // Frame both wheels and load. Project half the lift onto the view plane.
    const closeHeight=Math.max(1.86+.47*lift,2.7/aspect)
    const halfHeight=THREE.MathUtils.lerp(camera.top/camera.zoom,closeHeight,t)
    camera.zoom=camera.top/halfHeight
  }
  camera.position.copy(focus).addScaledVector(eye,wide===1?(focus.x>20?126:42):22)
  camera.lookAt(focus)
  camera.updateProjectionMatrix()
}
// The driver's view shares the truck transform and the actual moving fork
// geometry. The interior replaces the small solid shapes used from outside.
// Keep the camera IDs used by existing careers. The old close-up was 2.
const driverView=3
const viewCycle=[driverView,0,1]
const viewNames={[driverView]:'Vue conducteur',0:'Vue trois-quarts',1:'Vue générale'}
const driver=new THREE.PerspectiveCamera(72,1,.035,195)
const interior=new THREE.Group(), hall=new THREE.Group()
const southWall=new THREE.Group(),northHall=new THREE.Group(),annexHall=new THREE.Group()
const backHall=new THREE.Group()
hall.add(southWall,northHall,annexHall)
backWall.add(backHall)
truck.add(driver,interior)
scene.add(hall)
// Tine paint contrasts with the concrete floor from the seat.
const tines=forks.children.filter(m=>m.userData.blade)
const bladeFinish=tines[0].material
const darkSteel=bladeFinish.clone()
darkSteel.color.setHex(0x405063)
const stripes=tines.map(blade=>box(forks,1.255,.002,blade.position.z,.048,.004,.115,yellow))
const head={yaw:0,pitch:0,turn:0,tilt:0,side:0,surge:0,sway:0}
function centreLook() {
  head.yaw=head.pitch=0
  dirty=true
}
function resetDriver() {
  for(const name in head) head[name]=0
  head.tilt=lookHeight()
}
function lookHeight() {
  return -.365+1.16*THREE.MathUtils.smoothstep(lift,.2,yard.current()==='retract'?highReach:raised)
}
function moveHead(dt,acceleration) {
  const smooth=(value,target,speed)=>THREE.MathUtils.lerp(value,target,1-Math.exp(-dt*speed))
  head.turn=smooth(head.turn,head.yaw,17)
  head.tilt=smooth(head.tilt,clamp(lookHeight()+head.pitch,-1.23,1.34),8)
  head.side=smooth(head.side,(Number(keys.has('leanRight'))-Number(keys.has('leanLeft')))*.35,10)
  head.surge=smooth(head.surge,clamp(-acceleration*.005,-.025,.035),7)
  head.sway=smooth(head.sway,clamp(-omega*velocity*.009,-.045,.045),6)
}
function needsHeadUpdate() {
  return Math.abs(head.turn-head.yaw)+Math.abs(head.tilt-clamp(lookHeight()+head.pitch,-1.23,1.34))+
    Math.abs(head.side)+Math.abs(head.surge)+Math.abs(head.sway)>.0005
}
// Enclose the warehouse only at eye level. Exterior cameras keep their cutaway.
const hallLamps=[]
function buildHall() {
  const wall=0x9caeb6, beam=0x395469
  const ceiling=material(0x71899a,'ceiling')
  const {entryPostL,entryPostR,gateZ,gatePostAxis,gateHeight}=depotPlan
  hallWindows(backHall,0,0,0,2*sideWall)
  for(const s of [-1,1]) {
    const sx=s*(sideWall+.10),angle=-s*Math.PI/2
    hallWindows(hall,sx,centreZ,angle,depth)
    hallWindows(northHall,sx,(expandedNorth+compactNorth)/2,angle,expansionDepth)
    hallWindows(annexHall,sx,(annexNorth+expandedNorth)/2,angle,expansionDepth)
  }
  function sideSpan(parent,side,start,end,base=0) {
    const sx=side*(sideWall+.10),centre=(start+end)/2,width=end-start
    // Keep the 32 cladding ribs at a one-metre pitch, even above E03.
    // Only the bottom 3.5 m of that bay are removed when the dock opens.
    const origin=parent===northHall?expandedNorth:parent===annexHall?annexNorth:compactNorth
    function panel(group,low,high) {
      const sheet=box(group,sx,(low+high)/2,centre,.2,high-low,width,wall)
      sheet.geometry=cube.clone()
      const {uv,position,normal}=sheet.geometry.attributes
      for(let i=0;i<uv.count;i++) {
        if(!normal.getX(i)) continue
        const u=(centre+width*position.getZ(i)-origin)/32
        uv.setXY(i,side>0?u:1-u,(low+(high-low)*uv.getY(i))/8)
      }
    }
    panel(parent,base,8)
    if(!base) {
      box(parent,sx-side*.11,.55,centre,.04,1.1,width,beam)
      box(parent,sx-side*.11,1.25,centre,.04,.12,width,yellow)
    }
    box(parent,sx-side*.11,5.27,centre,.04,.42,width,beam)
  }
  function crossbeam(parent,z) {
    box(parent,0,7.7,z,2*sideWall,.38,.2,beam)
    for(const lx of [-14,-7,0,7,14]) hallLamps.push(box(parent,lx,7.47,z,3.7,.1,.32,0xffffef))
  }
  for(const side of [-1,1]) {
    const pipe=new THREE.CylinderGeometry(.071,.071,depth,12)
    part(hall,side*12.7,7.23,centreZ,0xb84729,pipe).rotation.x=Math.PI/2
    for(let z=compactNorth+2.5;z<south;z+=5) box(hall,side*12.7,7.397,z,.192,.433,.064,beam)
  }
  box(hall,0,8.1,centreZ,2*sideWall+.2,.22,depth,ceiling)
  for(const side of [-1,1]) {
    const sx=side*(sideWall+.10)
    const opening=1.77
    const bayZ=side<0?westDockZ:sideDockZ
    if(side>0) {
      // Le bardage et ses bandeaux s'arrêtent au cœur de chaque montant.
      // Un arrêt au bord du passage superposait leurs chants à la face visible.
      sideSpan(hall,side,compactNorth,gateZ-gatePostAxis)
      sideSpan(hall,side,gateZ-gatePostAxis,gateZ+gatePostAxis,gateHeight)
    }
    sideSpan(hall,side,side>0?gateZ+gatePostAxis:compactNorth,bayZ-opening)
    sideSpan(hall,side,bayZ-opening,bayZ+opening,3.5)
    sideSpan(hall,side,bayZ+opening,south)
    for(let z=compactNorth+2;z<south;z+=4) {
      if(Math.abs(z-bayZ)<opening || (side>0 && Math.abs(z-gateZ)<gatePostAxis)) continue
      box(hall,sx-side*.14,4,z,.09,8,.12,beam)
    }
  }
  for(const [parent,start,end] of [[northHall,expandedNorth,compactNorth],[annexHall,annexNorth,expandedNorth]]) {
    box(parent,0,8.1,(start+end)/2,2*sideWall+.2,.22,end-start,ceiling)
    for(const s of [-1,1]) sideSpan(parent,s,start,end)
    for(let z=start+2;z<end;z+=5) crossbeam(parent,z)
  }
  // Encastrer les chants du mur et des deux bandeaux dans les poteaux du garage.
  for(const [a,b] of [[-sideWall,entryPostL],[entryPostR,sideWall]]) {
    const x=(a+b)/2
    hallWindows(southWall,x,0,Math.PI,b-a)
    box(southWall,x,4,.09,b-a,8,.18,wall)
    box(southWall,x,.58,-.01,b-a,1.16,.06,beam)
    box(southWall,x,1.21,-.02,b-a,.1,.06,yellow)
  }
  box(backHall,0,5.75,0,2*sideWall,4.5,.18,wall)
  box(backHall,0,3.25,0,2*(aisleX-1.77),.5,.18,steel)
  for(const s of [-1,1]) box(backHall,s*(sideWall-.63),3.25,0,1.26,.5,.18,steel)
  for(let z=compactNorth;z<south;z+=5) crossbeam(hall,z)
  for(const s of [-1,1]) {
    const label=sign(s<0?'RÉCEPTION':'QUAI  07',s*(sideWall-.05),4.21,2.1,6.6,'#16394d')
    label.rotation.y=-s*Math.PI/2
    hall.add(label)
  }
  garageVisuals.build()
}
buildHall()
const cockpit=(...args)=>box(interior,...args)
const cabMast=new THREE.Group()
mastFrame.add(cabMast)
const slidingRails=[]
for(const s of [-1,1]) {
  cockpit(0,1.998,s*.56,1.5,.12,.1,yellowTrim)
  cockpit(.49,1.32,s*.49,.038,1.20,.02,yellowTrim)
  box(cabMast,.912,1.13,s*.451,.032,2.25,.026,silver)
  // Chrome lift rods and hydraulic lines run beside the mast, outside the sight line.
  part(cabMast,.835,1.125,s*.4,material(silver,'chrome'),new THREE.CylinderGeometry(.017,.017,2.216,16))
  part(cabMast,.835,.439,s*.4,rubber,new THREE.CylinderGeometry(.031,.031,.878,16))
  part(cabMast,.835,1.125,s*.435,rubber,new THREE.CylinderGeometry(.009,.009,2.216,12))
  const sleeve=fitting('pump',cabMast)
  part(sleeve,.835,.556,s*.4,0x238ccc,new THREE.CylinderGeometry(.036,.036,1.04,16))
  part(sleeve,.835,1.075,s*.4,silver,new THREE.CylinderGeometry(.039,.039,.055,16))
  box(cabMast,.81,1.15,s*.45,.022,2.24,.02,yellowTrim)
  cockpit(.22,2,s*.316,1.04,.046,.026,steel)
  cockpit(.66,1.91,s*.51,.11,.08,.102,steel)
  for(const [stage,z] of [[middleMast,.364],[mast,.331]]) {
    const rail=box(cabMast,.96,1.14,s*z,.064,2.24,.032,stage===mast?silver:panel)
    slidingRails.push({rail,stage})
  }
  for(let i=0;i<4;i++) cockpit(.476,1.29+i*.038,s*.485,.016,.018,.036,rubber)
}
for(const u of [-.68,-.46,-.24]) cockpit(u,2,0,.047,.062,1.1,steel)
panelBox(interior,.402,.814,0,.336,.214,1.06,.051,yellowTrim)
panelBox(interior,.393,.93,0,.329,.034,1.05,.016,panel)
cockpit(.389,.84,0,.322,.034,1.09,rubber)
for(const side of [-1,1]) {
  cockpit(.42,.94,side*.457,.38,.085,.134,yellowTrim)
  cockpit(.48,.99,side*.45,.27,.02,.1,panel)
}
const cluster=instrument(.394,1.133,.263,-.78)
panelBox(cluster,0,0,0,.347,.184,.044,.02,rubber)
box(cluster,0,0,.023,.321,.162,.008,steel)
for(const s of [-1,1]) {
  const grip=part(interior,.213,.941,s*.395,steel,new THREE.CylinderGeometry(.012,.012,.124,12))
  grip.rotation.x=Math.PI/2
  for(const t of [-1,1]) {
    const screw=part(cluster,.163*s,.08*t,.022,silver,bolt)
    screw.rotation.x=Math.PI/2
    screw.scale.setScalar(.32)
  }
}
const dial=document.createElement('canvas')
dial.width=640
dial.height=300
const screen=new THREE.CanvasTexture(dial)
screen.colorSpace=THREE.SRGBColorSpace
const lcd=new THREE.Mesh(new THREE.PlaneGeometry(.305,.143),new THREE.MeshBasicMaterial({map:screen}))
lcd.position.z=.029
cluster.add(lcd)
const basicLevers=new THREE.Group()
interior.add(basicLevers)
const cabControls=createCabControls(truck,basicLevers)
function animateControls() {
  const id=yard.current(),pressed=id==='tracteur'?yard.coupled:fork.carry
  const now=performance.now()
  cabControls.update(leverGear(),Math.sign(liftSpeed),Number(pressed),id,now,!walking.active)
  for(const {truck:lanOther,model:lanModel,pedestrian} of lanTrucks()) {
  if(!lanModel) continue
  const peer=lanModel.controls,other=lanOther.vehicle
  const button=other==='tracteur'?yard.displayTrailer?.attached:lanOther.carry
  peer.update(lanOther.velocity<-.01?-1:lanOther.driveGear,Math.sign(lanOther.liftSpeed),Number(!!button),
    other,now,!pedestrian)
  }
}
// Le combiné utilise la réserve de l'engin conduit, même en cas d'échange
// au garage avec la vitesse, le rapport et le niveau des fourches inchangés.
function dialEnergy() {
  const fuel=yard.spec().fuel,source=fuel?'GAZOLE':'BATTERIE'
  if(!batteryActive()) return {fuel,status:source,percent:100,value:'∞'}
  const capacity=batteryCapacity(),digits=trialBattery?1:0
  // Réserver 100 % à la fin effective de la charge, même sur la batterie 150.
  const rounded=Math.min(100*shift.energy/capacity,shift.energy<capacity?100-10**(-digits):100).toFixed(digits)
  let status=source
  if(!fuel) {
    const phase=recharge.phase()
    if(phase==='broken') status='FICHE COINCÉE'
    else if(phase==='connected') status=charging() && shift.energy<capacity?
      (activeEvent('outage')?'CHARGE SUSPENDUE':'EN CHARGE'):'BRANCHÉ'
  }
  return {fuel,status,percent:Number(rounded),value:rounded.replace('.',',')+' %'}
}
const energySymbols={
  battery:new Path2D('M0 6H49V40H0Z M6 12V34H43V12Z M51 15H57V31H51Z M26 13L16 25H23L21 33L33 21H26Z'),
  fuel:new Path2D('M0 39H4V5Q4 1 9 1H28Q33 1 33 5V21H36Q43 21 43 29V34Q43 39 47 39Q50 39 50 34V19L44 14V9L39 4L43 0L55 12V34Q55 45 47 45Q37 45 37 34V29Q37 26 33 26V39H37V45H0Z M10 7V18H27V7Z')
}
let dialState=''
function updateDial() {
  const speed=Math.abs(velocity)*3.6
  const label=speed.toFixed(1).replace('.',',')
  const gear=leverGear()<0?'R':String(leverGear())
  const towing=yard.current()==='tracteur'
  const {fuel,status,percent,value}=dialEnergy()
  const state=[yard.current(),yard.coupled,gear,label,fork.carry,heightLabel.textContent,travelLabel.textContent,status,value].join()
  if(dialState===state) return
  dialState=state
  const ctx=dial.getContext('2d')
  ctx.fillStyle='#0c1920'
  ctx.fillRect(0,0,640,300)
  function write(txt,x,y,size,color,width=640) {
    ctx.fillStyle=color
    ctx.font='bold '+size+'px sans-serif'
    ctx.fillText(txt,x,y,width)
  }
  const amber='#ffbc46',cyan='#79ecf7'
  write('QUAI  07',23,43,33,amber)
  write(gear,248,44,40,gear==='R'?amber:cyan)
  write(label,18,134,96,'#f1ffff',262)
  write('km/h',207,159,29,'#c7dee5')
  for(let i=0;i<16;i++) {
    ctx.fillStyle=i<Math.round(speed/yard.spec().secondSpeed*16)?cyan:'#29414c'
    ctx.fillRect(23+17*i,171,13,19)
  }
  ctx.fillStyle='#37505c'
  ctx.fillRect(309,19,4,171)
  write(towing?'ATTELAGE':'MODE',339,41,30,'#c7dee5')
  write(towing?modeLabel.textContent.toUpperCase():fork.carry?'PORTER':'DÉPOSER',337,92,54,amber,286)
  write(towing?'ESPACE':'NIVEAU '+travelLabel.textContent,339,137,30,'#c7dee5')
  write(heightLabel.textContent.toUpperCase(),337,188,47,cyan,286)
  // Les alertes longues remplacent les segments, en gardant la valeur à droite.
  const fault=status==='FICHE COINCÉE' || status==='CHARGE SUSPENDUE'
  const low=percent<20
  const color=fault || percent<10?'#ff775f':low?amber:fuel?'#ffda79':'#67ffca'
  ctx.fillStyle=fault || low?'#371e18':'#112b36'
  ctx.fillRect(0,207,640,93)
  ctx.save()
  ctx.translate(22,231)
  ctx.fillStyle=color
  ctx.fill(fuel?energySymbols.fuel:energySymbols.battery,'evenodd')
  ctx.restore()
  write(status,95,266,36,color,fault?349:172)
  if(!fault) {
    const bars=percent===100?10:percent===0?0:clamp(Math.round(percent/10),1,9)
    for(let i=0;i<10;i++) {
      ctx.fillStyle=i<bars?color:'#45606b'
      ctx.fillRect(282+17*i,234,13,38)
    }
  }
  ctx.textAlign='right'
  write(value,620,273,58,low || fault?color:'#f1ffff',157)
  ctx.textAlign='left'
  screen.needsUpdate=true
}
// Separate rear-facing cameras, horizontally reversed like optical mirrors.
const mirrors=[-1,1].map(side=>{
  const lens=new THREE.PerspectiveCamera(57,1.53,.1,65)
  lens.layers.enable(outsideLayer)
  lens.position.set(.13,1.68,side*.73)
  lens.rotation.set(-.26,Math.PI/2+side*.24,0,'YXZ')
  truck.add(lens)
  const target=new THREE.WebGLRenderTarget(240,156)
  const mount=instrument(.495,1.722,side*.705,0)
  mount.rotation.y-=side*.69
  panelBox(mount,0,0,0,.346,.239,.045,.021,rubber)
  box(mount,0,0,.023,.322,.215,.008,silver)
  const face=new THREE.Mesh(new THREE.PlaneGeometry(.305,.199),
    new THREE.MeshBasicMaterial({map:target.texture}))
  face.scale.x=-1
  face.position.z=.03
  mount.add(face)
  cockpit(.583,1.71,side*.586,.05,.034,.18,steel)
  return {lens,target,mount}
})
cabinHardware(basicLevers,cluster,mirrors)
const forkCameraScreen=document.querySelector('#fork-camera-screen')
const forkCamera=new THREE.PerspectiveCamera(76,1,.04,35)
forkCamera.layers.enable(outsideLayer)
forkCamera.position.set(.16,.235,0)
forkCamera.rotation.set(-.19,-Math.PI/2,0,'YXZ')
forks.add(forkCamera)
// Standalone builds of the original game can run without the GLB catalogue.
const workshop=!serverOnly && typeof createModelKit==='function' && typeof GLTFLoader==='function' &&
  location.protocol!=='about:' && location.search!=='?sondes' ? createModelKit():null
// This foot belongs to both display shells and follows the tiller offset.
panelBox(cluster,0,-.076,-.084,.13,.184,.070,.013,rubber).rotation.x=-cluster.rotation.x
const forkViewport=new THREE.Vector4(),forkScissor=new THREE.Vector4()
function renderForkCamera(shared) {
  const stats=renderer.info.render
  const measure=benchmarkScene && !renderer.info.autoReset
  const start=measure?performance.now():0,calls=stats.calls,triangles=stats.triangles
  const width=Math.round(canvas.width*.30),height=Math.round(canvas.height*.27)
  const left=Math.round(canvas.width*.02),bottom=Math.round(canvas.height*.03)
  forkCamera.aspect=width/height
  forkCamera.updateProjectionMatrix()
  const auto=scene.matrixWorldAutoUpdate,scissorTest=renderer.getScissorTest()
  renderer.getViewport(forkViewport)
  renderer.getScissor(forkScissor)
  try {
    renderer.setViewport(left,bottom,width,height)
    renderer.setScissor(left,bottom,width,height)
    renderer.setScissorTest(true)
    drawTruckHalos(forkCamera)
    if(shared) {
      // Même scène, même instant que le dessin de la cabine. Seuls les
      // halos orientés vers l'objectif peuvent avoir changé de pose.
      if(halo.visible) halo.updateMatrixWorld()
      for(const {model} of lanTrucks()) if(model?.halo.visible) model.halo.updateMatrixWorld()
      scene.matrixWorldAutoUpdate=false
    }
    renderer.render(scene,forkCamera)
  } finally {
    scene.matrixWorldAutoUpdate=auto
    renderer.setScissorTest(scissorTest)
    renderer.setScissor(forkScissor)
    renderer.setViewport(forkViewport)
  }
  if(measure) {
    secondaryStats.forkCalls=stats.calls-calls
    secondaryStats.forkTriangles=stats.triangles-triangles
    secondaryStats.forkMs=performance.now()-start
  }
}
// Les deux rétroviseurs partagent les mêmes silhouettes et la même carte
// d'ombres. En extérieur, seule la passe d'ombres emprunte ces silhouettes.
const secondaryRows=new Map()
// Profilage F10 des transitions. Une seule tranche est ouverte à la fois,
// même quand une carte d'ombre est dessinée au milieu d'un rétroviseur.
const renderProbe={
  active:false,
  reset(){
    this.scene=this.stock=this.mirrors=this.shadows=this.reflection=this.main=this.post=this.fork=this.weather=0
    this.bays=this.atlases=this.mirrorPasses=0
    this.section='scene'
    this.since=performance.now()
  },
  enter(section){
    const previous=this.section,now=performance.now()
    this[previous]+=now-this.since
    this.since=now
    this.section=section
    return previous
  }
}
const secondaryStats={shadows:0,rear:0,forkCalls:0,forkTriangles:0,forkMs:0}
function secondaryRow(row) {
  let batch=secondaryRows.get(row)
  if(batch) return batch
  // Les palettes hors travée partagent un lot distinct sans fausse adresse.
  const capacity=row?row.bays.length*(row.upper?10:6):poolLimit
  const parts=new THREE.Group()
  detailParts(parts,'secondary-pallet',bar=>{
    for(const u of [-.61,0,.61]) for(const v of [-.61,0,.61])
      bar(u,.12,v,.16,.24,.16,0xffffff)
    bar(0,.28,0,palletWidth,.08,palletWidth,0xffffff)
  })
  const group=new THREE.Group()
  for(const geometry of [parts.children[0].geometry,cube]) {
    const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshLambertMaterial({map:geometry===cube?finish.rearCarton:null}),capacity)
    mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh)
  }
  batch={group,capacity,items:[],slots:[]}
  secondaryRows.set(row,batch)
  return batch
}
function eligibleStock(p) {
  return !p.hit && !p.lanMoving && !(p.damage>0) && p.bill &&
    !p.surfaces.some(m=>m.transparent || !m.visible) && p.box.children.slice(0,4).every(o=>o.visible)
}
function prepareSecondary() {
  for(const batch of secondaryRows.values()) batch.items.length=0
  for(const p of pallets) {
    if(!stableStock(p) || p===placement.load || p===selected || !eligibleStock(p)) continue
    const {items,capacity}=secondaryRow(p.bay?.row??null)
    if(items.length<capacity) items.push(p)
  }
}
function withSilhouettes(render) {
  const hidden=[]
  try {
    if(stockInstances.parent && stockInstances.visible) {
      hidden.push(stockInstances)
      stockInstances.visible=false
    }
    for(const {group,items,slots} of secondaryRows.values()) {
      if(!items.length) continue
      const [deck,body]=group.children
      let dirty=deck.count!==items.length
      items.forEach((p,i)=>{
        if(p.model.visible) {
          hidden.push(p.model)
          p.model.visible=false
        }
        p.model.updateMatrix()
        const wood=p.model.userData.mirrorDeck.material.color,carton=p.box.children[0].material.color
        const slot=slots[i]
        if(slot && slot.pose.equals(p.model.matrix) && slot.wood.equals(wood) && slot.carton.equals(carton)) return
        dirty=true
        const saved=slots[i]??={pose:new THREE.Matrix4(),wood:new THREE.Color(),carton:new THREE.Color()}
        saved.pose.copy(p.model.matrix)
        saved.wood.copy(wood)
        saved.carton.copy(carton)
        deck.setMatrixAt(i,p.model.matrix)
        deck.setColorAt(i,wood)
        mirrorTransform.multiplyMatrices(p.model.matrix,boxReflection)
        body.setMatrixAt(i,mirrorTransform)
        body.setColorAt(i,carton)
      })
      if(dirty) for(const mesh of group.children) {
        mesh.count=items.length
        mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
        mesh.computeBoundingSphere()
      }
      scene.add(group)
      group.updateMatrixWorld(true)
    }
    return render()
  } finally {
    for(const {group} of secondaryRows.values()) group.removeFromParent()
    for(const node of hidden) node.visible=true
  }
}
// À l'est, les deux regards doivent faire face à un mur plein entre le
// nord et le sud du dépôt. Au-delà des coins on peut voir les deux quais
// depuis le côté. Ne jamais couper le trafic, les joueurs ni les charges.
const rearHidden=[]
function hideInRear(node) {
  if(node.visible) {
    rearHidden.push(node)
    node.visible=false
  }
}
// Géométrie exacte des pièces répétées du bâtiment, par support et par
// matériau. Garder les UV, les deux regards et la résolution des rétros.
// Les rideaux, les rouleaux, les charges et les véhicules restent libres.
function buildRearBatches() {
  const batches=[]
  function collect(parent,accept) {
    const groups=new Map()
    for(const node of parent.children) {
      if(node.geometry!==cube || node.children.length || node.isInstancedMesh ||
         node.userData.bevel || node.layers.mask!==1 || node.renderOrder) continue
      const m=graphics.original(node.material)
      if(!accept(m)) continue
      if(!groups.has(m)) groups.set(m,[])
      groups.get(m).push(node)
    }
    for(const [m,nodes] of groups) {
      if(nodes.length<5) continue
      const part=new THREE.Group()
      detailParts(part,'rear-'+parent.id+'-'+m.id,bar=>{
        for(const node of nodes) {
          const {position:p,scale:s,rotation:r}=node
          bar(p.x,p.y,p.z,s.x,s.y,s.z,m,r.x,r.y,r.z)
        }
      })
      const mesh=part.children[0]
      mesh.removeFromParent()
      // Pour la carte d'ombres partagée, rearHidden rétablit les originaux.
      mesh.visible=true
      mesh.castShadow=false
      mesh.receiveShadow=nodes[0].receiveShadow
      batches.push({parent,nodes,mesh})
    }
  }
  for(const parent of [scene,northExtension,annex]) collect(parent,m=>m.userData.surface==='paint')
  for(const parent of [hall,northHall,annexHall,westDock.plate,manualDock.plate]) collect(parent,()=>true)
  for(const parent of [westDock.site,manualDock.site,...baseExits.map(d=>d.portal)])
    collect(parent,m=>m===material(yellow))
  return batches
}
// Construire avec le bâtiment, avant la première entrée en cabine.
const rearBatches=buildRearBatches()
function groupRearFixtures() {
  for(const {parent,nodes,mesh} of rearBatches) {
    if(!parent.visible) continue
    const m=nodes[0].material
    if(!m.visible || m.transparent || nodes.some(n=>!n.visible || n.material!==m)) continue
    for(const node of nodes) hideInRear(node)
    mesh.material=m
    parent.add(mesh)
  }
}
function hideBehindFacade() {
  if(!courVisuel.visible || courVisuel.gate>0 || manualDock.vehicle.visible ||
     (reliefDock.portal.visible && reliefDock.load)) return
  for(const {lens} of mirrors) {
    lens.updateWorldMatrix(true,false)
    const e=lens.matrixWorld.elements
    if(e[12]<sideWall+1 || e[14]<north+.5 || e[14]>sideDockZ-2 || e[13]>4) return
  }
  for(const row of rows) {
    hideInRear(row.frame)
    for(const guard of row.guards) hideInRear(guard)
  }
  for(const inlet of inlets) {
    hideInRear(inlet.door)
    hideInRear(inlet.belt)
  }
  // Les tunnels dépassent du mur nord. Garder leur enveloppe extérieure.
  for(const d of baseExits)
    for(const part of d.portal.children) if(part!==d.tunnel) hideInRear(part)
  if(!westDock.vehicle.visible) hideInRear(westDock.site)
  hideInRear(charger)
  fleetVisuals.parkedInGarage(hideInRear)
}
// Three r160 appelle ce crochet avant les couleurs, après la mise à jour
// des matrices. Ne jamais modifier les objets de la passe principale.
const renderShadowMap=renderer.shadowMap.render.bind(renderer.shadowMap)
renderer.shadowMap.render=(lights,world,eye)=>{
  const map=renderer.shadowMap
  const pass=()=>{
    if(eye!==walking.camera && eye!==driver) return renderShadowMap(lights,world,eye)
    // Three filters shadow casters with the eye's layers. Restore the
    // whole cariste for shadows, even when looking through their eyes.
    const mask=eye.layers.mask
    eye.layers.enable(outsideLayer)
    try {return renderShadowMap(lights,world,eye)} finally {eye.layers.mask=mask}
  }
  if(world!==scene || !map.enabled || !map.needsUpdate) return pass()
  const before=renderer.info.render.calls
  const previous=renderProbe.active && renderProbe.enter('shadows')
  if(eye===camera) withSilhouettes(pass)
  else if(mirrors.some(m=>m.lens===eye)) {
    // Le premier rétroviseur calcule aussi l'ombre de la vue principale.
    // Restaurer la scène complète le temps de ce calcul partagé.
    for(const node of rearHidden) node.visible=true
    courVisuel.rearDetail(false)
    try {pass()} finally {
      for(const node of rearHidden) node.visible=false
      courVisuel.rearDetail(true)
    }
  } else pass()
  if(previous) renderProbe.enter(previous)
  secondaryStats.shadows+=renderer.info.render.calls-before
}
function renderRearViews() {
  const before=renderer.info.render.calls,shadows=secondaryStats.shadows
  const auto=scene.matrixWorldAutoUpdate
  try {
    hideBehindFacade()
    groupRearFixtures()
    courVisuel.rearDetail(true)
    for(const {lens,target} of mirrors) {
      renderer.setRenderTarget(target)
      drawTruckHalos(lens)
      // Les deux objectifs sont solidaires du chariot. Seuls les halos
      // dépendent du regard après le premier calcul des matrices de la scène.
      if(!scene.matrixWorldAutoUpdate) {
        if(halo.visible) halo.updateMatrixWorld()
        for(const {model} of lanTrucks()) if(model?.halo.visible) model.halo.updateMatrixWorld()
      }
      if(renderProbe.active) renderProbe.mirrorPasses++
      renderer.render(scene,lens)
      scene.matrixWorldAutoUpdate=false
    }
  } finally {
    scene.matrixWorldAutoUpdate=auto
    for(const {mesh} of rearBatches) mesh.removeFromParent()
    for(const node of rearHidden) node.visible=true
    rearHidden.length=0
    courVisuel.rearDetail(false)
  }
  secondaryStats.rear=renderer.info.render.calls-before-(secondaryStats.shadows-shadows)
}
function renderDriver(aspect) {
  driver.aspect=aspect
  driver.fov=Math.max(80,THREE.MathUtils.radToDeg(2*Math.atan(1.32/Math.max(.63,aspect))))
  driver.updateProjectionMatrix()
  // Orbit the base of the helmet, including when checking over a shoulder.
  const reach=.103+.089*THREE.MathUtils.smoothstep(-head.tilt,.42,1.23)
  const facing=Math.sin(head.turn),side=head.side+head.sway
  // Straighten before looking across the opposite shoulder. The eye
  // must never travel back through the neck or outside the cab.
  const lean=side*(1-THREE.MathUtils.smoothstep(-side*facing,0,.14))
  driver.position.set(-.166+head.surge+reach*Math.cos(head.turn),1.705,
    clamp(lean+reach*facing,-.395,.395))
  driver.rotation.set(head.tilt,-Math.PI/2-head.turn,head.sway*.3,'YXZ')
  for(const {rail,stage} of slidingRails) rail.position.y=1.14+stage.position.y
  updateDial()
  interior.visible=cabMast.visible=false
  try {
    if(renderProbe.active) renderProbe.enter('mirrors')
    withRackGroups(()=>withSilhouettes(renderRearViews))
    if(renderProbe.active) renderProbe.enter('scene')
  } finally {
    renderer.setRenderTarget(null)
    interior.visible=true
    cabMast.visible=!workshop?.active
  }
  drawTruckHalos(driver)
  const feed=!forkCameraScreen.hidden
  const legacy=feed && benchmarkScene && essaiReflets.legacyFork
  renderMainView(driver,feed && !legacy)
  if(legacy) renderForkCamera(false)
}
// Proxies réservés au miroir du béton. Les deux maillages partagent le cube
// du jeu et empruntent les matériaux actifs, y compris après un changement PBR.
// Seule la vue principale change de détail. Les deux caméras extérieures
// partagent un objectif mais gardent des seuils de retour indépendants.
const stockLevels=new WeakMap()
const stockCounts=[0,0,0]
const lodPoint=new THREE.Vector3()
function stockLevel(previous,pixels) {
  // 0 = complet, 1 = intermédiaire, 2 = lointain.
  if(pixels>=(previous===0?122:150)) return 0
  if(pixels<=(previous===2?54:42)) return 2
  return 1
}
function projectedStockSize(p,view) {
  const scale=canvas.height*.5*Math.abs(view.projectionMatrix.elements[5])
  if(view.isOrthographicCamera) return palletWidth*scale
  lodPoint.copy(p.model.position)
  lodPoint.y+=palletHeight/2
  lodPoint.applyMatrix4(view.matrixWorldInverse)
  // Bord le plus proche du colis, pour éviter de perdre du détail en cabine.
  return palletWidth*scale/Math.max(.01,-lodPoint.z-palletWidth/2)
}
const nailFinishes=new WeakMap()
function printedBoards(source) {
  const old=nailFinishes.get(source)
  if(old && old.normalMap===source.normalMap) return old
  if(old) {
    old.map.dispose()
    old.dispose()
  }
  const sheet=document.createElement('canvas')
  sheet.width=128
  sheet.height=512
  const ctx=sheet.getContext('2d')
  if(!source.map?.image) return source
  ctx.drawImage(source.map.image,0,0,128,512)
  ctx.fillStyle='#594435'
  for(const u of [28,100]) for(const v of [13,499]) {
    ctx.beginPath()
    ctx.ellipse(u,v,6,3,0,0,2*Math.PI)
    ctx.fill()
  }
  const m=source.clone()
  m.map=new THREE.CanvasTexture(sheet)
  m.map.colorSpace=THREE.SRGBColorSpace
  m.map.anisotropy=source.map.anisotropy
  indirect.bind(m)
  nailFinishes.set(source,m)
  return m
}
function stockShapes(p) {
  // Un seul modèle de palette par niveau, sans regrouper les charges entre elles.
  const feet=new THREE.Group(),boards=new THREE.Group()
  detailParts(feet,'lod-feet',bar=>{
    for(const u of [-.61,0,.61]) for(const v of [-.61,0,.61])
      bar(u,.12,v,.16,.24,.16,material(0x98592c,'woodBlock'))
  })
  detailParts(boards,'lod-boards',bar=>{
    for(let i=-3;i<=3;i++) bar(i*.2,.28,0,.192,.08,1.4,material(0xe4ac69,'wood0'))
  })
  const frame=new THREE.Group()
  const legs=feet.children[0],slats=boards.children[0]
  frame.add(legs,slats)
  const top=box(frame,0,.28,0,palletWidth,.08,palletWidth,p.model.userData.mirrorDeck.material)
  for(const mesh of frame.children) {
    mesh.visible=true
    mesh.castShadow=mesh.receiveShadow=true
  }
  const trim=p.model.children.filter(node=>node!==p.box)
  for(const part of p.box.children) {
    if(part.userData.detail) trim.push(part)
    for(const child of part.children) if(child.userData.detail) trim.push(child)
  }
  return {p,frame,legs,slats,top,trim,hidden:[],history:[],body:p.box.children[0]}
}
// Les lots restent en place jusqu'à la fin des deux vues. Un lot
// conserve au plus six palettes de la même travée et leurs identités.
const stockBatches=new Map()
const stockInstances=new THREE.Group(),mirrorInstances=new THREE.Group()
let groupedStock=0
function bayBatch(bay) {
  if(stockBatches.has(bay)) return stockBatches.get(bay)
  const main=new THREE.Group(),mirror=new THREE.Group()
  stockInstances.add(main)
  mirrorInstances.add(mirror)
  const sheet=document.createElement('canvas')
  // 3 × 2 impressions, avec marge pour le filtrage des mipmaps.
  sheet.width=3*400
  sheet.height=2*272
  const atlas=new THREE.CanvasTexture(sheet)
  atlas.colorSpace=THREE.SRGBColorSpace
  atlas.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  const ink=new THREE.MeshBasicMaterial({map:atlas})
  ink.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 ticketOffset;\n'+shader.vertexShader.replace(
      '#include <uv_vertex>',
      '#include <uv_vertex>\n vMapUv = ticketOffset + vMapUv * vec2(384.0/1200.0,256.0/544.0);')
  }
  const label=ticketShape.clone()
  label.setAttribute('ticketOffset',new THREE.InstancedBufferAttribute(new Float32Array(60),2))
  const tiles=Array.from({length:6},(_,i)=>({u:i%3*400+8,v:Math.floor(i/3)*272+8}))
  const batch={main,mirror,atlas,ink,label,tiles,current:[],slots:[],meshes:new Map()}
  stockBatches.set(bay,batch)
  return batch
}
function batchPart(batch,key,geometry,source,matrix,capacity=6,shadow=true) {
  let mesh=batch.meshes.get(key)
  if(!mesh) {
    const m=key==='ticket'?batch.ink:source.clone()
    indirect.bind(m)
    m.color.setHex(0xffffff)
    mesh=new THREE.InstancedMesh(geometry,m,capacity)
    mesh.count=0
    mesh.castShadow=mesh.receiveShadow=shadow
    batch.meshes.set(key,mesh)
    const group=key==='reflection'?batch.mirror:batch.main
    group.add(mesh)
  }
  if(!mesh.count && key!=='ticket' && (mesh.material.map!==source.map || mesh.material.envMap!==source.envMap)) {
    mesh.material.copy(source)
    indirect.bind(mesh.material)
    mesh.material.color.setHex(0xffffff)
    mesh.material.needsUpdate=true
  }
  const index=mesh.count++
  mesh.setMatrixAt(index,matrix)
  if(key!=='ticket') mesh.setColorAt(index,source.color)
  return index
}
const deckReflection=new THREE.Matrix4().makeScale(1.4,.32,1.4).setPosition(0,.16,0)
const boxReflection=new THREE.Matrix4().makeScale(1.27,1.04,1.27).setPosition(0,.84,0)
const mirrorTransform=new THREE.Matrix4()
function updateBayBatch(batch) {
  const {slots,current,main,mirror,meshes,atlas,label,tiles}=batch
  const use=current.length>1
  main.visible=mirror.visible=use
  if(!use) return
  const style=graphics.detailed?'pbr':'classic'
  let deckChanged=false
  let dirty=slots.length!==current.length || batch.style!==style || batch.enhanced!==graphics.enhanced
  for(let i=0;i<current.length;i++) {
    const shape=current[i],p=shape.p,old=slots[i]
    p.model.updateMatrix()
    // Film moves the four side labels outwards without changing their ink.
    if(!old || old.p!==p || old.version!==p.ticket.version || old.wrapped!==controlDesk.wrapped(p) ||
       !old.matrix.equals(p.model.matrix)) dirty=true
    else if(old.middle!==shape.slats.visible) deckChanged=true
  }
  if(!dirty && !deckChanged) return
  if(renderProbe.active) renderProbe.bays++
  let repainted=false
  batch.enhanced=graphics.enhanced
  batch.style=style
  // Un changement de distance remplace seulement le plateau de bois.
  // Conserver les données de toutes les autres instances, reflet compris.
  const refresh=key=>dirty || key===style+'boards' || key===style+'deck'
  for(const [key,mesh] of meshes) if(refresh(key)) mesh.count=0
  for(let i=0;i<current.length;i++) {
    const {p,legs,slats,top,body}=current[i]
    const slot=slots[i]??={matrix:new THREE.Matrix4()}
    slot.middle=slats.visible
    const put=(key,node,n=6)=>batchPart(batch,style+key,node.geometry,node.material,node.matrixWorld,n)
    if(dirty) p.model.updateMatrixWorld(true)
    else (slats.visible?slats:top).updateWorldMatrix(true,false)
    if(slats.visible) put('boards',slats)
    else put('deck',top)
    if(!dirty) continue
    // Une palette proche peut quitter le lot puis y revenir. Conserver la
    // case d'impression tant qu'aucune nouvelle palette n'en a besoin.
    const tile=tiles.find(t=>t.p===p) || tiles.find(t=>!t.p) ||
      tiles.find(t=>!current.some(entry=>entry.p===t.p))
    const {u,v}=tile
    if(tile.p!==p || tile.version!==p.ticket.version) {
      const ctx=atlas.image.getContext('2d')
      ctx.fillStyle='#fffcf0'
      ctx.fillRect(u-8,v-8,400,272)
      ctx.drawImage(p.ticket.image,u,v)
      tile.p=p
      tile.version=p.ticket.version
      repainted=true
    }
    slot.p=p
    slot.version=p.ticket.version
    slot.wrapped=controlDesk.wrapped(p)
    slot.matrix.copy(p.model.matrix)
    put('feet',legs)
    put('box',body)
    put('band',p.box.children[1],12)
    put('band',p.box.children[2],12)
    put('lid',p.box.children[3])
    for(const node of p.box.children) if(node.geometry===ticketShape) {
      const index=batchPart(batch,'ticket',label,node.material,node.matrixWorld,30,false)
      label.attributes.ticketOffset.setXY(index,u/1200,1-(v+256)/544)
    }
    for(const [local,m] of [[deckReflection,p.model.userData.mirrorDeck.material],[boxReflection,body.material]]) {
      mirrorTransform.multiplyMatrices(p.model.matrix,local)
      batchPart(batch,'reflection',cube,m,mirrorTransform,12,false)
    }
  }
  if(repainted) {
    atlas.needsUpdate=true
    if(renderProbe.active) renderProbe.atlases++
  }
  slots.length=current.length
  if(dirty) label.attributes.ticketOffset.needsUpdate=true
  for(const [key,mesh] of meshes) {
    if(!refresh(key)) continue
    mesh.visible=mesh.count>0
    if(!mesh.visible) continue
    mesh.instanceMatrix.needsUpdate=true
    if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true
    mesh.computeBoundingSphere()
  }
}
// Les montants, traverses et repères fixes partagent leur matériau par
// rangée. En coupe transparente, conserver le tri individuel d'origine.
function rackGroups(row) {
  if(row.instanceGroups) return row.instanceGroups
  const byMaterial=new Map()
  for(const node of row.frame.children) {
    if(node.geometry!==cube || node.children.length || node.userData.bevel) continue
    if(!byMaterial.has(node.material)) byMaterial.set(node.material,[])
    byMaterial.get(node.material).push(node)
  }
  row.instanceGroups=[]
  for(const [m,nodes] of byMaterial) {
    if(nodes.length<2) continue
    const mesh=new THREE.InstancedMesh(cube,m,nodes.length)
    mesh.castShadow=nodes[0].castShadow
    mesh.receiveShadow=nodes[0].receiveShadow
    nodes.forEach((node,i)=>{
      node.updateMatrix()
      mesh.setMatrixAt(i,node.matrix)
    })
    mesh.computeBoundingSphere()
    row.instanceGroups.push({mesh,nodes})
  }
  return row.instanceGroups
}
function withRackGroups(render) {
  const active=[]
  try {
    for(const row of rows) {
      if(!row.frame.visible || row.alpha!==1) continue
      for(const group of rackGroups(row)) {
        const {nodes,mesh}=group
        mesh.material=nodes[0].material
        if(mesh.material.transparent || nodes.some(n=>!n.visible || n.material!==mesh.material)) continue
        mesh.geometry=cube
        if(film.contacts && nodes[0].scale.x===spacing && nodes[0].scale.y===deck)
          shadeShelf(mesh)
        active.push(group)
        for(const node of nodes) node.visible=false
        row.frame.add(mesh)
      }
    }
    return render()
  } finally {
    for(const {nodes,mesh} of active) {
      mesh.removeFromParent()
      for(const node of nodes) node.visible=true
    }
  }
}
function withStockBatches(changed,render) {
  groupedStock=0
  for(const batch of stockBatches.values()) batch.current.length=0
  for(const shape of changed) {
    const p=shape.p
    // Au sol, garder les vraies étiquettes sur le modèle allégé. Les
    // atlas six places sont réservés aux travées de stockage.
    if(!p.bay || !eligibleStock(p)) continue
    const batch=bayBatch(p.bay)
    if(batch.current.length<6) batch.current.push(shape)
  }
  try {
    for(const batch of stockBatches.values()) {
      updateBayBatch(batch)
      if(!batch.main.visible) continue
      for(const {p} of batch.current) {
        p.model.visible=false
        groupedStock++
      }
    }
    if(groupedStock) scene.add(stockInstances)
    return withRackGroups(render)
  } finally {
    stockInstances.removeFromParent()
    mirrorInstances.removeFromParent()
    for(const {p} of changed) p.model.visible=true
  }
}
function withStockLevels(view,render) {
  stockCounts.fill(0)
  view.updateWorldMatrix(true,false)
  return withStockShapes(pallets,view,stockCounts,changed=>withStockBatches(changed,render))
}
// Au premier panorama, des travées entières peuvent être hors du champ
// initial de la cabine. Préparer leur lot détaché, une travée à la fois.
function prepareStockBay(bay) {
  const items=pallets.filter(p=>p.bay===bay && stableStock(p) && eligibleStock(p))
  if(items.length<2) return
  return withStockShapes(items,null,[0,0,0],changed=>{
    if(changed.length<2) return
    const batch=bayBatch(bay)
    batch.current=changed.slice(0,6)
    updateBayBatch(batch)
    return batch
  })
}
// Reprendre les vrais lots éloignés pour initialiser leurs tampons et leur
// reflet. Toutes les substitutions sont synchrones et réversibles, sans
// déplacer la caméra du joueur ni changer son historique de distances.
function previewStock(render) {
  const previous=groupedStock
  try {
    withStockShapes(pallets,null,[0,0,0],changed=>withStockBatches(changed,render))
  } finally {groupedStock=previous}
}
function withStockShapes(items,view,counts,render) {
  const changed=[]
  try {
    for(const p of items) {
      if(!p.active || !p.model.visible) continue
      counts[0]++
      if(!stableStock(p) || p===placement.load || p===selected) continue
      let shape=stockLevels.get(p)
      if(!shape) {
        shape=stockShapes(p)
        stockLevels.set(p,shape)
      }
      // Le modèle distant hors écran ne change pas l'hystérésis du joueur.
      const level=view?stockLevel(shape.history[wide],projectedStockSize(p,view)):2
      if(view) shape.history[wide]=level
      if(level===0) continue
      const {legs,slats,top,frame,body,trim,hidden}=shape
      legs.material=p.model.children[0].material
      const wood=p.model.userData.mirrorDeck.material
      slats.visible=level===1
      if(slats.visible) slats.material=printedBoards(wood)
      top.visible=level===2
      top.material=wood
      shape.geometry=body.geometry
      changed.push(shape)
      // Les étiquettes, les sangles et leurs couleurs restent celles du colis.
      for(const node of trim) if(node.visible) {
        hidden.push(node)
        node.visible=false
      }
      body.geometry=cube
      p.model.add(frame)
      counts[0]--
      counts[level]++
    }
    return render(changed)
  } finally {
    for(const shape of changed) {
      shape.frame.removeFromParent()
      shape.body.geometry=shape.geometry
      for(const node of shape.hidden) node.visible=true
      shape.hidden.length=0
    }
  }
}
function closeToOperator(p,onFoot) {
  for(let i=0;i<4;i++) {
    const t=onFoot?walking.remoteAt(i):i!==lanSelf() && lanTruckAt(i)
    if(t && (p.x-t.x)**2+(p.z-t.z)**2<12.25) return true
  }
  return false
}
function stableStock(p) {
  if(p.special || p.cradle?.visible || handling.taskLoad(p) || jack.carries(p) || controlDesk.near(p)) return false
  if(!p.active || !p.model.visible || p.inbound || p.outbound ||
     p===cargo || lanCarrying(p) || p.loose || p.lanLoose || p.lanBroken ||
     p.pushed || p.fall || p.vx || p.vz || p.lost || p.box.parent!==p.model ||
     !p.box.visible || Math.hypot(p.x-x,p.z-z)<3.5 ||
     (lanOther && closeToOperator(p,false))) return false
  if(!p.bay) {
    if(p.tier!==0 || p.destination || p===selected || p===placement.load || !eligibleStock(p)) return false
    if(closeToOperator(p,true)) return false
  }
  const body=p.box.children[0]
  return body.visible && body.material.visible && !body.material.transparent
}
const stockMirror=new THREE.Group()
function prepareStockMirror(hidden) {
  let count=0
  for(const p of pallets) {
    if(!stableStock(p)) continue
    const carton=p.box.children[0],deck=p.model.userData.mirrorDeck
    let pair=stockMirror.children[count++]
    if(!pair) {
      pair=new THREE.Group()
      pair.matrixAutoUpdate=false
      box(pair,0,.16,0,palletWidth,.32,palletWidth,deck.material)
      box(pair,0,.84,0,1.27,1.04,1.27,carton.material)
      stockMirror.add(pair)
    }
    pair.visible=true
    pair.children[0].material=deck.material
    pair.children[1].material=carton.material
    p.model.updateMatrix()
    pair.matrix.copy(p.model.matrix)
    pair.matrixWorldNeedsUpdate=true
    hidden.push(p.model)
    p.model.visible=false
  }
  for(let i=count;i<stockMirror.children.length;i++) stockMirror.children[i].visible=false
  if(stockInstances.parent) {
    hidden.push(stockInstances)
    stockInstances.visible=false
    stockMirror.add(mirrorInstances)
  }
  if(count || stockInstances.parent) scene.add(stockMirror)
}
// Même direction lumineuse pour les deux essais. Ajuster le volume une
// seule fois par configuration, indépendamment du déplacement du chariot.
let solarKey=''
const solarHeight=Math.max(5.8,ground+highReach+palletHeight+.6)
function fitSun(immersive,enhanced) {
  const end=depotPlan.bottom,key=[north,end,immersive,enhanced].join('/')
  if(key===solarKey) return
  solarKey=key
  const cam=sun.shadow.camera
  sun.target.position.set(0,0,-12)
  if(immersive) sun.position.set(-21,19,3)
  else sun.position.set(-13,31,-3)
  Object.assign(cam,{left:-26,right:26,bottom:-26,top:26,near:1,far:65})
  sun.shadow.normalBias=.026
  sun.shadow.bias=-.00015
  if(enhanced) {
    const direction=sun.position.clone().sub(sun.target.position).normalize()
    sun.target.position.set(0,solarHeight/2,(north+end)/2)
    sun.position.copy(sun.target.position).addScaledVector(direction,56)
    cam.position.copy(sun.position)
    cam.lookAt(sun.target.position)
    cam.updateMatrixWorld()
    const bounds=new THREE.Box3()
    for(const u of [-sideWall,sideWall]) for(const v of [north,end]) for(const h of [0,solarHeight])
      bounds.expandByPoint(new THREE.Vector3(u,h,v).applyMatrix4(cam.matrixWorldInverse))
    const {min,max}=bounds
    Object.assign(cam,{left:min.x-.4,right:max.x+.4,bottom:min.y-.4,top:max.y+.4,
      near:Math.max(1,-max.z-2),far:-min.z+2})
    // Filtre PCF doux conservé. Adapter le biais à la largeur d'un texel
    // et à la plage de profondeur pour éviter de décoller les pieds.
    const texel=Math.max(cam.right-cam.left,cam.top-cam.bottom)/sun.shadow.mapSize.x
    sun.shadow.normalBias=.72*texel
    sun.shadow.bias=-.24*texel/(cam.far-cam.near)
  }
  cam.updateProjectionMatrix()
}
function shadowCoverage() {
  const point=new THREE.Vector3()
  let covered=0,annexCount=0
  for(const bay of bays) {
    let full=true
    for(const dx of [-spacing/2,spacing/2]) for(const dz of [-halfDepth,halfDepth]) for(const y of [0,solarHeight]) {
      point.set(bay.x+dx,y,bay.z+dz).applyMatrix4(sun.shadow.matrix)
      if(Math.min(point.x,point.y,point.z)<0 || Math.max(point.x,point.y,point.z)>1) full=false
    }
    if(full) {
      covered++
      if(bay.row===storageRows[3]) annexCount++
    }
  }
  return [covered,annexCount]
}

// Occlusion locale au raccord des tablettes avec les montants et la
// traverse arrière. Une géométrie partagée, sans passe d'ombre en plus.
const shelfAO=cube.clone()
const shelfMaterials=new WeakMap(),jointMaps=new Map()
{
  const {uv,normal}=shelfAO.attributes
  const joint=uv.clone()
  for(let i=0;i<joint.count;i++) if(normal.getY(i)<.99) joint.setXY(i,.5,.5)
  shelfAO.setAttribute('uv1',joint)
}
function jointMap(original) {
  if(jointMaps.has(original)) return jointMaps.get(original)
  const canvas=document.createElement('canvas')
  canvas.width=256
  canvas.height=128
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='white'
  ctx.fillRect(0,0,256,128)
  if(original) ctx.drawImage(original.image,0,0,256,128)
  const image=ctx.getImageData(0,0,256,128)
  for(let y=0;y<128;y++) for(let x=0;x<256;x++) {
    const edge=Math.min(x,255-x)
    const corner=Math.hypot(edge,Math.min(y,127-y))
    const occlusion=.27*Math.exp(-y/6)+.42*Math.exp(-corner/9)
    image.data[4*(y*256+x)]*=1-occlusion
  }
  ctx.putImageData(image,0,0)
  const map=new THREE.CanvasTexture(canvas)
  map.channel=1
  // Le canevas précalculé reste réutilisable, sa copie GPU suit la
  // carte PBR d'origine à chaque retour au mode classique.
  original?.addEventListener('dispose',()=>map.dispose())
  jointMaps.set(original,map)
  return map
}
function shadeShelf(mesh) {
  const source=mesh.material
  if(!shelfMaterials.has(source)) {
    const shaded=source.clone()
    indirect.bind(shaded)
    shaded.aoMap=jointMap(source.aoMap)
    source.addEventListener('dispose',()=>shaded.dispose())
    shelfMaterials.set(source,shaded)
  }
  mesh.material=shelfMaterials.get(source)
  mesh.geometry=shelfAO
}

// Un appel par vue pour les empreintes des deux véhicules et du stock.
// Le fragment est coupé au bord du support même si le pied le dépasse.
const contactBatch=(()=>{
  const capacity=poolLimit*9+8
  const geometry=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  const limits=new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4)
  geometry.setAttribute('support',limits)
  const ink=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 support;
      varying vec4 bounds;
      varying vec2 localPos,worldXZ;
      varying float strength;
      void main(){
        vec4 p=instanceMatrix*vec4(position,1.);
        worldXZ=p.xz;
        bounds=support;
        strength=instanceColor.r;
        localPos=uv*2.-1.;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec4 bounds;
      varying vec2 localPos,worldXZ;
      varying float strength;
      void main(){
        if(any(lessThan(worldXZ,bounds.xy)) || any(greaterThan(worldXZ,bounds.zw))) discard;
        vec2 d=abs(localPos);
        float r=length(d*d);
        gl_FragColor=vec4(.002,.004,.008,strength*(1.-smoothstep(.06,.98,r)));
        #include <colorspace_fragment>
      }`
  })
  const mesh=new THREE.InstancedMesh(geometry,ink,capacity)
  mesh.frustumCulled=false
  mesh.visible=false
  mesh.count=0
  scene.add(mesh)
  const transform=new THREE.Matrix4(),shade=new THREE.Color(),point=new THREE.Vector3()
  let feet=0,wheels=0
  function stamp(x,y,z,angle,w,d,opacity,row) {
    const i=mesh.count++,edge=row?rowHalfWidth:sideWall
    if(!row && cour.exterior(x,z)) limits.setXYZW(i,sideWall,-86,102,-3.3)
    else limits.setXYZW(i,-edge,row?row.z-halfDepth:north,edge,row?row.z+halfDepth:depotPlan.bottom)
    transform.makeRotationY(angle).scale(scale.set(w,1,d)).setPosition(x,y,z)
    mesh.setMatrixAt(i,transform)
    mesh.setColorAt(i,shade.setScalar(opacity))
  }
  const scale=new THREE.Vector3()
  function vehicle(list) {
    for(const {knuckle,pivot=knuckle,r=tyreRadius,width=treadWidth} of list) {
      pivot.updateWorldMatrix(true,false)
      const m=pivot.matrixWorld.elements
      const fade=1-THREE.MathUtils.smoothstep(m[13]-r,.02,.15)
      if(!fade) continue
      stamp(m[12],.039,m[14],Math.atan2(-m[2],m[0]),.51*r/tyreRadius,.39*width/treadWidth,.82*fade,null)
      wheels++
    }
  }
  function update(enabled) {
    mesh.visible=enabled
    mesh.count=feet=wheels=0
    truckShadow.material.opacity=enabled?.57:.95
    if(!enabled) return
    const guest=lanRole==='guest'
    vehicle(fleetVisuals.activeWheels(guest))
    for(const {model,slot} of lanTrucks()) if(model?.truck.visible) vehicle(fleetVisuals.activeWheels(slot))
    for(const p of pallets) {
      p.shade.visible=false
      if(!p.active || !p.model.visible || p.outbound || p.loose || p.lanLoose || p.lost) continue
      p.model.updateMatrix()
      const m=p.model.matrix.elements,angle=Math.atan2(-m[2],m[0])
      for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
        point.set(i*.61,0,j*.61).applyMatrix4(p.model.matrix)
        const tier=Math.round((point.y-ground)/pitchHeight)
        if(tier<0 || tier>=tiers.length) continue
        const base=ground+tiers[tier],gap=point.y-base
        if(gap<-.025 || gap>=.22) continue
        let row=null
        if(tier) {
          row=rows.find(r=>r.frame.visible && r.alpha>.5 && (tier===3?r.upper && Math.abs(r.upper.z-point.z)<=r.upper.d:Math.abs(r.z-point.z)<=halfDepth))
          if(!row || Math.abs(point.x)>rowHalfWidth) continue
        }
        const fade=1-THREE.MathUtils.smoothstep(gap,0,.22)
        stamp(point.x,base+.003,point.z,angle,.35,.35,.74*fade*(row?row.alpha:1),row)
        feet++
      }
    }
    limits.needsUpdate=mesh.instanceMatrix.needsUpdate=true
    if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true
    mesh.visible=mesh.count>0
  }
  return {update,mesh,counts:()=>[feet,wheels]}
})()
function renderMainView(view,feed=false) {
  // Réutiliser les LOD, les lots et leurs étiquettes avant leur retrait.
  // Les fourches ont leur propre cadrage et leur propre test de visibilité.
  if(renderProbe.active) renderProbe.enter('stock')
  withStockLevels(view,()=>{
    if(renderProbe.active) renderProbe.enter('main')
    renderStockView(view)
    if(feed) {
      if(renderProbe.active) renderProbe.enter('fork')
      renderForkCamera(true)
    }
    if(renderProbe.active) renderProbe.enter('stock')
  })
  if(renderProbe.active) renderProbe.enter('scene')
}
function renderStockView(view) {
  // Keep the sorting room out of the floor reflection and auxiliary cameras.
  const draw=()=>renderer.render(scene,view)
  const inside=view===driver || view===walking.camera
  if(!inside) tunnelGags.quiet()
  // Le reflet vient d'actualiser toutes les matrices, même celles des
  // objets masqués pendant cette passe. Un gag actif peut encore changer
  // la pose du colis entre les deux vues et exige une mise à jour normale.
  const drawMain=reflected=>{
    if(inside && baseExits.some(d=>d.load)) return tunnelGags.render(view,draw)
    if(inside) tunnelGags.quiet()
    if(!reflected) return draw()
    const auto=scene.matrixWorldAutoUpdate
    scene.matrixWorldAutoUpdate=false
    try {return draw()} finally {scene.matrixWorldAutoUpdate=auto}
  }
  if(!lighting.enabled) return drawMain()
  particles.begin(film.fx,activeEvent('outage'))
  try {
    lighting.render(view,sun,beam,lanTrucks().find(e=>e.model?.beam.intensity>0)?.model.beam,north,depotPlan.bottom,sideWall,prepareStockMirror,stockMirror,drawMain)
  } finally {particles.end()}
}
// Match the projection and drawing buffer to the actual play area.
if(!benchmarkScene) new ResizeObserver(([entry])=>{
  const {width,height}=entry.contentRect
  if(!width || !height) return
  const density=Math.min(window.devicePixelRatio,1920/width,1440/height)
  renderer.setSize(Math.round(width*density),Math.round(height*density),false)
  dirty=true
}).observe(document.querySelector('#view'))
function draw(pedestrian=walking.state) {
  if(serverOnly) return
  if(renderProbe.active) renderProbe.reset()
  const immersive=detailOption.checked && lightingOption.checked && lighting.supported
  if(!immersive) lighting.disable()
  particles.releaseUnused(immersive?film.fx:phase7.base)
  if(graphics.select(detailOption.checked,scene,film.materials)) {
    if(!graphics.detailed) fleetVisuals.releasePBR()
    // PBR already receives indirect light from the filtered warehouse.
    sky.intensity=graphics.detailed?1.33:1.66
    // Keep references used by placement fades and live paint editors current.
    for(const group of [...storageRows,...baseExits,reliefDock,...pallets]) graphics.update(group.surfaces)
    graphics.update(cabSurfaces)
    graphics.update(truckPaintSurfaces)
    for(const {model} of lanTrucks()) if(model) graphics.update(model.paintSurfaces)
  }
  const outage=activeEvent('outage')
  indirect.configure(immersive && film.light==='5',outage)
  if(immersive && !lighting.enabled) lighting.enable(graphics.active(paving),new THREE.Vector2(compactNorth,south))
  guardWear.value=immersive && film.fx.wear
  if(immersive) lighting.configure(film.mode,film.samples,film.glow,film.fx)
  // The direction of the shafts and the cast shadows share this light.
  fitSun(immersive,film.contacts)
  sun.intensity=outage?.88:immersive?1.95:2.36
  graphics.active(material(0xffffef)).emissiveIntensity=immersive?(outage?0:4.7):1
  graphics.active(material(0xadd7ed,'glass')).emissiveIntensity=immersive?9:1
  ledStrip.color.setHex(0xe5faff).multiplyScalar(immersive?(outage?.15:4):1)
  ledFill.intensity=outage || indirect.enabled?0:.65
  renderer.shadowMap.needsUpdate=true
  truckShadow.visible=!truckPose
  const chassis=yard.spec(),standard=yard.spec('base')
  const center=(standard.length-chassis.length)/2
  truckShadow.position.set(x+center*Math.cos(heading),.037,z+center*Math.sin(heading))
  truckShadow.scale.set(chassis.length/standard.length,chassis.width/standard.width,1)
  truckShadow.rotation.z=-heading
  const aspect=canvas.width/canvas.height
  const eastRoad=manualDock.vehicle.visible,westRoad=westDock.vehicle.visible
  const seated=wide===driverView,inside=seated || walking.active
  const roadView=wide===1 && (eastRoad || westRoad)
  const sideMargin=eastRoad && westRoad?24:roadView?17:9
  // The orthographic view projects a metre along Z onto 0.45 m across
  // and 0.60 m up the screen. Allow for the lifted load and both roads.
  const length=depotPlan.bottom-north
  const panorama=wide===1 && x>sideWall && z<-3
  const halfHeight=panorama?Math.max(49,76/aspect):wide===1?Math.max(9+.30*length+(roadView?3:0),
    (sideWall+sideMargin+.225*(length-depth))/aspect):Math.max(5.6,5.6/aspect)
  camera.top=halfHeight
  camera.bottom=-halfHeight
  camera.right=halfHeight*aspect
  camera.left=-camera.right
  const cx=panorama?46:wide===1?8*(Number(eastRoad)-Number(westRoad)):x, cz=panorama?-32:wide===1?(north+depotPlan.bottom)/2:z
  // Cut away foreground racks, including their stock, keeping the bases
  // visible so the driver can still see the physical limits of the aisle.
  for(const row of rows) {
    const distance=row.z-z
    const alpha=inside?1:1-THREE.MathUtils.smoothstep(distance,-1.1,.6)
    row.frame.visible=alpha>0
    if(row.alpha===alpha) continue
    row.alpha=alpha
    for(const surface of row.surfaces) {
      surface.opacity=alpha
      surface.transparent=surface.isMeshBasicMaterial===true || alpha<1
      surface.depthWrite=alpha===1
    }
  }
  for(const p of resting()) {
    const row=p.bay?.row || (p.tier && rows.find(r=>overlaps(r.bounds,footprint(p))))
    if(row) p.model.visible=row.alpha>.5
  }
  if(!film.contacts) for(const p of pallets) {
    const {position}=p.model
    const base=ground+(p!==cargo?tiers[p.tier]:0)
    p.shade.visible=p.model.visible && !p.outbound && !p.loose && position.y<base+.48
    if(!p.shade.visible) continue
    p.shade.position.set(position.x,base+.003,position.z)
    p.shade.rotation.z=-p.a
    p.shade.material.opacity=.94*(1-THREE.MathUtils.smoothstep(position.y-base,0,.48))
  }
  for(const d of baseExits) d.shell.visible=inside
  reliefDock.cutaway.visible=inside || !reliefDock.load
  manualDock.view(inside)
  westDock.view(inside)
  for(const mesh of outerCab) mesh.visible=!seated
  for(const mesh of standardSlides) mesh.visible=!seated
  workshop?.update(film.models==='6')
  for(const blade of tines) blade.material=graphics.active(seated?darkSteel:bladeFinish)
  for(const stripe of stripes) stripe.visible=seated
  interior.visible=seated
  hall.visible=inside
  cabMast.visible=seated && !workshop?.active
  forkCameraScreen.hidden=yard.current()==='tracteur' || !seated || !forkCameraEnabled || !partInventory('forkcam').has('forkcam')
  southWall.position.z=warehouseSouth()
  backHall.visible=inside
  northHall.visible=northExtension.visible
  annexHall.visible=annex.visible
  lightBeacon(seated)
  for(const light of [beam,lanModel?.beam]) if(light) {
    const enabled=immersive && film.fx.beacons && renderer.shadowMap.enabled
    // Garder le nombre de projecteurs à ombre stable. Three.js change les
    // programmes de tous les matériaux éclairés si castShadow suit la charge.
    light.castShadow=enabled
    light.shadow.autoUpdate=false
    light.shadow.needsUpdate=enabled && (!light.shadow.map || light.intensity>0)
    if(!enabled && light.shadow.map) {
      light.shadow.dispose()
      light.shadow.map=light.shadow.mapPass=null
    }
  }
  secondaryStats.rear=secondaryStats.shadows=0
  secondaryStats.forkCalls=secondaryStats.forkTriangles=secondaryStats.forkMs=0
  floorWork.draw(pedestrian)
  animateControls()
  walking.prepare(aspect,pedestrian)
  chargeVisual.draw()
  yard.draw(seated)
  // Les roues visibles et leur braquage ne sont en place qu'après le choix du modèle.
  contactBatch.update(film.contacts)
  if(renderProbe.active) renderProbe.enter('weather')
  cour.draw()
  if(renderProbe.active) renderProbe.enter('stock')
  if(seated || renderer.shadowMap.enabled) prepareSecondary()
  if(renderProbe.active) renderProbe.enter('scene')
  if(walking.active) {
    renderMainView(walking.camera)
  } else if(seated) renderDriver(aspect)
  else renderExterior(aspect,halfHeight,cx,cz)
  if(lanRole) drawLanTag(walking.active?walking.camera:seated?driver:camera)
  fleetVisuals.end()
  drawGuide()
  updateInspection()
  indicators()
  dirty=cabControls.moving || lanTrucks().some(e=>e.model?.controls.moving)
  if(renderProbe.active) renderProbe.enter('scene')
}
function renderExterior(aspect,halfHeight,cx,cz) {
  const rise=Math.min(1,lift/tiers[2])
  const atRack=(1-THREE.MathUtils.smoothstep(Math.abs(x),rowHalfWidth,rowHalfWidth+2.1))*
    Math.max(...rows.map(row=>1-THREE.MathUtils.smoothstep(Math.abs(row.z-z),2.6,5.1)))
  const framing=wide===1?1.95:Math.max(.65+rise*2.15+(truckPose?.y||0),2.1*atRack)
  camera.zoom=wide===1?1:1.26-.22*rise
  const focus=new THREE.Vector3(cx,framing,cz)
  const eye=new THREE.Vector3(8,16.35-(wide===1?0:8*atRack),16).normalize()
  // Look from the outer edge of either aisle, keeping the driver and
  // the processing line or semi-trailer visible during the transfer.
  if(wide===0) for(const d of exits) {
    if(!d.portal.visible) continue
    const nearDoor=1-THREE.MathUtils.smoothstep(Math.hypot(x-d.x,z-d.z),4.8,9)
    if(!nearDoor) continue
    const loading=THREE.MathUtils.smoothstep(Math.min(d.time,closedAt-d.time),0,1.35)
    const side=Math.sign(d.x)
    const weight=nearDoor*loading
    eye.lerp(new THREE.Vector3(side*.78,.84,1).normalize(),nearDoor).normalize()
    focus.z-=nearDoor*1.1
    focus.lerp(new THREE.Vector3(d.tunnel?d.x:sideWall,.85,d.tunnel?north+.25:d.z),weight)
    camera.zoom=THREE.MathUtils.lerp(camera.zoom,halfHeight/Math.max(6.6,6.6/aspect),weight)
  }
  placeCamera(focus,eye,aspect)
  drawTruckHalos(camera)
  renderMainView(camera)
}
const front=document.querySelector('#front')
const game=document.querySelector('main')
const menu=document.querySelector('#pause-menu')
const pauseMain=document.querySelector('#pause-main')
const pauseSettings=document.querySelector('#pause-settings')
const pauseOptions=document.querySelector('#pause-options')
const pausePaint=document.querySelector('#pause-paint')
const truckPaintPanel=document.querySelector('#truck-paint')
const pauseTrial=document.querySelector('#pause-trial-equipment')
const trialPanel=document.querySelector('#trial-equipment')
const trialList=document.querySelector('#trial-list')
const trialBatteryOption=document.querySelector('#trial-battery')
const mainSettings=document.querySelector('#settings')
const settingsControls=document.querySelector('#settings-controls')
const resume=document.querySelector('#resume')
const quit=document.querySelector('#quit')
const continueCareer=document.querySelector('#continue')
const forkOption=document.querySelector('#fork-option')
const detailOption=document.querySelector('input[value="detailed"]')
const graphicsKey='quai07.graphics'
const lightingOption=document.querySelector('#lighting-option')
const lightingKey='quai07.immersive'
let preferLighting=true
try {
  if(localStorage.getItem(graphicsKey)==='classic') document.querySelector('input[value="classic"]').checked=true
  preferLighting=localStorage.getItem(lightingKey)!=='off'
} catch {}
// Préférences propres au poste, indépendantes de la carrière et du LAN.
const film=(()=>{
  const dialog=document.querySelector('#film-dialog')
  const models=document.querySelector('#film-models')
  const quality=document.querySelector('#film-materials')
  const light=document.querySelector('#film-light')
  const tone=document.querySelector('#film-tone'),aa=document.querySelector('#film-aa')
  const glow=document.querySelector('#film-glow'),contact=document.querySelector('#film-contact')
  const shadows=document.querySelector('#shadow-option')
  const names=['Actuel','ACES','AgX']
  let split=false,hideHint
  const hint=document.querySelector('#film-hint')
  for(const option of aa.options)
    option.disabled=option.value!=='auto' && !lighting.levels.includes(Number(option.value))
  aa.options[0].textContent='Auto · '+(lighting.autoSamples?'×'+lighting.autoSamples:'sans')
  const preset=document.querySelector('#film-preset'),info=document.querySelector('#film-info')
  const controls=Object.keys(phase7.base).map(key=>[key,document.querySelector('#film-'+key)])
  for(const [id,title] of Object.entries(phase7.labels)) preset.add(new Option(title,id))
  let fx=phase7.preset('base'),previous=phase7.preset('all')
  function setFX(values) {
    fx=phase7.preset('base')
    for(const [key,input] of controls) {
      const v=values?.[key]
      if(input.type==='checkbox') input.checked=fx[key]=v===true
      else {
        if([...input.options].some(o=>o.value===String(v))) fx[key]=key==='steps'?Number(v):v
        input.value=fx[key]
      }
    }
    preset.value=Object.keys(phase7.labels).find(id=>{
      const standard=phase7.preset(id)
      return controls.every(([key])=>fx[key]===standard[key])
    }) || 'custom'
    if(preset.value!=='base') previous=fx
  }
  preset.onchange=()=>{setFX(phase7.preset(preset.value));compare(false);save()}
  for(const [key,input] of controls) input.onchange=()=>{
    setFX({...fx,[key]:input.type==='checkbox'?input.checked:input.value})
    compare(false)
    save()
  }
  const selectors=[document.querySelector('#graphics-profile'),document.querySelector('#film-profile')]
  const note=document.querySelector('#profile-note')
  let selected='ultra',personal=null
  const fields={models,light,materials:quality,tone,aa,glow}
  for(const select of selectors) {
    for(const [id,title] of Object.entries(qualityProfiles.labels)) select.add(new Option(title,id))
    select.onchange=()=>{
      const id=select.value
      if(id==='custom' && !personal) personal=snapshot()
      apply(id,id==='custom'?personal:qualityProfiles.preset(id))
      persist()
    }
  }
  function snapshot() {
    return {detailed:detailOption.checked,immersive:preferLighting,
      ...Object.fromEntries(Object.entries(fields).map(([name,input])=>[name,input.value])),
      contact:contact.checked,shadows:shadows.checked,fx:{...fx}}
  }
  function syncInfo() {
    for(const input of selectors) input.value=selected
    const text={
      ultra:'GTAO, éclairage localisé et tous les effets, y compris les ombres des gyrophares.',
      balanced:'SSAO, éclairage localisé et effets complets sauf les ombres des gyrophares.',
      eco:'Matériaux standard et éclairage uniforme. Les impacts et l’usure restent visibles.',
      custom:'Tes réglages sont conservés quand tu changes de profil. Tu peux modifier chaque option.'
    }
    const warnings=[]
    if(!lighting.supported) warnings.push('Rendu immersif indisponible sur ce PC.')
    if(models.options[1].disabled) warnings.push('Modèles GLB indisponibles, modèles d’origine actifs.')
    if(fx.beacons && !shadows.checked) warnings.push('Active les ombres dynamiques pour les gyrophares.')
    const wanted=selected==='custom'?personal?.aa:qualityProfiles.preset(selected).aa
    if(lightingOption.checked && wanted && wanted!=='auto' && wanted!==aa.value)
      warnings.push('MSAA ×'+wanted+' indisponible. '+(aa.value==='0'?'Anticrénelage désactivé.':'MSAA ×'+aa.value+' actif.'))
    note.textContent=text[selected]+(warnings.length?' '+warnings.join(' '):'')
    info.textContent='Ce groupe modifie uniquement les effets. Toute modification crée un réglage personnalisé.'
  }
  function sync() {
    models.disabled=quality.disabled=!detailOption.checked
    const off=!lightingOption.checked
    for(const input of [tone,aa,glow,light,preset,...controls.map(c=>c[1])]) input.disabled=off
    document.querySelector('#film-off').hidden=!off
    if(off) compare(false)
    syncInfo()
  }
  function apply(id,settings) {
    selected=id
    compare(false)
    document.querySelector('input[value="'+(settings.detailed?'detailed':'classic')+'"]').checked=true
    preferLighting=settings.immersive
    for(const [name,input] of Object.entries(fields)) input.value=settings[name]
    if(models.options[1].disabled) models.value='5'
    if(aa.value!=='auto') aa.value=String(qualityProfiles.samples(settings.aa,lighting))
    contact.checked=settings.contact
    renderer.shadowMap.enabled=shadows.checked=settings.shadows
    setFX(settings.fx)
    syncLightingOption()
    dirty=true
  }
  function persist() {
    if(benchmarkScene) return
    if(front.hidden) courPreparation.schedule()
    const settings=snapshot()
    try {
      localStorage.setItem('quai07.display',JSON.stringify({...settings,profile:selected,custom:personal}))
      localStorage.setItem(graphicsKey,settings.detailed?'detailed':'classic')
      localStorage.setItem(lightingKey,settings.immersive?'on':'off')
    } catch {}
  }
  function save() {
    renderer.shadowMap.enabled=shadows.checked
    selected='custom'
    personal=snapshot()
    syncLightingOption()
    dirty=true
    persist()
  }
  function load() {
    let pref
    if(!benchmarkScene) try {
      pref=JSON.parse(localStorage.getItem('quai07.display')||'null')
      if(pref?.profile==='custom' || qualityProfiles.fixed.includes(pref?.profile)) {
        selected=pref.profile
        if(pref.custom) personal=qualityProfiles.read(pref.custom)
        else if(selected==='custom') personal=qualityProfiles.read(pref)
      } else if(pref || !detailOption.checked || !preferLighting) {
        // Au premier lancement 7.2, garder le réglage de la 7.1 accessible
        // sans le réécrire. Le joueur peut le rappeler avec Personnalisé.
        personal=qualityProfiles.read({...pref,detailed:detailOption.checked,immersive:preferLighting})
      }
    } catch {}
    apply(selected,personal && selected==='custom'?personal:qualityProfiles.preset(selected))
  }
  function compare(active) {
    split=active
    document.querySelector('#film-strip').hidden=!split
    hint.hidden=true
    dirty=true
  }
  for(const input of [models,light,quality,tone,aa,glow,contact,shadows]) input.onchange=()=>{
    compare(false)
    save()
  }
  document.querySelector('#film-open').onclick=()=>{sync();dialog.showModal()}
  dialog.onkeydown=e=>e.stopPropagation()
  window.addEventListener('keydown',e=>{
    if(e.key==='F2' && !e.shiftKey) return
    if(e.altKey || !['F2','F3','F4','F5','F6','F7','F8'].includes(e.key) || e.repeat || !front.hidden || menu.open || tablet.open || dialog.open || benchmarkScene) return
    e.preventDefault()
    if(essaiReflets.measuring) return
    essaiReflets.stop()
    clearTimeout(hideHint)
    if(e.key==='F4' && detailOption.checked) {
      compare(false)
      if(workshop && !models.options[1].disabled) {
        models.value=models.value==='6'?'5':'6'
        save()
        hint.textContent='Modèles 3D · '+models.selectedOptions[0].textContent+'　 F4 changer'
      } else hint.textContent='Modèles GLB indisponibles · Modèles d’origine actifs'
    } else if(e.key==='F6' && detailOption.checked) {
      compare(false)
      quality.value=quality.value==='4'?'3':'4'
      save()
      hint.textContent='Matériaux · '+quality.selectedOptions[0].textContent+'　 F6 changer'
    } else if(!lighting.enabled) hint.textContent='Active Détaillé · PBR et Éclairage immersif dans les options.'
    else if(e.key==='F2' || e.key==='F3') {
      compare(false)
      if(e.key==='F2') {
        setFX({...fx,ao:({off:'ssao',ssao:'gtao',gtao:'off'})[fx.ao]})
        hint.textContent='Occlusion · '+document.querySelector('#film-ao').selectedOptions[0].textContent+'　 Maj + F2 changer'
      } else {
        setFX(preset.value==='base'?previous:phase7.base)
        hint.textContent='Effets · '+preset.selectedOptions[0].textContent+'　 F3 comparer'
      }
      save()
    } else if(e.key==='F5') {
      compare(false)
      light.value=light.value==='5'?'4':'5'
      save()
      hint.textContent='Éclairage · '+light.selectedOptions[0].textContent+'　 F5 changer'
    } else if(e.key==='F7') return compare(!split)
    else {
      compare(false)
      tone.selectedIndex=(tone.selectedIndex+1)%names.length
      save()
      hint.textContent='Rendu mémorisé · '+tone.value+'　 F7 comparer　 F8 suivant'
    }
    hint.hidden=false
    hideHint=setTimeout(()=>hint.hidden=true,3200)
  })
  return {
    sync,compare,dialog,names,load,save,
    get profile(){return selected},
    get custom(){return personal && qualityProfiles.read(personal)},
    get fx(){return fx},
    get models(){return models.value},
    get light(){return light.value},
    get materials(){return quality.value},
    get contacts(){return contact.checked},
    get mode(){return split?3:tone.selectedIndex},
    get name(){return tone.value},
    get samples(){return aa.value==='auto'?lighting.autoSamples:Number(aa.value)},
    get glow(){return Number(glow.value)},
    test(index,samples,materials,phase,version,profile='base') {
      if(!benchmarkScene) return
      if(typeof profile==='object') return apply(profile.id,profile.settings)
      setFX(phase7.preset(profile))
      models.value=version
      light.value=phase
      quality.value=materials
      tone.selectedIndex=index
      aa.value=String(samples)
      glow.value='1'
      contact.checked=true
    }
  }
})()
function syncLightingOption() {
  lightingOption.disabled=!detailOption.checked || !lighting.supported
  lightingOption.checked=!lightingOption.disabled && preferLighting
  film.sync()
  const label=document.querySelector('#lighting-label')
  if(!lighting.supported) {
    label.firstChild.textContent='Éclairage immersif indisponible '
    label.title='Ce rendu demande WebGL 2 et les textures HDR.'
  } else label.title=detailOption.checked?'Halos lumineux, reflets sur le béton et faisceaux dans l’air':'Disponible avec Détaillé · PBR'
}
film.load()
workshop?.ready.then(()=>film.sync())
lightingOption.onchange=()=>{
  preferLighting=lightingOption.checked
  film.save()
}
for(const option of document.querySelectorAll('input[name="graphics"]')) option.onchange=film.save
const sensitivity=document.querySelector('#sensitivity')
let animationFrame
let suspended=null
let screenId='choices'
let lastChoice='career'

// Measured beat offsets and overlap lengths, in seconds, for the supplied mixes.
// Blend the opening into the tail once. The native audio loop then jumps to
// the very next opening sample, independently of the rendering frame rate.
const musicLoops={
  menu:{period:143.68,overlap:1.85},
  jeu:{period:192.27,overlap:1.60},
  bilan:{period:147.42,overlap:2.16},
  pause:{period:40,overlap:1.9}
}
function prepareLoop(buffer,{period,overlap}) {
  const offset=Math.round(period*buffer.sampleRate)
  const length=Math.round(overlap*buffer.sampleRate)
  if(offset+length>buffer.length) throw Error('Piste musicale incomplète')
  for(let channel=0;channel<buffer.numberOfChannels;channel++) {
    const samples=buffer.getChannelData(channel)
    for(let i=0;i<length;i++) {
      const angle=Math.PI*.5*i/(length-1)
      samples[offset+i]=samples[offset+i]*Math.cos(angle)+samples[i]*Math.sin(angle)
    }
  }
  return {buffer,start:length/buffer.sampleRate,end:(offset+length)/buffer.sampleRate}
}

// The standalone HTML already contains the MP3 bytes. Reading them directly
// works even in offline viewers that forbid fetch() for data: URLs.
async function musicBytes(url) {
  let bytes
  if(url.startsWith('data:audio/mpeg;base64,')) {
    const binary=atob(url.slice(url.indexOf(',')+1))
    bytes=new Uint8Array(binary.length)
    for(let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i)
  } else {
    const response=await fetch(url)
    if(!response.ok) throw Error('Piste indisponible')
    bytes=new Uint8Array(await response.arrayBuffer())
  }
  // Skip the ID3 cover art for decoders expecting an MPEG frame first.
  if(bytes[0]===73 && bytes[1]===68 && bytes[2]===51) {
    const size=bytes.slice(6,10).reduce((n,b)=>128*n+b,0)
    if(bytes[size+10]===255) return bytes.buffer.slice(size+10)
  }
  return bytes.buffer
}

function fadeDuration(current,next) {
  if(current==='pause' || next==='pause') return .55
  return current?2.8:1.2
}
// A native player also works for local MP3s when Web Audio cannot read them.
// A second playback head overlaps the tail using the same musical beat marks.
function nativeMusic(files,level,showAction) {
  const tracks=new Map()
  let target,current,timer
  function player(name) {
    const audio=new Audio(files[name])
    audio.loop=true
    audio.volume=0
    return audio
  }
  function tick() {
    const now=performance.now()
    for(const [name,track] of tracks) {
      if(track.pending) continue
      const t=Math.min(1,(now-track.time)/track.duration)
      const out=track.from*Math.cos(t*Math.PI/2)
      track.gain=name===current?Math.hypot(out,Math.sin(t*Math.PI/2)):out
      if(name!==current && t===1) {
        track.audio.pause()
        track.next?.pause()
        if(name==='jeu' && current==='pause') {
          // Reprendre au même endroit, même pendant le raccord de deux boucles.
          if(track.next?.currentTime>0) track.audio=track.next
          track.next=null
          track.starting=false
          track.pending=true
          track.parked=true
        } else tracks.delete(name)
        continue
      }
      const {period,overlap}=musicLoops[name]
      const position=track.audio.currentTime
      if(position>=period-1 && !track.next) track.next=player(name)
      if(position<period-1) track.starting=false
      if(position>=period && track.next?.paused && !track.starting) {
        track.starting=true
        track.next.play().catch(()=>{}) // Native looping still covers a denied overlap.
      }
      const volume=level()*track.gain
      if(track.next && !track.next.paused && track.next.currentTime>0) {
        const blend=Math.min(1,track.next.currentTime/overlap)
        track.next.volume=volume*Math.sin(blend*Math.PI/2)
        track.audio.volume=volume*Math.cos(blend*Math.PI/2)
        if(blend===1) {
          track.audio.pause()
          track.audio=track.next
          track.next=null
          track.starting=false
        }
      } else track.audio.volume=volume
    }
  }
  async function play(name) {
    target=name
    const parked=tracks.get('jeu')
    if(parked?.parked) {
      if(name==='jeu') parked.pending=parked.parked=false
      else if(name!=='pause') tracks.delete('jeu')
    }
    if(!level() || tracks.get(name)?.pending) return
    if(current===name && !tracks.get(name)?.audio.paused) return showAction('')
    const track=tracks.get(name) || {audio:player(name),gain:0,from:0,time:0,duration:1}
    track.pending=true
    tracks.set(name,track)
    try {
      await track.audio.play()
    } catch(error) {
      tracks.delete(name)
      if(target===name) showAction(error.name==='NotAllowedError'?'Activer la musique':'Réessayer la musique')
      return
    }
    track.pending=false
    if(target!==name) {
      track.audio.pause()
      tracks.delete(name)
      return
    }
    const now=performance.now()
    for(const voice of tracks.values()) {
      voice.from=voice.gain
      voice.time=now
      voice.duration=1000*fadeDuration(current,name)
    }
    current=name
    showAction('')
    timer??=setInterval(tick,25)
  }
  return play
}

function setupMusic() {
  const slider=document.querySelector('#music-volume')
  const muted=document.querySelector('#music-muted')
  const label=document.querySelector('#music-percent')
  const files=document.querySelector('#soundtrack').dataset
  const key='quai07.music'
  try {
    const pref=JSON.parse(localStorage.getItem(key))
    if(Number.isInteger(pref?.volume) && pref.volume>=0 && pref.volume<=100) slider.value=pref.volume
    muted.checked=pref?.muted===true
  } catch {}
  const action=document.querySelector('#music-action')
  let context,master,wanted,playing,fallback,retryTimer
  function showAction(text) {
    action.textContent=level()?text:'Réactiver la musique'
    action.hidden=!action.textContent
  }
  const loading=new Set(),voices=new Map()
  // Keep headroom for two overlapping mixes, even at full volume.
  let speaking=false
  const level=()=>muted.checked?0:.65*slider.valueAsNumber/100*(speaking?.3:1)
  select.dialogue=active=>{
    speaking=active
    master?.gain.setTargetAtTime(level(),context.currentTime,active?.04:.18)
  }
  function adjust() {
    label.textContent=slider.value+' %'
    if(master) master.gain.setTargetAtTime(level(),context.currentTime,.018)
    showAction(playing || fallback?'':'Activer la musique')
  }
  function saveVolume() {
    adjust()
    try {
      localStorage.setItem(key,JSON.stringify({volume:slider.valueAsNumber,muted:muted.checked}))
    } catch {}
    if(level()) unlock()
  }
  slider.oninput=saveVolume
  muted.onchange=saveVolume
  adjust()

  async function load(name) {
    const audio=await context.decodeAudioData(await musicBytes(files[name]))
    return prepareLoop(audio,musicLoops[name])
  }
  let interrupted
  function start(name,loop,offset=0) {
    const source=context.createBufferSource(),mix=context.createGain()
    source.buffer=loop.buffer
    source.loopStart=loop.start
    source.loopEnd=loop.end
    source.loop=true
    mix.gain.value=0
    source.connect(mix).connect(master)
    const started=context.currentTime
    source.start(started,offset)
    voices.set(name,{source,mix,started:started-offset})
  }
  function fadeTo(name) {
    const now=context.currentTime,seconds=fadeDuration(playing,name)
    playing=name
    for(const [id,voice] of voices) {
      // Retarget a fade already in progress without jumping back to full volume.
      clearTimeout(voice.release)
      const gain=voice.mix.gain,from=gain.value
      gain.cancelScheduledValues(now)
      gain.setValueAtTime(from,now)
      for(let i=1;i<=64;i++) {
        const t=i/64,angle=t*Math.PI/2
        const out=from*Math.cos(angle)
        const value=id===name?Math.hypot(out,Math.sin(angle)):out
        gain.linearRampToValueAtTime(i===64?Number(id===name):value,now+seconds*t)
      }
      // Only cleanup uses a timer. Never cut a fade short if audio was suspended.
      if(id!==name) voice.release=setTimeout(function release() {
        const remaining=now+seconds-context.currentTime
        if(remaining>0 && context.state!=='closed') {
          voice.release=setTimeout(release,remaining*1000+100)
          return
        }
        // La pause conserve la position et le morceau déjà décodé.
        if(id==='jeu' && playing==='pause') {
          const {buffer,loopStart:start,loopEnd:end}=voice.source
          const at=context.currentTime-voice.started
          interrupted={buffer,start,end,offset:at<end?at:start+(at-start)%(end-start)}
        }
        voice.source.stop()
        voice.mix.disconnect()
        voices.delete(id)
      },seconds*1000+100)
    }
  }
  function useNative() {
    if(!fallback) {
      clearTimeout(retryTimer)
      if(context) {
        context.onstatechange=null
        for(const voice of voices.values()) {
          clearTimeout(voice.release)
          voice.source.stop()
        }
        voices.clear()
        context.close().catch(()=>{})
        master=null
      }
      fallback=nativeMusic(files,level,showAction)
    }
    fallback(wanted)
  }
  async function select(name) {
    wanted=name
    if(name!=='pause' && name!=='jeu') interrupted=null
    if(!level()) return
    if(fallback || !context || (location.protocol==='file:' && !files[name].startsWith('data:'))) return useNative()
    if(context.state!=='running') return showAction('Activer la musique')
    clearTimeout(retryTimer)
    retryTimer=null
    if(playing===name) return showAction('')
    if(loading.has(name)) return
    if(name==='jeu' && interrupted) {
      start(name,interrupted,interrupted.offset)
      interrupted=null
    }
    if(!voices.has(name)) {
      // Leave the current music playing while the next file decodes.
      loading.add(name)
      try {
        const loop=await load(name)
        if(wanted!==name || fallback) return
        start(name,loop)
      } catch(error) {
        if(wanted===name && !fallback) useNative()
        return
      } finally {
        loading.delete(name)
      }
    }
    fadeTo(name)
    showAction('')
  }
  function unlock() {
    if(!level() || !wanted) return
    if(fallback || !context || context.state==='running') return select(wanted)
    // Some browsers leave resume() pending instead of rejecting it.
    if(!retryTimer) retryTimer=setTimeout(()=>{
      if(context.state!=='running') useNative()
    },1800)
    context.resume().then(()=>select(wanted),useNative)
  }
  action.onclick=()=>{
    muted.checked=false
    if(!slider.valueAsNumber) slider.value=45
    saveVolume()
  }
  try {
    const Engine=window.AudioContext || window.webkitAudioContext
    context=new Engine()
    master=context.createGain()
    master.gain.value=level()
    master.connect(context.destination)
    context.onstatechange=()=>{if(wanted) select(wanted)}
  } catch { context=null }
  for(const event of ['pointerdown','keydown','touchend','click']) {
    window.addEventListener(event,e=>{
      if(e.target===action || !e.isTrusted) return
      if(!action.hidden || (!fallback && context?.state!=='running')) unlock()
    },{capture:true,passive:true})
  }
  return select
}
const playMusic=serverOnly?()=>{}:setupMusic()

// One game minute lasts 1.2 real seconds. Only the active career owns a clock.
// A change of timetable starts at a day boundary. Orders already issued
// keep their original code, references, deadlines and rates, even in the queue.
const minuteMs=1200
const closing=600*minuteMs
const clockOutStart=closing-30*minuteMs
const legacyPlan={
  size:3,perArrival:3,times:[60*minuteMs,300*minuteMs],
  orders:[{...destinations[0],rate:50},{...destinations[1],rate:180,priority:true}]
}
const clients=[
  {...destinations[0],due:'10:30',rate:50},
  {...destinations[0],client:'Papeterie Dumas',goods:'Papeterie',dock:'E02',due:'12:30',rate:50},
  {...destinations[1],due:'14:30',rate:180,priority:true},
  {...destinations[0],client:'Studio Rivage',goods:'Imprimés',due:'16:30',rate:50},
  {...destinations[0],client:'Maison Lenoir',goods:'Textiles',dock:'E02',due:'18:00',rate:50}
]
const euros=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0})
const products=[
  {sku:'FO',color:'#ffad42',price:20},
  {sku:'PA',color:'#64caff',price:15},
  {sku:'IN',color:'#be97ff',price:60},
  {sku:'IM',color:'#ff87b5',price:25},
  {sku:'TE',color:'#57dda2',price:30}
].map((p,i)=>{
  const {goods,value,fragility}=clients[i]
  return {...p,goods,value,fragility}
})
// Keep the first five product indices stable for the purchase ledger.
const heavyAppliance={
  sku:'EL',goods:'Électroménager',color:'#f5d365',price:45,rate:120,
  client:'Centrale Ménager',dock:'E02',value:3000,fragility:'Standard',mass:1300,
  handling:'Charge lourde · Freiner plus tôt'
}
const glassware={
  sku:'VE',goods:'Verrerie',color:'#a9e3eb',price:90,rate:250,
  client:'Verrerie du Canal',dock:'E01',value:6500,fragility:'Très élevée',mass:740,
  handling:'Fragile · Éviter les chocs et garder les fourches basses',glass:true
}
products.push(heavyAppliance,glassware,...freight.list,freight.block)
const productFor=bill=>bill && products.find(p=>p.goods===bill.goods)
// Previously each client had one fixed two-load slot and deadline per day.
const hourlyPlan={
  size:2,perArrival:1,times:Array.from({length:10},(_,i)=>(5+i*60)*minuteMs),orders:clients
}
// Fixed arrivals are retained to reconstruct lots from older saves.
const receipts=[
  [4,34,72,109,155,183,224,262,294,338,375,420,451,497,529,578],
  [9,51,80,124,159,201,232,275,303,346,379,424,455,489,534,571],
  [6,41,87,117,148,191,229,257,300,340,371,412,447,492,525,569],
  [12,45,79,118,154,193,237,268,309,346,389,416,461,496,542,575]
]
const owners=[
  [0,1,2,0,3,2,1,4,3,2,0,4,1,2,4,3],
  [3,0,4,2,1,0,2,4,1,3,2,4,3,1,0,2],
  [1,2,3,4,0,2,1,3,4,0,2,3,1,4,2,0],
  [2,3,1,4,2,0,4,1,3,2,0,3,2,1,0,4]
]
// The original minute and deadline columns remain for historical payments.
// Current orders use the customer and quantity, with dailyTerms below.
const calls=[
  [[95,0,1,430],[145,1,1,285],[214,2,1,465],[282,3,1,560],[490,2,1,735]],
  [[23,3,2,295],[72,2,2,395],[163,0,2,325],[240,1,3,560],[375,3,1,715],[448,2,1,800]],
  [[17,1,3,380],[63,0,2,275],[131,2,2,455],[241,3,3,575],[324,2,2,730],[438,0,1,845]],
  [[35,4,3,340],[86,2,2,265],[154,3,3,510],[238,0,3,450],[330,1,3,755],[465,2,2,810]],
  [[15,0,3,415],[93,1,3,300],[178,2,1,435],[282,3,3,560],[357,4,3,782],[490,2,3,735]],
  [[23,3,3,295],[72,2,2,395],[163,0,3,325],[240,1,3,560],[375,4,3,715],[448,2,2,800]],
  [[17,1,3,380],[63,0,3,275],[131,2,2,455],[241,3,3,575],[324,2,2,730],[438,4,3,845]]
]
const stockPlans=calls.map((orders,i)=>({
  times:receipts[i%4].map(t=>t*minuteMs),owners:owners[i%4],perArrival:1,orders,
  events:[...receipts[i%4],...orders.map(([at])=>at)].sort((a,b)=>a-b).map(t=>t*minuteMs)
}))
const operatingEvents=[
  {id:'urgent',title:'Commande urgente',at:190,until:275,
    description:'Une palette de papeterie demandée au pied levé. Préparez-la pour E02.'},
  {id:'truckDelay',title:'Traitement retardé',at:100,until:190,dock:'E02',
    description:'Le tapis E02 accepte les dépôts. Les palettes attendent la reprise du traitement.'},
  {id:'cancel',title:'Commande annulée',at:145,until:145,
    description:'La dernière commande du jour est annulée. Les palettes achetées restent en réserve.'},
  {id:'pumpFault',title:'Pression hydraulique réduite',at:195,until:255,
    description:'La pompe lève plus lentement pendant l’intervention de maintenance.'},
  {id:'outage',title:'Coupure électrique',at:270,until:315,
    description:'Les portes, les tapis, la recharge et la pompe à gazole sont à l’arrêt. Les véhicules peuvent rouler sur leur réserve.'},
  {id:'damaged',title:'Arrivage endommagé',at:0,until:600,
    description:'Les sangles du premier colis réceptionné sont fragilisées. Manœuvrez avec précaution.'},
  {id:'inspection',title:'Contrôle de sécurité',at:65,until:125,dock:'E01',
    description:'Le quai E01 est inspecté. Les palettes déposées attendent la libération du quai.'}
]
function operationsStart(s) {
  return Math.max(s.operationsDay ?? Infinity,s.stockDay+6)
}
function operationsEvent(day,s=shift) {
  if(s.paliers || day>=planning.start(s)) return planning.event(day,s)
  const offset=day-operationsStart(s)
  return offset>=0?operatingEvents[offset%operatingEvents.length]:null
}
function activeEvent(id) {
  if(benchmarkScene && id==='outage') return essaiReflets.outage
  const local=interventions.event(id)
  if(local!==undefined) return local
  if(!careerMode) return false
  const event=operationsEvent(shift.day)
  return event?.id===id && shift.elapsed>=event.at*minuteMs && shift.elapsed<event.until*minuteMs
}
function dockWaiting(dock) {
  if(!careerMode) return false
  const event=operationsEvent(shift.day)
  return activeEvent('outage') || (event?.dock===dock.id && activeEvent(event.id))
}
function eventDescription(day) {
  const event=operationsEvent(day)
  if(!event) return ''
  if(event.id==='urgent' || event.id==='cancel')
    return `<section class="operations-note"><strong>${event.title}</strong><p>${event.description}</p></section>`
  const past=day<shift.day || (day===shift.day && shift.elapsed>=event.until*minuteMs)
  const time=clockLabel(event.at*minuteMs)
  const end=clockLabel(event.until*minuteMs)
  const receipt=day===shift.day && shift.damagedReceipt
  return `<section class="operations-note"><strong>${event.title}</strong>
    <small>${interventions.repaired(event.id,day)?'Réparé · ':past?'Signalé · ':''}${time}${end!==time?'–'+end:''}</small>
    <p>${event.description}${receipt?' Référence · Q'+String(receipt).padStart(3,'0')+'.':''}</p></section>`
}
const contractCycle=4
const contractOffers=[
  {slot:0,client:'Relais Sillage',sku:'FO',rating:300,size:2,at:165,deadline:390,dock:'E01',rate:85},
  {slot:1,client:'Atelier Ferrand',sku:'EL',rating:340,size:2,at:205,deadline:490,dock:'E02',rate:155},
  {slot:2,client:'Galerie Vermeil',sku:'VE',rating:385,size:1,at:255,deadline:530,dock:'E01',rate:305},
  {slot:3,client:'Bureau Orme',sku:'PA',rating:320,size:1,at:115,deadline:335,dock:'E02',rate:80},
  {slot:4,client:'Maison Aubépine',sku:'TE',rating:420,size:3,at:225,deadline:475,dock:'E01',rate:125}
]
const specialOrderSlots=contractOffers.length+1
function contractDock(offer,day,s=shift) {
  return day>=(s.campaignDockDay ?? Infinity) && [2,4].includes(offer.slot)?'E03':offer.dock
}
// Read the old schedules only to reconstruct pre-migration accounts. A
// request now belongs to one day, including contracts and optional jobs.
function dailyTerms(order,s) {
  if(order?.dueDay>=s.dailyOrdersFrom) {
    order.arrival=0
    order.dueDay=Math.max(s.dailyOrdersFrom,order.day)
    order.due='18:00'
  }
  return order
}
function specialOrderInfo(index,s) {
  const offset=-index-1,slot=offset%specialOrderSlots
  const day=Math.floor(offset/specialOrderSlots)+1
  const offer=contractOffers[slot]
  if(!offer) {
    const event=operationsEvent(day,s)
    if(event?.id!=='urgent') return null
    return dailyTerms({...clients[1],client:'Papeterie Dumas · Urgence',index,code:'U-'+day,day,size:1,rate:110,
      arrival:event.at*minuteMs,dueDay:day,due:clockLabel(event.until*minuteMs)},s)
  }
  const agreement=s.contracts?.find(c=>c.slot===offer.slot && c.accepted)
  if(!agreement || day<=agreement.day || (day-agreement.day-1)%contractCycle!==0) return null
  return dailyTerms({...products.find(product=>product.sku===offer.sku),...offer,index,day,
    dock:contractDock(offer,day,s),
    code:`C${offer.slot+1}-${day}`,arrival:offer.at*minuteMs,dueDay:day,due:clockLabel(offer.deadline*minuteMs)},s)
}
function specialOrders(day,s) {
  if(!s.contracts?.length && operationsEvent(day,s)?.id!=='urgent') return []
  return Array.from({length:specialOrderSlots},(_,slot)=>
    specialOrderInfo(-((day-1)*specialOrderSlots+slot+1),s)).filter(Boolean)
}
const warmupDays=3
const stockPlan=offset=>stockPlans[offset<warmupDays?offset:warmupDays+(offset-warmupDays)%receipts.length]
const transit=10*minuteMs
function arrivalOf({day,elapsed}) {
  const at=elapsed+transit
  return at>closing?{day:day+1,arrival:at-closing}:{day,arrival:at}
}
// One scheduled entry per unit, even if a single basket fills both conveyors.
// Cache only derived data. The purchase ledger is the single source of truth.
const schedules=new WeakMap()
function dayPlan(day,s=shift) {
  if(!s.stockDay || day<s.stockDay) return day>=s.flowDay?hourlyPlan:legacyPlan
  const plan=stockPlan(day-s.stockDay)
  if(!s.supply) return plan
  let cache=schedules.get(s.supply)
  if(!cache) schedules.set(s.supply,cache=new Map())
  if(s===shift && s.paliers && day===s.day+1 && cache.has(day) &&
      cache.get(day).orders!==planning.day(day,s)?.orders) cache.delete(day)
  if(!cache.has(day)) {
    const times=[]
    for(const lot of s.supply.lots) {
      const eta=arrivalOf(lot)
      if(eta.day===day) for(let i=0;i<lot.qty;i++) times.push(eta.arrival)
    }
    const info=planning.day(day,s)
    if(info?.group && day>s.day)
      for(let i=0;i<info.group.qty;i++) times.push(transit)
    const orders=info?.orders || plan.orders
    const event=operationsEvent(day,s)
    const notices=event && !['urgent','cancel'].includes(event.id)?[event.at*minuteMs,event.until*minuteMs]:[]
    const events=[...times,...notices].sort((a,b)=>a-b)
    cache.set(day,{...plan,orders,times,events})
  }
  return cache.get(day)
}
const dailyLoads=plan=>plan.times.length*plan.perArrival
const newShift=(day=1,pending=0,flowDay=1,stockDay=1,supply={base:0,lots:[]},freightDay=stockDay+4)=>
  ({day,elapsed:0,onDuty:false,dailyOrdersFrom:1,pending,flowDay,stockDay,supply,freightDay,contracts:[],energy:100,operationsDay:stockDay+6,damagedReceipt:null})
let shift=newShift()
function beforeDay(day,s=shift) {
  const oldDays=Math.min(day-1,(s.flowDay??day)-1)
  const stockDays=Math.max(0,day-(s.stockDay??day))
  const days=day-1-oldDays-stockDays
  return {
    loads:oldDays*dailyLoads(legacyPlan)+days*dailyLoads(hourlyPlan)+stockDays*dailyLoads(stockPlans[0]),
    orders:oldDays*legacyPlan.orders.length+days*hourlyPlan.orders.length+
      (stockDays?calls[0].length+(stockDays-1)*calls[1].length:0)
  }
}
function releasedCount(s) {
  // Purchase times are chronological and lot numbers contiguous, including
  // a purchase whose ten-minute trip crosses the closing time.
  const {lots,base}=s.supply
  let lo=0,hi=lots.length
  while(lo<hi) {
    const mid=Math.floor((lo+hi)/2)
    const eta=arrivalOf(lots[mid])
    if(eta.day>s.day || (eta.day===s.day && eta.arrival>s.elapsed)) hi=mid
    else lo=mid+1
  }
  return lo?lots[lo-1].first+lots[lo-1].qty-1:base
}
function issuedCount(s) {
  if(s.supply && s.day>=s.stockDay) return releasedCount(s)-s.pending+importStock.received(s)
  const plan=dayPlan(s.day,s)
  return beforeDay(s.day,s).loads+plan.times.filter(at=>at<=s.elapsed).length*plan.perArrival-s.pending
}
// Reservations survive model reuse, overnight loads and a change of mode.
// Store only the matching. All times and rates come from the calendars.
const reservations=new Map(),assigned=new Map()
function receiptFor(n,s=shift) {
  if(!s.stockDay) return null
  if(s.imports) {
    // Une dépose en cour attribue ses propres références, sans modifier
    // les heures ni les quantités des lots commandés aux deux convoyeurs.
    const arrival=importStock.receipt(n,s)
    if(typeof arrival!=='number') return arrival
    n=arrival
  }
  const offset=n-beforeDay(s.stockDay,s).loads-1
  if(offset<0) return null
  if(s.supply && n>s.supply.base) {
    // Lots are ordered, contiguous ranges. Long careers have thousands.
    const lots=s.supply.lots
    let lo=0,hi=lots.length
    while(lo<hi) {
      const mid=Math.floor((lo+hi)/2)
      if(lots[mid].first<=n) lo=mid+1
      else hi=mid
    }
    const lot=lots[lo-1]
    if(!lot || n>=lot.first+lot.qty) return null
    const {goods,value,fragility}=products[lot.product]
    return {owner:lot.product,client:null,goods,value,fragility,...arrivalOf(lot),dock:null,due:null}
  }
  const count=dailyLoads(stockPlans[0])
  const day=s.stockDay+Math.floor(offset/count)
  const slot=offset%count
  const plan=stockPlan(day-s.stockDay)
  const owner=plan.owners[slot]
  const {goods,value,fragility}=products[owner]
  return {owner,client:null,goods,value,fragility,day,arrival:plan.times[slot],dock:null,due:null}
}
function orderIndex(n,s=shift,links=assigned) {
  if(s.stockDay && n>beforeDay(s.stockDay,s).loads) return links.get(n)
  const start=beforeDay(s.flowDay??s.day+1,s)
  if(n<=start.loads) return Math.floor((n-1)/legacyPlan.size)
  return start.orders+Math.floor((n-1-start.loads)/hourlyPlan.size)
}
function orderInfo(index,s=shift) {
  if(index<0) return specialOrderInfo(index,s)
  const code=String(41+index).padStart(4,'0')
  const base=s.stockDay && beforeDay(s.stockDay,s).orders
  if(s.stockDay && index>=base) {
    const offset=index-base
    const day=s.stockDay+(offset<calls[0].length?0:1+Math.floor((offset-calls[0].length)/calls[1].length))
    const slot=index-beforeDay(day,s).orders
    const info=planning.day(day,s)
    if(info) {
      if(slot>=info.orders.length || handling.replaced(day,slot,s)) return {index,day,cancelled:true}
      const [at,owner,size,deadline]=info.orders[slot]
      const client=clients[owner] || products[owner]
      const cancelled=slot===info.orders.length-1 && operationsEvent(day,s)?.id==='cancel'
      const order={...client,index,code,day,size,cancelled,arrival:at*minuteMs,
        dueDay:day+Number(deadline>600),due:clockLabel(deadline>600?(deadline-600)*minuteMs:deadline*minuteMs)}
      return dailyTerms(freight.substitute(planning.decorate(info,slot,order,s),slot,s),s)
    }
    const [at,owner,size,deadline]=stockPlan(day-s.stockDay).orders[slot]
    const freightOffset=day-Math.max(s.freightDay ?? Infinity,s.stockDay+4)
    // Keep references stable by replacing one ordinary
    // order on each of the first two days of the cycle.
    const extra=slot===0 && freightOffset>=0 ? [heavyAppliance,glassware][freightOffset%4] : null
    const client=extra || clients[owner]
    const cancelled=operationsEvent(day,s)?.id==='cancel' && slot===stockPlan(day-s.stockDay).orders.length-1
    return dailyTerms({...client,index,code,day,size,cancelled,arrival:at*minuteMs,
      dueDay:day+Number(deadline>600),due:clockLabel((deadline>600?deadline-600:deadline)*minuteMs)},s)
  }
  const start=beforeDay(s.flowDay??s.day+1,s)
  const old=index<start.orders
  const plan=old?legacyPlan:hourlyPlan
  const offset=old?index:index-start.orders
  const slot=offset%plan.orders.length
  const day=(old?1:s.flowDay)+Math.floor(offset/plan.orders.length)
  const first=(old?0:start.loads)+offset*plan.size+1
  const at=slot*plan.size/plan.perArrival
  return {...plan.orders[slot],index,code,day,first,size:plan.size,
    arrival:plan.times[at],ready:plan.times[at+plan.size/plan.perArrival-1]}
}
function orderFor(n,s=shift,links=assigned) {
  const index=orderIndex(n,s,links)
  return index===undefined?receiptFor(n,s):orderInfo(index,s)
}
function ordersOn(day,s=shift) {
  const first=beforeDay(day,s).orders
  const ordinary=dayPlan(day,s).orders.map((_,i)=>orderInfo(first+i,s))
  return ordinary.filter(o=>!o.cancelled).concat(specialOrders(day,s)).sort((a,b)=>a.arrival-b.arrival)
}
// Keep the full attribution for invoices, even after a replacement.
function orderHistory(order) {
  return order.dueDay?reservations.get(order.index) || []:
    Array.from({length:order.size},(_,i)=>order.first+i)
}
function orderRefs(order) {
  const refs=orderHistory(order)
  if(!order.dueDay) return refs
  return refs.filter(n=>!outcomes.has(n) || outcomes.get(n).dock===order.dock)
}
function stockItems() {
  return pallets.filter(p=>p.active && !p.lost && !p.loose?.broken && !p.lanBroken && !p.shipped && p.bill?.received)
}
function openDailyOrders() {
  if(shift.dailyOrdersFrom===undefined) {
    shift.dailyOrdersFrom=shift.day
    // A resumed timed save may already have entries at today's old rates.
    if(shift.elapsed>0) shift.timedThrough=shift.elapsed
    for(const p of pallets) {
      if(!p.bill?.received || !p.bill.code) continue
      const {due,dueDay}=orderFor(p.bill.number)
      p.bill={...p.bill,due,dueDay}
    }
  }
  if(shift.day<shift.stockDay) return
  for(const order of ordersOn(shift.day))
    if(!reservations.has(order.index)) reservations.set(order.index,[])
  reserveStock()
}
// A change of mission can reassign unused stock, never rewrite a payment,
// a broken-load history or a pallet already moving on a departure conveyor.
function canReplaceOrder(day,slot) {
  if(day!==shift.day) return day===shift.day+1
  const refs=reservations.get(beforeDay(day).orders+slot)
  return !refs || refs.every(n=>!outcomes.has(n) && pallets.some(p=>
    p.bill?.number===n && p.active && !p.destination && !p.outbound && !p.fall && !p.lost))
}
function replaceDailyOrder(day,slot,remove=false) {
  if(day!==shift.day) return
  const index=beforeDay(day).orders+slot
  const refs=reservations.get(index) || []
  for(const n of refs) {
    assigned.delete(n)
    const p=pallets.find(item=>item.bill?.number===n)
    p.sorted=false
    assignShipment(p,shipment(n,p.mass,true))
  }
  if(remove) reservations.delete(index)
  else reservations.set(index,[])
  reserveStock()
  if(lanRole==='host') notifyLanBusiness(true)
}
function reserveStock() {
  const available=stockItems().filter(p=>!outcomes.has(p.bill.number) && !p.bill.code && !p.outbound && !p.destination)
    .sort((a,b)=>a.bill.number-b.bill.number)
  if(!available.length) return
  for(const [index,refs] of reservations) {
    const order=orderInfo(index)
    let needed=order.size-orderRefs(order).length
    if(needed<=0) continue
    for(const p of available) {
      if(p.bill.code || p.bill.goods!==order.goods) continue
      const n=p.bill.number
      refs.push(n)
      assigned.set(n,index)
      p.sorted=p.stored || (p!==cargo && !!p.bay)
      assignShipment(p,{...p.bill,client:order.client,day:order.day,dueDay:order.dueDay,due:order.due,dock:order.dock,code:order.code})
      if(selected===p) selected=null
      if(lanRole==='host') notifyLanBusiness()
      if(--needed===0) break
    }
  }
}
const sortingBonus=25
const clockPanel=document.querySelector('#shift')
const clockTime=document.querySelector('#clock')
function nextEvent() {
  const plan=dayPlan(shift.day)
  return (plan.events || plan.times).find(at=>at>shift.elapsed) ?? closing
}
function clockLabel(ms) {
  const minutes=8*60+Math.floor(ms/minuteMs)
  const pad=n=>String(n).padStart(2,'0')
  return pad(Math.floor(minutes/60))+':'+pad(minutes%60)
}
function truckBusy(load,speed,turn,height,base,carry) {
  return !!load || !!speed || !!turn || height!==base+(carry?clearance:0)
}
function updateClock() {
  attendanceHud()
  if(clockPanel.hidden===careerMode) clockPanel.hidden=!careerMode
  if(!careerMode) return
  const label=clockLabel(shift.elapsed)
  const day='Jour '+shift.day
  const alert=document.querySelector('#operation-alert'),signal=planning.badge()
  if(alert.textContent!==signal) alert.textContent=signal
  if(alert.hidden===!!signal) alert.hidden=!signal
  if(clockTime.textContent!==label || clockPanel.dataset.day!==day) {
    clockPanel.dataset.day=day
    document.querySelector('#day').textContent=day
    clockTime.textContent=label
    clockPanel.style.setProperty('--progress',shift.elapsed/closing*100+'%')
    renderDeliveryHud()
  }
}
function refreshOpenTablet() {
  if(!tablet.open) return
  if(tabletDirty || tabletTime.textContent!==clockTime.textContent) renderOrders(true)
  // À 17 h 50 pile, l'arrivée tombe à 18 h. Une fraction de seconde plus
  // tard elle passe au lendemain, avant le prochain changement de minute.
  else if(orderTab==='shop' && !basketView.hidden && shift.elapsed>closing-transit &&
          shift.elapsed<closing-transit+minuteMs && deliveryTime.dataset.day===String(shift.day)) {
    renderArrival()
  }
}
function advanceClock(ms) {
  if(!mayWorkDay() || lanRole==='guest' || ms<=0 || shift.elapsed===closing) return
  const before=shift.elapsed
  shift.elapsed=Math.min(closing,before+ms)
  if(careerMode) careerPace.tick(shift.elapsed-before,lanRole==='host' && lanPeer)
  // issuedCount uses the final clock time. Queue all crossed arrivals
  // before numbering any new load, including during a long frame.
  const plan=dayPlan(shift.day)
  const due=plan.times.filter(at=>before<at && at<=shift.elapsed).length
  const operating=operationsEvent(shift.day)
  const changed=operating && [operating.at,operating.until].some(t=>before<t*minuteMs && t*minuteMs<=shift.elapsed)
  if(lanRole==='host' && (due || changed)) notifyLanBusiness()
  if(changed) {
    tabletDirty=true
    dirty=true
  }
  if(due) {
    // A migrated hourly contract retains its original two-load bonus.
    if(plan===hourlyPlan) for(const p of pallets) {
      if(!p.active || p===cargo || !p.bill?.sort || p.bill.day!==shift.day || !p.bay) continue
      const {ready}=orderFor(p.bill.number)
      if(before<ready && ready<=shift.elapsed) p.sorted=true
    }
    shift.pending+=due*plan.perArrival
    replenish()
    unload(0)
    update()
  }
  if(changed && !activeEvent('outage')) {
    replenish()
    dispatch(0)
  }
  updateClock()
  if(shift.elapsed===closing) closeDay(true)
  else refreshOpenTablet()
}
// Include previous orders still in the warehouse, in the arrival queue,
// or settled today. Never count a destroyed or misrouted item as a carryover.
function closingOrders() {
  const start=beforeDay(shift.day)
  const firstToday=start.orders
  const indices=new Set(ordersOn(shift.day).map(o=>o.index))
  // Keep old, still unfilled requests visible even when no pallet was
  // available for them. Unrequested inventory is counted separately.
  for(const id of reservations.keys()) {
    const order=orderInfo(id)
    if(orderRefs(order).length<order.size) indices.add(id)
  }
  const remaining=new Set()
  for(const p of pallets) {
    if(!p.bill || handling.taskLoad(p) || outcomes.has(p.bill.number) || p.shipped || p.lost || p.loose?.broken) continue
    if(p.active || p.inbound) {
      remaining.add(p.bill.number)
      indices.add(orderIndex(p.bill.number))
    }
  }
  for(const e of outcomes.values()) if(e.day===shift.day) indices.add(orderIndex(e.number))
  indices.delete(undefined)
  const issued=issuedCount(shift)
  // Group fully queued older batches instead of rendering unbounded lists.
  const waiting=orderIndex(issued+1) ?? firstToday
  const partial=waiting<firstToday && orderInfo(waiting).first<=issued
  if(partial) indices.add(waiting)
  const firstQueued=waiting+Number(partial)
  const previous=beforeDay(Math.min(shift.day,shift.stockDay))
  const queued=Math.max(0,previous.orders-firstQueued)
  const inTransit=importStock.pending()+shift.supply.lots.reduce((n,l)=>n+(arrivalOf(l).day>shift.day?l.qty:0),0)
  const carry=remaining.size+shift.pending+inTransit
  const rows=[...indices].sort((a,b)=>a-b).map(index=>{
    const order=orderInfo(index)
    let valid=0,late=0
    const pending=[],failed=[],unknown=[],reductions=[]
    for(const n of orderHistory(order)) {
      const line=orderLine(order,n)
      const event=outcomes.get(n)
      if(line.valid) {
        valid++
        if(line.issue) late++
        if(line.payment?.cut && event.day===shift.day)
          reductions.push(line.ref+' · '+conditionDetail(event.condition,line.payment))
      } else if(event) failed.push(line.ref+(event.dock?' mauvais quai':
        event.day===shift.day && event.day>=economyStart?' cassé (−100 €)':' cassé'))
      else if(n>issued || remaining.has(n)) pending.push(line.ref)
      else unknown.push(line.ref)
    }
    const waiting=order.size-orderRefs(order).length
    if(waiting) pending.push(waiting+(failed.length?' à remplacer':' en attente de stock'))
    return {order,valid,late,pending,failed,unknown,reductions}
  })
  return {rows,queued,inTransit,carry}
}
function bankrupt(cash) {
  if(planning.day(shift.day+1)?.group) return false
  const lastLot=shift.supply.lots.at(-1)
  return shift.day>=shift.stockDay && cash<Math.min(...products.map(p=>p.price)) && !shift.pending &&
    !importStock.pending() && (!lastLot || lastLot.first+lastLot.qty-1<=issuedCount(shift)-importStock.received()) &&
    !pallets.some(p=>p.bill && (p.active || p.inbound || p.outbound) && !outcomes.has(p.bill.number))
}
function showBankruptcy(cash) {
  if(!bankrupt(cash)) return
  const report=document.querySelector('#report')
  const help=campaign.rescue?'Aide déjà utilisée. Restaurez une sauvegarde ou démarrez une nouvelle carrière depuis le menu.':
    lanRole==='guest'?'L’hôte peut demander une aide unique.':'Une aide unique rétablit la trésorerie à 200 €. Vos contrats et équipements restent acquis.'
  report.insertAdjacentHTML('afterbegin',`
    <div class="campaign-summary crisis"><div><b>Entreprise à l’arrêt · ${euros.format(cash)}</b>
    <p>Aucun colis disponible ni attendu. ${help}</p></div>
    ${!campaign.rescue && (lanRole!=='guest' || lanLobby.leader())?'<button id="rescue">Redresser l’entreprise</button>':''}</div>`)
  const button=report.querySelector('#rescue')
  if(button) button.onclick=()=>{
    if(lanRole==='guest' && lanLobby.leader()) {
      if(confirm('Utiliser l’aide unique pour repartir avec 200 € ?')) lanBridge.sendLobby({rescue:true})
      return
    }
    if(lanRole==='guest' || campaign.rescue || screenId!=='complete' || shift.elapsed!==closing) return
    const balance=statement(shift.day).cash
    if(!bankrupt(balance) || !serverOnly && !confirm('Utiliser l’aide unique de '+euros.format(200-balance)+' pour repartir avec 200 € ?')) return
    campaign.rescue={day:shift.day,amount:200-balance}
    writeCareer(captureCareer())
    if(lanRole==='host') notifyLanBusiness()
    renderReport()
  }
}
function renderReport() {
  const {rows,queued,carry,inTransit}=closingOrders()
  const done=rows.filter(row=>row.valid===row.order.size).length
  const issues=incidentsFor(shift.day)
  const late=issues.filter(e=>e.dock && e.dock===orderFor(e.number).dock).length
  const early=issues.filter(e=>e.dock && !orderFor(e.number).dock).length
  const wrong=issues.filter(e=>e.dock && e.dock!==orderFor(e.number).dock).length-early
  const {cash,net,rating,xp,entries,spent}=statement(shift.day)
  const incidents=issues.length
  const sums={supplies:0,delivery:0,bonus:0,penalty:0,expense:0}
  let earned=0,change=0,cuts=0
  for(const entry of entries) {
    if(entry.category==='equipment') continue
    sums[entry.category]+=entry.amount
    cuts+=entry.cut || 0
    earned+=entry.xp
    change+=entry.change
  }
  const tone=n=>n<0?'cost':n>0?'gain':''
  const money=(title,n)=>`<div class="report-row">${title}<b class="${tone(n)}">${signedMoney(n)}</b></div>`
  const orders=rows.map(({order,valid,late,pending,failed,unknown,reductions})=>{
    const details=[]
    if(pending.length) details.push('Report · '+pending.join(', '))
    if(failed.length) details.push(failed.join(' · '))
    if(unknown.length) details.push('Historique indisponible · '+unknown.join(', '))
    if(late) details.push(late+' en retard')
    return `<div class="result-order" data-dock="${order.dock}">
      <div><b>${order.client}</b><em class="${valid===order.size?'gain':failed.length?'cost':''}">${valid} / ${order.size} colis</em></div>
      <span>N° ${order.code} · ${order.dock} · ${details.join(' · ') || 'À l’heure'}</span>
      ${reductions.map(label=>`<span>${label}</span>`).join('')}
    </div>`
  }).join('')
  document.querySelector('#report').innerHTML=`
    <div class="report-kpis">
      <div class="${net<0?'loss':''}"><span class="kpi-name">Résultat net</span><b id="net" class="${tone(net)}">${signedMoney(net)}</b><small>Après frais et primes</small></div>
      <div><span class="kpi-name">Trésorerie</span><b id="end-cash">${euros.format(cash)}</b><small>Ouverture · ${euros.format(cash-net+spent)}</small></div>
      <div><span class="kpi-name">Réputation</span><b>${stars(rating)} <i>★</i></b><small class="${tone(change)}">${change>0?'+':''}${stars(change)} aujourd’hui</small></div>
      <div><span class="kpi-name">Expérience</span><b>${xp} XP</b><small class="${tone(earned)}">+${earned} XP aujourd’hui</small></div>
    </div>
    <div class="report-columns">
      <div class="report-box">
        <div class="report-label">Commandes <span>${done} / ${rows.length+queued} terminées</span></div>
        ${queued?`<small>Commandes antérieures en attente de réception · ${queued}</small>`:''}
        ${orders}
        ${shift.day>=shift.stockDay?`<p>Réserve sans commande · ${stockItems().filter(p=>!p.bill.code).length} colis<br>En attente de réception · ${shift.pending+inTransit}</p>`:''}
        <div class="report-stats">
          <small>Expédiés<b id="sent">${delivered}</b></small>
          <small>En stock<b id="stored">${stockCount()}</b></small>
          <small>Reportés<b id="carry">${carry}</b></small>
          <small>Incidents<b id="issues" class="${incidents?'cost':''}">${incidents}</b></small>
        </div>
        <div class="report-row"><small>Retards · ${late}</small><small>Erreurs de quai · ${wrong}</small>${early?`<small>Sans commande · ${early}</small>`:''}<small>Casses · ${broken}</small></div>
      </div>
      <div class="report-box">
        <div class="report-label">Finances <span>Jour ${shift.day}</span></div>
        ${shift.day<economyStart?'<small>Comptabilité à partir du prochain jour.</small>':
          money('Livraisons',sums.delivery)+
          (cuts?`<small>Décotes déjà déduites pour colis abîmés · ${euros.format(cuts)}</small>`:'')+
          money('Primes',sums.bonus)+money('Pénalités',sums.penalty)+
          money('Marchandises',sums.supplies)+money('Frais fixes',sums.expense)+money('Résultat net',net)+
          (spent?money(spent<0?'Aide au redressement':'Investissements',-spent)+money('Variation de trésorerie',net-spent):'')}
      </div>
    </div>`
  const current=chapters[campaign.chapter-1]
  document.querySelector('#report').insertAdjacentHTML('afterbegin',`
    <div class="campaign-summary">
      <div><b>${campaign.acquiredDay?'Dépôt acquis':'Chapitre '+campaign.chapter+' · '+current.name}</b>
      <p>${campaign.acquiredDay?'Votre carrière se poursuit après le rachat.':current.goal}</p></div>
      <button id="open-campaign">${campaign.acquiredDay===shift.day?'Bilan de carrière':'Campagne et succès'}</button>
    </div>`+eventDescription(shift.day))
  const tomorrow=planning.summary(shift.day+1)
  if(tomorrow) {
    document.querySelector('#report').insertAdjacentHTML('beforeend',`
      <div class="campaign-summary"><div><b>Demain · Jour ${shift.day+1}</b><p>${tomorrow}</p></div>
        <button id="review-tomorrow">Voir les commandes</button></div>`)
    document.querySelector('#review-tomorrow').onclick=()=>{
      openOrders()
      selectOrderTab('orders')
      changeOrderDay(1)
    }
  }
  showBankruptcy(cash)
  document.querySelector('#open-campaign').onclick=()=>{
    if(campaign.acquiredDay===shift.day) showCareerEnding()
    else showCampaignPage()
  }
  document.querySelector('#overnight').textContent=storageIssue?
    'Reprise dans cet onglet seulement. Gardez-le ouvert.':
    'Partie sauvegardée · Reprise du stock et des chargements après le pointage de demain.'
  document.querySelector('#open-campaign').hidden=lanRole==='guest' && !lanLobby.leader()
  showCatalog(false)
}
const shopButton=document.querySelector('#shop')
const catalog=document.querySelector('#catalog')
let selection=null
function canBuy(item) {
  return careerMode && !front.hidden && screenId==='complete' && !tablet.open && !catalog.hidden &&
    shift.elapsed===closing && shift.day>=economyStart && !purchases.has(item.id) &&
    availableEquipment().includes(item) && !equipmentLocked(item) && statement(shift.day).cash>=equipmentPrice(item)
}
// Either pilot can spend while the other has a confirmation open, even
// behind the financial tablet. Recheck the price and cash before returning.
function refreshSharedReport() {
  if(screenId!=='complete' || tablet.open || shift.elapsed!==closing) return
  if(catalog.hidden) renderReport()
  else if(selection && canBuy(selection)) reviewPurchase(selection)
  else showCatalog(true)
}
function installEquipment(item,guest=false) {
  const inventory=partInventory(item.id,guest)
  if(!careerMode || shift.elapsed!==closing || shift.day<economyStart || inventory.has(item.id) ||
    !availableEquipment().includes(item) || equipmentLocked(item) ||
    statement(shift.day).cash<equipmentPrice(item)) return false
  inventory.set(item.id,{...item,price:equipmentPrice(item),day:shift.day})
  careerPace.mark('equipment')
  if(item.id==='battery') {
    if(guest) chargeGuestBattery()
    else if(yard.current(false)!=='base') yard.chargeBase(false)
    else shift.energy=batteryCapacity()
  }
  syncEquipment()
  return true
}
function availableEquipment() {
  const full=shift.day>=Math.max(3,shift.stockDay)
  return equipment.filter(item=>(full || item.stat || partInventory(item.id).has(item.id)) &&
    (item.id!=='rackc' || !legacyRowC))
}
function equipmentLocked(item) {
  if(item.id==='traction' && campaign.chapter===1) return 'Après le premier chapitre'
  return item.id==='annex' && !legacyRowC && !purchases.has('rackc')?'Après le rayonnage C':''
}
function equipmentBenefit(item) {
  return item.benefit || item.stat+' +'+Math.round((item.boost-1)*100)+' %'
}
function product(item) {
  const art=fittings[item.id]?`<div class="product-art"><svg viewBox="0 0 120 90" aria-hidden="true"><use href="#part-${item.id}"/></svg></div>`:''
  return `${art}<div class="product-info${art?'':' full'}"><b>${item.name}</b>
      <span class="benefit">${equipmentBenefit(item)}</span>
      <span>${item.description}</span></div>`
}
function showCatalog(show,installed=null) {
  selection=null
  catalog.hidden=!show
  document.querySelector('#report').hidden=show
  document.querySelector('#result-title').textContent=show?'Chariot et dépôt':'Bilan de la journée'
  shopButton.textContent=show?'Retour au bilan':'Boutique'
  document.querySelector('#report-body').scrollTop=0
  catalog.replaceChildren()
  if(!show) return
  const {cash}=statement(shift.day)
  const items=availableEquipment()
  catalog.innerHTML=`
    <div class="shop-head"><span>Budget disponible <b>${euros.format(cash)}</b></span>
      <span>${purchases.size} / ${items.length} améliorations</span></div>
    ${installed?`<div class="gain" role="status">Installation terminée · ${installed.name}</div>`:''}
    ${items.map(item=>{
      const owned=purchases.get(item.id)
      const price=equipmentPrice(item)
      const short=price-cash
      const action=owned?`<span class="gain">✓ Installé · J${owned.day}</span>`:
        shift.day<economyStart?'<span>Disponible demain</span>':
        equipmentLocked(item)?'<span>'+equipmentLocked(item)+'</span>':
        short>0?`<span class="cost">Il manque ${euros.format(short)}</span>`:
        `<button id="buy-${item.id}" aria-label="Acheter · ${item.name}">Acheter</button>`
      return `<div class="catalog-item${owned?' installed':''}">${product(item)}
        <div class="offer"><b>${euros.format(owned?.price??price)}</b>${action}</div></div>`
    }).join('')}
    <small>Chaque pièce reste installée pour la suite de cette carrière.</small>`
  for(const item of equipment) {
    const buy=document.querySelector('#buy-'+item.id)
    if(buy) buy.onclick=()=>reviewPurchase(item)
  }
  const target=installed?shopButton:catalog.querySelector('button') || shopButton
  target.focus({preventScroll:true})
}
function reviewPurchase(item) {
  if(!canBuy(item)) return
  selection=item
  document.querySelector('#report-body').scrollTop=0
  const {cash}=statement(shift.day)
  const price=equipmentPrice(item)
  catalog.innerHTML=`
    <div class="catalog-item">${product(item)}</div>
    <div class="receipt">
      <div class="report-row">Trésorerie<b>${euros.format(cash)}</b></div>
      <div class="report-row">Achat et installation<b class="cost">${signedMoney(-price)}</b></div>
    </div>
    ${budgetPreview(cash-price)}
    <div class="purchase-actions">
      <button id="cancel-purchase">Annuler</button>
      <button class="primary" id="confirm-purchase">Confirmer l’achat</button>
    </div>`
  document.querySelector('#cancel-purchase').onclick=cancelPurchase
  document.querySelector('#confirm-purchase').onclick=()=>{
    if(selection!==item || !canBuy(item)) return
    if(!installEquipment(item)) return
    if(lanRole==='host') notifyLanBusiness()
    // The warehouse is frozen at 18:00. Save immediately, before the next shift.
    writeCareer(captureCareer())
    renderReport()
    showCatalog(true,item)
  }
  document.querySelector('#cancel-purchase').focus({preventScroll:true})
}
function cancelPurchase() {
  const id=selection.id
  showCatalog(true)
  document.querySelector('#buy-'+id)?.focus()
}
shopButton.onclick=()=>lanRole==='guest'?openLanEquipment():showCatalog(catalog.hidden)
function closeDay(closingNow=false) {
  contratsCour.close()
  fittingRoom.close()
  fleetUI.close()
  if(lanRole!=='guest') advanceCampaign()
  saveCareer()
  lastChoice='continue'
  document.querySelector('#closed-day').textContent='Jour '+shift.day+'   /   18:00'
  document.querySelector('#next-day').textContent='Jour '+(shift.day+1)+' · Aller pointer'
  renderReport()
  showScreen('complete',lanRole==='guest'?'review-day':'next-day')
  if(lanRole==='host') {
    finishLanShift()
    if(serverOnly) dedicatedServer.endDay()
  }
  if(closingNow && !serverOnly && shift.onDuty && !signedOut()) bossCall.show()
}
document.querySelector('#next-day').onclick=()=>{
  if(lanDedicated && lanRole==='guest' && lanLobby.leader()) return lanBridge.sendLobby({next:true})
  if(screenId!=='complete' || !suspended || lanRole==='guest') return
  // Resume the frozen scene. A departing truck keeps its shipped flag so it
  // cannot count again when the next shift begins.
  const {day,pending,flowDay,stockDay,freightDay}=shift
  const path=paliers.advance()
  schedules.delete(shift.supply)
  const supply=day<stockDay?{base:beforeDay(stockDay).loads,lots:[]}:planning.nextSupply(day+1,path?{...shift,paliers:path}:shift)
  launch(true,{...suspended,recharge:undefined,shift:{...newShift(day+1,pending,flowDay,stockDay,supply,freightDay),
    planning:shift.planning,...(path?{paliers:path}:{}),...(shift.imports?{imports:shift.imports}:{}),...(shift.specials?{specials:shift.specials}:{}),...(shift.blocks?{blocks:shift.blocks}:{}),...(shift.jobs?{jobs:shift.jobs}:{}),
    ...(shift.rounds?{rounds:shift.rounds}:{}),
    dailyOrdersFrom:shift.dailyOrdersFrom,...(shift.timedThrough===undefined?{}:{timedThrough:shift.timedThrough}),
    contracts:shift.contracts,energy:yard.spec().fuel?shift.energy:batteryCapacity(),operationsDay:shift.operationsDay,
    ...(dockHasOpened(shift)?{campaignDockDay:shift.campaignDockDay}:{})},delivered:0,broken:0},wide)
}

// Highlight actionable calls by deadline, then unassigned receipts.
const tablet=document.querySelector('#tablet')
const tabletTime=document.querySelector('#tablet-time')
let tabletDirty=false
const ordersToggle=document.querySelector('#orders-toggle')
const task=document.querySelector('#task')
function sortHint(p) {
  const b=p.bill
  if(b.received && !b.code) return p!==cargo && p.bay?
    'Réserve · '+bayLabel(p):'À stocker · Travée libre'
  const ready=b.sort && b.day===shift.day ? orderFor(b.number).ready : 0
  if(shift.elapsed<ready) {
    const until=clockLabel(ready)
    return p!==cargo && p.bay?
      'Laisser en '+bayLabel(p)+' jusqu’à '+until:'Ranger avant '+until
  }
  const from=p!==cargo && p.bay?bayLabel(p)+' → ':'Livrer à '
  return from+b.dock+' · '+(isLate(b,shift.day,shift.elapsed)?'En retard':dueLabel(b))
}
function dueLabel(o) {
  const day=o.dueDay || o.day
  if(o.due!=='18:00') return (day!==shift.day?'J'+day+' · ':'')+o.due
  return day===shift.day?'Aujourd’hui':day===shift.day+1?'Demain':'J'+day
}
function priorityKey(b) {
  if(!b.dock) return Infinity
  return (b.dueDay || b.day)*10000+Number(b.due.replace(':',''))
}
function updateTask() {
  let p=cargo
  if(careerMode && !cargo) {
    for(const item of pallets) {
      if(item.bill?.code===undefined || !(item.active || item.inbound) || item.loose?.broken ||
         item.lost || item.outbound || item.destination) continue
      if(!item.bill.code && item.bay) continue
      if(!p || priorityKey(item.bill)<priorityKey(p.bill) ||
         (priorityKey(item.bill)===priorityKey(p.bill) && item.bill.number<p.bill.number)) p=item
    }
  }
  const hidden=!careerMode || p?.bill?.code===undefined || !!p.lost || !mayWork()
  if(task.hidden!==hidden) task.hidden=hidden
  if(task.hidden) return
  const b=p.bill
  const label=b.ref+' · '+b.goods+' · '+(b.code?'N° '+b.code:'Réserve')
  if(task.querySelector('strong').textContent!==label) {
    const product=productFor(b)
    task.style.setProperty('--route',product.color)
    task.querySelector('b').innerHTML=goodsIcon.svg(product.sku)
    task.querySelector('strong').textContent=label
  }
  const action=sortHint(p)
  if(task.querySelector('span').textContent!==action) task.querySelector('span').textContent=action
}
const outcomes=new Map()
const handledIncidents=new Set()
let legacyThrough=0,orderDay=1,orderTab='orders'
let contractOrderFocus=null
const orderTabs=['orders','contracts','stock','shop','incidents','finance','campaign','equipment']
const accessibleTabs=()=>lanRole && careerMode?orderTabs:orderTabs.filter(tab=>tab!=='equipment')
function isLate(order,day,elapsed) {
  // The entire minute shown on the clock is included in the deadline.
  const limit=order.dueDay || order.day
  return day>limit || (day===limit && clockLabel(elapsed)>order.due)
}
function settledLate(order,event,s=shift) {
  if(event.day===s.dailyOrdersFrom && event.elapsed<=s.timedThrough)
    order=orderInfo(order.index,{...s,dailyOrdersFrom:undefined})
  return isLate(order,event.day,event.elapsed)
}
function incidentText(event,s=shift,links=assigned) {
  const order=orderFor(event.number,s,links)
  if(!event.dock) return 'Colis cassé avant expédition'
  if(!order.dock) return 'Expédition sans commande'
  if(event.dock!==order.dock) return 'Mauvais quai · '+event.dock+' au lieu de '+order.dock
  if(settledLate(order,event,s)) return 'Livraison tardive · commande du jour '+order.day
  return ''
}
function incidentsFor(day) {
  return [...outcomes.values()].filter(e=>e.day===day && incidentText(e)).reverse()
}
function updateOrderAlert() {
  const unread=incidentsFor(shift.day).filter(e=>!handledIncidents.has(e.number)).length
  const badge=document.querySelector('#orders-alert')
  const count=unread?String(unread):''
  if(badge.textContent!==count) badge.textContent=count
}
function incidentInstruction(number,issue) {
  return `Q${String(number).padStart(3,'0')} · ${issue} · Tab pour les détails`
}
// A pallet slot may be recycled before the accounts are opened. Keep the
// condition at handoff in the immutable receipt, including in LAN games.
function validOutcomeCondition(e) {
  return !!e && (e.condition===undefined || Number.isInteger(e.condition) &&
    e.condition>=0 && e.condition<=100 && (e.dock===null)===(e.condition===0))
}
function recordOutcome(p,dock) {
  if(contratsCour.is(p)) return
  if(handling.taskLoad(p)) return handling.lost(p)
  if(!careerMode || !p.bill || outcomes.has(p.bill.number)) return
  const event={number:p.bill.number,day:shift.day,elapsed:shift.elapsed,dock,sorted:p.sorted,
    intact:!!dock && !p.hit && !p.wear && p.damage<.05}
  const condition=dock?parcelHealth.percent(p):0
  if(condition<100) event.condition=condition
  outcomes.set(event.number,event)
  if(p.bill.code && p.bill.dock!==dock) reserveStock()
  tabletDirty=true
  if(lanRole==='host') notifyLanBusiness()
  const account=statement(shift.day)
  updateCash(account)
  advanceCampaign(account)
  renderDeliveryHud()
  const issue=incidentText(event)
  if(issue) {
    instruction=incidentInstruction(event.number,issue)
    updateOrderAlert()
  }
}
// The immutable shipment log is the source of truth. Reading a statement
// never posts a payment, even on a second visit to the closing screen.
let economyStart=1
const expenses=[['Loyer',150],['Électricité',60],['Entretien du chariot',50]]
const dailyCost=expenses.reduce((sum,[,amount])=>sum+amount,0)
const ownsDepotBefore=day=>campaign.acquiredDay>0 && day>campaign.acquiredDay
const instalment=15000,rentReduction=50
const payments=()=>campaign.deposits || []
const currentExpenses=day=>ownsDepotBefore(day)?expenses.slice(1):
  [['Loyer',expenses[0][1]-rentReduction*payments().filter(d=>d<day).length],...expenses.slice(1)]
const punctuality=100,safetyBonus=150
const stars=n=>(n/100).toFixed(2).replace('.',',')
const signedMoney=n=>(n>0?'+':'')+euros.format(n)
// Called only for a delivery to the intended customer. Apply any delay
// first, keep bonuses separate and book a single net payment. Whole-euro
// rounding must neither erase a small reduction nor exceed the 25% cap.
function deliveryPayment(order,event) {
  const late=settledLate(order,event)
  const base=late?order.rate*.8:order.rate
  const rate=parcelHealth.rate(event.condition??100)
  const amount=rate?Math.max(Math.ceil(base*.75),Math.min(base-1,Math.round(base*(100-rate)/100))):base
  return {late,amount,rate,cut:base-amount,lateCut:order.rate-base}
}
function conditionDetail(condition,payment) {
  if(condition===undefined || condition===100) return ''
  return 'État '+condition+' %'+(payment?.rate?
    ' · Décote −'+payment.rate+' % (−'+euros.format(payment.cut)+')':'')
}
// A replay, a new day and a LAN resync all replace the shift. Cache only
// settled trading results. Expenses, investments and today's movements
// still use the current ownership, equipment and bank records.
let openingTotals=null
function statement(day) {
  const account={cash:200,rating:300,xp:0,net:0,spent:0,sales:0,entries:[]}
  if(day<economyStart) return account
  const closed=day<shift.day || shift.elapsed===closing
  // Empty past days cost the same as worked days. Only days with events
  // need to be replayed to calculate bonuses and cap changes in reputation.
  account.cash-=(day-economyStart)*dailyCost
  if(ownsDepotBefore(day)) account.cash+=(day-campaign.acquiredDay-1)*expenses[0][1]
  for(const date of payments())
    account.cash+=rentReduction*Math.max(0,Math.min(day-1,campaign.acquiredDay || day-1)-date)
  const cacheable=day===shift.day && day>economyStart && outcomes.size>=256
  const opening=cacheable && openingTotals?.shift===shift && openingTotals.day===day &&
    openingTotals.start===economyStart ? openingTotals : null
  const groups=new Map(),today=[]
  for(const event of outcomes.values()) {
    if(event.day<economyStart || event.day>day) continue
    if(event.day===day) {today.push(event);continue}
    if(opening) continue
    if(!groups.has(event.day)) groups.set(event.day,[])
    groups.get(event.day).push(event)
  }
  groups.set(day,today)
  const initialCash=account.cash
  const punctualCounts=new Map(opening?.pending)
  if(opening) {
    account.cash+=opening.proceeds
    account.sales=opening.sales
    account.rating=opening.rating
    account.xp=opening.xp
  }
  for(const [date,events] of groups) {
    if(date===day && cacheable && !opening) {
      openingTotals={shift,day,start:economyStart,proceeds:account.cash-initialCash,
        sales:account.sales,rating:account.rating,xp:account.xp,pending:new Map(punctualCounts)}
    }
    function post(time,label,amount,reputation=0,xp=0,category='delivery',cut=0) {
      const change=clamp(account.rating+reputation,0,500)-account.rating
      account.cash+=amount
      account.rating+=change
      account.xp+=xp
      if(category==='delivery') account.sales+=amount
      if(date===day) {
        account.net+=amount
        const entry={time,label,amount,change,xp,category}
        if(cut) entry.cut=cut
        account.entries.push(entry)
      }
    }
    let intact=true,deliveredHere=false
    for(const event of events) {
      const order=orderFor(event.number)
      const time=clockLabel(event.elapsed)
      const ref='Q'+String(event.number).padStart(3,'0')+' · '
      if(!event.dock) {
        intact=false
        post(time,ref+'Casse · Colis perdu, aucun paiement',-100,-30,0,'penalty')
      } else if(!order.dock) {
        post(time,ref+'Expédition sans commande',-50,-20,0,'penalty')
      } else if(event.dock!==order.dock) {
        post(time,ref+'Erreur de quai '+event.dock,-50,-20,0,'penalty')
      } else {
        deliveredHere=true
        const payment=deliveryPayment(order,event)
        const {late,amount,cut}=payment
        const label=late?'Retard (−20 %)':order.client
        const detail=date===day && conditionDetail(event.condition,payment)
        post(time,ref+label+(detail?' · '+detail:''),amount,late?-10:5,late?5:10,'delivery',cut)
        if(!late) {
          const premium=planning.bonus(order,event)
          if(premium) post(time,ref+'Mission · '+order.client,premium,0,0,'bonus')
          const technical=paliers.premium(order,event)
          if(technical) post(time,ref+'Manutention technique',technical,0,0,'bonus')
          if(event.sorted && order.day>=shift.flowDay && (order.dueDay || event.number===order.first))
            post(time,ref+'Mise en stock',sortingBonus,0,0,'bonus')
          // A call can span two shifts. Count only punctual departures for this call.
          if(order.priority) {
            const count=1+(punctualCounts.get(order.index) || 0)
            if(count===order.size) {
              punctualCounts.delete(order.index)
              post(time,'Prime de ponctualité · '+order.client,punctuality,0,0,'bonus')
            } else punctualCounts.set(order.index,count)
          }
        }
      }
    }
    if(date===day && !closed) continue
    if(intact && deliveredHere) post('18:00','Prime sans casse',safetyBonus,0,0,'bonus')
    if(date===day) for(const [name,cost] of currentExpenses(day)) post('18:00',name,-cost,0,0,'expense')
  }
  for(const lot of shift.supply.lots) {
    if(lot.day>day) break
    if(lot.price===0) continue
    const amount=-lot.qty*lot.price
    account.cash+=amount
    if(lot.day===day) {
      account.net+=amount
      account.entries.push({time:clockLabel(lot.elapsed),label:`Achat · ${lot.qty} × ${products[lot.product].goods}`,
        amount,change:0,xp:0,category:'supplies'})
    }
  }
  // The host records completion once. Rebuild the fee from the catalog,
  // including days with no deliveries and cached long careers.
  for(const job of shift.jobs || []) {
    if(!job.done || job.done>day) continue
    const {pay,name}=handling.definition(job)
    account.cash+=pay
    account.xp+=10
    if(job.done===day) {
      account.net+=pay
      account.entries.push({time:clockLabel(job.time),label:'Manutention · '+name,amount:pay,
        change:0,xp:10,category:'bonus'})
    }
  }
  importStock.pay(account,day)
  floorWork.pay(account,day)
  yard.pay(account,day)
  if(cour.state) contratsCour.pay(cour.state,account,day)
  account.entries.sort((a,b)=>a.time.localeCompare(b.time))
  // Equipment is an investment. Keep it separate from the operating result.
  const investments=[...purchases.values(),...[1,2,3].flatMap(i=>[...lanInventory(i).values()]),...guestPastPurchases]
  for(const item of investments) {
    if(item.day>day) continue
    account.cash-=item.price
    if(item.day===day) {
      account.spent+=item.price
      account.entries.push({time:'18:00',label:'Achat · '+item.name+(lanRole && personalEquipment.has(item.id)?
        (purchases.get(item.id)===item?' · Chariot 1':' · Chariot 2'):''),amount:-item.price,
        change:0,xp:0,category:'equipment'})
    }
  }
  function capital(date,label,amount) {
    if(!date || date>day) return
    account.cash+=amount
    if(date!==day) return
    account.spent-=amount
    account.entries.push({time:'18:00',label,amount,change:0,xp:0,category:'equipment'})
  }
  if(campaign.rescue) capital(campaign.rescue.day,'Aide au redressement',campaign.rescue.amount)
  for(const date of payments()) capital(date,'Acompte sur le dépôt',-instalment)
  // Owners from 0.1.0 paid the previous full price. Preserve their historical ledger.
  if(campaign.acquiredDay) capital(campaign.acquiredDay,'Rachat du dépôt',-(campaign.paidBalance ?? 250000))
  return account
}
const acquisitionPrice=50000,annexDiscount=1000
const purchaseBalance=()=>acquisitionPrice-payments().length*instalment
const chapters=[
  {name:'Les débuts',goal:'Terminer une commande et clôturer une journée',
    reward:'Moteur de traction rapide disponible à la boutique'},
  {name:'L’indépendance',goal:'Atteindre 10 000 € de trésorerie',
    reward:'1 000 € de remise sur l’extension nord D'},
  {name:'L’expansion',goal:'Signer les cinq contrats et terminer une nouvelle commande sous contrat dans ce chapitre',
    reward:'Accès aux contrats de transport à E03'},
  {name:'La croissance',goal:'Livrer au quai E03 et atteindre 5 étoiles de réputation',
    reward:'Déblocage de l’offre de rachat'},
  {name:'L’empire',goal:'Racheter le dépôt pour 50 000 € au bilan, en une fois ou par acomptes',
    reward:'Dépôt à votre nom, fin du loyer et poursuite de la carrière'}
]
function newCampaign() {
  return {chapter:1,acquiredDay:0,cleanStored:[],peakStock:0,pace:careerPace.fresh()}
}
let campaign=newCampaign()
let campaignProgress=null
function campaignMetrics(account=statement(shift.day)) {
  const closed=shift.elapsed===closing
  const contracts=shift.contracts?.filter(offer=>offer.accepted).length || 0
  if(campaignProgress?.shift===shift && campaignProgress.day===shift.day &&
    campaignProgress.closed===closed && campaignProgress.size===outcomes.size)
    return {...campaignProgress.stats,contracts,...account}
  let shipped=0,fragile=0,losses=0,worked=false,complete=0,contractsDone=0,east=false
  const byOrder=new Map()
  for(const event of outcomes.values()) {
    if(!event.dock) losses++
    const order=orderFor(event.number)
    if(!event.dock || event.dock!==order.dock) continue
    shipped++
    if(event.dock==='E03') east=true
    if(event.intact && ['Élevée','Très élevée'].includes(order.fragility)) fragile++
    if(event.day<shift.day || shift.elapsed===closing) worked=true
    const count=(byOrder.get(order.index) || 0)+1
    byOrder.set(order.index,count)
    if(count===order.size) {
      complete++
      if(order.slot!==undefined) contractsDone++
    }
  }
  const stats={shipped,fragile,losses,worked,complete,contractsDone,east}
  campaignProgress={shift,day:shift.day,closed,size:outcomes.size,stats}
  return {...stats,contracts,...account}
}
function advanceCampaign(account=statement(shift.day)) {
  if(!careerMode || lanRole==='guest') return
  if(account.cash>=10000) careerPace.mark('cash')
  const previous=campaign.chapter
  if(campaign.chapter===1) {
    const {worked,complete}=campaignMetrics(account)
    if(worked && complete>0) campaign.chapter++
  } else if(previous===2 && account.cash>=10000) {
    campaign.chapter=3
    campaign.contractTarget=campaignMetrics(account).contractsDone+1
  } else if(previous===3) {
    const metrics=campaignMetrics(account)
    if(metrics.contracts===contractOffers.length && metrics.contractsDone>=(campaign.contractTarget ?? 1)) {
      campaign.chapter=4
      careerPace.mark('dock')
      shift.campaignDockDay=shift.day+1
      syncCampaignDock()
      tabletDirty=true
    }
  } else if(previous===4 && account.rating>=500 && campaignMetrics(account).east) {
    campaign.chapter=5
  }
  if(previous!==campaign.chapter) {
    if(lanRole==='host') notifyLanBusiness()
    document.querySelector('#game-mode').textContent=chapters[campaign.chapter-1].name
    if(front.hidden && shift.elapsed<closing) {
      instruction='Chapitre '+campaign.chapter+' · '+chapters[campaign.chapter-1].name+' · Tab pour les objectifs.'
      effects.play('confirm',.55)
      // The guest's truck temporarily occupies the host's controls while simulating.
      if(drivingGuestTruck) nextSave=0
      else saveCareer()
    }
  }
}
function equipmentPrice(item,state=campaign) {
  return item.price-(item.id==='annex' && state?.chapter>=3?annexDiscount:0)
}
function noteCleanStorage(p) {
  if(careerMode && p.bill && !handling.taskLoad(p) && p.bay && !p.hit && p.damage<.05 &&
    campaign.cleanStored.length<10 && !campaign.cleanStored.includes(p.bill.number))
  {
    campaign.cleanStored.push(p.bill.number)
    if(lanRole==='host') notifyLanBusiness()
  }
}
function markImpact(p,speed) {
  parcelHealth.hit(p,speed)
}
const achievements=[
  {name:'Premier salaire',label:'Clôturer une journée avec une livraison conforme',target:1,value:m=>Number(m.worked)},
  {name:'Au millimètre',label:'Ranger dix palettes différentes sans choc',target:10,value:()=>campaign.cleanStored.length},
  {name:'Mains de velours',label:'Livrer vingt palettes fragiles intactes',target:20,value:m=>m.fragile},
  {name:'Tetris industriel',label:'Remplir 90 % des places de stockage',target:90,value:()=>campaign.peakStock,unit:' %'},
  {name:'Maître cariste',label:'Livrer 500 palettes au bon quai',target:500,value:m=>m.shipped},
  {name:'Patron',label:'Encaisser 1 000 000 € de livraisons',target:1000000,value:m=>m.sales,unit:' €'},
  {name:'Oups…',label:'Enregistrer la première casse',target:1,value:m=>m.losses}
]
function updateCash({cash}=statement(shift.day)) {
  const display=document.querySelector('#cash')
  display.textContent=euros.format(cash)
  display.classList.toggle('debt',cash<0)
  return cash
}
function renderFinance() {
  const panel=document.querySelector('#finance')
  if(orderDay<economyStart) {
    panel.textContent='Comptabilité disponible à partir du jour '+economyStart+'.'
    return
  }
  const {cash,rating,xp,net,entries,spent}=statement(orderDay)
  const closed=orderDay<shift.day || shift.elapsed===closing
  const color=n=>n<0?'warning':'success'
  const items=entries.slice().reverse().map(e=>
    `<div class="posting">
       <time>${e.time}</time><span>${e.label}</span>
       <span class="points">${e.xp?'+'+e.xp+' XP':''}</span>
       <span class="${color(e.change)}">${e.change?(e.change>0?'+':'')+stars(e.change)+' ★':''}</span>
       <b class="${color(e.amount)}">${signedMoney(e.amount)}</b>
     </div>`).join('')
  panel.innerHTML=`
    <div class="accounts">
      <div><small>Trésorerie</small><b class="${color(cash)}">${euros.format(cash)}</b></div>
      <div><small>Réputation</small><b>${stars(rating)} <span class="rating" style="--level:${rating/5}%">★★★★★</span></b></div>
      <div><small>Expérience</small><b>${xp} <em>XP</em></b></div>
    </div>
    <div class="ledger">
      <div class="ledger-title">Opérations du jour <span>Ouverture · ${euros.format(cash-net+spent)}</span></div>
      ${items || '<p>Aucune opération. Le premier paiement arrive au transfert du colis.</p>'}
      ${spent?`<div class="ledger-total">Variation de trésorerie <b class="${color(net-spent)}">${signedMoney(net-spent)}</b></div>`:''}
      <div class="ledger-total">Résultat du jour <b class="${color(net)}">${signedMoney(net)}</b></div>
    </div>
    <div class="terms">
      <div><b>Primes</b> +${euros.format(punctuality)} pour la commande Technova à temps.
        ${orderDay>=shift.stockDay?'+'+euros.format(sortingBonus)+' par colis rangé en rayon puis livré le jour prévu.':dayPlan(orderDay)===hourlyPlan?'+'+euros.format(sortingBonus)+' par rangement demandé suivi d’une livraison à temps.':''}
        +${euros.format(safetyBonus)} à 18 h sans casse avec au moins une livraison au bon quai.</div>
      <div><b>Frais à 18 h · ${euros.format(currentExpenses(orderDay).reduce((sum,[,cost])=>sum+cost,0))}</b>
        ${currentExpenses(orderDay).map(([name,cost])=>name+' '+euros.format(cost)).join(' · ')}
        <b>État à la livraison</b>Sous 70 %, le client paie jusqu’à 25 % de moins pour le colis abîmé.
        La décote s’applique après le retard éventuel, hors primes. En cas de perte, seule la pénalité de casse s’applique.</div>
    </div>`
  document.querySelector('#order-summary').textContent=closed?'Journée clôturée':'Journée en cours'
}
function orderLine(order,n,locationOnly=false) {
  const ref='Q'+String(n).padStart(3,'0')
  const event=outcomes.get(n)
  if(event) {
    const time=(event.day===order.day?'':'J'+event.day+' · ')+clockLabel(event.elapsed)
    const valid=!!event.dock && event.dock===order.dock
    const issue=!!incidentText(event)
    const status=!event.dock?'Cassé':!valid?'Mauvais quai '+event.dock:issue?'Livré en retard':'Livré'
    const payment=valid && event.day>=economyStart?deliveryPayment(order,event):null
    const detail=payment?conditionDetail(event.condition,payment):''
    const penalty=payment?.late?' (−'+euros.format(payment.lateCut)+')':
      !event.dock && event.day>=economyStart?' · Perte −100 €':''
    const bonus=event.sorted && !issue?' · Prime +'+sortingBonus+' €':''
    return {ref,valid,issue,payment,incidentNumber:issue?n:null,
      text:status+penalty+' · '+time+(detail?' · '+detail:'')+bonus}
  }
  const p=pallets.find(item=>item.bill?.number===n)
  const loose=p?.loose || (lanRole==='guest' && p?.lanLoose)
  let text
  if(n<=legacyThrough && (!p || p.shipped || p.lost || (p.loose?.broken || p.lanBroken))) {
    text='Historique indisponible'
  } else if(n>issuedCount(shift)) {
    const arrival=n===order.first?order.arrival:order.ready
    text=order.day===shift.day && shift.elapsed<arrival?
      'Arrivée à '+clockLabel(arrival):'En attente du quai'
  } else if(p?.outbound || p?.destination) {
    text='Chargement · '+(p.outbound || p.destination).id
  } else if(p && (p===cargo || lanCarrying(p))) {
    const driver=p===cargo?lanSelf():lanTrucks().find(e=>e.truck.cargo===p)?.slot
    text='Sur les fourches'+(lanRole && driver!==undefined?' · Chariot '+(driver+1):'')
  }
  else if(p?.bay) text='Stock · '+bayLabel(p)+' · '+tierName[p.tier]
  else if(p?.tier && !loose) text='Hors zone · '+tierName[p.tier]
  else if(p) {
    const inlet=inlets.find(d=>d.load===p || overlaps(d.area,footprint(p)))
    text=inlet?'Réception · '+inlet.id:loose?'En mouvement':importsYard.at(p) || 'Au sol'
  } else text='Manquant'
  if(!locationOnly && p?.active && !p.lost && !p.loose?.broken && order.dock) {
    const rate=parcelHealth.discount(p)
    if(rate) text+=' · État '+parcelHealth.percent(p)+' % · Décote −'+rate+' %'
  }
  if(!locationOnly && (p?.bill?.sort || p?.sorted) && !p.destination && !p.outbound && (!loose || p.bay) && p.active) {
    if(p.bill.sort && p.bill.day===shift.day && shift.elapsed<order.ready) {
      const target=p!==cargo && p.bay?'Jusqu’à':'Ranger avant'
      text+=' · '+target+' '+clockLabel(order.ready)
    }
    else if(p.sorted && !isLate(order,shift.day,shift.elapsed)) text+=' · +'+sortingBonus+' €'
  }
  return {ref,text,valid:false,issue:false}
}
function incidentAction(number,ref) {
  return handledIncidents.has(number)?'<span class="incident-handled">Traité</span>':
    `<button type="button" class="incident-action" data-handle-incident="${number}"
      aria-label="Marquer l’incident ${ref} comme traité">Traiter</button>`
}
function renderOrderLine(line) {
  const tone=line.issue && !handledIncidents.has(line.incidentNumber)?'warning':line.valid && !line.issue?'success':''
  return `<div class="order-row"><strong>${line.ref}</strong>
    <div><span class="${tone}">${line.text}</span>
    ${line.incidentNumber?incidentAction(line.incidentNumber,line.ref):''}</div></div>`
}
const shippingMethod=dock=>dock==='E03'?'Camion avec tapis':'Tapis vers traitement'
function orderPrice(order,lines) {
  const tariff=order.rate*order.size
  const paid=lines.filter(line=>line.payment)
  // Les anciennes livraisons sans écriture comptable ne valent pas 0 €.
  if(!paid.length || lines.some(line=>line.valid && !line.payment))
    return `<small>Tarif ${euros.format(tariff)}</small>`
  const total=paid.reduce((sum,line)=>sum+line.payment.amount,0)
  const partial=paid.length<order.size
  const initial=partial || total!==tariff?`<small>Tarif initial ${euros.format(tariff)}</small>`:''
  return initial+`<span class="order-paid success" title="Montant versé hors primes">${partial?'Déjà versé':'Net versé'} ${euros.format(total)}</span>`
}
function orderCard(order) {
  const lines=orderHistory(order).map(n=>orderLine(order,n))
  const forecast=order.day>shift.day
  const missing=order.size-orderRefs(order).length
  const replaced=lines.length+missing>order.size
  const count=lines.filter(line=>line.valid).length
  const late=count<order.size && isLate(order,shift.day,shift.elapsed)
  const status=forecast?'Prévision':count===order.size?'Terminée':late?'Report à livrer':
    replaced?(missing?'À remplacer':'Remplacement réservé'):
    lines.some(line=>line.issue)?'Incomplète':missing?'Stock insuffisant':
    !order.dueDay && shift.elapsed<order.arrival?'À venir':'En cours'
  if(missing) lines.push({ref:'×'+missing,text:forecast?'Affectation au pointage':replaced?'Remplacement à prévoir · Boutique':'En attente de stock'})
  const product=productFor(order)
  const target=order.code===contractOrderFocus?' data-contract-target tabindex="-1"':''
  const price=orderPrice(order,lines)
  if(order.day>=shift.flowDay) return {count,html:`<article class="flow-order${forecast?' forecast':''}"
    data-order-code="${order.code}"${target} style="--route:${product.color}">
    ${goodsIcon.badge(product)}
    <div><small>N° ${order.code} · J${order.day}</small><strong>${order.client}</strong><div>${order.size} × ${order.goods}</div>
      ${order.mission?`<small class="mission-pay">${order.mission.label} · +${euros.format(order.mission.bonus)} / palette</small>`:''}
      ${order.group?'<small class="mission-pay">Groupage · Marchandises fournies</small>':''}
      ${product.handling?`<small>${product.mass} kg / palette · ${product.handling}</small>`:''}</div>
    <div class="refs">${lines.map(renderOrderLine).join('')}</div>
    <div class="route-time">${price}
      ${product.handling && order.size>1?`<small>${euros.format(order.rate)} / palette</small>`:''}<strong>${order.dock}${order.dueDay?'':' · '+dueLabel(order)}</strong><small>${shippingMethod(order.dock)}</small></div>
    <div class="progress"><small class="${late?'warning':''}">${status}</small><strong>${forecast?'J'+order.day+' uniquement':count+' / '+order.size+' colis'}</strong></div>
  </article>`}
  return {count,html:`<article class="order" data-dock="${order.dock}" data-order-code="${order.code}"${target}>
    <div class="order-top">
      ${goodsIcon.badge(product)}
      <div><small>Commande n° ${order.code} · ${shippingMethod(order.dock)}</small><h3>${order.client}</h3></div>
      <b>${order.dock}</b>
    </div>
    <div class="order-terms">
      <div><small>Marchandise</small><span>${order.goods}</span></div>
      <div><small>Expédition</small><span>${dueLabel(order)}</span></div>
      <div>${price}</div>
    </div>
    <div class="order-progress">
      <span class="${late?'warning':''}">${status}</span>
      <span>${count} / ${order.size} colis</span>
    </div>
    <div class="segments" aria-hidden="true">${lines.map((_,i)=>'<i class="'+(i<count?'filled':'')+'"></i>').join('')}</div>
    ${lines.map(renderOrderLine).join('')}
  </article>`}
}
function requested(orders) {
  return orders.reduce((n,o)=>n+o.size,0)
}
function unfinished(o) {
  const refs=orderRefs(o)
  return refs.length<o.size || refs.some(n=>!outcomes.has(n))
}
let carriedOrders=null
function outstandingOrders() {
  // A new lot cannot change yesterday's calls until stock is assigned.
  // Rebuild on every reassignment, delivery, incident and LAN snapshot.
  if(carriedOrders?.shift===shift && carriedOrders.day===shift.day &&
     carriedOrders.assignments===assigned.size && carriedOrders.results===outcomes.size)
    return carriedOrders.open
  const open=[]
  for(const id of reservations.keys()) {
    const o=orderInfo(id)
    if(o.day<shift.day && unfinished(o)) open.push(o)
  }
  carriedOrders={shift,day:shift.day,assignments:assigned.size,results:outcomes.size,open}
  return open
}
function dispatchList(day) {
  const orders=ordersOn(day)
  if(day!==shift.day || day<shift.stockDay) return orders
  // Older requests keep their own opening day and deadline.
  const legacyIds=new Set(pallets.filter(p=>p.bill && !handling.taskLoad(p) && !p.bill.received && (p.active || p.inbound) &&
    !outcomes.has(p.bill.number)).map(p=>orderIndex(p.bill.number)))
  for(const id of legacyIds) orders.push(orderInfo(id))
  orders.push(...outstandingOrders())
  const rank=o=>o.dueDay && !reservations.has(o.index)?1:unfinished(o)?0:2
  return orders.sort((a,b)=>rank(a)-rank(b) ||
    (rank(a)===1?a.arrival-b.arrival:priorityKey(a)-priorityKey(b)))
}
const deliveryHud=document.querySelector('#delivery-hud')
const deliveryRows=document.querySelector('#delivery-rows')
const deliveryToggle=document.querySelector('#delivery-toggle')
const deliveryHudKey='quai07.deliveryHud'
let deliveryHudVisible=true
try { deliveryHudVisible=localStorage.getItem(deliveryHudKey)!=='hidden' } catch {}
function renderDeliveryHud() {
  deliveryHud.hidden=!careerMode || !mayWork()
  deliveryRows.hidden=!deliveryHudVisible
  deliveryToggle.setAttribute('aria-expanded',String(deliveryHudVisible))
  deliveryToggle.title=deliveryHudVisible?'Masquer le rappel · L':'Afficher le rappel · L'
  if(deliveryHud.hidden || !deliveryHudVisible) return
  const pending=dispatchList(shift.day).filter(unfinished).sort((a,b)=>priorityKey(a)-priorityKey(b))
  const lateCount=pending.findIndex(o=>!isLate(o,shift.day,shift.elapsed))
  const overdue=lateCount<0?pending.length:lateCount
  document.querySelector('#late-count').textContent=overdue?overdue+' en retard':''
  // Les prévisions de demain restent sur la tablette, hors du rappel de livraison.
  const orders=pending.slice(overdue,overdue+(overdue?2:3))
  if(overdue===1) orders.push(pending[0])
  const backlog=overdue>1?
    `<div class="delivery-row backlog"><strong class="warning">${overdue} en retard</strong><small>Tab · Détails</small></div>`:''
  deliveryRows.innerHTML=orders.map(o=>{
    const refs=orderRefs(o)
    const remaining=o.size-refs.filter(n=>outcomes.get(n)?.dock===o.dock).length
    const late=isLate(o,shift.day,shift.elapsed)
    const status=late?'Report · J'+o.day:o.dueDay?o.goods:dueLabel(o)
    return `<div class="delivery-row" data-order="${o.code}">
      <strong title="${o.client} · N° ${o.code}">${o.client}</strong><b>${o.dock}</b>
      <small class="${late?'warning':''}">${status}</small>
      <small>${remaining} à livrer</small></div>`
  }).join('')+backlog || '<small>Aucun départ restant. Tab · Préparer demain</small>'
}
function toggleDeliveryHud() {
  if(!mayWork()) return
  deliveryHudVisible=!deliveryHudVisible
  try { localStorage.setItem(deliveryHudKey,deliveryHudVisible?'visible':'hidden') } catch {}
  renderDeliveryHud()
}
deliveryToggle.onclick=toggleDeliveryHud
const campaignPages=new WeakMap()
function renderCampaign(panel) {
  const metrics=campaignMetrics()
  const progress=[
    `${metrics.complete} commande(s) terminée(s)`,
    euros.format(metrics.cash)+' / 10 000 €',
    `${metrics.contracts} / ${contractOffers.length} contrats · ${metrics.contractsDone>=(campaign.contractTarget ?? 1)?'Commande livrée':'Commande à livrer'}`,
    stars(metrics.rating)+' / 5 ★ · E03 '+(metrics.east?'livré':'à livrer'),
    euros.format(acquisitionPrice-purchaseBalance())+' versés · Solde à payer '+euros.format(purchaseBalance())
  ]
  const html=careerPace.markup()+`<div class="campaign-grid">
    <section><h3>Chapitres</h3><ol class="campaign-list">${chapters.map((step,i)=>{
      const current=i+1===campaign.chapter && !campaign.acquiredDay
      const complete=i+1<campaign.chapter || !!campaign.acquiredDay
      return `<li class="campaign-step"${current?' aria-current="step"':''}>
        <b>${i+1} · ${step.name}</b>
        <span>${step.goal}</span><small>${step.reward}</small>
        ${complete?'<span class="campaign-away">Terminé</span>':current?`<span>${progress[i]}</span>`:''}</li>`
    }).join('')}</ol></section>
    <section><h3>Succès</h3><ul class="campaign-list">${achievements.map(award=>{
      const value=award.value(metrics),won=value>=award.target
      const format=n=>n.toLocaleString('fr-FR')+(award.unit || '')
      return `<li class="campaign-award" data-unlocked="${won}"><b>${award.name}</b><small>${award.label}</small>
        ${won?'<span class="campaign-away">Débloqué</span>':`<span>${format(value)} / ${format(award.target)}</span>`}</li>`
    }).join('')}</ul></section></div>`
  if(campaignPages.get(panel)!==html) {
    panel.innerHTML=html
    campaignPages.set(panel,html)
  }
  careerPace.refresh(panel)
  paliersUI.campaign(panel)
}
const campaignPurchase=document.querySelector('#campaign-purchase')
let reviewingAcquisition=null
function mayPurchase() {
  return careerMode && (lanRole!=='guest' || lanLobby.leader()) && shift.elapsed===closing &&
    campaign.chapter===chapters.length && !campaign.acquiredDay
}
function showCampaignPage() {
  reviewingAcquisition=null
  careerPace.compare()
  renderCampaign(document.querySelector('#campaign-content'))
  renderAcquisition()
  showScreen('campaign-page','campaign-title')
}
function renderAcquisition() {
  campaignPurchase.replaceChildren()
  if(!mayPurchase()) return
  const {cash}=statement(shift.day)
  const balance=purchaseBalance()
  const deposit=payments().length<2 && cash>=instalment
  const summary=`<p>Trésorerie ${euros.format(cash)} · Reste à payer ${euros.format(balance)}</p>`
  if(reviewingAcquisition) {
    const partial=reviewingAcquisition==='deposit'
    const amount=partial?instalment:balance
    campaignPurchase.innerHTML=summary+`<p>${partial?'Verser un acompte':'Racheter le dépôt'} de ${euros.format(amount)} ?
      ${partial?'Dès demain, le loyer baisse de 50 € par jour.':'Le loyer s’arrêtera demain.'}
      Solde après paiement ${euros.format(cash-amount)}.</p>
      <div class="campaign-actions"><button data-acquire="cancel">Annuler</button>
      <button class="primary" data-acquire="confirm">Confirmer ${partial?'l’acompte':'le rachat'}</button></div>`
    return
  }
  campaignPurchase.innerHTML=summary+
    (payments().length<2?`<p>Acomptes facultatifs · ${payments().length}/2 versés. Chacun réduit le loyer de 50 € par jour et le prix restant de 15 000 €.</p>`:'')+
    `<div class="campaign-actions">
    ${deposit?'<button data-acquire="deposit">Acompte · 15 000 €</button>':''}
    ${cash>=balance?`<button class="primary" data-acquire="review">Racheter le dépôt · ${euros.format(balance)}</button>`:
      `<p>Il manque ${euros.format(balance-cash)} pour devenir propriétaire.</p>`}</div>`
}
function purchaseDepot(partial) {
  if(!mayPurchase() || statement(shift.day).cash<(partial?instalment:purchaseBalance())) return false
  if(partial) {
    if(payments().length>=2) return false
    campaign.deposits=[...payments(),shift.day]
  } else {
    campaign.acquiredDay=shift.day
    campaign.paidBalance=purchaseBalance()
    careerPace.mark('depot')
  }
  writeCareer(captureCareer())
  if(lanRole==='host') notifyLanBusiness()
  return true
}
campaignPurchase.onclick=e=>{
  const action=e.target.closest('button')?.dataset.acquire
  if(!action || screenId!=='campaign-page' || !mayPurchase()) return
  if(action==='confirm' && reviewingAcquisition) {
    const partial=reviewingAcquisition==='deposit'
    reviewingAcquisition=null
    if(lanRole==='guest') {
      lanBridge.sendLobby(partial?{deposit:true}:{purchase:true})
      return closeDay()
    }
    if(!purchaseDepot(partial)) return renderAcquisition()
    if(!partial) return showCareerEnding()
    renderCampaign(document.querySelector('#campaign-content'))
  } else reviewingAcquisition=action==='cancel'?null:action
  renderAcquisition()
  campaignPurchase.querySelector('button')?.focus()
}
function showCareerEnding() {
  const {shipped,cash,rating}=campaignMetrics()
  const signed=campaign.pace?.marks.depot
  document.querySelector('#career-totals').innerHTML=`
    <div><small>Rachat</small><b>Jour ${campaign.acquiredDay}</b></div>
    ${signed?`<div><small>${campaign.pace.partial?'Depuis la reprise':'Durée de service'}</small><b>${careerPace.duration(signed.ms)}</b></div>`:''}
    <div><small>Livraisons conformes</small><b>${shipped}</b></div>
    <div><small>Trésorerie</small><b>${euros.format(cash)}</b></div>
    <div><small>Réputation</small><b>${stars(rating)} ★</b></div>`
  showScreen('career-ending','keep-driving')
}
document.querySelector('#back-campaign').onclick=()=>closeDay()
document.querySelector('#ending-pace').onclick=showCampaignPage
document.querySelector('#ending-report').onclick=()=>closeDay()
document.querySelector('#keep-driving').onclick=()=>{
  if(screenId!=='career-ending' || !campaign.acquiredDay) return
  closeDay()
  document.querySelector('#next-day').click()
}
const calendar=document.querySelector('#calendar')
const servicePlan=document.querySelector('#service-plan')
const nextStock=document.querySelector('#next-stock')
const nextShop=document.querySelector('#next-shop')
nextShop.onclick=()=>{
  selectOrderTab('shop')
  document.querySelector('#show-shop').focus({preventScroll:true})
}
// Affecter les réserves au jour courant en premier, y compris les reports.
// Les lignes de demain utilisent seulement ce qui reste et les lots fournis.
function tomorrowShortages(today,rows=supplyNeeds(today).rows) {
  const tomorrow=shift.day+1
  const both=supplyNeeds(today.concat(ordersOn(tomorrow)),tomorrow)
  return rows.map(({item,missing},i)=>({item,qty:Math.max(0,both.rows[i].missing-missing)}))
}
function renderNextStock() {
  nextStock.hidden=orderTab!=='orders' || orderDay!==shift.day+1
  if(nextStock.hidden) return
  const missing=tomorrowShortages(dispatchList(shift.day))
  const needs=missing.filter(r=>r.qty).map(({item,qty})=>qty+' × '+item.goods)
  nextStock.querySelector('strong').textContent=needs.length?'À acheter pour demain':'Aucun achat supplémentaire pour demain'
  nextStock.querySelector('span').textContent=needs.join(' · ') || 'Les réserves et les arrivages prévus couvrent ces besoins.'
  nextShop.hidden=!needs.length || !front.hidden || shift.elapsed>=closing
}
let renderedPlan=''
servicePlan.onclick=e=>{
  const button=e.target.closest('button[data-mission]')
  if(!button || !tablet.open || orderTab!=='orders') return
  const date=Number(button.dataset.date),accepted=button.dataset.mission==='yes'
  if(date!==orderDay || !planning.canDecide(date)) return
  if(lanRole==='guest') return requestLanOrder({action:'mission',date,accepted})
  if(!planning.decide(date,accepted)) return
  effects.play('confirm',.63)
  renderOrders(true)
}
calendar.onclick=e=>{
  const button=e.target.closest('button')
  if(button) changeOrderDay(Number(button.dataset.day)-orderDay)
}
function renderCalendar() {
  renderNextStock()
  calendar.hidden=orderTab!=='orders' || orderDay<shift.stockDay
  const card=calendar.hidden?'':planning.card(orderDay)
  servicePlan.hidden=!card
  if(renderedPlan!==card) {
    servicePlan.innerHTML=card
    renderedPlan=card
  }
  paliersUI.orders(orderDay,!calendar.hidden)
  if(calendar.hidden) return
  for(const [i,button] of [...calendar.children].entries()) {
    const day=shift.day+i
    button.dataset.day=String(day)
    button.setAttribute('aria-pressed',String(day===orderDay))
    button.querySelector('strong').textContent=(i?'Demain':'Aujourd’hui')+' · J'+day
    button.querySelector('em').textContent=planning.day(day)?.name || paliers.day(day)?.name || ''
    const orders=dispatchList(day)
    const sent=i?0:orders.reduce((sum,o)=>sum+orderRefs(o).filter(n=>outcomes.get(n)?.dock===o.dock).length,0)
    const arrivals=dailyLoads(dayPlan(day))
    const label=i?'à préparer':shift.elapsed>=closing?'en report':'à expédier'
    button.querySelector('span').textContent=(requested(orders)-sent)+' colis '+label+(arrivals?' · '+arrivals+' entrées prévues':'')
  }
}
const stockSearch=document.querySelector('#stock-search')
const stockState=document.querySelector('#stock-state')
const stockTools=document.querySelector('#stock-tools')
function prepareStockText(text) {
  return String(text).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase()
}
function renderStock(panel) {
  const items=pallets.filter(p=>p.bill && p.active && !p.lost && !p.loose?.broken && !p.lanBroken && !p.shipped && !p.outbound)
    .sort((a,b)=>a.bill.number-b.bill.number)
  const tracking=purchases.has('scanner')
  stockTools.hidden=!tracking || orderTab!=='stock'
  const query=tracking?prepareStockText(stockSearch.value).trim():''
  const visible=items.filter(p=>{
    if(!tracking) return true
    if(stockState.value==='reserved' && !p.bill.dock) return false
    if(stockState.value==='free' && p.bill.dock) return false
    const bill=p.bill
    return prepareStockText([bill.ref,bill.goods,bill.client || '',p.bay?bayLabel(p):importsYard.at(p),tierName[p.tier]].join(' ')).includes(query)
  })
  const free=items.filter(p=>!p.bill.dock).length
  const tomorrow=free?ordersOn(shift.day+1):[]
  const quantities=(total,held)=>(total-held)+' en réserve · '+held+(held>1?' réservés':' réservé')
  document.querySelector('#order-summary').textContent=quantities(items.length,items.length-free)
  const next=dayPlan(shift.day).times.find(t=>t>shift.elapsed)
  panel.innerHTML=`<div class="stock-total">${tracking?`${visible.length} sur ${items.length} colis · ${stockCount()} rangés / ${storageCapacity()} places`:
    `${items.length} colis présents · ${shift.pending+importStock.pending()} en attente`}
    <span>${next?'Prochaine entrée à '+clockLabel(next):'Aucune autre entrée prévue ce jour'}</span></div>`+
    products.map(product=>{
      const loads=visible.filter(p=>p.bill.goods===product.goods)
      if(tracking && !loads.length) return ''
      const held=loads.filter(p=>!!p.bill.dock).length
      return `<section class="stock-group" style="--route:${product.color}">
        <div>${goodsIcon.badge(product)}<strong>${product.goods}</strong>
          <span>${quantities(loads.length,held)}</span></div>
        ${loads.map(p=>{
          const b=p.bill
          const order=orderFor(b.number)
          const location=orderLine(order,b.number,true).text
          return `<div class="stock-line"><strong>${b.ref}</strong><small>Lot J${b.received || b.day}</small>
            <span>${location}</span><b>${b.dock?'N° '+order.code+' · '+b.dock:heldForTomorrow(p,tomorrow)?'Réserve J'+(shift.day+1):'En réserve'}</b>
            <div class="stock-state">${parcelMeters(p)}</div></div>`
        }).join('')}
      </section>`
    }).join('')+(tracking && !visible.length?'<p>Aucun colis correspondant.</p>':'')
}
for(const input of [stockSearch,stockState]) input.oninput=()=>renderStock(document.querySelector('#stock-list'))
const supplyPanel=document.querySelector('#supply')
const checkout=document.querySelector('#buy-products')
const note=document.querySelector('#purchase-note')
const productList=document.querySelector('#products')
productList.innerHTML=products.map(({sku,color,goods,price,mass,handling})=>`
  <div class="product" style="--route:${color}">
    ${goodsIcon.badge({sku,color,goods})}
    <div class="product-name"><strong>${goods}</strong><small>${euros.format(price)} / colis${mass?` · ${mass} kg`:''}</small>
      ${handling?`<small class="handling">${handling}</small>`:''}</div>
    <div class="product-stat"><small>En réserve</small><b class="free"></b></div>
    <div class="product-stat"><small>En route</small><b class="transit"></b></div>
    <div class="product-stat"><small>À acheter</small><b class="shortage"></b><small class="for-tomorrow" hidden></small></div>
    <div class="stepper">
      <button aria-label="Retirer un colis de ${goods}" data-step="-1">−</button>
      <input type="number" id="qty-${sku}" min="0" max="99" step="1" value="0" aria-label="Quantité de ${goods}">
      <button aria-label="Ajouter un colis de ${goods}" data-step="1">+</button>
    </div>
    <strong class="line-price"></strong>
    <button class="remove-product" aria-label="Retirer ${goods} du panier" title="Retirer du panier">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3m-10 0 1.5 15h11L19 6M10 10v7m4-7v7"/></svg>
    </button>
  </div>`).join('')
const productRows=[...productList.children]
const quantities=productRows.map(row=>row.querySelector('input'))
const productType=document.querySelector('#product-type')
const productSort=document.querySelector('#product-sort')
const shopTabs=[...supplyPanel.querySelectorAll('button[data-shelf]')]
const shopFilters=document.querySelector('#supply-jump')
const basketView=document.querySelector('#basket-view')
const deliveryTime=document.querySelector('#delivery-time')
const shopHead=document.querySelector('#basket-head')
const lastFilter={cartons:'all',special:'all'}
let shopShelf='cartons',lastShelf='cartons'
const productShelf=item=>item.special?'special':'cartons'
// Les indices du catalogue servent aussi aux lots sauvegardés et au réseau.
// Déplacer les mêmes lignes conserve l'unique champ de quantité de chaque article.
const alphabeticalProducts=products.map((item,i)=>i).sort((a,b)=>
  products[a].goods.localeCompare(products[b].goods,'fr'))
const productOptions=alphabeticalProducts.map(i=>{
  const item=products[i]
  const opt=new Option(item.goods,item.sku)
  productType.querySelector('optgroup').append(opt)
  return {item,opt}
})
function sortProducts() {
  const rows=productSort.value==='catalog'?productRows:alphabeticalProducts.map(i=>productRows[i])
  productList.replaceChildren(...(productSort.value==='za'?rows.slice().reverse():rows))
}
function resetShop() {
  clearBasket()
  lastFilter.cartons=lastFilter.special='all'
  shopShelf=lastShelf='cartons'
  productType.value='all'
  productSort.value='catalog'
  sortProducts()
}
function filterProducts() {
  const diesel=yard.owned('diesel')
  const icon=document.querySelector('#type-icon')
  for(const {item,opt} of productOptions) {
    const hidden=productShelf(item)!==shopShelf || item===freight.block && !diesel
    if(opt.hidden!==hidden) opt.disabled=opt.hidden=hidden
    if(hidden && opt.selected) productType.value=lastFilter[shopShelf]='all'
  }
  const type=productType.value
  if(icon.dataset.type!==type) {
    icon.dataset.type=type
    const item=products.find(item=>item.sku===type)
    icon.innerHTML=item?goodsIcon.badge(item):
      '<svg viewBox="0 0 20 20"><path d="M2 2H8V8H2ZM12 2H18V8H12ZM2 12H8V18H2ZM12 12H18V18H12Z"/></svg>'
  }
  let count=0
  productRows.forEach((row,i)=>{
    const item=products[i]
    row.hidden=productShelf(item)!==shopShelf || type!=='all' && item.sku!==type || item===freight.block && !diesel
    if(!row.hidden) count++
  })
  document.querySelector('#supply-results').textContent=count+(count>1?' références':' référence')
}
function renderShopView() {
  const cart=shopShelf==='cart'
  supplyPanel.dataset.shelf=shopShelf
  for(const b of shopTabs) b.setAttribute('aria-pressed',String(b.dataset.shelf===shopShelf))
  shopFilters.hidden=cart
  shopHead.hidden=!cart
  if(!cart) filterProducts()
  renderBasket()
}
function changeShelf(shelf) {
  if(shelf!==shopShelf) effects.play('click',.48)
  shopShelf=shelf
  if(shelf!=='cart') {
    lastShelf=shelf
    productType.value=lastFilter[shelf]
  }
  renderShopView()
  updateShopHint()
  document.querySelector('#order-content').scrollTop=0
}
for(const button of shopTabs) button.onclick=()=>changeShelf(button.dataset.shelf)
document.querySelector('#continue-shopping').onclick=()=>{
  changeShelf(lastShelf)
  document.querySelector('#shop-'+lastShelf).focus({preventScroll:true})
}
productType.onchange=()=>{
  lastFilter[shopShelf]=productType.value
  changeShelf(shopShelf)
}
productSort.onchange=()=>{sortProducts();changeShelf(shopShelf)}
function updateShopHint() {
  document.querySelector('#tablet-hint').textContent=shopShelf==='cart'?
    'L’heure prévue suit l’horloge du jeu jusqu’à la validation. Une arrivée après 18 h est reportée au lendemain.':
    '« À acheter » couvre le jour et les reports. Le supplément pour demain tient compte du stock et des arrivages.'
}
function clearBasket() {
  for(const input of quantities) input.value='0'
  note.textContent=''
}
function arrivalLabel(eta=arrivalOf(shift)) {
  return 'J'+eta.day+' à '+clockLabel(eta.arrival)
}
function renderArrival(closed=false) {
  const eta=arrivalOf(shift)
  deliveryTime.dataset.day=eta.day
  deliveryTime.textContent=closed?'Indisponible':arrivalLabel(eta)
}
function basketTotals() {
  const qty=quantities.map(input=>input.valueAsNumber)
  const valid=quantities.every(input=>input.validity.valid && input.value!=='')
  const count=qty.reduce((n,q)=>n+q,0)
  const cost=qty.reduce((n,q,i)=>n+q*products[i].price,0)
  const cash=statement(shift.day).cash
  const closed=!front.hidden || shift.elapsed>=closing || shift.day<shift.stockDay
  const error=closed?'Boutique fermée · Réouverture demain':
    !valid?'Quantités entières de 0 à 99 par produit':count && cost>cash?'Trésorerie insuffisante':''
  return {qty,count,cost,cash,error,valid,closed}
}
function renderBasket() {
  const {qty,count,cost,cash,error,valid,closed}=basketTotals()
  const cart=shopShelf==='cart'
  const pending=lanRole==='guest' && lanPendingOrder?.action==='supplies'
  const locked=closed || pending
  document.querySelector('#budget').textContent=euros.format(cash)
  document.querySelector('#cart-count').textContent=valid?count:'!'
  document.querySelector('#cart-cost').textContent=valid?euros.format(cost):'—'
  checkout.disabled=!!error || !count || lanRole==='guest' && !!lanPendingOrder
  let lines=0
  productRows.forEach((row,i)=>{
    const input=quantities[i]
    input.disabled=locked
    row.classList.toggle('chosen',!cart && qty[i]>0)
    row.querySelector('[data-step="-1"]').disabled=locked || qty[i]<=0
    row.querySelector('[data-step="1"]').disabled=locked || qty[i]>=99
    if(!cart) return
    // Ne pas évincer la ligne pendant la saisie d'un nombre ou sa correction.
    row.hidden=qty[i]===0 && input!==document.activeElement
    if(row.hidden) return
    lines++
    row.querySelector('.remove-product').disabled=locked
    row.querySelector('.line-price').textContent=input.validity.valid && input.value!==''?
      euros.format(qty[i]*products[i].price):'—'
  })
  document.querySelector('#basket-empty').hidden=!cart || !!lines || !!note.textContent
  basketView.hidden=!cart || !lines
  if(!cart || !lines) return
  const balance=document.querySelector('#basket-balance')
  balance.textContent=valid?euros.format(cash-cost):'—'
  balance.classList.toggle('warning',valid && cash<cost)
  document.querySelector('#basket-units').textContent=valid?count:'—'
  document.querySelector('#basket').textContent=valid?euros.format(cost):'—'
  renderArrival(closed)
  document.querySelector('#basket-alert').textContent=error
  checkout.textContent=pending?'Envoi en cours…':'Commander'
}
function renderSupply(orders) {
  const {rows}=supplyNeeds(orders)
  const extra=shift.day>=shift.stockDay?tomorrowShortages(orders,rows):[]
  productRows.forEach((row,i)=>{
    const {free,pending,missing}=rows[i]
    row.querySelector('.free').textContent=free
    row.querySelector('.transit').textContent=pending
    const shortage=row.querySelector('.shortage')
    shortage.textContent=missing
    shortage.classList.toggle('needed',missing>0)
    const tomorrow=row.querySelector('.for-tomorrow')
    const amount=extra[i]?.qty || 0
    tomorrow.hidden=!amount
    tomorrow.textContent=amount?'+'+amount+' pour demain':''
  })
  renderShopView()
}
function editBasket() {
  if(lanMarketNote.hasAttribute('data-supplies') && !lanPendingOrder) lanMarketNote.textContent=''
  note.textContent=''
  renderBasket()
}
productList.oninput=editBasket
productList.onfocusout=e=>{
  if(shopShelf==='cart' && e.target.matches('input') && e.target.valueAsNumber===0) renderBasket()
}
productList.onclick=e=>{
  const button=e.target.closest('button')
  if(!button || button.disabled) return
  const input=button.closest('.product').querySelector('input')
  if(button.classList.contains('remove-product')) input.value='0'
  else input.stepUp(Number(button.dataset.step))
  effects.play('click',.44)
  editBasket()
}
function buySupplies(qty) {
  if(!careerMode || shift.onDuty===false || shift.elapsed>=closing || shift.day<shift.stockDay ||
    !Array.isArray(qty) || ![7,15,products.length].includes(qty.length) ||
    (qty[products.indexOf(freight.block)] && !yard.owned('diesel')) ||
    !qty.every(q=>Number.isInteger(q) && q>=0 && q<=99)) return null
  const count=qty.reduce((sum,q)=>sum+q,0)
  const cost=qty.reduce((sum,q,i)=>sum+q*products[i].price,0)
  if(!count || cost>statement(shift.day).cash) return null
  const {base,lots}=shift.supply
  const last=lots.at(-1)
  let first=last?last.first+last.qty:base+1
  qty.forEach((q,product)=>{
    if(!q) return
    lots.push({first,product,qty:q,price:products[product].price,day:shift.day,elapsed:shift.elapsed})
    first+=q
  })
  schedules.delete(shift.supply)
  clockTime.textContent=''
  updateClock()
  updateCash()
  saveCareer()
  if(lanRole==='host') notifyLanBusiness()
  return {count,cost}
}
function supplyReceiptText({count,cost}) {
  return `Commande confirmée · ${count} colis · ${euros.format(cost)} · Livraison prévue ${arrivalLabel()}`
}
function supplyReceipt(receipt) {
  effects.play('confirm',.63)
  clearBasket()
  note.textContent=supplyReceiptText(receipt)
}
checkout.onclick=()=>{
  if(!careerMode || !tablet.open || orderTab!=='shop') return
  const {qty,count,error}=basketTotals()
  if(error || !count) return
  if(lanRole==='guest') {
    requestLanOrder({action:'supplies',qty})
    renderBasket()
    return
  }
  const receipt=buySupplies(qty)
  if(!receipt) return
  supplyReceipt(receipt)
  update()
  renderOrders(true)
}
function contractStatus(offer,rating) {
  const records=shift.contracts || []
  const active=records.find(c=>c.slot===offer.slot && c.accepted)
  if(active) {
    const first=active.day+1, elapsed=Math.max(0,shift.day-first)
    let next=first+Math.ceil(elapsed/contractCycle)*contractCycle
    if(next===shift.day) next+=contractCycle
    return {label:'Signé',signed:true,day:next}
  }
  const rejected=records.findLast(c=>c.slot===offer.slot)
  if(rejected && shift.day<rejected.day+contractCycle)
    return {label:'Refusé',text:`Nouvelle offre le jour ${rejected.day+contractCycle}.`}
  const firstDay=Math.max(2,shift.stockDay)
  if(shift.day<firstDay)
    return {label:'À venir',text:`Offre accessible à partir du jour ${firstDay}.`}
  if(shift.elapsed>=closing)
    return {label:'Offre fermée',text:'Les signatures reprennent pendant le prochain service.'}
  if(rating<offer.rating)
    return {label:'À débloquer',text:`Réputation requise · ${stars(offer.rating)} ★`}
  if(!paliers.canSign(offer)) return {label:'Programme complet',text:'La charge prévue est déjà élevée. Réessayez demain.'}
  return {label:'À signer',offered:true,day:shift.day+1}
}
const contractOrderButton=(order,label)=>`<button type="button" data-contract-order="${order.code}"
  data-order-day="${Math.max(order.day,shift.day)}">${label}</button>`
function renderContractMission(order) {
  const refs=orderRefs(order)
  const delivered=refs.filter(n=>outcomes.get(n)?.dock===order.dock).length
  const missing=order.size-refs.length
  const late=delivered<order.size && isLate(order,shift.day,shift.elapsed)
  return `<section class="contract-mission">
    <div><strong>Commande ${order.code}</strong><small>Jour ${order.day} · Quai ${order.dock} · ${shippingMethod(order.dock)}</small></div>
    <div class="contract-progress"><strong>${delivered} / ${order.size} palettes livrées</strong>
      ${missing?`<small>${missing} à réserver</small>`:''}
      ${late?'<small class="warning">Report à livrer</small>':''}</div>
    ${contractOrderButton(order,'Voir la commande')}
  </section>`
}
let contractsMarkup=''
function renderContracts(panel,orders) {
  const {rating}=statement(shift.day)
  document.querySelector('#order-summary').textContent=
    (shift.contracts || []).filter(record=>record.accepted).length+' / '+contractOffers.length+' contrats signés'
  const intro=`<section class="contract-guide" aria-labelledby="contract-guide-title">
    <h3 id="contract-guide-title">Des commandes régulières</h3>
    <p>Signez pour recevoir une commande le lendemain, puis tous les ${contractCycle} jours.</p>
    <ol>
      <li><strong>Stock.</strong> Achetez les produits manquants et gardez-les en réserve.</li>
      <li><strong>Réservation.</strong> Après le pointage, repérez les références dans <b>Commandes</b>.</li>
      <li><strong>Expédition.</strong> Déposez les palettes au quai indiqué. Le paiement se fait au transfert du colis.</li>
    </ol>
    <div class="contract-actions">
      <button type="button" data-contract-shop>Ouvrir la boutique</button>
      ${front.hidden && mayWork()?'<button type="button" data-contract-cour aria-haspopup="dialog">Contrats de cour</button>':''}
    </div>
  </section>`
  const html=intro+contractOffers.map(offer=>{
    const product=products.find(product=>product.sku===offer.sku)
    const {offered,signed,label,text,day}=contractStatus(offer,rating)
    const dock=contractDock(offer,day ?? shift.day+1)
    const missions=orders.filter(order=>order.slot===offer.slot && reservations.has(order.index))
    const forecast=signed && day<=lastOrderDayForCommands() &&
      specialOrders(day,shift).find(order=>order.slot===offer.slot)
    return `<article class="contract" style="--route:${product.color}">
      <div class="contract-head">${goodsIcon.badge(product)}
        <h3>${offer.client}</h3><span class="contract-state"${signed?' data-signed':''}>${label}</span></div>
      <dl class="contract-terms">
        <div><dt>À préparer</dt><dd>${offer.size} ${offer.size===1?'palette':'palettes'} · ${product.goods}</dd></div>
        <div><dt>À expédier</dt><dd>Quai ${dock} · ${shippingMethod(dock)}</dd></div>
        <div><dt>Recette le jour prévu</dt><dd>${euros.format(offer.rate*offer.size)} par commande</dd><small>Report · −20 %<br>État sous 70 % · jusqu’à −25 % par colis</small></div>
      </dl>
      ${missions.map(renderContractMission).join('')}
      <div class="contract-status">
        <div>${day?`<strong>${signed?'Prochaine commande':'Première commande'}</strong>
          <small>Jour ${day} · Dès le pointage</small>`:`<span>${text}</span>`}</div>
        ${offered?`<div class="contract-actions">
          <button type="button" data-contract="${offer.slot}" data-decision="refuse">Refuser l’offre</button>
          <button type="button" class="primary" data-contract="${offer.slot}" data-decision="sign">Signer le contrat</button></div>`:''}
        ${forecast?contractOrderButton(forecast,'Voir la prévision'):''}
      </div>
    </article>`
  }).join('')
  if(contractsMarkup!==html) {
    panel.innerHTML=html
    contractsMarkup=html
  }
}
function decideContract(slot,accepted) {
  const offer=contractOffers[slot]
  if(!careerMode || shift.onDuty===false || !offer || typeof accepted!=='boolean' ||
    !contractStatus(offer,statement(shift.day).rating).offered) return false
  shift.contracts??=[]
  shift.contracts.push({slot,day:shift.day,accepted})
  schedules.delete(shift.supply)
  advanceCampaign()
  renderDeliveryHud()
  saveCareer()
  if(lanRole==='host') notifyLanBusiness()
  return true
}
document.querySelector('#contracts').onclick=e=>{
  const button=e.target.closest('button')
  if(!button || !tablet.open || orderTab!=='contracts') return
  if(button.hasAttribute('data-contract-cour')) return contratsCour.fromTablet('contracts')
  if(button.hasAttribute('data-contract-shop')) {
    selectOrderTab('shop')
    document.querySelector('#show-shop').focus({preventScroll:true})
    return
  }
  if(button.dataset.contractOrder) {
    orderDay=Number(button.dataset.orderDay)
    selectOrderTab('orders',button.dataset.contractOrder)
    const card=document.querySelector('[data-contract-target]')
    card?.focus({preventScroll:true})
    card?.scrollIntoView({block:'nearest'})
    return
  }
  if(button.dataset.contract===undefined || !front.hidden) return
  const slot=Number(button.dataset.contract),accepted=button.dataset.decision==='sign'
  if(lanRole==='guest') {
    requestLanOrder({action:'contract',slot,accepted})
    return
  }
  if(!decideContract(slot,accepted)) return
  renderOrders(true)
  document.querySelector('#show-contracts').focus({preventScroll:true})
}
function lastOrderDayForCommands() {
  return shift.day>=shift.stockDay?shift.day+1:shift.day
}
function firstOrderDay() {
  return orderTab==='orders'?shift.day:1
}
function lastOrderDay() {
  return orderTab==='orders'?lastOrderDayForCommands():shift.day
}
// Keep the current reading position and calendar buttons during live updates.
function renderOrders(live=false) {
  tabletDirty=false
  const content=document.querySelector('#order-content')
  const scroll=live?content.scrollTop:0
  const focusedIncident=live?document.activeElement?.dataset.handleIncident:null
  const currentOnly=['stock','shop','contracts','campaign','equipment'].includes(orderTab)
  if(currentOnly) orderDay=shift.day
  orderDay=clamp(orderDay,firstOrderDay(),lastOrderDay())
  renderCalendar()
  freightUi.render()
  handlingView.renderOffer()
  const issues=incidentsFor(orderDay)
  const orders=dispatchList(orderDay)
  const cards=orders.map(orderCard)
  const total=cards.reduce((sum,c)=>sum+c.count,0)
  document.querySelector('#order-day').textContent='Jour '+orderDay
  document.querySelector('#previous-day').disabled=orderDay===firstOrderDay() || currentOnly
  document.querySelector('#following-day').disabled=orderDay===lastOrderDay()
  tabletTime.textContent=clockLabel(shift.elapsed)
  document.querySelector('#order-summary').textContent=orderDay>shift.day?
    requested(orders)+' colis à préparer':total+' / '+requested(orders)+' colis conformes'
  for(const name of orderTabs)
    document.querySelector('#show-'+name).setAttribute('aria-pressed',String(orderTab===name))
  const badge=document.querySelector('#incident-count')
  const unread=issues.filter(e=>!handledIncidents.has(e.number)).length
  const incidentCount=unread?String(unread):''
  if(badge.textContent!==incidentCount) badge.textContent=incidentCount
  badge.classList.toggle('alert',unread>0)
  const list=document.querySelector('#order-list')
  const log=document.querySelector('#incident-list')
  const hourly=dayPlan(orderDay)===hourlyPlan
  const stock=document.querySelector('#stock-list')
  supplyPanel.hidden=orderTab!=='shop'
  if(!supplyPanel.hidden) renderSupply(orders)
  stock.hidden=orderTab!=='stock'
  if(!stock.hidden) renderStock(stock)
  else stockTools.hidden=true
  const contracts=document.querySelector('#contracts')
  contracts.hidden=orderTab!=='contracts'
  if(!contracts.hidden) renderContracts(contracts,orders)
  const equipmentTab=document.querySelector('#equipment-tab')
  equipmentTab.hidden=orderTab!=='equipment'
  if(!equipmentTab.hidden) renderLanEquipment(equipmentTab)
  const campaignTab=document.querySelector('#campaign-tab')
  campaignTab.hidden=orderTab!=='campaign'
  if(!campaignTab.hidden) renderCampaign(campaignTab)
  list.classList.toggle('hourly',hourly || orderDay>=shift.stockDay)
  list.hidden=orderTab!=='orders'
  log.hidden=orderTab!=='incidents'
  document.querySelector('#finance').hidden=orderTab!=='finance'
  list.innerHTML=cards.map(card=>card.html).join('')
  log.innerHTML=issues.map(e=>{
    const order=orderFor(e.number)
    const ref='Q'+String(e.number).padStart(3,'0')
    const handled=handledIncidents.has(e.number)
    return `<div class="incident${handled?' handled':''}">
      <div><small>${clockLabel(e.elapsed)} · ${order.code?'N° '+order.code:'Réserve'} · ${order.client || order.goods}</small>
      <strong>${ref}</strong> · ${incidentText(e)}
      ${!e.dock && e.day>=economyStart?'<small>Aucun paiement · Pénalité de casse −100 €</small>':''}</div>${incidentAction(e.number,ref)}</div>`
  }).join('') || 'Aucun incident enregistré ce jour.'
  if(orderTab==='finance') renderFinance()
  if(orderTab==='shop') updateShopHint()
  else document.querySelector('#tablet-hint').textContent={
    contracts:'Cinq signatures débloquent les contrats à E03 au chapitre L’expansion.',
    stock:'Les réserves utiles demain restent au dépôt. Autre départ sans commande · −50 €.',
    orders:orderDay>shift.day?'Gardez les colis en réserve. Les expéditions de J'+orderDay+' commencent après le pointage de demain.':
      total?'Montants hors primes. Retrouvez les primes et les pénalités dans Finances.':
      orderDay>=shift.stockDay?'Expédiez dans l’ordre de votre choix au quai indiqué. +'+sortingBonus+' € par colis rangé en rayon puis livré le jour prévu.':hourly?'+'+sortingBonus+' € si le premier colis est en rayon à l’heure du second, puis expédié à temps au bon quai.':
      'Validation au transfert du colis, au quai prévu.',
    incidents:'Traitez les alertes une par une. Les incidents traités restent dans le journal.',
    finance:'Retard −20 % · Mauvais quai −50 € · Casse −100 €',
    campaign:'Les objectifs et les succès sont sauvegardés avec cette carrière.',
    equipment:'Le matériel du chariot est individuel. Les équipements du dépôt et le budget sont communs.'
  }[orderTab]
  if(focusedIncident && ['orders','incidents'].includes(orderTab)) {
    const panel=orderTab==='incidents'?log:list
    const target=panel.querySelector(`[data-handle-incident="${focusedIncident}"]`) ||
      document.querySelector('#show-'+orderTab)
    target.focus({preventScroll:true})
  }
  const notice=document.querySelector('#operation-notice')
  notice.hidden=orderTab!=='orders'
  if(!notice.hidden) notice.innerHTML=eventDescription(orderDay)
  content.scrollTop=scroll
}
function openOrders() {
  if(!mayWork()) {walking.inform('Pointez au garage sud avant de consulter la tablette.');return}
  cancelRecovery()
  if(!careerMode || (!front.hidden && screenId!=='complete') || menu.open || tablet.open) return
  lanUpgrade=null
  keys.clear()
  saveCareer()
  orderDay=shift.day
  contractOrderFocus=null
  stockSearch.value=''
  stockState.value='all'
  orderTab=front.hidden?'orders':'finance'
  document.querySelector('#tablet-action').textContent=front.hidden?'Fermer':'Retour'
  renderOrders()
  tablet.showModal()
  effects.play('open',.61)
  syncDriverPointer()
}
function closeOrders() {
  if(!tablet.open) return
  keys.clear()
  tablet.close()
  effects.play('click',.45)
  if(!front.hidden) {
    if(lanRole) refreshSharedReport()
    document.querySelector('#review-day').focus()
    return
  }
  syncDriverPointer()
  document.activeElement.blur()
}
function changeOrderDay(step) {
  const day=clamp(orderDay+step,firstOrderDay(),lastOrderDay())
  if(day!==orderDay) effects.play('click',.50)
  orderDay=day
  contractOrderFocus=null
  renderOrders()
}
function selectOrderTab(name,contractCode=null) {
  if(name!==orderTab) effects.play('click',.52)
  if(name!=='equipment') lanUpgrade=null
  if(name==='campaign') careerPace.compare()
  if(name==='shop' && shopShelf==='cart' && quantities.every(input=>input.valueAsNumber===0)) {
    shopShelf=lastShelf='cartons'
    productType.value=lastFilter.cartons
  }
  orderTab=name
  contractOrderFocus=contractCode
  renderOrders()
}
ordersToggle.onclick=openOrders
document.querySelector('#review-day').onclick=openOrders
for(const name of orderTabs)
  document.querySelector('#show-'+name).onclick=()=>selectOrderTab(name)
document.querySelector('#previous-day').onclick=()=>changeOrderDay(-1)
document.querySelector('#following-day').onclick=()=>changeOrderDay(1)
document.querySelector('#close-tablet').onclick=closeOrders
document.querySelector('#leave-tablet').onclick=closeOrders
tablet.addEventListener('cancel',e=>{e.preventDefault();closeOrders()})
function handleIncident(number) {
  const event=outcomes.get(number)
  if(!event || handledIncidents.has(number)) return false
  const issue=incidentText(event)
  if(!issue) return false
  handledIncidents.add(number)
  if(instruction===incidentInstruction(number,issue)) {
    instruction=''
    if(front.hidden) update()
  }
  updateOrderAlert()
  if(shift.elapsed===closing) writeCareer(captureCareer())
  else saveCareer()
  if(lanRole==='host') notifyLanBusiness()
  return true
}
document.querySelector('#order-content').addEventListener('click',e=>{
  const button=e.target.closest('[data-handle-incident]')
  if(!button || !tablet.open) return
  const number=Number(button.dataset.handleIncident)
  if(lanRole==='guest') {
    requestLanOrder({action:'incident',number})
    return
  }
  if(!handleIncident(number)) return
  effects.play('click',.50)
  renderOrders(true)
})

// The scene belongs to both game modes. Save only simulation data and IDs,
// never meshes, materials or references into the physics world.
const saveKey='quai07.career',lanSaveKey='quai07.lanCareer'
let companyId
const currentSaveKey=()=>lanRole==='host'?lanSaveKey:saveKey
const saveStatus=document.querySelector('#save-status')
const palletNumbers=['x','z','a','vx','vz','tier','damage']
const palletFlags=['sorted','inbound','active','pushed','stored','shipped','lost']
const contacts=['u','v','angle','back','front','left','right']
const pick=(obj,names)=>Object.fromEntries(names.map(k=>[k,obj[k]]))
const idOf=obj=>obj?.id ?? null
const byId=(list,id)=>list.find(item=>item.id===id) ?? null
const bodyFields=['position','quaternion','velocity','angularVelocity']
function saveBody(body) {
  return bodyFields.map(k=>body[k].toArray())
}
// Wear is counted in points, independently of strap tension (damage).
// A load can remain on screen after losing its last point, until recycled.
function validParcelWear(wear,bill,broken) {
  if(wear===0) return true
  if(!bill || !Number.isSafeInteger(wear) || wear<0) return false
  const max=parcelHealth.max({bill})
  return wear<max || (wear===max && !!broken)
}
function savePallet(p) {
  const {fall:f,loose:l,box}=p
  return {
    id:p.id,bill:p.bill,...pick(p,palletNumbers),...pick(p,palletFlags),
    ...(p.motion?{motion:[...p.motion]}:{}),
    bay:idOf(p.bay),destination:idOf(p.destination),hit:!!p.hit,wear:p.wear??0,
    fall:f && {dir:f.dir.toArray(),vy:f.vy,speed:f.speed,age:f.age,landed:f.landed,
      start:f.start?.toArray(),end:f.end?.toArray(),y:f.y,
      position:box.position.toArray(),rotation:box.quaternion.toArray()},
    loose:l && {base:l.base,still:l.still,age:l.age,broken:l.broken,
      body:saveBody(l.body),carton:l.carton?saveBody(l.carton):null}
  }
}
function captureCareer() {
  // The purchase lots are flat records. Copy them without serializing
  // the full supply ledger through structuredClone on every autosave.
  const {supply,...calendar}=shift
  const snapshot=structuredClone(calendar)
  // Keep optional fields absent across JSON and structured-clone exports.
  const field=floorWork.save(),connection=recharge.save()
  if(supply) snapshot.supply={base:supply.base,lots:supply.lots.map(lot=>({...lot}))}
  const data={
    version:10,depotLayout:2,cour:structuredClone(cour.state),companyId,legacyRowC,reservations:[...reservations].map(([id,refs])=>[id,[...refs]]),
    purchases:[...purchases.values()].map(({id,price,day})=>({id,price,day})),
    ...attendanceSave(),shift:snapshot,economyStart,legacyThrough,outcomes:[...outcomes.values()],
    handledIncidents:[...handledIncidents],campaign:structuredClone(campaign),
    ...(lanRole==='host'?{fleet:captureLanFleet()}:{}),
    ...(walking.active?{pedestrian:walking.save()}:{}),
    ...(field?{field}:{}),...(connection?{recharge:connection}:{}),
    x,z,heading,wide,driveGear,velocity,omega,steeringInput,lift,liftSpeed,bend,sideShift,mastTilt,
    yawTransfer,broken,delivered,instruction,base:fork.base,carry:fork.carry,
    cargo:cargo && {id:cargo.id,...pick(cargo,contacts),withdrawing:cargo.withdrawing},
    axes:axes.map(a=>[a.q,a.v]),head:{...head},spins:tyres.map(t=>t.rim.rotation.z),
    angle:beacon.rotation.y,pallets:pallets.map(savePallet),
    inlets:inlets.map(d=>({id:d.id,time:d.time,load:idOf(d.load),moving:d.moving})),
    exits:exits.map(d=>({id:d.id,time:d.time,load:idOf(d.load),
      ...(d.gag!==undefined?{gag:d.gag}:{}),
      startX:d.load?d.startX:0,startZ:d.load?d.startZ:0}))
  }
  // Une cabine réservée pour une charge de la veille reprend dès la
  // restauration, même si la sauvegarde tombe pendant le rangement du badge.
  if(shift.onDuty) {
    for(const t of [data,data.fleet?.guest,...(data.fleet?.extra || []).map(e=>e.guest)])
      if(t?.pedestrian?.resumeSeat) delete t.pedestrian
  }
  const park=yard.save()
  if(park) data.yard=park
  if(lanPeer) {
    lanPhysics.parkSnapshot(data)
    tandem.park(data)
  }
  return data
}
function validForkAdjustments(state) {
  const {sideShift:side=0,mastTilt:tilt=0}=state
  return Number.isFinite(side) && Math.abs(side)<=sideShiftLimit &&
    Number.isFinite(tilt) && tilt>=0 && tilt<=mastTiltLimit
}

// Reject unknown formats and incomplete snapshots before touching the scene.
function validSupply(s) {
  const {base,lots}=s.supply || {}
  if(!Number.isSafeInteger(base) || base<0 || !Array.isArray(lots)) return false
  if(s.day<s.stockDay) return !lots.length
  if(base<beforeDay(s.stockDay,s).loads || base>beforeDay(s.day+1,s).loads) return false
  let first=base+1,previous=0,groups=0,groupDay=0
  for(const lot of lots) {
    if(!Number.isInteger(lot.product) || !products[lot.product] ||
      lot.first!==first || !Number.isInteger(lot.qty) || lot.qty<1 || lot.qty>99 ||
      !Number.isSafeInteger(lot.day) || lot.day<s.stockDay || lot.day>s.day ||
      !Number.isFinite(lot.elapsed) || lot.elapsed<0 || lot.elapsed>=closing ||
      (lot.day===s.day && lot.elapsed>s.elapsed)) return false
    if(lot.price===0) {
      const group=planning.day(lot.day,s)?.group
      if(!group || groupDay===lot.day || lot.elapsed!==0 || lot.qty!==group.qty || lot.product!==group.product) return false
      groupDay=lot.day
      groups++
    } else if(lot.price!==products[lot.product].price) return false
    const time=(lot.day-1)*closing+lot.elapsed
    if(time<previous) return false
    previous=time
    first+=lot.qty
  }
  return groups===planning.counts(s.day+1,s).groups
}
// Read the saved building, independently of the scene currently on screen.
// Test centres, not the whole footprint. Overhangs and stacks are legal.
// Old contracts used the east opening between A and B. Remap just an
// in-flight conveyor origin, never the positions of free-standing stock.
const resumeSideZ=z=>Math.abs(z-westDockZ)<=exitWidth/2?z-westDockZ:z
function savedPositionIssue(s,rowCount,savedExits) {
  const back=northFor(rowCount)
  const job=handling.current(s.shift)
  const docks=semi.bays(job)
  const inside=(x,z,load=null)=>depotPlan.inside(x,z,back) || (s.cour && cour.exterior(x,z)) ||
    docks.some(d=>{
      const t=semi.time(job,d)
      return (t===2 && !semi.powered(job,d) || t<5 && load && semi.assigned(job,-load.bill.number-1)===d) &&
        d.side*x>sideWall && d.side*x<=sideWall+semi.gap+semi.length && Math.abs(z-d.z)<=semi.half
    })
  if(!inside(s.x,s.z)) return 'Chariot hors du dépôt'
  const visitors=[s.fleet?.guest,...(Array.isArray(s.fleet?.extra)?s.fleet.extra.map(v=>v?.guest):[])]
  if(visitors.some(g=>g && !inside(g.x,g.z))) return 'Chariot invité hors du dépôt'
  for(const p of [s.pedestrian,...visitors.map(v=>v?.pedestrian)])
    if(p && !inside(p.x,p.z) && !(s.cour && depotPlan.staff(p.x,p.z))) return 'Piéton hors du site'
  for(const p of [...(s.yard?.parked||[]),s.yard?.trailer,
    ...jack.saved(s.field?.tools)])
    if(p && !inside(p.x,p.z)) return 'Piéton ou véhicule hors du dépôt'
  for(const p of s.pallets) {
    if(!p.bill || p.lost || p.loose?.broken || p.fall) continue
    // On resuming, the conveyor recalculates the entire trajectory. Its
    // origin must be on the saved departure mark, even for a truck outside.
    const departure=s.exits.find(d=>d.load===p.id)
    if(departure) {
      const dock=byId(savedExits,departure.id)
      const z=dock===reliefDock?resumeSideZ(departure.startZ):departure.startZ+north-back
      if(onExit({x:departure.startX,z},dock)) continue
      return p.bill.ref+' · départ hors du quai '+dock.id
    }
    // Incoming loads also resume from the dock clock, not the stored pose.
    if(!p.active || p.inbound || p.shipped) continue
    const position=p.loose?.body[0]
    if(!inside(p.x,p.z,handling.taskLoad(p)?p:null) || (position && (!inside(position[0],position[2]) || position[1]<-1 || position[1]>8)))
      return p.bill.ref+' · palette hors du dépôt'
  }
  return ''
}
let verifiedJournal=null
function validCareer(s,reuseJournal=false,reportIssue=null) {
  if(!s?.shift || !validAttendance(s) || !floorWork.valid(s) || !floorWork.validRounds(s.shift) || !recharge.validSave(s)) return false
  if(s.cour!==undefined && !cour.valid(s.cour,s.shift.day)) return false
  if(!Array.isArray(s.pallets) || !contratsCour.validLoads(s.cour?.job,s.pallets)) return false
  if(s.yard!==undefined && (!yard.valid(s.yard,s.shift.day) || !s.fleet && s.yard.active.slice(1).some(id=>id!==yard.starter(s.yard)))) return false
  if(s.pedestrian!==undefined && !walking.valid(s)) return false
  if(s.shift.blocks?.length && !s.yard?.purchases?.some(e=>e.id==='diesel')) return false
  if((s.base===tiers[3] || s.lift>levels[3]+.01) && s.yard?.active[0]!=='retract') return false
  if(s.lift>highReach+.01) return false
  const list=(a,n)=>Array.isArray(a) && a.length===n
  const vector=(a,n)=>list(a,n) && a.every(Number.isFinite)
  const numbers=(o,fields)=>fields.every(k=>Number.isFinite(o[k]))
  const matches=(a,items)=>list(a,items.length) && a.every((v,i)=>v.id===items[i].id)
  const ref=(items,id)=>id===null || !!byId(items,id)
  const body=b=>list(b,4) && b.every((v,i)=>vector(v,i===1?4:3))
  const savedExits=dockHasOpened(s.shift)?baseExits.concat(reliefDock):baseExits
  if(s.version!==10 || (s.companyId!==undefined && (typeof s.companyId!=='string' || !/^[0-9a-f]{32}$/.test(s.companyId))) ||
    typeof s.legacyRowC!=='boolean' || !Number.isSafeInteger(s.shift.stockDay) ||
    s.shift.stockDay<s.shift.flowDay || s.shift.stockDay>s.shift.day+1 || !Number.isSafeInteger(s.shift.flowDay) || s.shift.flowDay<1 ||
    s.shift.flowDay>s.shift.day+1 || !Number.isSafeInteger(s.economyStart) || s.economyStart<1 ||
    s.economyStart>s.shift.day+Number(s.shift.elapsed===closing) || !Number.isSafeInteger(s.shift.day) || s.shift.day<1 ||
    !Number.isFinite(s.shift.elapsed) || s.shift.elapsed<0 || s.shift.elapsed>closing ||
    !Number.isSafeInteger(s.shift.pending) || s.shift.pending<0 ||
    !Number.isSafeInteger(s.delivered) || s.delivered<0 || !validForkAdjustments(s) || !numbers(s,['x','z','heading','velocity','omega','steeringInput','lift',
    'liftSpeed','bend','yawTransfer','angle']) || !viewCycle.includes(s.wide) ||
    ![...tiers,palletHeight].includes(s.base) || typeof s.carry!=='boolean' ||
    s.driveGear!==undefined && ![1,2].includes(s.driveGear) ||
    typeof s.instruction!=='string' || !Number.isInteger(s.broken) || s.broken<0 ||
    !numbers(s.head,Object.keys(head)) || !vector(s.spins,tyres.length) ||
    !list(s.axes,axes.length) || !s.axes.every(a=>vector(a,2)) ||
    !Array.isArray(s.pallets) || s.pallets.length<freeLoads || s.pallets.length>poolLimit ||
    !s.pallets.every((p,i)=>p.id===i+1) || !matches(s.inlets,inlets) || !matches(s.exits,savedExits)) return false
  if(!Number.isSafeInteger(s.shift.freightDay) || s.shift.freightDay<1 || !planning.valid(s.shift) ||
     !freight.valid(s.shift) || !handling.valid(s.shift) || !handling.validLoads(s) || !validSupply(s.shift)) return false
  if(!importStock.valid(s.shift,false,s.yard || null) || !importsYard.validOrders(s.cour?.imports,s.shift)) return false
  if(dockHasOpened(s.shift) && (!Number.isSafeInteger(s.shift.campaignDockDay) ||
    s.shift.campaignDockDay<2 || s.shift.campaignDockDay>s.shift.day+1 ||
    !s.campaign || s.campaign.chapter<4 || !Array.isArray(s.shift.contracts) ||
    s.shift.contracts.filter(c=>c?.accepted).length!==contractOffers.length)) return false
  if(s.campaign!==undefined) {
    if(!s.campaign || !careerPace.valid(s.campaign.pace,s.shift.day)) return false
    const {chapter,acquiredDay,cleanStored,peakStock,deposits=[],rescue,paidBalance,contractTarget}=s.campaign
    const closedDate=d=>Number.isSafeInteger(d) && d>=s.economyStart &&
      (d<s.shift.day || (d===s.shift.day && s.shift.elapsed===closing))
    if(!Array.isArray(deposits) || deposits.length>2 ||
       deposits.some((d,i)=>!closedDate(d) || chapter!==5 || d<deposits[i-1] || (acquiredDay && d>acquiredDay)) ||
       (paidBalance!==undefined && (!acquiredDay || paidBalance!==acquisitionPrice-deposits.length*instalment)) ||
       (acquiredDay && deposits.length && paidBalance===undefined) ||
       (contractTarget!==undefined && (!Number.isSafeInteger(contractTarget) || contractTarget<1)) ||
       (rescue!==undefined && (!rescue || !closedDate(rescue.day) || !Number.isSafeInteger(rescue.amount) || rescue.amount<=0))) return false
    if(![1,2,3,4,5].includes(chapter) || (chapter>=4)!==dockHasOpened(s.shift) ||
      !Number.isSafeInteger(acquiredDay) || acquiredDay<0 || acquiredDay>s.shift.day ||
      (acquiredDay>0 && (chapter!==5 || (acquiredDay===s.shift.day && s.shift.elapsed!==closing))) ||
      !Number.isInteger(peakStock) || peakStock<0 || peakStock>100 || !Array.isArray(cleanStored) ||
      cleanStored.length>10 || new Set(cleanStored).size!==cleanStored.length ||
      cleanStored.some(n=>!Number.isSafeInteger(n) || n<1 || n>issuedCount(s.shift))) return false
  }
  if(s.shift.operationsDay!==undefined && (!Number.isSafeInteger(s.shift.operationsDay) || s.shift.operationsDay<1)) return false
  if(s.shift.damagedReceipt!=null && (!Number.isSafeInteger(s.shift.damagedReceipt) ||
    s.shift.damagedReceipt<1 || s.shift.damagedReceipt>issuedCount(s.shift))) return false
  if(!Array.isArray(s.purchases) || s.purchases.length>equipment.length ||
    new Set(s.purchases.map(p=>p.id)).size!==s.purchases.length ||
    s.purchases.some(p=>!equipment.some(item=>item.id===p.id && (item.price===p.price || equipmentPrice(item,s.campaign ?? null)===p.price)) ||
      !Number.isSafeInteger(p.day) || p.day<s.economyStart || p.day>s.shift.day ||
      (p.day===s.shift.day && s.shift.elapsed!==closing))) return false
  const bought=id=>s.purchases.find(p=>p.id===id)
  const rowC=bought('rackc'),rowD=bought('annex')
  if((s.legacyRowC && rowC) || (!s.legacyRowC && rowD && (!rowC || rowC.day>rowD.day))) return false
  const rowCount=storageRowCount(s.legacyRowC,bought)
  const savedBays=storageRows.slice(0,rowCount).flatMap(row=>row.bays)
  if(s.shift.energy!==undefined && (!Number.isFinite(s.shift.energy) || s.shift.energy<0 ||
    s.shift.energy>((s.yard?.active[0]??'base')==='base' && s.purchases.some(p=>p.id==='battery')?150:100))) return false
  if(s.cargo!==null && (!numbers(s.cargo,contacts) || typeof s.cargo.withdrawing!=='boolean' ||
    !byId(s.pallets,s.cargo.id)?.active)) return false
  if(s.fleet!==undefined && (typeof validLanFleet!=='function' || !validLanFleet(s.fleet,s.shift,s.pallets,s.yard))) return false
  const loads=[s.cargo?.id,s.fleet?.guest?.load?.id,...(s.fleet?.extra || []).map(e=>e.guest?.load?.id),...s.inlets.map(d=>d.load),...s.exits.map(d=>d.load)].filter(id=>id!=null)
  if(new Set(loads).size!==loads.length) return false
  for(const d of s.inlets) {
    if(!Number.isFinite(d.time) || d.time<0 || typeof d.moving!=='boolean' || (d.moving && d.time>=4.9) ||
      (d.load!==null && (!d.moving || !byId(s.pallets,d.load)?.inbound))) return false
  }
  for(const d of s.exits) {
    if(d.gag!==undefined && (!d.load || !byId(savedExits,d.id)?.tunnel || !tunnelGags.valid(d.gag))) return false
    if(!numbers(d,['time','startX','startZ']) || d.time<0 || d.time>=closedAt ||
      (d.load!==null && byId(s.pallets,d.load)?.shipped!==(d.time>=leavingAt))) return false
  }
  const issued=issuedCount(s.shift)
  if(!Number.isSafeInteger(issued) || issued<0 || !Number.isSafeInteger(s.legacyThrough) ||
    s.legacyThrough<0 || s.legacyThrough>issued || s.legacyThrough>beforeDay(s.shift.stockDay,s.shift).loads ||
    !Array.isArray(s.outcomes)) return false
  // Check that every opened call has one entry and every reserved load
  // belongs to the right customer and only one call, before rebuilding labels.
  if(!Array.isArray(s.reservations)) return false
  const first=beforeDay(s.shift.stockDay,s.shift).orders
  const currentPlan=dayPlan(s.shift.day,s.shift)
  const prior=planning.counts(s.shift.day,s.shift)
  const operation=operationsEvent(s.shift.day,s.shift)
  const {dailyOrdersFrom,timedThrough}=s.shift
  const daily=dailyOrdersFrom!==undefined
  if(daily && (!Number.isSafeInteger(dailyOrdersFrom) || dailyOrdersFrom<1 || dailyOrdersFrom>s.shift.day)) return false
  if(timedThrough!==undefined && (!daily || !Number.isFinite(timedThrough) || timedThrough<=0 ||
     timedThrough>(dailyOrdersFrom===s.shift.day?s.shift.elapsed:closing))) return false
  // Timed saves are checked against the exact set that existed at save time.
  // The next capture always includes every live request for this day.
  const through=daily?closing:s.shift.elapsed
  const cancelledNow=operation?.id==='cancel' &&
    currentPlan.orders.at(-1)[0]*minuteMs<=through
  const count=s.shift.day<s.shift.stockDay?0:beforeDay(s.shift.day,s.shift).orders-first+
    currentPlan.orders.filter(([t])=>t*minuteMs<=through).length-prior.missing-prior.cancel-Number(cancelledNow)-handling.removed(s.shift)
  const decisions=s.shift.contracts===undefined?[]:s.shift.contracts
  if(!Array.isArray(decisions)) return false
  const lastDecision=new Map()
  let contractCount=prior.urgent+Number(operation?.id==='urgent' && through>=operation.at*minuteMs)
  for(const decision of decisions) {
    const offer=contractOffers[decision?.slot]
    const last=lastDecision.get(decision?.slot)
    if(!Number.isInteger(decision?.slot) || !offer || typeof decision.accepted!=='boolean' ||
       !Number.isSafeInteger(decision.day) || decision.day<Math.max(2,s.shift.stockDay) || decision.day>s.shift.day ||
       (last && (last.accepted || decision.day<last.day+contractCycle))) return false
    lastDecision.set(decision.slot,decision)
    const offset=s.shift.day-decision.day-1
    if(decision.accepted && offset>=0)
      contractCount+=Math.floor(offset/contractCycle)+Number(offset%contractCycle!==0 || through>=offer.at*minuteMs)
  }
  if(count+contractCount!==s.reservations.length) return false
  // Only live writes can reuse a journal. Imports and reads always rebuild
  // the index. The clock and battery vary between writes, so compare the
  // actual number of issued receipts and opened calls as well as the ledger.
  const {elapsed,energy,supply,...calendar}=s.shift
  // validSupply checks every purchase. Only issued lots can be linked to
  // deliveries, so adding a new basket need not replay all past shipments.
  let end=supply.lots.length
  const conveyorIssued=issued-importStock.received(s.shift)
  while(end && supply.lots[end-1].first>conveyorIssued) end--
  const signature=reuseJournal && JSON.stringify([calendar,supply.base,issued,count,contractCount,
    s.legacyThrough,s.reservations,s.handledIncidents])
  let journal=signature && verifiedJournal?.signature===signature &&
    matchesLedger(verifiedJournal,supply.lots,end,s.outcomes) ? verifiedJournal : null
  if(!journal) {
    journal=checkJournal(s,issued,first,count,contractCount,savedExits)
    if(!journal) return false
    if(reuseJournal) verifiedJournal={...journal,signature,
      issuedLots:supply.lots.slice(0,end).map(packLot),events:s.outcomes.map(packOutcome)}
  }
  const {links,results}=journal
  let accounted=journal.settled
  const seen=new Set()
  for(const p of s.pallets) {
    const {loose:l,fall:f,bill}=p
    if(!freight.validMotion(p.motion)) return false
    if(p.wear!==undefined && !validParcelWear(p.wear,bill,p.lost || l?.broken || f)) return false
    if(bill===null) {
      if(p.active || p.inbound || p.shipped || f || l) return false
    } else if(handling.taskLoad(p)) {
      if(!Number.isSafeInteger(bill.number) || seen.has(bill.number)) return false
      seen.add(bill.number)
    } else {
      const n=bill.number
      if(!Number.isSafeInteger(n) || n<1 || n>issued || seen.has(n)) return false
      const expected=shipment(n,masses[(p.id-1)%masses.length],true,s.shift,links)
      if(!Object.keys(expected).every(key=>bill[key]===expected[key])) return false
      seen.add(n)
      // Departing trucks and broken cartons can remain visible after their
      // result is recorded. They must never count as a second live receipt.
      if(n>s.legacyThrough) {
        const lost=p.lost || !!l?.broken || !!f
        if(results.has(n)) {
          const shipped=results.get(n)!==null
          if(p.inbound || p.shipped!==shipped || lost===shipped) return false
        } else {
          if(p.active===p.inbound || p.shipped || lost) return false
          accounted++
        }
      }
    }
    if((p.hit!==undefined && typeof p.hit!=='boolean') || !numbers(p,palletNumbers) || !palletFlags.every(k=>typeof p[k]==='boolean') ||
      ![0,1,2,3].includes(p.tier) || !ref(savedBays,p.bay) || !ref(savedExits,p.destination) ||
      p.inbound!==s.inlets.some(d=>d.load===p.id)) return false
    if(l!==null && (!numbers(l,['base','still','age']) || typeof l.broken!=='boolean' ||
      !body(l.body) || (l.carton!==null && !body(l.carton)))) return false
    if(f!==null && (!numbers(f,['vy','speed','age']) || typeof f.landed!=='boolean' ||
      !vector(f.dir,3) || !vector(f.position,3) || !vector(f.rotation,4) ||
      (f.landed && (!vector(f.start,4) || !vector(f.end,4) || !Number.isFinite(f.y))))) return false
  }
  // Distinct numbers bounded by issued cover the entire range iff the
  // counts match. Only pre-journal saves may have unknown past departures.
  if(accounted!==issued-s.legacyThrough) return false
  const issue=savedPositionIssue(s,rowCount,savedExits)
  if(issue) reportIssue?.(issue)
  return !issue
}
function checkJournal(s,issued,first,count,contractCount,savedExits) {
  const links=new Map()
  const openingDays=new Map()
  const results=new Map(s.outcomes.map(event=>[event.number,event.dock]))
  if(results.size!==s.outcomes.length) return false
  let ordinary=0,nextRegular=first
  const extra=new Set()
  for(const entry of s.reservations) {
    if(!Array.isArray(entry) || entry.length!==2) return false
    const [id,refs]=entry
    if(!Number.isSafeInteger(id) || !Array.isArray(refs)) return false
    let order
    if(id>=0) {
      do { order=orderInfo(nextRegular++,s.shift) } while(order.cancelled)
      if(id!==order.index) return false
      ordinary++
    } else order=orderInfo(id,s.shift)
    if(!order || refs.filter(n=>!results.has(n) || results.get(n)===order.dock).length>order.size) return false
    openingDays.set(id,order.day)
    if(id<0) {
      if(extra.has(id) || order.day>s.shift.day || (order.day===s.shift.day && order.arrival>s.shift.elapsed)) return false
      extra.add(id)
    }
    for(const n of refs) {
      if(!Number.isSafeInteger(n) || n<1 || n>issued || links.has(n) ||
        receiptFor(n,s.shift)?.goods!==order.goods) return false
      links.set(n,id)
    }
  }
  if(ordinary!==count || extra.size!==contractCount) return false
  const handled=s.handledIncidents===undefined?[]:s.handledIncidents
  if(!Array.isArray(handled)) return false
  const reviewed=new Set(handled)
  if(reviewed.size!==handled.length) return false
  let settled=0
  for(const e of s.outcomes) {
    if(!validOutcomeCondition(e) || (e.intact!==undefined && typeof e.intact!=='boolean') ||
       typeof e.sorted!=='boolean' || !Number.isSafeInteger(e.number) || e.number<1 || e.number>issued ||
       !Number.isSafeInteger(e.day) || e.day>s.shift.day ||
       e.day<(openingDays.get(links.get(e.number)) ?? orderFor(e.number,s.shift,links).day) ||
       !Number.isFinite(e.elapsed) || e.elapsed<0 || e.elapsed>closing || (e.dock!==null && !byId(savedExits,e.dock))) return false
    if(reviewed.delete(e.number) && !incidentText(e,s.shift,links)) return false
    if(e.number>s.legacyThrough) settled++
  }
  if(reviewed.size) return false
  return {links,results,settled}
}
function restoreBody(body,data) {
  bodyFields.forEach((key,i)=>body[key].set(...data[i]))
  body.aabbNeedsUpdate=true
}
function restorePallet(p,s) {
  const {loose:l,fall:f}=s
  assignShipment(p,s.bill)
  freight.restore(p,s.motion)
  Object.assign(p,pick(s,palletNumbers),pick(s,palletFlags))
  p.hit=!!s.hit
  p.wear=s.wear??0
  p.bay=byId(bays,s.bay)
  p.destination=byId(exits,s.destination)
  if(l) {
    freePallet(p,l.base)
    if(l.carton) {
      splitLoad(p)
      restoreBody(p.loose.carton,l.carton)
    }
    restoreBody(p.loose.body,l.body)
    Object.assign(p.loose,pick(l,['still','age','broken']))
    bodyPose(p)
    trackLooseStock(p,p.loose.body.quaternion.vmult(vec(0,1,0)).y)
  }
  if(f) {
    const dir=new THREE.Vector3().fromArray(f.dir)
    p.fall={dir,axis:new THREE.Vector3(dir.z,0,-dir.x),...pick(f,['vy','speed','age','landed'])}
    if(f.landed) Object.assign(p.fall,{y:f.y,start:new THREE.Quaternion().fromArray(f.start),
      end:new THREE.Quaternion().fromArray(f.end)})
    scene.add(p.box)
    p.box.position.fromArray(f.position)
    p.box.quaternion.fromArray(f.rotation)
  }
  p.box.visible=!p.lost || !!f
  for(const band of p.box.children.slice(1,3)) band.visible=!p.lost && !l?.broken
}
function restoreCareer(s,view=s.wide) {
  if(s.companyId) companyId=s.companyId
  shift=structuredClone(s.shift)
  // An old game's current day and its three advertised forecasts are firm.
  shift.planning??=planning.create(Math.max(shift.stockDay+4,shift.day+4))
  campaign=structuredClone(s.campaign || newCampaign())
  legacyRowC=s.legacyRowC
  syncCampaignDock()
  for(const [id,refs] of s.reservations) {
    reservations.set(id,[...refs])
    for(const n of refs) assigned.set(n,id)
  }
  for(const p of s.purchases) {
    const item=equipment.find(item=>item.id===p.id)
    purchases.set(item.id,{...item,price:p.price,day:p.day})
  }
  yard.restore(s.yard)
  cour.reset(s.cour)
  syncEquipment()
  shift.energy??=batteryCapacity()
  economyStart=s.economyStart
  legacyThrough=s.legacyThrough
  for(const e of s.outcomes) {
    const event=pick(e,['number','day','elapsed','dock','sorted'])
    if(e.intact!==undefined) event.intact=e.intact
    if(e.condition!==undefined) event.condition=e.condition
    outcomes.set(e.number,event)
  }
  for(const number of s.handledIncidents || []) handledIncidents.add(number)
  updateOrderAlert()
  while(pallets.length<s.pallets.length) {
    recycle(addPallet())
  }
  ({x,z,heading,driveGear=1,velocity,omega,steeringInput,lift,liftSpeed,bend,
    sideShift=0,mastTilt=0,yawTransfer,broken,delivered,instruction}=s)
  fork.base=s.base
  fork.carry=s.carry
  axes.forEach((a,i)=>[a.q,a.v]=s.axes[i])
  wide=view
  if(view===s.wide) Object.assign(head,pick(s.head,Object.keys(head)))
  else resetDriver()
  s.pallets.forEach((saved,i)=>restorePallet(pallets[i],saved))
  cargo=byId(pallets,s.cargo?.id)
  if(cargo) Object.assign(cargo,pick(s.cargo,contacts),{withdrawing:s.cargo.withdrawing})
  if(lanRole==='host' && s.fleet) restoreLanFleet(s.fleet)
  contratsCour.restoreDeck()
  if(!s.campaign?.pace) careerPace.resumeOldCareer()
  tyres.forEach((t,i)=>t.rim.rotation.z=s.spins[i])
  animateWheels(0,0,0,0)
  beacon.rotation.y=s.angle
  for(const d of inlets) {
    const saved=byId(s.inlets,d.id)
    Object.assign(d,{time:saved.time,moving:saved.moving,load:byId(pallets,saved.load)})
    conveyor(d,0,0)
  }
  for(const d of exits) {
    const {load,time,startX,startZ,gag}=byId(s.exits,d.id)
    if(!load) continue
    // Rebuild the belt path from the original deposit, not the current
    // position on the belt. The shipped flag survives the departure.
    const p=byId(pallets,load)
    p.x=startX
    p.z=d===reliefDock?resumeSideZ(startZ):startZ
    startShipment(d,p,gag)
    d.time=time
    if(time>dockedAt && time<stowedAt) d.area=d.path
  }
  // Apply current placement rules to older saves without moving pallets
  // or revising past bonuses.
  for(const p of resting()) if(!p.outbound && !p.destination) locateStock(p)
  unload(0)
  dispatch(0)
  floorWork.restore(s.field)
  recharge.restore(s.recharge)
  if(s.pedestrian && lanRole!=='guest') walking.restore(s.pedestrian)
  else if(wide!==driverView) trackPlacement(0)
  if(!walking.active) {
    floorWork.release(false)
    recharge.drop(false)
  }
  if(!lanRole) floorWork.release(true)
}

let savedText=null,storageIssue='',nextSave=0
// Remember only the exact, verified strings for each mode and its closing
// slot. A different value (including an external edit) must be parsed again.
const verifiedSlots=new Map()
function rememberSlot(key,text,data) {
  const slot={text,day:data.shift.day,companyId:data.companyId}
  verifiedSlots.set(key,slot)
  return slot
}
function verifiedSlot(key,text) {
  if(!text) return null
  const known=verifiedSlots.get(key)
  if(known?.text===text) return known
  const data=parseCareer(text)
  return data && rememberSlot(key,text,data)
}
function readCareer() {
  try {
    savedText=serverOnly?dedicatedServer.read():localStorage.getItem(currentSaveKey())
  } catch {
    storageIssue='Stockage bloqué'
    return
  }
  if(savedText===null) return
  suspended=parseCareer(savedText)
  if(!suspended) storageIssue='Sauvegarde illisible'
  else rememberSlot(currentSaveKey(),savedText,suspended)
}
// Keep each local copy self-contained. For long ledgers, store the repeated
// columns once by position. Exports and the simulation use named fields.
function packLot(l) {
  return [l.first,l.product,l.qty,l.price,l.day,l.elapsed]
}
function packOutcome(e) {
  const row=[e.number,e.day,e.elapsed,e.dock,e.sorted]
  if(e.intact!==undefined) row.push(e.intact)
  if(e.condition!==undefined) row[6]=e.condition
  return row
}
// The compact rows are independent copies. Compare every column before
// reusing them, even if a record changed in place without changing length.
function matchesLedger({issuedLots,events},lots,end,outcomes) {
  if(end!==issuedLots.length || events.length!==outcomes.length) return false
  for(let i=0;i<end;i++) {
    const r=issuedLots[i],l=lots[i]
    if(l.first!==r[0] || l.product!==r[1] || l.qty!==r[2] ||
       l.price!==r[3] || l.day!==r[4] || l.elapsed!==r[5]) return false
  }
  for(let i=0;i<events.length;i++) {
    const r=events[i],e=outcomes[i]
    if(e.number!==r[0] || e.day!==r[1] || e.elapsed!==r[2] ||
       e.dock!==r[3] || e.sorted!==r[4] || e.intact!==r[5] || e.condition!==r[6]) return false
  }
  return true
}
function serializeCareer(data,journal=null) {
  const {supply}=data.shift
  if(data.outcomes.length<256 && supply.lots.length<256) return JSON.stringify(data)
  const lots=journal?journal.issuedLots.concat(supply.lots.slice(journal.issuedLots.length).map(packLot)):
    supply.lots.map(packLot)
  const results=journal?journal.events:data.outcomes.map(packOutcome)
  return JSON.stringify({...data,version:11,outcomes:results,shift:{...data.shift,supply:{...supply,lots}}})
}
function expandLedger(data) {
  data.shift.supply.lots=data.shift.supply.lots.map(row=>{
    if(!Array.isArray(row) || row.length!==6) throw Error('Lot incomplet')
    const [first,product,qty,price,day,elapsed]=row
    return {first,product,qty,price,day,elapsed}
  })
  data.outcomes=data.outcomes.map(row=>{
    if(!Array.isArray(row) || row.length<5 || row.length>7) throw Error('Résultat incomplet')
    const [number,day,elapsed,dock,sorted,intact,condition]=row
    const event={number,day,elapsed,dock,sorted,intact}
    if(row.length===7) {
      if(intact===null) delete event.intact
      event.condition=condition
    }
    return event
  })
  data.version=10
}
function parseCareer(text,reportIssue=null) {
  try {
    const data=JSON.parse(text)
    if(data?.version===11) expandLedger(data)
    // The old two-load mission becomes the first morning batch.
    if(data?.version===1 && data.pallets?.length===freeLoads &&
       data.delivered===data.pallets.filter(p=>p.shipped).length) {
      data.version=2
      data.shift={day:1,elapsed:legacyPlan.times[0],pending:legacyPlan.size-2}
    }
    if(data?.version===2) {
      // Old saves only knew the model slots. Assign distinct numbers from
      // the goods already released, without consuming pending arrivals.
      let n=issuedCount(data.shift)
      for(const p of [...data.pallets].reverse()) {
        p.bill=p.active || p.inbound || p.shipped || p.fall?
          shipment(n--,masses[(p.id-1)%masses.length],true,data.shift):null
      }
      data.version=3
    }
    if(data?.version===3) {
      // Previous saves did not record the destination or time of past departures.
      data.version=4
      data.legacyThrough=issuedCount(data.shift)
      data.outcomes=[]
      delete data.handledIncidents
    }
    if(data?.version===4) {
      // Start on the first playable day, never charge for earlier shifts.
      data.version=5
      data.economyStart=data.shift.day+Number(data.shift.elapsed===closing)
    }
    if(data?.version===5) {
      data.version=6
      data.purchases=[]
    }
    if(data?.version===6) {
      data.version=7
      data.shift.flowDay=data.shift.day+Number(data.shift.elapsed>0)
      for(const p of data.pallets) p.sorted=false
      for(const e of data.outcomes) e.sorted=false
    }
    if(data?.version===7) {
      data.version=8
      data.shift.stockDay=Math.max(data.shift.flowDay,data.shift.day+Number(data.shift.elapsed>0))
      data.reservations=[]
    }
    if(data?.version===8) {
      // Keep all receipts already due, including the queue behind occupied docks.
      const s=data.shift
      delete s.supply
      const base=s.day<s.stockDay?beforeDay(s.stockDay,s).loads:issuedCount(s)+s.pending
      for(const {bill} of data.pallets) if(bill) {
        delete bill.rack
        if(!bill.dock) bill.client=null
      }
      s.supply={base,lots:[]}
      data.version=9
    }
    // Finish old contracts with their original products, even if they are
    // still waiting when a new kind of shipment comes into rotation.
    if(data?.version===9 && data.shift.freightDay===undefined)
      data.shift.freightDay=Math.max(data.shift.stockDay+4,data.shift.day+1)
    if(data?.version===9 && data.shift.operationsDay===undefined)
      data.shift.operationsDay=Math.max(data.shift.stockDay+6,data.shift.day+1)
    if(data?.version===9) {
      // Older careers already used the full north section and its docks.
      data.legacyRowC=true
      data.version=10
    }
    if(data?.wide===2) data.wide=driverView
    if(data?.version===10) migrateDepot(data)
    if(data?.depotLayout!==2) return null
    if(validCareer(data,false,reportIssue)) return data
  } catch {}
  return null
}
function writeCareer(data) {
  if(lanRole==='guest') return
  const key=currentSaveKey()
  try {
    let issue='données incohérentes'
    if(!validCareer(data,true,message=>{issue=message})) {
      storageIssue='Sauvegarde refusée · '+issue
      return false
    }
  } catch {
    storageIssue='Sauvegarde refusée · données incohérentes'
    return false
  }
  suspended=data
  if(serverOnly) return dedicatedServer.persist(data)
  try {
    // Don't overwrite progress made since opening this tab.
    if(localStorage.getItem(key)!==savedText) {
      storageIssue='Autre onglet actif'
      return
    }
    const text=serializeCareer(data,verifiedJournal)
    if(text!==savedText) {
      // Only rotate a known-good copy. Never replace a rescue slot with corrupt data.
      const current=verifiedSlot(key,savedText)
      if(current && (!current.companyId || current.companyId===data.companyId))
        localStorage.setItem(key+'.previous',savedText)
      localStorage.setItem(key,text)
      savedText=text
      rememberSlot(key,text,data)
      if(data.shift.elapsed===closing) {
        const prior=localStorage.getItem(key+'.closing')
        const old=verifiedSlot(key+'.closing',prior)
        if(old && old.companyId===data.companyId && old.day!==data.shift.day)
          localStorage.setItem(key+'.yesterday',prior)
        localStorage.setItem(key+'.closing',text)
        rememberSlot(key+'.closing',text,data)
      }
    }
    storageIssue=''
    return true
  } catch {
    storageIssue='Stockage indisponible'
  }
}
let pendingLanSave=null
function cancelLanSave() {
  if(pendingLanSave===null) return
  cancelIdleCallback(pendingLanSave)
  pendingLanSave=null
}
function autoSaveCareer() {
  if(lanRole!=='host' || !nextSave || !window.requestIdleCallback) return saveCareer()
  if(pendingLanSave!==null) return
  // Capture a coherent, current state in one task. Leave the input and
  // rendering path free, with a deadline even on a continuously busy GPU.
  pendingLanSave=requestIdleCallback(()=>{
    pendingLanSave=null
    if(lanRole==='host') saveCareer()
  },{timeout:250})
}
function saveCareer() {
  cancelLanSave()
  if(!careerMode || !front.hidden || lanRole==='guest') return
  writeCareer(captureCareer())
  nextSave=performance.now()+2000
  saveStatus.textContent=storageIssue.startsWith('Sauvegarde refusée')?storageIssue:storageIssue?'Reprise dans cet onglet seulement':
    'Carrière sauvegardée'+(lanRole==='host'?' · '+clockLabel(shift.elapsed):'')
}
// Recovery is only available from the main menu, outside a live session.
const savesDialog=document.querySelector('#saves')
const savesNote=document.querySelector('#saves-note')
const saveSlots=[['','Partie actuelle'],['.previous','Copie précédente'],['.beforeRestore','Avant restauration'],
  ['.closing','Dernier bilan'],['.yesterday','Bilan précédent'],['.archive','Carrière archivée']]
let managedKey=saveKey
function archiveCompany(key,text) {
  if(!text || !parseCareer(text)) return
  localStorage.setItem(key+'.archive',text)
  for(const suffix of ['.previous','.closing','.yesterday']) localStorage.removeItem(key+suffix)
}
function archiveSolo() {
  if(!savedText) return true
  try {
    if(localStorage.getItem(saveKey)!==savedText) throw Error()
    archiveCompany(saveKey,savedText)
    return true
  } catch {
    alert('Impossible d’archiver la partie. La carrière existante est conservée.')
    return false
  }
}
function exportSave(text,day) {
  const blob=new Blob([text],{type:'application/json'})
  const link=document.createElement('a')
  link.download='Quai-07-v'+gameVersion+(managedKey===lanSaveKey?'-LAN':'-Solo')+'-J'+day+'.json'
  link.href=URL.createObjectURL(blob)
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function manageSaves(key) {
  managedKey=key
  const lan=key===lanSaveKey
  document.querySelector('#saves-title').textContent='Sauvegardes · '+(lan?'LAN':'Solo')
  document.querySelector('#new-lan').hidden=!lan
  savesNote.textContent=(lan?'Les équipements restent associés aux pilotes. ':'')+
    '« Avant restauration » conserve la dernière partie lisible remplacée par un import ou une restauration.'
  const list=document.querySelector('#saves-list')
  list.replaceChildren()
  try {
    let activeCompany=null
    for(const [suffix,label] of saveSlots) {
      const text=localStorage.getItem(key+suffix)
      if(!text && suffix) continue
      const data=text && parseCareer(text)
      if(!suffix) activeCompany=data?.companyId
      const unknown=suffix && data && (!data.companyId || !activeCompany)
      const other=suffix && data && !unknown && data.companyId!==activeCompany && suffix!=='.archive'
      const row=document.createElement('div')
      const title=document.createElement('span')
      const detail=document.createElement('small')
      title.textContent=(unknown?'Origine inconnue · ':other?'Autre carrière · ':'')+label
      detail.textContent=data?'Jour '+data.shift.day+' · '+clockLabel(data.shift.elapsed):text?'Copie illisible':'Aucune carrière'
      title.append(detail)
      row.append(title)
      if(data) {
        const download=document.createElement('button')
        download.textContent='Exporter'
        download.onclick=()=>exportSave(JSON.stringify(data),data.shift.day)
        row.append(download)
        if(suffix) {
          const restore=document.createElement('button')
          restore.textContent='Restaurer'
          restore.dataset.restore=suffix
          restore.onclick=()=>restoreSlot(text)
          row.append(restore)
        }
      }
      list.append(row)
    }
  } catch { savesNote.textContent='Stockage local indisponible.' }
  if(!savesDialog.open) savesDialog.showModal()
}
async function restoreSlot(text) {
  let issue='Fichier illisible ou mode de jeu différent'
  const data=parseCareer(text,message=>{issue=message})
  const key=managedKey,lan=key===lanSaveKey
  if(!data || !!data.fleet!==lan) {
    savesNote.textContent=issue+'. Aucune modification.'
    return
  }
  try {
    if(lan && data.fleet.hostId && !await window.quaiLan.ownsCareer(data.fleet.hostId)) {
      savesNote.textContent='Cette sauvegarde appartient à un autre profil hôte.'
      return
    }
    if(!savesDialog.open || managedKey!==key || lanRole) return
    if(!confirm('Restaurer le jour '+data.shift.day+' à '+clockLabel(data.shift.elapsed)+' et remplacer la partie actuelle ?')) return
    data.companyId??=newCompanyId()
    const restored=serializeCareer(data)
    const before=localStorage.getItem(key)
    // Only an explicit replacement rotates this slot. A write failure must
    // leave the player able to try restoring the same backup again.
    if(before!==restored && before && parseCareer(before)) {
      const backup=key+'.beforeRestore'
      const old=localStorage.getItem(backup)
      localStorage.setItem(backup,before)
      try {
        localStorage.setItem(key,restored)
      } catch(error) {
        if(old===null) localStorage.removeItem(backup)
        else localStorage.setItem(backup,old)
        throw error
      }
      // The independent slot above remains available even if space runs out.
      try { localStorage.setItem(key+'.previous',before) } catch {}
    } else localStorage.setItem(key,restored)
    if(!lan) {
      storageIssue=''
      readCareer()
    }
    manageSaves(key)
    savesNote.textContent='Partie restaurée. Choisissez '+(lan?'Héberger une carrière.':'Continuer dans le menu principal.')
  } catch { savesNote.textContent='Restauration impossible. Vérifiez le stockage local.' }
}
document.querySelector('#solo-saves').onclick=()=>manageSaves(saveKey)
document.querySelector('#lan-saves').onclick=()=>manageSaves(lanSaveKey)
document.querySelector('#close-saves').onclick=()=>savesDialog.close()
document.querySelector('#import-save').onclick=()=>document.querySelector('#import-file').click()
document.querySelector('#import-file').onchange=async e=>{
  const file=e.target.files[0],key=managedKey
  e.target.value=''
  if(!file) return
  if(file.size>8*1024*1024) { savesNote.textContent='Fichier trop volumineux.';return }
  try {
    const text=await file.text()
    if(savesDialog.open && managedKey===key) await restoreSlot(text)
  } catch { savesNote.textContent='Lecture impossible.' }
}
document.querySelector('#new-lan').onclick=()=>{
  if(managedKey!==lanSaveKey || lanRole || !savesDialog.open) return
  try {
    const text=localStorage.getItem(lanSaveKey)
    if(text && !confirm('Recommencer au jour 1 ? La carrière LAN actuelle remplacera la dernière archive LAN si elle est lisible.')) return
    archiveCompany(lanSaveKey,text)
    localStorage.removeItem(lanSaveKey)
    savesDialog.close()
    document.querySelector('#lan-host-career').click()
  } catch { savesNote.textContent='Impossible de créer une carrière LAN. Vérifiez le stockage local.' }
}
window.addEventListener('pagehide',saveCareer)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) {
    saveCareer()
    effects.mix()
  }
  last=performance.now()
})

// The short UI signals and warehouse mechanisms remain procedural.
// Traction, wheel noise, pallet handling and impacts use the local PCM bank.
const warehouseSounds={
  arc:[.46,false,(t,n,low)=>{
    // Double claquement, grésillement irrégulier puis détente grave.
    const crack=Math.exp(-t*48)+.62*Math.exp(-Math.abs(t-.084)*100)
    const buzz=Math.sin(tau*(96*t+4*t*t))**8
    const pop=Math.sin(tau*(111*t-95*t*t))
    return (n-low)*(.48*crack+.29*buzz*Math.exp(-t*8))+
      (.86*low+.38*pop)*Math.exp(-t*12)+.12*buzz*Math.sin(tau*1350*t)*Math.exp(-t*9)
  }],
  door:[2,true,(t,n,low)=>{
    const guides=.10+.04*Math.sin(tau*19*t)
    return .19*Math.sin(tau*660*t)+.06*Math.sin(tau*1320*t)+guides*(n-low)
  }],
  belt:[2,true,(t,n,low)=>{
    const rollers=.09+.03*Math.sin(tau*7*t)
    return .16*Math.sin(tau*415*t)+.054*Math.sin(tau*830*t)+rollers*(n-low)
  }],
  reverse:[1.25,true,t=>t<.22?
    .32*Math.sin(tau*1090*t)*Math.min(1,t/.014,(.22-t)/.03):0],
  wall:[.43,false,(t,n,low)=>Math.exp(-t*19)*(.42*low+.12*n+.40*Math.sin(tau*59*t))+
    .12*Math.exp(-t*29)*Math.sin(tau*187*t)],
  carton:[.32,false,(t,n,low)=>Math.exp(-t*25)*(.48*low+.15*n+.23*Math.sin(tau*94*t))+
    .10*Math.exp(-t*58)*Math.sin(tau*318*t)],
  strap:[.26,false,(t,n,low)=>Math.exp(-t*32)*(.64*n+.26*low+.12*Math.sin(tau*434*t))],
  click:[.09,false,(t,n)=>Math.exp(-t*59)*(.19*n+.36*Math.sin(tau*920*t))],
  open:[.16,false,t=>Math.exp(-t*24)*(.32*Math.sin(tau*(690*t+740*t*t))+.08*Math.sin(tau*1390*t))],
  confirm:[.20,false,t=>Math.exp(-t*19)*(.23*Math.sin(tau*(790*t+1220*t*t))+.13*Math.sin(tau*1310*t))],
  // Brève réponse du transducteur de la scanette, après lecture de l’étiquette.
  scanOK:[.114,false,t=>Math.min(1,t/.004)*Math.exp(-Math.max(0,t-.068)*100)*
    (.24*Math.sin(tau*1980*t)+.042*Math.sin(tau*3960*t))],
  order:[.34,false,t=>Math.exp(-t*10)*.29*Math.sin(tau*(510*t+810*t*t))+
    .11*Math.exp(-t*20)*Math.sin(tau*1140*t)],
  late:[.42,false,t=>{
    const pulse=t<.18?t:t-.18
    return .31*Math.sin(tau*(420*pulse-128*pulse*pulse))*Math.exp(-pulse*21)*Math.min(1,pulse/.01)
  }]
}
const tau=2*Math.PI

// Resolve the same physical contact on the host and guest. Keep the special
// sounds for a load landing on concrete, including its second impact.
function impactSound(kind,point,contacts) {
  const hit=contacts?.[0]
  if(!hit || !Number.isFinite(hit.x) || !Number.isFinite(hit.z)) return {kind,point}
  if(hit.surface==='wood') kind='wood'
  else if(hit.surface==='cardboard') kind='carton'
  else if(hit.surface==='metal') kind='metal'
  else if(hit.surface==='mineral' && kind!=='drop' && kind!=='floor') kind='wall'
  const other=contacts[1]
  // Two tines striking at once make one sound, centred between them.
  point=other && other.surface===hit.surface && Number.isFinite(other.x) && Number.isFinite(other.z)?
    {x:(hit.x+other.x)/2,z:(hit.z+other.z)/2}:hit
  return {kind,point}
}
function playImpact({kind,point},speed,mass) {
  // Equivalent speed at 740 kg, proportional to the square root of kinetic energy.
  const strength=speed*Math.sqrt(mass/740)
  const level=kind==='metal' || kind==='wood' ? clamp(.055+.085*strength,.07,.63) :
    clamp(.19*strength,.04,.89)
  effects.play(kind,level,point,strength)
}

function setupEffects() {
  const slider=document.querySelector('#effects-volume')
  const label=document.querySelector('#effects-percent')
  const storageKey='quai07.effects'
  try {
    const saved=localStorage.getItem(storageKey)
    if(saved!==null && /^\d{1,3}$/.test(saved) && Number(saved)<=100) slider.value=saved
  } catch {}
  let context,bus
  const samples=new Map(),loops=new Map(),impacts=new Map(),variants=new Map()
  const shots=new Set()
  const volume=()=>.68*slider.valueAsNumber/100
  function adjust() {
    label.textContent=slider.value+' %'
    if(bus) bus.gain.setTargetAtTime(volume(),context.currentTime,.045)
  }
  adjust()
  async function unlock() {
    if(!volume() || context?.state==='running') return
    const Engine=window.AudioContext || window.webkitAudioContext
    if(!Engine) return
    try {
      if(!context) {
        context=new Engine()
        bus=context.createGain()
        bus.gain.value=volume()
        const limiter=context.createDynamicsCompressor()
        limiter.threshold.value=-16
        limiter.ratio.value=5
        bus.connect(limiter).connect(context.destination)
      }
      await context.resume()
    } catch {}
  }
  for(const name of ['pointerdown','touchend','keydown','click'])
    window.addEventListener(name,e=>{if(e.isTrusted) unlock()},{capture:true,passive:true})
  slider.oninput=()=>{
    adjust()
    try { localStorage.setItem(storageKey,slider.value) } catch {}
    unlock()
  }
  function sample(name) {
    if(samples.has(name)) return samples.get(name)
    const foot=pedestrianPCM[name]
    if(foot || warehousePCM[name]) {
      // Little-endian PCM. Decode only once per sound, synchronously even in
      // the single-file edition, without an extra request on first contact.
      const bytes=atob(foot || warehousePCM[name])
      const buffer=context.createBuffer(1,bytes.length/2,foot?48000:24000)
      const channel=buffer.getChannelData(0)
      for(let i=0;i<channel.length;i++) {
        const value=bytes.charCodeAt(2*i) | (bytes.charCodeAt(2*i+1)<<8)
        channel[i]=(value>=32768?value-65536:value)/32768
      }
      samples.set(name,buffer)
      return buffer
    }
    const [duration,loop,signal]=warehouseSounds[name]
    const rate=context.sampleRate
    const length=Math.ceil(duration*rate)
    const blend=loop?Math.round(.025*rate):0
    const data=new Float32Array(length+blend)
    let low=0,seed=98583
    for(let i=0;i<data.length;i++) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const noise=seed/2147483648-1
      low+=(noise-low)*.075
      const t=i/rate
      const edge=loop?1:Math.min(1,t/.004,(duration-t)/.025)
      data[i]=signal(t,noise,low)*Math.max(0,edge)
    }
    const buffer=context.createBuffer(1,length,rate)
    const channel=buffer.getChannelData(0)
    channel.set(data.subarray(0,length))
    for(let i=0;i<blend;i++) {
      const t=i/blend
      channel[i]=channel[i]*t+data[length+i]*(1-t)
    }
    samples.set(name,buffer)
    return buffer
  }
  function spatial(point) {
    if(!point) return {level:1,pan:0}
    const listener=walking.state || (drivingGuestTruck?lanOther:null)
    const dx=point.x-(listener?.x ?? x),dz=point.z-(listener?.z ?? z)
    const distance=Math.hypot(dx,dz)
    const m=(walking.active?walking.camera:wide===driverView?driver:camera).matrixWorld.elements
    // Project on the listener's right, including a glance to the side in the cab.
    const pan=.8*(dx*m[0]+dz*m[2])/Math.max(2.4,distance)
    return {level:1/(1+(distance/10)**1.55),pan,dx,dz,distance}
  }
  function voice(name,loop) {
    const source=context.createBufferSource(),gain=context.createGain()
    const pan=context.createStereoPanner?.()
    const filter=name==='dieselIdle' || name==='dieselPull' ? context.createBiquadFilter() : null
    source.buffer=sample(name)
    source.loop=loop
    gain.gain.value=0
    if(filter) {
      filter.type='lowpass'
      filter.Q.value=-3
      source.connect(filter).connect(gain)
    } else source.connect(gain)
    if(pan) {
      gain.connect(pan)
      pan.connect(bus)
    } else gain.connect(bus)
    source.onended=()=>{
      source.disconnect()
      filter?.disconnect()
      gain.disconnect()
      pan?.disconnect()
      shots.delete(source)
    }
    return {source,gain,pan,filter}
  }
  function play(name,amount=1,point=null,strength=0) {
    if(context?.state!=='running' || !volume() || document.hidden || shots.size>=16) return
    let take=name
    if(name==='metal' || name==='wood') {
      const material=name==='metal'?'steel':'wood'
      const pair=strength<1.6?0:strength<4.2?2:4
      const key=material+pair
      const side=variants.get(key) ?? Math.floor(Math.random()*2)
      variants.set(key,1-side)
      take=material+(pair+side)
    }
    const {source,gain,pan}=voice(take,false)
    const position=spatial(point)
    if(pan) pan.pan.value=position.pan
    gain.gain.value=amount*position.level
    const variation=take===name && !pedestrianPCM[name] ? .07 : .032
    const gag=name.startsWith('gag-')
    if(!gag && name!=='scanOK') source.playbackRate.value=1+variation*(2*Math.random()-1)
    shots.add(source)
    source.start()
    if(gag) return ()=>{
      if(!shots.has(source)) return
      gain.gain.setTargetAtTime(0,context.currentTime,.012)
      source.stop(context.currentTime+.06)
    }
  }
  function contact(key,name,speed,mass,point,locate) {
    if(speed<.23) return
    const remote=lanRole==='host' && lanConnected
    const audible=context?.state==='running' && volume() && !document.hidden
    const visible=speed>.62 && lighting.enabled && film.fx.impacts
    if(!remote && !audible && !visible) return
    const contacts=locate?.() ?? []
    if(visible) for(const hit of contacts) particles.hit(key,speed,hit)
    if(remote) queueLanImpact(key,name,speed,mass,point,contacts)
    if(!audible) return
    const sound=impactSound(name,point,contacts)
    const id=key+'/'+sound.kind
    const now=context.currentTime,last=impacts.get(id) ?? -Infinity
    if(now-last<.18) return
    if(impacts.size>=128) impacts.delete(impacts.keys().next().value)
    impacts.set(id,now)
    playImpact(sound,speed,mass)
  }
  function mix(channels=[]) {
    if(context?.state!=='running') return
    const now=context.currentTime
    const active=new Set()
    if(volume() && !document.hidden) for(const [key,name,amount,rate,point] of channels) {
      if(amount<=.001) continue
      active.add(key)
      let current=loops.get(key)
      if(!current) {
        current=voice(name,true)
        current.source.playbackRate.value=rate
        current.source.start()
        loops.set(key,current)
      }
      const position=spatial(point)
      const level=amount*position.level
      let pitch=rate
      if(current.filter) {
        // The cab moves and so does the listener. Only their relative
        // velocity along the line of sight affects the Doppler shift.
        const {dx,dz,distance}=position
        const vx=velocity*Math.cos(heading)-point.vx
        const vz=velocity*Math.sin(heading)-point.vz
        const closing=(vx*dx+vz*dz)/Math.max(1,distance)
        pitch*=343/(343-clamp(closing,-18,18))
        const cutoff=340+6100/(1+(distance/10)**2.2)
        if(current.cutoff===undefined || Math.abs(current.cutoff-cutoff)>20) {
          current.filter.frequency.setTargetAtTime(cutoff,now,.08)
          current.cutoff=cutoff
        }
      }
      // Send automation only when the target changes to keep each loop smooth.
      if(current.level===undefined || Math.abs(current.level-level)>.0005) {
        current.gain.gain.setTargetAtTime(level,now,.065)
        current.level=level
      }
      if(current.rate===undefined || Math.abs(current.rate-pitch)>(current.filter ? .001 : .008)) {
        current.source.playbackRate.setTargetAtTime(pitch,now,.10)
        current.rate=pitch
      }
      if(current.pan && (current.azimuth===undefined || Math.abs(current.azimuth-position.pan)>.012)) {
        current.pan.pan.setTargetAtTime(position.pan,now,.075)
        current.azimuth=position.pan
      }
    }
    for(const [key,current] of loops) {
      if(active.has(key)) continue
      current.gain.gain.setTargetAtTime(0,now,.035)
      current.source.stop(now+.19)
      loops.delete(key)
    }
  }
  // Une seule réplique, décodée au premier appel et sans variation aléatoire.
  // Une validation pendant le chargement doit également annuler la lecture.
  let line
  function patron(onStart) {
    if(!volume() || document.hidden || !context) return
    let cancelled=false,current
    function stop() {
      cancelled=true
      if(!current) return
      const {gain,source}=current
      current=null
      playMusic.dialogue(false)
      gain.gain.setTargetAtTime(0,context.currentTime,.008)
      source.stop(context.currentTime+.04)
    }
    async function speak() {
      if(context.state!=='running') await unlock()
      if(cancelled || context.state!=='running') return
      line??=musicBytes('patron.mp3').then(bytes=>context.decodeAudioData(bytes))
        .catch(()=>{line=null;return null})
      const buffer=await line
      if(!buffer || cancelled || document.hidden || !volume() || context.state!=='running') return
      samples.set('patron',buffer)
      current=voice('patron',false)
      current.gain.gain.value=1
      current.source.addEventListener('ended',()=>{
        if(!current) return
        current=null
        playMusic.dialogue(false)
      },{once:true})
      current.source.start()
      playMusic.dialogue(true)
      onStart()
    }
    speak().catch(stop)
    return stop
  }
  return {play,contact,mix,patron}
}
if(!serverOnly) tunnelGags.registerSounds()
const effects=serverOnly?{mix(){},play(){},contact(key,name,speed,mass,point,locate){
  if(lanConnected && speed>=.23) queueLanImpact(key,name,speed,mass,point,locate?.() ?? [])
}}:setupEffects()

function addTraction(channels,id,speed,point=null,powered=false) {
  const v=yard.spec(point?point.vehicle:yard.current())
  if(v.fuel) {
    const t=point || {x,z,velocity,heading}
    const source={x:t.x,z:t.z,vx:t.velocity*Math.cos(t.heading),vz:t.velocity*Math.sin(t.heading)}
    const max=(point?point.driveGear:driveGear)===2 && t.velocity>0?v.secondSpeed:v.speed
    const effort=Math.min(1,speed*3.6/max+.09*Number(powered))
    const rate=v.tone*(1+.86*effort)
    channels.push([id+'-idle','dieselIdle',.107-.024*effort,rate,source],
      [id+'-diesel','dieselPull',.21*effort,rate/1.74,source],
      [id+'-rolling','rolling',.036*Math.sqrt(effort),.7+.45*effort,source])
    return
  }
  const running=Math.min(1,speed/7.2)
  const loudness=Math.pow(running,.40)
  // The drive rises from 110 to 290 Hz. Tyres stay audible when coasting
  // and follow wheel speed more slowly than the motor.
  channels.push([id,'engine',.045*loudness+(powered ? .011*running : 0),(.92+1.5*running)*v.tone,point],
    [id+'-rolling','rolling',.030*Math.sqrt(running),.70+.55*running,point])
}
function liftSound(id,speed,mass,point=null) {
  // The return flow is quieter than the pump working against a load.
  const flow=Math.min(1,Math.abs(speed))
  const effort=clamp(mass/1300,0,1)
  const level=speed<0 ? .068 : .108+.023*effort
  const rate=speed<0 ? .77+.12*flow : 1.10+.18*flow+.14*effort
  return [id,'lift',level*Math.sqrt(flow),rate,point]
}

function addTruckSound(channels,d,stopped) {
  const t=d.time
  if(t<=1 || t>=goneAt) return
  const approaching=t<dockedAt
  const duration=approaching?dockedAt-1:goneAt-leavingAt
  const progress=clamp((t-(approaching?1:leavingAt))/duration,0,1)
  // Signed derivative of paintDeparture's 12 m move, along the dock axis.
  const speed=stopped ? 0 : (approaching?1:-1)*72*progress*(1-progress)/duration*multiplier('conveyor')
  const cab=offset(d.frame,0,d.vehicle.position.z-semi.length-1.26)
  const id=d.id+'-truck'
  cab.vx=-d.frame.s*speed
  cab.vz=d.frame.c*speed
  const phase=(a,b)=>THREE.MathUtils.smoothstep(t,a,b)
  // Reverse in gently, idle throughout loading and rev before pulling away.
  // Fade into the yard while still under power, rather than idling again.
  const effort=stopped ? 0 : approaching ?
    .68*phase(1,1.58)*(1-phase(1.86,dockedAt)) :
    phase(leavingAt-.20,leavingAt+.65)*(1-.18*phase(leavingAt+1.25,goneAt))
  const fade=phase(1,1.38)*(1-phase(goneAt-.87,goneAt))
  const rate=1.015*(1+.81*effort)
  // Match the pulse rates of both samples (33 Hz at idle, 58 Hz under load).
  channels.push([id,'dieselIdle',fade*(.225-.055*effort),rate,cab],
    [id+'-pull','dieselPull',fade*.405*effort,rate/1.74,cab])
}

// Conveyor motion stops when blocked. A diesel already in the yard idles.
function mixWarehouse(dt=0) {
  if(!front.hidden || menu.open || fittingRoom.open || fleetUI.open || contratsCour.opened || handlingView.open ||
    freightUi.open || document.hidden) return effects.mix()
  const channels=[
    liftSound('lift',liftSpeed,cargo?.mass || 0),
    ['reverse','reverse',velocity<-.18 ? .26 : 0,1,null]
  ]
  addTraction(channels,'engine',Math.hypot(velocity,halfTrack*omega),null,keys.has('z') || keys.has('s'))
  if(yard.current()==='retract' && yard.busy) channels.push(['reach','lift',.065,.76,null])
  for(const {truck:peer,slot} of lanTrucks()) {
    const prefix=slot===lanRemoteSlot()?'peer':'peer'+slot
    addTraction(channels,prefix+'-engine',Math.hypot(peer.velocity,halfTrack*peer.omega),peer)
    channels.push(liftSound(prefix+'-lift',peer.liftSpeed,peer.cargo?.mass || 0,peer))
  }
  const outage=activeEvent('outage')
  for(const d of inlets) {
    if(outage || !d.moving) continue
    const door=d.time<.85 || d.time>4.05
    channels.push([d.id+'door','door',door ? .33 : 0,1,d])
    channels.push([d.id+'belt','belt',d.time>.7 && d.time<4.05 ? .30 : 0,1,d])
  }
  for(const d of exits) {
    if(!d.load) continue
    if(d.vehicle) addTruckSound(channels,d,outage)
    if(outage) continue
    const door=d.vehicle && (d.time<1 || d.time>goneAt || (d.time>=stowedAt && d.time<sealedAt))
    const belt=d.time>dockedAt && d.time<(d.tunnel?goneAt:stowedAt)
    if(door) channels.push([d.id+'door','door',.06,.36,d])
    if(belt) channels.push([d.id+'belt','belt',d.tunnel ? .16 : .065,d.tunnel ? .84 : .56,d])
  }
  semi.sound(channels)
  cour.sound(channels)
  interventions.sound(channels)
  walking.sound(channels,dt)
  jack.sound(channels)
  effects.mix(channels)
}

const desktopGame=location.protocol==='quai07:'
function showScreen(id,focusId) {
  bossCall.dismiss()
  exercices.reset()
  fittingRoom.close()
  fleetUI.close()
  cancelLanSave()
  cancelAnimationFrame(animationFrame)
  clearTimeout(lanFrameTimer)
  screenId=id
  playMusic(['complete','campaign-page','career-ending'].includes(id)?'bilan':'menu')
  keys.clear()
  game.inert=true
  front.hidden=false
  film.compare(false)
  essaiReflets.stop()
  effects.mix()
  for(const picker of document.querySelectorAll('#freight-dialog[open],#job-dialog[open]')) picker.close()
  if(menu.open) {
    closePausePanel()
    menu.close()
  }
  if(tablet.open) tablet.close()
  syncDriverPointer()
  for(const panel of front.querySelectorAll('nav,.sheet')) panel.hidden=panel.id!==id
  document.querySelector('#back-hint').hidden=id==='choices'
  continueCareer.disabled=!suspended
  continueCareer.querySelector('small').textContent=suspended?
    (storageIssue?'Cet onglet seul':'J'+suspended.shift.day+' · '+clockLabel(suspended.shift.elapsed)):(storageIssue || 'Aucune sauvegarde')
  document.querySelector('#exit-note').textContent=suspended?
    (storageIssue?'Votre progression ne sera pas conservée si vous fermez cet onglet.':
      'Carrière sauvegardée. Rouvrez ce jeu dans ce navigateur pour continuer.'):
    'Vous pouvez fermer cet onglet pour quitter le jeu.'
  const panel=document.getElementById(id)
  if(id==='lan' || id==='briefing') {
    const setup=document.getElementById('career-setup')
    panel.insertBefore(setup,document.getElementById(id==='lan'?'lan-host-career':'begin'))
    setup.hidden=false
    if(id==='lan') {
      try { setup.hidden=!!localStorage.getItem(lanSaveKey) } catch { /* Stockage local indisponible. */ }
    }
  }
  const focus=focusId && document.getElementById(focusId)
  const target=focus || panel.querySelector('button:enabled,input')
  target.focus()
}
function launch(career,restore=null,view=driverView,trial=null,exercise=null) {
  bossCall.dismiss()
  // The guest opens a free scene while waiting for the host's first snapshot.
  // Switching to the shared career must replace that loop, not start a second one.
  cancelAnimationFrame(animationFrame)
  clearTimeout(lanFrameTimer)
  careerMode=career
  freight.trial=career?null:trial
  reset(false,career?null:exercise,!restore && view==='accueil')
  if(restore) restoreCareer(restore,view)
  if(career && lanRole!=='guest') openDailyOrders()
  if(lanRole==='host') {
    resumeLanPeer()
    if(serverOnly) dedicatedServer.bind()
  }
  prepareAttendance(restore)
  if(career) {
    const account=statement(shift.day)
    advanceCampaign(account)
    updateCash(account)
  }
  document.querySelector('#pause').textContent=lanRole?'AFK · Échap':'Pause · Échap'
  ordersToggle.hidden=!career
  document.querySelector('#next-day').hidden=lanRole==='guest' && !lanLobby.leader()
  document.querySelector('#show-equipment').hidden=!career || !lanRole
  saveStatus.hidden=!career
  guideEnabled=forkOption.checked
  updateGameMode()
  front.hidden=true
  game.inert=false
  if(career && shift.onDuty===false) refreshAttendance()
  badgeSwipe.warm()
  updateClock()
  renderDeliveryHud()
  if(career && shift.elapsed===closing) return closeDay()
  playMusic('jeu')
  saveCareer()
  last=performance.now()
  viewLabel()
  update()
  scheduleFrame()
  if(!benchmarkScene) courPreparation.schedule()
}
function updateGameMode() {
  document.querySelector('#game-mode').textContent=lanRole?(careerMode?'Carrière LAN':'Coop LAN'):
    careerMode?(campaign.acquiredDay?'Propriétaire':chapters[campaign.chapter-1].name):'Mode libre'
}
// Un seul sous-menu à la fois. Échap revient au bouton qui l’a ouvert.
let currentPanel=null
function pausePanel(button,panel,open,title) {
  currentPanel=open?{button,panel}:null
  pauseMain.hidden=open
  panel.hidden=!open
  const subtitle=document.querySelector('#pause-subtitle')
  subtitle.hidden=!open
  subtitle.textContent=open?title:''
  menu.setAttribute('aria-labelledby',open?'pause-subtitle':'menu-title')
  menu.scrollTop=0
  if(!open) button.focus({preventScroll:true})
}
function closePausePanel() {
  if(!currentPanel) return
  const {button,panel}=currentPanel
  if(panel===pauseSettings) mainSettings.insertBefore(settingsControls,mainSettings.querySelector('.settings-actions'))
  pausePanel(button,panel,false)
}
for(const name of ['keys','manual']) {
  const button=document.querySelector('#pause-'+name)
  const panel=document.querySelector('#pause-'+name+'-panel')
  const manual=name==='manual'
  const display=createGuide(panel,manual?quaiManuel.chapitres:quaiManuel.raccourcis,manual,closePausePanel)
  button.onclick=()=>{
    pausePanel(button,panel,true,button.textContent.trim())
    display()
  }
}
function showPauseOptions() {
  pausePanel(pauseOptions,pauseSettings,true,'Options')
  // Move the existing inputs so both menus share the same listeners and preferences.
  pauseSettings.prepend(settingsControls)
  document.querySelector('#music-volume').focus()
}
function dismissPause() {
  if(currentPanel) closePausePanel()
  else playGame()
}
function showTruckPaint() {
  pausePanel(pausePaint,truckPaintPanel,true,'Peinture du chariot')
  syncTruckPaintInputs()
  truckPaintPanel.querySelector('input').focus()
}
const trialPriority=['traction','sideshift','tilt','forkcam','regen']
const trialParts=equipment.filter(item=>personalEquipment.has(item.id)).sort((a,b)=>
  Number(trialPriority.includes(b.id))-Number(trialPriority.includes(a.id)))
trialList.insertAdjacentHTML('afterbegin',trialParts.map(item=>`
  <label class="trial-option">
    <input type="checkbox" data-trial-part="${item.id}">
    <span><strong>${item.name}</strong><small>${equipmentBenefit(item)}</small>
      ${['sideshift','tilt','forkcam'].includes(item.id)?`<small>${item.description}</small>`:''}
      <small data-trial-note hidden></small></span>
  </label>`).join(''))
const trialInputs=[...trialList.querySelectorAll('[data-trial-part]')]
function trialRemovalHint(id) {
  if(id==='sideshift' && sideShift!==0) return 'Recentrez les fourches avec H avant le retrait.'
  if(id==='tilt' && mastTilt!==0) return 'Redressez le mât avec O avant le retrait.'
  return ''
}
function refreshTrialEquipment() {
  for(const input of trialInputs) {
    const id=input.dataset.trialPart
    const hint=purchases.has(id)?trialRemovalHint(id):''
    input.checked=purchases.has(id)
    input.disabled=!!hint
    const note=input.parentElement.querySelector('[data-trial-note]')
    note.textContent=hint
    note.hidden=!hint
  }
  trialBatteryOption.checked=trialBattery
  document.querySelector('#trial-battery-data').textContent=trialBattery && yard.spec().fuel?
    'Gazole · Plein à la pompe, près de la borne électrique.':trialBattery?
    `Réserve maximale ${batteryCapacity()} unités · Récupérées au freinage ${trialRecovered.toFixed(2).replace('.',',')}`:''
}
function showTrialEquipment() {
  pausePanel(pauseTrial,trialPanel,true,'Équipement d’essai')
  refreshTrialEquipment()
  trialList.scrollTop=0
  trialList.querySelector('input:enabled').focus({preventScroll:true})
}
function setTrialBattery(enabled) {
  if(!enabled) recharge.disconnect(false)
  trialBattery=charger.visible=enabled
  shift.energy=batteryCapacity()
  trialRecovered=0
}
trialList.onchange=event=>{
  if(!menu.open || trialPanel.hidden || careerMode || lanRole) return
  const input=event.target
  if(input===trialBatteryOption) setTrialBattery(input.checked)
  else {
    const item=trialParts.find(part=>part.id===input.dataset.trialPart)
    if(!item || (!input.checked && trialRemovalHint(item.id))) return
    const fraction=shift.energy/batteryCapacity()
    if(input.checked) purchases.set(item.id,item)
    else purchases.delete(item.id)
    shift.energy=fraction*batteryCapacity()
    if(input.checked && !trialBattery && ['battery','regen'].includes(item.id)) setTrialBattery(true)
  }
  syncEquipment()
  refreshTrialEquipment()
  update()
}
function canUseTutorials() {
  return front.hidden && !careerMode && lanRole!=='guest' && !serverOnly && !benchmarkScene
}
// Le sélecteur s’ouvre par-dessus la pause ou directement en jeu libre.
// Fermer sans choisir ramène au point de départ, sans relancer le service.
function bindTutorial(name,keyName,prepare) {
  const button=document.getElementById('open-'+name)
  const dialog=document.getElementById(button.getAttribute('aria-controls'))
  function show() {
    if(!canUseTutorials() || currentPanel || document.querySelector('dialog[open]:not(#pause-menu)')) return
    cancelRecovery()
    keys.clear()
    if(menu.open) button.focus()
    prepare()
    dialog.showModal()
    syncDriverPointer()
  }
  button.onclick=show
  document.getElementById('close-'+name).onclick=()=>dialog.close()
  dialog.onclose=()=>{
    if(!lanRole) last=performance.now()
    syncDriverPointer()
  }
  window.addEventListener('keydown',e=>{
    if(e.key!==keyName || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if(e.repeat) return
    if(dialog.open) dialog.close()
    else show()
  },true)
}
function startTutorial(dialog,trial,exercise) {
  if(!dialog.open || !canUseTutorials()) return
  dialog.close()
  if(menu.open) menu.close()
  if(lanRole==='host') {
    fullFrame=0
    lanHeld=[]
    lanActions.length=0
  }
  launch(false,null,driverView,trial,exercise)
}
function pauseGame() {
  if(menu.open || !front.hidden) return
  cancelRecovery()
  saveCareer()
  keys.clear()
  menu.classList.toggle('network',!!lanRole)
  document.querySelector('#menu-title').textContent=lanRole?'Mode AFK':'Pause'
  document.querySelector('#pause-context').textContent=lanRole?'La partie continue en réseau.':
    careerMode?'Carrière · Jour '+shift.day+' · '+clockLabel(shift.elapsed):'Mode libre'
  quit.querySelector('span').textContent=lanRole?'Quitter la partie':'Menu principal'
  saveStatus.hidden=!careerMode || lanRole==='guest'
  document.querySelector('#restart').hidden=!!lanRole
  pausePaint.hidden=!lanRole
  pauseTrial.hidden=careerMode || !!lanRole
  document.querySelector('#tutorials').hidden=!canUseTutorials()
  menu.showModal()
  playMusic('pause')
  effects.mix()
  syncDriverPointer()
  resume.focus()
}
function playGame() {
  keys.clear()
  closePausePanel()
  menu.close()
  playMusic('jeu')
  syncDriverPointer()
  if(!lanRole) last=performance.now()
  document.activeElement.blur()
}
document.querySelector('#pause').onclick=pauseGame
document.querySelector('#restart').onclick=()=>{
  if(lanRole || !menu.open) return
  if(exercices.active) {playGame();return exercices.retry()}
  if(careerMode && (!confirm('Archiver cette carrière et recommencer au jour 1 ?') || !archiveSolo())) return
  playGame()
  reset(!careerMode && !lanRole,floorWork.training?{field:floorWork.training.n}:shift.exercise,true)
  if(careerMode) {openDailyOrders();updateCash()}
  updateGameMode()
  updateClock()
  renderDeliveryHud()
  saveCareer()
}
resume.onclick=playGame
pauseOptions.onclick=showPauseOptions
document.querySelector('#pause-options-back').onclick=closePausePanel
pausePaint.onclick=showTruckPaint
document.querySelector('#truck-paint-back').onclick=closePausePanel
pauseTrial.onclick=showTrialEquipment
document.querySelector('#trial-equipment-back').onclick=closePausePanel
document.querySelector('#trial-equipment-play').onclick=playGame
quit.onclick=()=>{
  if(lanRole) return closeLanGame()
  saveCareer()
  showScreen('choices',suspended?'continue':'start')
}
menu.addEventListener('cancel',e=>{
  e.preventDefault()
  dismissPause()
})
document.querySelector('#career').onclick=()=>{
  const replace=suspended || savedText!==null
  document.querySelector('#career-note').textContent=replace?
    'Démarrer remplacera la sauvegarde actuelle. Choisissez Retour pour la conserver.':
    storageIssue?'Stockage bloqué. La carrière restera dans cet onglet seulement.':
    desktopGame?'Sauvegarde automatique sur cet ordinateur. Reprenez avec Continuer.':
      'Sauvegarde automatique dans ce navigateur. Reprenez avec Continuer.'
  document.querySelector('#begin').textContent=replace?'Remplacer et démarrer':'Démarrer la carrière'
  showScreen('briefing',replace?'cancel-career':'begin')
}
document.querySelector('#begin').onclick=()=>{if(archiveSolo()) launch(true,null,'accueil')}
continueCareer.onclick=()=>launch(true,suspended)
document.querySelector('#start').onclick=()=>launch(false,null,'accueil')
document.querySelector('#options').onclick=()=>showScreen('settings')
document.querySelector('#exit').onclick=()=>{
  if(desktopGame) window.close()
  else showScreen('farewell')
}
forkOption.onchange=()=>{
  guideEnabled=forkOption.checked
  dirty=true
}
sensitivity.oninput=()=>document.querySelector('#percent').textContent=sensitivity.value+' %'
for(const button of front.querySelectorAll('[data-back]')) button.onclick=()=>{
  if(lanRole && screenId==='complete') closeLanGame()
  else showScreen('choices',lastChoice)
}
for(const button of front.querySelectorAll('nav button')) {
  button.onfocus=()=>{lastChoice=button.id}
  button.onpointerenter=()=>{if(!button.disabled) button.focus()}
}
function navigateMenu(event) {
  if(screenId==='complete' && ['PageUp','PageDown'].includes(event.key)) {
    event.preventDefault()
    const body=document.querySelector('#report-body')
    body.scrollTop+=(event.key==='PageUp'?-1:1)*body.clientHeight*.9
    return
  }
  if(event.key==='Escape') {
    event.preventDefault()
    if(screenId==='salon' && !event.repeat) return lanLobby.back()
    if(screenId==='lan' && !event.repeat && window.quaiLan) {
      cancelLanJoin()
      return showScreen('choices','lan-menu')
    }
    if(!event.repeat && ['campaign-page','career-ending'].includes(screenId)) return closeDay()
    if(screenId==='complete' && !catalog.hidden) {
      if(selection) return cancelPurchase()
      showCatalog(false)
      shopButton.focus()
      return
    }
    if(!event.repeat && screenId==='complete' && lanRole) return closeLanGame()
    if(!event.repeat && screenId!=='choices') showScreen('choices',lastChoice)
    return
  }
  if(event.key==='Enter' && event.repeat) {
    event.preventDefault()
    return
  }
  if(event.key==='Enter' && event.target.type==='checkbox') {
    event.preventDefault()
    event.target.click()
    return
  }
  if(event.target.tagName==='SELECT' || !['ArrowDown','ArrowUp'].includes(event.key)) return
  event.preventDefault()
  const items=[...document.getElementById(screenId).querySelectorAll('button:enabled,input,select:enabled')].filter(el=>
    !el.hidden && (el.type!=='radio' || el.checked))
  const current=items.indexOf(document.activeElement)
  const step=event.key==='ArrowDown'?1:-1
  items[current<0?0:(current+step+items.length)%items.length].focus()
}
// Look at the actual carton mesh in the cab or pick it directly outside.
// Only the optional inspection panel uses these projections.
const inspection=document.querySelector('#inspection')
const inspectButton=document.querySelector('#inspect')
const info=document.querySelector('#parcel-info')
const ticket=document.querySelector('#ticket')
const pin=document.querySelector('#pin')
const nextTicket=document.querySelector('#next-ticket')
const scanner=new THREE.Raycaster()
const recoverButton=document.querySelector('#recover')
let selected=null,pinnedBill=null,recoveryBill=null

// Last resort for a real wedge. Never run this during an ordinary deposit.
function recoveryRow(p) {
  if(lanRole==='guest' || lanCarrying(p) || (p && jack.carries(p))) return null
  if(!p?.active || !p.bill || p===cargo || p.lost || p.outbound || p.destination ||
    p.loose?.broken || Math.hypot(p.vx,p.vz)>.01) return
  if(p.loose) {
    const {body}=p.loose
    if(body.velocity.length()>.04 || body.angularVelocity.length()>.06 ||
      body.quaternion.vmult(vec(0,1,0)).y<.975) return
  }
  const row=rows.find(r=>Math.abs(p.z-r.z)<=halfDepth+1.6 && Math.abs(p.x)<=rowHalfWidth+1.6)
  if(!row) return
  // Leave ordinary shelf retrieval to the driver. A straight, accessible
  // pallet with room for both the truck and the load needs no assistance.
  if(p.bay && fullyInside(footprint(p),p.bay) && Math.abs(Math.sin(2*p.a))<.12 && p.z>=row.z-.18) {
    const path=rect(p.x,p.z+2.25,0,.8,2.95)
    if(!rackContact(path) && !pallets.some(q=>q!==p && q.active &&
      (q.tier===p.tier || !q.bay) && overlaps(path,footprint(q)))) return
  }
  return row
}
function recoverySpot(p,row) {
  const occupied=[
    ...shapes(rect(x,z,heading)).all,
    ...(opposingTruck()?.all ?? []),
    ...pallets.filter(q=>q!==p && q.active).map(footprint),
    ...inlets.map(d=>d.area),
    ...exits.map(d=>rect(d.x,d.z,d.frame.a,exitWidth/2,exitDepth/2))
  ]
  const clear=b=>!blocked(b) && !passages.blocksPallet(b,null) && !occupied.some(o=>overlaps(o,b))
  // Search from the original position outward. Reserve enough space for
  // a complete straight approach aligned with at least one pair of slots.
  const side=p.z<row.z-halfDepth && row.z-2.5>north ? -1 : 1
  const candidates=[]
  for(let dz=2.5;dz<=9.5;dz+=.5) {
    const az=row.z+side*dz
    for(let dx=-Math.floor(sideWall+p.x);dx<sideWall-p.x;dx+=.5) {
      candidates.push({x:p.x+dx,z:az,distance:Math.hypot(dx,az-p.z)})
    }
  }
  candidates.sort((a,b)=>a.distance-b.distance)
  for(const spot of candidates) {
    if(spot.distance<.75) continue
    const pad=rect(spot.x,spot.z,p.a,.94,.94)
    if(!clear(pad)) continue
    if([-1,1].some(s=>clear(offset(pad,s*2.7,0,1.9,.9)) ||
      clear(offset(pad,0,s*2.7,.9,1.9)))) return spot
  }
}
function readyToRecover() {
  return !cargo && Math.abs(velocity)<=.01 && Math.abs(omega)<=.01 && !liftSpeed
}
function recoverPallet() {
  const p=selected
  const row=recoveryRow(p)
  if(info.hidden || !row || !visibleGoods().includes(p)) return
  if(!readyToRecover()) {
    instruction='Pour dégager la palette, arrêtez le chariot à vide.'
  } else if(recoveryBill!==p.bill) {
    recoveryBill=pinnedBill=p.bill
    instruction=''
  } else {
    recoveryBill=null
    const spot=recoverySpot(p,row)
    if(spot) {
      removeBody(p)
      Object.assign(p,{x:spot.x,z:spot.z,bay:null,tiedBay:null,tier:0,pushed:false,vx:0,vz:0})
      instruction=p.bill.ref+' · Palette dégagée au sol dans l’allée.'
      saveCareer()
    } else instruction='Allée encombrée. Libérez de la place puis réessayez.'
  }
  update()
  updateInspection()
}
function cancelRecovery() {
  if(!recoveryBill) return
  recoveryBill=null
  // At rest the simulation can sleep, so refresh the prompt immediately.
  update()
}
recoverButton.onclick=recoverPallet
function setInspection(open,chosen=null) {
  cancelRecovery()
  info.hidden=!open
  inspectButton.setAttribute('aria-expanded',String(open))
  pinnedBill=chosen?.bill
  selected=null
  pin.hidden=true
  inspection.classList.remove('left')
  dirty=true
}
function visibleGoods() {
  const view=wide===driverView?driver:camera
  return pallets.filter(p=>{
    if(!p.bill || p.lost || p.shipped || p.loose?.broken || p.lanBroken || !p.model.visible || !p.box.visible) return false
    const point=p.box.getWorldPosition(new THREE.Vector3()).project(view)
    return p===cargo || (Math.abs(point.x)<=1 && Math.abs(point.y)<=1 && Math.abs(point.z)<=1)
  })
}
function hitCarton(goods,u,v) {
  scanner.setFromCamera({x:u,y:v},wide===driverView?driver:camera)
  const hit=scanner.intersectObjects(goods.map(p=>p.box.children[0]),true)[0]
  if(hit) for(let mesh=hit.object;mesh;mesh=mesh.parent) {
    const found=goods.find(p=>p.box===mesh)
    if(found) return found
  }
}
function closestCarton(goods) {
  if(wide===driverView) {
    const aimed=hitCarton(goods,0,0)
    if(aimed) return aimed
  }
  if(goods.includes(cargo)) return cargo
  const score=p=>Math.hypot(p.x-x-2*Math.cos(heading),p.z-z-2*Math.sin(heading),
    tiers[p.tier]-lift)
  return goods.reduce((a,b)=>score(a)<score(b)?a:b)
}
function cycleTicket() {
  const goods=visibleGoods()
  if(goods.length) setInspection(true,goods[(goods.indexOf(selected)+1)%goods.length])
}
function updateInspection() {
  if(info.hidden) return
  const goods=visibleGoods()
  document.querySelector('#empty-ticket').hidden=goods.length>0
  ticket.hidden=!goods.length
  pin.hidden=true
  if(!goods.length) {
    cancelRecovery()
    selected=pinnedBill=null
    return
  }
  const pinned=goods.find(p=>p.bill===pinnedBill)
  if(!pinned) pinnedBill=null
  const p=pinned || closestCarton(goods)
  refreshMeters(document.querySelector('#ticket-state'),p)
  const b=p.bill
  if(selected!==p || pin.textContent!==b.ref) {
    selected=p
    const color=productFor(b).color
    const handlingHint=document.querySelector('#freight-hint')
    handlingHint.hidden=!p.special && !handling.taskLoad(p)
    handlingHint.textContent=p.special?.handling || (b.half?'Demi-lot · Regroupez les deux lots à l’atelier.':'Charge confiée par le client.')
    inspection.style.setProperty('--route',color)
    pin.style.setProperty('--route',color)
    pin.textContent=b.ref
    const fields={reference:b.ref,dock:!b.dock?'Réserve':'Quai '+b.dock,client:b.dock?b.client:'Non attribué',
      goods:b.code?b.goods+' · N° '+b.code:b.goods,
      mass:b.mass+' kg',value:euros.format(b.value),fragility:b.fragility,
      deadline:b.dock?(b.day?dueLabel(b):'Mode libre'):heldForTomorrow(p)?'Prévu J'+(shift.day+1):'Aucune demande'}
    if(contratsCour.is(p)) Object.assign(fields,{dock:contratsCour.destination(),client:b.client,deadline:careerMode?'Contrat de cour':'Contrat de cour · Y'})
    else if(handling.taskLoad(p)) Object.assign(fields,{dock:b.s01?'Quai '+(b.semiDock || 'E03'):'Mission',client:b.client,deadline:b.s01 || 'Manutention interne'})
    if(b.s01) {
      const j=handling.current(),i=-1-b.number,d=semi.assigned(j,i)
      const target=handling.plan(j).to[i]
      handlingHint.textContent=semi.powered(j,d)?
        (target.depth?'Tapis embarqué · Déposez '+b.ref+' au seuil et reculez.':
          'Tapis embarqué · Reprenez '+b.ref+' au seuil et déposez-la sur '+target.label+'.'):
        b.ref+' → '+target.label+' · Au chariot, fourches basses sur le pont.'
    }
    for(const [id,value] of Object.entries(fields)) document.getElementById(id).textContent=value
  }
  const inlet=inlets.find(d=>d.load===p || overlaps(d.area,footprint(p)))
  const location=p===cargo?'Sur les fourches':p.outbound?'Départ '+p.outbound.id:
    p.bay?bayLabel(p)+' · '+tierName[p.tier]:inlet?'Réception '+inlet.id:p.loose?'En mouvement':
    cour.exterior(p.x,p.z)?importsYard.at(p) || (p.x>=78 && p.z>=-28 && p.z<=-6?'Hall 02':'Cour extérieure'):
    Math.abs(p.x)>sideWall && semi.active(handling.latest(),semi.wall(p))?'Semi-remorque '+semi.wall(p).id:
    p.tier?'Hors zone · '+tierName[p.tier]:'Au sol'
  const hint=document.querySelector('#sort-hint')
  hint.hidden=b.code===undefined || !!p.outbound || !!p.destination
  if(!hint.hidden) {
    const action=sortHint(p)
    if(hint.textContent!==action) hint.textContent=action
  }
  const position=document.querySelector('#location')
  if(position.textContent!==location) position.textContent=location
  recoverButton.hidden=!recoveryRow(p)
  if(recoveryBill && (recoverButton.hidden || recoveryBill!==b || !readyToRecover())) cancelRecovery()
  const label=recoveryBill?'Confirmer':'Dégager'
  if(recoverButton.firstChild.textContent!==label) recoverButton.firstChild.textContent=label
  nextTicket.disabled=goods.length<2
  const point=p.box.getWorldPosition(new THREE.Vector3())
  point.y+=.74
  point.project(wide===driverView?driver:camera)
  // In the cab the left column holds the camera and the alignment guide.
  inspection.classList.toggle('left',point.x>.38 && wide!==driverView)
  if(p===cargo || Math.abs(point.z)>1 || Math.abs(point.x)>1) return
  pin.hidden=false
  pin.style.left=clamp(50+50*point.x,7,93)+'%'
  pin.style.top='max(27px,'+clamp(50-50*point.y,0,97)+'%)'
}
inspectButton.onclick=()=>setInspection(info.hidden)
nextTicket.onclick=cycleTicket
canvas.addEventListener('click',event=>{
  if(!front.hidden || menu.open || tablet.open || wide===driverView || walking.active) return
  const r=canvas.getBoundingClientRect()
  const p=hitCarton(visibleGoods(),2*(event.clientX-r.left)/r.width-1,1-2*(event.clientY-r.top)/r.height)
  if(p) setInspection(true,p)
  else if(!info.hidden) setInspection(false)
})

const viewport=document.querySelector('#view')
const fleetVisuals=createFleetVisuals()
const fleetUI=createFleetUI()
const driving=()=>!(typeof benchLan!=='undefined' && benchLan.open) && !fittingRoom.open && !fleetUI.open && !contratsCour.opened && front.hidden && (wide===driverView || walking.active) && !menu.open && !tablet.open &&
  !document.querySelector('#freight-dialog').open && !document.querySelector('#job-dialog').open
let pointerState='free'
async function lockDriverPointer() {
  if(pointerState==='releasing' || document.pointerLockElement===viewport || !viewport.requestPointerLock) return
  try {
    await viewport.requestPointerLock()
  } catch {
    // Embedded browsers can deny capture. Relative movement still works
    // inside the view and a subsequent user gesture can retry the lock.
  }
}
function syncDriverPointer() {
  viewport.classList.toggle('driving',driving())
  if(driving()) lockDriverPointer()
  else if(document.pointerLockElement===viewport && pointerState!=='releasing') {
    pointerState='releasing'
    document.exitPointerLock()
  } else if(pointerState==='locked') pointerState='free'
}
document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement===viewport) {
    // The request may finish after a rapid view change or pause.
    if(!driving()) syncDriverPointer()
    else if(pointerState!=='releasing') pointerState='locked'
    return
  }
  // Fast changes can queue several events for a single unlock. Only the
  // loss of a confirmed, active lock means Escape was handled by the browser.
  const previous=pointerState
  pointerState='free'
  if(!driving()) return
  if(previous==='locked') pauseGame()
  else if(previous==='releasing') lockDriverPointer()
})
function viewLabel() {
  walking.label()
  syncDriverPointer()
}
for(const area of [game,menu,front,tablet])
  area.addEventListener('contextmenu',event=>event.preventDefault())
viewport.addEventListener('mousedown',event=>{
  if(!driving() || event.button>2) return
  event.preventDefault()
  lockDriverPointer()
  if(walking.active) {
    if(event.button===1) walking.centre()
    else if(event.button===2 && !benchmarkScene && !document.querySelector('dialog[open]')) floorWork.input('right')
    return
  }
  if(event.button===1) centreLook()
  else handle(event.button===0?1:-1)
})
viewport.addEventListener('mousemove',event=>{
  if(!driving()) return
  const speed=.005*sensitivity.valueAsNumber/100
  if(walking.active) return walking.look(event.movementX*speed,event.movementY*speed)
  head.yaw=clamp(head.yaw+event.movementX*speed,-3.04,3.04)
  head.pitch=clamp(head.pitch-event.movementY*speed,-1.23-lookHeight(),1.34-lookHeight())
  dirty=true
})
window.addEventListener('wheel',event=>{
  if(!front.hidden || benchmarkScene || event.ctrlKey || event.altKey || event.metaKey ||
    !event.deltaY || event.defaultPrevented || document.querySelector('dialog[open]')) return
  if(walking.active) {
    if(!driving()) return
    event.preventDefault()
    return floorWork.wheel(event)
  }
  if(!info.hidden || menu.open || tablet.open || fittingRoom.open || fleetUI.open || contratsCour.opened ||
    handlingView.open || freightUi.open || (event.target instanceof Element && event.target.closest('input,select,textarea'))) return
  event.preventDefault()
  handle(event.deltaY<0?3:-3)
},{passive:false})
const controls={arrowleft:'q',arrowright:'d',a:'q',w:'z'}
const forkAdjustKeys={j:'sideshift',k:'sideshift',h:'sideshift',u:'tilt',o:'tilt'}
const key=e=>controls[e.key.toLowerCase()]||e.key.toLowerCase()
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey || savesDialog.open || fittingRoom.open) return
  if(bossCall.open) {
    e.preventDefault()
    if(!e.repeat && (e.key==='Enter' || e.key===' ')) bossCall.dismiss()
    return
  }
  const yardShortcut=!careerMode && key(e)==='y'
  if(contratsCour.opened) {
    if(e.key==='Escape' || yardShortcut) {
      e.preventDefault()
      if(!e.repeat) contratsCour.back()
    }
    return
  }
  if(yardShortcut && !benchmarkScene && front.hidden && !document.querySelector('dialog[open]')) {
    e.preventDefault()
    if(!e.repeat) contratsCour.open()
    return
  }
  if(!front.hidden && !tablet.open && !(screenId==='complete' && e.key==='Tab')) return navigateMenu(e)
  if(tablet.open) {
    if(e.target.matches?.('#stock-search,#stock-state,#supply-jump select') && !['Tab','Escape','PageUp','PageDown'].includes(e.key)) return
    if(e.target.matches?.('#products input') && e.key.startsWith('Arrow')) return
    if(e.key==='PageUp' || e.key==='PageDown') {
      e.preventDefault()
      const content=document.querySelector('#order-content')
      content.scrollTop+=(e.key==='PageUp'?-1:1)*content.clientHeight*.85
      return
    }
    // Space belongs to the forks. Do not let it activate the focused button.
    if(e.key===' ' && !e.target.matches?.('[data-handle-incident]')) e.preventDefault()
    if(['Tab','Escape','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) {
      e.preventDefault()
      if(e.repeat) return
      if(e.key==='ArrowLeft' || e.key==='ArrowRight') changeOrderDay(e.key==='ArrowLeft'?-1:1)
      else if(e.key==='ArrowUp' || e.key==='ArrowDown') {
        const tabs=accessibleTabs()
        const next=tabs.indexOf(orderTab)+(e.key==='ArrowDown'?1:-1)
        selectOrderTab(tabs[(next+tabs.length)%tabs.length])
      }
      else closeOrders()
    }
    return
  }
  if(e.key.toLowerCase()!=='r') cancelRecovery()
  if(e.key==='Tab' && careerMode && !menu.open) {
    e.preventDefault()
    if(!e.repeat) openOrders()
    return
  }
  if(e.key==='Escape') {
    e.preventDefault()
    if(e.repeat) return
    if(menu.open) dismissPause()
    else pauseGame()
    return
  }
  if(menu.open) {
    if(!pauseMain.hidden && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) {
      e.preventDefault()
      const buttons=[...pauseMain.querySelectorAll('button:enabled')].filter(b=>!b.closest('[hidden]'))
      const current=buttons.indexOf(document.activeElement)
      const direction=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1
      buttons[current<0?0:(current+direction+buttons.length)%buttons.length].focus()
    }
    return
  }
  if(e.key.toLowerCase()==='x' && !benchmarkScene) {
    e.preventDefault()
    if(!e.repeat && !freightUi.open && !handlingView.open) walking.toggle()
    return
  }
  if(walking.active && !(careerMode && key(e)==='l')) {
    if(key(e)==='e' && !e.repeat && mayWork() && cour.manual()) return e.preventDefault()
    if(!e.repeat && floorWork.input(key(e))) return e.preventDefault()
    return walking.keyDown(e)
  }
  if(wide===driverView) {
    if(e.key.toLowerCase()==='c') {centreLook();return}
    if(e.key==='ArrowLeft' || e.key==='ArrowRight') {
      e.preventDefault()
      keys.add(e.key==='ArrowLeft'?'leanLeft':'leanRight')
      return
    }
  }
  const k=key(e)
  if(k==='m' && yard.current()==='retract') {
    e.preventDefault()
    if(!e.repeat) handle(2)
    return
  }
  if(k==='e' && handling.current()) {
    e.preventDefault()
    if(!e.repeat) handlingView.interact()
    return
  }
  if(forkAdjustKeys[k]) {
    if(partInventory(forkAdjustKeys[k]).has(forkAdjustKeys[k])) {
      e.preventDefault()
      if(!e.repeat) keys.add(k)
    }
    return
  }
  if(k==='b' && wide===driverView && partInventory('forkcam').has('forkcam')) {
    e.preventDefault()
    if(!e.repeat) {
      forkCameraEnabled=!forkCameraEnabled
      dirty=true
    }
    return
  }
  if(k==='l' && careerMode) {
    e.preventDefault()
    if(!e.repeat) toggleDeliveryHud()
    return
  }
  if(k==='r' && !info.hidden) {
    e.preventDefault()
    if(!e.repeat) recoverPallet()
    return
  }
  if(k==='i' || k==='n') {
    e.preventDefault()
    if(!e.repeat) {
      if(k==='i' || info.hidden) setInspection(info.hidden)
      else cycleTicket()
    }
    return
  }
  if(!['z','q','s','d',' ','v','f','shift','arrowup','arrowdown'].includes(k)) return
  e.preventDefault()
  if(e.repeat) return
  if(k===' ') handle()
  else if(k==='arrowup') handle(1)
  else if(k==='arrowdown') handle(-1)
  else if(k==='f') {
    guideEnabled=!guideEnabled
    forkOption.checked=guideEnabled
    dirty=true
  }
  else if(k==='v') {
    wide=viewCycle[(viewCycle.indexOf(wide)+1)%viewCycle.length]
    if(wide===1) resetPlacementView(placement.active)
    else if(wide===driverView) {
      resetPlacementView()
      resetDriver()
    } else placement.manual=false
    keys.delete('leanLeft')
    keys.delete('leanRight')
    keys.delete('q')
    keys.delete('d')
    viewLabel()
    dirty=true
  }
  else {instruction='';keys.add(k)}
})
window.addEventListener('keyup',e=>{
  if(walking.active) return walking.keyUp(e)
  if(key(e)==='s' && keys.has('s')) dirty=true
  if(e.key==='ArrowLeft' && keys.delete('leanLeft')) return
  if(e.key==='ArrowRight' && keys.delete('leanRight')) return
  keys.delete(key(e))
})
window.addEventListener('blur',()=>{
  if(keys.has('s')) dirty=true
  keys.clear()
})
// Keep the contact solver on a fixed time step at every display refresh rate.
const physicsStep=1/120
let last=performance.now(),remainder=0
let lanFrameTimer
function scheduleHostStep() {
  // Keep the pending display callback. If it runs late, integrate only the
  // missing time and send fresh poses without queuing another GPU submission.
  lanFrameTimer=setTimeout(()=>frame(performance.now(),true),Math.max(4,33-(performance.now()-last)))
}
function showLanFrame() {
  clearTimeout(lanFrameTimer)
  frame(performance.now())
}
function scheduleFrame() {
  if(serverOnly) return
  if(!lanRole) animationFrame=requestAnimationFrame(frame)
  else if(document.hidden) lanFrameTimer=setTimeout(showLanFrame,16)
  else {
    animationFrame=requestAnimationFrame(showLanFrame)
    if(lanRole==='host') scheduleHostStep()
  }
}
document.addEventListener('visibilitychange',()=>{
  if(!lanRole || !front.hidden) return
  cancelAnimationFrame(animationFrame)
  clearTimeout(lanFrameTimer)
  scheduleFrame()
})
function frame(now,simulationOnly=false) {
  if(!front.hidden) return
  if(lanRole==='host' && lanPeer) expireLanKeys(performance.now())
  // Bound catch-up for both clocks. A slow GPU must not shorten a shift
  // relative to the truck, batteries or conveyors.
  const elapsed=!lanRole && (menu.open || fittingRoom.open || fleetUI.open || contratsCour.opened || freightUi.open || handlingView.open || document.hidden)?0:clamp(now-last,0,250)
  last=now
  const duration=careerMode?Math.min(elapsed,closing-shift.elapsed):elapsed
  if(!serverOnly) {
    particles.advance(duration/1000)
    if(chargeVisual.step(duration/1000)) dirty=true
  }
  const simStart=lanRole==='host'?performance.now():0
  const slices=Math.max(1,Math.ceil(duration/(1000/60)))
  const until=shift.elapsed+duration,advancing=mayWorkDay()
  let refresh=false
  for(let i=0;i<slices;i++) {
    const ms=careerMode && advancing && lanRole!=='guest' && i===slices-1?until-shift.elapsed:duration/slices
    if(stepFrame(ms,slices>1)) refresh=true
    if(!front.hidden) return
  }
  if(refresh) update()
  if(lanRole==='host') {
    const ms=performance.now()-simStart
    if(serverOnly) dedicatedServer.measured(ms,1)
    else if(typeof benchLan!=='undefined') benchLan.sample({simMs:ms,steps:1})
  }
  if(lanRole) pumpLan(now)
  if(careerMode && lanRole!=='guest' && (lanRole==='host' || !menu.open) && now>=nextSave) autoSaveCareer()
  if(serverOnly) return
  if(simulationOnly) return scheduleHostStep()
  if(!fittingRoom.open && !essaiReflets.measure(now) && dirty && !(lanRole && document.hidden) && (lanRole!=='guest' || receivedWorld())) {
    if(lanRole==='guest') drawLanFrame(performance.now())
    else draw()
    if(lanRole && typeof benchLan!=='undefined') benchLan.frame()
  }
  mixWarehouse(duration/1000)
  scheduleFrame()
}
const mayWorkDay=()=>!careerMode || shift.onDuty!==false
function stepFrame(activeMs,deferUpdate=false) {
  const dt=activeMs/1000
  let refresh=false
  if(lanRole!=='guest' && mayWorkDay()) cour.step(dt)
  if(lanRole==='guest') {
    if(walking.active) walking.guestStep(dt)
    else if(wide===driverView && needsHeadUpdate()) {
      moveHead(dt,0)
      dirty=true
    } else if(wide!==driverView) trackPlacement(dt)
  } else if(dt>0 && (yard.busy || walking.busy || floorWork.busy || (lanPeer && lanDriverBusy()) || (wide===driverView && needsHeadUpdate()) ||
    keys.size || (!walking.active && steeringInput) || lift!==fork.target ||
    cargo || (charging() && shift.energy<batteryCapacity()) || placement.progress>0 || Math.abs(velocity)+Math.abs(omega)>.001 ||
    semi.moving() || inlets.some(i=>i.moving) || exits.some(d=>d.load) ||
    pallets.some(p=>p.loose||p.fall||p.vx||p.vz||p.active && p.motion?.some(Boolean)) ||
    axes.some(a=>Math.abs(a.q)+Math.abs(a.v)>.0001))) {
    remainder+=dt
    while(remainder>=physicsStep) {
      simulate(physicsStep)
      remainder-=physicsStep
    }
    // Conserver les pas à 120 Hz et les records transitoires. Une seule pose
    // du stock et une seule mise à jour du HUD par image, même au dernier arrêt.
    if(deferUpdate) {
      if(careerMode) recordOccupancy(stockCount())
      refresh=true
    } else update()
  } else if(dt>0 && mayWorkDay() && handling.current()?.drive) {
    // Both trucks may be stationary when a pallet becomes available
    // (opening, saved game, hand-off or restored power). Start the belt
    // without waking the whole physics world while the threshold is busy.
    handling.advanceDock(dt)
  }
  // Sur la dernière image, enregistrer un contact à temps avant de figer le bilan.
  // Le badge du matin continue à déclencher l'horloge à l'image suivante.
  const finalFrame=careerMode && lanRole!=='guest' && shift.onDuty && shift.elapsed+activeMs>=closing
  if(finalFrame) badgeSwipe.step(Math.max(0,closing-shift.elapsed)/1000)
  if(careerMode && lanRole!=='guest' && activeMs>0) advanceClock(activeMs)
  if(!finalFrame) badgeSwipe.step(dt)
  return refresh
}
if(!benchmarkScene && !serverOnly) readCareer()
if(!benchmarkScene && !serverOnly) showScreen('choices',suspended?'continue':'career')
