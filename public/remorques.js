// Both dock levellers are flush with the aisle. Depth starts at the
// rear sill and increases into the trailer on either side of the hall.
const semi=(()=>{
  const gap=1.05,length=13.5,half=1.18
  const east={id:'S01',side:1,get x(){return sideWall},z:0}
  const west={id:'S02',side:-1,get x(){return -sideWall},get z(){return sideDockZ}}
  const docks=[east,west]
  const catalog=[
    {kind:'unload',name:'Décharger la semi',pay:280,goods:['PA','EL'],incoming:2,
      brief:'Déployez le pont avec E. Sortez M01 puis M02 en marche arrière et posez-les sur leurs repères.'},
    {kind:'load',name:'Charger une tournée',pay:360,goods:['FO','EL','IN'],incoming:0,
      brief:'Chargez M01 au fond, M02 au centre et M03 près de la porte pour le premier arrêt. Équilibrez les masses.'},
    {kind:'swap',name:'Échanger les lots',pay:405,goods:['IM','FO','TE'],incoming:1,
      brief:'Déchargez M01. Chargez ensuite M02 au fond pour le second arrêt et M03 près de la porte pour le premier.'},
    {kind:'double',name:'Deux tournées',pay:480,goods:['FO','IN','PA','TE'],incoming:0,
      brief:'Chargez M01 et M02 à S01, M03 et M04 à S02. Commandez chaque pont avec E. Les camions peuvent partir séparément.'}
  ]
  const is=j=>j!=null && handling.definition(j)?.incoming!==undefined
  const double=j=>j!=null && handling.definition(j)?.kind==='double'
  const primary=j=>j?.dock===west.id?west:east
  const assigned=(j,i)=>double(j) && i>=2?west:primary(j)
  const bays=j=>!is(j)?[]:double(j)?docks:[primary(j)]
  // Keep the original ramp field for single jobs, including old careers.
  const key=(j,d)=>double(j) && d===west?'ramp2':'ramp'
  const time=(j,d)=>is(j) && (double(j) || d===primary(j))?j[key(j,d)]:undefined
  const active=(j=handling.latest(),d)=>d?time(j,d)<8:is(j) && (j.ramp<8 || j.ramp2<8)
  const open=d=>d?time(handling.current(),d)===2:docks.some(open)
  const running=t=>t>=0 && t!==2 && t<8
  const moving=(j=handling.latest())=>is(j) && (running(j.ramp) || running(j.ramp2))
  const mask=(j,d)=>!double(j)?(1<<handling.size(j))-1:d===east?3:12
  function valid(j) {
    if(!is(j)) return j.ramp===undefined && j.ramp2===undefined && j.dock===undefined
    if(double(j)?j.dock!==undefined:j.ramp2!==undefined || j.dock!==undefined && j.dock!==west.id) return false
    const list=bays(j)
    return list.every(d=>{
      const t=time(j,d)
      return Number.isFinite(t) && (t===-1 || t>=0 && t<=2 || t>=3 && t<=8) &&
        !((j.missing & mask(j,d)) && t>=3)
    }) && list.every(d=>time(j,d)>=5)===!!j.done
  }
  function focus(j,driver) {
    if(!double(j)) return primary(j)
    if(handling.taskLoad(driver.cargo)) return assigned(j,-driver.cargo.bill.number-1)
    if(j.ramp>=5) return west
    if(j.ramp2>=5) return east
    return Math.hypot(driver.x-west.x,driver.z-west.z)<Math.hypot(driver.x-east.x,driver.z-east.z)?west:east
  }
  function plan(j) {
    const dock=primary(j)
    const stage=(dz,label,d=dock)=>({x:d.side*(7.6-2.6*(j.layout%3)),
      z:d.z+d.side*(j.layout>=3?-dz:dz),a:d===east?0:Math.PI,tier:0,label,dock:d.id})
    const slot=(depth,label,stop,d=dock)=>({x:d.x+d.side*(gap+depth),z:d.z,
      a:d===east?0:Math.PI,tier:0,depth,label,stop,dock:d.id})
    const door=slot(3.1,'Porte',1),nose=slot(10.4,'Fond',2)
    const receive=stage(-2.65,'Réception 1'),ready=stage(0,'Préparation')
    const side=stage(2.65,'Réception 2')
    switch(handling.definition(j).kind) {
      case 'unload': return {from:[door,nose],to:[receive,side]}
      case 'load': return {from:[ready,side,receive],to:[nose,slot(6.75,'Centre',2),door]}
      case 'swap': return {from:[door,ready,side],to:[receive,nose,door]}
      case 'double': return {from:[ready,side,stage(0,'Préparation',west),stage(2.65,'Préparation',west)],
        to:[nose,door,slot(10.4,'Fond',2,west),slot(3.1,'Porte',1,west)]}
    }
  }
  const wall=b=>b.x<0?west:east
  const extent=b=>Math.abs(b.c)*b.w+Math.abs(b.s)*b.d
  const width=(b,d)=>Math.abs(b.z-d.z)+Math.abs(b.s)*b.w+Math.abs(b.c)*b.d
  const enters=b=>Math.abs(b.x)+extent(b)>sideWall-.2
  const inside=b=>open(wall(b)) && width(b,wall(b))<=half && Math.abs(b.x)+extent(b)<=sideWall+gap+length-.12
  const tooHigh=(parts,h,carried)=> (carried || h>clearance+.001) && parts.all.some(enters)
  function clear(d=east,j=handling.current()) {
    // Restrict the interlock to this bay, even if an E03 shuttle is
    // carrying freight through the same wall further along the aisle.
    const span=gap+length
    const passage=rect(d.x+d.side*(span-.40)/2,d.z,0,(span+.40)/2,1.77)
    const onBridge=b=>overlaps(b,passage)
    return !shapes(rect(x,z,heading)).all.some(onBridge) && !opposingTruck()?.all.some(onBridge) &&
      !pallets.some(p=>(p.active || p.fall) && (!handling.taskLoad(p) || assigned(j,-p.bill.number-1)!==d) &&
        onBridge(footprint(p)))
  }
  function canAct(driver,d=east) {
    return Math.hypot(driver.x-d.x,driver.z-d.z)<=16
  }
  function placed(p,target) {
    if(p.tier!==0) return false
    const b=footprint(p)
    if(!target.depth) return Math.abs(p.x-target.x)+extent(b)<=1.26 &&
      Math.abs(p.z-target.z)+.7*(Math.abs(b.s)+Math.abs(b.c))<=1.26
    // Allow adjustments for trim anywhere within each marked zone.
    return width(b,target)<=half && Math.abs(p.x-target.x)<=1.1
  }
  function review(items,d) {
    const outbound=items.filter(it=>it.target.depth)
    const aboard=outbound.filter(({p})=>p?.active && !p.lost && !p.loose && !p.lanLoose &&
      p!==cargo && p!==lanOther?.cargo && p.tier===0 && d.side*p.x>=sideWall+gap+.7 &&
      Math.abs(p.z-d.z)<=half)
    const mass=aboard.reduce((kg,{p})=>kg+p.mass,0)
    const centre=mass?aboard.reduce((m,{p})=>m+p.mass*(d.side*p.x-sideWall-gap),0)/mass:0
    const ordered=aboard.every(a=>aboard.every(b=>a.target.stop>=b.target.stop || d.side*(a.p.x-b.p.x)<0))
    const complete=aboard.length===outbound.length
    const balanced=!mass || Math.abs(centre-length/2)<=.8
    return {mass,centre,ordered,complete,balanced,expected:outbound.length,aboard:aboard.length}
  }
  // -1 latched, 0..2 extend, 2 traversable, 3..5 retract, 5..8 pull away.
  function step(j,dt,finish,changed) {
    if(!moving(j)) return
    let dirty=false
    for(const d of bays(j)) {
      const field=key(j,d),t=j[field]
      if(!running(t)) continue
      const end=t<2?2:t<5?5:8
      j[field]=Math.min(end,t+dt)
      if(j[field]!==end) continue
      dirty=true
      if(end!==5) continue
      // Check this manifest again just before releasing its vehicle. A
      // partner may have picked up an inbound pallet during retraction.
      const {ready,items}=handling.progress(j,readLanTruck(),d)
      if(!ready) {
        j[field]=2
        continue
      }
      if(bays(j).every(b=>time(j,b)>=5)) finish(j,items)
      else for(const {p} of items) recycle(p)
      playSharedSound('confirm',.57,d)
    }
    if(dirty) changed()
  }
  function sound(channels) {
    const j=handling.latest()
    if(!active(j)) return
    for(const d of bays(j)) {
      const t=time(j,d)
      if(t>=8) continue
      const v=clamp((t-5)/3,0,1)
      const motor={x:d.x+d.side*(gap+length+1.25+13*v*v),z:d.z,vx:d.side*8.67*v,vz:0}
      const power=THREE.MathUtils.smoothstep(t,4.85,5.75)
      channels.push([d.id+'-diesel','dieselIdle',.19*(1-v),.98+.69*power,motor],
        [d.id+'-pull','dieselPull',.37*power*(1-v),.94,motor])
      if(t>=0 && t<2 || t>=3 && t<5) channels.push([d.id+'-lift','door',.17,.57,d])
    }
  }
  return {catalog,gap,length,half,is,active,open,moving,valid,plan,enters,inside,tooHigh,clear,canAct,
    docks,west,east,bays,assigned,primary,double,key,time,mask,focus,wall,placed,review,step,sound}
})()

// The dock is independent of the conveyor exits. The trailer, leveller,
// lights and the two shutters use the same timeline as the collision gate.
function createManualDock(dock) {
  const {gap,length,half}=semi
  const {x,z,side,id}=dock
  const site=new THREE.Group()
  site.position.set(x,0,z)
  site.rotation.y=-side*Math.PI/2
  scene.add(site)
  const door=shutter(site,3.54,3.15,0,0x718494)
  dockHardware(site,'out',0,0,0)
  const overhead=new THREE.Group()
  site.add(overhead)
  box(overhead,0,3.31,0,4,.46,.43,0x193b48)
  overhead.add(sign(id+'  /  SEMI',0,3.32,.228,2.1,'#ffcb71'))
  site.add(sign(id,0,.044,2.23,1.66,'#ffbd42',true))
  site.add(sign('CHARIOT',0,.041,2.71,1.51,'#ffdf95',true))
  const road=box(site,0,-1.03,-17,6.6,.18,34,0x354854)
  road.receiveShadow=true
  const light=new THREE.MeshBasicMaterial({color:0xff6045,toneMapped:false})
  const plate=new THREE.Group()
  site.add(plate)
  plate.position.set(0,.044,.08)
  box(plate,0,-.045,-.62,2.38,.094,1.24,0x687d8c)
  for(let i=0;i<11;i++) box(plate,0,.005,-.08-i*.108,2.09,.009,.023,0x81949e)
  const trailer=semiTrailer(-side,length-4.69,side)
  const {vehicle,cutaway,wheels,rear}=trailer
  vehicle.visible=false
  site.add(vehicle)
  // Load rails, rub strips and recessed interior lights.
  for(const s of [-1,1]) {
    const panel=s===side?cutaway:vehicle
    box(site,1.86*s,1.58,0,.22,3.16,.44,steel)
    box(site,1.57*s,1.47,-.53,.32,2.94,1.03,rubber)
    box(overhead,1.37*s,3.32,.225,.36,.15,.035,light)
    box(site,1.2*s,.03,.69,.095,.012,.88,light)
    for(let i=0;i<5;i++) box(site,1.86*s,.14+i*.26,.24,.22,.13,.07,yellow)
    box(plate,1.113*s,.005,-.62,.105,.012,1.24,yellow)
    box(site,1.20*s,.024,2,.07,.009,3.94,yellow)
    if(dock===semi.west) {
      // Align the centre of the truck with the two amber marks to turn
      // clear of the rack ends at X = −13.65 m.
      box(site,1.49*s,.032,3.50,.5,.009,.12,yellow)
      box(site,1.74*s,.032,3.50,.09,.009,.4,yellow)
    }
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
  vehicle.add(sign(id+'   /   FOND',0,1.56,-length+.105,1.84,'#e1effa'))
  box(vehicle,0,.57,-length+.112,2.31,.10,.018,yellow)
  const red=0xff4b37,green=0x48ffaf
  const span=gap+length,centre=x+side*span/2
  const deck=obstacle(span,.2,half*2,centre,ground-.1,z)
  warehouseFloors.push(deck)
  const solids=[deck,obstacle(.16,3,2.6,x+side*span,1.5,z),
    ...[-1,1].map(s=>obstacle(span,3,.1,centre,1.5,z+s*(half+.05)))]
  for(const body of solids) world.removeBody(body)
  let lastRamp
  function update() {
    // The warehouse door and leveller are permanent. An empty bay has the
    // same closed pose as the end of a departure, even on a fresh load.
    const job=handling.latest(),occupied=semi.active(job,dock)
    const t=occupied?semi.time(job,dock):8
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
    cutaway.visible=seated || !semi.open(dock)
    overhead.visible=cutaway.visible
  }
  return {site,vehicle,door,plate,view,update}
}

function semiDiagram(index,dock) {
  const j={id:index,layout:0,dock},task=handling.definition(j)
  const {from,to}=semi.plan(j)
  const gold='#ffc25c',mint='#84e7d0',light='#cfdfeb'
  const label=(x,y,t,c=light,size=12)=>`<text x="${x}" y="${y}" fill="${c}" text-anchor="middle" font-family="system-ui" font-weight="700" font-size="${size}">${t}</text>`
  if(semi.double(j)) {
    const line=(d,y,i)=>`<rect x="13" y="${y}" width="414" height="70" rx="7" fill="#1c3242"/>
      <rect x="106" y="${y+8}" width="101" height="54" rx="4" fill="#31665e"/>
      <rect x="309" y="${y+8}" width="101" height="54" rx="4" fill="#654b28"/>
      ${label(57,y+32,d.id,gold,17)}${label(57,y+49,d===semi.east?'EST':'OUEST',light,10)}
      ${label(157,y+30,handling.ref(i),mint,16)}${label(157,y+49,'Fond · arrêt 2')}
      ${label(258,y+40,'puis →',light,14)}
      ${label(360,y+30,handling.ref(i+1),gold,16)}${label(360,y+49,'Porte · arrêt 1')}`
    return line(semi.east,15,0)+line(semi.west,96,2)+label(220,196,'E  ·  Commander le pont le plus proche',mint,13)
  }
  let map=`<rect width="440" height="216" rx="8" fill="#0b1c28"/>
    <path d="M118 10V63 M118 139V158" stroke="#688592" stroke-width="5"/>
    <rect x="99" y="69" width="61" height="64" rx="3" fill="#506776"/>
    <path d="M104 72H154 M104 130H154" stroke="${gold}" stroke-width="3" stroke-dasharray="6 4"/>
    <path d="M159 56H392V145H159" fill="#172f40" stroke="#718a9a" stroke-width="4"/>
    <rect x="398" y="65" width="30" height="71" rx="7" fill="#218c98"/>
    <path d="M415 73V127" stroke="#092436" stroke-width="9" stroke-linecap="round"/>
    <path d="M159 101H385" stroke="#486679" stroke-dasharray="4 5"/>`+
    label(57,32,'DÉPÔT',light)+label(130,53,semi.primary(j).id,gold)+label(275,28,'SEMI  /  13,5 m',light)+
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
