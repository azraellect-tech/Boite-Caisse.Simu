const lanBridge=window.quaiLan
const lanFeedback=document.querySelector('#lan-feedback')
const lanStatus=document.querySelector('#lan-status')
const lanTag=document.querySelector('#lan-tag')
const lanMoves=['z','q','s','d','shift']
const lanActions=[]
let lanHeld=[],lanLastPacket=0,lanAddress='',lanAttempt=0,lanPending=null,lanWaitingState=null

function readLanTruck() {
  return {x,z,heading,velocity,omega,lift,liftSpeed,bend,yawTransfer,steeringInput,
    base:fork.base,carry:fork.carry,cargo,axes:axes.map(a=>[a.q,a.v]),
    spins:tyres.map(({rim})=>rim.rotation.z),beaconAngle:beacon.rotation.y,instruction}
}
function setLanTruck(state) {
  ({x,z,heading,velocity,omega,lift,liftSpeed,bend,yawTransfer,steeringInput,cargo,instruction}=state)
  fork.base=state.base
  fork.carry=state.carry
  axes.forEach((axis,i)=>[axis.q,axis.v]=state.axes[i])
  tyres.forEach(({rim},i)=>{rim.rotation.z=state.spins[i]})
  beacon.rotation.y=state.beaconAngle
  animateWheels(0,0,0,0)
}
function makeLanTruck() {
  const materials=new Map(),parts=new Map()
  function copy(source) {
    if(source===interior || source.isCamera || source.isLight) return null
    const node=source.clone(false)
    parts.set(source,node)
    if(node.isMesh) {
      if(!materials.has(source.material)) {
        const material=source.material.clone()
        if(material.color?.getHex()===yellow) material.color.setHex(0x35add2)
        materials.set(source.material,material)
      }
      node.material=materials.get(source.material)
      node.material.opacity=1
      if(outerCab.includes(source)) node.visible=true
    }
    for(const child of source.children) {
      const clone=copy(child)
      if(clone) node.add(clone)
    }
    return node
  }
  const model=copy(truck)
  scene.add(model)
  const colliders=lanRole==='host'?createTruckColliders():null
  if(colliders) for(const body of Object.values(colliders)) world.addBody(body)
  return {truck:model,colliders,materials,
    mast:parts.get(mast),middleMast:parts.get(middleMast),forks:parts.get(forks),
    beacon:parts.get(beacon),lens:parts.get(beaconLens),
    wheels:tyres.map(({rim,knuckle,rear,side})=>({rim:parts.get(rim),knuckle:parts.get(knuckle),rear,side}))}
}
function removeLanTruck() {
  if(!lanModel) return
  scene.remove(lanModel.truck)
  if(lanModel.colliders) for(const body of Object.values(lanModel.colliders)) world.removeBody(body)
  for(const material of lanModel.materials.values()) material.dispose()
  lanModel=null
  lanTag.hidden=true
  dirty=true
}
function paintLanTruck(state) {
  lanModel??=makeLanTruck()
  const {truck:model,mast:top,middleMast:mid,forks:tines,wheels,beacon:light,lens}=lanModel
  const nose=state.axes[2][0],lean=state.axes[3][0]
  model.rotation.set(lean,-state.heading,-nose,'YXZ')
  model.position.set(state.x,Math.abs(lean)*.57+Math.abs(nose)*.7,state.z)
  top.position.y=Math.max(0,state.lift-1.44)
  mid.position.y=top.position.y/2
  tines.position.set(1.04,state.lift+.19,0)
  tines.rotation.z=-state.bend
  light.rotation.y=state.beaconAngle
  lens.material.emissiveIntensity=state.cargo && !state.cargo.lost?1.8:0
  wheels.forEach(({rim,knuckle,rear,side},i)=>{
    rim.rotation.z=state.spins[i]
    if(rear) {
      const tangent=state.steeringInput*.86
      knuckle.rotation.y=Math.atan2(wheelbase*tangent,wheelbase-side*halfTrack*tangent)
    }
  })
  model.updateMatrixWorld(true)
}
function drawLanTag(camera) {
  if(!lanOther || !lanModel) {
    lanTag.hidden=true
    return
  }
  const point=new THREE.Vector3(lanOther.x,2.7,lanOther.z).project(camera)
  lanTag.hidden=point.z>1 || point.z<-1 || Math.abs(point.x)>.95 || Math.abs(point.y)>.9
  if(!lanTag.hidden) {
    lanTag.style.left=(50+50*point.x)+'%'
    lanTag.style.top=(50-50*point.y)+'%'
  }
}
function withLanPeer(action) {
  const host=readLanTruck(),hostKeys=[...keys]
  setLanTruck(lanPeer)
  lanOther=host
  keys.clear()
  for(const key of lanHeld) keys.add(key)
  try {
    action()
  } finally {
    lanPeer=readLanTruck()
    lanOther=lanPeer
    setLanTruck(host)
    keys.clear()
    for(const key of hostKeys) keys.add(key)
  }
}
function lanDriverBusy() {
  return lanHeld.length || lanActions.length || Math.abs(lanPeer.velocity)+Math.abs(lanPeer.omega)>.001 ||
    lanPeer.lift!==lanPeer.base+(lanPeer.carry?clearance:0) || lanPeer.cargo
}
function stepLanDriver(dt) {
  withLanPeer(()=>{
    for(const action of lanActions.splice(0)) handle(action,false)
    const previous=liftSpeed,before=velocity,yaw=omega
    advanceLift(dt)
    advanceLift(dt)
    drive(dt,false)
    balance(dt,clamp((velocity-before)/dt,-12,12),clamp((omega-yaw)/dt,-10,10),
      clamp((liftSpeed-previous)/dt,-3.2,3.2))
    animateBeacon(dt)
  })
  paintLanTruck(lanPeer)
}
function spawnLanPeer() {
  const here=shapes(rect(x,z,heading)).all
  const spots=[[dockX-3,3],[4,4],[-3,4],[0,-12],[aisleX,-19],[-5,3],[6,-24]]
  const [sx,sz]=spots.find(([px,pz])=>{
    const spawn=shapes(rect(px,pz,0),null)
    return !spawn.all.some(b=>outside(b) || inRack(b) || here.some(a=>overlaps(a,b)) ||
      pallets.some(p=>(p.active || p.inbound) && overlaps(footprint(p),b)))
  }) || [0,4]
  lanPeer={x:sx,z:sz,heading:0,velocity:0,omega:0,lift:0,liftSpeed:0,bend:0,yawTransfer:0,
    steeringInput:0,base:0,carry:false,cargo:null,axes:axes.map(()=>[0,0]),spins:tyres.map(()=>0),
    beaconAngle:0,instruction:''}
  lanOther=lanPeer
  paintLanTruck(lanPeer)
  updateLanStatus()
  sendLanState()
}
function releaseLanPeer() {
  if(!lanPeer) return
  lanHeld=[]
  lanActions.length=0
  withLanPeer(()=>{
    if(!cargo) return
    if(cargo.lost) {
      cargo.active=false
      if(!cargo.fall) recycle(cargo)
      cargo=null
    } else {
      const tier=tierFor(lift)
      if(lift<.35 || (tier>0 && Math.abs(lift-tiers[tier])<.35 && inRack(footprint(cargo)))) {
        lower(lift<.35?0:tier)
      } else {
        alignForks()
        pose(cargo)
        freePallet(cargo,Math.max(0,cargo.model.position.y-ground))
        cargo=null
      }
    }
  })
  lanPeer=lanOther=null
  removeLanTruck()
  updateLanStatus()
}

function networkTruck(state) {
  const {cargo,...vehicle}=state
  return {...vehicle,load:cargo?{id:cargo.id,...pick(cargo,contacts),withdrawing:!!cargo.withdrawing}:null}
}
function sendLanState() {
  if(!lanPeer) return
  alignForks()
  const loads=pallets.slice(0,freeLoads).map(p=>{
    if(p.active || p.inbound) pose(p)
    const detached=p.box.parent===scene
    return {number:p.bill?.number ?? 0,x:p.x,z:p.z,a:p.a,tier:p.tier,damage:p.damage,
      active:p.active,inbound:p.inbound,shipped:p.shipped,lost:p.lost,bay:idOf(p.bay),tiedBay:idOf(p.tiedBay),
      destination:idOf(p.destination),broken:!!(p.fall?.landed || p.loose?.broken),
      position:p.model.position.toArray(),quaternion:p.model.quaternion.toArray(),
      carton:detached?{position:p.box.position.toArray(),quaternion:p.box.quaternion.toArray()}:null}
  })
  lanBridge.sendState({host:networkTruck(readLanTruck()),guest:networkTruck(lanPeer),
    loads,delivered,broken,
    inlets:inlets.map(d=>({time:d.time,moving:d.moving,load:idOf(d.load)})),
    exits:exits.map(d=>({time:d.time,load:idOf(d.load),length:d.length??0,startDepth:d.startDepth??0,
      path:d.load?[d.path.x,d.path.z,d.path.a,d.path.w,d.path.d]:null}))})
}
const finiteVector=(data,count)=>Array.isArray(data) && data.length===count && data.every(Number.isFinite)
const vehicleNumbers=['x','z','heading','velocity','omega','lift','liftSpeed','bend','yawTransfer','steeringInput','base','beaconAngle']
const lanId=id=>id===null || (Number.isInteger(id) && id>=1 && id<=freeLoads)
function validLanTruck(state) {
  return state && vehicleNumbers.every(key=>Number.isFinite(state[key])) &&
    state.lift>=0 && state.lift<=raised+.01 && [...tiers,palletHeight].includes(state.base) &&
    typeof state.carry==='boolean' && finiteVector(state.spins,tyres.length) &&
    Array.isArray(state.axes) && state.axes.length===axes.length && state.axes.every(a=>finiteVector(a,2)) &&
    (state.load===null || state.load && state.load.id!==null && lanId(state.load.id) &&
      contacts.every(key=>Number.isFinite(state.load[key])))
}
function decodeLanTruck(state) {
  const load=state.load
  const p=byId(pallets,load?.id)
  if(p) Object.assign(p,pick(load,contacts),{withdrawing:!!load.withdrawing})
  return {...pick(state,vehicleNumbers),axes:state.axes,spins:state.spins,carry:state.carry,
    instruction:typeof state.instruction==='string'?state.instruction.slice(0,180):'',cargo:p}
}
function validLanLoad(p) {
  return p && Number.isInteger(p.number) && p.number>=0 && p.number<=freeLoads &&
    [0,1,2].includes(p.tier) && [p.x,p.z,p.a,p.damage].every(Number.isFinite) &&
    finiteVector(p.position,3) && finiteVector(p.quaternion,4) &&
    (p.carton===null || p.carton && finiteVector(p.carton.position,3) && finiteVector(p.carton.quaternion,4))
}
function validLanWorld(state) {
  const docks=(list,expected)=>Array.isArray(list) && list.length===expected.length &&
    list.every(d=>d && Number.isFinite(d.time) && d.time>=0 && lanId(d.load))
  return validLanTruck(state.host) && validLanTruck(state.guest) &&
    (!state.host.load || state.host.load.id!==state.guest.load?.id) &&
    Array.isArray(state.loads) && state.loads.length===freeLoads && state.loads.every(validLanLoad) &&
    docks(state.inlets,inlets) && docks(state.exits,exits) &&
    state.exits.every(d=>[d.length,d.startDepth].every(Number.isFinite) && (d.load===null || finiteVector(d.path,5))) &&
    Number.isSafeInteger(state.delivered) && state.delivered>=0 && state.delivered<=freeLoads &&
    Number.isSafeInteger(state.broken) && state.broken>=0
}
function applyLanWorld(state) {
  if(!validLanWorld(state)) return
  const wasDelivered=delivered
  delivered=state.delivered
  broken=state.broken
  state.loads.forEach((data,i)=>{
    const p=pallets[i]
    if(data.number!==(p.bill?.number || 0))
      assignShipment(p,data.number?shipment(data.number,masses[i],false):null)
    Object.assign(p,pick(data,['x','z','a','tier','damage']),{
      active:!!data.active,inbound:!!data.inbound,lost:!!data.lost,shipped:!!data.shipped,
      bay:byId(bays,data.bay),tiedBay:byId(bays,data.tiedBay),destination:byId(exits,data.destination),
      outbound:null,lanBroken:!!data.broken
    })
    p.model.position.fromArray(data.position)
    p.model.quaternion.fromArray(data.quaternion)
    if(data.carton) {
      if(p.box.parent!==scene) scene.add(p.box)
      p.box.position.fromArray(data.carton.position)
      p.box.quaternion.fromArray(data.carton.quaternion)
    } else if(p.box.parent!==p.model) {
      p.model.add(p.box)
      p.box.position.set(0,.84,0)
      p.box.rotation.set(0,0,0)
    }
    p.box.visible=!p.lost || !!data.carton
    for(const band of p.box.children.slice(1,3)) band.visible=!p.lost && !p.lanBroken
  })
  state.inlets.forEach((data,i)=>{
    const dock=inlets[i]
    Object.assign(dock,{time:data.time,moving:!!data.moving,load:byId(pallets,data.load)})
    paintReceiving(dock)
  })
  state.exits.forEach((data,i)=>{
    const dock=exits[i]
    if(data.load===null) return resetExit(dock)
    Object.assign(dock,{...data,load:byId(pallets,data.load),path:rect(...data.path)})
    dock.load.outbound=dock
    paintDeparture(dock)
  })
  setLanTruck(decodeLanTruck(state.guest))
  lanOther=decodeLanTruck(state.host)
  paintLanTruck(lanOther)
  if(delivered>wasDelivered) effects.play('confirm',.48)
  update()
  updateLanStatus()
}
function queueLanFork(action) {
  if(lanActions.length<6) lanActions.push(action)
  if(lanOther) sendLanInput()
}
function sendLanInput() {
  lanBridge.sendInput({keys:lanMoves.filter(key=>keys.has(key)),actions:lanActions.splice(0)})
}
function pumpLan(now) {
  if(now-lanLastPacket<33) return
  lanLastPacket=now
  if(lanRole==='host') sendLanState()
  else sendLanInput()
}
function updateLanStatus() {
  const label=lanRole==='guest'?'LAN · Invité · 2/2':
    lanPeer?'LAN · Hôte · 2/2':'LAN · En attente · '+lanAddress
  if(label!==lanStatus.textContent) lanStatus.textContent=label
}
function startLanGame(role,address) {
  lanRole=role
  lanAddress=address
  lanLastPacket=0
  lanHeld=[]
  lanActions.length=0
  launch(false)
  document.querySelector('#game-mode').textContent='Coop LAN'
  document.querySelector('#restart').hidden=true
  lanStatus.hidden=false
  updateLanStatus()
}
function resetLanControls() {
  lanRole=lanPeer=lanOther=lanPending=lanWaitingState=null
  lanHeld=[]
  lanActions.length=0
  removeLanTruck()
  lanStatus.hidden=true
  document.querySelector('#restart').hidden=false
}
function cancelLanJoin() {
  lanAttempt++
  lanPending=null
  lanWaitingState=null
  lanBridge.leave()
  lanFeedback.textContent=''
  document.querySelector('#lan-host').disabled=false
  document.querySelector('#lan-join').disabled=false
}
function closeLanGame() {
  cancelLanJoin()
  resetLanControls()
  showScreen('lan','lan-host')
}

async function startLan(role) {
  const host=document.querySelector('#lan-host')
  const join=document.querySelector('#lan-join')
  const address=document.querySelector('#lan-ip').value.trim()
  const attempt=++lanAttempt
  lanPending=role
  host.disabled=join.disabled=true
  lanFeedback.textContent=role==='host'?'Ouverture du dépôt…':'Connexion au dépôt…'
  let result
  try {
    result=role==='host'?await lanBridge.host():await lanBridge.join(address)
  } catch {
    result={error:'Connexion LAN indisponible.'}
  }
  if(attempt!==lanAttempt) return
  lanPending=null
  host.disabled=join.disabled=false
  if(!result || result.error) {
    lanFeedback.textContent=result?.error || 'Connexion LAN indisponible.'
    return
  }
  const first=lanWaitingState
  lanWaitingState=null
  startLanGame(role,role==='host'?(result.addresses.join(' / ') || '127.0.0.1'):address)
  if(role==='guest' && first) applyLanWorld(first)
  if(role==='host' && first) spawnLanPeer()
}
if(lanBridge) {
  document.querySelector('#lan-menu').hidden=false
  document.querySelector('#lan-menu').onclick=()=>showScreen('lan','lan-host')
  document.querySelector('#lan-host').onclick=()=>startLan('host')
  document.querySelector('#lan-form').onsubmit=event=>{
    event.preventDefault()
    if(!document.querySelector('#lan-join').disabled) startLan('guest')
  }
  document.querySelector('#lan-back').onclick=()=>{
    cancelLanJoin()
    showScreen('choices','lan-menu')
  }
  lanBridge.receive(message=>{
    if(message.kind==='connected') {
      if(lanRole==='host') spawnLanPeer()
      else if(lanPending==='host') lanWaitingState=true
    } else if(message.kind==='input' && lanRole==='host' && lanPeer) {
      lanHeld=message.keys
      lanActions.push(...message.actions.slice(0,6-lanActions.length))
    } else if(message.kind==='peer-left' && lanRole==='host') {
      if(lanPeer) releaseLanPeer()
      else lanWaitingState=null
    } else if(message.kind==='state') {
      if(lanRole==='guest') applyLanWorld(message.state)
      else if(lanPending==='guest') lanWaitingState=message.state
    } else if(message.kind==='host-left' && lanRole==='guest') {
      closeLanGame()
      lanFeedback.textContent='L’hôte a fermé la session ou la connexion a été interrompue.'
    }
  })
}
