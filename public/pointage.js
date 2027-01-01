// Le serveur conserve les identités de la journée. Les clients ne reçoivent
// que les voyants et les données publiques du badge, jamais les identifiants.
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
  badgeSwipe.reset()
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
    if(walking.state?.resumeSeat && mayWork(0) && !badgeSwipe.active(0)) {keys.clear();walking.vacate()}
    if(lanRole==='host') lanEachPeer(i=>{
      if(walking.remoteAt(i)?.resumeSeat && mayWork(i) && !badgeSwipe.active(i)) walking.disconnect(i)
    })
  }
  if(lanRole==='host') notifyLanBusiness()
  updateClock()
  renderDeliveryHud()
  dirty=true
}
// Le geste est transitoire. Seul le contact accepté est écrit dans la carrière.
// Chaque poste peut présenter sa carte, indépendamment du délai de l'afficheur.
const badgeSwipe=(()=>{
  const duration=1.8,display=4,actions=new Map()
  let shown=null,left=0,focus=0,hold=0
  function reset() {
    actions.clear()
    shown=null
    left=focus=hold=0
  }
  function identity(slot) {
    const name=lanRole?lanLobby.players[slot]?.name:lanLobby.personalName()
    return {slot,name:name || 'Cariste '+(slot+1),outfit:uniforms.pack(uniforms.current(slot))}
  }
  function start(slot) {
    const error=clockError(slot)
    if(error) return error
    if(actions.has(slot)) return {ok:false,text:'Lecture en cours…'}
    const body=walking.remoteAt(slot)
    body.pace=body.speed=body.turn=0
    actions.set(slot,{card:identity(slot),body,id:punchId(slot),t:0})
    if(slot===lanSelf() && !serverOnly) walking.hud()
    dirty=true
    return {ok:true,text:'Lecture du badge…'}
  }
  function pose(slot) {
    const a=actions.get(slot)
    return a?{...a.card,t:a.t}:null
  }
  function align(p,slot,dt,age) {
    // Un pas vers le lecteur, avec le même balayage que la marche normale.
    const dx=depotPlan.timeClock.x-.355-p.x,dz=depotPlan.timeClock.z+.62-p.z
    const ratio=Math.min(1,dt/Math.max(.001,.58-age))
    const next=passages.move(p.x,p.z,dx*ratio,dz*ratio,slot)
    const distance=Math.hypot(next.x-p.x,next.z-p.z)
    p.speed=Math.min(2.4,distance/dt)
    p.steps+=distance/operatorStride(operatorRun(p.speed))
    p.x=next.x
    p.z=next.z
    const {x,z}=badgeArt.anchor
    const angle=Math.atan2(z-p.z,x-p.x)
    const aim=a=>Math.atan2(Math.sin(a),Math.cos(a))
    p.yaw=aim(p.yaw+ratio*aim(angle-p.yaw))
    p.face=aim(p.face+ratio*aim(angle-.224-p.face))
    p.pitch+=ratio*(-.30-p.pitch)
  }
  function step(dt) {
    if(dt<=0 || !actions.size && !shown && !focus && !hold) return
    dirty=true
    if(shown && (left-=dt)<=1e-8) shown=null
    const guest=lanRole==='guest',local=lanSelf()
    for(const [slot,a] of actions) {
      const p=walking.remoteAt(slot),before=a.t
      if(!guest && (!p || p!==a.body || a.id!==punchId(slot) || !(dutyRoster() & (1<<slot)) ||
         p.fall || p.board || p.seat || !depotPlan.nearClock(p))) {
        actions.delete(slot)
        if(p) p.speed=0
        continue
      }
      if(!guest && before*duration<.58) align(p,slot,dt,before*duration)
      a.t=Math.min(1,before+dt/duration)
      if(!guest && a.t*duration>=.58) p.speed=0
      if(!guest && before<.5 && a.t>=.5-1e-8) {
        a.t=Math.max(.5,a.t)
        const result=registerClock(slot)
        if(result.ok) {
          shown=a.card
          left=display-(a.t-.5)*duration
          playSharedSound('confirm',.63,depotPlan.timeClock)
        }
        if(!result.ok && !serverOnly && slot===local) walking.inform(result.text)
      }
      if(a.t>=1-1e-8) {
        actions.delete(slot)
        if(!guest && p.resumeSeat && mayWork(slot)) refreshAttendance()
        if(!serverOnly && slot===local && walking.active) walking.hud()
      }
    }
    const mine=actions.get(local)
    if(mine) {
      hold=1.2
      focus=clamp((mine.t*duration-.1)/.62,0,1)
    } else {
      const leaving=!walking.state || walking.mask() || walking.state.fall || walking.state.board
      hold=leaving?0:Math.max(0,hold-dt)
      if(!hold) focus=Math.max(0,focus-dt*(leaving?5:2.5))
    }
  }
  // Ni identifiant privé, ni image sur le réseau. Le studio de chaque client
  // reconstitue le même buste à partir des couleurs et vêtements du contact.
  function wire() {
    if(actions.size || shown) return {motions:Array.from(actions.keys(),pose),shown,left:shown?left:0}
  }
  const validCard=c=>c && Number.isInteger(c.slot) && c.slot>=0 && c.slot<4 &&
    typeof c.name==='string' && lanLobby.validName(c.name) && uniforms.valid(c.outfit)
  function valid(data) {
    return data===undefined || !!data && Array.isArray(data.motions) && data.motions.length<=4 &&
      data.motions.every((m,i,all)=>validCard(m) && Number.isFinite(m.t) && m.t>=0 && m.t<=1 &&
        all.findIndex(other=>other.slot===m.slot)===i) &&
      (data.shown===null?data.left===0:!!validCard(data.shown) &&
        Number.isFinite(data.left) && data.left>0 && data.left<=display)
  }
  function receive(data) {
    if(!data && !actions.size && !shown) return
    actions.clear()
    for(const card of data?.motions || []) actions.set(card.slot,{card,t:card.t})
    shown=data?.shown || null
    left=data?.left || 0
    dirty=true
  }
  // Le studio prépare le premier portrait hors du geste. L'équipement est
  // relu à la présentation pour prendre en compte un détour par le vestiaire.
  function warm() {
    if(serverOnly || !window.requestIdleCallback || !careerMode || mayWork()) return
    requestIdleCallback(()=>{
      if(front.hidden && careerMode && !mayWork() && !fittingRoom.open && !actions.size)
        badgeArt.prepare(identity(lanSelf()))
    })
  }
  return {start,pose,step,reset,wire,receive,valid,warm,active:slot=>actions.has(slot),
    view:slot=>slot===lanSelf()?focus*focus*(3-2*focus):0,
    confirmation:()=>shown,get moving(){return actions.size>0}}
})()
function clockError(slot) {
  const p=walking.remoteAt(slot),id=punchId(slot)
  if(lanRole==='guest' || !id || !(dutyRoster() & (1<<slot)) || !careerMode || !front.hidden ||
      shift.elapsed===closing || !depotPlan.nearClock(p) || p.board || p.seat || p.fall)
    return {ok:false,text:'Approchez de la pointeuse du garage sud.'}
  if(dailyPunches.has(id)) return {ok:false,text:'Déjà pointé pour cette journée.'}
}
function registerClock(slot) {
  const error=clockError(slot)
  if(error) return error
  dailyPunches.add(punchId(slot))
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
  const result=badgeSwipe.start(0)
  if(result.ok && lanRole==='host') sendLanState()
  if(!result.ok) walking.inform(result.text)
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
  const info=status.mine?'En attente de '+waiting.join(', '):badgeSwipe.active(lanSelf())?'Lecture du badge…':near?'E · Pointer pour commencer':'Garage sud · Porte piétonne'
  const a=card.querySelector('strong'),b=card.querySelector('span')
  if(a.textContent!==title) a.textContent=title
  if(b.textContent!==info) b.textContent=info
  card.classList.toggle('ready',status.mine)
}
