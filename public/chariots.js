// L'hôte intègre chaque pilote une fois, puis les six paires au maximum.
// L'inertie appartient au conducteur et une liaison de levage à deux places.
const lanPhysics=(()=>{
  const belly=.20, bellyHalfWidth=.355, centre={x:-.12,y:.79,z:0}
  const slides=Array.from({length:4},()=>({x:0,z:0,time:0}))
  const links=new Map()
  let link=null,seats=[0,1],drift=slides.slice(0,2)
  const clearSlide=i=>Object.assign(drift[i],{x:0,z:0,time:0})
  const mass=s=>truckMass+(s.cargo?(s.cargo.lost?30:s.cargo.mass):0)
  const frame=s=>rect(s.x,s.z,s.heading)
  const parts=s=>shapes(frame(s),s.cargo,s.sideShift,s.mastTilt,s.lift,s.vehicle)
  const pose=(phase,y,q)=>({phase,y,q:q.toArray()})
  const vector=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z)
  const rotation=(heading,roll=0,pitch=0)=>
    new THREE.Quaternion().setFromEuler(new THREE.Euler(roll,-heading,-pitch,'YXZ'))
  const driver=i=>i?lanTruckAt(i):readLanTruck()
  function beforeStep() {
    const trucks=[readLanTruck()]
    for(let i=1;i<=3;i++) if(lanTruckAt(i)) trucks[i]={...lanTruckAt(i)}
    return trucks
  }
  const coasting=guest=>slides[lanSlot(guest)].time>0
  const busy=()=>!!links.size || slides.some(d=>d.x || d.z)
  const falling=()=>{for(const l of links.values()) if(l.body) return true;return false}
  function riderSlot(slot) {
    for(const l of links.values()) if(l.seats[l.i]===slot) return l.seats[1-l.i]
    return -1
  }
  function select(a,b) {
    seats=[a,b]
    drift=[slides[a],slides[b]]
    link=links.get(a*4+b)
  }
  function commitOne(i,state,repaint) {
    if(!i) return setLanTruck(state)
    lanWithPeer(i,()=>{
      lanPeer=lanOther=state
      if(repaint) paintLanTruck(state)
    })
  }
  function commit(pair) {
    pair.forEach((s,i)=>commitOne(seats[i],s,true))
  }
  function updateLoad(s) {
    if(!s.cargo) return
    const {x,z,a}=parts(s).load
    Object.assign(s.cargo,{x,z,a})
  }

  // Local dimensions in metres from the model in jeu.js. Keep the spaces
  // between the wheels, the uprights, and the two blades completely open.
  // The wheel chord is evaluated at the height of the actual contact.
  // The truck reference stays at the mast, so shortening the battery tray
  // shifts both the rear axle and the underside available to the other player.
  function underside(id) {
    if(!id || id==='base') return [centre.x,1.06,bellyHalfWidth]
    const {rear,half}=yard.runningGear(id)
    return [(rear+.065+.956)/2,(.956-rear-.065)/2,half*.515]
  }
  function volumes(s) {
    const t=frame(s),list=[],y=s.truckPose?.y||0
    function add(u,h,v,w,height,d,kind='body',angle=0) {
      const p=offset(t,u,v)
      const b=rect(p.x,p.z,t.a+angle,w/2,d/2)
      b.low=y+h-height/2
      b.high=y+h+height/2
      b.kind=kind
      list.push(b)
      return b
    }
    const id=s.vehicle||'base'
    const {rear,half,compact,axle:back,track,radius,tireWidth,step}=yard.runningGear(id)
    const [centerU,bw,bd]=underside(id)
    add(centerU,.41,0,2*bw,.42,2*bd,'belly')
    if(id==='base') {
      add(-.09,.69,0,2.18,.102,1.22)
      add(-.86,.914,0,.71,.472,1.22)
      add(-1.192,.735,0,.126,.22,1.16)
      add(-.36,.812,0,.54,.205,.68)
      add(-.58,1.129,0,.15,.65,.66)
      add(-.611,1.444,0,.14,.17,.43)
      add(.39,.84,0,.37,.295,1.068)
      add(.32,1.033,.224,.19,.205,.355)
      add(0,2,0,1.54,.14,1.24)
      add(-.59,2.19,.44,.215,.24,.215)
    } else {
      const wall=compact?.027:-.547
      add((rear+.968)/2,.647,0,.968-rear,.105,half*1.67)
      add((rear+wall)/2,compact?.681:.942,0,wall-rear,compact?.185:.49,half*1.8)
      add(-.31,.83,0,.5,.21,.65)
      add(id==='elec'?-.538:-.577,1.14,0,.085,.67,.61)
      add(.58,.725,0,.66,.48,half*1.73)
      if(!compact) add(0,2,0,1.54,.14,half*1.82)
      add(-.54,2.19,.44,.17,.24,.14)
    }
    const raisedBy=Math.max(0,s.lift-1.44)
    const tilt=s.mastTilt
    const rail=(u,h,v,w,height,d)=>{
      if(s.vehicle==='tracteur' || s.vehicle==='elec') return
      const extension=yard.boost(id)
      const reach=(u>pivotX-.06?extension:Math.min(.65,extension))+forkReach(u,h-pivotY,tilt)
      add(reach,pivotY+(h-pivotY)*Math.cos(tilt)+(u-pivotX)*Math.sin(tilt),
        v,w,height,d,'mast')
    }
    for(const side of [-1,1]) {
      for(const axle of [frontAxle,back]) {
        const tan=s.steeringInput*.86
        const steering=axle===back?-Math.atan2((frontAxle-back)*tan,frontAxle-back-side*track*tan):0
        const tiny=id==='retract' && axle===frontAxle
        const r=tiny?.113:id==='base'?tyreRadius:radius
        add(tiny?1.829:axle,r+.013,side*(tiny?.578:track),2*r,2*r,
          tiny?.076:id==='base'?.27:tireWidth,'wheel',steering)
        if(!tiny) add(axle,id==='diesel'?.78:compact?.49:.712,side*(half-.20),compact?.48:.76,.092,compact?.20:.341)
      }
      add(step,.459,side*(half-.225),compact?.28:.511,.27,.25)
      add(step,.301,side*(half-.19),compact?.28:.51,.069,.271)
      if(!compact) for(const u of [-.67,.56]) add(u,1.29,side*(half-.20),.085,1.42,.085)
      rail(.98,1.16,side*.44,.13,2.26,.12)
      rail(.96,1.14+raisedBy/2,side*.33,.105,2.24,.105)
      rail(.96,1.14+raisedBy,side*.23,.095,2.24,.095)
      rail(pivotX-.025,pivotY+s.lift+.22,side*.305+s.sideShift,.09,.58,.115)
      if(s.vehicle==='tracteur') continue
      const blade=add(yard.boost(s.vehicle)+forkReach(pivotX+.68,s.lift,tilt),
        pivotY+s.lift*Math.cos(tilt)+.68*Math.sin(tilt-s.bend)-.04,
        side*.305+s.sideShift,1.36*Math.cos(tilt),.08,.115,'blade')
      blade.part=side<0?0:1
    }
    for(const h of [.4,1.15,2.2]) rail(.99,h,0,.14,.12,1.02)
    rail(.97,2.22+raisedBy,0,.12,.10,.78)
    rail(pivotX-.055,pivotY+s.lift+.23,s.sideShift,.10,.13,1.04)
    if(s.cargo) {
      const b=parts(s).load
      Object.assign(b,{low:y+Math.max(ground,s.lift-.05),kind:'load'})
      b.high=b.low+(s.cargo.lost ? .32 : palletHeight)
      list.push(b)
    }
    return list
  }
  function chord(b,low,high) {
    if(b.kind!=='wheel') return b
    const h=(b.high+b.low)/2
    const dy=h-clamp(h,low,high)
    return {...b,w:Math.sqrt(Math.max(0,b.w**2-dy**2))}
  }
  function manifold(a,b) {
    const low=Math.max(a.low,b.low),high=Math.min(a.high,b.high)
    if(high<=low+1e-6) return null
    a=chord(a,low,high)
    b=chord(b,low,high)
    if(!overlaps(a,b)) return null
    const extent=(p,u,v)=>p.w*Math.abs(u*p.c+v*p.s)+p.d*Math.abs(v*p.c-u*p.s)
    let depth=Infinity,nx,nz
    for(const {c,s} of [a,b]) for(const [u,v] of [[c,s],[-s,c]]) {
      const delta=(b.x-a.x)*u+(b.z-a.z)*v
      const d=extent(a,u,v)+extent(b,u,v)-Math.abs(delta)
      if(d<depth) {
        depth=d
        nx=delta<0?-u:u
        nz=delta<0?-v:v
      }
    }
    if(depth<=1e-7) return null
    const patch=clippedFootprint(a,b)
    if(!patch.length) return null
    let x=0,z=0
    for(const [u,v] of patch) {x+=u;z+=v}
    const point=offset(b,x/patch.length,z/patch.length)
    const load=a.kind==='load'?a:b.kind==='load'?b:null
    const y=(low+high)/2
    return {depth,nx,nz,ny:0,x:point.x,z:point.z,y,loads:(a.kind==='load'?1:0)|(b.kind==='load'?2:0),
      part:a.part??b.part??2,surface:!load?'metal':y-load.low<=.32?'wood':'cardboard'}
  }
  function collision(a,b) {
    if(Math.hypot(a.x-b.x,a.z-b.z)>6) return null
    const av=volumes(a),bv=volumes(b)
    let hit=null
    for(const p of av) for(const q of bv) {
      if(Math.abs(p.x-q.x)>p.w+p.d+q.w+q.d || Math.abs(p.z-q.z)>p.w+p.d+q.w+q.d) continue
      const h=manifold(p,q)
      if(!h) continue
      if(!hit || h.depth>hit.depth+1e-5) hit={...h,points:[h]}
      else if(Math.abs(hit.depth-h.depth)<1e-5 && hit.nx*h.nx+hit.nz*h.nz>.999) {
        const n=hit.points.push(h)
        hit.x+=(h.x-hit.x)/n
        hit.z+=(h.z-hit.z)/n
      }
    }
    return hit
  }
  // Corrections and inertial slides cannot bypass a post or transfer a
  // truck into a pallet. Allow withdrawal from an existing shallow overlap.
  function clearAt(candidate,old=null,guest=link?.i===0) {
    const next=parts(candidate),prev=old && parts(old)
    if(passages.blocks(next,prev,candidate,old,!!old && (walking.active || !!walking.remote))) return false
    const base=candidate.truckPose?.y||0
    if(cour.high(next,candidate.lift,candidate.carryingTruck,base)) return false
    if(candidate.truckPose?.phase==='carried') guest=link.i===1
    if(semi.tooHigh(next,Math.max(candidate.lift,candidate.base),candidate.truckPose || candidate.carryingTruck)) return false
    if(inRack(next.chassis) || next.all.some((b,i)=>outside(b,seats[+guest]) || rackContact(b,prev?.all[i],i?base+candidate.lift:0) ||
      yard.blocks(b,prev?.all[i],candidate.vehicle==='tracteur' && yard.coupled))) return false
    const height=base+candidate.lift
    if(intersectsDeck(next,height,null,candidate.mastTilt)) return false
    // A previous 2D overlap with stock below the vehicle cannot justify
    // descending through the top of a carton.
    const vertical=base!==(old?.truckPose?.y||0) || candidate.lift!==old?.lift
    return !pallets.some(p=>(p.active||p.inbound) && p!==candidate.cargo &&
      hits(next,footprint(p),p.tier,vertical?null:prev,null,height,base))
  }
  function shiftBy(s,dx,dz,guest) {
    if(!dx && !dz) return true
    const next={...s,x:s.x+dx,z:s.z+dz}
    if(!clearAt(next,s,guest)) return false
    s.x=next.x
    s.z=next.z
    updateLoad(s)
    return true
  }
  function driftStep(s,i,dt) {
    const d=drift[i]
    d.time=Math.max(0,d.time-dt)
    const speed=Math.hypot(d.x,d.z)
    if(!speed) return
    if(!shiftBy(s,d.x*dt,d.z*dt,!!i)) {clearSlide(i);return}
    const f=Math.max(0,1-2.25*dt/speed)
    d.x*=f
    d.z*=f
  }
  function rollback(s,old) {
    Object.assign(s,{x:old.x,z:old.z,heading:old.heading,velocity:0,omega:0})
    updateLoad(s)
  }
  function undoFork(s,old) {
    Object.assign(s,{lift:old.lift,liftSpeed:0,sideShift:old.sideShift,mastTilt:old.mastTilt})
    updateLoad(s)
  }
  function collide(pair,old,h) {
    // Impulse at the contact patch. A glancing impact retains the
    // tangential velocity. An off-centre impact also induces yaw.
    const terms=pair.map((s,i)=>{
      const t=frame(s),m=mass(s)
      const arm=(h.x-s.x)*h.nz-(h.z-s.z)*h.nx
      const forward=h.nx*t.c+h.nz*t.s
      const normal=s.velocity*forward+drift[i].x*h.nx+drift[i].z*h.nz+s.omega*arm
      const inertia=m*(.78+(s.cargo?.mass||0)/truckMass*2)
      return {arm,forward,normal,inertia,m,t}
    })
    const speed=terms[0].normal-terms[1].normal
    if(speed>0) {
      const impulse=(speed>1?1.17:1)*speed/terms.reduce((sum,k)=>sum+1/k.m+k.arm*k.arm/k.inertia,0)
      for(const [i,s] of pair.entries()) {
        const {arm,forward,normal,inertia,m,t}=terms[i]
        const sign=i===0?-1:1,delta=sign*impulse/m
        s.velocity+=delta*forward
        drift[i].x+=delta*(h.nx-forward*t.c)
        drift[i].z+=delta*(h.nz-forward*t.s)
        if(normal*sign>=-1e-4 || !s.velocity || Math.sign(s.velocity)!==Math.sign(old[i].velocity)) drift[i].time=.4
        s.omega=clamp(s.omega+sign*impulse*arm/inertia,-2.8,2.8)
        if(h.points.some(point=>point.loads & (1<<i))) markImpact(s.cargo,speed)
      }
      effects.contact('chariots entre eux','metal',speed,truckMass,h,()=>h.points.slice(0,2))
    }
    for(let n=0;n<5 && h;n++) {
      const [a,b]=pair
      const share=mass(b)/(mass(a)+mass(b))
      const step=Math.min(.09,h.depth+.00001)
      const dx=h.nx*step,dz=h.nz*step
      const first=shiftBy(a,-dx*share,-dz*share,false)
      const second=shiftBy(b,dx*(first?1-share:1),dz*(first?1-share:1),true)
      if(!second && first) shiftBy(a,-dx*(1-share),-dz*(1-share),false)
      h=collision(a,b)
    }
    if(h) {
      // Only a genuinely wedged pair can exhaust the available travel.
      for(const [i,s] of pair.entries()) {
        rollback(s,old[i])
        clearSlide(i)
      }
    }
  }

  // Clip each actual tine rectangle against the underside of the frame.
  // Coordinates of the support edges stay in the carrier's reference frame.
  function supportPatch(driver,rider) {
    if(driver.vehicle==='tracteur' || driver.vehicle==='elec' || rider.vehicle==='tracteur' && yard.coupled) return null
    const t=frame(driver),[u0,w0,d0]=underside(rider.vehicle),under=offset(frame(rider),u0,0,w0,d0)
    const points=[]
    const middle=(under.x-t.x)*t.c+(under.z-t.z)*t.s
    let depth=Infinity
    for(const blade of parts(driver).blades) {
      if(!overlaps(blade,under)) {depth=0;continue}
      let start=Infinity,end=-Infinity
      const reach=(blade.x-t.x)*t.c+(blade.z-t.z)*t.s
      const side=(blade.z-t.z)*t.c-(blade.x-t.x)*t.s-driver.sideShift
      for(const [u,v] of clippedFootprint(under,blade)) {
        points.push([u+reach,v+side])
        start=Math.min(start,u+reach)
        end=Math.max(end,u+reach)
      }
      // Both blades must straddle the centre of the underbody. If one
      // misses, its empty interval disables the counterbalance assist.
      depth=Math.min(depth,middle-start,end-middle)
    }
    if(!points.length) return null
    const us=points.map(p=>p[0]),vs=points.map(p=>p[1])
    const dx=rider.x-driver.x,dz=rider.z-driver.z
    return {u:dx*t.c+dz*t.s,v:dz*t.c-dx*t.s-driver.sideShift,angle:rider.heading-driver.heading,
      assist:THREE.MathUtils.smoothstep(depth,0,d0/2),
      back:Math.min(...us),front:Math.max(...us),left:Math.min(...vs),right:Math.max(...vs)}
  }
  function balancePoint(patch,rider) {
    const load=rider.cargo
    const w=1-truckMass/mass(rider)
    // With a centred grip, compensate the static overhang past the front
    // axle. Keep the full payload mass, height, lateral offset and inertia.
    // A shallow or single-tine pickup gets the full overturning moment.
    const reach=load?yard.boost(rider.vehicle)+forkReach(load.u,rider.lift,rider.mastTilt):0
    const arm=reach-patch.assist*Math.max(0,reach-frontAxle)
    return offset(rect(patch.u,patch.v,patch.angle),underside(rider.vehicle)[0]*(1-w)+arm*w,
      ((load?.v||0)+rider.sideShift)*w)
  }
  function hint(driver,rider) {
    if(driver.cargo || driver.lift>belly-pivotY || rider.truckPose ||
       Math.hypot(driver.x-rider.x,driver.z-rider.z)>3.6) return ''
    const patch=supportPatch(driver,rider)
    if(!patch || collision({...driver,lift:belly-pivotY},rider)) return ''
    const cg=balancePoint(patch,rider)
    if(cg.x<patch.back || cg.x>patch.front || cg.z<patch.left || cg.z>patch.right)
      return 'Prise instable · Centrez les deux lames sous le châssis.'
    return rider.cargo && !rider.cargo.lost?
      'Chariot chargé · Espace pour soulever le coéquipier. Roulez doucement.':
      'Fourches sous le chariot · Espace pour soulever le coéquipier.'
  }
  function pickup(pair,old) {
    for(const [i,s] of pair.entries()) {
      if(s.cargo || s.lift<=old[i].lift || s.lift+pivotY<belly || old[i].lift+pivotY>belly+1e-6) continue
      const rider=pair[1-i]
      const patch=supportPatch(s,rider)
      if(!patch) continue
      // An insertion which would already hit a tyre or the mast at the
      // support plane cannot magically turn into a pickup.
      if(collision({...s,lift:belly-pivotY},rider)) continue
      link={i,seats,...patch,pitch:{q:0,v:0},roll:{q:0,v:0},yaw:0,
        vx:0,vz:0,vy:0}
      links.set(seats[0]*4+seats[1],link)
      clearSlide(1-i)
      s.carryingTruck=true
      rider.omega=0
      rider.velocity=0
      return
    }
  }
  function placeOnFork(driver,rider) {
    const {u,v,angle,pitch,roll,back,front,left,right}=link
    const ax=pitch.q>0?front:pitch.q<0?back:u
    const az=roll.q>0?right:roll.q<0?left:v
    const base=rotation(driver.heading)
    const tilt=rotation(0,roll.q,pitch.q)
    const local=vector(u-ax,-belly,v-az).applyQuaternion(tilt)
    local.add(vector(ax,driver.lift+pivotY,az+driver.sideShift)).applyQuaternion(base)
    rider.x=driver.x+local.x
    rider.z=driver.z+local.z
    rider.heading=driver.heading+angle
    rider.truckPose=pose('carried',local.y,base.multiply(tilt).multiply(rotation(angle)))
    updateLoad(rider)
  }
  function carry(pair,old,dt) {
    const {i,back,front,left,right,pitch,roll}=link
    const driver=pair[i],rider=pair[1-i]
    const before=old[i],passenger=old[1-i]
    const h=driver.lift+pivotY-belly
    if(h<=0 && driver.lift<before.lift) {
      placeOnFork(driver,rider)
      // The tines are still between the wheels. A clean set-down must
      // preserve the exact position until the carrier reverses out.
      const spot={...rider,truckPose:null}
      finish(pair,clearAt(spot) && !collision(spot,driver)?spot:findSpot(rider,driver))
      return
    }
    const a=clamp((driver.velocity-before.velocity)/dt,-12,12)
    link.yaw+=(clamp((driver.omega-before.omega)/dt,-10,10)-link.yaw)*(-Math.expm1(-dt/.085))
    const spin=driver.omega
    const w=1-truckMass/mass(rider)
    const cg=balancePoint(link,rider)
    const height=centre.y-belly+Math.max(0,rider.lift-.65)*.065+w*(rider.lift+.65)
    const g=gravity+clamp((driver.liftSpeed-before.liftSpeed)/dt,-3.2,3.2)
    const side=cg.z+driver.sideShift
    const ax=spin*spin*cg.x+link.yaw*side-a
    const az=spin*spin*side-link.yaw*cg.x-spin*driver.velocity
    const m=mass(rider)
    // Same edge torque integrator as for pallets, using truck inertia.
    tip(pitch,cg.x,height,back,front,.57*m,m,g,ax,.72,dt)
    tip(roll,cg.z,height,left,right,.49*m,m,g,az,.72,dt)
    placeOnFork(driver,rider)
    // The carried load may project well beyond the carrier on either
    // side. Block a swept corner at a wall, rack, pallet or roof.
    if(!clearAt(rider,passenger)) {
      // Stop an obstructed lift first. Still allow the driver to back
      // away while the height control is calling for a lower position.
      undoFork(rider,passenger)
      undoFork(driver,before)
      placeOnFork(driver,rider)
      if(!clearAt(rider,passenger)) {
        rollback(driver,before)
        clearSlide(i)
        placeOnFork(driver,rider)
      }
    }
    const top=rider.truckPose.y+Math.max(2.32,2.27+rider.lift-1.44,
      rider.cargo?rider.lift+ground-slack+palletHeight:0)
    if(top>7.50) { // underside of the roof beams
      if(driver.lift>before.lift) undoFork(driver,before)
      if(rider.lift>passenger.lift) undoFork(rider,passenger)
      placeOnFork(driver,rider)
    }
    link.vx=clamp((rider.x-passenger.x)/dt,-9,9)
    link.vz=clamp((rider.z-passenger.z)/dt,-9,9)
    link.vy=clamp((rider.truckPose.y-(passenger.truckPose?.y||0))/dt,-2,2)
    const tilt=Math.hypot(pitch.q,roll.q)
    const onGround=tilt>.025 && rider.truckPose.y<.85*tilt
    if(tilt>.27 || onGround) release(pair)
  }

  // A real six-degree-of-freedom rigid body takes over at loss of support.
  // Use the pallet world, including the other fork, floor, shelves and stock.
  function dropCargo(rider) {
    const p=rider.cargo
    if(!p) return
    rider.cargo=null
    if(p.lost) {p.active=false;return}
    const q=new THREE.Quaternion().fromArray(rider.truckPose.q)
    const base=vector(p.u,rider.lift-.05,p.v+rider.sideShift).applyQuaternion(q)
      .add(vector(rider.x,rider.truckPose.y,rider.z))
    p.x=base.x
    p.z=base.z
    p.vx=link.vx
    p.vz=link.vz
    p.tier=0
    freePallet(p,0)
    const body=p.loose.body
    q.multiply(rotation(p.angle))
    body.quaternion.copy(q)
    body.position.copy(vector(p.cg.x,p.cg.height,p.cg.z).applyQuaternion(q).add(base))
    body.velocity.y=link.vy
    body.aabbNeedsUpdate=true
  }
  function release(pair) {
    const {i,pitch,roll}=link,driver=pair[i],rider=pair[1-i]
    driver.carryingTruck=false
    dropCargo(rider)
    const q=new THREE.Quaternion().fromArray(rider.truckPose.q)
    const body=new CANNON.Body({mass:truckMass})
    const parts=volumes({...rider,x:0,z:0,heading:0,truckPose:null})
    for(const b of parts) {
      const turn=body.quaternion.clone()
      turn.setFromAxisAngle(vec(0,1,0),-b.a)
      body.addShape(solid(b.w*2,b.high-b.low,b.d*2),
        vec(b.x-centre.x,(b.low+b.high)/2-centre.y,b.z),turn)
    }
    body.position.copy(vector(centre.x,centre.y,0).applyQuaternion(q)
      .add(vector(rider.x,rider.truckPose.y,rider.z)))
    body.quaternion.copy(q)
    body.velocity.set(link.vx,link.vy,link.vz)
    body.angularVelocity.copy(vector(roll.v,-driver.omega,-pitch.v).applyQuaternion(rotation(driver.heading)))
    body.angularDamping=.28
    body.linearDamping=.12
    body.addEventListener('collide',event=>{
      const speed=Math.abs(event.contact.getImpactVelocityAlongNormal())
      if(speed>.4) effects.contact('retombée chariot','metal',speed,truckMass,body.position)
    })
    // Disable the matching stationary proxies while the body is dynamic.
    const riderSeat=seats[1-i]
    const proxies=riderSeat?lanWithPeer(riderSeat,()=>lanModel.colliders):{cab,carriage}
    for(const b of Object.values(proxies)) b.collisionFilterMask=0
    const walls=[obstacle(2*sideWall,10,.4,0,5,north),
      ...[-1,1].map(sign=>obstacle(.4,10,warehouseSouth()-north,sideWall*sign,5,(north+warehouseSouth())/2)),
      obstacle(2*housing.w,5,2*housing.d,housing.x,2.5,housing.z)]
    world.addBody(body)
    Object.assign(link,{body,proxies,walls,age:0,rest:0,parts})
    rider.truckPose.phase='fall'
  }
  function clearBody() {
    if(!link?.body) return
    world.removeBody(link.body)
    for(const wall of link.walls) world.removeBody(wall)
    for(const b of Object.values(link.proxies)) b.collisionFilterMask=-1
    link.body=null
  }
  function afterWorld(dt) {
    for(const l of links.values()) if(l.body) {
      select(...l.seats)
      afterFall(dt)
    }
  }
  function afterFall(dt) {
    const {body,i}=link,pair=seats.map(driver),rider=pair[1-i]
    const q=new THREE.Quaternion().copy(body.quaternion).normalize()
    const root=vector(-centre.x,-centre.y,0).applyQuaternion(q).add(body.position)
    const forward=vector(1,0,0).applyQuaternion(q)
    if(Math.hypot(forward.x,forward.z)>.15) rider.heading=Math.atan2(forward.z,forward.x)
    rider.x=root.x
    rider.z=root.z
    rider.truckPose=pose('fall',root.y,q)
    link.age+=dt
    const supported=world.contacts.some(c=>c.bi===body||c.bj===body)
    link.rest=supported && body.velocity.length()<.45 && body.angularVelocity.length()<.65?link.rest+dt:0
    if(link.rest>.27 || link.age>2.65 || root.y<-.6) {
      clearBody()
      link.recovery={x:root.x,y:root.y,z:root.z,q,t:0,goal:findSpot(rider,pair[i])}
      rider.truckPose.phase='right'
    }
    commit(pair)
  }

  // Prefer the actual landing point. When it is obstructed, search nearby
  // free floor in expanding rings. Leave room to back out as well.
  function safe(spot,driver) {
    // During recovery, keep the full vertical path clear, including
    // raised forks which could otherwise pass through the upright cab.
    const occupied=parts(driver).all
    for(const e of lanTrucks()) if(!seats.includes(e.slot)) occupied.push(...parts(e.truck).all)
    if(seats[0]) occupied.push(...parts(readLanTruck()).all)
    if(!clearAt(spot) || parts(spot).all.some(b=>occupied.some(p=>overlaps(b,p)))) return false
    const t=frame(spot)
    return [-.22,.22].some(d=>{
      const next={...spot,x:t.x+t.c*d,z:t.z+t.s*d}
      return clearAt(next,spot) && !collision(next,driver)
    })
  }
  function findSpot(rider,driver) {
    const start={...rider,truckPose:null,velocity:0,omega:0,steeringInput:0}
    if(safe(start,driver)) return start
    for(let ring=1;ring<=22;ring++) {
      const n=8*Math.min(ring,6)
      const away=Math.atan2(start.z-driver.z,start.x-driver.x)
      for(let j=0;j<n;j++) {
        const a=away+j*tau/n
        const candidate={...start,x:start.x+ring*.24*Math.cos(a),z:start.z+ring*.24*Math.sin(a)}
        if(safe(candidate,driver)) return candidate
      }
    }
    // A long mast can land behind a row. Check every aisle and orient the
    // vehicle along it if the original yaw would enclose the driver.
    for(const angle of [start.heading,0,Math.PI,Math.PI/2,-Math.PI/2]) {
      for(let z=north+1;z<warehouseSouth();z++)
        for(let x=-sideWall+1;x<sideWall;x++) {
          const candidate={...start,x,z,heading:angle}
          if(safe(candidate,driver)) return candidate
        }
    }
    return start
  }
  function floorHeight(boxes,q) {
    // Minimum support point along the world vertical, in body space.
    const up=vector(0,1,0).applyQuaternion(q.clone().invert())
    let y=0
    for(const b of boxes) {
      const extent=Math.abs(up.x*b.c+up.z*b.s)*b.w+Math.abs(up.z*b.c-up.x*b.s)*b.d
      y=Math.max(y,extent-up.x*b.x-up.z*b.z-up.y*(up.y>0?b.low:b.high))
    }
    return y
  }
  function right(pair,dt) {
    const {recovery:r,i}=link,driver=pair[i],rider=pair[1-i]
    r.t=Math.min(1,r.t+dt/.78)
    const t=THREE.MathUtils.smoothstep(r.t,0,1)
    const q=r.q.clone().slerp(rotation(r.goal.heading),t)
    rider.x=THREE.MathUtils.lerp(r.x,r.goal.x,t)
    rider.z=THREE.MathUtils.lerp(r.z,r.goal.z,t)
    const y=Math.max(floorHeight(link.parts,q),r.y*(1-t))
    rider.truckPose=pose('right',y,q)
    if(r.t>=1) finish(pair,safe(r.goal,driver)?r.goal:findSpot(rider,driver))
  }
  function finish(pair,spot) {
    const driver=pair[link.i],rider=pair[1-link.i]
    driver.carryingTruck=false
    Object.assign(rider,{x:spot.x,z:spot.z,heading:spot.heading,truckPose:null,velocity:0,omega:0,
      steeringInput:spot.steeringInput})
    updateLoad(rider)
    clearSlide(1-link.i)
    clearBody()
    links.delete(seats[0]*4+seats[1])
    link=null
  }
  function reset() {
    for(const l of links.values()) {link=l;clearBody()}
    links.clear()
    link=null
    slides.forEach(d=>Object.assign(d,{x:0,z:0,time:0}))
    carryingTruck=false
    truckPose=null
  }
  function disconnect(slot=selectedLanSlot) {
    for(const l of links.values()) if(l.seats.includes(slot)) {
      select(...l.seats)
      const pair=seats.map(driver)
      clearBody()
      finish(pair,findSpot(pair[1-link.i],pair[link.i]))
      commit(pair)
    }
    Object.assign(slides[slot],{x:0,z:0,time:0})
  }
  function parkSnapshot(data) {
    for(const l of links.values()) {
      select(...l.seats)
      parkPair(data)
    }
  }
  function parkPair(data) {
    const {i}=link,pair=seats.map(driver)
    const spot=findSpot(pair[1-i],pair[i])
    const target=n=>n>1?data.fleet.extra[n-2].guest:n?data.fleet.guest:data
    const saved=target(seats[1-i])
    for(const n of seats) if(n) {
      target(n).carryingTruck=false
      target(n).truckPose=null
    }
    Object.assign(saved,{x:spot.x,z:spot.z,heading:spot.heading,velocity:0,omega:0,steeringInput:0})
    if(spot.cargo) {
      const b=parts(spot).load
      Object.assign(byId(data.pallets,spot.cargo.id),{x:b.x,z:b.z,a:b.a})
    }
  }
  function resolve(old,dt) {
    const states=beforeStep(),parked=[walking.active],blocked=[]
    for(const [i,s] of states.entries()) if(s) {
      if(i) parked[i]=!!walking.remoteAt(i)
      select(i,i)
      if(parked[i]) clearSlide(0)
      else if(!s.truckPose) driftStep(s,0,dt)
    }
    for(let a=0;a<states.length;a++) if(states[a]) {
      for(let b=a+1;b<states.length;b++) if(states[b]) {
        if(a===0 && tandem.slot===b) continue
        const u=states[a],v=states[b]
        if(!links.has(a*4+b) && (Math.abs(u.x-v.x)>6 || Math.abs(u.z-v.z)>6 || parked[a] && parked[b])) continue
        select(a,b)
        resolvePair([u,v],[old[a],old[b]],dt,parked,blocked)
      }
    }
    const walkers=parked.some(Boolean)
    states.forEach((s,i)=>{
      if(walkers && !parked[i] && !blocked[i] && !s.truckPose)
        walking.truckHit(parts(s),parts(old[i]),dt,s,old[i])
      commitOne(i,s,false)
    })
  }
  function resolvePair(pair,old,dt,parked,blocked) {
    const fixed=seats.map((slot,i)=>parked[slot] || !link && (pair[i].truckPose || pair[i].carryingTruck ||
      tandem.active && (slot===0 || slot===tandem.slot)))
    if(fixed[0] || fixed[1]) {
      if(fixed[0] && fixed[1]) return
      const i=fixed[0]?1:0
      const parkedHit=collision(...pair)
      if(parkedHit) {
        if(parkedHit.points.some(point=>point.loads & (1<<i))) {
          const s=pair[i]
          const arm=(parkedHit.x-s.x)*parkedHit.nz-(parkedHit.z-s.z)*parkedHit.nx
          const normal=Math.cos(s.heading)*parkedHit.nx+Math.sin(s.heading)*parkedHit.nz
          markImpact(s.cargo,Math.abs(s.velocity*normal+s.omega*arm))
        }
        rollback(pair[i],old[i])
        undoFork(pair[i],old[i])
        clearSlide(i)
        blocked[seats[i]]=true
      }
      return
    }
    if(!link && Math.hypot(pair[0].x-pair[1].x,pair[0].z-pair[1].z)<4) pickup(pair,old)
    if(link) {
      if(link.recovery) right(pair,dt)
      else if(!link.body) carry(pair,old,dt)
    } else {
      let h=collision(...pair)
      // A vertical blade-to-blade collision is a hydraulic stop. It must
      // never become a horizontal kick from the overlap of the two decks.
      if(h) {
        const adjusted=pair.filter((s,i)=>s.lift!==old[i].lift ||
          s.sideShift!==old[i].sideShift || s.mastTilt!==old[i].mastTilt)
        if(adjusted.length) {
          const previous=pair.map((s,i)=>({...s,lift:old[i].lift,
            sideShift:old[i].sideShift,mastTilt:old[i].mastTilt}))
          if(!collision(...previous)) {
            // Both pilots can change height in the very same tick.
            for(const [i,s] of pair.entries()) if(adjusted.includes(s)) undoFork(s,old[i])
            h=null
          }
        }
      }
      if(h) collide(pair,old,h)
    }
  }
  reset()
  return {beforeStep,resolve,riderSlot,coasting,falling,afterWorld,busy,reset,disconnect,parkSnapshot,hint,mass}
})()
