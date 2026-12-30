// Une seule fiche pour les deux chariots. L’hôte conserve le point de
// branchement pour distinguer une tentative de départ d’un mouvement réel.
const recharge=(()=>{
  const rate=3.4,reach=1.28,length=6
  const free=()=>({state:'free',guest:false})
  let socket=free()
  const local=()=>drivingGuestTruck || lanRole==='guest'
  const truckOf=guest=>guest===local()?{x,z,heading,energy:shift.energy,velocity,omega,truckPose}:lanOther
  const missing=()=>socket.missing || !!(socket.owner && (socket.owner!==lanGuestId || !lanOther))
  const phase=(guest=local())=>socket.guest===guest && !missing()?socket.state:'free'
  const held=guest=>phase(guest)==='held'
  // Même ancrage local pour la trappe, la fiche, le câble et l'action à pied.
  // Sur un châssis court, la prise suit l’essieu près du poste de conduite.
  const ports=new Map()
  function port(guest=local()) {
    const v=yard.runningGear(yard.current(guest))
    if(!ports.has(v)) ports.set(v,{x:Math.max(-.858,v.rear+.322),y:.93,z:.01-v.half,back:v.rear})
    return ports.get(v)
  }
  function target(id,guest=local()) {
    if(id==='plug-take' || id==='plug-return') return {x:sideWall-.78,y:1.08,z:chargeZ-.57,yaw:0}
    const t=truckOf(guest)
    if(!t) return null
    const c=Math.cos(t.heading),s=Math.sin(t.heading),a=port(guest)
    return {x:t.x+a.x*c-a.z*s,y:a.y,z:t.z+a.x*s+a.z*c,yaw:t.heading+Math.PI/2}
  }
  function status() {
    const {state,guest}=socket
    const t=state==='connected' && truckOf(guest)
    const capacity=batteryCapacity(guest)
    const energy=t?clamp(t.energy,0,capacity):0
    return {state,guest,percent:energy===capacity?100:Math.min(99,Math.round(100*energy/capacity)),
      seconds:t?Math.ceil((capacity-energy)/rate):0,outage:state!=='broken' && !!activeEvent('outage')}
  }
  function hint() {
    if(!batteryActive()) return ''
    if(onCharger(x,z) && !velocity && !omega) {
      if(socket.state==='broken') return careerMode?'Borne en erreur · Réparation demain.':'Borne en erreur · Relancez l’essai.'
      if(socket.state!=='free') return 'Borne occupée.'
      if(cargo || lift || fork.carry) return 'Déposez la charge et baissez les fourches pour descendre.'
      return 'Recharge · X pour descendre. Mains libres, clic droit sur la fiche puis sur la prise arrière gauche.'
    }
    return batteryEmpty() && socket.state!=='broken'?'Batterie vide · Rejoignez la zone RECHARGE en marche lente.':''
  }
  const inRange=(px,pz,margin=0)=>Math.hypot(px-sideWall+.68,pz-chargeZ+.51)<=length-margin
  function actions(p,guest=false) {
    if(yard.spec(yard.current(guest)).fuel || !batteryActive() || !p || p.board || p.seat || p.fall || jack.held(guest)) return []
    const result=[]
    function offer(id,label,hint,disabled) {
      const t=target(id,guest)
      if(!t || Math.hypot(t.x-p.x,t.z-p.z)>reach ||
        (t.x-p.x)*Math.cos(t.yaw)+(t.z-p.z)*Math.sin(t.yaw)<-.03) return
      // Check the handle outside the casing, not the contacts inside the socket.
      if(!passages.accessible(p,{x:t.x-.18*Math.cos(t.yaw),z:t.z-.18*Math.sin(t.yaw)},guest)) return
      result.push({id,label,hint,x:t.x,z:t.z,seconds:.65,disabled})
    }
    const mine=phase(guest)
    if(mine==='held') {
      const t=truckOf(guest)
      if(t) {
        const ready=onCharger(t.x,t.z) && !t.truckPose && !t.velocity && !t.omega
        offer('plug-connect','Brancher le chariot','Prise arrière gauche',ready?null:'Garez le chariot sur la zone RECHARGE.')
      }
      offer('plug-return','Raccrocher la fiche','Support latéral de la borne')
    } else if(mine==='connected') {
      offer('plug-disconnect','Débrancher le chariot','Rapportez la fiche à la borne.')
    } else {
      const fault=socket.state==='broken'
      const reason=fault?(careerMode?'Câble arraché · Réparation demain.':'Câble arraché · Relancez l’essai.'):
        socket.state!=='free'?'La borne est déjà utilisée.':null
      offer('plug-take','Prendre la fiche','Branchez-la au-dessus de la roue arrière gauche.',reason)
      if(mine==='broken') offer('plug-disconnect','Fiche coincée','',reason)
    }
    return result
  }
  function perform(id,p,guest=false) {
    if(!actions(p,guest).some(a=>a.id===id && !a.disabled)) return false
    const t=truckOf(guest)
    if(id==='plug-connect') {
      socket={state:'connected',guest,x:t.x,z:t.z,heading:t.heading}
      return 'Fiche branchée · Débranchez avant de repartir.'
    }
    if(id==='plug-return') {
      socket=free()
      return 'Fiche rangée.'
    }
    socket={state:'held',guest}
    return id==='plug-take'?'Branchez la fiche au-dessus de la roue arrière gauche.':'Raccrochez la fiche sur le côté de la borne.'
  }
  function drop(guest) {
    if(held(guest)) socket=free()
  }
  function disconnect(guest) {
    if(socket.guest===guest && socket.state!=='broken') socket=free()
  }
  function burst(guest) {
    effects.play('arc',.85,target('plug-connect',guest))
    chargeVisual.burst(guest)
    dirty=true
  }
  function step() {
    if(socket.state!=='connected') return
    const {guest}=socket,t=truckOf(guest)
    if(!t) return
    // Rotation sur place comprise, même à batterie pleine. Une roue qui
    // patine contre un obstacle ne suffit pas à arracher le câble.
    const turn=Math.abs(Math.sin((t.heading-socket.heading)/2))*2
    if(!t.truckPose && Math.hypot(t.x-socket.x,t.z-socket.z)<.10 && turn<.10) return
    socket={state:'broken',guest,...(guest && lanGuestId?{owner:lanGuestId}:{})}
    burst(guest)
    nextSave=0
  }
  function reset() {
    socket=free()
    chargeVisual.reset()
  }
  function wire() {
    return {state:socket.state,guest:socket.guest,...(missing()?{missing:true}:{})}
  }
  function valid(data) {
    return !!data && typeof data.guest==='boolean' && ['free','held','connected','broken'].includes(data.state) &&
      (data.state!=='free' || !data.guest) &&
      (data.missing===undefined || data.missing===true && data.state==='broken' && data.guest)
  }
  function sync(data) {
    const torn=data.state==='broken' && !data.missing && phase(data.guest)==='connected'
    socket={state:data.state,guest:data.guest,missing:data.missing}
    if(torn) burst(data.guest)
  }
  function save() {
    return socket.state==='free'?undefined:{...socket}
  }
  function validSave(s) {
    const v=s.recharge
    if(v===undefined) return true
    if(!valid(v) || v.missing || v.guest && !s.fleet || v.owner!==undefined &&
      !(v.guest && v.state==='broken' && validPlayerId(v.owner))) return false
    const t=v.guest?s.fleet.guest:s
    if(v.state==='held') {
      const p=t?.pedestrian
      return !!p && (!p.tool || p.tool==='hands') && inRange(p.x,p.z)
    }
    return v.state!=='connected' || !!t && [v.x,v.z,v.heading].every(Number.isFinite) &&
      onCharger(v.x,v.z) && Math.hypot(t.x-v.x,t.z-v.z)<.11 && Math.abs(Math.sin((t.heading-v.heading)/2))<.055
  }
  function restore(data) {
    socket=data?{...data}:free()
  }
  function practice() {
    trialBattery=charger.visible=true
    x=chargeX-.45;z=chargeZ-.5;heading=Math.PI/2
    shift.energy=.32*batteryCapacity()
    return {x:sideWall-1.42,z:chargeZ-.57,yaw:0}
  }
  return {rate,phase,status,target,port,held,inRange,hint,actions,perform,drop,disconnect,step,reset,
    wire,valid,sync,save,validSave,restore,practice}
})()
