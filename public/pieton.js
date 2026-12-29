// The parked truck keeps its own pose, inventory and controls. The pedestrian
// is a separate solo actor, including in the optional career save record.
const walking=(()=>{
  const camera=new THREE.PerspectiveCamera(58,1,.04,110)
  camera.layers.enable(1)
  const notice=document.querySelector('#walk-notice'),meter=document.querySelector('#walk-meter')
  const arrow=meter.querySelector('svg'),distance=meter.querySelector('strong')
  const help=document.querySelector('#driver-help')
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  const followPitch=-.21,reach=3.25
  let state=null,actor,shadows,timer,pace=0,speed=0,steps=0,back=reach,settle=0
  function inform(text) {
    clearTimeout(timer)
    notice.hidden=!text
    notice.textContent=text
    if(text) timer=setTimeout(()=>{notice.hidden=true},3200)
  }
  function reset() {
    state=null
    if(actor) {
      actor.model.visible=false
      for(const patch of shadows) patch.visible=false
    }
    document.body.classList.remove('on-foot')
    pace=speed=steps=settle=0
    back=reach
    inform('')
  }
  function start(point,view) {
    if(!actor) {
      actor=createOperator()
      actor.model.traverse(configureShadows)
      scene.add(actor.model)
      shadows=actor.boots.map(()=>contactPatch(.50,.32,.78))
    }
    const towardCab=(point.z-z)*Math.cos(heading)-(point.x-x)*Math.sin(heading)<0?1:-1
    state={yaw:wrap(heading+towardCab*.22),face:wrap(heading),pitch:followPitch,first:false,view,...point}
    settle=.4
    wide=0
    document.body.classList.add('on-foot')
  }
  function toggle() {
    if(benchmarkScene || lanRole) return
    if(state) {
      if(!passages.canBoard(state.x,state.z)) return inform('Rapprochez-vous d’un côté libre de la cabine.')
      wide=state.view
      reset()
    } else {
      if(Math.abs(velocity)+Math.abs(omega)>.001 || truckPose || carryingTruck)
        return inform('Immobilisez le chariot avant de descendre.')
      if(cargo) return inform('Déposez la charge avant de descendre.')
      if(fork.carry || fork.base || lift || liftSpeed) return inform('Posez les fourches au sol en mode Déposer.')
      if(shapes(rect(x,z,heading)).all.some(semi.enters)) return inform('Sortez complètement le chariot de la semi.')
      const point=passages.exit()
      if(!point) return inform('Les deux côtés de la cabine sont bloqués. Garez-vous un peu plus loin.')
      // Discard residual speeds below the fixed-step simulation threshold.
      velocity=omega=0
      inform('')
      setInspection(false)
      start(point,wide)
    }
    keys.clear()
    resetDriver()
    resetPlacementView(wide===1)
    viewLabel()
    update()
    saveCareer()
  }
  function valid(s) {
    const p=s.pedestrian
    return !!p && !s.fleet && !s.cargo && !s.velocity && !s.omega && !s.carry && !s.base && !s.lift && !s.liftSpeed &&
      [p.x,p.z,p.yaw,p.face,p.pitch].every(Number.isFinite) && typeof p.first==='boolean' &&
      [0,1,3].includes(p.view) && Math.abs(p.yaw)<=Math.PI && Math.abs(p.face)<=Math.PI &&
      p.pitch>=-1.24 && p.pitch<=1.24
  }
  function restore(p) {
    // If the layout changed, prefer a safe spot at the cab, then the seat.
    if(passages.free(p.x,p.z)) start(p,p.view)
    else {
      const door=passages.exit()
      if(door) start(door,p.view)
      else wide=p.view
    }
  }

  function look(dx,dy) {
    state.yaw=wrap(state.yaw+dx)
    state.pitch=clamp(state.pitch-dy,-1.24,1.24)
    settle=.7
    dirty=true
  }
  function centre() {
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
    if(e.repeat) return
    if(motion.includes(k)) keys.add('walk:'+k)
    if(k==='v') {
      state.first=!state.first
      viewLabel()
      centre()
    }
    if(k==='c') centre()
  }
  function keyUp(e) {keys.delete('walk:'+symbol(e))}
  const pressed=k=>Number(keys.has('walk:'+k))
  function step(dt) {
    const p=state
    p.yaw=wrap(p.yaw+(pressed('arrowright')-pressed('arrowleft'))*2.15*dt)
    const forward=pressed('z')-pressed('s'),side=pressed('d')-pressed('q')
    const length=Math.hypot(forward,side)
    settle=keys.size ? .7 : Math.max(0,settle-dt)
    pace=approach(pace,length?(pressed('shift')?3.15:1.62):0,dt*12)
    speed=0
    if(length) {
      const a=p.yaw+Math.atan2(side,forward),d=pace*dt
      const next=passages.move(p.x,p.z,d*Math.cos(a),d*Math.sin(a))
      const moved=Math.hypot(next.x-p.x,next.z-p.z)
      speed=moved/dt
      steps+=moved
      p.x=next.x
      p.z=next.z
      p.face=wrap(p.face+clamp(wrap(a-p.face),-10*dt,10*dt))
    }
    actor.pose(steps,speed,dt)
    back=Math.min(reach,back+5*dt)
  }
  function prepare(aspect) {
    const p=state,c=Math.cos(p.yaw),s=Math.sin(p.yaw)
    if(!p.first) back=Math.min(back,passages.cameraDistance(p.x,p.z,-c,-s,reach))
    const eyes=p.first || back<.79
    actor.model.visible=!eyes
    actor.model.position.set(p.x,ground,p.z)
    actor.model.rotation.y=-p.face
    // Follow the centre of each sole. Lifted boots lose their contact shadow.
    for(const [i,patch] of shadows.entries()) {
      patch.visible=!eyes
      if(eyes) continue
      actor.boots[i].localToWorld(patch.position.set(.052,-.084,0))
      patch.material.opacity=.78*clamp(1-(patch.position.y-ground)/.12,0,1)
      patch.position.y=.038
      patch.rotation.z=-p.face
    }
    const pitch=eyes?p.pitch:clamp(p.pitch,-.95,.25)
    const d=eyes?0:back*Math.cos(pitch)
    const h=ground+(eyes?1.63:1.18)
    camera.position.set(p.x-c*d,h-Math.tan(pitch)*d,p.z-s*d)
    camera.lookAt(p.x+c,h+Math.tan(pitch),p.z+s)
    camera.aspect=aspect
    camera.fov=eyes?68:58
    camera.updateProjectionMatrix()
  }
  function label() {
    document.querySelector('#walk-hint').hidden=!!lanRole
    document.querySelector('#walk-shortcut').hidden=!!lanRole || !!state || benchmarkScene
    for(const node of document.querySelectorAll('#foot-controls [data-career]')) node.hidden=!careerMode
    help.hidden=!state && wide!==driverView
    help.querySelector('b').textContent=state?'À PIED':'CABINE'
    help.querySelector('span').textContent=state?' · '+(state.first?'Vue subjective':'Suivi')+' · Changer de vue':
      ' · Clic gauche ↑ · Clic droit ↓ · C recentrer · Changer de vue'
    canvas.setAttribute('aria-label',state?(state.first?'À pied · Vue subjective':'À pied · Suivi'):viewNames[wide])
  }
  function hud() {
    const dx=x-state.x,dz=z-state.z,close=passages.canBoard(state.x,state.z)
    arrow.style.transform='rotate('+(Math.atan2(dz,dx)-state.yaw)+'rad)'
    const metres=Math.hypot(dx,dz).toFixed(1).replace('.',',')+' m'
    if(distance.textContent!==metres) distance.textContent=metres
    meter.classList.toggle('near',close)
    const hint=close?'X pour remonter en cabine · ZQSD pour marcher · Maj pour accélérer le pas':
      'ZQSD pour marcher · Maj pour accélérer le pas · Souris ou ← → pour tourner'
    if(message.textContent!==hint) message.textContent=hint
  }
  return {get active(){return !!state},get busy(){return settle>0},get state(){return state},get speed(){return speed},
    camera,reset,toggle,valid,restore,look,centre,keyDown,keyUp,step,prepare,label,hud}
})()
