// The tiller is the only control point. Local +X follows the two forks,
// +Z points right. The same physical pallet remains in its inventory slot.
const jack=(()=>{
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  const axle=2.31,rise=.095,capacity=1500
  const home={x:-5,z:6.1,a:0}
  let unit=null,model=null,speed=0,turn=0
  function place(x,z,a) {
    unit={x,z,a:wrap(a),owner:null,raised:false,load:null,number:null,u:0,v:0,angle:0,spin:0}
    speed=turn=0
  }
  function reset() {
    place(home.x,home.z,home.a)
    if(model) model.root.visible=false
  }
  const held=(guest=false)=>unit?.owner===Number(guest)
  const raised=()=>!!unit?.raised
  const yaw=(guest=false)=>held(guest)?unit.a:null
  const carries=p=>!!p && unit?.load===p.id && unit.number===p.bill?.number
  const frame=s=>rect(s.x,s.z,s.a)
  function current() {
    if(!unit?.load) return null
    const p=pallets[unit.load-1]
    return carries(p) && p.active?p:null
  }
  function save() {
    if(!unit || !unit.raised && unit.owner===null && unit.x===home.x && unit.z===home.z && unit.a===home.a) return null
    return {...unit}
  }
  function valid(s) {
    if(s==null) return true
    if(![s.x,s.z,s.a,s.u,s.v,s.angle,s.spin].every(Number.isFinite) ||
      Math.abs(s.x)>sideWall || s.z<expandedNorth || s.z>annexSouth || Math.abs(s.a)>Math.PI ||
      Math.abs(s.spin)>Math.PI || ![null,0,1].includes(s.owner)) return false
    if(s.raised!==undefined && typeof s.raised!=='boolean') return false
    if(s.load===null) return s.number===null && s.u===0 && s.v===0 && s.angle===0
    // Older versions could not leave the forks raised without a driver.
    return (s.raised===true || s.raised===undefined && s.owner!==null) &&
      Number.isInteger(s.load) && s.load>=1 && s.load<=poolLimit &&
      Number.isSafeInteger(s.number) && s.number!==0 && s.u>=1.8 && s.u<=2.16 &&
      Math.abs(s.v)<=.15 && Math.abs(s.angle)<=Math.PI
  }
  function sync(s) {
    if(s==null) reset()
    else if(valid(s)) unit={...s,raised:s.raised??!!s.load}
  }
  function restore(s) {
    reset()
    if(s) sync(s)
    if(!unit.load) return
    const p=current()
    if(!p || !restingFloor(p) || p.mass>capacity) return reset()
    const expected=location(frame(unit),p)
    if(Math.hypot(p.x-expected.x,p.z-expected.z)>.03 || Math.abs(wrap(p.a-expected.a))>.01) return reset()
    p.bay=p.tiedBay=null
    align(p)
  }

  // Distinct contact volumes for the tiller, pump casing, blades and load.
  // Empty blades can pass through the slots between real wood blocks.
  function body(t) {
    return [offset(t,.855,0,.305,.367),offset(t,1.79,-.305,.65,.072),offset(t,1.79,.305,.65,.072)]
  }
  function solids(camera=false) {
    if(!unit || benchmarkScene) return []
    const t=frame(unit)
    const grip=offset(t,.58,0,.158,.233)
    return camera?[grip]:[...body(t),grip]
  }
  function intersects(b) {
    if(!b || !unit || benchmarkScene) return false
    const p=current()
    return solids().some(q=>overlaps(b,q)) || !!p && overlaps(b,footprint(p))
  }
  const near=point=>unit && !benchmarkScene && Math.hypot(point.x-unit.x,point.z-unit.z)<=6.6
  function blocks(parts,previous) {
    if(!near(parts.chassis)) return false
    const fixed=solids()
    const load=current()
    if(load) fixed.push(footprint(load))
    return parts.all.some((b,i)=>fixed.some(q=>obstructs(b,q,previous?.all[i])))
  }
  function bearing(t,p) {
    const dx=p.x-t.x,dz=p.z-t.z
    return {u:dx*t.c+dz*t.s,v:dz*t.c-dx*t.s,angle:wrap(p.a-t.a)}
  }
  function location(t,p) {
    const at=offset(t,unit.u,unit.v)
    return footprint({...at,a:wrap(t.a+unit.angle),special:p.special})
  }
  function align(p) {
    const {x,z,a}=location(frame(unit),p)
    Object.assign(p,{x,z,a})
  }
  function touchFeet(blade,b,p,previous) {
    for(const u of [-.61,0,.61]) for(const v of freight.feet(p))
      if(obstructs(blade,offset(b,u,v,.08,.08),previous)) return true
    return false
  }
  function restingFloor(p) {
    return p.active && !p.tier && !p.lost && !p.fall && !p.loose && !p.lanLoose && !p.lanBroken &&
      !p.outbound && !p.destination && !p.inbound && !p.shipped &&
      p!==cargo && p!==lanOther?.cargo && Math.hypot(p.vx,p.vz)<.01
  }
  function pickup() {
    const t=frame(unit),parts=body(t)
    for(const p of pallets) {
      if(!p.bill || !restingFloor(p)) continue
      const {u,v,angle}=bearing(t,p)
      if(u<1.8 || u>2.16 || Math.abs(v)>.15 || Math.abs(Math.sin(angle*2))>.36 ||
        freight.span(p)>1.4 && Math.abs(Math.sin(angle))>.18) continue
      const b=footprint(p)
      if(overlaps(parts[0],b) || parts.slice(1).some(f=>touchFeet(f,b,p))) continue
      if(pallets.some(q=>q!==p && q.active && (q.loose || !q.tier) && overlaps(footprint(q),b))) continue
      if(handling.taskLoad(p)) {
        const job=handling.current(),index=-p.bill.number
        if(!job || job.feed===index || job.feed2===index) continue
      }
      if(!passages.clearJack([b],null,unit.owner===1)) continue
      return p
    }
    return null
  }
  // An empty stroke is possible, but never through the edge of a badly
  // positioned pallet, a moving shipment or a load already on a truck.
  function underDeck() {
    const [,left,right]=body(frame(unit))
    return pallets.some(p=>{
      if(!p.active || p.tier && !p.loose || p===cargo || p===lanOther?.cargo) return false
      const b=footprint(p)
      return overlaps(left,b) || overlaps(right,b)
    })
  }
  function clear(t,from,load,guest) {
    const next=body(t),old=body(from)
    if(load) {
      next.push(location(t,load))
      old.push(footprint(load))
    }
    if(!passages.clearJack(next,old,guest)) return false
    if(next.some((b,i)=>semi.enters(b) || outside(b) || rackContact(b,old[i]))) return false
    for(const p of pallets) {
      if(!p.active || p===load || p===cargo || p===lanOther?.cargo ||
        p.tier && !p.loose || Math.hypot(p.x-t.x,p.z-t.z)>4.4) continue
      const b=footprint(p)
      if(obstructs(next[0],b,old[0])) return false
      if(load && obstructs(next[3],b,old[3])) return false
      for(const i of [1,2]) {
        if(!overlaps(next[i],b)) continue
        if(unit.raised || p.loose) {
          if(obstructs(next[i],b,old[i])) return false
        } else if(touchFeet(next[i],b,p,old[i])) return false
      }
    }
    return passages.path(from,t,guest)
  }

  // Parking leaves hydraulic pressure unchanged. A lost connection,
  // however, still returns the load to stock rather than abandoning it.
  function drop(ship) {
    const p=current()
    Object.assign(unit,{raised:false,load:null,number:null,u:0,v:0,angle:0})
    if(!p) return
    p.tier=0
    p.vx=p.vz=0
    reassessSupport(p,0)
    tabletDirty=true
    if(!ship) return
    noteCleanStorage(p)
    playSharedSound('floor',.24,p)
    if(!handling.taskLoad(p)) {
      const d=exits.find(d=>d.portal.visible && onExit(p,d))
      if(d && !d.load && !dockWaiting(d)) startShipment(d,p)
      else if(d) p.destination=d
    }
  }
  function release(guest=false) {
    if(!held(guest)) return
    drop(false)
    unit.owner=null
    speed=turn=0
  }
  function actions(p,guest=false) {
    if(!unit || !p || p.seat || p.board) return []
    const action=(id,label,hint,seconds,disabled)=>({id:'jack-'+id,label,hint,seconds,x:unit.x,z:unit.z,disabled})
    if(!held(guest)) {
      if(Math.hypot(p.x-unit.x,p.z-unit.z)>1.1) return []
      const reason=unit.owner!==null?'Timon déjà tenu par votre collègue.':
        !passages.path(p,unit,guest)?'Dégagez l’accès derrière le timon.':undefined
      return [action('grab','Saisir le transpalette','Z / S pousser ou tirer · Q / D tourner',.35,reason)]
    }
    const load=current(),candidate=unit.raised?null:pickup()
    const stop=Math.abs(speed)+Math.abs(turn)>.01?'Immobilisez le transpalette.':undefined
    const list=[]
    if(unit.raised) list.push(action('drop',load?'Déposer la palette':'Baisser les bras',
      load?load.bill.ref+' · Abaisser les bras au sol':'Bras levés à vide',.64,stop))
    else list.push(action('lift',candidate?'Lever la palette':'Lever les bras',
      candidate?candidate.bill.ref+' · '+candidate.mass+' kg':'À vide · Abaissez les bras pour enfourcher une palette.',
      1.35,stop || (!candidate && underDeck()?'Centrez les deux bras sous une palette libre au sol.':
        candidate?.mass>capacity?'Charge supérieure à 1 500 kg.':undefined)))
    list.push(action('release','Lâcher le timon',unit.raised?'Les bras resteront levés.':'Reprendre la marche à pied',.25,stop))
    return list
  }
  function perform(id,p,guest=false) {
    const item=actions(p,guest).find(a=>a.id===id)
    if(!item || item.disabled) return false
    speed=turn=p.speed=p.pace=p.turn=0
    if(id==='jack-grab') {
      unit.owner=Number(guest)
      p.x=unit.x;p.z=unit.z;p.face=p.yaw=unit.a
      return 'Timon en main · Espace pour lever ou baisser, E pour lâcher.'
    }
    if(id==='jack-lift') {
      const parcel=pickup()
      unit.raised=true
      if(!parcel) return 'Bras levés à vide.'
      Object.assign(unit,bearing(frame(unit),parcel),{load:parcel.id,number:parcel.bill.number})
      Object.assign(parcel,{bay:null,tiedBay:null,pushed:false,vx:0,vz:0})
      tabletDirty=true
      return parcel.bill.ref+' · Palette levée de 9,5 cm.'
    }
    if(id==='jack-drop') {
      const loaded=!!current()
      drop(true)
      return loaded?'Palette déposée · Reculez pour retirer les bras.':'Bras abaissés.'
    }
    unit.owner=null
    return unit.raised?'Transpalette stationné · Bras levés.':'Transpalette stationné.'
  }

  // Turn about the load rollers. Forward motion and yaw can each be
  // cancelled independently, so a jammed fork can still be backed out.
  function advance(p,code,dt,guest=false) {
    if(!held(guest)) return false
    if(!(dt>0)) return true
    const load=current()
    if(unit.load && !load) drop(false)
    const ratio=1/(1+(load?.mass||0)/1200)
    const push=(code&1)-((code>>2)&1),steer=((code>>3)&1)-((code>>1)&1)
    const limit=(code&16?1.88:1.42)*ratio*(push<0?.84:1)
    const previousSpeed=speed,previousTurn=turn
    speed=approach(speed,push*limit,dt*(push?2.45*ratio:4.7))
    turn=approach(turn,steer*.88*Math.sqrt(ratio),dt*4.2)
    const before=frame(unit)
    let t=before
    if(turn) {
      const a=wrap(t.a+turn*dt)
      const trial=rect(t.x+axle*(t.c-Math.cos(a)),t.z+axle*(t.s-Math.sin(a)),a)
      if(clear(trial,t,load,guest)) t=trial
      else turn=0
    }
    if(speed) {
      const trial=offset(t,speed*dt,0)
      if(clear(trial,t,load,guest)) t=trial
      else speed=0
    }
    const delta=wrap(t.a-unit.a),distance=Math.hypot(t.x-unit.x,t.z-unit.z)
    Object.assign(unit,{x:t.x,z:t.z,a:t.a,spin:wrap(unit.spin+speed*dt/.106)})
    if(load) align(load)
    if(load?.motion) {
      // The centre of rotation is at the rollers, ahead of the load.
      // Use the accepted motion, including a stop against a solid object.
      const accel=clamp((speed-previousSpeed)/dt,-12,12)
      const yawAccel=clamp((turn-previousTurn)/dt,-10,10)
      const u=unit.u-axle,v=unit.v
      freight.inertia(load,dt,turn*turn*u+yawAccel*v-accel,turn*turn*v-yawAccel*u-turn*speed,
        Math.cos(unit.angle),Math.sin(unit.angle))
    }
    Object.assign(p,{x:t.x,z:t.z,face:t.a,yaw:wrap(p.yaw+delta),turn,
      speed:distance/dt,pace:Math.abs(speed)+Math.abs(turn)})
    p.steps+=distance/operatorStride(operatorRun(p.speed))
    return true
  }

  // One rigid batch per finish and moving assembly. This uses the same
  // PBR library and geometry baker as the pallet fittings, including in
  // classic mode where the structural parts must never be hidden.
  function build() {
    const root=new THREE.Group()
    root.name='Transpalette manuel'
    const amber=material(0xff9514,'lacquer'),graphite=material(0x263645,'enamel')
    const tyre=material(0x972d20,'rubber'),rubber=material(0x161e23,'rubber')
    const steel=material(0xb7c9d6,'metal'),chrome=material(0xd8e6e9,'chrome')
    const red=material(0xe14528,'lacquer')
    function batch(parent,name,x,y,z,make) {
      const group=new THREE.Group()
      group.position.set(x,y,z)
      parent.add(group)
      detailParts(group,'jack-'+name,(bar,pin,add)=>{
        const holder=new THREE.Group()
        function panel(x,y,z,w,h,d,r,m,rz=0) {
          const g=panelBox(holder,0,0,0,w,h,d,r,m).geometry
          add(g,x,y,z,1,1,1,m,0,0,rz)
        }
        make(panel,pin,bar)
      })
      for(const mesh of group.children) {
        mesh.userData.detail=false
        mesh.visible=true
      }
      return group
    }
    const steering=batch(root,'pump',.86,0,0,(panel,pin)=>{
      pin(0,.106,0,.033,.267,steel,'z')
      panel(0,.194,0,.114,.194,.103,.015,graphite)
      pin(0,.266,0,.089,.147,graphite,'y',24)
      pin(0,.339,0,.077,.034,amber,'y',24)
      pin(0,.284,0,.032,.24,steel,'z')
      for(const z of [-.085,.085]) panel(0,.278,z,.128,.139,.032,.014,graphite)
    })
    // The front roller stays on the floor when its fork rises. A pair
    // of short links hinges down from the slot in each channel.
    const rollers=batch(root,'rollers',axle,.053,0,(panel,pin)=>{
      for(const z of [-.305,.305]) {
        pin(0,0,z,.053,.085,tyre,'z',20)
        pin(0,0,z,.036,.089,steel,'z',16)
        pin(0,0,z,.016,.111,graphite,'z',10)
        for(const s of [-1,1]) pin(.023,0,z+s*.045,.005,.003,graphite,'z')
      }
    })
    const links=batch(root,'links',axle,.053,0,(panel,pin)=>{
      for(const z of [-.305,.305]) for(const s of [-1,1]) {
        panel(-.114,0,z+s*.052,.269,.035,.01,.004,graphite)
        pin(0,0,z+s*.059,.011,.008,steel,'z',6)
      }
    })
    const wheels=batch(steering,'drive',0,.106,0,(panel,pin)=>{
      for(const s of [-1,1]) {
        pin(0,0,s*.117,.106,.063,tyre,'z',26)
        pin(0,0,s*.117,.083,.066,graphite,'z',24)
        pin(0,0,s*.117,.066,.071,steel,'z',20)
        pin(0,0,s*.144,.026,.046,graphite,'z',12)
        pin(0,0,s*.169,.018,.009,steel,'z',6)
        for(let i=0;i<5;i++) pin(Math.cos(i*1.257)*.045,Math.sin(i*1.257)*.045,
          s*.153,.009,.005,graphite,'z',8)
      }
    })
    const carriage=batch(root,'arms',0,0,0,(panel,pin,bar)=>{
      panel(1.09,.167,0,.14,.204,.747,.017,amber)
      panel(1.116,.294,0,.074,.164,.692,.017,amber)
      panel(.987,.388,0,.284,.065,.222,.018,amber)
      pin(.86,.274,0,.044,.224,chrome,'y',18)
      pin(.86,.384,0,.079,.062,graphite,'y',20)
      for(const s of [-1,1]) {
        const z=s*.305
        panel(1.66,.102,z,1.171,.084,.144,.012,amber)
        panel(2.404,.091,z,.074,.076,.143,.017,amber,-.19)
        for(const side of [-1,1])
          panel(axle,.098,z+side*.065,.153,.071,.014,.006,amber)
        panel(1.222,.205,z,.347,.072,.126,.012,amber,-.78)
        panel(1.016,.303,s*.155,.222,.08,.066,.012,amber,-.67)
        pin(1.11,.141,s*.373,.033,.015,graphite,'z')
        pin(1.11,.141,s*.381,.018,.01,steel,'z',6)
        for(const x of [1.62,2.067]) {
          pin(x,.144,z,.016,.0018,steel,'y',12)
          pin(x,.145,z,.008,.0018,graphite,'y',6)
        }
        // Recessed flanks and high-contrast chevrons at the fork tips.
        bar(1.731,.098,z+s*.072,.59,.024,.002,graphite)
        for(let i=0;i<3;i++) bar(2.113+i*.043,.145,z,.021,.002,.117,graphite,0,.22*s)
      }
    })
    const shaft=batch(root,'tiller',.87,.285,0,(panel,pin,bar)=>{
      pin(0,.374,0,.024,.73,graphite,'y',16)
      pin(0,.136,0,.032,.182,rubber,'y',16)
      pin(0,.241,0,.027,.035,amber,'y',16)
      pin(0,.645,0,.03,.067,amber,'y',16)
      panel(0,.731,0,.069,.094,.119,.022,graphite)
      pin(0,.744,0,.022,.38,graphite,'z',16)
      for(const s of [-1,1]) {
        panel(0,.821,s*.208,.05,.22,.047,.022,graphite)
        pin(0,length,s*.145,.03,.141,rubber,'z',18)
        for(const d of [.082,.207]) pin(0,length,s*d,.032,.013,amber,'z',16)
        for(let i=1;i<6;i++) pin(0,length,s*(.092+.015*i),.031,.003,rubber,'z',16)
      }
      pin(0,length,0,.024,.18,graphite,'z',16)
      panel(0,.862,0,.034,.099,.042,.011,graphite)
      panel(-.017,.869,.059,.03,.021,.099,.009,red)
      bar(-.025,.822,0,.025,.068,.018,red,0,0,.26)
    })
    scene.add(root)
    root.traverse(configureShadows)
    graphics.apply(root)
    return {root,shaft,wheels,rollers,carriage,steering,links}
  }
  const length=Math.hypot(.428,.805),restAngle=Math.atan2(.428,.805)
  function motion() {
    return unit.owner===null?null:floorWork.motion(unit.owner===1)
  }
  function angle() {
    if(unit.owner===null) return .085
    const action=motion()
    return restAngle+(action?.id==='jack-lift'?.235*Math.sin(3*Math.PI*action.progress)**2:0)
  }
  function hands(guest=false) {
    if(!held(guest)) return null
    const a=angle()
    return {x:.87-Math.sin(a)*length,y:.285+Math.cos(a)*length,z:.164}
  }
  function elevation() {
    const action=motion()
    if(action?.id==='jack-drop') return rise*(1-action.progress)
    return unit.load?rise:0
  }
  function pose(p) {
    p.model.position.set(p.x,ground+elevation(),p.z)
    p.model.rotation.set(0,-p.a,0,'YXZ')
  }
  function draw(operator) {
    if(!unit || benchmarkScene) {
      if(model) model.root.visible=false
      return
    }
    if(!model) model=build()
    const {root,shaft,wheels,rollers,carriage,steering,links}=model
    root.visible=true
    // On the guest the handle and the character use the same interpolated
    // pose. Never move the authoritative unit to render an in-between frame.
    const driver=unit.owner!==null && operator
    root.position.set(driver?driver.x:unit.x,ground,driver?driver.z:unit.z)
    root.rotation.y=driver?-driver.face:-unit.a
    shaft.rotation.z=angle()
    const action=motion(),clearance=.24-.144
    let lift=unit.raised?clearance+rise:0
    if(action?.id==='jack-lift') lift=(underDeck()?clearance:clearance+rise)*action.progress
    if(action?.id==='jack-drop') lift=unit.load?clearance+elevation():lift*(1-action.progress)
    carriage.position.y=lift
    links.rotation.z=-Math.asin((.038+lift)/.237)
    steering.rotation.y=turn*.82
    wheels.rotation.z=-unit.spin
    rollers.rotation.z=-2*unit.spin
  }
  return {place,reset,held,raised,yaw,carries,save,valid,sync,restore,solids,blocks,intersects,near,
    release,actions,perform,advance,draw,pose,hands}
})()
