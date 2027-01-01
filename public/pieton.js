// The same two bodies are used in solo, at the host and in the guest's
// interpolated scene. Only the authoritative simulation moves them.
const walking=(()=>{
  const camera=new THREE.PerspectiveCamera(58,1,.04,195)
  camera.layers.enable(1)
  const notice=document.querySelector('#walk-notice'),meter=document.querySelector('#walk-meter')
  const arrow=meter.querySelector('svg'),distance=meter.querySelector('strong'),destination=meter.querySelector('small')
  const help=document.querySelector('#driver-help')
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  const followPitch=-.21,reach=3.25
  const figures=[]
  let state=null,timer,back=reach,settle=0
  let lastReply=0,shoulder=0
  const bodies=Array(4).fill(null),masks=Array(4).fill(0),gazes=[],replies=[]
  const guestHere=()=>lanRole==='guest'
  const remoteAt=i=>i===lanSelf()?state:bodies[i]
  const gazeAt=i=>i===lanSelf()?gaze():gazes[i]
  const other=guest=>lanSlot(guest)===lanSelf()?remoteAt(lanRemoteSlot()):state
  function syncRemote(i,truck) {
    bodies[i]=truck?.pedestrian||null
    gazes[i]=truck?.gaze||null
  }
  // Le modèle validé au vestiaire appartient au cariste, même si on
  // l’écoute depuis l’autre poste. Une ancienne tenue utilise le modèle 0.
  const voices=[
    {effort:'jackEffort',puff:'jackPuff',breath:'pant'},
    {effort:'jackEffortF',puff:'jackPuffF',breath:'pantF'}
  ]
  const voice=guest=>voices[uniforms.current(guest).body]
  // Le cycle de marche est déjà interpolé en LAN. Un demi-cycle correspond
  // à un appui, même en vue subjective, sans envoyer de message par pas.
  const gait=[]
  function sound(channels,dt) {
    for(let i=0;i<4;i++) {
      const p=remoteAt(i)
      if(!p || p.fall || p.board || p.seat) {
        gait[i]=null
        continue
      }
      const guest=i
      const run=floorWork.motion(guest)
      const film=run?.id.startsWith('wrap-')?run:null
      if(!gait[i] || p.steps<gait[i].steps || p.steps-gait[i].steps>1)
        gait[i]={steps:p.steps,seconds:0,breath:0,film:null,tension:0}
      const g=gait[i],travel=p.steps-g.steps,fast=p.speed>2.2
      const point=i===lanSelf()?null:p,level=point ? .78 : 1
      const step=Math.floor(2*p.steps)
      if(p.speed>.1 && step>Math.floor(2*g.steps)) {
        const take=fast?'run'+(step%6):'walk'+(step%4)
        effects.play(take,(fast ? .35 : .27)*level*Math.min(1,p.speed/1.35),point)
      }
      // Retrouver la durée réellement courue à partir de la foulée physique.
      // Un paquet répété ou Maj contre un mur ne font pas avancer le compteur.
      if(fast) g.seconds+=travel*operatorStride(operatorRun(p.speed))/p.speed
      else g.seconds=0
      if(g.seconds>10+1e-6) g.breath=Math.min(1,.52+(g.seconds-10)*.24)
      else g.breath=Math.max(0,g.breath-dt*.42)
      if(g.breath>0) {
        // Inclure la prise dans la clé pour que le mixeur referme l’ancienne
        // boucle si le joueur change de modèle pendant la récupération.
        const take=voice(guest).breath
        channels.push([take+i,take,.22*level*g.breath,.90+.12*g.breath,point])
      }
      // Seul le déplacement autour de la charge déroule la bobine. Garder
      // le frottement entre deux paquets distants, sans l'entretenir à l'arrêt.
      if(!film || !p.speed) g.tension=0
      else if(film.id===g.film && Math.abs(film.progress-g.progress)>1e-6)
        g.tension=guestHere() ? .11 : .036
      else g.tension=Math.max(0,g.tension-dt)
      if(g.tension>0) {
        const rate=Math.min(1,p.speed/2.5)
        channels.push(['stretch'+i,'stretch',(.12+.13*rate)*level,.77+.38*rate,point])
      }
      g.steps=p.steps
      g.film=film?.id
      g.progress=film?.progress
    }
  }
  const fallDuration=4.2
  // Only the host computes impulses and the landing spot. The other
  // machine animates the joints from the same clock, force and handedness.
  function knock(guest,dx,dz,speed,origin,source=null) {
    const p=remoteAt(lanSlot(guest))
    if(!p || p.fall || p.board || p.seat || guestHere()) return
    const angle=Math.atan2(dz,dx),force=clamp(speed/4.5,0,1)
    let side=(p.z-origin.z)*Math.cos(angle)-(p.x-origin.x)*Math.sin(angle)<0?-1:1
    const range=1.35+1.85*force
    floorWork.release(guest)
    recharge.drop(guest)
    // Near a closed end, deflect the fall along the wall. Reserve space
    // for the outstretched body beyond the centre of the landing.
    let heading=angle,best=-Infinity
    const offset=source?.24:.58
    for(const delta of [side*offset,-side*offset,side*1.14,-side*1.14,side*1.73,-side*1.73]) {
      const a=angle+delta,c=Math.cos(a),s=Math.sin(a)
      const hit=passages.throwStep(p,c*(range+.85),s*(range+.85),guest,source)
      const free=(hit.x-p.x)*c+(hit.z-p.z)*s
      const score=free-.38*Math.abs(delta)
      if(score>best) {best=score;heading=a}
      if(free>range+.83) break
    }
    side=heading<angle?-1:1
    if(guest) masks[lanSlot(guest)]=0
    else {
      keys.clear()
      inform('')
    }
    p.speed=p.pace=p.turn=0
    p.face=wrap(heading)
    p.fall={t:0,side,force,source,dx:Math.cos(heading)*range,dz:Math.sin(heading)*range}
    playSharedSound('pain',.94,p)
    if(lanPeer) inputChanged=true
    dirty=true
  }
  function palletHit(q,oldX,oldZ,dt,oldAngle=q.a) {
    if((!state && !bodies.some(Boolean)) || guestHere() || !(dt>0)) return
    const dx=q.x-oldX,dz=q.z-oldZ
    if(!dx && !dz && oldAngle===q.a) return
    const before=footprint({x:oldX,z:oldZ,a:oldAngle,special:q.special})
    for(const guest of passages.hitPallet(footprint(q),before,q.tier)) {
      const speed=Math.hypot(dx,dz)/dt
      // Automatic conveyors are outside the driver's control.
      if(!q.inbound && !q.outbound && (q.pushed || q.vx || q.vz)) markImpact(q,speed)
      knock(guest,dx,dz,speed,before,q.id)
    }
  }
  function truckHit(parts,previous,dt,vehicle=null,old=null) {
    if((!state && !bodies.some(Boolean)) || guestHere() || !(dt>0)) return
    const a=previous.chassis,b=parts.chassis
    const da=wrap(b.a-a.a),c=Math.cos(da),s=Math.sin(da)
    if(a.x===b.x && a.z===b.z && !da) return
    const loadContacts=[]
    for(const guest of passages.hitTruck(parts,previous,vehicle,old,loadContacts)) {
      // Tangential speed at the pedestrian includes the swing of the forks
      // and the counterweight, even when the axle is stationary.
      const p=remoteAt(lanSlot(guest)),u=p.x-a.x,v=p.z-a.z
      const dx=b.x-a.x+u*(c-1)-v*s,dz=b.z-a.z+v*(c-1)+u*s
      const speed=Math.hypot(dx,dz)/dt
      if(loadContacts.includes(guest)) markImpact(vehicle?vehicle.cargo:cargo,speed)
      knock(guest,dx,dz,speed,a)
    }
  }
  function getUp(p,guest,dt) {
    const f=p.fall,prev=f.t
    f.t=Math.min(fallDuration,f.t+dt)
    // Strong initial push, then a short slide after the body hits the floor.
    const glide=t=>1-Math.max(0,1-t/1.3)**2
    if(prev<1.3) {
      const k=glide(f.t)-glide(prev)
      const next=passages.throwStep(p,k*f.dx,k*f.dz,guest,f.source)
      p.x=next.x
      p.z=next.z
    }
    // A forklift may park on top of the player. Slide out before rising,
    // then recheck in case the machine moved during the kneeling pose.
    if(prev<1.3 && f.t>=1.3 || prev<2.45 && f.t>=2.45)
      f.safe=passages.recovery(p.x,p.z,guest)
    if(f.safe) {
      const k=clamp(dt/Math.max(dt,2.7-prev),0,1)
      p.x+=(f.safe.x-p.x)*k
      p.z+=(f.safe.z-p.z)*k
    }
    if(f.t<fallDuration) return
    if(!passages.free(p.x,p.z,guest)) {
      // Last resort when both the impact site and the cab doors have
      // become surrounded by stock: find clear floor in the main aisle.
      let point=passages.recovery(p.x,p.z,guest) || passages.exit(guest)
      for(let z=warehouseSouth()-1;!point && z>north;z-=2)
        point=passages.recovery(aisleX,z,guest) || passages.recovery(-aisleX,z,guest)
      if(!point) return
      p.x=point.x
      p.z=point.z
    }
    p.fall=null
    if(lanPeer) inputChanged=true
    if(!guest) viewLabel()
    dirty=true
  }
  function inform(text) {
    clearTimeout(timer)
    notice.hidden=!text
    notice.textContent=text
    if(text) timer=setTimeout(()=>{notice.hidden=true},3200)
  }
  function hide(figure) {
    if(!figure) return
    figure.model.visible=false
    for(const patch of figure.shadows) patch.visible=false
  }
  function disconnect(i=lanRemoteSlot()) {
    gait[i]=null
    hide(figures[i])
    bodies[i]=gazes[i]=replies[i]=null
    masks[i]=0
    if(!i) lastReply=0
  }
  function reset() {
    for(let i=0;i<4;i++) disconnect(i)
    if(state) operatorHands(camera,false,guestHere(),null)
    state=null
    document.body.classList.remove('on-foot')
    settle=0
    back=reach
    inform('')
  }
  function local(next) {
    gait[lanSelf()]=null
    shoulder=0
    wide=next?0:state.view
    state=next
    document.body.classList.toggle('on-foot',!!next)
    keys.clear()
    back=reach
    settle=.7
    inform('')
    setInspection(false)
    resetDriver()
    resetPlacementView(wide===1)
    viewLabel()
    dirty=true
  }
  function sideAt(p,t) {
    return (p.z-t.z)*Math.cos(t.heading)-(p.x-t.x)*Math.sin(t.heading)<0?-1:1
  }
  function land(point,t,view) {
    const side=sideAt(point,t),first=view===driverView
    return {x:point.x,z:point.z,yaw:wrap(t.heading-side*.22),face:wrap(t.heading),pitch:first?0:followPitch,
      first,view,side,seat:1,board:false,speed:0,pace:0,steps:0,turn:0}
  }
  function change(guest,view) {
    if(badgeSwipe.active(lanSlot(guest))) return 'Rangez votre badge.'
    if(!mayWork(lanSlot(guest))) return 'Pointage requis au garage sud.'
    if(recharge.fueling(guest)) return 'Raccrochez le pistolet à la pompe avant de remonter.'
    if(recharge.held(guest)) return 'Branchez ou rangez la fiche avant de remonter.'
    if(jack.held(guest)) return 'Rangez le transpalette avec E avant de remonter.'
    if(floorWork.motion(guest)) return 'Terminez le geste en cours avant de remonter.'
    const p=remoteAt(lanSlot(guest)),t=guest?lanPeer:readLanTruck()
    if(p) {
      if(p.seat || p.board || p.fall) return ''
      const denied=yard.switchSeat(p,t,guest)
      if(denied) return denied
      if(!passages.canBoard(p.x,p.z,guest)) return 'Rapprochez-vous d’un côté libre de votre cabine.'
      Object.assign(p,{board:true,first:false,side:sideAt(p,t),yaw:wrap(t.heading),pitch:followPitch,speed:0,turn:0})
    } else {
      if(Math.abs(t.velocity)+Math.abs(t.omega)>.001 || t.truckPose || t.carryingTruck ||
        (lanPeer && (lanPhysics.busy() || tandem.active))) return 'Immobilisez le chariot avant de descendre.'
      if(yard.current(guest)==='retract' && yard.out) return 'Rentrez le mât avec M avant de descendre.'
      if(yard.current(guest)==='tracteur' && yard.coupled) return 'Dételez avec Espace avant de descendre.'
      if(t.cargo) return 'Déposez la charge avant de descendre.'
      if(t.carry || t.base || t.lift || t.liftSpeed) return 'Posez les fourches au sol en mode Déposer.'
      if(shapes(rect(t.x,t.z,t.heading),null,t.sideShift,t.mastTilt,t.lift,yard.current(guest)).all.some(semi.enters))
        return 'Sortez complètement le chariot de la semi.'
      const point=passages.exit(guest)
      if(!point) return 'Les deux côtés de la cabine sont bloqués. Garez-vous un peu plus loin.'
      const next=land(point,t,view)
      if(guest) {
        t.velocity=t.omega=0
        bodies[lanRemoteSlot()]=next
      } else {
        velocity=omega=0
        local(next)
      }
    }
    if(guest) masks[lanSlot(guest)]=0
    else {
      keys.clear()
      inform('')
      viewLabel()
    }
    return ''
  }
  function toggle() {
    if(benchmarkScene || state?.seat || state?.board || state?.fall) return
    if(guestHere()) {
      if(receivedWorld()) sendLanInput(state?'board':'exit')
      return
    }
    const reason=change(false,wide)
    if(reason) return inform(reason)
    update()
    saveCareer()
    if(lanPeer) inputChanged=true
  }
  // Old saves contain the original seven fields only. Always resume on
  // firm ground, even when the last save happened halfway up a step.
  function save(p=state) {
    if(!p) return
    const {x,z,yaw,face,pitch,first,view,tool}=p
    return {x,z,yaw,face,pitch,first,view,tool,...(p.resumeSeat?{resumeSeat:true}:{})}
  }
  function valid(s) {
    const p=s.pedestrian
    return !!p && !s.velocity && !s.omega && !s.liftSpeed &&
      (p.resumeSeat===true || (!s.cargo && !s.load && !s.truckPose && !s.carryingTruck &&
        !s.carry && !s.base && !s.lift)) &&
      [p.x,p.z,p.yaw,p.face,p.pitch].every(Number.isFinite) && typeof p.first==='boolean' &&
      (p.tool===undefined || floorWork.tools.includes(p.tool)) &&
      [0,1,3].includes(p.view) && Math.abs(p.yaw)<=Math.PI && Math.abs(p.face)<=Math.PI &&
      p.pitch>=-1.24 && p.pitch<=1.24
  }
  function restore(p,guest=false) {
    const t=guest?lanPeer:readLanTruck()
    const clear=passages.free(p.x,p.z,guest)
    const point=clear?p:passages.exit(guest)
    if(point) {
      const next=land(point,t,p.view)
      next.seat=0
      if(clear) Object.assign(next,save(p))
      if(jack.held(guest)) next.tool='jack'
      if(guest) bodies[lanRemoteSlot()]=next
      else local(next)
    } else if(!guest) wide=p.view
  }
  function arrive(guest=false) {
    const start=staffHall.arrival(guest)
    if(start) restore(start,guest)
  }
  function look(dx,dy) {
    if(state.board || state.fall || badgeSwipe.active(lanSelf())) return
    if(!floorWork.tucking(guestHere())) state.yaw=wrap(state.yaw+dx)
    state.pitch=clamp(state.pitch-dy,-1.24,1.24)
    settle=.7
    dirty=true
  }
  function centre() {
    if(state.fall || badgeSwipe.active(lanSelf())) return
    state.pitch=state.first?0:followPitch
    settle=.7
    dirty=true
  }
  const motion=['z','q','s','d','shift','arrowleft','arrowright']
  const symbol=e=>e.key.startsWith('Arrow')?e.key.toLowerCase():key(e)
  function keyDown(e) {
    const k=symbol(e)
    if(!motion.includes(k) && !['v','c',' ','arrowup','arrowdown'].includes(k)) return
    e.preventDefault()
    if(e.repeat || state.board || state.fall || badgeSwipe.active(lanSelf()) && !motion.includes(k)) return
    if(motion.includes(k)) keys.add('walk:'+k)
    if(k==='v' && !state.seat) {
      state.first=!state.first
      viewLabel()
      centre()
    }
    if(k==='c') centre()
  }
  function keyUp(e) {keys.delete('walk:'+symbol(e))}
  function mask() {
    let code=0
    if(state && !state.fall) for(let i=0;i<5;i++) if(keys.has('walk:'+motion[i])) code|=1<<i
    return code
  }
  function aim(dt) {
    const turn=Number(keys.has('walk:arrowright'))-Number(keys.has('walk:arrowleft'))
    if(turn) look(turn*2.15*dt,0)
    back=Math.min(reach,back+5*dt)
    shoulder=approach(shoulder,floorWork.close?1:0,dt*3.4)
  }
  function stride(p,distance,dt) {
    p.speed=distance/dt
    // Count complete and fractional strides before interpolation. A camera
    // change or a dropped frame must never swap the leading foot.
    p.steps+=distance/operatorStride(operatorRun(p.speed))
  }
  function advance(p,code,dt,guest) {
    if(p.fall) return getUp(p,guest,dt)
    if(badgeSwipe.active(lanSlot(guest))) return
    if(floorWork.tucking(guest)) {
      p.speed=p.pace=p.turn=0
      p.face=p.yaw=floorWork.motion(guest).face
      return
    }
    if(jack.held(guest) && jack.advance(p,code,dt,guest)) return
    // Approach the actual step before reaching for the posts. If a
    // partner walks into the gap, leave the player standing outside.
    if(p.board && !p.seat) {
      const door=passages.boardingPoint(p.x,p.z,guest)
      if(!door) {
        p.board=false
        p.speed=0
        return
      }
      const dx=door.x-p.x,dz=door.z-p.z,gap=Math.hypot(dx,dz)
      if(gap>.001) {
        const distance=Math.min(gap,dt*1.52)
        p.x+=dx*distance/gap
        p.z+=dz*distance/gap
        stride(p,distance,dt)
        return
      }
      p.speed=0
    }
    if(p.board || p.seat) {
      p.seat=approach(p.seat,p.board?1:0,dt/1.05)
      settle=.55
      if(p.board && p.seat===1) {
        if(guest) {bodies[lanRemoteSlot()]=null;masks[lanRemoteSlot()]=0}
        else local(null)
        saveCareer()
      }
      return
    }
    const forward=(code&1)-((code>>2)&1),side=((code>>3)&1)-((code>>1)&1)
    const length=Math.hypot(forward,side)
    p.pace=approach(p.pace,length?(code&16?3.15:1.62):0,dt*12)
    p.speed=0
    const action=floorWork.motion(guest)
    let facing=p.face
    if(length) {
      const a=p.yaw+Math.atan2(side,forward),d=p.pace*dt
      const next=passages.move(p.x,p.z,d*Math.cos(a),d*Math.sin(a),guest)
      if(recharge.held(guest) && !recharge.inRange(next.x,next.z,0,guest)) {
        next.x=p.x
        next.z=p.z
      }
      const moved=Math.hypot(next.x-p.x,next.z-p.z)
      stride(p,moved,dt)
      p.x=next.x
      p.z=next.z
      // Side-step around the load without pointing the film roll away.
      facing=action?.id.startsWith('wrap-')?action.face:a
    } else if(action) facing=action.face
    else if(Math.abs(wrap(p.yaw-p.face))>1.18) facing=p.yaw
    const delta=clamp(wrap(facing-p.face),-9*dt,9*dt)
    p.face=wrap(p.face+delta)
    p.turn=approach(p.turn,delta/dt,dt*38)
  }
  function step(dt) {
    if(state) {
      aim(dt)
      advance(state,mask(),dt,false)
    }
    if(lanRole==='host') for(let i=1;i<bodies.length;i++)
      if(bodies[i] && lanTruckAt(i)) lanWithPeer(i,()=>advance(bodies[i],masks[i],dt,true))
    settle=state && keys.size || masks.some(Boolean) ? .7 : Math.max(0,settle-dt)
  }
  const moving=p=>p && (p.fall || p.board || p.seat || p.pace || p.turn)
  function guestStep(dt) {
    if(!state) return
    if(keys.size || settle>0) {
      aim(dt)
      settle=Math.max(0,settle-dt)
      dirty=true
    }
  }

  // LAN inputs carry intent and gaze only. There are no guest coordinates
  // or guest-supplied time deltas in the host's movement solver.
  function gaze() {
    if(state || wide!==driverView || !head.yaw && !head.pitch) return
    return [Math.round(head.yaw*100)/100,Math.round(head.pitch*100)/100]
  }
  function input(request) {
    if(!state && !request && !gaze()) return
    return {request,mask:mask(),foot:!!state,first:!!state?.first,view:state?.view??wide,
      tool:state?state.tool || 'hands':undefined,
      yaw:state?.yaw??head.yaw,pitch:state?.pitch??head.pitch}
  }
  // Sur serveur dédié la place 0 applique les mêmes intentions, sans
  // souris ni coordonnées fournies par le client dans la simulation.
  function pilot(data) {
    if(badgeSwipe.active(0)) return
    if(data?.request && (data.request==='board')===!!state) {
      const reason=change(false,data.view)
      replies[0]={id:(replies[0]?.id||0)+1,reason}
      if(!reason) saveCareer()
    } else if(state && !state.board && !state.fall && data?.foot) {
      if(!floorWork.tucking(false)) state.yaw=data.yaw
      state.pitch=data.pitch
      state.first=data.first
      if(!state.seat && data.tool!==state.tool) floorWork.equip(false,data.tool)
      for(let j=0;j<5;j++) if(data.mask&(1<<j)) keys.add('walk:'+motion[j])
    } else if(!state && data && !data.foot) {
      wide=data.view
      head.yaw=data.yaw
      head.pitch=data.pitch
    }
  }
  function receive(data) {
    const i=lanRemoteSlot(),before=masks[i],previousGaze=gazes[i],beforeTool=bodies[i]?.tool
    masks[i]=0
    gazes[i]=null
    if(!data || badgeSwipe.active(i)) {
      if(previousGaze) settle=.7
      return before!==0
    }
    if(data.request) {
      if((data.request==='board')===!!bodies[i]) {
        const reason=change(true,data.view)
        replies[i]={id:(replies[i]?.id||0)+1,reason}
        if(!reason) saveCareer()
      }
      return true
    }
    if(bodies[i] && !bodies[i].board && !bodies[i].fall && data.foot) {
      masks[i]=data.mask
      if(bodies[i].yaw!==data.yaw || bodies[i].pitch!==data.pitch) settle=.7
      if(!floorWork.tucking(true)) bodies[i].yaw=data.yaw
      bodies[i].pitch=data.pitch
      bodies[i].first=data.first
      if(!bodies[i].seat && data.tool!==bodies[i].tool) floorWork.equip(true,data.tool)
    } else if(!bodies[i] && !data.foot && data.view===driverView && (data.yaw || data.pitch)) {
      gazes[i]=[Math.round(data.yaw*100)/100,Math.round(data.pitch*100)/100]
    }
    if(previousGaze?.[0]!==gazes[i]?.[0] || previousGaze?.[1]!==gazes[i]?.[1]) settle=.7
    return before!==masks[i] || beforeTool!==bodies[i]?.tool
  }
  function snapshot(guest) {
    const p=remoteAt(lanSlot(guest))
    if(!p) return {gaze:gazeAt(lanSlot(guest))||undefined}
    const f=p.fall
    return {pedestrian:{...p,fall:f?{t:f.t,force:f.force,side:f.side}:null}}
  }
  function same(a,b) {
    const u=a.pedestrian,v=b.pedestrian
    if(!u || !v) return !u && !v && a.gaze?.[0]===b.gaze?.[0] && a.gaze?.[1]===b.gaze?.[1]
    return u.x===v.x && u.z===v.z && u.face===v.face && u.speed===v.speed && u.seat===v.seat &&
      u.board===v.board && u.turn===v.turn && u.yaw===v.yaw && u.pitch===v.pitch &&
      u.first===v.first && u.view===v.view && u.tool===v.tool && u.fall?.t===v.fall?.t
  }
  function validPose(t) {
    const p=t.pedestrian
    if(!p) return t.gaze===undefined || (Array.isArray(t.gaze) && t.gaze.length===2 &&
      t.gaze.every(n=>Number.isFinite(n) && Math.abs(n)<=Math.PI))
    const f=p.fall
    if(f!=null && (p.seat || p.board || !Number.isFinite(f.t) || f.t<0 || f.t>fallDuration ||
      !Number.isFinite(f.force) || f.force<0 || f.force>1 || ![1,-1].includes(f.side))) return false
    return valid(t) && [p.seat,p.speed,p.steps,p.turn,p.pace].every(Number.isFinite) &&
      Math.abs(p.side)===1 && typeof p.board==='boolean' && p.seat>=0 && p.seat<=1 &&
      p.speed>=0 && p.speed<=4 && p.steps>=0 && p.pace>=0 && p.pace<=3.16 && Math.abs(p.turn)<10
  }
  function sync(guest,host,result) {
    if(!localPilot()) syncRemote(0,host)
    const next=guest.pedestrian
    if(next && !state) local({...next})
    else if(!next && state) local(null)
    else if(next) {
      if(next.fall && !state.fall) {keys.clear();inform('')}
      // Keep local mouse response independent of the network round trip.
      const {yaw,pitch,first,tool}=state
      if(next.board && !state.board) local({...next})
      else Object.assign(state,next,next.board || badgeSwipe.active(lanSelf())?{}:{yaw,pitch,first,tool})
    }
    if(result && result.id>lastReply) {
      lastReply=result.id
      inform(result.reason)
    }
  }
  function blend(a,b,t) {
    if(!a || !b || a.board!==b.board || !!a.fall!==!!b.fall || Math.hypot(a.x-b.x,a.z-b.z)>1.5) return b
    const p={...b}
    if(b.fall) p.fall={...b.fall,t:a.fall.t+(b.fall.t-a.fall.t)*t}
    for(const k of ['x','z','pitch','steps','turn','speed','seat']) p[k]=a[k]+(b[k]-a[k])*t
    for(const k of ['face','yaw']) p[k]=wrap(a[k]+wrap(b[k]-a[k])*t)
    return p
  }

  function figure(guest) {
    const i=lanSlot(guest)
    if(figures[i]?.look!==uniforms.current(guest)) {
      const previous=figures[i]
      if(previous) {
        scene.remove(previous.model)
        previous.dispose()
      }
      const actor=createOperator(guest)
      actor.helmet=actor.model.getObjectByName('casque')
      actor.model.traverse(configureShadows)
      scene.add(actor.model)
      actor.shadows=previous?.shadows || actor.boots.map(()=>contactPatch(.50,.32,.78))
      figures[i]=actor
    }
    return figures[i]
  }
  function show(guest,p,vehicle,look,visible,eyes=false) {
    if(!visible) return hide(figures[lanSlot(guest)])
    const actor=figure(guest),{model,boots,shadows}=actor,now=performance.now()
    const dt=clamp((now-(actor.time??now-16))/1000,0,.1)
    actor.time=now
    const seat=p?.seat??1,side=p?.side??1,id=yard.current(guest)
    let descent=null
    model.visible=true
    // At rest the driver's frame follows the real chassis, including pitch,
    // a carried truck or an overturned truck. The bones stay in local space.
    model.position.set(cabFit.seat,0,0).applyQuaternion(vehicle.quaternion).add(vehicle.position)
    model.quaternion.copy(vehicle.quaternion)
    if(p) {
      const s=THREE.MathUtils.smoothstep
      const rel=new THREE.Vector3(p.x-vehicle.position.x,ground,p.z-vehicle.position.z)
      const yaw=-vehicle.rotation.y
      rel.applyAxisAngle(THREE.Object3D.DEFAULT_UP,yaw)
      if(seat>0 && !p.board) {
        // Avancer sur le siège pour dégager le flanc.
        // Les deux pieds visent le même point de sortie validé en simulation.
        const t=1-seat
        descent={gear:yard.runningGear(id),x:rel.x,z:rel.z,root:rel}
        rel.x=THREE.MathUtils.lerp(cabFit.seat,rel.x,s(t,.11,descent.gear.compact?.58:.68))
        rel.z*=s(t,.155,.78)
        rel.y*=s(t,.45,.69)
      } else {
        rel.x+=(cabFit.seat-rel.x)*s(seat,.38,.95)
        rel.z*=1-s(seat,.22,.9)
        rel.y*=1-s(seat,0,1)
      }
      model.position.copy(rel).applyQuaternion(vehicle.quaternion).add(vehicle.position)
      model.rotateY(wrap(yaw-p.face)*(1-s(seat,0,.2)))
    }
    const swipe=p && !p.board && !p.seat && !p.fall && badgeSwipe.pose(lanSlot(guest))
    const action=swipe?{id:'badge',progress:swipe.t,identity:swipe}:floorWork.pose(guest)
    actor.viewpoint(eyes,eyes && !!p && !swipe)
    const distant=lanSlot(guest)!==lanSelf()
    const tiller=seat && (id==='elec'||id==='gerbeur')?cabFit.tiller.angle(distant):null
    const steering=seat && tiller===null?(distant?lanModel.parts.get(wheel):wheel).rotation.z:0
    const command=seat && !p?(distant?lanModel.controls:cabControls).hand:null
    actor.pose(p?.steps??0,p?.speed??0,dt,p?wrap(p.yaw-p.face):look?.[0]||0,
      p?p.pitch:look?.[1]||0,p?.turn??0,seat,side,action,p?.fall,tiller,descent,steering,command)
    for(const [i,patch] of shadows.entries()) {
      patch.visible=seat<.5
      if(!patch.visible) continue
      boots[i].localToWorld(patch.position.set(.052,-.084,0))
      patch.material.opacity=.78*clamp(1-(patch.position.y-ground)/.12,0,1)
      patch.position.y=.038
      patch.rotation.z=-p.face
    }
    return swipe
  }
  const emptyHands={id:'idle',tool:'hands',progress:0}
  const normalView=new THREE.Quaternion(),lens=new THREE.Vector3()
  function badgeView(p,guest,eyes,swipe,focus) {
    // L'écran prend le relais de la carte après le bip. Le même cadrage
    // reste lisible le temps de ranger la carte et de lire le message.
    const {x,y,z}=badgeArt.anchor
    const aim=Math.atan2(z-p.z,x-p.x),c=Math.cos(aim),s=Math.sin(aim)
    const {smoothstep,lerp}=THREE.MathUtils
    const review=swipe?1-smoothstep(swipe.t,.31,.52):0
    const pocket=swipe?1-smoothstep(swipe.t,.14,.319):0
    const framing=swipe?Math.max(focus,smoothstep(swipe.t,.028,.165)):focus
    // Garder les yeux devant le col, même quand les épaules avancent
    // à la lecture. Éviter de cadrer l'intérieur du cou en vue subjective.
    const near=eyes?.151+.056*pocket:-.51,side=eyes?-.043+.093*pocket:.535
    const dx=c*near-s*side,dz=s*near+c*side,d=Math.hypot(dx,dz)
    const safe=passages.cameraDistance(p.x,p.z,dx/d,dz/d,d,guest)/d
    lens.set(p.x+dx*safe,ground+(eyes?1.63:1.75),p.z+dz*safe)
    camera.position.lerp(lens,framing)
    normalView.copy(camera.quaternion)
    camera.lookAt(lerp(x,p.x+.32*c-.07*s,pocket),
      y+.19-.405*review-.12*pocket,lerp(z,p.z+.32*s+.07*c,pocket))
    camera.quaternion.slerp(normalView,1-framing)
    camera.fov=lerp(camera.fov,eyes?69+4*review:44+6*review+13*pocket,framing)
  }
  // Cadrer depuis le côté libre. Si un rayonnage limite le recul,
  // chercher une diagonale puis un axe parallèle au chariot.
  function exitView(p,aspect,guest) {
    const c=Math.cos(p.face),s=Math.sin(p.face)
    let dx=0,dz=0,d=-1
    const compact=yard.runningGear(yard.current(guest)).compact
    for(const forward of [compact?-.12:.36,0,-.62,.8,-1,1]) {
      const out=p.side*Math.sqrt(1-forward*forward)
      const u=c*forward-s*out,v=s*forward+c*out
      const available=passages.cameraDistance(p.x,p.z,u,v,2.38,guest)
      if(available>d) { dx=u; dz=v; d=available }
      if(d>=2.36) break
    }
    const seated=THREE.MathUtils.smoothstep(p.seat,.13,.86)
    const inward=p.side*(.18+.46*seated)
    const high=Math.max(0,1.9-d)
    camera.position.set(p.x+d*dx,ground+1.53+.66*high,p.z+d*dz)
    camera.lookAt(p.x+s*inward,ground+.98+.16*seated,p.z-c*inward)
    camera.aspect=aspect
    camera.fov=Math.min(88,56+15*high+28*Math.max(0,1-aspect))
    camera.updateProjectionMatrix()
  }
  function prepare(aspect,body=state) {
    if(!state || benchmarkScene) operatorHands(camera,false,guestHere(),null)
    if(benchmarkScene) return
    const guest=guestHere()
    if(lanRole) lanEachPeer(i=>show(i,guest?lanOther?.pedestrian:bodies[i],lanModel?.truck,
      guest?lanOther?.gaze:gazes[i],!!(lanOther && lanModel && (!lanDedicated || lanLobby.name(i)))))
    if(!state) {
      const cab=wide===driverView
      return show(guest,null,truck,cab?[head.turn,head.pitch]:null,cab || !placement.progress,cab)
    }
    const p=body||state,c=Math.cos(state.yaw),s=Math.sin(state.yaw)
    if(p.fall) {
      // Cut away from first person instead of rolling the viewer's head.
      // Look across the throw, from the side away from the oncoming truck.
      const {t,side}=p.fall
      const angle=p.face+side*1.03,u=Math.cos(angle),v=Math.sin(angle)
      const low=THREE.MathUtils.smoothstep(t,0,.68)*(1-THREE.MathUtils.smoothstep(t,2.7,fallDuration))
      const d=Math.max(.04,passages.cameraDistance(p.x,p.z,u,v,3.55,guest))
      const interior=Math.abs(p.x)>sideWall-1
      camera.position.set(p.x+u*d,ground+(interior?2.16:2.36+Math.max(0,1.8-d)*.37),p.z+v*d)
      camera.lookAt(p.x,ground+1.07-.76*low,p.z)
      camera.aspect=aspect
      camera.fov=65
      camera.updateProjectionMatrix()
      operatorHands(camera,false,guest,null)
      show(guest,p,truck,null,true)
      return
    }
    if(p.seat>0 && !p.board) {
      operatorHands(camera,false,guest,null)
      show(guest,p,truck,null,true)
      exitView(p,aspect,guest)
      return
    }
    if(!state.first) back=Math.min(back,passages.cameraDistance(p.x,p.z,-c,-s,reach,guest))
    const eyes=state.first || back<.79
    const onFoot=eyes && !p.seat && !p.board
    const swipe=show(guest,p,truck,null,!eyes || onFoot,onFoot)
    const pitch=eyes?state.pitch:clamp(state.pitch,-.95,.25)
    const d=eyes?0:back*Math.cos(pitch)
    const h=ground+(eyes?1.63:1.18)
    camera.position.set(p.x-c*d,h-Math.tan(pitch)*d,p.z-s*d)
    // At arm's length the helmet can hide a label or a switch. Ease the
    // lens past the shoulder, checking both the lateral and diagonal path.
    if(!eyes && shoulder) {
      const shift=1.56*THREE.MathUtils.smoothstep(shoulder,0,1)*Math.min(1,d/2)
      const side=passages.cameraDistance(camera.position.x,camera.position.z,-s,c,shift,guest)
      const ax=-c*d-s*side,az=-s*d+c*side,length=Math.hypot(ax,az)
      const safe=passages.cameraDistance(p.x,p.z,ax/length,az/length,length,guest)
      if(safe>=length-.001) {
        camera.position.x-=s*side
        camera.position.z+=c*side
        camera.position.y+=side*.24
      }
    }
    if(onFoot) {
      // When looking down the eyes move in front of the collar. Keep
      // the saved look range and sweep the lens even beside a wall.
      const down=THREE.MathUtils.smoothstep(-pitch,.46,1.24)
      const reach=.145+.206*down
      const forward=passages.cameraDistance(p.x,p.z,c,s,reach,guest)
      camera.position.x+=c*forward
      camera.position.z+=s*forward
      camera.lookAt(camera.position.x+c,h+Math.tan(pitch-.19*down),camera.position.z+s)
    } else camera.lookAt(p.x+c,h+Math.tan(pitch),p.z+s)
    camera.aspect=aspect
    camera.fov=eyes?68:58
    const focus=badgeSwipe.view(lanSelf())
    if(focus && !p.seat) badgeView(p,guest,eyes,swipe,focus)
    camera.updateProjectionMatrix()
    operatorHands(camera,onFoot && !swipe,guest,onFoot && !swipe?floorWork.pose(guest) || emptyHands:null)
  }
  function label() {
    document.querySelector('#walk-shortcut').hidden=!!state || benchmarkScene
    help.hidden=!state && wide!==driverView
    help.querySelector('b').textContent=state?'À PIED':'CABINE'
    help.querySelector('span').textContent=state?' · '+(state.first?'Vue subjective':'Suivi')+' · Changer de vue':
      ' · Clic gauche ↑ · Clic droit ↓ · C recentrer · Changer de vue'
    canvas.setAttribute('aria-label',state?(state.first?'À pied · Vue subjective':'À pied · Suivi'):viewNames[wide])
  }
  // At the personnel door a straight line to the cab would cut through
  // parked forks. Cross the pedestrian strip, then use the centre aisle.
  function garageGuide(p,home) {
    if(p.z<=south || p.z>depotPlan.bottom || p.x<depotPlan.left) return null
    if(home.num===9) return {x:home.x+yard.runningGear().step,z:home.z-1.08}
    if(home.x<=depotPlan.entryR) return null
    if(p.x< -3.4 && Math.abs(p.z-18.75)<1.25) return {x:-3,z:18.75}
    const stepZ=home.z+(home.num==='03B'?-1.08:1.08)
    if(p.x<depotPlan.entryR && Math.abs(p.z-stepZ)>.32) return {x:-3,z:stepZ}
    if(Math.abs(p.z-stepZ)<.5) return {x:home.x-yard.runningGear().step,z:stepZ}
  }
  function hud() {
    const home=yard.home(),parked=Math.hypot(x-home.x,z-home.z)<.1
    const close=passages.canBoard(state.x,state.z,guestHere())
    const waiting=!mayWork(),toClock=waiting && !clockInStatus().mine,guide=staffHall.guide(state)
    const atClock=toClock && depotPlan.nearClock(state)
    // Rester au centre de la passerelle, puis désigner le lecteur lui-même.
    // Une fois pointé, dégager la porte en suivant le trajet du chariot.
    let point=guide || (parked && !close?garageGuide(state,home):null)
    if(toClock) {
      if(atClock) point=depotPlan.timeClock
      else if(!guide || guide.x>depotPlan.left) point={x:depotPlan.left-1.10,z:depotPlan.staffZ}
    }
    const target=toClock?'POINTEUSE':'CHARIOT'
    if(destination.textContent!==target) {
      destination.textContent=target
      meter.setAttribute('aria-label','Direction et distance '+(toClock?'de la pointeuse':'du chariot'))
    }
    if(waiting) attendanceHud()
    const dx=(point?.x??x)-state.x,dz=(point?.z??z)-state.z
    const location=parked?'Garage sud · Place '+yard.place(yard.current()):'Garage sud'
    arrow.style.transform='rotate('+(Math.atan2(dz,dx)-state.yaw)+'rad)'
    const metres=Math.hypot(dx,dz).toFixed(1).replace('.',',')+' m'
    if(distance.textContent!==metres) distance.textContent=metres
    meter.classList.toggle('near',toClock?atClock:close)
    const hint=state.fall?(state.fall.t<2.7?'Chute · Le cariste va se relever tout seul.':'Le cariste se relève…'):
      badgeSwipe.active(lanSelf())?(badgeSwipe.pose(lanSelf()).t>=.5?'Rangement du badge…':'Présentation du badge…'):
      state.board?'Montée en cabine…':state.seat?'Descente du chariot…':
      jack.held(guestHere())?'Z / S pousser ou tirer · Q / D tourner · Espace lever ou baisser · E ranger':
      recharge.fueling(guestHere())?(!recharge.inRange(state.x,state.z,.1)?'Flexible tendu · Revenez vers la pompe.':
        'ZQSD marcher · Clic droit sur la trappe arrière gauche ou sur le support du pistolet'):
      recharge.held(guestHere())?(!recharge.inRange(state.x,state.z,.1)?'Câble tendu · Revenez vers la borne.':
        'ZQSD marcher · Clic droit pour brancher la fiche ou la raccrocher à la borne'):
      fittingRoom.available()?'E · Vestiaire   /   '+(toClock?'Suivez la flèche vers la pointeuse':
        location+' · Suivez la flèche'+(canUseTutorials()?'   /   Tutoriels · F1 et F2':'')):
      exitOpen() && depotPlan.nearClock(state)?(signedOut()?'Sortie pointée · Bilan à 18 h':'E · Pointer la fin de journée'):
      waiting?(!toClock?'En attente des autres joueurs · Vous pouvez vous écarter de la porte.':
        atClock?'E · Pointer pour commencer la journée':'Suivez la flèche vers la pointeuse du garage sud.'):
      guide?'ZQSD · Suivez le passage violet vers le garage'+(parked?' · Place '+yard.place(yard.current()):''):
      parked && state.z>south && !state.board && !state.seat && !close?location+' · Approchez du côté de votre engin puis appuyez sur X':
      cour.hint(state) || (close?'X pour remonter en cabine · ZQSD pour marcher · Maj pour accélérer le pas':
      'ZQSD marcher · Maj accélérer · Molette choisir · '+(state.tool==='jack'?'E sortir le transpalette':'Clic droit utiliser'))
    if(message.textContent!==hint) message.textContent=hint
  }
  return {pilot,vacate(){if(state) local(null)},get pilotReply(){return replies[0]},helmet:i=>figures[i]?.model.visible?figures[i].helmet:null,
    get active(){return !!state},get remote(){return bodies[lanRemoteSlot()]},get reply(){return replies[lanRemoteSlot()]},
    get busy(){return !!(settle>0 || badgeSwipe.moving || masks.some(Boolean) || moving(state) || bodies.some(moving))},
    get parked(){return !!(drivingGuestTruck?bodies[lanRemoteSlot()]:state)},get state(){return state},get speed(){return state?.speed||0},
    get remoteMoving(){return !!(masks[lanRemoteSlot()] || moving(bodies[lanRemoteSlot()]))},
    expire(){masks[lanRemoteSlot()]=0},remoteAt,gazeAt,syncRemote,other,disconnect,save,snapshot,input,receive,sync,same,mask,blend,validPose,guestStep,
    camera,reset,toggle,valid,restore,arrive,look,centre,keyDown,keyUp,step,prepare,label,hud,inform,palletHit,truckHit,sound,voice}
})()
