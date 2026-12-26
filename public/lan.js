const lanBridge=window.quaiLan
const lanFeedback=document.querySelector('#lan-feedback')
const lanStatus=document.querySelector('#lan-status')
const lanTag=document.querySelector('#lan-tag')
const lanMoves=['z','q','s','d','shift']
const lanActions=[]
let lanHeld=[],lanLastPacket=0,lanAddress='',lanAttempt=0,lanPending=null,lanWaitingState=null

let lanConnected=false,lanParked=null,lanHeartbeat=null,soloCareer=null
let marketLast=0,marketDirty=true,marketView='',lanSeq=0,lanPendingOrder=null,lanUpgrade=null
const impactEvents=[],impactTimes=new Map()
const lanMarketNote=document.querySelector('#lan-market-note')
const lanUpgradePanel=document.querySelector('#equipment-tab')
const impactSounds=new Set(['metal','wall','carton','drop','floor','rack'])

function queueLanImpact(key,kind,speed,mass,point) {
  if(!lanConnected || !impactSounds.has(kind) || speed<.23 || !Number.isFinite(speed) || impactEvents.length>=16) return
  const now=performance.now()
  if(now-(impactTimes.get(key) ?? -Infinity)<180) return
  impactTimes.set(key,now)
  if(impactTimes.size>128) for(const [id,time] of impactTimes) if(now-time>1000) impactTimes.delete(id)
  impactEvents.push({kind,speed:Math.min(25,speed),mass:clamp(mass,1,10000),
    x:Number.isFinite(point?.x)?point.x:x,z:Number.isFinite(point?.z)?point.z:z})
}
function playLanImpacts(events) {
  if(!Array.isArray(events)) return
  for(const sound of events.slice(0,16)) {
    if(!sound || !impactSounds.has(sound.kind) ||
       ![sound.speed,sound.mass,sound.x,sound.z].every(Number.isFinite) || sound.mass<1) continue
    effects.play(sound.kind,clamp(.19*sound.speed*Math.sqrt(sound.mass/740),.04,.89),sound)
  }
}
function finishLanShift() {
  lanActions.length=0
  lanHeld=[]
  notifyLanBusiness()
}
function notifyLanBusiness() {
  marketDirty=true
  tabletDirty=true
}
const serializeParts=inventory=>[...inventory.values()].map(({id,price,day})=>({id,price,day}))
function readParts(parts,inventory) {
  inventory.clear()
  for(const {id,price,day} of parts) {
    const item=equipment.find(value=>value.id===id)
    if(item) inventory.set(id,{...item,price,day})
  }
}
function captureLanFleet() {
  const guest=lanPeer || lanParked
  return {day:shift.day,parts:serializeParts(guestPurchases),guest:guest?networkTruck(guest):null}
}
function validLanFleet(fleet,s,loads) {
  if(!fleet || !Number.isSafeInteger(fleet.day) || fleet.day<1 || fleet.day>s.day ||
     !Array.isArray(fleet.parts) || fleet.parts.length>personalEquipment.size ||
     !fleet.parts.every(part=>part && personalEquipment.has(part.id) &&
       equipment.some(item=>item.id===part.id && item.price===part.price) &&
       Number.isSafeInteger(part.day) && part.day>=1 && part.day<=s.day) ||
     new Set(fleet.parts.map(part=>part.id)).size!==fleet.parts.length) return false
  if(fleet.guest===null) return true
  const guest=fleet.guest
  return validLanTruck(guest,loads.length) && guest.energy>=0 &&
    guest.energy<=(fleet.parts.some(part=>part.id==='battery')?150:100) &&
    (!guest.load || !!byId(loads,guest.load.id)?.active)
}
function resetLanFleet() {
  lanPeer=lanOther=lanParked=null
  removeLanTruck()
}
function resumeLanPeer() {
  if(lanConnected && !lanPeer) spawnLanPeer()
}
function restoreLanFleet(fleet) {
  readParts(fleet.parts,guestPurchases)
  if(fleet.guest) {
    const guest=decodeLanTruck(fleet.guest)
    if(fleet.day<shift.day) guest.energy=partInventory('battery',true).has('battery')?150:100
    lanParked=lanOther=guest
    if(lanConnected) lanPeer=guest
    paintLanTruck(guest,true)
  }
  notifyLanBusiness()
}
function chargeGuestBattery() {
  if(lanPeer || lanParked) (lanPeer || lanParked).energy=150
}
function businessSnapshot() {
  const calendar={...shift}
  delete calendar.elapsed
  delete calendar.energy
  return {calendar,economyStart,legacyThrough,campaign,
    reservations:[...reservations],outcomes:[...outcomes.values()],
    handled:[...handledIncidents],purchases:serializeParts(purchases),guestPurchases:serializeParts(guestPurchases)}
}
function applyLanBusiness(market,elapsed) {
  if(!market?.calendar || !Array.isArray(market.calendar.supply?.lots) ||
     !Array.isArray(market.reservations) || !Array.isArray(market.outcomes) ||
     !Array.isArray(market.handled) || !Array.isArray(market.purchases) || !Array.isArray(market.guestPurchases) ||
     !market.campaign) return false
  const fingerprint=JSON.stringify(market)
  if(fingerprint===marketView) return true
  marketView=fingerprint
  shift={...market.calendar,elapsed,energy:shift.energy}
  economyStart=market.economyStart
  legacyThrough=market.legacyThrough
  campaign=market.campaign
  reservations.clear()
  assigned.clear()
  for(const [id,refs] of market.reservations) {
    reservations.set(id,refs)
    for(const n of refs) assigned.set(n,id)
  }
  outcomes.clear()
  for(const event of market.outcomes) outcomes.set(event.number,event)
  handledIncidents.clear()
  for(const n of market.handled) handledIncidents.add(n)
  readParts(market.purchases,purchases)
  readParts(market.guestPurchases,guestPurchases)
  syncCampaignDock()
  syncEquipment()
  updateCash()
  updateOrderAlert()
  tabletDirty=true
  return true
}

function requestLanOrder(data) {
  if(lanPendingOrder || lanRole!=='guest') return
  const id=++lanSeq
  lanPendingOrder={id,...data}
  lanMarketNote.textContent='Envoi à l’hôte…'
  lanBridge.sendCommand({id,...data})
}
function doLanCommand(message) {
  if(!careerMode || !lanConnected) return
  let ok=false,text=''
  switch(message.action) {
    case 'supplies': {
      const receipt=buySupplies(message.qty)
      ok=!!receipt
      text=ok?`Commande confirmée · ${receipt.count} colis · ${euros.format(receipt.cost)}`:
        'Achat refusé. Vérifiez le solde de l’entreprise et les horaires de la boutique.'
      break
    }
    case 'contract':
      ok=decideContract(message.slot,message.accepted)
      text=ok?'Décision de contrat enregistrée.':'Cette offre a changé ou a déjà été traitée.'
      break
    case 'incident':
      ok=handleIncident(message.number)
      text=ok?'Incident traité.':'Cet incident a déjà été traité.'
      break
    case 'upgrade': {
      const item=equipment.find(candidate=>candidate.id===message.item)
      ok=!!item && message.day===shift.day && installEquipment(item,true)
      if(ok) writeCareer(captureCareer())
      text=ok?'Installation terminée · '+item.name:
        'Achat refusé. Vérifiez le solde, le matériel installé et le bilan de 18 h.'
      break
    }
  }
  if(ok) {
    notifyLanBusiness()
    sendLanState()
    if(shift.elapsed===closing && screenId==='complete' && !tablet.open) {
      // Refresh a visible budget or a purchase confirmation after a teammate spends.
      if(catalog.hidden) renderReport()
      else if(selection && canBuy(selection)) reviewPurchase(selection)
      else showCatalog(true)
    }
    if(tablet.open) renderOrders(true)
  }
  lanBridge.sendReceipt({id:message.id,ok,text})
}
function showLanReceipt(message) {
  if(message.id!==lanPendingOrder?.id) return
  const pending=lanPendingOrder
  lanPendingOrder=null
  if(message.ok) {
    effects.play('confirm',.63)
    if(pending.action==='supplies') clearBasket()
    if(pending.action==='upgrade') lanUpgrade=null
  }
  lanMarketNote.textContent=typeof message.text==='string'?message.text.slice(0,160):''
  if(tablet.open) renderOrders(true)
}
function openLanEquipment() {
  openOrders()
  if(tablet.open) selectOrderTab('equipment')
}
let lanEquipmentMarkup=''
function renderLanEquipment(panel) {
  const {cash}=statement(shift.day)
  const guest=lanRole==='guest'
  const html=`<div class="shop-head"><span>Trésorerie de l’entreprise <b>${euros.format(cash)}</b></span>
    <span>Chariot ${guest?'2':'1'}</span></div>
    ${shift.elapsed!==closing?'<p>Achats ouverts au bilan de 18 h.</p>':''}
    ${availableEquipment().map(item=>{
      const inventory=partInventory(item.id,guest)
      const installed=inventory.get(item.id)
      const price=equipmentPrice(item)
      const enabled=!installed && shift.elapsed===closing && cash>=price && shift.day>=economyStart
      const confirming=enabled && lanUpgrade===item.id
      return `<div class="catalog-item${installed?' installed':''}">${product(item)}
        <div class="offer"><small>${personalEquipment.has(item.id)?'Votre chariot':'Dépôt partagé'}</small>
        <b>${euros.format(installed?.price ?? price)}</b>
        ${installed?'<span class="gain">Installé</span>':confirming?
          `<button data-upgrade="${item.id}" data-mode="confirm">Confirmer</button>
           <button data-upgrade="${item.id}" data-mode="cancel">Annuler</button>`:
          enabled?`<button data-upgrade="${item.id}" data-mode="review">Acheter</button>`:
          cash<price?'<span>Budget insuffisant</span>':''}</div></div>`
    }).join('')}`
  if(lanEquipmentMarkup!==html) {
    panel.innerHTML=html
    lanEquipmentMarkup=html
  }
}
lanUpgradePanel.onclick=e=>{
  const button=e.target.closest('button[data-upgrade]')
  if(!button || !tablet.open || !lanRole || !careerMode) return
  const item=equipment.find(candidate=>candidate.id===button.dataset.upgrade)
  if(!item) return
  if(button.dataset.mode==='confirm' && lanUpgrade===item.id) {
    if(lanRole==='guest') {
      requestLanOrder({action:'upgrade',item:item.id,day:shift.day})
      return
    }
    if(installEquipment(item)) {
      writeCareer(captureCareer())
      notifyLanBusiness()
      effects.play('confirm',.63)
      lanMarketNote.textContent='Installation terminée · '+item.name
    }
    lanUpgrade=null
  } else lanUpgrade=button.dataset.mode==='review'?item.id:null
  renderLanEquipment(lanUpgradePanel)
}

function readLanTruck() {
  return {x,z,heading,velocity,omega,lift,liftSpeed,bend,yawTransfer,steeringInput,
    base:fork.base,carry:fork.carry,cargo,axes:axes.map(a=>[a.q,a.v]),
    spins:tyres.map(({rim})=>rim.rotation.z),beaconAngle:beacon.rotation.y,energy:shift.energy,instruction}
}
function setLanTruck(state) {
  ({x,z,heading,velocity,omega,lift,liftSpeed,bend,yawTransfer,steeringInput,cargo,instruction}=state)
  if(state.energy!==undefined) shift.energy=state.energy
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
  return {truck:model,colliders,materials,parts,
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
function paintLanTruck(state,isGuest=lanRole==='host') {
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
  syncLanTruckEquipment(isGuest)
  model.updateMatrixWorld(true)
}
function syncLanTruckEquipment(isGuest) {
  for(const id of personalEquipment) for(const group of fittings[id] || upgradedPart[id]) {
    const clone=lanModel.parts.get(group)
    if(clone) clone.visible=partInventory(id,isGuest).has(id)
  }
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
  drivingGuestTruck=true
  lanOther=host
  keys.clear()
  for(const key of lanHeld) keys.add(key)
  try {
    action()
  } finally {
    lanPeer=readLanTruck()
    lanOther=lanPeer
    drivingGuestTruck=false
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
    const previous=liftSpeed,previousLift=lift,before=velocity,yaw=omega
    advanceLift(dt)
    advanceLift(dt)
    drive(dt,false)
    updateBattery(dt,previousLift)
    balance(dt,clamp((velocity-before)/dt,-12,12),clamp((omega-yaw)/dt,-10,10),
      clamp((liftSpeed-previous)/dt,-3.2,3.2))
    animateBeacon(dt)
  })
  paintLanTruck(lanPeer)
}
function spawnLanPeer() {
  if(lanPeer) return
  if(lanParked) {
    lanPeer=lanParked
    lanOther=lanPeer
    paintLanTruck(lanPeer)
    updateLanStatus()
    notifyLanBusiness()
    sendLanState()
    return
  }
  const here=shapes(rect(x,z,heading)).all
  const spots=[[dockX-3,3],[4,4],[-3,4],[0,-12],[aisleX,-19],[-5,3],[6,-24]]
  const [sx,sz]=spots.find(([px,pz])=>{
    const spawn=shapes(rect(px,pz,0),null)
    return !spawn.all.some(b=>outside(b) || inRack(b) || here.some(a=>overlaps(a,b)) ||
      pallets.some(p=>(p.active || p.inbound) && overlaps(footprint(p),b)))
  }) || [0,4]
  lanPeer={x:sx,z:sz,heading:0,velocity:0,omega:0,lift:0,liftSpeed:0,bend:0,yawTransfer:0,
    steeringInput:0,base:0,carry:false,cargo:null,axes:axes.map(()=>[0,0]),spins:tyres.map(()=>0),
    beaconAngle:0,energy:partInventory('battery',true).has('battery')?150:100,instruction:''}
  lanOther=lanPeer
  paintLanTruck(lanPeer)
  updateLanStatus()
  notifyLanBusiness()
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
  if(careerMode) {
    lanParked=lanOther=lanPeer
    lanParked.velocity=lanParked.omega=0
    lanPeer=null
    paintLanTruck(lanParked)
    writeCareer(captureCareer())
  } else {
    lanPeer=lanOther=null
    removeLanTruck()
  }
  updateLanStatus()
}

function networkTruck(state) {
  const {cargo,...vehicle}=state
  return {...vehicle,load:cargo?{id:cargo.id,...pick(cargo,contacts),withdrawing:!!cargo.withdrawing}:null}
}
function sendLanState() {
  if(!lanPeer) return
  alignForks()
  const time=performance.now()
  const sendMarket=careerMode && (marketDirty || time-marketLast>=350)
  if(sendMarket) {
    marketDirty=false
    marketLast=time
  }
  const loads=(careerMode?pallets:pallets.slice(0,freeLoads)).map(p=>{
    if(p.active || p.inbound) pose(p)
    const detached=p.box.parent===scene
    return {number:p.bill?.number ?? 0,x:p.x,z:p.z,a:p.a,tier:p.tier,damage:p.damage,
      active:p.active,inbound:p.inbound,shipped:p.shipped,lost:p.lost,sorted:p.sorted,loose:!!p.loose,
      bay:idOf(p.bay),tiedBay:idOf(p.tiedBay),
      destination:idOf(p.destination),broken:!!(p.fall?.landed || p.loose?.broken),
      position:p.model.position.toArray(),quaternion:p.model.quaternion.toArray(),
      carton:detached?{position:p.box.position.toArray(),quaternion:p.box.quaternion.toArray()}:null}
  })
  lanBridge.sendState({host:networkTruck(readLanTruck()),guest:networkTruck(lanPeer),
    loads,delivered,broken,impacts:impactEvents.splice(0),
    career:careerMode,day:shift.day,elapsed:shift.elapsed,market:sendMarket?businessSnapshot():null,
    inlets:inlets.map(d=>({time:d.time,moving:d.moving,load:idOf(d.load)})),
    exits:exits.map(d=>({time:d.time,load:idOf(d.load),length:d.length??0,startDepth:d.startDepth??0,
      path:d.load?[d.path.x,d.path.z,d.path.a,d.path.w,d.path.d]:null}))})
}
const finiteVector=(data,count)=>Array.isArray(data) && data.length===count && data.every(Number.isFinite)
const vehicleNumbers=['x','z','heading','velocity','omega','lift','liftSpeed','bend','yawTransfer','steeringInput','base','beaconAngle','energy']
const lanId=(id,count)=>id===null || (Number.isInteger(id) && id>=1 && id<=count)
function validLanTruck(state,count) {
  return state && vehicleNumbers.every(key=>Number.isFinite(state[key])) &&
    state.lift>=0 && state.lift<=raised+.01 && [...tiers,palletHeight].includes(state.base) &&
    typeof state.carry==='boolean' && finiteVector(state.spins,tyres.length) &&
    Array.isArray(state.axes) && state.axes.length===axes.length && state.axes.every(a=>finiteVector(a,2)) &&
    (state.load===null || state.load && state.load.id!==null && lanId(state.load.id,count) &&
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
  return p && Number.isInteger(p.number) && p.number>=0 && Number.isSafeInteger(p.number) &&
    [0,1,2].includes(p.tier) && [p.x,p.z,p.a,p.damage].every(Number.isFinite) &&
    finiteVector(p.position,3) && finiteVector(p.quaternion,4) &&
    (p.carton===null || p.carton && finiteVector(p.carton.position,3) && finiteVector(p.carton.quaternion,4))
}
function validLanWorld(state) {
  if(!state || typeof state.career!=='boolean' || !Number.isSafeInteger(state.day) || state.day<1 ||
     !Number.isFinite(state.elapsed) || state.elapsed<0 || state.elapsed>closing ||
     !Array.isArray(state.loads) || state.loads.length<freeLoads ||
     state.loads.length>(state.career?poolLimit:freeLoads)) return false
  const count=state.loads.length
  const docks=(list,min,max)=>Array.isArray(list) && list.length>=min && list.length<=max &&
    list.every(d=>d && Number.isFinite(d.time) && d.time>=0 && lanId(d.load,count))
  return validLanTruck(state.host,count) && validLanTruck(state.guest,count) &&
    (!state.host.load || state.host.load.id!==state.guest.load?.id) && state.loads.every(validLanLoad) &&
    docks(state.inlets,inlets.length,inlets.length) && docks(state.exits,2,3) &&
    state.exits.every(d=>[d.length,d.startDepth].every(Number.isFinite) && (d.load===null || finiteVector(d.path,5))) &&
    Number.isSafeInteger(state.delivered) && state.delivered>=0 &&
    Number.isSafeInteger(state.broken) && state.broken>=0
}
function applyLanWorld(state) {
  if(!validLanWorld(state)) return
  const previousMarket=marketView
  if(state.career) {
    if(!careerMode) {
      if(!state.market) return
      launch(true)
      document.querySelector('#game-mode').textContent='Carrière LAN'
    }
    if(state.market && !applyLanBusiness(state.market,state.elapsed)) return
    if(shift.day!==state.day || exits.length!==state.exits.length) return
    shift.elapsed=state.elapsed
  }
  while(pallets.length<state.loads.length) recycle(addPallet())
  const wasDelivered=delivered
  delivered=state.delivered
  broken=state.broken
  state.loads.forEach((data,i)=>{
    const p=pallets[i]
    const identity=data.number+':'+(assigned.get(data.number) ?? '')
    if(p.lanIdentity!==identity) {
      p.lanIdentity=identity
      assignShipment(p,data.number?shipment(data.number,masses[i%masses.length],careerMode):null)
    }
    Object.assign(p,pick(data,['x','z','a','tier','damage']),{
      active:!!data.active,inbound:!!data.inbound,lost:!!data.lost,shipped:!!data.shipped,
      bay:byId(bays,data.bay),tiedBay:byId(bays,data.tiedBay),destination:byId(exits,data.destination),
      outbound:null,sorted:!!data.sorted,lanLoose:!!data.loose,lanBroken:!!data.broken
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
  playLanImpacts(state.impacts)
  if(careerMode) {
    if(shift.elapsed===closing && front.hidden) closeDay()
    else if(shift.elapsed<closing && !front.hidden) resumeLanPlay()
    updateClock()
    if(tablet.open && (tabletDirty || tabletTime.textContent!==clockTime.textContent)) renderOrders(true)
    if(!front.hidden && marketView!==previousMarket && !tablet.open) renderReport()
  }
  update()
  updateLanStatus()
}
function resumeLanPlay() {
  if(tablet.open) closeOrders()
  keys.clear()
  front.hidden=true
  game.inert=false
  playMusic('jeu')
  last=performance.now()
  viewLabel()
  scheduleFrame()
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
function startLanGame(role,address,career=false) {
  lanRole=role
  lanAddress=address
  lanLastPacket=0
  lanHeld=[]
  lanActions.length=0
  marketLast=0
  marketDirty=true
  marketView=''
  if(role==='host' && career) {
    soloCareer={suspended,savedText,storageIssue}
    suspended=null
    savedText=null
    storageIssue=''
    readCareer()
    if(savedText!==null && !suspended) {
      cancelLanJoin()
      resetLanControls()
      showScreen('lan','lan-host-career')
      lanFeedback.textContent='Sauvegarde LAN illisible. Le service libre reste disponible.'
      return
    }
  }
  launch(career,career?suspended:null)
  lanHeartbeat=setInterval(()=>pumpLan(performance.now()),33)
  document.querySelector('#game-mode').textContent=career?'Carrière LAN':'Coop LAN'
  document.querySelector('#restart').hidden=true
  lanStatus.hidden=false
  updateLanStatus()
}
function resetLanControls() {
  clearInterval(lanHeartbeat)
  lanHeartbeat=null
  lanConnected=false
  lanRole=lanPeer=lanOther=lanParked=lanPending=lanWaitingState=null
  lanPendingOrder=lanUpgrade=null
  impactEvents.length=0
  impactTimes.clear()
  lanMarketNote.textContent=''
  if(soloCareer) {
    ({suspended,savedText,storageIssue}=soloCareer)
    soloCareer=null
  }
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
  document.querySelector('#lan-host-career').disabled=false
  document.querySelector('#lan-join').disabled=false
}
function closeLanGame() {
  if(lanRole==='host' && careerMode) writeCareer(captureCareer())
  cancelLanJoin()
  resetLanControls()
  showScreen('lan','lan-host-career')
}

async function startLan(role,career=false) {
  const host=document.querySelector('#lan-host')
  const careerHost=document.querySelector('#lan-host-career')
  const join=document.querySelector('#lan-join')
  const address=document.querySelector('#lan-ip').value.trim()
  const attempt=++lanAttempt
  lanPending=role
  host.disabled=careerHost.disabled=join.disabled=true
  lanFeedback.textContent=role==='host'?'Ouverture du dépôt…':'Connexion au dépôt…'
  let result
  try {
    result=role==='host'?await lanBridge.host():await lanBridge.join(address)
  } catch {
    result={error:'Connexion LAN indisponible.'}
  }
  if(attempt!==lanAttempt) return
  lanPending=null
  host.disabled=careerHost.disabled=join.disabled=false
  if(!result || result.error) {
    lanFeedback.textContent=result?.error || 'Connexion LAN indisponible.'
    return
  }
  const first=lanWaitingState
  lanWaitingState=null
  lanConnected=role==='host' && !!first
  startLanGame(role,role==='host'?(result.addresses.join(' / ') || '127.0.0.1'):address,career)
  if(role==='guest' && first) applyLanWorld(first)
  if(role==='host' && first && !lanPeer) spawnLanPeer()
}
if(lanBridge) {
  document.querySelector('#lan-menu').hidden=false
  document.querySelector('#lan-menu').onclick=()=>showScreen('lan','lan-host-career')
  document.querySelector('#lan-host-career').onclick=()=>startLan('host',true)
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
      if(lanRole==='host') {
        lanConnected=true
        spawnLanPeer()
      }
      else if(lanPending==='host') lanWaitingState=true
    } else if(message.kind==='input' && lanRole==='host' && lanPeer) {
      lanHeld=message.keys
      lanActions.push(...message.actions.slice(0,6-lanActions.length))
    } else if(message.kind==='command' && lanRole==='host' && lanPeer) {
      doLanCommand(message)
    } else if(message.kind==='receipt' && lanRole==='guest') {
      showLanReceipt(message)
    } else if(message.kind==='peer-left' && lanRole==='host') {
      lanConnected=false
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
