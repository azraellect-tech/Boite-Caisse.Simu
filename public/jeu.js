const canvas = document.querySelector('canvas')
const renderer = new THREE.WebGLRenderer({canvas, antialias:true})
renderer.setSize(1600,896,false)
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x15252e)
const camera = new THREE.OrthographicCamera(-10,10,5.6,-5.6,.1,100)
scene.add(new THREE.HemisphereLight(0xfffaff,0xb7cfe8,1.9))
const sun = new THREE.DirectionalLight(0xffedd6,2.1)
sun.position.set(-6,10,4)
scene.add(sun)

const cube = new THREE.BoxGeometry()
const materials = new Map()
const steel=0x304052, rubber=0x18202b, yellow=0xffaa09, orange=0xf86c23
function part(parent,x,y,z,color,geometry=cube) {
  if(!materials.has(color)) materials.set(color,new THREE.MeshLambertMaterial({color}))
  const mesh = new THREE.Mesh(geometry,materials.get(color))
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
  return box(scene,x,height,z,w,.008,d,color)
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
}

// Warehouse dimensions in metres. X and Z span the floor.
box(scene,0,-.22,0,24,.44,16,steel)
floor(0,0,24,16,0x84959e,0)
for(let i=-10;i<=10;i+=4) floor(i,0,.022,16,0x71838e)
for(let i=-6;i<=6;i+=4) floor(0,i,24,.022,0x71838e)
box(scene,0,1.5,-8,24,3,.18,steel)
sign('QUAI  07',0,2.3,-7.88,5,'white')
for(const s of [-1,1]) {
  floor(0,s*7.7,23.5,.1,yellow)
  floor(s*11.7,0,.1,15.4,yellow)
  for(let i=-8;i<=8;i+=1.2) floor(i,s*1.65,.68,.07,0xf5ebca)
  for(const x of [-10,10]) box(scene,x,1.25,-7.88,3.3,2.5,.13,0x718494)
  for(let x=-7;x<=7;x+=3.5) {
    const z=s*6.35
    floor(x+.2,z-.15,3.55,2,0x586976)
    const levels=s<0?2:1
    for(const a of [-1,1]) for(const b of [-1,1])
      box(scene,x+a*1.67,levels*.65,z+b*.76,.11,levels*1.3,.11,steel)
    for(let j=0;j<levels;j++) {
      box(scene,x,j*1.3+.16,z,3.4,.15,1.55,orange)
      for(const a of [-1,0,1]) {
        const h=.68+.12*((x+7+3*a+9)%3)
        box(scene,x+a*1.04,.24+j*1.3+h/2,z,.94,h,1.24,a?0xbc8050:0xe9ae70)
        box(scene,x+a*1.04,.25+j*1.3+h/2,z,.14,h,1.25,0xf3ce95)
      }
    }
  }
}

function bay(x,z,color,name) {
  floor(x,z,2.6,2.2,color,.022)
  floor(x,z,2.43,2.03,0x394e5a,.032)
  sign(name,x,.05,z+.62,2.5,'white',true)
  return {x,z}
}
const arrival=bay(-10,0,yellow,'ENTRÉE')
const dock=bay(10,0,0x39ffac,'DÉPART')
const slots=[-3.25,3.25].flatMap((z,i)=>[-5,0,5].map((x,j)=>bay(x,z,0x45caff,'S 0'+(i*3+j+1))))
function parcel() {
  const p=new THREE.Group()
  box(p,0,.09,0,1.24,.15,1.1,0xb98353)
  box(p,0,.61,0,1.12,.9,1,0xe68c38)
  for(const s of [-1,1]) box(p,s*.32,.62,0,.08,.91,1.01,0xffe6a1)
  box(p,0,1.08,0,.42,.02,.32,0xffffef)
  scene.add(p)
  return p
}
for(const place of [arrival,...slots]) place.model=parcel()

const truck=new THREE.Group()
scene.add(truck)
const body=(...args)=>box(truck,...args)
body(0,.045,0,2.22,.012,1.28,0x45535e)
body(-.12,.45,0,2.12,.46,1.14,yellow)
body(-.86,.81,0,.67,.67,1.22,yellow)
body(-1.2,.69,0,.08,.32,1.13,steel)
body(-.36,.8,0,.54,.24,.68,rubber)
body(-.58,1.12,0,.15,.65,.66,rubber)
body(.42,1.03,0,.12,.72,.12,steel).rotation.z=-.23
body(.32,1.38,0,.32,.06,.36,rubber)
for(const s of [-1,1]) {
  for(const x of [-.67,.56]) body(x,1.29,s*.51,.085,1.42,.085,rubber)
  body(.98,1.16,s*.44,.13,2.26,.12,steel)
  body(1.63,.19,s*.36,1.3,.075,.12,steel)
  body(-1.21,.95,s*.43,.06,.14,.23,0xff3924)
  body(.65,1.87,s*.44,.12,.15,.18,0xffffdc)
  for(const x of [-.76,.66]) {
    for(const [r,w,color] of [[.33,.25,rubber],[.19,.265,0x94a2a9],[.094,.28,steel]]) {
      const wheel=part(truck,x,.345,s*.57,color,new THREE.CylinderGeometry(r,r,w,24))
      wheel.rotation.x=Math.PI/2
    }
  }
}
body(0,2,0,1.54,.14,1.24,yellow)
for(let i=-2;i<=2;i++) body(0,2.075,i*.19,.98,.02,.09,steel)
body(-.59,2.18,.44,.17,.22,.17,orange)
for(const h of [.4,1.15,2.2]) body(.99,h,0,.14,.12,1.02,steel)
const load=parcel()
truck.add(load)
load.position.set(1.65,.24,0)

const keys=new Set()
const stock=new Map()
let x,z,heading,cargo,waiting,delivered,wide,dirty
const message=document.querySelector('p')
function reset() {
  x=-6
  z=0
  heading=Math.PI
  waiting=1
  delivered=0
  cargo=null
  wide=false
  keys.clear()
  stock.clear()
  update()
}
function tip() {
  return {x:x+1.65*Math.cos(heading),z:z+1.65*Math.sin(heading)}
}
function nearby() {
  const t=tip()
  return [arrival,dock,...slots].find(p=>Math.hypot(t.x-p.x,t.z-p.z)<1.25)
}
function handle() {
  const p=nearby()
  if(!cargo && p===arrival && waiting<=6) cargo={id:waiting++,stored:false}
  else if(!cargo && stock.has(p)) {
    cargo=stock.get(p)
    stock.delete(p)
  } else if(cargo && slots.includes(p) && !stock.has(p)) {
    cargo.stored=true
    stock.set(p,cargo)
    cargo=null
  } else if(cargo?.stored && p===dock) {
    delivered++
    cargo=null
  } else return update('Visez le centre de la zone avec les fourches. Chaque colis doit passer en stock avant la livraison.')
  update()
}
function update(note) {
  dirty=true
  load.visible=!!cargo
  for(const p of [arrival,...slots]) {
    p.model.visible=p===arrival?waiting<=6:stock.has(p)
    p.model.position.set(p.x,.06,p.z)
  }
  document.querySelector('output').textContent='Livrés '+delivered+'/6    ·    En stock '+stock.size+'    ·    Chariot '+(cargo?'n° '+cargo.id:'vide')
  message.textContent=note || (delivered===6?'Service terminé ! Les six colis sont livrés.':
    cargo ? cargo.stored?'Livrez au quai vert à droite.':'Posez le colis sur un emplacement bleu avec Espace.':
    stock.size?'Reprenez un colis en stock avec Espace pour le livrer.':'Avancez vers l’entrée jaune à gauche et appuyez sur Espace pour charger.')
}

// Three overlapping discs cover the counterweight, chassis and forks.
function clearAt(px,pz,a) {
  for(const [offset,r] of [[-.6,.72],[.48,.76],[1.68,.7]]) {
    const u=Math.abs(px+offset*Math.cos(a)), v=Math.abs(pz+offset*Math.sin(a))
    if(u+r>11.8 || v+r>7.8 || Math.hypot(Math.max(0,u-8.75),Math.max(0,Math.abs(v-6.35)-.85))<r) return false
  }
  return true
}
function drive(dt) {
  const turn=Number(keys.has('d'))-Number(keys.has('q'))
  const speed=4*(Number(keys.has('z'))-Number(keys.has('s')))
  const next=heading+turn*1.95*dt
  if(clearAt(x,z,next)) heading=next
  const dx=speed*dt*Math.cos(heading), dz=speed*dt*Math.sin(heading)
  if(clearAt(x+dx,z+dz,heading)) {
    x+=dx
    z+=dz
  }
}
function draw() {
  truck.position.set(x,0,z)
  truck.rotation.y=-heading
  const cx=wide?0:x, cz=wide?0:z
  camera.zoom=wide?.56:1.26
  camera.updateProjectionMatrix()
  camera.position.set(cx+8,17,cz+16)
  camera.lookAt(cx,.65,cz)
  renderer.render(scene,camera)
  dirty=false
}
const controls={arrowleft:'q',arrowright:'d',arrowup:'z',arrowdown:'s',a:'q',w:'z'}
const key=e=>controls[e.key.toLowerCase()]||e.key.toLowerCase()
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey) return
  const k=key(e)
  if(!['z','q','s','d',' ','v'].includes(k)) return
  e.preventDefault()
  if(e.repeat) return
  if(k===' ') handle()
  else if(k==='v') {wide=!wide;dirty=true}
  else keys.add(k)
})
window.addEventListener('keyup',e=>keys.delete(key(e)))
window.addEventListener('blur',()=>keys.clear())
document.querySelector('button').onclick=reset
let last=performance.now()
function frame(now) {
  let dt=Math.min(.1,(now-last)/1000)
  last=now
  if(keys.size) {
    while(dt>0) {
      const step=Math.min(dt,1/120)
      drive(step)
      dt-=step
    }
    dirty=true
  }
  if(dirty) draw()
  requestAnimationFrame(frame)
}
reset()
requestAnimationFrame(frame)
