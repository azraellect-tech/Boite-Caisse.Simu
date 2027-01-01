// Customer-owned loads have negative numbers. They never enter the purchase,
// dispatch or storage ledgers. Only optional jobs replace a regular call.
const handling=(()=>{
  const catalog=[
    {name:'Libérer une rangée',pay:205,kind:'clear',goods:['FO','PA'],
      brief:'Rangez M01 et M02 en B. Videz toute la rangée A, y compris les étages.'},
    {name:'Réorganiser le dépôt',pay:245,kind:'sort',goods:['TE','IM'],
      brief:'Respectez les deux adresses de rangement. M01 va au premier étage, M02 au sol.'},
    {name:'Sauver un chargement',pay:145,kind:'recover',goods:['VE'],
      brief:'Rejoignez la zone de contrôle avec la verrerie, fourches basses. Maj pour rouler au pas.'},
    {name:'Reconstituer une palette',pay:285,kind:'repack',goods:['FO','FO'],
      brief:'Posez les deux demi-lots sur les repères de l’atelier. Regroupez-les avec E puis rangez la palette complète.'},
    {name:'Déplacer une machine',pay:185,kind:'machine',goods:['MA'],
      brief:'Visez le repère jaune du moteur. Posez la machine dans le cadre, axe parallèle aux flèches.'},
    {name:'Faire un inventaire',pay:115,kind:'count',goods:['PA','TE','IN'],
      brief:'À l’arrêt et à vide, faites face à chaque référence à moins de 5 m. Appuyez sur E pour la relever.'},
    {name:'Préparer une commande mixte',pay:225,kind:'mix',goods:['IN','TE'],
      brief:'Réunissez informatique et textile dans la zone de préparation. Une référence par emplacement, puis E pour valider.'}
  ]
  // Keep the rotation of the seven internal jobs and older careers.
  const internalCount=catalog.length
  catalog.push(...semi.catalog)
  const doubleId=catalog.findIndex(t=>t.kind==='double')
  const ref=i=>'M0'+(i+1)
  const definition=j=>catalog[j.id]
  const byDay=(day,s=shift)=>s.jobs?.find(j=>j.day===day)
  const latest=(s=shift)=>s.exercise || s.jobs?.at(-1)
  function current(s=shift) {
    const j=latest(s)
    return j && !j.done?j:null
  }
  const idFor=(day,s)=>(day-planning.start(s))%internalCount
  const semiFor=(day,s)=>internalCount+(day-planning.start(s))%(doubleId-internalCount)
  // Les semi du parcours ont déjà leur place dans le budget du matin.
  // Le transporteur fixe le quai et le tapis, même si le palier a été reporté.
  function assignment(day,s=shift) {
    if(!s.paliers || !Number.isSafeInteger(day) || day<1) return null
    const program=paliers.program(day,s)
    if(!program?.activity) return null
    const id=catalog.findIndex(t=>t.incoming!==undefined && t.kind===program.activity)
    if(id<0) return null
    const powered=program.activity==='unload' || program.step===28
    return {id,dock:powered || program.activity==='swap'?semi.west.id:undefined,
      drive:powered?semi.bit(semi.west):0}
  }
  function seconds(id,dock,day,s=shift) {
    if(!s.paliers) return 0
    const program=paliers.program(day,s),planned=assignment(day,s)
    if(planned && planned.id===id && planned.dock===dock)
      return program.total-program.ordinary*program.seconds
    const task=catalog[id],n=task.goods.length
    if(task.kind==='double') return 75+n*(program.seconds+35)
    if(task.incoming===undefined) return 40+n*(program.seconds+20)
    if(equipment(day,id,dock,s)) return 30+n*(program.seconds+20)
    return 45+n*(program.seconds+(task.kind==='load'?40:35))
  }
  function offered(id,day,s,dock) {
    const planned=assignment(day,s)
    if(planned) return id===planned.id && dock===planned.dock
    if(dock!==undefined && (dock!==semi.west.id || id!==semiFor(day,s))) return false
    if(id!==idFor(day,s) && id!==semiFor(day,s) && id!==doubleId) return false
    // Le quai de secours reste disponible pour la tournée déjà signée.
    if(s.paliers && semi.bays({id,dock}).includes(semi.east) &&
      specialOrders(day,s).some(o=>o.dock===semi.east.id)) return false
    return freight.fits(day,s,seconds(id,dock,day,s))
  }
  // The carrier, not the player, supplies the equipment in career mode.
  function equipment(day,id,dock,s=shift) {
    const planned=assignment(day,s)
    if(planned && planned.id===id && planned.dock===dock) return planned.drive
    const powered=(day-planning.start(s))%2?semi.east:semi.west
    return semi.bays({id,dock}).includes(powered)?semi.bit(powered):0
  }
  const size=j=>j.packed?1:definition(j).goods.length
  const unit=i=>pallets.find(p=>p.bill?.number===-i-1)
  const carrying=p=>p && (p===cargo || lanCarrying(p) || jack.carries(p))
  const stable=p=>p?.active && !carrying(p) && !p.lost && !p.fall && !p.loose && !p.lanLoose &&
    !p.lanBroken && !p.pushed && !p.vx && !p.vz
  const scanBit=(j,i)=>!!(j.scans & (1<<i))
  const taskLoad=p=>p?.bill?.number<0
  // Stackable collars keep the full support height above each half load.
  // Remove them when both lots are packed or the slot returns to the pool.
  function collar(p,visible) {
    if(!visible) {
      p.collar?.removeFromParent()
      return
    }
    if(!p.collar) {
      const frame=p.collar=new THREE.Group()
      const edge=material(0x397985,'paint'),wood=material(0xc89154,'woodBlock')
      for(const s of [-1,1]) {
        for(const t of [-1,1]) box(frame,.665*s,.841,.665*t,.065,1.04,.065,edge)
        box(frame,.665*s,1.315,0,.066,.094,1.26,wood)
        box(frame,0,1.315,.665*s,1.26,.094,.066,wood)
      }
      frame.traverse(configureShadows)
      graphics.apply(frame)
    }
    p.model.add(p.collar)
  }
  // Six arrangements leave room to book a mission in an already stocked
  // depot. An existing pallet is never moved to make room for a client.
  function plan(j) {
    if(semi.is(j)) return semi.plan(j)
    const offset=j.layout
    const place=(r,c,tier=0)=>{
      const bay=storageRows[r].bays[(c+offset)%6]
      return {x:bay.x,z:bay.z,bay,tier,a:-Math.PI/2,label:bay.id+(tier?' · 1er':' · sol')}
    }
    const pad=(x,z,label,a=-Math.PI/2)=>({x,z,label,a,tier:0})
    const sign=offset%2?-1:1,dx=Math.floor(offset/2)*2
    const stage=pad(sign*(-7+dx),1,'Départ',Math.PI)
    const pair=[place(0,2),place(0,3)]
    const pads=label=>[pad(.25,4.7,label+' 1'),pad(3.55,4.7,label+' 2')]
    switch(definition(j).kind) {
      case 'clear': return {from:pair,to:[place(1,2),place(1,3)]}
      case 'sort': return {from:pair,to:[place(0,4,1),place(0,1)]}
      case 'recover':
        return {from:[{...stage,a:-Math.PI*.79,label:'Incident'}],to:[pad(6,-3.4,'Contrôle')]}
      case 'repack': return {from:pair,to:j.packed?[place(0,4)]:pads('Atelier')}
      case 'machine': return {from:[stage],to:[pad(sign*7,-2.4,'Socle',0)]}
      case 'count': return {from:[pair[0],place(0,4,1),place(1,3)],to:[]}
      case 'mix': return {from:[pair[0],place(0,3,1)],to:pads('Lot')}
    }
  }
  function bill(j,i) {
    const task=definition(j)
    const product=products.find(item=>item.sku===task.goods[i])
    const {goods,fragility,value}=product
    const mass=task.kind==='repack'?(j.packed?1080:540):product.mass || [720,680,820,760][i]
    const stop=semi.is(j) && plan(j).to[i].stop
    const label=semi.is(j)?{s01:stop?'ARRÊT '+stop:'RÉCEPTION'}:{}
    if(j.dock || semi.double(j)) label.semiDock=semi.assigned(j,i).id
    return {number:-1-i,ref:ref(i),goods,fragility,value,mass,client:task.name,dock:null,...label,
      day:j.day,due:null,half:task.kind==='repack' && !j.packed,incident:task.kind==='recover'}
  }
  function empty(site) {
    const b=rect(site.x,site.z,site.a,.78,.78)
    const occupied=parts=>parts?.all.some(s=>overlaps(s,b))
    return (site.depth || !outside(b)) && !rackContact(b) && !passages.blocksPallet(b,null,site.tier) &&
      !occupied(shapes(rect(x,z,heading))) && !occupied(opposingTruck()) &&
      !pallets.some(p=>(p.active || p.inbound || p.fall) && overlaps(footprint(p),b))
  }
  const usable=p=>!p.active && !p.inbound && !p.outbound && !p.fall && !p.loose
  function placeUnit(j,i,site) {
    const p=pallets.find(usable) || addPallet()
    recycle(p)
    assignShipment(p,bill(j,i))
    Object.assign(p,{x:site.x,z:site.z,a:site.a,tier:site.tier,active:true})
    if(p.bill.incident) p.damage=.52
    locateStock(p)
    return p
  }
  function create(day,id,layout,dock,drive) {
    const j={day,id,layout,scans:0,missing:0,packed:false}
    if(semi.is(j)) j.ramp=-1
    if(semi.double(j)) j.ramp2=-1
    if(dock===semi.west.id) j.dock=dock
    if(drive) j.drive=drive
    return j
  }
  function practice(request) {
    if(request==null) return
    const j=shift.exercise=create(shift.day,request.id??request,0,request.dock,request.drive)
    const {from}=plan(j)
    from.forEach((site,i)=>placeUnit(j,i,site))
    if(semi.is(j)) {
      const d=semi.primary(j)
      x=definition(j).incoming?d.x-d.side*5.3:from[0].x-d.side*4.1
      z=d.z
      heading=from[0].a
      return
    }
    const first=from[0]
    heading=definition(j).kind==='recover'?Math.PI:first.a
    x=first.x-4.1*Math.cos(heading)
    z=first.z-4.1*Math.sin(heading)
    if(definition(j).kind==='machine') z+=.14
  }
  function equipped(task) {
    return !['sort','mix','count'].includes(task.kind) || yard.catalog.some(v=>v.tier>0 && yard.owned(v.id))
  }
  function eligible(day) {
    if(day!==shift.day || shift.onDuty===false || current()) return false
    if(!assignment(day)) return freight.windowOpen(day)
    return careerMode && shift.elapsed<closing && !byDay(day) && !shift.specials?.includes(day)
  }
  function begin(day,id,dock) {
    if(id===undefined) {
      const planned=assignment(day)
      id=planned?.id ?? idFor(day,shift)
      if(planned) dock=planned.dock
    }
    if(lanRole==='guest' || !eligible(day) || !offered(id,day,shift,dock) || !equipped(catalog[id])) return false
    if(semi.bays({id,dock}).includes(semi.east) && (reliefDock.load ||
      pallets.some(p=>p.active && p.destination===reliefDock))) return false
    if(poolLimit-pallets.length+pallets.filter(usable).length<catalog[id].goods.length) return false
    for(let n=0;n<6;n++) {
      const j=create(day,id,(n+Math.floor((day-planning.start(shift))/internalCount))%6,dock,equipment(day,id,dock))
      const {from,to}=plan(j)
      if(!from.every(empty) || semi.is(j) && !to.every(t=>t.depth || empty(t))) continue
      j.start=shift.elapsed
      ;(shift.jobs??=[]).push(j)
      from.forEach((site,i)=>placeUnit(j,i,site))
      schedules.delete(shift.supply)
      if(!assignment(day)) replaceDailyOrder(day,freight.alternative(day).slot,true)
      renderDeliveryHud()
      changed()
      return true
    }
    return false
  }
  function changed() {
    tabletDirty=true
    if(lanRole==='host') notifyLanBusiness()
    if(careerMode) {
      updateCash()
      saveCareer()
    }
    update()
  }
  function replaced(day,slot,s) {
    return byDay(day,s) && freight.alternative(day,s)?.slot===slot
  }
  function removed(s) {
    return s.jobs?.filter(j=>!assignment(j.day,s) &&
      (j.day<s.day || j.day>=s.dailyOrdersFrom || s.elapsed>=freight.alternative(j.day,s)?.at)).length || 0
  }
  function lost(p) {
    const j=current()
    if(!j || !taskLoad(p) || contratsCour.is(p)) return
    const bit=1<<(-1-p.bill.number)
    if(semi.is(j)) {
      const field=semi.feedKey(semi.assigned(j,-1-p.bill.number))
      if(j[field]===-p.bill.number) delete j[field]
    }
    j.missing|=bit
    j.scans&=~bit
    if(lanRole==='host') notifyLanBusiness()
    tabletDirty=true
  }
  function inPlace(j,i,p,target) {
    if(definition(j).kind==='count') return scanBit(j,i)
    if(!stable(p)) return false
    if(semi.is(j)) return semi.placed(p,target)
    if(definition(j).kind==='clear') return p.bay?.row===rows[1] && fullyInside(footprint(p),p.bay)
    if(p.tier!==target.tier) return false
    if(target.bay) return fullyInside(footprint(p),target.bay)
    const reach=.70*(Math.abs(Math.cos(p.a))+Math.abs(Math.sin(p.a)))
    return Math.max(Math.abs(p.x-target.x),Math.abs(p.z-target.z))+reach<=1.26 &&
      (definition(j).kind!=='machine' || Math.abs(Math.sin(p.a-target.a))<.26)
  }
  function aimed(driver,p) {
    if(!stable(p) || driver.cargo) return false
    const dx=p.x-driver.x,dz=p.z-driver.z,d=Math.hypot(dx,dz)
    return d<=5 && d>.2 && dx*Math.cos(driver.heading)+dz*Math.sin(driver.heading)>.87*d
  }
  function progress(j,driver,dock=semi.is(j)?semi.focus(j,driver):null) {
    const {from,to}=plan(j),kind=definition(j).kind
    const allItems=from.slice(0,size(j)).map((site,i)=>{
      const p=unit(i),target=to[i]
      return {i,p,site,target,done:inPlace(j,i,p,target)}
    })
    const items=dock?allItems.filter(it=>it.target.dock===dock.id):allItems
    const missing=dock?j.missing & semi.mask(j,dock):j.missing
    const ramp=dock?semi.time(j,dock):undefined
    const pending=items.filter(it=>!it.done)
    const first=pending.find(it=>it.p===driver.cargo) ||
      (kind==='count' && pending.find(it=>aimed(driver,it.p))) ||
      pending.find(it=>it.p && !carrying(it.p)) || pending[0]
    const extra=kind==='clear' && pallets.find(p=>p.active && !taskLoad(p) && !p.lost && !p.outbound &&
      overlaps(footprint(p),rows[0].bounds))
    const blocked=items.some(({p})=>p && (carrying(p) || !stable(p)))
    const inserted=parts=>parts?.blades.some(b=>items.some(({p})=>p && overlaps(b,footprint(p))))
    const unsafe=blocked || inserted(shapes(rect(x,z,heading))) || inserted(opposingTruck())
    const manifest=dock?semi.review(items,dock):null
    const ready=!pending.length && !extra && !unsafe && !missing && !(dock && j[semi.feedKey(dock)]) &&
      (!manifest || ((ramp===2 || ramp===5) && manifest.complete && manifest.ordered &&
        manifest.balanced && semi.clear(dock,j)))
    return {items,allItems,dock,ramp,missing,first,extra,ready,unsafe,manifest,count:items.length-pending.length}
  }
  function act(day,driver) {
    const j=current()
    if(lanRole==='guest' || !j || day!==j.day || (careerMode && shift.elapsed>=closing) ||
      Math.abs(driver.velocity)>.05 || Math.abs(driver.omega)>.04 || driver.truckPose || driver.cargo) return false
    const {items,first,ready,dock,ramp,missing}=progress(j,driver)
    const task=definition(j)
    if(dock && ramp!==2) {
      if(ramp!==-1 || !semi.canAct(driver,dock) || !semi.clear(dock,j)) return false
      j[semi.key(j,dock)]=0
    } else if(missing) {
      const lost=items.find(it=>missing & (1<<it.i))
      if(!lost || lost.p || !empty(lost.site) || (!pallets.some(usable) && pallets.length===poolLimit)) return false
      placeUnit(j,lost.i,lost.site)
      j.missing&=~(1<<lost.i)
    } else if(task.kind==='count') {
      if(first) {
        if(!aimed(driver,first.p)) return false
        countUnit(j,first.i,items)
      } else if(ready) finish(j,items)
      else return false
    } else if(!ready) return false
    else if(dock) {
      if(!semi.canAct(driver,dock)) return false
      j[semi.key(j,dock)]=3
    } else if(task.kind==='repack' && !j.packed) {
      j.packed=true
      // Combining two half-lots must not repair the more damaged half.
      items[0].p.wear=Math.max(items[0].p.wear,items[1].p.wear)
      items[0].p.hit ||= items[1].p.hit
      recycle(items[1].p)
      assignShipment(items[0].p,bill(j,0))
      // The reference is unchanged but the mass and the carton both change.
      if(lanRole==='host') fullFrame=0
    } else finish(j,items)
    playSharedSound('confirm',.57,driver)
    changed()
    return true
  }
  // Both the driver's reader and the hand scanner credit the same label.
  // Completion still requires every fork to be clear of the stock.
  function countUnit(j,i,items) {
    j.scans|=1<<i
    if(progress(j,{x,z,heading,cargo}).ready) finish(j,items)
  }
  function scan(p) {
    const j=current(),i=-1-p.bill.number
    if(lanRole==='guest' || !j || definition(j).kind!=='count' || !taskLoad(p) || contratsCour.is(p) ||
       !stable(p) || unit(i)!==p || scanBit(j,i) || (careerMode && shift.elapsed>=closing)) return false
    const {items}=progress(j,{x,z,heading,cargo})
    countUnit(j,i,items)
    changed()
    return true
  }
  function finish(j,items) {
    for(const {p} of items) recycle(p)
    j.done=shift.day
    j.time=shift.elapsed
    if(careerMode) advanceCampaign(statement(shift.day))
  }
  function advanceDock(dt) {
    semi.step(latest(),dt,finish,changed)
  }
  function validJob(j) {
    if(!j || !Number.isInteger(j.id) || !catalog[j.id] || !Number.isSafeInteger(j.day) || j.day<1 ||
      !Number.isInteger(j.layout) || j.layout<0 || j.layout>5 || typeof j.packed!=='boolean' ||
      (j.packed && definition(j).kind!=='repack') || !semi.valid(j)) return false
    const mask=(1<<size(j))-1
    return [j.missing,j.scans].every(n=>Number.isInteger(n) && n>=0 && n<=mask) &&
      !(j.scans & j.missing) && (definition(j).kind==='count' || !j.scans) &&
      (j.done===undefined || (Number.isSafeInteger(j.done) && j.done>=j.day && !j.missing &&
        Number.isFinite(j.time) && j.time>=0 && j.time<closing &&
        (definition(j).kind!=='count' || j.scans===mask) && (definition(j).kind!=='repack' || j.packed)))
  }
  function valid(s,elapsed=s.elapsed) {
    if(s.exercise!==undefined) return false
    if(s.jobs===undefined) return true
    if(!Array.isArray(s.jobs) || s.jobs.length>s.day) return false
    let previous=null
    for(const j of s.jobs) {
      if(!validJob(j) || j.day>s.day || (previous && (!previous.done || j.day<=previous.day ||
        j.day<previous.done || (j.day===previous.done && j.start<previous.time))) ||
        !offered(j.id,j.day,s,j.dock) || s.specials?.includes(j.day)) return false
      if(s.paliers && (j.drive||0)!==equipment(j.day,j.id,j.dock,s)) return false
      const deadline=assignment(j.day,s) || j.day>=s.dailyOrdersFrom?closing:freight.alternative(j.day,s)?.at
      if(!Number.isFinite(deadline) || !Number.isFinite(j.start) || j.start<0 || j.start>=deadline ||
        (j.day===s.day && j.start>elapsed) || (j.done && (j.done>s.day ||
        j.done===j.day && j.time<j.start || j.done===s.day && j.time>elapsed))) return false
      previous=j
    }
    return true
  }
  function validLoads(s) {
    const j=current(s.shift)
    const loads=s.pallets.filter(p=>taskLoad(p) && (!s.cour || !contratsCour.is(p)))
    if(!j) return !loads.length
    if(loads.some(p=>p.bill.number < -size(j) || p.destination || p.shipped || p.inbound ||
      s.exits.some(d=>d.load===p.id))) return false
    for(let i=0;i<size(j);i++) {
      const p=loads.find(p=>p.bill.number===-1-i)
      if(semi.double(j) && semi.time(j,semi.assigned(j,i))>=5) {
        if(p) return false
        continue
      }
      const missing=!!(j.missing & (1<<i))
      if(!p) {if(!missing) return false;continue}
      const expected=bill(j,i)
      if(p.bill.semiDock!==expected.semiDock) return false
      if(!Object.keys(expected).every(key=>p.bill[key]===expected[key]) ||
        p.bill.code!==undefined || p.bill.received!==undefined ||
        !!(p.lost || p.loose?.broken || p.fall)!==missing || !missing && !p.active) return false
    }
    return true
  }
  return {catalog,ref,definition,byDay,latest,current,idFor,size,taskLoad,plan,bill,collar,practice,unit,stable,equipment,
    eligible,equipped,assignment,seconds,offered,begin,replaced,removed,lost,progress,aimed,scan,act,valid,validJob,validLoads,semiFor,doubleId,advanceDock}
})()
