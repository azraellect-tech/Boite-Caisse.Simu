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
  for(const u of [-.61,0,.61]) for(const v of [-.61,0,.61])
    box(p,u,.12,v,.16,.24,.16,0x98592c)
  for(let i=-3;i<=3;i++) box(p,i*.2,.28,0,.192,.08,1.4,0xe4ac69)
  box(p,0,.84,0,1.27,1.04,1.27,0xd87721)
  for(const s of [-1,1]) box(p,s*.38,.845,0,.075,1.05,1.285,0xffda86)
  box(p,0,1.37,0,.42,.02,.32,0xffffef)
  scene.add(p)
  return p
}

const truck=new THREE.Group()
const forks=new THREE.Group()
truck.add(forks)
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
  box(forks,1.72,.15,s*.305,1.36,.08,.115,0x8294a0)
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
const keys=new Set()
const pallets=Array.from({length:6},(_,i)=>({id:i+1,model:parcel()}))
const message=document.querySelector('p')
let x,z,heading,cargo,waiting,delivered,wide,dirty,lift,animation,notice
const ground=.045, raised=.52, slack=ground+.24-.19
const resting=()=>pallets.filter(p=>p.active && p!==cargo)
const near=(p,b)=>Math.abs(p.x-b.x)<1.02 && Math.abs(p.z-b.z)<.88
function reset() {
  x=-6
  z=0
  heading=Math.PI
  waiting=delivered=wide=lift=0
  cargo=animation=null
  notice=''
  keys.clear()
  for(const p of pallets) Object.assign(p,{active:false,stored:false,shipped:false})
  replenish()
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
const footprint=p=>rect(p.x,p.z,p.a,.7,.7)
const racks=[-6.35,6.35].map(v=>rect(0,v,0,8.75,.85))
function blocked(b) {
  return Math.abs(b.x)+Math.abs(b.c)*b.w+Math.abs(b.s)*b.d>11.8 ||
    Math.abs(b.z)+Math.abs(b.s)*b.w+Math.abs(b.c)*b.d>7.8 ||
    racks.some(r=>overlaps(r,b))
}
function shapes(t) {
  const chassis=offset(t,-.09,0,1.16,.71)
  const blades=[-.305,.305].map(v=>offset(t,1.72,v,.68,.0575))
  const load=cargo && footprint({...offset(t,cargo.u,cargo.v),a:t.a+cargo.angle})
  return {chassis,blades,load,all:[chassis,...blades,...(load?[load]:[])]}
}
function hits(parts,b) {
  if(overlaps(parts.chassis,b) || (parts.load && overlaps(parts.load,b))) return true
  if(!parts.blades.some(f=>overlaps(f,b))) return false
  for(const u of [-.61,0,.61]) for(const v of [-.61,0,.61]) {
    const foot=offset(b,u,v,.08,.08)
    if(parts.blades.some(f=>overlaps(f,foot))) return true
  }
  return false
}
function replenish() {
  if(waiting===6 || resting().some(p=>!p.stored && !p.moved)) return
  const area=rect(arrival.x,arrival.z,0,.95,.95)
  if(shapes(rect(x,z,heading)).all.some(b=>overlaps(area,b)) ||
    resting().some(p=>overlaps(area,footprint(p)))) return
  Object.assign(pallets[waiting++],arrival,{active:true,a:0,moved:false})
}
function move(dx,dz,da,canPush=true) {
  const t=rect(x+dx,z+dz,heading+da)
  const parts=shapes(t)
  if(parts.all.some(blocked)) return
  const others=resting()
  const contacts=others.filter(p=>hits(parts,footprint(p)))
  if(contacts.length) {
    // High ground friction. A turning mast cannot sweep through a pallet.
    if(da || contacts.some(p=>p.shipped)) return
    if(canPush) return move(dx*.045,dz*.045,0,false)
    for(const p of contacts) {
      const b=rect(p.x+dx,p.z+dz,p.a,.7,.7)
      if(blocked(b) || others.some(q=>!contacts.includes(q)&&overlaps(b,footprint(q)))) return
    }
    for(const p of contacts) {p.x+=dx; p.z+=dz}
  }
  x=t.x
  z=t.z
  heading=t.a
  if(cargo) Object.assign(cargo,{x:parts.load.x,z:parts.load.z,a:parts.load.a})
}
function drive(dt) {
  const turn=Number(keys.has('d'))-Number(keys.has('q'))
  const speed=Number(keys.has('z'))-Number(keys.has('s'))
  const slow=keys.has('shift')
  if(turn) move(0,0,turn*(slow?.42:1.95)*dt)
  if(speed) {
    const distance=speed*(slow?.75:4)*dt
    move(distance*Math.cos(heading),distance*Math.sin(heading),0)
  }
  replenish()
}
function grip() {
  const t=rect(x,z,heading)
  for(const p of resting()) {
    if(p.shipped) continue
    const u=(p.x-x)*t.c+(p.z-z)*t.s
    const v=(p.z-z)*t.c-(p.x-x)*t.s
    const angle=p.a-heading
    // Each blade must stay inside its own opening through the centre row.
    const skew=angle-Math.round(angle/(Math.PI/2))*Math.PI/2
    if(u<1.76 || u>2.14 || Math.abs(skew)>.21) continue
    const aligned=[-.305,.305].every(side=>[-.69,.25].every(depth=>{
      const lateral=(side-v-depth*Math.sin(skew))/Math.cos(skew)
      return Math.abs(lateral-side)+.0575/Math.cos(skew)<.225
    }))
    if(aligned) return {p,u,v,angle}
  }
}
function handle() {
  if(animation) return
  notice=''
  if(cargo) animation='down'
  else {
    const g=grip()
    if(!g) {
      notice='Alignez les deux fourches dans les ouvertures et avancez au-delà du milieu de la palette.'
      return update()
    }
    cargo=g.p
    Object.assign(cargo,{u:g.u,v:g.v,angle:g.angle,moved:true})
    animation='up'
  }
  update()
}
function animateLift(dt) {
  lift=THREE.MathUtils.clamp(lift+(animation==='up'?1:-1)*dt,0,raised)
  if(lift===0) {
    if(slots.some(b=>near(cargo,b))) cargo.stored=true
    if(cargo.stored && near(cargo,dock)) {
      cargo.shipped=true
      delivered++
    }
    cargo=null
    animation=null
  } else if(lift===raised) animation=null
}
function update() {
  dirty=true
  forks.position.y=lift
  const parts=shapes(rect(x,z,heading))
  for(const p of pallets) {
    if(p.active && p.shipped && !parts.all.some(b=>overlaps(b,footprint(p)))) p.active=false
    p.model.visible=p.active
    if(!p.active) continue
    p.model.position.set(p.x,ground+(p===cargo?Math.max(0,lift-slack):0),p.z)
    p.model.rotation.y=-p.a
  }
  const count=resting().filter(p=>slots.some(b=>near(p,b))).length
  const status='Livrés '+delivered+'/6    ·    En stock '+count+'    ·    Chariot '+(cargo?'n° '+cargo.id:'vide')
  const output=document.querySelector('output')
  if(output.textContent!==status) output.textContent=status
  const hint=animation?'Manutention en cours…':delivered===6?'Service terminé !':notice ||
    (cargo ? (near(cargo,dock)&&cargo.stored?'Espace pour livrer.':slots.some(b=>near(cargo,b))?'Espace pour stocker.':
      cargo.stored?'Rejoignez le quai vert ou posez la palette au sol.':'Déposez la palette dans une zone bleue avant livraison.') :
      resting().some(p=>p.shipped)?'Reculez pour libérer le quai.':grip()?'Fourches engagées · Espace pour lever.':
      'Engagez les deux fourches sous une palette. Maintenez Maj pour manœuvrer lentement.')
  if(message.textContent!==hint) message.textContent=hint
}
function draw() {
  truck.position.set(x,0,z)
  truck.rotation.y=-heading
  const cx=wide?0:x, cz=wide?0:z
  camera.zoom=wide===1?.56:wide===2?2.45:1.26
  camera.updateProjectionMatrix()
  camera.position.set(cx+8,17,cz+16)
  camera.lookAt(cx,.65,cz)
  if(wide===2) {
    const focus=offset(rect(x,z,heading),1.25,0)
    camera.position.set(focus.x+8,6,focus.z+16)
    camera.lookAt(focus.x,.87,focus.z)
  }
  renderer.render(scene,camera)
  dirty=false
}
const controls={arrowleft:'q',arrowright:'d',arrowup:'z',arrowdown:'s',a:'q',w:'z'}
const key=e=>controls[e.key.toLowerCase()]||e.key.toLowerCase()
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey) return
  const k=key(e)
  if(!['z','q','s','d',' ','v','shift'].includes(k)) return
  e.preventDefault()
  if(e.repeat) return
  if(k===' ') handle()
  else if(k==='v') {wide=(wide+1)%3;dirty=true}
  else {notice=''; keys.add(k)}
})
window.addEventListener('keyup',e=>keys.delete(key(e)))
window.addEventListener('blur',()=>keys.clear())
document.querySelector('button').onclick=reset
let last=performance.now()
function frame(now) {
  let dt=Math.min(.1,(now-last)/1000)
  last=now
  if(keys.size || animation) {
    while(dt>0) {
      const step=Math.min(dt,1/120)
      if(animation) animateLift(step)
      else drive(step)
      dt-=step
    }
    update()
  }
  if(dirty) draw()
  requestAnimationFrame(frame)
}
reset()
requestAnimationFrame(frame)
