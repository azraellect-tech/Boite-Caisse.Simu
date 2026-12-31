// The tiller is the only control point. Local +X follows the two forks,
// +Z points right. The same physical pallet remains in its inventory slot.
const jack=(()=>{
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  const axle=2.31,rise=.095,jackClearance=.24-.144,capacity=1500
  // L'outil reste lié au joueur, y compris lors d'un changement de véhicule.
  const units=Array(4).fill(null),drives=Array.from(units,()=>({speed:0,turn:0}))
  const held=(guest=false)=>!!units[lanSlot(guest)]
  const raised=(guest=false)=>!!units[lanSlot(guest)]?.raised
  const yaw=(guest=false)=>units[lanSlot(guest)]?.a??null
  const state=(guest=false)=>units[lanSlot(guest)]?{...units[lanSlot(guest)]}:null
  const carrier=p=>p && units.find(u=>u && u.load===p.id && u.number===p.bill?.number)
  const carries=p=>!!carrier(p)
  const frame=s=>rect(s.x,s.z,s.a)
  function current(unit) {
    if(!unit?.load) return null
    const p=pallets[unit.load-1]
    return p?.active && carrier(p)===unit?p:null
  }
  function hide(drive) {
    const root=drive.model?.root
    if(root?.parent) root.removeFromParent()
  }
  function clearSlot(i) {
    hide(drives[i])
    units[i]=null
    drives[i].turn=drives[i].speed=0
  }
  function reset() {
    units.forEach((_,i)=>clearSlot(i))
  }
  const save=()=>units.some(Boolean)?units.map((_,i)=>state(i)):null
  // Accept the former shared jack, including a parked unit, and two-player saves.
  const saved=s=>s==null?[]:Array.isArray(s)?s.filter(Boolean):[s]
  function validUnit(s) {
    if(!s || ![s.x,s.z,s.a,s.u,s.v,s.angle,s.spin].every(Number.isFinite) ||
      !depotPlan.validPoint(s.x,s.z) || Math.abs(s.a)>Math.PI ||
      Math.abs(s.spin)>Math.PI || ![null,0,1,2,3].includes(s.owner)) return false
    if(s.raised!==undefined && typeof s.raised!=='boolean') return false
    if(s.load===null) return s.number===null && s.u===0 && s.v===0 && s.angle===0
    return (s.raised===true || s.raised===undefined && s.owner!==null) &&
      Number.isInteger(s.load) && s.load>=1 && s.load<=poolLimit &&
      Number.isSafeInteger(s.number) && s.number!==0 && s.u>=1.8 && s.u<=2.16 &&
      Math.abs(s.v)<=.15 && Math.abs(s.angle)<=Math.PI
  }
  function valid(data) {
    if(data==null) return true
    if(!Array.isArray(data)) return validUnit(data)
    if(data.length!==2 && data.length!==units.length) return false
    for(let i=0;i<data.length;i++) {
      const s=data[i]
      if(s!==null && (!validUnit(s) || s.owner!==i)) return false
      if(s?.load && data.some((item,j)=>j<i && item?.load===s.load)) return false
    }
    return true
  }
  function sync(data) {
    if(!valid(data)) return
    const list=saved(data)
    for(let i=0;i<units.length;i++) {
      const s=list.find(q=>q.owner===i)
      if(s) units[i]={...s,raised:s.raised??!!s.load}
      else if(units[i]) clearSlot(i)
    }
  }
  function restore(data) {
    reset()
    sync(data)
    // A former parked jack has no owner. Its load is already restored
    // on the floor by the stock ledger. Never claim it for another driver.
    for(const unit of units) {
      if(!unit?.load) continue
      const p=current(unit)
      if(!p || !restingFloor(p) || p.mass>capacity) {clearSlot(unit.owner);continue}
      const expected=location(frame(unit),unit,p)
      if(Math.hypot(p.x-expected.x,p.z-expected.z)>.03 || Math.abs(wrap(p.a-expected.a))>.01) {
        clearSlot(unit.owner)
        continue
      }
      p.bay=p.tiedBay=null
      align(unit,p)
    }
  }

  // Distinct contact volumes for the pump casing, blades and tiller.
  function body(t) {
    return [offset(t,.855,0,.305,.367),offset(t,1.79,-.305,.65,.072),offset(t,1.79,.305,.65,.072),
      offset(t,.58,0,.158,.233)]
  }
  // The tool swings past the right hip while still small. Check its
  // path only on deployment so a driver can always fold it away again.
  function deployment(t) {
    return [...body(t),offset(t,-.365,.44,.175,.245),offset(t,.04,.605,.40,.285),
      offset(t,.60,.4,.35,.4)]
  }
  function solids(camera=false,skip=null) {
    const list=[]
    if(benchmarkScene) return list
    for(const unit of units) {
      if(!unit || skip!==null && unit.owner===lanSlot(skip)) continue
      const parts=body(frame(unit))
      if(camera) list.push(parts[3])
      else list.push(...parts)
    }
    return list
  }
  const near=point=>!benchmarkScene && units.some(u=>u && Math.hypot(point.x-u.x,point.z-u.z)<=6.6)
  function obstacles() {
    const fixed=solids()
    for(const unit of units) {
      const p=current(unit)
      if(p) fixed.push(footprint(p))
    }
    return fixed
  }
  function intersects(b) {
    return !!b && !benchmarkScene && units.some(Boolean) && obstacles().some(q=>overlaps(b,q))
  }
  function blocks(parts,previous) {
    if(!near(parts.chassis)) return false
    const fixed=obstacles()
    return parts.all.some((b,i)=>fixed.some(q=>obstructs(b,q,previous?.all[i])))
  }
  function struck(parts,previous,speed,load) {
    if(speed<1 || !near(parts.chassis)) return
    for(const unit of units) {
      const p=current(unit)
      if(!p) continue
      const b=footprint(p)
      if(parts.all.some((part,i)=>obstructs(part,b,previous.all[i]))) markImpact(p,speed)
    }
    if(load && obstacles().some(q=>obstructs(parts.load,q,previous.load))) markImpact(load,speed)
  }
  function bearing(t,p) {
    const dx=p.x-t.x,dz=p.z-t.z
    return {u:dx*t.c+dz*t.s,v:dz*t.c-dx*t.s,angle:wrap(p.a-t.a)}
  }
  function location(t,unit,p) {
    const at=offset(t,unit.u,unit.v)
    return footprint({...at,a:wrap(t.a+unit.angle),special:p.special})
  }
  function align(unit,p) {
    const {x,z,a}=location(frame(unit),unit,p)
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
      p!==cargo && !lanCarrying(p) && Math.hypot(p.vx,p.vz)<.01
  }
  function pickup(unit) {
    const t=frame(unit),parts=body(t)
    for(const p of pallets) {
      if(!p.bill || carries(p) || !restingFloor(p) || importsYard.clampOnly(p)) continue
      const {u,v,angle}=bearing(t,p)
      if(u<1.8 || u>2.16 || Math.abs(v)>.15 || Math.abs(Math.sin(angle*2))>.36 ||
        freight.span(p)>1.4 && Math.abs(Math.sin(angle))>.18) continue
      const b=footprint(p)
      if(overlaps(parts[0],b) || parts.slice(1).some(f=>touchFeet(f,b,p))) continue
      if(pallets.some(q=>q!==p && q.active && (q.loose || !q.tier) && overlaps(footprint(q),b))) continue
      if(handling.taskLoad(p) && !contratsCour.is(p)) {
        const job=handling.current(),index=-p.bill.number
        if(!job || job.feed===index || job.feed2===index) continue
      }
      if(!passages.clearJack([b],null,unit.owner)) continue
      return p
    }
    return null
  }
  // An empty stroke is possible, but never through the edge of a badly
  // positioned pallet, a moving shipment or a load already on a truck.
  function underDeck(unit) {
    const [,left,right]=body(frame(unit))
    return pallets.some(p=>{
      if(!p.active || p.tier && !p.loose || p===cargo || lanCarrying(p)) return false
      const b=footprint(p)
      return overlaps(left,b) || overlaps(right,b)
    })
  }
  function clear(t,from,load,guest,speed=0) {
    const unit=units[lanSlot(guest)]
    const next=from?body(t):deployment(t),old=from?body(from):[]
    if(load) {
      next.push(location(t,unit,load))
      old.push(footprint(load))
    }
    if(Math.abs(t.x-sideWall)<4) {
      const raised=unit?.raised?jackClearance+rise:0
      next[0].gateTop=ground+.58+raised
      next[1].gateTop=next[2].gateTop=ground+.15+raised
      next[3].gateTop=ground+1.23
      if(load) next.at(-1).gateTop=ground+palletHeight+rise
    }
    // Only the moving tool can damage goods. A deployment preview has
    // no speed, and a collision at the handle never counts against a load.
    function stop(i,p) {
      if(speed>=1) {
        if(p) markImpact(p,speed)
        if(load && i===next.length-1) markImpact(load,speed)
      }
      return false
    }
    if(!passages.clearJack(next,old,guest)) {
      if(load && speed>=1 && !passages.clearJack([next.at(-1)],[old.at(-1)],guest)) return stop(next.length-1)
      return false
    }
    const obstacle=next.findIndex((b,i)=>semi.enters(b) || outside(b,guest) || rackContact(b,old[i]) || !from && inRack(b))
    if(obstacle>=0) return stop(obstacle)
    for(const p of pallets) {
      if(!p.active || p===load || p===cargo || lanCarrying(p) ||
        p.tier && !p.loose || Math.hypot(p.x-t.x,p.z-t.z)>4.4) continue
      const b=footprint(p)
      if(obstructs(next[0],b,old[0])) return stop(0,p)
      for(let i=3;i<next.length;i++) if(obstructs(next[i],b,old[i])) return stop(i,p)
      for(const i of [1,2]) {
        if(!overlaps(next[i],b)) continue
        if(unit?.raised || p.loose || p.lanLoose || carries(p) || !from && !restingFloor(p)) {
          if(obstructs(next[i],b,old[i])) return stop(i,p)
        } else if(touchFeet(next[i],b,p,old[i])) return stop(i,p)
      }
    }
    return !from || passages.path(from,t,guest)
  }
  function deployable(p,guest) {
    const t=rect(p.x,p.z,p.yaw)
    if(!clear(t,null,null,guest)) return false
    // The host serialises requests. A pending action reserves the space
    // for the other player's unfolding jack, not the whole warehouse.
    for(let i=0;i<units.length;i++) {
      const other=walking.remoteAt(i)
      if(!other || i===lanSlot(guest) || floorWork.motion(i)?.id!=='jack-grab') continue
      const queued=deployment(rect(other.x,other.z,other.yaw))
      if(deployment(t).some(b=>queued.some(q=>overlaps(b,q)))) return false
    }
    return true
  }
  function drop(unit,ship) {
    const p=current(unit)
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
    const unit=units[lanSlot(guest)]
    if(unit) drop(unit,false)
    clearSlot(lanSlot(guest))
  }
  function actions(p,guest=false) {
    if(!p || p.seat || p.board) return []
    const unit=units[lanSlot(guest)]
    const action=(id,label,hint,seconds,disabled)=>({id:'jack-'+id,label,hint,seconds,x:p.x,z:p.z,disabled})
    if(!unit) {
      const reason=deployable(p,guest)?undefined:'Dégagez la droite et les 2,45 m devant vous, ou alignez les bras sous la palette.'
      return [action('grab','Sortir le transpalette','Orientez le regard dans le sens des fourches.',1.65,reason)]
    }
    const {speed,turn}=drives[lanSlot(guest)]
    const load=current(unit),candidate=unit.raised?null:pickup(unit)
    const stop=Math.abs(speed)+Math.abs(turn)>.01?'Immobilisez le transpalette.':undefined
    const list=[]
    if(unit.raised) list.push(action('drop',load?'Déposer la palette':'Baisser les bras',
      load?load.bill.ref+' · Abaisser les bras au sol':'Bras levés à vide',.64,stop))
    else list.push(action('lift',candidate?'Lever la palette':'Lever les bras',
      candidate?candidate.bill.ref+' · '+candidate.mass+' kg':'À vide · Abaissez les bras pour enfourcher une palette.',
      1.35,stop || (!candidate && underDeck(unit)?'Centrez les deux bras sous une palette libre au sol.':
        candidate?.mass>capacity?'Charge supérieure à 1 500 kg.':undefined)))
    list.push(action('release','Ranger le transpalette','Reprendre la marche à pied.',1.65,
      stop || (load?'Déposez la palette avec Espace avant de ranger le transpalette.':undefined)))
    return list
  }
  function perform(id,p,guest=false) {
    const item=actions(p,guest).find(a=>a.id===id)
    if(!item || item.disabled) return false
    const index=lanSlot(guest)
    drives[index].speed=drives[index].turn=p.speed=p.pace=p.turn=0
    if(id==='jack-grab') {
      const a=wrap(p.yaw)
      units[index]={x:p.x,z:p.z,a,owner:index,raised:false,load:null,number:null,u:0,v:0,angle:0,spin:0}
      p.face=p.yaw=a
      return 'Timon en main · Espace pour lever ou baisser, E pour ranger.'
    }
    const unit=units[index]
    if(id==='jack-lift') {
      const parcel=pickup(unit)
      unit.raised=true
      if(!parcel) return 'Bras levés à vide.'
      Object.assign(unit,bearing(frame(unit),parcel),{load:parcel.id,number:parcel.bill.number})
      Object.assign(parcel,{bay:null,tiedBay:null,pushed:false,vx:0,vz:0})
      tabletDirty=true
      return parcel.bill.ref+' · Palette levée de 9,5 cm.'
    }
    if(id==='jack-drop') {
      const loaded=!!current(unit)
      drop(unit,true)
      return loaded?'Palette déposée · Reculez pour retirer les bras.':'Bras abaissés.'
    }
    clearSlot(index)
    return 'Transpalette rangé.'
  }

  // Turn about the load rollers. Forward motion and yaw can each be
  // cancelled independently, so a jammed fork can still be backed out.
  function advance(p,code,dt,guest=false) {
    if(!held(guest)) return false
    if(!(dt>0)) return true
    const unit=units[lanSlot(guest)],drive=drives[lanSlot(guest)]
    let {speed,turn}=drive
    const load=current(unit)
    if(unit.load && !load) drop(unit,false)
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
      if(clear(trial,t,load,guest,Math.abs(turn)*axle)) t=trial
      else turn=0
    }
    if(speed) {
      const trial=offset(t,speed*dt,0)
      if(clear(trial,t,load,guest,Math.abs(speed))) t=trial
      else speed=0
    }
    const delta=wrap(t.a-unit.a),distance=Math.hypot(t.x-unit.x,t.z-unit.z)
    Object.assign(unit,{x:t.x,z:t.z,a:t.a,spin:wrap(unit.spin+speed*dt/.106)})
    drive.speed=speed
    drive.turn=turn
    if(load) align(unit,load)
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
    root.traverse(configureShadows)
    return {root,shaft,wheels,rollers,carriage,steering,links}
  }
  const length=Math.hypot(.428,.805),restAngle=Math.atan2(.428,.805)
  // The hand path and the tool share this grip-centred transform. The
  // miniature clears the belt on the right, unfolds down to the floor,
  // then extends its channels horizontally between the pallet blocks.
  // Time, grip x/y/z, yaw, pitch, length/height/width in operator space.
  const wheelsDown=.85,pumpStrokes=3
  const unfolding=[
    [.345,-.313,.875,.202,Math.PI,.52,.001,.001,.001],
    [.36,-.348,.88,.2332,Math.PI,.52,.05,.05,.05],
    [.44,-.286,.97,.357,2.4,.31,.12,.15,.13],
    [.54,.06,1.116,.438,1.08,.22,.21,.24,.25],
    [.635,.322,1.033,.205,.28,.12,.272,.43,.48],
    [.70,.4,.96,.033,0,0,.305,.61,.72],
    [.79,.442,.85,0,0,0,.36,.778,1],
    [wheelsDown,.442,1.09,0,0,0,1,1,1],
    [.887,.442,1.044,0,0,0,1,.958,1],
    [.928,.442,1.106,0,0,0,1,1.014,1],
    [1,.442,1.09,0,0,0,1,1,1]
  ]
  function gesture(id,progress) {
    const t=id==='jack-release'?1-progress:progress
    let i=1
    while(i<unfolding.length-1 && t>unfolding[i][0]) i++
    const a=unfolding[i-1],b=unfolding[i]
    const f=THREE.MathUtils.smoothstep(t,a[0],b[0])
    const [,x,y,z,yaw,pitch,sx,sy,sz]=a.map((v,k)=>v+(b[k]-v)*f)
    const hand=sign=>({x:x-sign*.164*sz*Math.sin(yaw),y,z:z+sign*.164*sz*Math.cos(yaw)})
    return {x,y,z,yaw,pitch,sx,sy,sz,left:hand(-1),right:hand(1),visible:t>.345}
  }
  function angle(action) {
    return restAngle+(action?.id==='jack-lift'?.235*Math.sin(pumpStrokes*Math.PI*action.progress)**2:0)
  }
  // The host crosses each cue once. Position the hydraulic sounds at the
  // tiller pivot and the landing between the two wheel sets.
  function cues(guest,run,before) {
    const crossed=t=>before<t && run.progress>=t
    if(run.id==='jack-grab' && crossed(wheelsDown))
      playSharedSound('jackLand',.4,offset(rect(run.x,run.z,run.face),1.48,0))
    const unit=units[lanSlot(guest)]
    if(!unit) return
    if(run.id==='jack-lift') {
      for(let i=0;i<pumpStrokes;i++) {
        if(!crossed((i+.07)/pumpStrokes)) continue
        const load=pickup(unit)
        const level=load?.28+.065*load.mass/capacity:.19
        playSharedSound('jackPump'+i,level,offset(frame(unit),.87,0))
      }
    } else if(run.id==='jack-drop' && crossed(.01)) {
      playSharedSound('jackValve',current(unit)?.30:.18,offset(frame(unit),.87,0))
    }
  }
  function sound(channels) {
    for(let i=0;i<units.length;i++) {
      const unit=units[i]
      if(!unit) continue
      const p=walking.remoteAt(i)
      if(!p || p.board || p.seat || p.fall || floorWork.tucking(i) || p.speed<=.01) continue
      // Operator speed includes the arc about the load rollers. A pivot
      // moves the steering wheels over a shorter arc, even with zero spin.
      const straight=Math.sqrt(Math.max(0,p.speed**2-(axle*p.turn)**2))
      const speed=Math.hypot(straight,(axle-.87)*p.turn)
      const pace=Math.min(1,speed/1.88),weight=(current(unit)?.mass||0)/capacity
      const level=(.155+.12*weight)*Math.sqrt(pace)
      channels.push(['jackRoll'+i,'jackRoll',level,.6+.65*pace-.06*weight,offset(frame(unit),1.48,0)])
    }
  }
  function hands(guest=false) {
    if(!held(guest)) return null
    const a=angle(floorWork.motion(guest))
    return {x:.87-Math.sin(a)*length,y:.285+Math.cos(a)*length,z:.164}
  }
  function elevation(unit) {
    const action=floorWork.motion(unit.owner)
    if(action?.id==='jack-drop') return rise*(1-action.progress)
    return unit.load?rise:0
  }
  function pose(p) {
    p.model.position.set(p.x,ground+elevation(carrier(p)),p.z)
    p.model.rotation.set(0,-p.a,0,'YXZ')
  }
  function drawOne(guest,operator) {
    const drive=drives[lanSlot(guest)],unit=units[lanSlot(guest)],action=floorWork.motion(guest)
    const changing=action?.id==='jack-grab' || action?.id==='jack-release'
    const g=changing && operator && gesture(action.id,action.progress)
    if(benchmarkScene || (g?!g.visible:!unit)) return hide(drive)
    const model=drive.model??=build()
    const {root,shaft,wheels,rollers,carriage,steering,links}=model
    if(!root.parent) {
      graphics.apply(root)
      root.name=guest?'Transpalette invité':'Transpalette manuel'
      scene.add(root)
    }
    // Use the interpolated performer on a client. Position the grip with
    // the same transform as the hands, before unfolding around its centre.
    if(g) {
      const a=operator.face,c=Math.cos(a),s=Math.sin(a)
      root.rotation.set(0,-a-g.yaw,g.pitch,'YXZ')
      root.scale.set(g.sx,g.sy,g.sz)
      root.position.set(-.442*g.sx,-1.09*g.sy,0).applyQuaternion(root.quaternion)
      root.position.x+=operator.x+c*g.x-s*g.z
      root.position.z+=operator.z+s*g.x+c*g.z
      root.position.y+=ground+g.y
    } else {
      const p=operator || unit
      root.scale.setScalar(1)
      root.position.set(p.x,ground,p.z)
      root.rotation.set(0,-(p.face??unit.a),0,'YXZ')
    }
    shaft.rotation.z=angle(action)
    let lift=unit?.raised?jackClearance+rise:0
    if(action?.id==='jack-lift' && unit) lift=(underDeck(unit)?jackClearance:jackClearance+rise)*action.progress
    if(action?.id==='jack-drop' && unit) lift=unit.load?jackClearance+elevation(unit):lift*(1-action.progress)
    if(action?.id==='jack-release') lift*=1-THREE.MathUtils.smoothstep(action.progress,0,.15)
    carriage.position.y=lift
    links.rotation.z=-Math.asin((.038+lift)/.237)
    steering.rotation.y=drive.turn*.82
    wheels.rotation.z=-(unit?.spin||0)
    rollers.rotation.z=2*wheels.rotation.z
  }
  function draw(pedestrian) {
    const self=lanSelf()
    for(let i=0;i<units.length;i++) {
      if(!units[i] && !drives[i].model && !floorWork.motion(i)) continue
      const p=i===self?pedestrian || walking.state:
        lanRole==='guest'?lanTruckAt(i)?.pedestrian:walking.remoteAt(i)
      drawOne(i,p)
    }
  }
  return {reset,held,raised,yaw,carries,state,save,saved,valid,sync,restore,solids,blocks,struck,intersects,near,gesture,
    release,actions,perform,advance,draw,pose,hands,cues,sound}
})()
