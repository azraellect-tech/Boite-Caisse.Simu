// Le serveur conserve les identités de la journée. Les clients ne reçoivent
// que les quatre voyants, pour ne jamais confondre un profil avec son siège.
let dailyPunches=new Set()
function punchId(i) {
  return !lanRole?'solo':i===0 && !serverOnly?lanHostId:lanLobby.ids[i]
}
function dutyRoster() {
  if(!lanRole) return 1
  let mask=0
  for(let i=0;i<4;i++) if(lanLobby.players[i]?.ready) mask|=1<<i
  return mask
}
function clockedMask() {
  if(lanRole==='guest') return shift.clockMask || 0
  if(!lanRole) return dailyPunches.has('solo')?1:0
  let mask=0
  for(let i=0;i<4;i++) if(dailyPunches.has(punchId(i))) mask|=1<<i
  return mask
}
function mayWork(i=lanSelf()) {
  // Les anciennes carrières déjà en cours restent ouvertes jusqu'au bilan.
  return !careerMode || shift.onDuty===undefined || shift.elapsed===closing ||
    (shift.onDuty && !!(clockedMask() & (1<<i)))
}
function clockInStatus() {
  if(!careerMode) return {active:true}
  const roster=dutyRoster(),mask=clockedMask()
  let count=0,total=0
  for(let i=0;i<4;i++) if(roster & (1<<i)) {
    total++
    if(mask & (1<<i)) count++
  }
  return {day:shift.day,active:mayWork(),mine:!!(mask & (1<<lanSelf())),count,total}
}
function attendanceSave() {
  if(shift.onDuty===undefined) return {}
  return {attendance:{day:shift.day,profiles:[...dailyPunches]}}
}
function validAttendance(s) {
  const {onDuty,day,elapsed}=s.shift
  const riders=[s.pedestrian,s.fleet?.guest?.pedestrian,...(Array.isArray(s.fleet?.extra)?
    s.fleet.extra.map(entry=>entry?.guest?.pedestrian):[])]
  if(riders.some(p=>p?.resumeSeat!==undefined && (p.resumeSeat!==true || onDuty!==false))) return false
  if(onDuty===undefined) return s.attendance===undefined
  if(typeof onDuty!=='boolean' || !onDuty && elapsed!==0) return false
  const ids=s.attendance?.profiles
  return s.attendance?.day===day && Array.isArray(ids) && new Set(ids).size===ids.length &&
    ids.every(id=>s.fleet?validPlayerId(id):id==='solo') &&
    (!onDuty || ids.length>0)
}
function prepareAttendance(save) {
  const saved=save?.attendance
  const sameDay=saved?.day===shift.day && Array.isArray(saved.profiles)
  dailyPunches=new Set(sameDay?saved.profiles.filter(id=>typeof id==='string'):[])
  if(!careerMode || lanRole==='guest' || shift.onDuty===undefined) return
  if(save && !shift.onDuty) {
    // Les engins restent à leur place, charge comprise. Un départ en cabine
    // impossible à pied reprend le poste de conduite une fois le service ouvert.
    const arrival=guest=>{
      const t=guest?lanPeer:readLanTruck()
      const i=lanSlot(guest)
      if(!t || serverOnly && !lanLobby.players[i]?.ready) return
      if(sameDay && walking.remoteAt(i)) return
      floorWork.release(guest)
      const seated=!walking.remoteAt(i) || walking.remoteAt(i).resumeSeat
      if(guest) t.velocity=t.omega=t.liftSpeed=0
      else velocity=omega=liftSpeed=0
      walking.arrive(guest)
      const p=walking.remoteAt(i)
      if(p && seated && (t.cargo || t.load || t.lift || t.base || t.carry || t.truckPose ||
        t.carryingTruck || yard.current(guest)==='retract' && yard.out ||
        yard.current(guest)==='tracteur' && yard.coupled ||
        shapes(rect(t.x,t.z,t.heading),null,t.sideShift,t.mastTilt,t.lift,yard.current(guest)).all.some(semi.enters) ||
        !passages.exit(guest))) p.resumeSeat=true
    }
    arrival(false)
    if(lanRole==='host') lanEachPeer(()=>{if(lanPeer) arrival(true)})
  }
}
function refreshAttendance() {
  if(!careerMode || lanRole==='guest' || !front.hidden || shift.elapsed===closing) return
  const roster=dutyRoster()
  if(shift.onDuty===false && roster && (roster & clockedMask())===roster) {
    shift.onDuty=true
    last=performance.now()
    playSharedSound('order',.68)
  }
  if(shift.onDuty) {
    if(walking.state?.resumeSeat && mayWork(0)) {keys.clear();walking.vacate()}
    if(lanRole==='host') lanEachPeer(i=>{
      if(walking.remoteAt(i)?.resumeSeat && mayWork(i)) walking.disconnect(i)
    })
  }
  if(lanRole==='host') notifyLanBusiness()
  updateClock()
  renderDeliveryHud()
  dirty=true
}
function registerClock(slot) {
  const p=walking.remoteAt(slot),id=punchId(slot)
  if(!id || !(dutyRoster() & (1<<slot)) || !careerMode || !front.hidden ||
      shift.elapsed===closing || !depotPlan.nearClock(p) || p.board || p.seat || p.fall)
    return {ok:false,text:'Approchez de la pointeuse du garage sud.'}
  if(dailyPunches.has(id)) return {ok:false,text:'Déjà pointé pour cette journée.'}
  dailyPunches.add(id)
  refreshAttendance()
  update()
  saveCareer()
  return {ok:true,text:shift.onDuty?'Pointage validé · Bonne journée !':'Pointage validé · En attente de l’équipe.'}
}
function pressClock() {
  const status=clockInStatus()
  if(status.active || status.mine) return
  if(!depotPlan.nearClock(walking.state)) return walking.inform('Pointeuse · Porte piétonne du garage sud')
  if(lanRole==='guest') return requestLanOrder({action:'clock'})
  const result=registerClock(0)
  if(result.ok) {
    effects.play('confirm',.63)
    if(lanRole==='host') sendLanState()
  }
  walking.inform(result.text)
}
const shiftHints=document.querySelectorAll('#orders-hint,#delivery-hint,#foot-controls [data-career]')
function attendanceHud() {
  const status=clockInStatus(),hidden=!careerMode || !status.active
  const card=document.getElementById('time-clock-card')
  if(card.hidden!==status.active) card.hidden=status.active
  if(ordersToggle.hidden!==hidden) ordersToggle.hidden=hidden
  for(const node of shiftHints)
    if(node.hidden!==hidden) node.hidden=hidden
  if(status.active) return
  const near=depotPlan.nearClock(walking.state)
  const waiting=lanLobby.players.filter((p,i)=>p?.ready && !(clockedMask() & (1<<i))).map(p=>p.name)
  const title=(status.mine?'Pointé':'Pointage')+' · '+status.count+'/'+status.total
  const info=status.mine?'En attente de '+waiting.join(', '):near?'E · Pointer pour commencer':'Garage sud · Porte piétonne'
  const a=card.querySelector('strong'),b=card.querySelector('span')
  if(a.textContent!==title) a.textContent=title
  if(b.textContent!==info) b.textContent=info
  card.classList.toggle('ready',status.mine)
}
