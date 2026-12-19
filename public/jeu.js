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
  const carton=new THREE.Group()
  p.add(carton)
  p.userData.carton=carton
  carton.position.y=.84
  box(carton,0,0,0,1.27,1.04,1.27,0xd87721)
  for(const s of [-1,1]) box(carton,s*.38,.005,0,.075,1.05,1.285,0xffda86)
  box(carton,0,.53,0,.42,.02,.32,0xffffef)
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
let x,z,heading,cargo,delivered,wide,dirty,lift,target,velocity,omega,broken
const ground=.045, raised=1.12, slack=ground+.24-.19
const resting=()=>pallets.filter(p=>p.active && p!==cargo)
const near=(p,b)=>Math.abs(p.x-b.x)<1.02 && Math.abs(p.z-b.z)<.88
function reset() {
  x=-6
  z=0
  heading=Math.PI
  target=velocity=omega=broken=delivered=wide=lift=0
  cargo=null
  for(const axis of axes) axis.q=axis.v=0
  keys.clear()
  for(const p of pallets) recycle(p)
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
  if(lift>slack) return true
  for(const u of [-.61,0,.61]) for(const v of [-.61,0,.61]) {
    const foot=offset(b,u,v,.08,.08)
    if(parts.blades.some(f=>overlaps(f,foot))) return true
  }
  return false
}
function replenish() {
  const next=pallets.find(p=>!p.active && !p.shipped && !p.fall)
  if(!next || resting().some(p=>!p.stored && !p.moved)) return
  const area=rect(arrival.x,arrival.z,0,.95,.95)
  if(shapes(rect(x,z,heading)).all.some(b=>overlaps(area,b)) ||
    resting().some(p=>overlaps(area,footprint(p)))) return
  Object.assign(next,arrival,{active:true,a:0,moved:false})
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
// The load and chassis each have two damped angular degrees of freedom.
const axes=Array.from({length:4},()=>({q:0,v:0}))
const [pitch,roll,nose,lean]=axes
const clamp=THREE.MathUtils.clamp
function spring(axis,goal,dt) {
  axis.v+=((goal-axis.q)*66-9*axis.v)*dt
  axis.q+=axis.v*dt
}
for(const p of pallets) {
  p.mass=[740,940,650,850,1020,780][p.id-1]
  p.box=p.model.userData.carton
  p.tag=document.createElement('div')
  p.tag.style.cssText='position:absolute;transform:translate(-50%,-100%);pointer-events:none'
  document.querySelector('#view').append(p.tag)
}
function recycle(p) {
  Object.assign(p,{active:false,stored:false,shipped:false,fall:null,damage:0,lost:false})
  p.model.add(p.box)
  p.box.position.set(0,.84,0)
  p.box.rotation.set(0,0,0)
  p.box.visible=true
  p.tag.hidden=true
  for(const band of p.box.children.slice(1,3)) band.visible=true
}
function support() {
  const t=rect(x,z,heading)
  for(const p of resting()) {
    if(p.shipped) continue
    const u=(p.x-x)*t.c+(p.z-z)*t.s
    const v=(p.z-z)*t.c-(p.x-x)*t.s
    const angle=p.a-heading
    const b=footprint(p)
    // Sample the portions of each tine actually under the deck.
    const contacts=[]
    for(const side of [-.305,.305]) {
      for(let i=0;i<=34;i++) {
        const d=1.04+i*.04
        if(overlaps(b,offset(t,d,side,.019,.055))) contacts.push([d,side])
      }
    }
    if(!contacts.length) continue
    const sides=contacts.map(c=>c[1])
    return {p,u,v,angle,front:Math.max(...contacts.map(c=>c[0])),
      left:Math.min(...sides),right:Math.max(...sides)}
  }
}
function handle() {
  target=target?0:raised
  update()
}
function lower() {
  if(cargo.lost) {
    cargo.active=false
    if(!cargo.fall) recycle(cargo)
  } else {
    if(slots.some(b=>near(cargo,b))) cargo.stored=true
    if(cargo.stored && near(cargo,dock)) {
      cargo.shipped=true
      delivered++
    }
  }
  cargo=null
}
function balance(dt,accel,angularAccel) {
  const p=cargo
  const height=Math.max(0,lift-slack)
  const weight=p&&!p.lost?p.mass/800:0
  const fraction=Math.min(1,height/.32)
  let forward=0,side=0
  if(p && weight) {
    // Effective centre of mass under braking, yaw acceleration and turning.
    const arm=(.84+height*.24)/9.81
    const fx=p.u+arm*(omega*omega*p.u-accel)
    const fz=p.v-arm*(omega*velocity+angularAccel*p.u-omega*omega*p.v)
    forward=(fx-clamp(fx,1.04,p.front))*1.65+.08*(fx-p.u)
    side=(fz-clamp(fz,p.left,p.right))*1.55+.24*p.v
  }
  const torque=weight*fraction
  spring(pitch,clamp(forward*torque,-.48,.93),dt)
  spring(roll,clamp(side*torque,-.88,.88),dt)
  spring(nose,clamp(torque*((p?.u||0)*.021+forward*.12),-.09,.17),dt)
  spring(lean,clamp(torque*(side*.27+(p?.v||0)*.14),-.26,.26),dt)
  if(!p||p.lost) return
  const tilt=Math.hypot(pitch.q+nose.q,roll.q+lean.q)*fraction
  const stress=tilt>.29 ? (.125+tilt*.3)*weight : -.23
  p.damage=clamp(p.damage+stress*dt,0,1)
  if(p.damage>=1) rupture(p)
}
function pose(p) {
  if(p!==cargo) {
    p.model.position.set(p.x,ground,p.z)
    p.model.rotation.set(0,-p.a,0,"YXZ")
    return
  }
  const h=Math.max(0,lift-slack)
  const f=Math.min(1,h/.32)
  const a=f*(pitch.q+nose.q),b=f*(roll.q+lean.q)
  p.model.rotation.set(b,-heading,-a,'YXZ')
  p.model.rotateY(heading-p.a)
  // Pivot around the supported edge instead of rotating through the floor.
  const shift=Math.max(0,p.u-p.front)*Math.sin(a)
    +(p.v-clamp(p.v,p.left,p.right))*Math.sin(b)
  const m=new THREE.Matrix4().makeRotationFromQuaternion(p.model.quaternion).elements
  const minHeight=.7*(Math.abs(m[1])+Math.abs(m[9]))
  const forkDrop=Math.min(p.u,p.front)*Math.sin(nose.q)-truck.position.y
  p.model.position.set(p.x,ground+Math.max(minHeight,h-shift-forkDrop*f),p.z)
}
function rupture(p) {
  pose(p)
  scene.attach(p.box)
  p.lost=true
  broken++
  for(const band of p.box.children.slice(1,3)) band.visible=false
  const angle=heading+Math.atan2(roll.q+lean.q,pitch.q+nose.q)
  const dir=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle))
  p.fall={dir,axis:new THREE.Vector3(dir.z,0,-dir.x),vy:0,speed:2.9,age:0,landed:false}
}
function fall(p,dt) {
  const f=p.fall,box=p.box
  if(!f.landed) {
    const next=box.position.clone().addScaledVector(f.dir,f.speed*dt)
    if(blocked(rect(next.x,next.z,0,.8,.8))) f.speed=0
    else box.position.copy(next)
    box.rotateOnWorldAxis(f.axis,2.4*dt)
    f.vy-=9.81*dt
    box.position.y+=f.vy*dt
    const m=new THREE.Matrix4().makeRotationFromQuaternion(box.quaternion).elements
    const bottom=.045+.635*(Math.abs(m[1])+Math.abs(m[9]))+.52*Math.abs(m[5])
    if(box.position.y<=bottom) {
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
function simulate(dt) {
  const old=lift
  lift+=clamp(target-lift,-dt,dt)
  if(old<=slack && lift>slack && !cargo) {
    const g=support()
    if(g) {
      const {p,...contact}=g
      cargo=p
      Object.assign(cargo,{...contact,moved:true})
    }
  }
  if(cargo && lift<=slack) lower()
  const px=x,pz=z,pa=heading
  drive(dt)
  const speed=((x-px)*Math.cos(heading)+(z-pz)*Math.sin(heading))/dt
  const accel=(speed-velocity)*6
  const angularAccel=((heading-pa)/dt-omega)*6
  velocity+=accel*dt
  omega+=angularAccel*dt
  balance(dt,accel,angularAccel)
  for(const p of pallets) if(p.fall) fall(p,dt)
}
function indicators() {
  for(const p of pallets) {
    const angry=p.fall?.landed
    p.tag.hidden=!angry && (p!==cargo || p.lost)
    if(p.tag.hidden) continue
    const point=p.box.getWorldPosition(new THREE.Vector3())
    point.y+=.95
    point.project(camera)
    p.tag.style.left=clamp(50+50*point.x,8,92)+'%'
    p.tag.style.top=clamp(50-50*point.y,16,96)+'%'
    const n=Math.round(100*p.damage)
    const color=n>65?'#ff5743':n>0?'#ffc140':'#57eab0'
    const html=angry?
      '<div style="background:white;border:3px solid #101820;border-radius:50%;padding:4px 14px;font-size:34px">😡</div><div style="margin:-6px auto;width:0;border:10px solid transparent;border-top:14px solid white"></div>':
      '<div style="padding:6px 10px;background:#10202eee;border-radius:6px;font:bold 12px system-ui;color:white">SANGLES · '+(100-n)+' %<div style="background:#5b4444;margin-top:4px;height:5px"><div style="height:100%;width:'+(100-n)+'%;background:'+color+'"></div></div></div>'
    if(p.label!==html) {p.tag.innerHTML=html;p.label=html}
  }
}
function update() {
  dirty=true
  truck.rotation.set(lean.q,-heading,-nose.q,'YXZ')
  truck.position.y=Math.abs(lean.q)*.57+Math.abs(nose.q)*.7
  forks.position.y=lift
  const parts=shapes(rect(x,z,heading))
  for(const p of pallets) {
    if(p.active && p.shipped && !parts.all.some(b=>overlaps(b,footprint(p)))) p.active=false
    p.model.visible=p.active
    if(p.active) pose(p)
  }
  const count=resting().filter(p=>slots.some(b=>near(p,b))).length
  const status='Livrés '+delivered+'/6    ·    En stock '+count+'    ·    Cassés '+broken+'    ·    '+(cargo&&!cargo.lost?cargo.mass+' kg':'À vide')
  const output=document.querySelector('output')
  if(output.textContent!==status) output.textContent=status
  const hint=delivered===6?'Service terminé !':cargo?.lost?'Sangles rompues ! Abaissez les fourches pour libérer la palette.':
    cargo?.damage>.05?'Charge instable ! Ralentissez et abaissez les fourches pour préserver les sangles.':
    cargo ? (cargo.stored?'Rejoignez le quai vert et abaissez les fourches.':'Abaissez les fourches sur une zone bleue pour stocker le colis.') :
    resting().some(p=>p.shipped)?'Reculez pour libérer le quai.':target?'Fourches hautes · Espace pour descendre.':
    support()?'Fourches sous la palette · Espace pour lever. Une prise trop courte risque de basculer.':
    'Engagez les deux fourches sous une palette. Maintenez Maj pour manœuvrer lentement.'
  if(message.textContent!==hint) message.textContent=hint
}
function draw() {
  truck.position.set(x,truck.position.y,z)
  truck.rotation.y=-heading
  const cx=wide?0:x, cz=wide?0:z
  camera.zoom=wide===1?.56:wide===2?2.08:1.26
  camera.updateProjectionMatrix()
  camera.position.set(cx+8,17,cz+16)
  camera.lookAt(cx,.65,cz)
  if(wide===2) {
    const focus=offset(rect(x,z,heading),1.25,0)
    camera.position.set(focus.x+8,6,focus.z+16)
    camera.lookAt(focus.x,1.34,focus.z)
  }
  renderer.render(scene,camera)
  indicators()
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
  else keys.add(k)
})
window.addEventListener('keyup',e=>keys.delete(key(e)))
window.addEventListener('blur',()=>keys.clear())
document.querySelector('button').onclick=reset
let last=performance.now()
function frame(now) {
  let dt=Math.min(.1,(now-last)/1000)
  last=now
  if(keys.size || lift!==target || cargo || pallets.some(p=>p.fall) || axes.some(a=>Math.abs(a.q)+Math.abs(a.v)>.0001) || Math.abs(velocity)+Math.abs(omega)>.001) {
    while(dt>0) {
      const step=Math.min(dt,1/120)
      simulate(step)
      dt-=step
    }
    update()
  }
  if(dirty) draw()
  requestAnimationFrame(frame)
}
reset()
requestAnimationFrame(frame)
