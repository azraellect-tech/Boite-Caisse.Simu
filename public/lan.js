const lanBridge=window.quaiLan
const lanFeedback=document.querySelector('#lan-feedback')
const lanStatus=document.querySelector('#lan-status')
const lanTag=document.querySelector('#lan-tag')
const lanMoves=['z','q','s','d','shift','j','k','h','u','o']
const lanActions=[]
let lanHeld=[],lanAddress='',lanAttempt=0,lanPending=null,lanWaitingState=null
const lanPeriod=1000/30
let nextLanTick=0,lastInput=0,lastKeys='',inputChanged=false
let sentFrame=0,ackFrame=0,fullFrame=0,seenFrame=0,repairFrame=0
let lastReceipt=null
const sentLoads=[],sentAssignments=[],receivedLoads=[],movingLoads=new Set()
const hostTruckPaint=['#ffb113','#304052','#ffb113','#ca5906','#ff9508']
const guestTruckPaint=['#35add2','#304052','#35add2','#ca5906','#ff9508']
const truckPaintKey='quai07.truckPaint'
const paintInputs=[...document.querySelectorAll('#truck-paint input')]
const validTruckPaint=paint=>Array.isArray(paint) && paint.length===5 &&
  paint.every(color=>typeof color==='string' && color.length===7 && /^#[0-9a-f]{6}$/.test(color))
let preferredTruckPaint=null
try {
  const saved=JSON.parse(localStorage.getItem(truckPaintKey))
  if(validTruckPaint(saved)) preferredTruckPaint=saved
} catch {}
const defaultTruckPaint=()=>lanRole==='guest'?guestTruckPaint:hostTruckPaint
const currentTruckPaint=()=>preferredTruckPaint || defaultTruckPaint()
function applyTruckPaint(surfaces,lens,beam,halo,paint) {
  surfaces.forEach((material,i)=>material.color.set(paint[i]))
  lens.material.color.set(paint[3])
  lens.material.emissive.set(paint[4])
  beam.color.set(paint[4])
  halo.material.color.set(paint[4])
  dirty=true
}
function paintLocalTruck(paint) {
  applyTruckPaint(truckPaintSurfaces,beaconLens,beam,halo,paint)
}
function syncTruckPaintInputs() {
  paintInputs.forEach((input,i)=>input.value=currentTruckPaint()[i])
}
function changeTruckPaint(paint) {
  preferredTruckPaint=paint
  try {
    if(paint) localStorage.setItem(truckPaintKey,JSON.stringify(paint))
    else localStorage.removeItem(truckPaintKey)
  } catch {}
  paintLocalTruck(currentTruckPaint())
  if(lanRole==='host') sendLanState()
  else if(lanOther) sendLanInput()
}
for(const input of paintInputs) input.oninput=()=>changeTruckPaint(paintInputs.map(field=>field.value))
document.querySelector('#truck-paint-reset').onclick=()=>{
  changeTruckPaint(null)
  syncTruckPaintInputs()
}

let lanConnected=false,lanParked=null,lanHeartbeat=null,soloCareer=null
let lanHostId=null,lanGuestId=null,lanConnectionId=null
const inactiveGuests=new Map()
const validPlayerId=id=>typeof id==='string' && id.length===36 && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)
let marketLast=0,marketDirty=true,marketView=0,lanSeq=0,lanPendingOrder=null,lanUpgrade=null
let sentMarket=null,marketRevision=0,soundSerial=0,lastSound=0
const soundEvents=[]
const sharedSounds=new Set(['confirm','order','late','floor','rack','carton','strap','jackEffort','jackPuff','pain',
  'jackEffortF','jackPuffF','jackLand','jackPump0','jackPump1','jackPump2','jackValve',
  'scanOK','filmSnap','ratchet0','ratchet1','ratchet2','ratchet3'])
function queueLanSound(kind,level,point) {
  if(!lanPeer || !sharedSounds.has(kind)) return
  soundEvents.push({id:++soundSerial,kind,level,x:point?.x,z:point?.z})
}
function playLanSounds(events) {
  if(!Array.isArray(events)) return
  for(const sound of events) {
    if(!sound || !Number.isSafeInteger(sound.id) || sound.id<=lastSound ||
       !sharedSounds.has(sound.kind) || !Number.isFinite(sound.level)) continue
    lastSound=sound.id
    effects.play(sound.kind,clamp(sound.level,0,1),Number.isFinite(sound.x) && Number.isFinite(sound.z)?sound:undefined)
  }
}
const impactEvents=[],impactTimes=new Map()
const lanMarketNote=document.querySelector('#lan-market-note')
const lanUpgradePanel=document.querySelector('#equipment-tab')
const impactSounds=new Set(['metal','wall','carton','drop','floor','rack'])

function queueLanImpact(key,kind,speed,mass,point,contacts=[]) {
  if(!lanConnected || !impactSounds.has(kind) || speed<.23 || !Number.isFinite(speed) || impactEvents.length>=16) return
  const now=performance.now()
  const id=[key,...contacts.map(p=>p.part+'/'+p.surface)].join(':')
  if(now-(impactTimes.get(id) ?? -Infinity)<180) return
  impactTimes.set(id,now)
  if(impactTimes.size>128) for(const [id,time] of impactTimes) if(now-time>1000) impactTimes.delete(id)
  impactEvents.push({kind,contacts,speed:Math.min(25,speed),mass:clamp(mass,1,10000),
    x:Number.isFinite(point?.x)?point.x:x,z:Number.isFinite(point?.z)?point.z:z})
}
function playLanImpacts(events) {
  if(!Array.isArray(events)) return
  for(const sound of events.slice(0,16)) {
    if(!sound || !impactSounds.has(sound.kind) ||
       ![sound.speed,sound.mass,sound.x,sound.z].every(Number.isFinite) || sound.mass<1) continue
    if(Array.isArray(sound.contacts)) for(const hit of sound.contacts.slice(0,2)) {
      particles.hit(sound.kind,sound.speed,hit)
    }
    playImpact(impactSound(sound.kind,sound,sound.contacts),sound.speed,sound.mass)
  }
}
function finishLanShift() {
  lanActions.length=0
  lanHeld=[]
  walking.expire()
  notifyLanBusiness()
}
function notifyLanBusiness() {
  marketDirty=true
  tabletDirty=true
}
const serializeParts=inventory=>[...inventory.values()].map(({id,price,day})=>({id,price,day}))
function decodePart({id,price,day}) {
  const item=equipment.find(value=>value.id===id)
  return item?{...item,price,day}:null
}
function readParts(parts,inventory) {
  inventory.clear()
  for(const entry of parts) {
    const part=decodePart(entry)
    if(part) inventory.set(part.id,part)
  }
}
function refreshArchivedInvestments() {
  guestPastPurchases=[...inactiveGuests.values()].flatMap(profile=>profile.parts.map(decodePart).filter(Boolean))
}
function captureLanFleet() {
  const guest=lanPeer || lanParked
  const saved=guest?networkTruck({...guest,vehicle:yard.current(true)}):null
  if(saved && walking.remote) saved.pedestrian=walking.save(walking.remote)
  return {day:shift.day,hostId:lanHostId,guestId:lanGuestId,
    parts:serializeParts(guestPurchases),guest:saved,
    inactive:[...inactiveGuests]}
}
function validGuestParts(parts,day) {
  return Array.isArray(parts) && parts.length<=personalEquipment.size &&
    parts.every(part=>part && personalEquipment.has(part.id) &&
      equipment.some(item=>item.id===part.id && item.price===part.price) &&
      Number.isSafeInteger(part.day) && part.day>=1 && part.day<=day) &&
    new Set(parts.map(part=>part.id)).size===parts.length
}
const guestBatteryLimit=parts=>parts.some(part=>part.id==='battery')?150:100
function validLanFleet(fleet,s,loads,park) {
  if(!fleet || !Number.isSafeInteger(fleet.day) || fleet.day<1 || fleet.day>s.day ||
     !validGuestParts(fleet.parts,s.day)) return false
  const legacy=fleet.hostId===undefined && fleet.guestId===undefined && fleet.inactive===undefined
  if(!legacy) {
    if(!validPlayerId(fleet.hostId) || (fleet.guestId!==null &&
       (!validPlayerId(fleet.guestId) || fleet.guestId===fleet.hostId)) ||
       !Array.isArray(fleet.inactive)) return false
    const seen=new Set([fleet.hostId,fleet.guestId])
    for(const entry of fleet.inactive) {
      if(!Array.isArray(entry) || entry.length!==2) return false
      const [id,profile]=entry
      if(!validPlayerId(id) || seen.has(id) || !profile ||
         !Number.isSafeInteger(profile.day) || profile.day<1 || profile.day>fleet.day ||
         !validGuestParts(profile.parts,profile.day) ||
         !Number.isFinite(profile.energy) || profile.energy<0 ||
         profile.energy>guestBatteryLimit(profile.parts)) return false
      seen.add(id)
    }
  }
  const vehicle=park?.active?.[1] ?? 'base'
  if(fleet.guest===null) return vehicle===yard.starter(park)
  const guest=fleet.guest
  if(!guest || (guest.vehicle??'base')!==vehicle) return false
  if(park?.parked?.some(t=>t.guest && t.id==='base' && t.energy>guestBatteryLimit(fleet.parts))) return false
  if(guest.pedestrian!==undefined && !walking.valid(guest)) return false
  return validLanTruck(guest,loads.length) && !guest.truckPose && !guest.carryingTruck && guest.energy>=0 &&
    guest.energy<=(vehicle==='base'?guestBatteryLimit(fleet.parts):100) &&
    (!guest.load || !!byId(loads,guest.load.id)?.active)
}
function resetLanFleet() {
  lanPhysics.reset()
  lanPeer=lanOther=lanParked=null
  lanGuestId=null
  inactiveGuests.clear()
  refreshArchivedInvestments()
  removeLanTruck()
}
function resumeLanPeer() {
  // A snapshot may have been taken while the guest was still driving.
  // Wait until the docks and pallet bodies have also been restored.
  if(lanConnected) spawnLanPeer()
  else if(lanParked) {
    lanPeer=lanParked
    dropDisconnectedLoad()
  }
}
function restoreLanFleet(fleet) {
  lanGuestId=fleet.guestId ?? null
  for(const [id,profile] of fleet.inactive || []) inactiveGuests.set(id,profile)
  refreshArchivedInvestments()
  readParts(fleet.parts,guestPurchases)
  if(fleet.guest) {
    const guest=decodeLanTruck(fleet.guest)
    if(fleet.day<shift.day) {
      if(!yard.spec(guest.vehicle).fuel) guest.energy=guest.vehicle==='base'?guestBatteryLimit(fleet.parts):100
      if(guest.vehicle!=='base' && guestPurchases.has('battery')) yard.chargeBase(true)
    }
    lanParked=lanOther=guest
    paintLanTruck(guest,true)
  }
  notifyLanBusiness()
}
function selectGuest(id) {
  if(lanGuestId===id) return
  const departing=lanGuestId
  // The format used before identities had just one guest slot. Bind it
  // to the first guest that joins the migrated career.
  if(departing===null) {
    lanGuestId=id
    return
  }

  // Return the previous driver's plug and shared vehicle before changing
  // the profile, so their own parked battery follows them, not the visitor.
  recharge.disconnect(true)
  if(lanParked && (lanParked.cargo || yard.current(true)!==yard.starter())) {
    lanPeer=lanParked
    dropDisconnectedLoad()
  }
  lanGuestId=id
  const parts=serializeParts(guestPurchases)
  inactiveGuests.set(departing,{parts,day:shift.day,energy:lanParked?.energy ?? guestBatteryLimit(parts)})
  const arriving=inactiveGuests.get(id)
  inactiveGuests.delete(id)
  readParts(arriving?.parts || [],guestPurchases)
  if(!guestPurchases.has('battery')) yard.chargeBase(true,100)
  refreshArchivedInvestments()
  lanPeer=lanParked=lanOther=null
  removeLanTruck()
  return arriving?.day===shift.day?arriving.energy:undefined
}
function chargeGuestBattery() {
  if(yard.current(true)!=='base') yard.chargeBase(true)
  else if(lanPeer || lanParked) (lanPeer || lanParked).energy=150
}
function businessSnapshot() {
  const calendar={...shift}
  delete calendar.elapsed
  delete calendar.energy
  return {calendar,economyStart,legacyThrough,campaign,legacyRowC,
    reservations:[...reservations],outcomes:[...outcomes.values()],
    handled:[...handledIncidents],purchases:serializeParts(purchases),guestPurchases:serializeParts(guestPurchases),
    priorGuestPurchases:guestPastPurchases.map(({id,price,day})=>({id,price,day}))}
}
// Purchases, outcomes and acknowledgements are append-only during a shift.
// Send a complete baseline on join/day change, then only changed ledger rows.
function nextLanMarket() {
  const snapshot=businessSnapshot()
  const base=sentMarket?.day===shift.day?sentMarket:null
  sentMarket={day:shift.day,north,lots:shift.supply.lots.length,results:outcomes.size,handled:handledIncidents.size,
    sizes:new Map(snapshot.reservations.map(([id,refs])=>[id,refs.length]))}
  if(base) {
    snapshot.deltaFrom=marketRevision
    snapshot.calendar.supply={...shift.supply,lots:shift.supply.lots.slice(base.lots)}
    snapshot.reservations=snapshot.reservations.filter(([id,refs])=>base.sizes.get(id)!==refs.length)
    snapshot.outcomes=snapshot.outcomes.slice(base.results)
    snapshot.handled=snapshot.handled.slice(base.handled)
  }
  snapshot.revision=++marketRevision
  return snapshot
}
function applyLanBusiness(market,elapsed) {
  if(!market?.calendar || !Array.isArray(market.calendar.supply?.lots) ||
     !Array.isArray(market.reservations) || !Array.isArray(market.outcomes) ||
     !market.outcomes.every(validOutcomeCondition) ||
     !Array.isArray(market.handled) || !Array.isArray(market.purchases) || !Array.isArray(market.guestPurchases) ||
     !Array.isArray(market.priorGuestPurchases) || !market.campaign || typeof market.legacyRowC!=='boolean') return false
  if(!Number.isSafeInteger(market.revision) || !careerPace.valid(market.campaign.pace,market.calendar.day) ||
     !planning.valid(market.calendar) || !freight.valid(market.calendar) ||
     !handling.valid(market.calendar,elapsed) || !floorWork.validRounds(market.calendar,elapsed)) return false
  if(market.deltaFrom!==undefined) {
    if(market.deltaFrom!==marketView || shift.day!==market.calendar.day) return false
    const supply=market.calendar.supply
    supply.lots=shift.supply.lots.concat(supply.lots)
  }
  if(!importStock.valid({...market.calendar,elapsed})) return false
  if(market.deltaFrom===undefined) {
    reservations.clear()
    assigned.clear()
    outcomes.clear()
    handledIncidents.clear()
  }
  marketView=market.revision
  shift={...market.calendar,elapsed,energy:shift.energy}
  economyStart=market.economyStart
  legacyThrough=market.legacyThrough
  campaign=market.campaign
  legacyRowC=market.legacyRowC
  for(const [id,refs] of market.reservations) {
    reservations.set(id,refs)
    for(const n of refs) assigned.set(n,id)
  }
  for(const event of market.outcomes) outcomes.set(event.number,event)
  for(const n of market.handled) handledIncidents.add(n)
  readParts(market.purchases,purchases)
  readParts(market.guestPurchases,guestPurchases)
  guestPastPurchases=market.priorGuestPurchases.map(decodePart).filter(Boolean)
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
  lanBridge.sendCommand({id,...data,day:shift.day})
}
function doLanCommand(message) {
  if((!careerMode && !['jobStep','vehicle','cour','import'].includes(message.action)) || !lanConnected) return
  // One pending order per guest, ordered delivery. A replay must not debit twice.
  if(lastReceipt && message.id<=lastReceipt.id) {
    if(message.id===lastReceipt.id) lanBridge.sendReceipt(lastReceipt)
    return
  }
  let ok=false,text=''
  if(message.day!==shift.day) text='La journée a changé. Vérifiez votre commande.'
  else switch(message.action) {
    case 'import':
      ({ok,text}=importsYard.control(cour.state,message,true))
      if(ok && message.type==='door' && careerMode) autoSaveCareer()
      break
    case 'cour':
      ({ok,text}=cour.control(message.item,true))
      break
    case 'vehicle':
      ({ok,text}=yard.action(message.item,message.type,true))
      break
    case 'job':
      ok=handling.begin(message.date,message.task,message.dock)
      text=ok?'Mission lancée. Les charges sont en place.':'Offre indisponible ou zone occupée.'
      break
    case 'jobStep':
      ok=message.task===handling.current()?.id && handling.act(message.date,lanPeer)
      text=ok?'Étape validée.':'Arrêtez le chariot et vérifiez les consignes.'
      break
    case 'special':
      ok=freight.accept(message.date,message.heavy===true)
      text=ok?'Lot spécial choisi pour le jour '+message.date+'.':'Cette offre est déjà traitée ou expirée.'
      break
    case 'mission':
      ok=planning.decide(message.date,message.accepted)
      text=ok?'Choix enregistré pour le jour '+message.date+'.':'La mission est déjà traitée ou son délai est dépassé.'
      break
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
      ok=!!item && installEquipment(item,true)
      if(ok) writeCareer(captureCareer())
      text=ok?'Installation terminée · '+item.name:
        'Achat refusé. Vérifiez le solde, le matériel installé et le bilan de 18 h.'
      break
    }
  }
  if(ok) {
    notifyLanBusiness()
    sendLanState()
    if(message.action==='vehicle') fleetUI.update()
    refreshSharedReport()
    if(tablet.open) renderOrders(true)
    if(screenId==='campaign-page') {
      renderCampaign(document.querySelector('#campaign-content'))
      renderAcquisition()
    }
  }
  lastReceipt={id:message.id,ok,text}
  lanBridge.sendReceipt(lastReceipt)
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
  if(pending.action==='cour' && pending.item!=='manuel') contratsCour.result({ok:message.ok,text:lanMarketNote.textContent})
  if(pending.action==='import') {
    if(pending.type==='door') instruction=lanMarketNote.textContent
    else importsUI.result({ok:message.ok,text:lanMarketNote.textContent})
  }
  if(pending.action==='vehicle') fleetUI.result({ok:message.ok,text:lanMarketNote.textContent})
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
      const locked=equipmentLocked(item)
      const enabled=!installed && !locked && shift.elapsed===closing && cash>=price && shift.day>=economyStart
      const confirming=enabled && lanUpgrade===item.id
      return `<div class="catalog-item${installed?' installed':''}">${product(item)}
        <div class="offer"><small>${personalEquipment.has(item.id)?'Votre chariot':'Dépôt partagé'}</small>
        <b>${euros.format(installed?.price ?? price)}</b>
        ${installed?'<span class="gain">Installé</span>':confirming?'':
          enabled?`<button data-upgrade="${item.id}" data-mode="review">Acheter</button>`:
          locked?'<span>'+locked+'</span>':cash<price?'<span>Budget insuffisant</span>':''}</div>
        ${confirming?`<div class="lan-review">
          ${budgetPreview(cash-price)}
          <div class="purchase-actions">
            <button data-upgrade="${item.id}" data-mode="cancel">Annuler</button>
            <button data-upgrade="${item.id}" data-mode="confirm">Confirmer</button>
          </div></div>`:''}</div>`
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
  if(lanUpgrade) {
    lanUpgradePanel.querySelector('[data-mode="cancel"]')?.focus({preventScroll:true})
    lanUpgradePanel.querySelector('.lan-review')?.closest('.catalog-item').scrollIntoView({block:'nearest'})
  }
}

function readLanTruck() {
  return {vehicle:yard.current(),x,z,heading,velocity,driveGear,omega,lift,liftSpeed,bend,sideShift,mastTilt,yawTransfer,steeringInput,truckPose,carryingTruck,
    base:fork.base,carry:fork.carry,cargo,axes:axes.map(a=>[a.q,a.v]),
    spins:tyres.map(({rim})=>rim.rotation.z),beaconAngle:beacon.rotation.y,energy:shift.energy,instruction}
}
function setLanTruck(state) {
  ({x,z,heading,velocity,omega,lift,liftSpeed,bend,sideShift,mastTilt,yawTransfer,steeringInput,cargo,instruction}=state)
  driveGear=state.driveGear??1
  truckPose=state.truckPose??null
  carryingTruck=!!state.carryingTruck
  if(state.energy!==undefined) shift.energy=state.energy
  fork.base=state.base
  fork.carry=state.carry
  axes.forEach((axis,i)=>[axis.q,axis.v]=state.axes[i])
  tyres.forEach(({rim},i)=>{rim.rotation.z=state.spins[i]})
  beacon.rotation.y=state.beaconAngle
  animateWheels(0,0,0,0)
}
// Réutiliser le second pupitre et sa texture à chaque reconnexion.
let peerControls
function makeLanTruck() {
  const materials=new Map(),parts=new Map()
  function copy(source) {
    // La doublure sans couleur suit uniquement l'effacement de la cabine
    // locale en vue de dépose. Le véhicule distant reste opaque.
    if(source.userData.glb || source.userData.depthPass || source===interior || source===cabMast || source===cabControls.node ||
       source===beam.target || source.isCamera || source.isLight) return null
    const node=source.clone(false)
    parts.set(source,node)
    if(node.isMesh) {
      const base=graphics.original(source.material)
      if(!materials.has(base)) materials.set(base,base.clone())
      node.material=graphics.active(materials.get(base))
      node.material.opacity=1
      if(outerCab.includes(source) || standardSlides.includes(source)) node.visible=true
    }
    for(const child of source.children) {
      const clone=copy(child)
      if(clone) node.add(clone)
    }
    return node
  }
  const model=copy(truck)
  peerControls??=createCabControls(model)
  model.add(peerControls.node)
  peerControls.reset()
  graphics.apply(peerControls.node)
  scene.add(model)
  const colliders=lanRole==='host'?createTruckColliders():null
  if(colliders) for(const body of Object.values(colliders)) world.addBody(body)
  const rotor=parts.get(beacon)
  return {truck:model,colliders,materials,parts,controls:peerControls,
    mastPivot:parts.get(mastPivot),mast:parts.get(mast),middleMast:parts.get(middleMast),forks:parts.get(forks),
    beacon:rotor,lens:parts.get(beaconLens),...makeBeaconEffects(rotor),
    paintSurfaces:truckPaintSurfaces.map(m=>graphics.active(materials.get(graphics.original(m)))),
    wheels:tyres.map(({rim,knuckle,rear,side})=>({rim:parts.get(rim),knuckle:parts.get(knuckle),rear,side}))}
}
function removeLanTruck() {
  if(!lanModel) return
  lanModel.controls.node.removeFromParent()
  scene.remove(lanModel.truck,lanModel.halo)
  if(lanModel.colliders) for(const body of Object.values(lanModel.colliders)) world.removeBody(body)
  for(const material of lanModel.materials.values()) graphics.disposeCopy(material)
  lanModel.halo.material.dispose()
  lanModel.beam.dispose()
  lanModel=null
  lanTag.hidden=true
  dirty=true
}
function paintLanTruck(state,isGuest=lanRole==='host') {
  if(!lanModel) {
    lanModel=makeLanTruck()
    if(!benchmarkScene) courPreparation.schedule()
  }
  const {truck:model,mastPivot:pivot,mast:top,middleMast:mid,forks:tines,wheels,beacon:light,lens,beam,halo,paintSurfaces}=lanModel
  const paint=state.paint || (isGuest?guestTruckPaint:hostTruckPaint)
  if(!lanModel.paint || paint.some((color,i)=>color!==lanModel.paint[i])) {
    applyTruckPaint(paintSurfaces,lens,beam,halo,paint)
    lanModel.paint=paint
  }
  const nose=state.axes[2][0],lean=state.axes[3][0]
  setChassisPose(model,state.x,state.z,state.heading,lean,nose,state.truckPose)
  pivot.position.x=pivotX+yard.boost(state.vehicle)
  alignMast(pivot,top,mid,tines,state.lift,state.sideShift,state.mastTilt,state.bend)
  light.rotation.y=state.beaconAngle
  lanModel.parts.get(wheel).rotation.z=-state.steeringInput*2.54
  const loaded=state.carryingTruck || !!state.cargo && !state.cargo.lost
  lens.material.emissiveIntensity=loaded?1.8:0
  beam.intensity=loaded?10:0
  halo.visible=loaded
  wheels.forEach(({rim,knuckle,rear,side},i)=>{
    rim.rotation.z=state.spins[i]
    if(rear) {
      const tangent=state.steeringInput*.86
      knuckle.rotation.y=Math.atan2(wheelbase*tangent,wheelbase-side*halfTrack*tangent)
    }
  })
  syncLanTruckEquipment(isGuest)
  // Only the fork anchors are needed between two renders (physics runs at 120 Hz).
  tines.updateWorldMatrix(true,false)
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
  const partner=lanRole==='guest'?lanOther.pedestrian:walking.remote
  const point=(partner?new THREE.Vector3(partner.x,2.04,partner.z):
    new THREE.Vector3(lanOther.x,2.7+(lanOther.truckPose?.y||0),lanOther.z)).project(camera)
  const label=partner?'Coéquipier · À pied':'Coéquipier'
  if(lanTag.textContent!==label) lanTag.textContent=label
  lanTag.hidden=point.z>1 || point.z<-1 || Math.abs(point.x)>.95 || Math.abs(point.y)>.9
  if(!lanTag.hidden) {
    lanTag.style.left=(50+50*point.x)+'%'
    lanTag.style.top=(50-50*point.y)+'%'
  }
}
function withLanPeer(action) {
  const host=readLanTruck(),hostKeys=[...keys]
  const {paint}=lanPeer
  setLanTruck(lanPeer)
  drivingGuestTruck=true
  lanOther=host
  keys.clear()
  for(const key of lanHeld) keys.add(key)
  try {
    action()
  } finally {
    lanPeer={...readLanTruck(),paint}
    lanOther=lanPeer
    drivingGuestTruck=false
    setLanTruck(host)
    keys.clear()
    for(const key of hostKeys) keys.add(key)
  }
}
function lanDriverBusy() {
  return lanManeuvering() || (!walking.remote && lanPeer.steeringInput) ||
    (batteryActive() && recharge.phase(true)==='connected' && lanPeer.energy<batteryCapacity(true) &&
      !activeEvent('outage'))
}
function lanManeuvering() {
  return lanPhysics.busy() || walking.remoteMoving || lanHeld.length || lanActions.length ||
    truckBusy(lanPeer.cargo,lanPeer.velocity,lanPeer.omega,lanPeer.lift,lanPeer.base,lanPeer.carry)
}
function stepLanDriver(dt) {
  withLanPeer(()=>{
    if(walking.remote) {
      updateBattery(dt,lift)
      return
    }
    for(const action of lanActions.splice(0)) handle(action,false)
    const previousLift=lift
    advanceForkAdjustments(dt)
    advanceLift(dt)
    advanceLift(dt)
    drive(dt,false)
    updateBattery(dt,previousLift)
  })
}
function finishLanDriver(dt,before) {
  // Both pallets must feel the acceleration after the common impact.
  withLanPeer(()=>{
    balance(dt,clamp((velocity-before.velocity)/dt,-12,12),clamp((omega-before.omega)/dt,-10,10),
      clamp((liftSpeed-before.liftSpeed)/dt,-3.2,3.2))
    animateBeacon(dt)
  })
  paintLanTruck(lanPeer)
}
function spawnLanPeer() {
  if(lanPeer || !lanConnectionId) return
  sentMarket=null
  fullFrame=0
  ackFrame=sentFrame
  lastInput=performance.now()
  inputChanged=false
  soundEvents.length=0
  if(!careerMode) lanGuestId=lanConnectionId
  let energy=careerMode?selectGuest(lanConnectionId):undefined
  const here=shapes(rect(x,z,heading)).all
  const idle={lift:0,mastTilt:0,bend:0,steeringInput:0}
  const occupied=(parts,pose=idle)=>passages.blocks(parts,null,pose) || parts.all.some(b=>outside(b,true) || yard.blocks(b) || here.some(a=>overlaps(a,b)) ||
    pallets.some(p=>(p.active || p.inbound) && overlaps(footprint(p),b)))
  // A parked truck stays out of the way. Its old spot may have been filled.
  if(lanParked && !lanOther && occupied(shapes(rect(lanParked.x,lanParked.z,lanParked.heading),
      null,lanParked.sideShift,lanParked.mastTilt,lanParked.lift,lanParked.vehicle),lanParked)) {
    recharge.disconnect(true)
    energy=lanParked.energy
    lanParked=null
  }
  if(lanParked) {
    lanPeer=lanParked
    lanParked=null
    lanOther=lanPeer
    if(lanPeer.pedestrian) {
      walking.restore(lanPeer.pedestrian,true)
      delete lanPeer.pedestrian
    }
    if(!walking.remote) floorWork.release(true)
    paintLanTruck(lanPeer)
    updateLanStatus()
    notifyLanBusiness()
    if(careerMode) writeCareer(captureCareer())
    sendLanState()
    return
  }
  // Only training sessions use the receiving aisle. When joining a live
  // service, keep the second driver's bay clear of any existing occupant.
  const reception=!freight.trial && !shift.exercise && !floorWork.training && !benchmarkScene
  const bay=yard.home(yard.current(true),true)
  const spot=[bay.x,bay.z,bay.heading],dock=[dockX-3,3]
  const spots=reception?[spot,[bay.x,24.75,bay.heading],dock]:[dock,spot]
  spots.push([4,4],[-3,4],[0,-12],[aisleX,-19],[-5,3],[6,-24],[6,-36])
  const [sx,sz,angle=0]=spots.find(([px,pz,a=0])=>{
    const spawn=shapes(rect(px,pz,a),null,0,0,0,yard.current(true))
    return !occupied(spawn) && !spawn.all.some(inRack)
  }) || [0,4]
  lanPeer={vehicle:yard.current(true),x:sx,z:sz,heading:angle,velocity:0,omega:0,lift:0,liftSpeed:0,bend:0,sideShift:0,mastTilt:0,yawTransfer:0,
    driveGear:1,steeringInput:0,base:0,carry:false,cargo:null,axes:axes.map(()=>[0,0]),spins:tyres.map(()=>0),
    beaconAngle:0,energy:Math.min(energy??150,batteryCapacity(true)),instruction:''}
  // F1 starts both drivers on the two marked approaches. Never reposition
  // a truck when joining an ongoing service or restoring a career.
  if(freight.trial?.sku==='PD' && !careerMode && z===-.79 && x===inlets[0].x+4 &&
     inlets[0].time===0 && inlets[0].load) Object.assign(lanPeer,{x,z:.79,heading})
  if(!careerMode && semi.is(shift.exercise) && !shift.exercise.done &&
      semi.time(shift.exercise,semi.west)===-1) {
    const west=semi.double(shift.exercise)?rect(-3.5,semi.west.z,Math.PI):rect(-9,semi.west.z-3.6,Math.PI)
    if(!occupied(shapes(west,null,0,0,0,'base'))) Object.assign(lanPeer,{x:west.x,z:west.z,heading:west.a})
  }
  lanOther=lanPeer
  if(reception) walking.arrive(true)
  paintLanTruck(lanPeer)
  updateLanStatus()
  notifyLanBusiness()
  if(careerMode) writeCareer(captureCareer())
  sendLanState()
}
function dropDisconnectedLoad() {
  // Stow a sound plug before hiding the truck. A torn lead remains out
  // of service and stays associated with the same profile until tomorrow.
  recharge.disconnect(true)
  floorWork.disconnect()
  // An operator next to a shared machine cannot reappear there next to
  // another driver after it has been returned to the site pool.
  const pedestrian=yard.current(true)!==yard.starter()?null:walking.remote?walking.save(walking.remote):lanPeer.pedestrian
  walking.disconnect()
  tandem.disconnect()
  lanPhysics.disconnect()
  lanHeld=[]
  lanActions.length=0
  withLanPeer(()=>{
    velocity=omega=liftSpeed=steeringInput=0
    if(cargo) {
      // Secure the load vertically where the driver left it. Use the same
      // supports as a manual descent, including overhangs and stacked pallets.
      const b=footprint(cargo)
      const level=Math.max(0,tiers.findLastIndex((h,i)=>h<=lift+.001 && onShelf(b,i)))
      const stacked=!level && lift>=palletHeight &&
        resting().some(p=>!p.tier && overlaps(footprint(p),b))
      lift=fork.base=stacked?palletHeight:tiers[level]
      fork.carry=false
      mastTilt=bend=0
      for(const axis of axes) axis.q=axis.v=0
      // Parking a disconnected truck is never an instruction to call a trailer.
      lower(stacked?1:level,lift,{requestShipment:false})
    }
    yard.disconnect(true)
  })
  // Never leave a missing driver in a trailer that may depart.
  // spawnLanPeer rechecks this parking space against the current stock.
  if(semi.active() && shapes(rect(lanPeer.x,lanPeer.z,lanPeer.heading),
      null,lanPeer.sideShift,lanPeer.mastTilt,lanPeer.lift,lanPeer.vehicle).all.some(semi.enters)) {
    const d=semi.wall(lanPeer)
    Object.assign(lanPeer,{x:d.x-d.side*6,z:d.z,heading:d.side>0?0:Math.PI})
  }
  lanParked=lanPeer
  if(pedestrian) lanParked.pedestrian=pedestrian
  lanPeer=lanOther=null
  removeLanTruck()
  notifyLanBusiness()
  dirty=true
}
function releaseLanPeer() {
  if(!lanPeer) return
  dropDisconnectedLoad()
  update()
  if(careerMode) writeCareer(captureCareer())
  else lanParked=null
  updateLanStatus()
}

function networkTruck(state) {
  const {cargo,...vehicle}=state
  return {...vehicle,load:cargo?{id:cargo.id,...pick(cargo,contacts),withdrawing:!!cargo.withdrawing}:null}
}
// Fixed slots survive recycling. Compare cheap scalars first and include world
// transforms for carried loads, loose bodies and cartons separated by a fall.
function sameLanTransform(model,data) {
  const pos=model.position,q=model.quaternion
  return pos.x===data.position[0] && pos.y===data.position[1] && pos.z===data.position[2] &&
    q.x===data.quaternion[0] && q.y===data.quaternion[1] && q.z===data.quaternion[2] && q.w===data.quaternion[3]
}
function changedLanLoads(total,full) {
  const changes=[]
  for(let i=0;i<total;i++) {
    const p=pallets[i],prev=sentLoads[i],number=p.bill?.number ?? 0
    const wear=p.wear??0
    const assignment=assigned.get(number)
    const detached=p.box.parent===scene
    const broken=!!(p.fall?.landed || p.loose?.broken)
    if(!full && prev && number===prev.number && wear===prev.wear && assignment===sentAssignments[i] &&
       (!p.motion || p.motion.every((v,k)=>prev.motion?.[k]===v)) &&
       p.x===prev.x && p.z===prev.z && p.a===prev.a && p.tier===prev.tier && p.damage===prev.damage &&
       p.active===prev.active && p.inbound===prev.inbound && p.shipped===prev.shipped &&
       p.lost===prev.lost && p.sorted===prev.sorted && !!p.loose===prev.loose && broken===prev.broken &&
       idOf(p.bay)===prev.bay && idOf(p.tiedBay)===prev.tiedBay && idOf(p.destination)===prev.destination &&
       sameLanTransform(p.model,prev) && detached===!!prev.carton && (!detached || sameLanTransform(p.box,prev.carton))) continue
    if(p.active || p.inbound) pose(p)
    const data={slot:i,number,x:p.x,z:p.z,a:p.a,tier:p.tier,damage:p.damage,wear,
      ...(p.motion?{motion:[...p.motion]}:{}),
      active:p.active,inbound:p.inbound,shipped:p.shipped,lost:p.lost,sorted:p.sorted,loose:!!p.loose,
      bay:idOf(p.bay),tiedBay:idOf(p.tiedBay),destination:idOf(p.destination),broken,
      position:p.model.position.toArray(),quaternion:p.model.quaternion.toArray(),
      carton:detached?{position:p.box.position.toArray(),quaternion:p.box.quaternion.toArray()}:null}
    sentLoads[i]=data
    sentAssignments[i]=assignment
    changes.push(data)
  }
  sentLoads.length=sentAssignments.length=total
  return changes
}
let lastWorld=null,lastYardMotion=null,lastCourJob=null
// The list of vehicles and investments changes rarely. While a trailer is
// moving only its hitch, pose and the two attachments need another packet.
function sameYardMotion(a,b) {
  const u=a.trailer,v=b?.trailer
  return b && a.reach===b.reach && a.clamp===b.clamp &&
    a.damage[0]===b.damage[0] && a.damage[1]===b.damage[1] &&
    (!u && !v || u && v && u.x===v.x && u.z===v.z && u.heading===v.heading && u.attached===v.attached)
}
function stationaryTruck(a,b) {
  return a.vehicle===b.vehicle && !a.truckPose && !b.truckPose && !a.load && !b.load && walking.same(a,b) &&
    vehicleNumbers.every(key=>a[key]===b[key]) && a.sideShift===b.sideShift && a.mastTilt===b.mastTilt &&
    a.driveGear===b.driveGear && a.carry===b.carry && a.instruction===b.instruction && a.paint===b.paint &&
    a.spins.every((spin,i)=>spin===b.spins[i]) && a.axes.every(([q],i)=>q===b.axes[i][0])
}
function sendLanState(periodic=false,time=performance.now()) {
  if(!lanPeer) return
  // An immediate send (join, transaction) can precede the next pose pass.
  if(!periodic && cargo) {
    alignForks()
    pose(cargo)
  }
  if(!periodic && lanPeer.cargo) {
    paintLanTruck(lanPeer)
    pose(lanPeer.cargo)
  }
  const total=pallets.length
  // A new northern wall moves both sorting lines and any load travelling
  // on them. Start a new display timeline with the new building and poses.
  const full=!fullFrame || total<sentLoads.length ||
    (careerMode && (!sentMarket || sentMarket.day!==shift.day || sentMarket.north!==north))
  const sendMarket=careerMode && (marketDirty || full)
  const host=networkTruck({...readLanTruck(),paint:currentTruckPaint(),...walking.snapshot(false)})
  const guest=networkTruck({...lanPeer,vehicle:yard.current(true),...walking.snapshot(true)})
  const station=recharge.wire()
  const yardVersion=yard.version,sendYard=full || lastWorld.yardVersion!==yardVersion
  const motion=yard.motion()
  const moved=!sendYard && !sameYardMotion(motion,lastYardMotion)
  const loads=changedLanLoads(total,full)
  // Idle clocks need only a heartbeat. Always send the final position after a stop.
  const c=cour.state
  const onSite=x>11 || lanPeer.x>11 || walking.state?.x>11 || walking.remote?.x>11 ||
    c.gate!==lastWorld?.cour?.gate || c.job.phase!==lastCourJob?.phase || c.owner!==lastWorld?.cour?.owner
  if(periodic && !onSite && !sendYard && !moved && !sendMarket && !loads.length && !impactEvents.length && !soundEvents.length &&
     trialBattery===lastWorld.trialBattery && station.state===lastWorld.station.state && station.guest===lastWorld.station.guest &&
     station.nozzle===lastWorld.station.nozzle &&
     !floorWork.sending && !semi.moving() && time-lastWorld.time<180 && delivered===lastWorld.delivered && broken===lastWorld.broken &&
     stationaryTruck(host,lastWorld.host) && stationaryTruck(guest,lastWorld.guest) &&
     inlets.every((d,i)=>!d.moving && !lastWorld.inlets[i].moving && d.time===lastWorld.inlets[i].time) &&
     exits.every((d,i)=>!d.load && !lastWorld.exits[i].load)) return
  if(sendMarket) {
    if(full) sentMarket=null
    marketDirty=false
    marketLast=time
  }
  const base=full?0:sentFrame
  if(full) fullFrame=sentFrame+1
  if(sendYard || moved) lastYardMotion={...motion,trailer:motion.trailer && {...motion.trailer}}
  // Le journal des primes reste sur l’hôte entre deux écritures.
  const {ledger,...job}=c.job
  const sendLedger=full || lastWorld.cour.paid!==ledger.length
  const sendJob=sendLedger || Object.keys(job).some(k=>job[k]!==lastCourJob[k])
  lastCourJob=job
  // Les modèles 3D reconstruisent les articulations à partir des distances.
  // Deux tableaux évitent les clés répétées dans les trames de conduite.
  const {l1,bypass,entry,exit,clock}=c.traffic
  const flow=v=>[v.s,v.v,v.wait,v.brake]
  const traffic=[flow(l1),flow(bypass),l1.docked,l1.curtain,entry,exit,clock]
  const imports=c.imports
  const freeImports=careerMode?undefined:shift.imports
  const stamp=freeImports && [freeImports.length,importStock.received()].join('/')
  lastWorld={importsStamp:stamp,freeImports:full || stamp!==lastWorld?.importsStamp?freeImports:undefined,sequence:++sentFrame,base,total,time,host,guest,
    cour:{...c,imports:imports.seq?structuredClone(imports):undefined,traffic,paid:ledger.length,job:sendJob?{...job,ledger:sendLedger?ledger:undefined}:undefined},
    yardVersion,yard:sendYard?{...yard.wire(),day:shift.day}:undefined,yardMotion:moved?motion:undefined,
    field:floorWork.wire(full),station,trialBattery,outfit:uniforms.delta(full),
    walkReply:walking.reply||undefined,
    exercise:shift.exercise,ramp:careerMode?handling.latest()?.ramp:undefined,
    ramp2:careerMode?handling.latest()?.ramp2:undefined,
    trial:freight.trial?.sku,result:freight.result,tandem:tandem.active,
    loads,delivered,broken,impacts:impactEvents.splice(0),sounds:soundEvents.splice(0),
    career:careerMode,day:shift.day,elapsed:shift.elapsed,market:sendMarket?nextLanMarket():null,marketRevision,
    inlets:inlets.map(d=>({time:d.time,moving:d.moving,load:idOf(d.load)})),
    exits:exits.map(d=>({time:d.time,load:idOf(d.load),length:d.length??0,startDepth:d.startDepth??0,
      gag:d.gag,
      path:d.load?[d.path.x,d.path.z,d.path.a,d.path.w,d.path.d]:null}))}
  lanBridge.sendState(lastWorld)
}
const finiteVector=(data,count)=>Array.isArray(data) && data.length===count && data.every(Number.isFinite)
const vehicleNumbers=['x','z','heading','velocity','omega','lift','liftSpeed','bend','yawTransfer','steeringInput','base','beaconAngle','energy']
const lanId=(id,count)=>id===null || (Number.isInteger(id) && id>=1 && id<=count)
function validLanTruck(state,count,back=northFor(storageRows.length)) {
  return state && vehicleNumbers.every(key=>Number.isFinite(state[key])) &&
    // Les carrières antérieures au protocole 33 reprennent en première.
    (state.driveGear===undefined || state.driveGear===1 || state.driveGear===2) &&
    // A falling or righting truck can briefly project beyond its footprint.
    (state.truckPose || depotPlan.validPoint(state.x,state.z,back)) &&
    (!state.pedestrian || depotPlan.validPoint(state.pedestrian.x,state.pedestrian.z,back) ||
      depotPlan.staff(state.pedestrian.x,state.pedestrian.z)) &&
    validForkAdjustments(state) &&
    (state.carryingTruck===undefined || typeof state.carryingTruck==='boolean') &&
    (state.truckPose==null || (['carried','fall','right'].includes(state.truckPose.phase) &&
      Number.isFinite(state.truckPose.y) && Math.abs(state.truckPose.y)<12 &&
      finiteVector(state.truckPose.q,4) && Math.abs(Math.hypot(...state.truckPose.q)-1)<.001)) &&
    state.lift>=0 && state.lift<=(state.vehicle==='retract'?highReach:raised)+.01 &&
    (state.base!==tiers[3] || state.vehicle==='retract') && [...tiers,palletHeight].includes(state.base) &&
    typeof state.carry==='boolean' && finiteVector(state.spins,tyres.length) &&
    (state.paint===undefined || validTruckPaint(state.paint)) &&
    Array.isArray(state.axes) && state.axes.length===axes.length && state.axes.every(a=>finiteVector(a,2)) &&
    (state.load===null || state.load && state.load.id!==null && lanId(state.load.id,count) &&
      contacts.every(key=>Number.isFinite(state.load[key])))
}
function decodeLanTruck(state) {
  const load=state.load
  const p=byId(pallets,load?.id)
  if(p) Object.assign(p,pick(load,contacts),{withdrawing:!!load.withdrawing})
  return {...pick(state,vehicleNumbers),vehicle:state.vehicle??'base',sideShift:state.sideShift ?? 0,mastTilt:state.mastTilt ?? 0,
    driveGear:state.driveGear??1,axes:state.axes,spins:state.spins,carry:state.carry,paint:state.paint,
    pedestrian:state.pedestrian,gaze:state.gaze,
    truckPose:state.truckPose??null,carryingTruck:!!state.carryingTruck,
    instruction:typeof state.instruction==='string'?state.instruction.slice(0,180):'',cargo:p}
}
function validLanLoad(p,job) {
  return p && freight.validMotion(p.motion) && Number.isSafeInteger(p.number) &&
    Number.isSafeInteger(p.wear) && p.wear>=0 && (!p.wear || p.number!==0) &&
    (p.number>=0 || contratsCour.number(p.number) || !!job && p.number>=-handling.size(job)) &&
    [0,1,2,3].includes(p.tier) && [p.x,p.z,p.a,p.damage].every(Number.isFinite) &&
    finiteVector(p.position,3) && finiteVector(p.quaternion,4) &&
    (p.carton===null || p.carton && finiteVector(p.carton.position,3) && finiteVector(p.carton.quaternion,4))
}
function validLanWorld(state) {
  if(!floorWork.acceptable(state?.field)) return false
  if(typeof state?.trialBattery!=='boolean' || (state.trialBattery && state.career) ||
     !state.station || !recharge.valid(state.station)) return false
  if(state?.exercise!=null && (state.career || state.trial || !handling.validJob(state.exercise))) return false
  if(state?.trial!=null && (state.career || !freight.bySku(state.trial))) return false
  if(state?.result!=null && (!state.trial || !['E01','E02'].includes(state.result))) return false
  if(!state || typeof state.career!=='boolean' || !Number.isSafeInteger(state.day) || state.day<1 ||
     !Number.isFinite(state.elapsed) || state.elapsed<0 || state.elapsed>closing ||
     !Number.isFinite(state.time) || !Number.isSafeInteger(state.sequence) || state.sequence<1 ||
     !(state.base===0 || state.base===state.sequence-1) ||
     !Number.isInteger(state.total) || state.total<freeLoads || state.total>poolLimit ||
     !Array.isArray(state.loads) || state.loads.length>state.total ||
     (!state.base && state.loads.length!==state.total)) return false
  const count=state.total
  if(!state.cour) return false
  state.cour.imports??=importsYard.initial()
  if(!state.career && (!importStock.validFree(state.freeImports) ||
     state.importsStamp && !state.freeImports && (!state.base || !shift.imports))) return false
  if(state.base && state.cour.job===undefined) state.cour.job=cour.state.job
  if(!state.cour.job) return false
  if(Array.isArray(state.cour.traffic)) {
    const [main,side,docked,curtain,entry,exit,clock]=state.cour.traffic
    if(!Array.isArray(main) || !Array.isArray(side) || main.length!==4 || side.length!==4) return false
    const truck=([s,v,wait,brake])=>({s,v,wait,brake})
    state.cour.traffic={l1:{...truck(main),docked,curtain},bypass:truck(side),entry,exit,clock}
  }
  if(state.cour.job.ledger===undefined && state.base && cour.state.job.ledger.length===state.cour.paid)
    state.cour.job.ledger=cour.state.job.ledger
  if(!cour.valid(state.cour,state.day) || state.cour.job.ledger.length!==state.cour.paid) return false
  if(!Number.isSafeInteger(state.yardVersion) || state.yardVersion<0) return false
  const previous=lanFrames.at(-1)
  if(state.yard!==undefined) {
    if(state.yardMotion!==undefined || !Array.isArray(state.yard?.active) ||
       !yard.valid(state.yard,state.career?state.day:null)) return false
  } else if(!state.base || previous?.yardVersion!==state.yardVersion ||
      state.yardMotion!==undefined && !yard.validMotion(state.yardMotion)) return false
  const active=(state.yard || previous.yard).active
  if(state.host?.vehicle!==active[0] || state.guest?.vehicle!==active[1]) return false
  const m=state.yardMotion
  if(m && (!Array.isArray(m.damage) || !!m.trailer!==!!previous.yard.trailer ||
    (m.trailer?.attached && !active.includes('tracteur')) || (m.reach && !active.includes('retract')) ||
    (m.clamp && !active.includes('pince')))) return false
  if(state.market && (!state.market.calendar || !Array.isArray(state.market.purchases) ||
    (state.market.calendar.jobs!==undefined && !Array.isArray(state.market.calendar.jobs)))) return false
  // Validate against the building in this packet, before applying it.
  // In particular, a new guest still has the two-row training warehouse.
  const back=!state.career?compactNorth:state.market?
    northFor(storageRowCount(state.market.legacyRowC,id=>state.market.purchases.some(item=>item?.id===id))):north
  if(state.yard?.parked.some(p=>!depotPlan.validPoint(p.x,p.z,back))) return false
  const trailer=(state.yard || m)?.trailer
  if(trailer && !depotPlan.validPoint(trailer.x,trailer.z,back)) return false
  const activeJob=state.career?(state.market?handling.current(state.market.calendar):handling.current()):
    (state.exercise?.done?null:state.exercise)
  if(state.ramp!==undefined || state.ramp2!==undefined) {
    const j=handling.latest(state.market?.calendar || shift)
    if(!state.career || !semi.is(j) || !semi.valid({...j,ramp:state.ramp,ramp2:state.ramp2})) return false
  }
  if(activeJob && !handling.validJob(activeJob)) return false
  let slot=-1,known=state.base?receivedLoads.length:0
  for(const p of state.loads) {
    if(!validLanLoad(p,activeJob) || !Number.isInteger(p.slot) || p.slot<=slot || p.slot>=count || p.slot>known) return false
    slot=p.slot
    if(slot===known) known++
  }
  if(known!==count) return false
  const docks=(list,min,max)=>Array.isArray(list) && list.length>=min && list.length<=max &&
    list.every(d=>d && Number.isFinite(d.time) && d.time>=0 && lanId(d.load,count))
  return validLanTruck(state.host,count,back) && validLanTruck(state.guest,count,back) &&
    walking.validPose(state.host) && walking.validPose(state.guest) &&
    (state.outfit===undefined || state.outfit==='' || uniforms.valid(state.outfit)) &&
    (!state.walkReply || (Number.isSafeInteger(state.walkReply.id) && typeof state.walkReply.reason==='string' &&
      state.walkReply.reason.length<=160)) &&
    !(state.host.truckPose && state.guest.truckPose) &&
    !!state.host.carryingTruck===(state.guest.truckPose?.phase==='carried') &&
    !!state.guest.carryingTruck===(state.host.truckPose?.phase==='carried') &&
    (!state.host.load || state.host.load.id!==state.guest.load?.id) &&
    docks(state.inlets,inlets.length,inlets.length) && docks(state.exits,2,3) &&
    state.exits.every((d,i)=>(d.gag===undefined || i<2 && d.load!==null && tunnelGags.valid(d.gag)) &&
      [d.length,d.startDepth].every(Number.isFinite) && (d.load===null || finiteVector(d.path,5))) &&
    Number.isSafeInteger(state.delivered) && state.delivered>=0 &&
    Number.isSafeInteger(state.broken) && state.broken>=0
}
function requestLanRepair(state) {
  if(Number.isSafeInteger(state?.sequence) && state.sequence>Math.max(seenFrame,repairFrame)) {
    repairFrame=state.sequence
    sendLanInput()
  }
}
function applyLanWorld(state) {
  if(state?.sequence<=seenFrame) return
  if((state?.base && (repairFrame || state.base!==seenFrame)) || !validLanWorld(state))
    return requestLanRepair(state)
  const previousMarket=marketView
  if(state.career) {
    if((!state.base && (!state.market || state.market.deltaFrom!==undefined)) ||
       (state.market?.revision ?? marketView)!==state.marketRevision ||
       (state.market?.calendar?.day ?? shift.day)!==state.day) return requestLanRepair(state)
    if(!careerMode) {
      launch(true)
      document.querySelector('#game-mode').textContent='Carrière LAN'
    }
    if(state.market && !applyLanBusiness(state.market,state.elapsed)) return requestLanRepair(state)
    if(exits.length!==state.exits.length) return requestLanRepair(state)
    // Clock jumps and milestones arrive with the ledger. Between them both
    // pilots are connected and already receive the authoritative shift time.
    if(!state.market) careerPace.tick(state.elapsed-shift.elapsed,true)
    shift.elapsed=state.elapsed
  }
  while(pallets.length<state.total) recycle(addPallet())
  if(!state.career) {
    shift.exercise=state.exercise
    if(!state.base || state.freeImports) shift.imports=state.freeImports
  }
  else if(state.ramp!==undefined) {
    const j=handling.latest()
    j.ramp=state.ramp
    if(state.ramp2!==undefined) j.ramp2=state.ramp2
  }
  const job=handling.current()
  freight.trial=state.trial
  freight.result=state.result
  tandem.remote=!!state.tandem
  for(let i=state.total;i<receivedLoads.length;i++) recycle(pallets[i])
  receivedLoads.length=state.total
  delivered=state.delivered
  broken=state.broken
  for(const p of movingLoads) p.lanMoving=false
  movingLoads.clear()
  for(const data of state.loads) {
    const i=data.slot
    const p=pallets[i]
    const identity=data.number+':'+(assigned.get(data.number) ?? '')+':'+(state.trial || '')+
      (data.number<0 && !contratsCour.number(data.number)?':'+job.day+':'+job.id+':'+job.packed+':'+(job.dock || ''):'')
    // The limit depends on the product, known only after merging the
    // current order book. Never trust a capacity supplied by the sender.
    const changed=p.lanIdentity!==identity
    const bill=!changed?p.bill:contratsCour.number(data.number)?contratsCour.bill(data.number):data.number<0?handling.bill(job,-1-data.number):
      data.number?shipment(data.number,masses[i%masses.length],careerMode):null
    if(!validParcelWear(data.wear,bill,data.lost || data.broken || data.carton)) return requestLanRepair(state)
    receivedLoads[i]=data
    if(p.wear!==data.wear) tabletDirty=true
    if(changed) {
      p.lanIdentity=identity
      assignShipment(p,bill)
    }
    freight.restore(p,data.motion)
    p.lanMoving=!!state.base && (p.x!==data.x || p.z!==data.z || p.a!==data.a || p.tier!==data.tier)
    if(p.lanMoving) movingLoads.add(p)
    Object.assign(p,pick(data,['x','z','a','tier','damage','wear']),{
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
      p.box.position.set(0,p.bill?.half ? .5904 : .84,0)
      p.box.rotation.set(0,0,0)
    }
    p.box.visible=!p.lost || !!data.carton
    for(const band of p.box.children.slice(1,3)) band.visible=!p.lost && !p.lanBroken
  }
  state.inlets.forEach((data,i)=>{
    const dock=inlets[i]
    Object.assign(dock,{time:data.time,moving:!!data.moving,load:byId(pallets,data.load)})
    paintReceiving(dock)
  })
  state.exits.forEach((data,i)=>{
    const dock=exits[i]
    if(dock.load && dock.load.id!==data.load) dock.load.outbound=null
    if(data.load===null) return resetExit(dock)
    Object.assign(dock,{gag:undefined,...data,load:byId(pallets,data.load),path:rect(...data.path)})
    dock.load.outbound=dock
    paintDeparture(dock)
  })
  const guest=decodeLanTruck(state.guest)
  cour.sync(state.cour)
  if(state.yard) yard.sync(state.yard)
  else if(state.yardMotion) yard.syncMotion(state.yardMotion)
  setLanTruck(guest)
  lanOther=decodeLanTruck(state.host)
  paintLanTruck(lanOther)
  uniforms.receive(state.outfit)
  walking.sync(guest,lanOther,state.walkReply)
  if(trialBattery!==state.trialBattery) {
    trialBattery=state.trialBattery
    charger.visible=batteryActive()
  }
  recharge.sync(state.station)
  floorWork.sync(state.field,!state.base)
  seenFrame=state.sequence
  repairFrame=0
  rememberLanFrame(state,guest,lanOther)
  if(!state.base) sendLanInput()
  playLanSounds(state.sounds)
  playLanImpacts(state.impacts)
  if(state.yard && careerMode) updateCash()
  if(state.yard || marketView!==previousMarket) fleetUI.update()
  if(careerMode) {
    if(shift.elapsed===closing && front.hidden) closeDay()
    else if(shift.elapsed<closing && !front.hidden) resumeLanPlay()
    updateClock()
    if(marketView!==previousMarket) renderDeliveryHud()
    if(tablet.open && (tabletDirty || tabletTime.textContent!==clockTime.textContent)) renderOrders(true)
    if(!front.hidden && marketView!==previousMarket && !tablet.open) renderReport()
  }
  update()
  updateLanStatus()
}
// Display both vehicles on one short timeline. Never predict a collision, an
// order or a drop on the guest. The latest host state stays authoritative.
const lanFrames=[]
let lanClockOffset=0,lanDisplayTime=0
function rememberLanFrame(state,guest,host) {
  const previous=lanFrames.at(-1)
  let park=state.yard || previous.yard
  if(state.yardMotion) {
    const {reach,clamp,trailer}=state.yardMotion
    park={...park,reach,clamp,trailer}
  }
  const offset=performance.now()-state.time
  const discontinuity=(a,b)=>a.vehicle!==b.vehicle || a.cargo!==b.cargo || a.truckPose?.phase!==b.truckPose?.phase ||
    !!a.pedestrian!==!!b.pedestrian ||
    Math.hypot(a.x-b.x,a.z-b.z)>1.5
  if(!state.base || !previous || state.time<=previous.time || state.time-previous.time>120 ||
     discontinuity(host,previous.host) || discontinuity(guest,previous.guest)) {
    lanFrames.length=0
    lanClockOffset=offset
    lanDisplayTime=state.time
  } else {
    // Follow slow clock drift without transferring individual delivery hiccups
    // to the camera. Clocks on the two PCs need not have the same origin.
    lanClockOffset=Math.min(offset,lanClockOffset+.05)
  }
  lanFrames.push({time:state.time,guest,host,cour:state.cour,yard:park,yardVersion:state.yardVersion,
    loads:state.loads.length?receivedLoads.slice():previous.loads,
    changed:state.loads})
  if(lanFrames.length>5) lanFrames.shift()
}
const lanRotation=new THREE.Quaternion()
function blendLanTruck(a,b,t) {
  const out={...b}
  if(b.pedestrian) out.pedestrian=walking.blend(a.pedestrian,b.pedestrian,t)
  if(a.gaze && b.gaze) out.gaze=b.gaze.map((v,i)=>a.gaze[i]+(v-a.gaze[i])*t)
  for(const key of ['x','z','lift','sideShift','mastTilt','bend','steeringInput'])
    out[key]=a[key]+(b[key]-a[key])*t
  for(const key of ['heading','beaconAngle']) {
    const d=b[key]-a[key]
    out[key]=a[key]+Math.atan2(Math.sin(d),Math.cos(d))*t
  }
  out.axes=b.axes.map(([q,v],i)=>[a.axes[i][0]+(q-a.axes[i][0])*t,v])
  out.spins=b.spins.map((spin,i)=>a.spins[i]+(spin-a.spins[i])*t)
  if(b.truckPose) {
    const {q,y}=a.truckPose
    out.truckPose={phase:b.truckPose.phase,y:y+(b.truckPose.y-y)*t,
      q:lanRotation.fromArray(q).slerp(new THREE.Quaternion().fromArray(b.truckPose.q),t).toArray()}
  }
  return out
}
function blendLanModel(model,a,b,t) {
  const [x,y,z]=a.position
  model.position.set(x+(b.position[0]-x)*t,y+(b.position[1]-y)*t,z+(b.position[2]-z)*t)
  model.quaternion.fromArray(a.quaternion).slerp(lanRotation.fromArray(b.quaternion),t)
}
function displayLanTrucks(guest,host) {
  setLanTruck(guest)
  alignForks()
  lanOther=host
  paintLanTruck(host)
}
function drawLanFrame(now) {
  const latest=lanFrames.at(-1)
  if(!latest) return draw()
  lanDisplayTime=Math.max(lanDisplayTime,Math.min(latest.time,now-lanClockOffset-lanPeriod-4))
  while(lanFrames.length>1 && lanFrames[1].time<=lanDisplayTime) lanFrames.shift()
  if(lanFrames.length===1) return draw()
  const [a,b]=lanFrames
  const t=clamp((lanDisplayTime-a.time)/(b.time-a.time),0,1)
  const animateYard=a.yard!==latest.yard && a.yardVersion===latest.yardVersion
  // Include loads whose first movement is queued after this display interval.
  const slots=new Set()
  for(let i=1;i<lanFrames.length;i++) for(const data of lanFrames[i].changed) slots.add(data.slot)
  try {
    const guest=blendLanTruck(a.guest,b.guest,t)
    cour.interpolate(a.cour,b.cour,t)
    if(animateYard) yard.interpolate(a.yard,b.yard,t)
    displayLanTrucks(guest,blendLanTruck(a.host,b.host,t))
    for(const slot of slots) {
      const from=a.loads[slot],to=b.loads[slot],current=receivedLoads[slot],p=pallets[slot]
      if(!from || from.number!==current.number || to.number!==current.number ||
         from.active!==current.active || from.inbound!==current.inbound || from.tier!==current.tier ||
         Math.hypot(from.x-to.x,from.z-to.z)>1.5) continue
      blendLanModel(p.model,from,to,t)
      if(from.carton && to.carton && current.carton) blendLanModel(p.box,from.carton,to.carton,t)
    }
    draw(guest.pedestrian)
  } finally {
    cour.interpolate(null)
    if(animateYard) yard.interpolate(latest.yard,latest.yard,1)
    displayLanTrucks(latest.guest,latest.host)
    for(const slot of slots) {
      const data=receivedLoads[slot],p=pallets[slot]
      p.model.position.fromArray(data.position)
      p.model.quaternion.fromArray(data.quaternion)
      if(data.carton) {
        p.box.position.fromArray(data.carton.position)
        p.box.quaternion.fromArray(data.carton.quaternion)
      }
    }
    dirty=true
  }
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
function sendLanInput(request,task) {
  const held=lanMoves.filter(key=>keys.has(key))
  lastKeys=held.join()+'|'+walking.mask()
  lastInput=performance.now()
  lanBridge.sendInput({marketView,view:seenFrame,repair:repairFrame,keys:held,actions:lanActions.splice(0),
    operator:walking.input(request),task,paint:currentTruckPaint(),outfit:uniforms.delta()})
}
function flushLanKeys() {
  if(lanRole==='guest' && lanOther && lanMoves.filter(key=>keys.has(key)).join()+'|'+walking.mask()!==lastKeys) sendLanInput()
}
// Registered after the game's listeners so releases, focus loss and opening
// a menu clear the remote throttle immediately, even between two frames.
for(const name of ['keydown','keyup','blur','click']) window.addEventListener(name,flushLanKeys)
function expireLanKeys(now) {
  if(now-lastInput>500 && (lanHeld.length || lanActions.length || walking.remoteMoving)) {
    walking.expire()
    lanHeld=[]
    lanActions.length=0
  }
}
function pumpLan(now) {
  if(lanRole==='guest') {
    if(now-lastInput>=48) sendLanInput()
    else flushLanKeys()
    return
  }
  if(!lanPeer) return
  expireLanKeys(now)
  // Back pressure applies before computing deltas or consuming one-shot sounds.
  // Once acknowledged, send the newest simulation, never a queue of old poses.
  if(sentFrame-ackFrame>=3 || (!inputChanged && now+1<nextLanTick)) return
  nextLanTick=inputChanged || now-nextLanTick>=lanPeriod?now+lanPeriod:nextLanTick+lanPeriod
  sendLanState(!inputChanged,now)
  inputChanged=false
}
function updateLanStatus() {
  const label=lanRole==='guest'?'LAN · Invité · 2/2':
    lanPeer?'LAN · Hôte · 2/2':'LAN · En attente · '+lanAddress
  if(label!==lanStatus.textContent) lanStatus.textContent=label
}
function startLanGame(role,address,career=false) {
  uniforms.reset()
  lanRole=role
  paintLocalTruck(currentTruckPaint())
  lanAddress=address
  nextLanTick=lastInput=sentFrame=ackFrame=fullFrame=seenFrame=repairFrame=0
  lastKeys=''
  lastReceipt=lastWorld=lastYardMotion=null
  lanHeld=[]
  lanActions.length=0
  marketLast=marketRevision=lastSound=soundSerial=0
  sentMarket=null
  soundEvents.length=0
  marketDirty=true
  marketView=0
  if(role==='host' && career) {
    soloCareer={suspended,savedText,storageIssue}
    suspended=null
    savedText=null
    storageIssue=''
    readCareer()
    const foreign=suspended?.fleet?.hostId && suspended.fleet.hostId!==lanHostId
    if(foreign || (savedText!==null && !suspended)) {
      cancelLanJoin()
      resetLanControls()
      showScreen('lan','lan-host-career')
      lanFeedback.textContent=foreign?'Cette carrière LAN appartient à un autre profil hôte.':
        'Sauvegarde LAN illisible. Le service libre reste disponible.'
      return
    }
  }
  const restore=career?suspended:null
  launch(career,restore,restore?driverView:'accueil')
  // Keep acknowledging while the report is open or a guest frame is delayed.
  lanHeartbeat=setInterval(()=>{
    if(lanRole==='guest' || !front.hidden) pumpLan(performance.now())
  },50)
  document.querySelector('#game-mode').textContent=career?'Carrière LAN':'Coop LAN'
  document.querySelector('#restart').hidden=true
  lanStatus.hidden=false
  updateLanStatus()
}
function resetLanControls() {
  uniforms.reset()
  walking.reset()
  tandem.reset()
  lanPhysics.reset()
  clearInterval(lanHeartbeat)
  lanHeartbeat=null
  receivedLoads.length=sentLoads.length=sentAssignments.length=lanFrames.length=0
  movingLoads.clear()
  lastWorld=lastReceipt=lastYardMotion=null
  lanConnected=false
  lanHostId=lanGuestId=lanConnectionId=null
  inactiveGuests.clear()
  refreshArchivedInvestments()
  lanRole=lanPeer=lanOther=lanParked=lanPending=lanWaitingState=null
  paintLocalTruck(hostTruckPaint)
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
  document.querySelector('#lan-saves').disabled=false
  document.querySelector('#lan-host').disabled=false
  document.querySelector('#lan-host-career').disabled=false
  document.querySelector('#lan-join').disabled=false
}
function closeLanGame() {
  if(lanRole==='host' && careerMode) {
    if(lanPeer) dropDisconnectedLoad()
    writeCareer(captureCareer())
  }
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
  host.disabled=careerHost.disabled=join.disabled=document.querySelector('#lan-saves').disabled=true
  lanFeedback.textContent=role==='host'?'Ouverture du dépôt…':'Connexion au dépôt…'
  let result
  try {
    result=role==='host'?await lanBridge.host():await lanBridge.join(address)
  } catch {
    result={error:'Connexion LAN indisponible.'}
  }
  if(attempt!==lanAttempt) return
  lanPending=null
  host.disabled=careerHost.disabled=join.disabled=document.querySelector('#lan-saves').disabled=false
  if(!result || result.error) {
    lanFeedback.textContent=result?.error || 'Connexion LAN indisponible.'
    return
  }
  const first=lanWaitingState
  lanWaitingState=null
  lanHostId=role==='host'?result.playerId:null
  lanConnectionId=role==='host'?first:null
  lanConnected=!!lanConnectionId
  startLanGame(role,role==='host'?(result.addresses.join(' / ') || '127.0.0.1'):address,career)
  if(role==='guest' && first) applyLanWorld(first)
  if(role==='host' && lanConnected && !lanPeer) spawnLanPeer()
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
    if(message.kind==='connected' && validPlayerId(message.playerId)) {
      if(lanRole==='host') {
        // F2 also respawns the same peer. Keep the last received outfit
        // across exercises, since the guest only sends outfit changes.
        if(!lanPeer) uniforms.reset()
        lastReceipt=null
        lanConnectionId=message.playerId
        lanConnected=true
        spawnLanPeer()
      }
      else if(lanPending==='host') lanWaitingState=message.playerId
    } else if(message.kind==='input' && lanRole==='host' && lanPeer) {
      lastInput=performance.now()
      if(message.view<=sentFrame) ackFrame=Math.max(ackFrame,message.view)
      if(uniforms.receive(message.outfit)) dirty=inputChanged=true
      const changed=walking.receive(message.operator)
      if(message.task && message.operator?.foot && !message.operator.request) {
        if(message.task==='unwrap') floorWork.cancelFilm(true)
        else floorWork.start(true,message.task)
        inputChanged=true
      }
      if(changed || message.actions.length || message.keys.join()!==lanHeld.join()) inputChanged=true
      if(walking.remote || message.operator?.foot || message.operator?.request) {
        lanHeld=[]
        lanActions.length=0
      } else {
        lanHeld=message.keys
        lanActions.push(...message.actions.slice(0,12-lanActions.length))
      }
      if(validTruckPaint(message.paint) && !message.paint.every((color,i)=>color===lanPeer.paint?.[i])) {
        lanPeer.paint=message.paint
        paintLanTruck(lanPeer)
        inputChanged=true
      }
      if((message.repair && message.repair>=fullFrame && message.repair<=sentFrame) ||
         (careerMode && message.marketView!==marketRevision && lastInput-marketLast>500 && message.view===sentFrame)) {
        fullFrame=0
        sendLanState()
      }
    } else if(message.kind==='command' && lanRole==='host' && lanPeer) {
      doLanCommand(message)
    } else if(message.kind==='receipt' && lanRole==='guest') {
      showLanReceipt(message)
    } else if(message.kind==='peer-left' && (lanRole==='host' || lanPending==='host')) {
      lanConnected=false
      lanConnectionId=null
      lanWaitingState=null
      if(lanPeer) releaseLanPeer()
    } else if(message.kind==='state') {
      if(lanRole==='guest') applyLanWorld(message.state)
      else if(lanPending==='guest') lanWaitingState=message.state
    } else if(message.kind==='host-left' && lanRole==='guest') {
      closeLanGame()
      lanFeedback.textContent='L’hôte a fermé la session ou la connexion a été interrompue.'
    }
  })
}
