// Cour 17.7. Coordonnées du dépôt en mètres. L'hôte arbitre les deux sens,
// la zone de sécurité, le trafic et les règlements. Le client ne pilote que la vue.
const cour=(()=>{
  let state,rendered,started=false,previous=0,moving=[],gateMoving=false
  const fixed=[],containers=[],solids=[],doorX=17.15,doorZ=depotPlan.gateZ
  const {gateHeight,gateClearance}=depotPlan
  const slab=(l,r,n,s)=>({x:(l+r)/2,z:(s+n)/2,a:0,w:(r-l)/2,d:(s-n)/2,c:1,s:0})
  const gate=slab(16.95,17.35,-15.8,-9.4)
  const sensor=slab(16.43,17.87,-15.96,-9.24)
  const hallGate=slab(77.76,78.24,-15.8,-9.4)
  const exterior=(x,z)=>x>doorX && z<=-3.3 && x<=102 && z>=-86
  const east=b=>b.x+b.w*Math.abs(b.c)+b.d*Math.abs(b.s)>doorX-.2 && b.z<-2.9
  function obstacles(c) {
    moving=trafic.obstacles(c)
    containers.length=0
    importsYard.geometry(c,moving,containers)
  }
  function reset(saved) {
    state=saved?structuredClone(saved):{gate:0,owner:-1,from:0,delay:0,manual:false,fault:false,
      night:false,rain:false,job:contratsCour.initial(),traffic:trafic.initial()}
    state.imports??=importsYard.initial(!!saved)
    rendered=null
    obstacles(state)
    gateMoving=false
  }
  function valid(c,day) {
    return !!c && Number.isFinite(c.gate) && c.gate>=0 && c.gate<=gateHeight &&
      [-1,0,1,2,3].includes(c.owner) && [-1,0,1].includes(c.from) &&
      Number.isFinite(c.delay) && c.delay>=0 && c.delay<=2 &&
      ['manual','fault','rain','night'].every(k=>typeof c[k]==='boolean') &&
      importsYard.valid(c.imports) && trafic.valid(c.traffic) && contratsCour.valid(c.job,day) &&
      importsYard.matchesJob(c.imports,c.job)
  }
  function init() {
    if(started) return
    started=true
    courVisuel.init()
    trafic.init()
    contratsCour.init()
    const wall=(l,r,n,s,h=6)=>fixed.push({...slab(l,r,n,s),h})
    wall(16.95,17.35,-86,-15.8)
    wall(16.95,17.35,-9.4,-3.3)
    wall(17.15,102,-3.49,-3.11,1.05)
    wall(102,102.4,-86,-3.3)
    wall(17.15,102,-86.4,-86)
    wall(77.90,78.1,-28,-15.8)
    wall(77.90,78.1,-9.4,-6)
    wall(78,102,-28.1,-27.9)
    wall(78,102,-6.1,-5.9)
    wall(101.9,102,-28,-6)
    wall(77.6,86.52,-35.60,-30.59,1.24)
    wall(93.50,99.53,-35.05,-31.76,1.55)
    wall(80.1,87.95,-74.7,-68.95,3.8)
    wall(43,76,-74,-61.34,1.2)
    for(const [x,z] of courVisuel.lights) fixed.push({...rect(x,z,0,.28,.28),h:8})
    // Rigid bodies for fallen freight use the exact same footprint as the motors.
    warehouseFloors.push(obstacle(84.85,.2,82.7,59.575,ground-.1,-44.65))
    for(const b of fixed) {
      const body=obstacle(2*b.w,b.h,2*b.d,b.x,b.h/2,b.z)
      body.quaternion.setFromAxisAngle(vec(0,1,0),-b.a)
      body.aabbNeedsUpdate=true
    }
    solids.push(obstacle(2*gate.w,gateHeight,2*gate.d,doorX,gateHeight/2,doorZ))
    if(!state) reset()
  }
  function syncPhysics() {
    if(!started) return
    const panel=solids[0]
    panel.position.y=gateHeight/2+gateClearance(state.gate)
    panel.aabbNeedsUpdate=true
    // Dynamic boxes are only needed while free rigid bodies are simulated.
    for(let i=0;i<Math.max(moving.length,solids.length-1);i++) {
      const b=moving[i]
      const obj=solids[i+1] ||= obstacle(1,1,1,0,-12,0)
      if(!b){obj.position.y=-12;obj.aabbNeedsUpdate=true;continue}
      const h=b.l1?ground+pitchHeight:b.h||3.85
      const shape=obj.shapes[0]
      if(shape.halfExtents.x!==b.w || shape.halfExtents.z!==b.d || shape.halfExtents.y!==h/2) {
        shape.halfExtents.set(b.w,h/2,b.d)
        shape.updateConvexPolyhedronRepresentation()
        shape.updateBoundingSphereRadius()
        obj.updateBoundingRadius()
      }
      obj.position.set(b.x,h/2,b.z)
      obj.quaternion.setFromAxisAngle(vec(0,1,0),-b.a)
      obj.aabbNeedsUpdate=true
    }
  }
  const reserved=(c,guest)=>c.owner!==-1 && c.owner!==lanSlot(guest)
  const guestDriver=()=>drivingGuestTruck || lanRole==='guest'
  function walls(add,guest,top) {
    fixed.forEach(add)
    moving.forEach(add)
    if(!state || reserved(state,guest) || gateClearance(state.gate)<top) add(gate)
  }
  const panelHits=b=>overlaps(b,gate) && gateClearance(state.gate)<(b.gateTop??ground+palletHeight)
  function blocked(b,guest=guestDriver()) {
    if(!state || b.x>102 || b.z<-86 || b.z>-3.3) return true
    if(panelHits(b) || (reserved(state,guest) && !b.passive && overlaps(b,gate))) return true
    if(fixed.some(o=>overlaps(o,b))) return true
    return moving.some(o=>(!o.l1 || !b.overBed) && overlaps(o,b))
  }
  // Cotes absolues depuis le repère du hall. Les pointes basses peuvent
  // s'engager avant le mât, et une charge haute rencontre la porte en premier.
  const mastTop=(h,id)=>Math.max(id==='retract'?2.40:id==='diesel'?2.36:2.32,h+.86)
  const loadTop=h=>h+palletHeight+.12
  function truckTop(h,loaded,carried,id) {
    return Math.max(mastTop(h,id),loaded?loadTop(h):0,carried?h+2.55:0)
  }
  function gauge(parts,h,id,tilt) {
    parts.chassis.gateTop=mastTop(h,id)
    for(const blade of parts.blades) blade.gateTop=h+pivotY+Math.max(0,1.36*Math.sin(tilt))
    if(parts.load) parts.load.gateTop=loadTop(h)
  }
  function high(parts,h,carried,base=0) {
    if(!parts.all.some(east)) return false
    const top=base+truckTop(h,parts.load,carried,parts.vehicle)
    return parts.all.some(b=>{
      if(overlaps(gate,b)) {
        if(top>gateHeight) return true
        const open=gateClearance(state?.gate)
        if(carried && top>open) return true
        if((b.gateTop===undefined?top:base+b.gateTop)>open) return true
      }
      return top>gateHeight && overlaps(hallGate,b) || top>2.67 && containers.some(o=>overlaps(o,b))
    })
  }
  // Un feu indique si l'ensemble peut passer, indépendamment de l'instant
  // où les premières pointes s'engagent. La physique reste celle de l'hôte.
  function vehicleAt(guest) {
    if(lanSlot(guest)!==lanSlot(guestDriver())) return lanTrucks().find(e=>e.slot===lanSlot(guest))?.truck
    return {x,z,heading,lift,sideShift,mastTilt,cargo,carryingTruck,truckPose,base:fork.base,carry:fork.carry}
  }
  function convoyTop(t,guest) {
    const h=Math.max(t.lift,(t.base||0)+(t.carry?clearance:0))
    const top=truckTop(h,t.cargo,t.carryingTruck,yard.current(guest))
    const rider=t.carryingTruck && (vehicleAt(lanPhysics.riderSlot(lanSlot(guest))) || [0,1,2,3].map(vehicleAt).find(r=>r?.truckPose?.phase==='carried'))
    if(!rider) return top
    return Math.max(top,(rider.truckPose?.y||0)+truckTop(rider.lift,rider.cargo,false,rider.vehicle || yard.current(!guest)))
  }
  function required(c) {
    const guest=c.owner<0?lanSlot(guestDriver()):c.owner
    if(walking.remoteAt(lanSlot(guest))) return passages.standingTop
    const trailer=yard.current(guest)==='tracteur' && yard.coupled?yard.trailerTop(c):0
    const t=vehicleAt(guest)
    return Math.max(trailer,t?convoyTop(t,guest):gateHeight)
  }
  const offline=()=>state.fault || !!activeEvent('outage')
  const nearControl=p=>p && !p.fall && Math.abs(p.x-doorX)<1.9 && Math.abs(p.z+8.84)<1.6
  function request(guest) {
    const t=vehicleAt(guest)
    if(!t) return null
    const p=walking.remoteAt(lanSlot(guest))
    let held=false,wants=false,tooTall=false,from=0,crossing=false
    if(Math.abs(t.x-doorX)<8 && Math.abs(t.z-doorZ)<7) {
      const parts=shapes(rect(t.x,t.z,t.heading),t.cargo,t.sideShift,t.mastTilt,t.lift,yard.current(guest))
      held=parts.all.some(b=>overlaps(b,sensor))
      tooTall=convoyTop(t,guest)>gateHeight
      const approach=Math.abs(t.x-doorX)<6.65 && Math.abs(t.z-doorZ)<2.57 && Math.abs(Math.cos(t.heading))>.60
      wants=!p && !t.truckPose && approach && !tooTall
      crossing=t.x<doorX && t.x>11.9 && Math.abs(t.z-doorZ)<4.4 && Math.abs(Math.sin(t.heading))>.80
      from=Math.sign(t.x-doorX)
    }
    if(p) {
      const dx=p.x-doorX
      held ||= Math.abs(dx)<1.14 && Math.abs(p.z-doorZ)<3.54
      wants=Math.abs(dx)<3.65 && Math.abs(p.z-doorZ)<3.17 && (Math.abs(Math.cos(p.yaw))>.56 || held)
      from=Math.sign(dx)
    }
    if(p && p.x<doorX && p.x>11.9 && Math.abs(p.z-doorZ)<3.54 && !wants) crossing=true
    return {held,wants,from,crossing}
  }
  function gateStep(dt) {
    const c=state,old=c.gate
    const lost=offline()
    if(!lost) c.manual=false
    const near=Math.abs(x-doorX)<8 || Math.abs(walking.state?.x-doorX)<8 ||
      lanTrucks().some(e=>Math.abs(e.truck.x-doorX)<8 || Math.abs(e.pedestrian?.x-doorX)<8)
    if(!near && !old && !c.manual){c.owner=-1;c.delay=0;gateMoving=false;return}
    const a=near?[0,1,2,3].map(request):[]
    // Le chariot porté prolonge le convoi, il ne réserve pas un second passage.
    for(const i of a.keys()) if(a[i] && vehicleAt(i)?.truckPose?.phase==='carried') {
      const driver=a.findIndex((v,j)=>v && lanPhysics.riderSlot(j)===i)
      if(driver>=0) {a[driver].held ||= a[i].held;a[i]=null}
    }
    const occupied=yard.solids.some(b=>overlaps(sensor,b)) ||
      jack.solids().some(b=>overlaps(sensor,b)) ||
      pallets.some(p=>(p.active || p.fall) && Math.abs(p.x-doorX)<3 && overlaps(sensor,footprint(p)))
    const held=occupied || a.some(p=>p?.held)
    const owner=a[c.owner],last=c.owner
    if(c.owner>=0 && !owner?.held && (!owner?.wants || owner.from!==c.from) && !occupied) {
      c.owner=-1
      c.delay=Math.max(.6,c.delay)
    }
    if(c.owner===-1) {
      // Ne pas reprendre la priorité en sortant si l’autre pilote attend.
      // Un engin parallèle dans le croisement E02 passe avant un entrant.
      for(let offset=1;offset<=4;offset++) {
        const i=(last+offset)%4
        const p=a[i]
        if(!p || (!p.wants && !(old>0 && p.held))) continue
        if(!old && p.from>0 && a.some((other,j)=>i!==j && other?.crossing)) continue
        c.owner=i
        c.from=p.from
        break
      }
    }
    if(held && old>0 || c.owner>=0) c.delay=1.35
    else c.delay=Math.max(0,c.delay-dt)
    const target=lost?(c.manual?gateHeight:old):c.delay>0?gateHeight:0
    c.gate=approach(old,target,dt*(c.manual?1.35:3.6))
    gateMoving=old!==c.gate
    if(gateMoving) dirty=true
  }
  function control(id,guest=false) {
    if(id==='manuel') {
      if(!offline() || !nearControl(walking.remoteAt(lanSlot(guest)))) return {ok:false,text:'Approchez de la commande rouge à pied.'}
      state.manual=true
      return {ok:true,text:'Déverrouillage de secours · Porte en ouverture.'}
    }
    const option={pluie:'rain',nuit:'night',panne:'fault'}[id]
    if(option && !careerMode) {
      state[option]=!state[option]
      if(!state.fault) state.manual=false
      dirty=true
      return {ok:true,text:'Conditions de la cour mises à jour.'}
    }
    return contratsCour.action(state,id,guest)
  }
  function order(id) {
    if(lanRole==='guest') {
      if(lanPendingOrder) return
      requestLanOrder({action:'cour',item:id,day:shift.day})
      return
    }
    const response=control(id)
    if(id==='manuel') instruction=response.text
    else contratsCour.result(response)
    if(response.ok) {
      if(careerMode) {notifyLanBusiness();autoSaveCareer()}
      dirty=true
    }
    return response
  }
  function manual() {
    if(importsYard.interact(state)) return true
    if(!offline() || !nearControl(walking.state)) return false
    order('manuel')
    return true
  }
  function hint(p) {
    if(p && state && p===walking.state && p.x>23) return importsYard.hint(state,p)
    if(!state || !p || Math.abs(p.x-doorX)>7 || Math.abs(p.z-doorZ)>4.15) return ''
    const c=rendered || state
    if(reserved(c,guestDriver())) return 'Porte est · Attendez le passage de votre collègue.'
    const top=required(c)
    if(top>gateHeight) return 'Porte est · Abaissez le mât avant de franchir le seuil.'
    if(gateClearance(c.gate)>=top) return 'Accès cour · Passage libre'
    if(offline()) return state.manual?'Porte est · Ouverture de secours':nearControl(p)?
      'E · Actionner la commande rouge de secours':'Porte est hors tension · À pied, commande rouge côté sud.'
    return c.delay?'Porte est · Ouverture…':c.gate?'Porte est · Fermeture…':''
  }
  function step(dt) {
    if(!state || dt<=0 || benchmarkScene) return
    if(careerMode) {
      const hr=shift.elapsed/minuteMs
      state.night=hr>=510 || (shift.day%4===0 && hr<50)
      state.rain=(shift.day%3===2 && hr>65 && hr<440) || (shift.day%3===0 && hr>395)
    }
    gateStep(dt)
    trafic.step(state,dt)
    importsYard.step(state,dt)
    obstacles(state)
    contratsCour.step(state,dt)
    if(courVisuel.visible || state.gate>0 || x>12 ||
       walking.active && (walking.state.x>12 || walking.state.x< -8 && walking.state.z>15)) dirty=true
  }
  function sound(channels) {
    if(!state) return
    if(gateMoving) channels.push(['east-door','door',.12,1.05,{x:doorX,z:doorZ}])
    trafic.sound(state,channels)
    importsYard.sound(state,channels)
  }
  function wet(px,pz) {
    return !!state?.rain && (exterior(px,pz) && !(px>78 && pz>=-28 && pz<=-6) &&
      !containers.some(r=>Math.abs(px-r.x)<r.w && Math.abs(pz-r.z)<r.d) ||
      px>=15.8 && px<=doorX && Math.abs(pz-doorZ)<3.2 && state.gate>.15)
  }
  function draw() {
    if(!state) return
    const now=performance.now(),dt=Math.min(.09,(now-previous)/1000)
    previous=now
    const c=rendered||state
    garageVisuals.opening(c,dt)
    courVisuel.draw(c,dt)
    trafic.draw(c,dt)
    contratsCour.draw(c,dt)
  }
  function sync(c) {
    gateMoving=c.gate!==state?.gate
    state=c
    obstacles(c)
  }
  function interpolate(a,b,t) {
    rendered=a && b?{...b,imports:importsYard.interpolate(a.imports,b.imports,t),gate:a.gate+(b.gate-a.gate)*t,traffic:trafic.interpolate(a.traffic,b.traffic,t)}:null
  }
  return {init,reset,step,control,order,manual,hint,blocked,panelHits,high,gauge,required,wet,walls,valid,sync,syncPhysics,interpolate,
    draw,sound,east,exterior,get state(){return state},get obstacles(){return fixed.concat(moving,gateClearance(state?.gate)<gateHeight?[gate]:[])}}
})()
