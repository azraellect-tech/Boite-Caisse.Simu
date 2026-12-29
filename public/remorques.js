// S01 is a flush, side-loading dock. Depth runs along world +X, starting
// at the rear sill of the trailer. The vehicle remains locked to the bay
// until both forklifts and every non-manifest load are clear.
const semi=(()=>{
  const gap=1.05,length=13.5,half=1.18
  const catalog=[
    {kind:'unload',name:'Décharger la semi',pay:280,goods:['PA','EL'],incoming:2,
      brief:'Déployez le pont de S01 avec E. Sortez M01 puis M02 en marche arrière et posez-les sur leurs repères.'},
    {kind:'load',name:'Charger une tournée',pay:360,goods:['FO','EL','IN'],incoming:0,
      brief:'Chargez M01 au fond, M02 au centre et M03 près de la porte pour le premier arrêt. Équilibrez les masses.'},
    {kind:'swap',name:'Échanger les lots',pay:405,goods:['IM','FO','TE'],incoming:1,
      brief:'Déchargez M01. Chargez ensuite M02 au fond pour le second arrêt et M03 près de la porte pour le premier.'}
  ]
  const is=j=>j!=null && handling.definition(j)?.incoming!==undefined
  const active=(j=handling.latest())=>is(j) && j.ramp<8
  const open=()=>handling.current()?.ramp===2
  const moving=(j=handling.latest())=>active(j) && j.ramp>=0 && j.ramp!==2
  const valid=j=>!is(j)?j.ramp===undefined:
    Number.isFinite(j.ramp) && (j.ramp===-1 || j.ramp>=0 && j.ramp<=2 || j.ramp>=3 && j.ramp<=8) &&
    (j.ramp>=5)===!!j.done && !(j.missing && j.ramp>=3)
  function plan(j) {
    const start=sideWall+gap
    const stage=(z,label)=>({x:7.6-2.6*(j.layout%3),z:j.layout>=3?-z:z,a:0,tier:0,label})
    const slot=(depth,label,stop)=>({x:start+depth,z:0,a:0,tier:0,depth,label,stop})
    const door=slot(3.1,'Porte',1),nose=slot(10.4,'Fond',2)
    const receive=stage(-2.65,'Réception 1'),ready=stage(0,'Préparation')
    const side=stage(2.65,'Réception 2')
    switch(handling.definition(j).kind) {
      case 'unload': return {from:[door,nose],to:[receive,side]}
      case 'load': return {from:[ready,side,receive],to:[nose,slot(6.75,'Centre',2),door]}
      case 'swap': return {from:[door,ready,side],to:[receive,nose,door]}
    }
  }
  const front=b=>b.x+Math.abs(b.c)*b.w+Math.abs(b.s)*b.d
  const width=b=>Math.abs(b.z)+Math.abs(b.s)*b.w+Math.abs(b.c)*b.d
  const enters=b=>front(b)>sideWall-.2
  const inside=b=>open() && width(b)<=half && front(b)<=sideWall+gap+length-.12
  const tooHigh=(parts,h,carried)=> (carried || h>clearance+.001) && parts.all.some(enters)
  const threshold=()=>rect(sideWall-.05,0,0,.35,1.77)
  const onBridge=b=>enters(b) || overlaps(b,threshold())
  function clear() {
    return !shapes(rect(x,z,heading)).all.some(onBridge) && !opposingTruck()?.all.some(onBridge) &&
      !pallets.some(p=>(p.active || p.fall) && !handling.taskLoad(p) && onBridge(footprint(p)))
  }
  function canAct(driver) {
    return Math.hypot(driver.x-sideWall,driver.z)<=16
  }
  function placed(p,target) {
    if(p.tier!==0) return false
    const b=footprint(p)
    if(!target.depth) return Math.abs(p.x-target.x)+(front(b)-p.x)<=1.26 &&
      Math.abs(p.z-target.z)+.7*(Math.abs(b.s)+Math.abs(b.c))<=1.26
    // Depth is a loading zone, not a snap point. A driver may adjust the
    // longitudinal trim anywhere within the three marked zones.
    return width(b)<=half && Math.abs(p.x-target.x)<=1.1
  }
  function review(items) {
    const outbound=items.filter(it=>it.target.depth)
    const aboard=outbound.filter(({p})=>p?.active && !p.lost && !p.loose && !p.lanLoose &&
      p!==cargo && p!==lanOther?.cargo && p.tier===0 && p.x>=sideWall+gap+.7)
    const mass=aboard.reduce((kg,{p})=>kg+p.mass,0)
    const centre=mass?aboard.reduce((m,{p})=>m+p.mass*(p.x-sideWall-gap),0)/mass:0
    const ordered=aboard.every(a=>aboard.every(b=>a.target.stop>=b.target.stop || a.p.x<b.p.x))
    const complete=aboard.length===outbound.length
    const balanced=!mass || Math.abs(centre-length/2)<=.8
    return {mass,centre,ordered,complete,balanced,expected:outbound.length,aboard:aboard.length}
  }
  // One host clock covers the dock interlocks, animation, saves and LAN.
  // -1 latched, 0..2 extend, 2 traversable, 3..5 retract, 5..8 pull away.
  function step(j,dt,finish,changed) {
    if(!moving(j)) return
    const end=j.ramp<2?2:j.ramp<5?5:8
    j.ramp=Math.min(end,j.ramp+dt)
    if(j.ramp!==end) return
    if(end===5) {
      // Another driver could have picked up or bumped a received pallet
      // in the depot during retraction. Never pay or recycle a carried load.
      const {ready,items}=handling.progress(j,readLanTruck())
      if(!ready) {
        j.ramp=2
        changed()
        return
      }
      finish(j,items)
      playSharedSound('confirm',.57,{x:sideWall,z:0})
    }
    changed()
  }
  function sound(channels) {
    const j=handling.latest()
    if(!active(j)) return
    const t=j.ramp
    const v=clamp((t-5)/3,0,1)
    const motor={x:sideWall+gap+length+1.25+13*v*v,z:0,vx:8.67*v,vz:0}
    const power=THREE.MathUtils.smoothstep(t,4.85,5.75)
    channels.push(['S01-diesel','dieselIdle',.19*(1-v),.98+.69*power,motor],
      ['S01-pull','dieselPull',.37*power*(1-v),.94,motor])
    if(t>=0 && t<2 || t>=3 && t<5) channels.push(['S01-lift','door',.17,.57,{x:sideWall,z:0}])
  }
  return {catalog,gap,length,half,is,active,open,moving,valid,plan,enters,inside,tooHigh,clear,canAct,
    placed,review,step,sound}
})()

// The dock is independent of the conveyor exits. The trailer, leveller,
// lights and the two shutters use the same timeline as the collision gate.
function createManualDock() {
  const {gap,length,half}=semi
  const site=new THREE.Group()
  site.position.x=sideWall
  site.rotation.y=-Math.PI/2
  scene.add(site)
  const door=shutter(site,3.54,3.15,0,0x718494)
  dockHardware(site,'out',0,0,0)
  const overhead=new THREE.Group()
  site.add(overhead)
  box(overhead,0,3.31,0,4,.46,.43,0x193b48)
  overhead.add(sign('S01  /  SEMI',0,3.32,.228,2.1,'#96ffec'))
  site.add(sign('S01',0,.044,2.6,1.66,'#ffbd42',true))
  const road=box(site,0,-1.03,-17,6.6,.18,34,0x354854)
  road.receiveShadow=true
  const light=new THREE.MeshBasicMaterial({color:0xff6045,toneMapped:false})
  const plate=new THREE.Group()
  site.add(plate)
  plate.position.set(0,.044,.08)
  box(plate,0,-.045,-.62,2.38,.094,1.24,0x687d8c)
  for(let i=0;i<11;i++) box(plate,0,.005,-.08-i*.108,2.09,.009,.023,0x81949e)
  const trailer=semiTrailer(-1,length-4.69)
  const {vehicle,cutaway,wheels,rear}=trailer
  vehicle.visible=false
  site.add(vehicle)
  // Load rails, rub strips and recessed interior lights.
  for(const s of [-1,1]) {
    const panel=s>0?cutaway:vehicle
    box(site,1.86*s,1.58,0,.22,3.16,.44,steel)
    box(site,1.57*s,1.47,-.53,.32,2.94,1.03,rubber)
    box(overhead,1.37*s,3.32,.225,.36,.15,.035,light)
    box(site,1.2*s,.03,.69,.095,.012,.88,light)
    for(let i=0;i<5;i++) box(site,1.86*s,.14+i*.26,.24,.22,.13,.07,yellow)
    box(plate,1.113*s,.005,-.62,.105,.012,1.24,yellow)
    box(site,1.20*s,.024,2,.07,.009,3.94,yellow)
    box(site,1.67*s,-.93,-16,.09,.01,31,0xffd57a)
    box(vehicle,1.13*s,.047,-length/2,.055,.01,length-.09,0xffbd42)
    box(vehicle,1.22*s,.12,-length/2,.11,.14,length-.08,steel)
    for(let i=0;i<9;i++) {
      const z=-.7-1.5*i
      box(panel,1.198*s,1.28,z,.027,2.38,.06,0x637b8c)
      box(panel,1.155*s,2.47,z,.06,.05,.82,0xffffef)
      box(panel,1.177*s,.42,z,.025,.048,.095,0xffb113)
    }
  }
  for(let i=0;i<12;i++)
    box(vehicle,0,.042,-.84-i*1.08,2.26,.003,.018,0x344c60)
  vehicle.add(sign('S01   /   FOND',0,1.56,-length+.105,1.84,'#e1effa'))
  box(vehicle,0,.57,-length+.112,2.31,.10,.018,yellow)
  const red=0xff4b37,green=0x48ffaf
  // Extend the rigid-body floor for loose pallets while S01 is in use.
  const span=gap+length
  const deck=obstacle(span,.2,half*2,sideWall+span/2,ground-.1,0)
  warehouseFloors.push(deck)
  const solids=[deck,obstacle(.16,3,2.6,sideWall+span,1.5,0),
    ...[-1,1].map(s=>obstacle(span,3,.1,sideWall+span/2,1.5,s*(half+.05)))]
  for(const body of solids) world.removeBody(body)
  let lastRamp
  function update() {
    // The warehouse door and leveller are permanent. An empty bay has the
    // same closed pose as the end of a departure, even on a fresh load.
    const job=handling.latest(),occupied=semi.active(job)
    const t=occupied?job.ramp:8
    if(t===lastRamp) return
    lastRamp=t
    if(vehicle.visible!==occupied) {
      vehicle.visible=occupied
      for(const body of solids) {
        if(occupied) world.addBody(body)
        else world.removeBody(body)
      }
    }
    const phase=(a,b)=>THREE.MathUtils.smoothstep(t,a,b)
    const opened=phase(0,1)-phase(4,5)
    openShutter(door,3.15,opened)
    openShutter(rear,2.68,opened)
    const distance=13*clamp((t-5)/3,0,1)**2
    vehicle.position.z=-gap-distance
    for(const axle of wheels) axle.rotation.x=-distance/.43
    light.color.setHex(t===2?green:red)
    plate.rotation.x=(1-phase(1,2)+phase(3,4))*Math.PI*.49
  }
  function view(seated) {
    // Look into the cargo bay from the three-quarter and overview cameras.
    cutaway.visible=seated || !semi.open()
    overhead.visible=cutaway.visible
  }
  return {site,vehicle,door,plate,view,update}
}

function semiDiagram(index) {
  const j={id:index,layout:0},task=handling.definition(j)
  const {from,to}=semi.plan(j)
  const gold='#ffc25c',mint='#84e7d0',light='#cfdfeb'
  const label=(x,y,t,c=light,size=12)=>`<text x="${x}" y="${y}" fill="${c}" text-anchor="middle" font-family="system-ui" font-weight="700" font-size="${size}">${t}</text>`
  let map=`<rect width="440" height="216" rx="8" fill="#0b1c28"/>
    <path d="M118 10V63 M118 139V158" stroke="#688592" stroke-width="5"/>
    <rect x="99" y="69" width="61" height="64" rx="3" fill="#506776"/>
    <path d="M104 72H154 M104 130H154" stroke="${gold}" stroke-width="3" stroke-dasharray="6 4"/>
    <path d="M159 56H392V145H159" fill="#172f40" stroke="#718a9a" stroke-width="4"/>
    <rect x="398" y="65" width="30" height="71" rx="7" fill="#218c98"/>
    <path d="M415 73V127" stroke="#092436" stroke-width="9" stroke-linecap="round"/>
    <path d="M159 101H385" stroke="#486679" stroke-dasharray="4 5"/>`+
    label(57,32,'DÉPÔT',light)+label(130,53,'S01',gold)+label(275,28,'SEMI  /  13,5 m',light)+
    label(130,105,'PONT','#ffffff')+label(194,46,'PORTE',light,10)+label(354,46,'FOND',light,10)
  const slot=(x,y,i,color,caption)=>{
    const bill=handling.bill(j,i)
    return `<rect x="${x-31}" y="${y-24}" width="62" height="48" rx="4" fill="${color}"/>
      ${label(x,y-4,bill.ref,'#0c2230',15)}${label(x,y+13,bill.mass+' kg','#0c2230',11)}`+
      label(x,y+38,caption,color,11)
  }
  for(const [i,t] of to.entries()) {
    if(i<task.incoming && task.kind==='swap') map+=slot(54,73,i,mint,'À SORTIR')
    else {
      const site=t.depth?t:from[i],at=site.depth<5?202:site.depth<9?275:348
      map+=slot(at,99,i,t.depth?gold:mint,t.depth?'ARRÊT '+t.stop:'À SORTIR')
    }
  }
  if(task.kind!=='swap') map+=label(57,111,task.incoming?'←':'→',task.incoming?mint:gold,39)
  const line=task.kind==='swap'?'Sortez M01  ·  Entrez M02 puis M03':task.incoming?'Porte → dépôt  ·  M01 puis M02':'Fond → porte  ·  M01, M02 puis M03'
  return map+label(220,179,line,'#f2f7fa',14)+label(220,201,'E  ·  Déployer le pont et autoriser le départ',mint,12)
}
