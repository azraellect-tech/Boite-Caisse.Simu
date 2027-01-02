// Cour extérieure. Les palettes sont confiées par un client et ne font
// jamais partie des réceptions, du stock acheté ou des ventes du dépôt.
const contratsCour=(()=>{
  const offers=[
    {kind:'conteneur',name:'Sortie de conteneur',sku:'BO',ref:'BC1',reward:120,limit:210,
      text:'Attendez la dépose. À pied, ouvrez les deux portes avec E. Sortez la bobine en marche arrière et posez-la dans la case du hall 02.',
      icon:'M3 9 23 5 41 10 41 24 22 29 3 24Z M3 9 22 14 41 10 M22 14V29 M8 13V22 M13 14V23 M18 15V24 M27 16V25 M32 15V24 M37 14V23'},
    {kind:'lateral',name:'Sous le rideau',sku:'TU',ref:'TU1',reward:155,limit:180,
      text:'Prenez les tuyaux au stock extérieur. Attendez l’ouverture de la bâche de L1. Levez au 1er étage et déposez par le flanc sud. Reculez pour libérer la voie.',
      icon:'M2 5H30V23H2Z M30 12H38L42 18V23H30 M6 6V19H29 M10 6V17 M13 6V17 M33 15H37L39 18H33Z M7 23a3 3 0 1 0 6 0 M31 23a3 3 0 1 0 6 0'},
    {kind:'transfert',name:'Navette inter-halls',sku:'IN',ref:'IN1',reward:235,limit:360,
      text:'Dégagez le flanc de la remorque au garage ou dans le hall 01. Chargez au 1er étage. Prenez le tracteur et attelez avec Espace. Dételez dans la zone T du hall 02.',
      icon:'M3 20V12H22V20 M7 12V6H17V12 M2 20H27 M27 20V6H35L39 15H42V21H27 M31 9V15H39 M8 21a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M32 22a4 4 0 1 0 8 0a4 4 0 1 0-8 0'}
  ]
  const offer=kind=>offers.find(e=>e.kind===kind)
  const number=n=>Number.isSafeInteger(n) && n<=-101 && n>=-103
  const is=p=>number(p?.bill?.number)
  const load=()=>pallets.find(is)
  const active=j=>j && (j.phase==='quai' || j.phase==='attente' || j.phase==='route')
  const day=()=>careerMode?shift.day:1
  const now=()=>careerMode?shift.elapsed:0
  const holding=p=>p && (p===cargo || lanCarrying(p) || jack.carries(p))
  const trailer=()=>yard.motion().trailer
  const initial=()=>({kind:null,phase:'libre',day:1,start:0,index:0,seconds:0,condition:100,
    ledger:[],towed:false,loaded:false})
  function bill(n) {
    if(!number(n)) return null
    const task=offers[-101-n]
    const {goods,fragility,value,mass}=products.find(e=>e.sku===task.sku)
    return {number:n,ref:task.ref,goods,fragility,value,mass:mass || 820,
      client:task.name,dock:null,day:1,due:null,half:false,incident:false}
  }
  function pickup(j) {
    const n=j.index
    if(j.kind==='conteneur') return {x:27.5+7*(n%3),z:-25.5,a:-Math.PI/2,label:'Conteneur C0'+(n%3+1)}
    if(j.kind==='lateral') return {x:66.965+1.58*(n%4),z:-24.36,a:-Math.PI/2,label:'Stock L1'}
    return {x:1,z:-10.15,a:0,label:'Hall 01'}
  }
  function destination(j) {
    if(j.kind==='conteneur') return {x:100.015,z:-21.675+(j.index%3)*2.65,label:'Hall 02 · au sol'}
    if(j.kind==='lateral') return {...trafic.slot(),label:'L1 · 1er étage'}
    const i=j.index%5
    return {x:82.36+3.82*i,z:-25.96,label:'Hall 02 · T0'+(i+1)}
  }
  const paid=(j,kind)=>careerMode && j.ledger.some(e=>e.day===day() && e.kind===kind)
  function amount(e) {
    const item=offer(e.kind)
    const time=1-.4*Math.min(1,Math.max(0,e.seconds/item.limit-1))
    return Math.round(item.reward*e.condition/100*time)
  }
  function pay(c,account,date) {
    for(const entry of c.job.ledger) {
      if(entry.day>date) continue
      const value=amount(entry)
      account.cash+=value
      if(entry.day!==date) continue
      account.net+=value
      account.entries.push({time:clockLabel(entry.time),label:'Cour · '+offer(entry.kind).name,
        amount:value,change:0,xp:0,category:'bonus'})
    }
  }
  function valid(j,date=Infinity) {
    const positive=n=>Number.isSafeInteger(n) && n>0 && n<=date
    const clock=n=>Number.isFinite(n) && n>=0 && n<=closing
    const score=e=>Number.isInteger(e.condition) && e.condition>=0 && e.condition<=100 &&
      Number.isFinite(e.seconds) && e.seconds>=0 && e.seconds<=Number.MAX_SAFE_INTEGER
    if(!j || !positive(j.day) || !clock(j.start) || !score(j) || !Number.isSafeInteger(j.index) || j.index<0 ||
      typeof j.towed!=='boolean' || typeof j.loaded!=='boolean' || !Array.isArray(j.ledger) ||
      j.ledger.length>3*date || (j.kind===null?j.phase!=='libre':!offer(j.kind) ||
      !['attente','quai','route','livre','perdu'].includes(j.phase)) ||
      j.phase==='attente' && !['lateral','conteneur'].includes(j.kind) || j.phase==='route' && j.kind!=='transfert') return false
    const seen=new Set()
    for(const e of j.ledger) {
      if(!e || !offer(e.kind) || !positive(e.day) || !clock(e.time) || !score(e) ||
        seen.has(e.kind+e.day) || active(j) && e.kind===j.kind && e.day>=j.day) return false
      seen.add(e.kind+e.day)
    }
    return true
  }
  function validLoads(j,list) {
    const loads=list.filter(is)
    if(!loads.length) return !j || !active(j) || j.phase==='route' || j.phase==='attente' && j.kind==='conteneur'
    if(loads.length!==1 || !j || !['attente','quai','perdu'].includes(j.phase)) return false
    const p=loads[0],expected=bill(p.bill.number)
    return offer(j.kind)?.ref===expected.ref && !p.shipped && !p.inbound && !p.destination &&
      !p.bill.received && !p.bill.code && Object.keys(expected).every(k=>p.bill[k]===expected[k]) &&
      (j.phase==='perdu'?!!(p.lost || p.loose?.broken || p.fall):!!p.active)
  }
  function vacant(source,item) {
    const b=rect(source.x,source.z,source.a,.74,item.sku==='TU'?1.29:.74)
    const hit=parts=>parts?.all.some(s=>overlaps(s,b))
    return !hit(shapes(rect(x,z,heading))) && !hit(opposingTruck()) && !jack.intersects(b) &&
      !yard.blocks(b) && !rackContact(b) && !pallets.some(p=>(p.active || p.inbound || p.fall) && overlaps(footprint(p),b))
  }
  // The T18 cannot reach the side-loading bed. Keep floor contracts open.
  const canLift=()=>yard.catalog.some(v=>v.tier>0 && yard.owned(v.id))
  const fail=text=>({ok:false,text})
  function action(c,id) {
    const j=c.job
    if(lanRole==='guest' || careerMode && now()>=closing) return fail('Service terminé.')
    const p=load()
    if(id==='annuler') {
      if(!active(j)) return fail('Aucun contrat en cours.')
      if(j.kind==='conteneur' && j.phase==='attente') {
        const d=c.imports,i=j.index%3
        if(d.trip?.i===i) return fail('Camion en route · Attendez la dépose.')
        d.slots[i]=null
      }
      if(p && !handling.stable(p)) return fail('Posez la charge avant d’annuler.')
      if(j.phase==='route') return fail('La remorque est chargée. Terminez la navette.')
      if(p) recycle(p)
      c.job={...initial(),ledger:j.ledger,index:j.index,loaded:j.loaded}
      return {ok:true,text:'Contrat annulé.'}
    }
    const task=offer(id)
    if(!task || active(j) || paid(j,id)) return fail('Ce contrat n’est plus disponible.')
    if(p) return fail('Dégagez la palette endommagée avant de recommencer.')
    if(id==='lateral' && !canLift()) return fail('L1 · Achetez le gerbeur dans le garage (P).')
    if(id==='lateral' && j.loaded) return fail('Attendez le départ de la semi chargée.')
    if(id==='transfert') {
      if(!trailer()) return fail('Sortez le tracteur et sa remorque depuis le parc.')
      if(trailer().x>16.2) return fail('Ramenez la remorque dans le hall 01 avant de charger.')
    }
    const next={...initial(),kind:id,phase:id==='lateral' && !trafic.ready(c)?'attente':'quai',
      day:day(),start:now(),ledger:j.ledger,index:careerMode?day()-1:j.index+(j.kind===null?0:1),loaded:j.loaded}
    if(id==='conteneur') {
      const d=c.imports
      const delta=[0,1,2].find(k=>!d.slots[(next.index+k)%3])
      if(delta===undefined) return fail('Les trois emplacements sont occupés. Faites enlever un conteneur vide.')
      next.index+=delta
      const result=importsYard.reserve(c,next.index%3,0)
      if(!result.ok) return result
      next.phase='attente'
      c.job=next
      return result
    }
    return provide(c,next)
  }
  function arrive(c) {
    const j=c.job
    if(j.kind!=='conteneur'||j.phase!=='attente') return false
    const reply=provide(c,j)
    if(!reply.ok) return false
    j.phase='quai'
    j.start=now()
    j.day=day()
    timedJob=null
    return true
  }
  function provide(c,next) {
    const task=offer(next.kind),source=pickup(next)
    if(!vacant(source,task)) return fail('Dégagez le départ · '+source.label+'.')
    const unit=pallets.find(q=>(careerMode || q.id>freeLoads) && !q.active && !q.inbound && !q.outbound && !q.fall && !q.loose)
    if(!unit && pallets.length>=poolLimit) return fail('Libérez une place dans le stock.')
    const q=unit || addPallet()
    recycle(q)
    assignShipment(q,bill(-101-offers.indexOf(task)))
    Object.assign(q,{x:source.x,z:source.z,a:source.a,tier:0,active:true})
    locateStock(q)
    pose(q)
    c.job=next
    return {ok:true,text:task.name+' · '+source.label}
  }
  function report() {
    tabletDirty=dirty=true
    if(careerMode) {
      updateCash()
      // The host may be temporarily simulating its partner’s truck.
      if(drivingGuestTruck) nextSave=0
      else autoSaveCareer()
    }
    if(lanRole==='host') notifyLanBusiness()
  }
  // Keep the fractional stopwatch local on the host. A changing floating
  // point field would otherwise force the full job into every LAN packet.
  let timedJob,elapsed=0
  function finish(j) {
    if(!active(j)) return
    j.phase='livre'
    if(timedJob===j) j.seconds=Math.ceil(elapsed)
    if(careerMode && !paid(j,j.kind)) j.ledger.push({kind:j.kind,day:day(),time:now(),seconds:j.seconds,condition:j.condition})
    report()
  }
  function step(c,dt) {
    const j=c.job
    if(j.loaded && !trafic.slot(c)) j.loaded=false
    if(!active(j)) return
    if(j.kind==='conteneur' && j.phase==='attente') return
    if(timedJob!==j) {timedJob=j;elapsed=j.seconds}
    elapsed=Math.max(elapsed+dt,((day()-j.day)*closing+now()-j.start)/1000)
    if(Math.floor(elapsed)!==j.seconds) {
      j.seconds=Math.floor(elapsed)
      dirty=true
    }
    if(j.phase==='route') {
      const t=trailer()
      if(!t) return
      if(t.attached) j.towed=true
      const dest=destination(j)
      if(j.towed && !t.attached && Math.hypot(t.x-dest.x,t.z-dest.z)<2.35) finish(j)
      return
    }
    if(j.phase==='attente' && j.kind==='lateral' && trafic.ready(c)) {j.phase='quai';dirty=true}
    const p=load()
    if(!p || p.lost || p.fall || p.loose?.broken) {
      j.phase='perdu'
      j.condition=0
      report()
      return
    }
    j.condition=parcelHealth.percent(p)
    if(j.kind==='conteneur' && handling.stable(p) && p.tier===0) {
      const dest=destination(j)
      if(Math.abs(p.x-dest.x)<.65 && Math.abs(p.z-dest.z)<.7 && j.condition) {
        recycle(p)
        finish(j)
      }
    }
  }
  // La navette reste réservée au transfert. L1 accepte aussi les palettes
  // de stock, qui restent physiques et ne valent jamais une livraison.
  function approachDeck() {
    const j=cour.state?.job
    return j?.kind==='transfert' && (j.phase==='quai' || j.phase==='route' && !cargo) && !!trailer() &&
      lift>=tiers[1] && (!cargo || cargo.bill?.number===-103 && lift>=tiers[1]+slack)
  }
  const over=(parts,b)=>b && (parts.load && overlaps(parts.load,b) || parts.blades.some(f=>overlaps(f,b)))
  function onDeck(p) {
    const c=cour.state
    return p.tier===1 && p.x>50 && p.z<-38 && !p.loose && c && trafic.ready(c) && overlaps(footprint(p),trafic.platform(c))
  }
  const trainSlot=t=>({x:t.x,z:t.z,a:t.heading+Math.PI/2})
  function secured(lateral,c) {
    const j=c.job
    if(lateral) {
      const p=j.loaded && trafic.slot(c)
      return p && footprint({...p,special:freight.bySku('TU')})
    }
    const t=j.phase==='route' && trailer()
    return t && footprint(trainSlot(t))
  }
  // Les modèles arrimés ont quitté le stock. Utiliser le même repère que
  // pour leur rendu, en autorisant le retrait à la hauteur des passages.
  function blocks(parts,previous) {
    const c=cour.state
    if(!c || !(c.job.loaded || c.job.phase==='route')) return false
    const blocked=b=>b && (parts.load && obstructs(parts.load,b,previous?.load) ||
      lift>tiers[1]+slack && parts.blades.some((f,i)=>obstructs(f,b,previous?.blades[i])))
    return blocked(secured(true,c)) || blocked(secured(false,c))
  }
  function deckContact(moving,previous) {
    const c=cour.state,j=c?.job
    if(!j || lift===previous) return false
    const bed=x>50 && z<-35 && trafic.ready(c) && trafic.platform(c)
    const lateral=over(moving,bed)
    const train=!lateral && j.kind==='transfert' && (j.phase==='quai' || j.phase==='route') && trailer()
    const deck=lateral?bed:train && rect(train.x,train.z,train.heading,1.9,.97)
    if(!lateral && !over(moving,deck)) return false
    const locked=secured(lateral,c)
    if(lift>previous) {
      const pinned=over(moving,locked)
      if(!pinned && (!lateral || fork.target<=tiers[1]+clearance)) return false
      fork.base=tiers[1]
      if(pinned) fork.carry=false
      lift=previous
      liftSpeed=0
      instruction=pinned?'Charge arrimée · Reculez pour retirer les fourches.':'L1 · Reculez avant de lever au 2e étage.'
      return true
    }
    if(lift>tiers[1]+slack) return false
    if(!cargo) {
      if(lift<tiers[1]) {fork.base=lift=tiers[1];liftSpeed=0}
      return true
    }
    const target=lateral?trafic.slot(c):trainSlot(train),b=moving.load
    const dx=b.x-target.x,dz=b.z-target.z
    const along=Math.abs(dx*deck.c+dz*deck.s),across=Math.abs(dz*deck.c-dx*deck.s)
    const square=Math.abs(Math.cos((lateral?b.a:heading)-deck.a))<.38
    const delivery=lateral && j.kind==='lateral' && j.phase==='quai' && cargo.bill?.number===-102
    const temporary=lateral && !delivery
    fork.base=tiers[1]
    function refuse(text) {
      lift=previous
      liftSpeed=0
      fork.carry=true
      instruction=text
      return true
    }
    if(fork.carry) return refuse('Espace pour poser la palette au 1er étage.')
    if(!lateral && (train.x>16.2 || j.phase!=='quai' || cargo.bill?.number!==-103))
      return refuse('Chargez la remorque dans le hall 01.')
    if(!parcelHealth.percent(cargo) || cargo.lost) return refuse('Charge cassée · Reculez avant de la libérer.')
    if(Math.abs(velocity)>.45 || Math.abs(omega)>.3) return refuse('Arrêtez le chariot avant la dépose.')
    // Les butées de la remorque délimitent les extrémités. Garder les
    // pieds sur le plateau, avec la même tolérance en profondeur que TU1.
    if(!square || across>=(lateral?.47:.54) || !temporary && along>=(lateral?1.25:1))
      return refuse('Centrez la charge de côté au 1er étage.')
    const final=temporary?b:footprint({...target,special:cargo.special})
    if(locked && overlaps(final,locked) || resting().some(p=>p.tier===1 && overlaps(final,footprint(p))))
      return refuse('Emplacement occupé · Choisissez une place libre.')
    if(temporary) {
      Object.assign(cargo,{x:b.x,z:b.z,a:b.a})
      lower(1,tiers[1],{requestShipment:false})
      instruction='L1 · Palette hors commande. Espace pour la reprendre avant le départ.'
      report()
      return true
    }
    j.condition=parcelHealth.percent(cargo)
    playSharedSound('rack',.65,cargo)
    if(tandem.active) tandem.finish()
    recycle(cargo)
    cargo=null
    if(lateral) {j.loaded=true;finish(j)}
    else {j.phase='route';j.towed=train.attached;report()}
    return true
  }
  // Les anciennes sauvegardes pouvaient laisser la charge ou les lames
  // sous le plancher. Conserver la référence et les coordonnées au sol.
  function restoreDeck() {
    const c=cour.state
    if(!c || !trafic.ready(c)) return
    const bed=trafic.platform(c)
    for(const p of resting()) {
      if(!p.tier && overlaps(footprint(p),bed)) {
        p.tier=1
        p.vx=p.vz=0
        locateStock(p,[])
        pose(p)
      }
    }
    const stuck=(h,load)=>h<tiers[1]+(load?slack:0) || h>tiers[1]+clearance
    for(const peer of opposingTruck()?.remotes || []) {
      const lanOther=peer.vehicleState
      if(!stuck(lanOther.lift,lanOther.cargo) || !over(peer,bed)) continue
      lanOther.base=tiers[1]
      lanOther.carry=!!lanOther.cargo
      lanOther.lift=lanOther.base+(lanOther.carry?clearance:0)
      lanOther.liftSpeed=0
    }
    if(stuck(lift,cargo) && over(shapes(rect(x,z,heading)),bed)) {
      fork.base=tiers[1]
      fork.carry=!!cargo
      lift=fork.target
      liftSpeed=0
    }
  }
  // Dedicated display instances survive a resume on the road and do not
  // occupy a stock slot. All cargo meshes and labels use the original assets.
  const freightMeshes=new Map()
  function carried(kind,pose) {
    let model=freightMeshes.get(kind)
    if(!pose) {if(model) model.visible=false;return}
    if(!model) {
      model=parcel()
      const box=model.userData.carton
      const unit={model,box,id:0,ticket:attachTickets(box),surfaces:fadeMaterials(box)}
      assignShipment(unit,bill(kind==='lateral'?-102:-103))
      model.traverse(configureShadows)
      graphics.apply(model)
      freightMeshes.set(kind,model)
    }
    model.visible=true
    model.position.set(pose.x,tiers[1]+ground,pose.z)
    model.rotation.y=-pose.a
  }
  function guide(j) {
    if(j.kind==='conteneur' && j.phase==='attente') {
      const b=importsYard.bays[j.index%3]
      return {x:b.x,z:-20,label:b.code+' · '+importsYard.progress(cour.state,b.i)}
    }
    const t=trailer()
    if(j.phase==='route') {
      if(!t) return {...pickup(j),label:'Sortez le tracteur'}
      if(!t.attached) {
        const tug=yard.position('tracteur')
        if(yard.current()!=='tracteur' && tug) return {...tug,label:'Montez dans le tracteur'}
        if(!tug) return {...t,label:'Parc · Livrez le tracteur'}
        return {...offset(rect(t.x,t.z,t.heading),2.6,0),label:'Atteler · Espace'}
      }
      const d=destination(j)
      return {...d,label:Math.hypot(t.x-d.x,t.z-d.z)<2.35?'Dételer · Espace':d.label}
    }
    const p=load()
    if(p && !holding(p)) {
      const start=pickup(j)
      return {x:p.x,z:p.z,label:(Math.hypot(p.x-start.x,p.z-start.z)<1?start.label:'Reprendre')+' · '+p.bill.ref}
    }
    if(j.kind==='transfert' && t) return {x:t.x,z:t.z,y:1.9,label:'Remorque · 1er étage'}
    const d=destination(j)
    if(j.phase==='attente') d.label='L1 · Attendez l’ouverture'
    return d
  }
  let pin,panel,hud,arrow,name,detail,message,requested,training,onBack
  function marker(target) {
    if(!target) {if(pin) pin.visible=false;return}
    if(!pin) {
      pin=new THREE.Group()
      const ink=new THREE.MeshBasicMaterial({color:0xffc247,toneMapped:false})
      const base=new THREE.Mesh(new THREE.RingGeometry(.87,.914,40),ink)
      base.rotation.x=-Math.PI/2
      pin.add(base)
      const point=new THREE.Mesh(new THREE.ConeGeometry(.184,.35,4),ink)
      point.rotation.z=Math.PI
      pin.add(point)
      scene.add(pin)
    }
    pin.visible=true
    pin.children[0].scale.setScalar(target.radius?target.radius/.914:1)
    pin.position.set(target.x,(target.y || 0)+ground+.025,target.z)
    pin.children[1].position.y=1.74+.08*Math.sin(performance.now()*.004)
  }
  const time=seconds=>Math.floor(seconds/60)+' min '+String(Math.floor(seconds%60)).padStart(2,'0')+' s'
  const set=(el,text)=>{if(el.textContent!==text) el.textContent=text}
  function blockedLoad(c) {
    const waiting=trafic.ready(c) && pallets.find(p=>p.active && onDeck(p) && !holding(p))
    return waiting?'L1 · Reprenez '+waiting.bill.ref+' pour libérer la semi.':''
  }
  const blockedTruck=c=>c.job.loaded && c.traffic.l1.docked && c.traffic.l1.brake?'L1 · Reculez hors des hachures':''
  function draw(c) {
    if(!hud) return
    const j=c.job,playing=front.hidden && !benchmarkScene && mayWork()
    const train=j.phase==='route' && yard.displayTrailer
    carried('lateral',j.loaded && trafic.slot(c))
    carried('transfert',train && trainSlot(train))
    if(panel.open) refresh()
    const exercise=playing && exercices.active && exercices.guide()
    const target=exercise?exercise.target:active(j) && playing && guide(j)
    marker(target)
    hud.hidden=careerMode || !playing
    if(hud.hidden) return
    hud.classList.toggle('training',!!exercise)
    hud.classList.toggle('passed',!!exercise && exercices.done)
    arrow.toggleAttribute('hidden',!target)
    if(target) {
      const current=walking.state || {x,z}
      const dx=target.x-current.x,dz=target.z-current.z
      const m=(walking.active?walking.camera:wide===driverView?driver:camera).matrixWorld.elements
      const bearing=Math.atan2(dx*m[0]+dz*m[2],dx*m[2]-dz*m[0])
      arrow.style.transform='rotate('+bearing.toFixed(3)+'rad)'
      if(!exercise) {
        set(name,target.label+' · '+Math.round(Math.hypot(dx,dz))+' m')
        set(detail,time(j.seconds)+' · État '+j.condition+' %')
      }
    }
    if(exercise) {
      set(name,(exercices.series?(exercices.index+1)+'/'+exercices.seriesLength+' · ':'')+exercise.title)
      set(detail,exercise.text)
      return
    }
    const obstruction=blockedLoad(c)
    if(target) {
      if(obstruction) set(detail,obstruction)
      return
    }
    const {trip,slots}=c.imports
    if(trip && !obstruction) {
      set(name,'Side Loader · C0'+(trip.i+1))
      set(detail,importsYard.progress(c,trip.i))
      return
    }
    set(name,blockedTruck(c) || (j.phase==='livre'?'Livré · '+j.condition+' %':
      j.phase==='perdu'?'Perte · Recommencer':'Cour'))
    set(detail,obstruction || (slots.some(Boolean)?'Conteneurs · '+slots.map((s,i)=>s?'C0'+(i+1):'').filter(Boolean).join(' / '):''))
  }
  function init() {
    if(panel) return
    const style=document.createElement('style')
    style.textContent=`
#cour-hud{position:absolute;top:2%;left:50%;transform:translateX(-50%);z-index:2;display:flex;align-items:center;
 gap:.62em;padding:.43em .72em;background:#102633f5;border:1px solid #61899a;color:#ecf7f9;font-size:clamp(11px,1vw,16px);
 border-radius:8px;max-width:35%;font-variant-numeric:tabular-nums;box-shadow:0 3px 8px #08121735}
#cour-hud svg{width:1.55em;height:1.55em;flex:none;color:#ffc04b}
#cour-hud kbd{font:bold .92em monospace;min-width:1.6em;padding:.08em .25em;border-width:1px 1px 2px}
#cour-hud small{display:block;color:#9bead4;font-size:.88em;font-weight:650;text-align:left}
#cour-hud.training{text-align:left;white-space:normal;line-height:1.26;border-color:#bc924c}
#cour-hud.training strong{color:#ffcb6c}
#cour-hud.training small{margin-top:.25em;color:#e5f4fa}
#cour-hud.passed{border-color:#5acfb4;background:#0e3938f5}
#cour-hud.passed strong{color:#9dfbe6}
#view.driving #cour-hud{pointer-events:none}
#view:has(#fleet-route:not([hidden]),#job-hud:not([hidden])) #cour-hud{top:auto;bottom:2.5%}
@container (width < 920px){
 #view:has(#job-hud:not([hidden])) #cour-hud{bottom:auto;top:2%}
 #cour-hud{padding:.32em .45em;gap:.45em;max-width:34%;font-size:11px}
}
@container (width < 660px){
 #cour-hud,#view:has(#job-hud:not([hidden])) #cour-hud{top:calc(2% + 33px);max-width:62%}
 #view:has(#fleet-route:not([hidden])) #cour-hud{top:auto;bottom:2%}
}
#cour-dialog{width:min(920px,95vw);max-height:94dvh;padding:clamp(14px,2.1vw,28px);color:#eaf3f8;
 background:#10232f;border:1px solid #547481;border-radius:16px;box-shadow:0 12px 50px #0006;
 font-size:clamp(13px,1.14vw,16px);text-align:left;overflow:auto}
#cour-dialog::backdrop{background:#07141cb8;backdrop-filter:blur(4px)}
#cour-dialog h2,#cour-dialog h3,#cour-dialog p{margin:0}
#cour-dialog h2{font-size:1.82em;letter-spacing:-.03em}
#cour-dialog h3{font-size:1.22em;line-height:1.2;letter-spacing:-.01em;color:#eaf3f8}
#cour-dialog p{color:#c3d7de;line-height:1.45;font-size:.94em}
#cour-dialog button{width:auto;padding:.61em .9em;min-height:0;font:inherit;font-weight:720;
 background:#1b3444;color:#ebf9fc;border:1px solid #557681;border-radius:.5em;cursor:pointer}
#cour-dialog button:disabled{opacity:.62;cursor:default}
#cour-dialog button:enabled:hover{border-color:#e4fffa;background:#275065}
#cour-dialog button:focus-visible{outline:2px solid #ffbd46;outline-offset:3px}
#cour-dialog button[aria-pressed=true]{color:#a0f4dc;background:#194749;border-color:#539b90}
#cour-dialog .cour-top,#cour-dialog .cour-line,#cour-dialog .cour-conditions{display:flex;align-items:center;justify-content:space-between;gap:.7em}
#cour-dialog .cour-conditions{flex-wrap:wrap;margin:.9em 0 1.3em;background:#0b1c27;border-radius:.62em;
 padding:.65em .8em;justify-content:flex-start;font-size:.92em}
#cour-dialog .cour-conditions span{margin-right:auto;color:#96ead8;font-weight:680}
#cour-dialog .cour-conditions strong{color:#ffcb6c}
#cour-dialog .cour-conditions strong:empty{display:none}
#cour-dialog .cour-conditions button{padding:.35em .62em}
#cour-dialog .cour-eyebrow{display:block;color:#96ead8;font-size:.77em;font-weight:760;text-transform:uppercase;letter-spacing:.13em}
#cour-dialog .cour-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.9em;margin:1.1em 0}
#cour-dialog .cour-job{display:flex;flex-direction:column;gap:.7em;padding:1em;border-radius:12px;
 background:#182f3d;border:1px solid #3c5967}
#cour-dialog .cour-job.planned{border-color:#8cdfca;background:#16323c}
#cour-dialog .cour-job.current{border-color:#ffbf47;background:#1a3742}
#cour-dialog .cour-job svg{width:3.45em;height:2.62em;color:#9de8d4}
#cour-dialog .cour-job .cour-line{color:#ffd27c;font-weight:720;font-size:.92em}
#cour-dialog .cour-job p{flex:1}
#cour-dialog .cour-job .cour-target{color:#98ecd6;font-size:.91em;font-weight:650}
#cour-dialog .cour-job button:enabled{color:#17222b;background:#ffbc45;border-color:#ffbc45}
#cour-dialog .cour-job button:enabled:hover{background:#ffd07a}
#cour-dialog .cour-job.current button:enabled{color:#ffdad5;background:#583434;border-color:#bd746e}
#cour-dialog #cour-message{color:#9fe8cf;font-weight:670;min-height:1.45em;margin-top:.7em}
#cour-dialog #cour-message.problem{color:#ffb6a2}
@media (max-width:660px){#cour-dialog .cour-list{grid-template-columns:1fr}#cour-dialog .cour-job{gap:.44em}}
`
    document.head.append(style)
    hud=document.createElement('button')
    hud.id='cour-hud'
    hud.hidden=true
    hud.innerHTML='<kbd>Y</kbd><svg hidden viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1 21 22 12 17 3 22Z"/></svg><span><strong></strong><small></small></span>'
    document.getElementById('view').append(hud)
    arrow=hud.querySelector('svg')
    name=hud.querySelector('strong')
    detail=hud.querySelector('small')
    panel=document.createElement('dialog')
    panel.id='cour-dialog'
    panel.setAttribute('aria-labelledby','cour-title')
    panel.innerHTML=`
      <div class="cour-top"><div><span class="cour-eyebrow">Quai 07 · Exploitation</span>
      <h2 id="cour-title">Cour extérieure</h2></div><button id="cour-close">Retour</button></div>
      <div id="cour-tabs" role="group" aria-label="Activités">
        <button id="cour-tab-contrats" aria-controls="cour-contrats" aria-pressed="true">Contrats de cour</button>
        <button id="cour-tab-exercices" aria-controls="cour-exercices" aria-pressed="false">Exercices véhicules</button>
      </div>
      <div id="cour-contrats">
      <div class="cour-conditions"><span></span><strong role="status"></strong>
       <button data-setting="pluie">Pluie</button><button data-setting="nuit">Nuit</button><button data-setting="panne">Panne de porte</button>
      </div>
      <p>Porte est entre A et B · E à pied en cas de panne</p>
      <div class="cour-list">${offers.map(e=>`
        <div class="cour-job"><div class="cour-line">
          <svg viewBox="0 0 44 32" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${e.icon}"/></svg>
          <span class="cour-rate"></span></div>
          <h3>${e.name}</h3>
          <span class="cour-target"></span>
          <p>${e.text}</p>
          <button data-task="${e.kind}"></button>
        </div>`).join('')}</div>
      <p id="cour-rule"></p><p id="cour-message" role="status"></p></div>
      <div id="cour-exercices" hidden></div>`
    document.body.append(panel)
    training=createExercicesUI(panel,close,refresh)
    importsUI.init(panel)
    message=panel.querySelector('#cour-message')
    panel.querySelector('#cour-close').onclick=back
    panel.oncancel=e=>{e.preventDefault();back()}
    for(const b of panel.querySelectorAll('[data-setting],[data-task]')) {
      b.onclick=()=>{
        if(exercices.active || lanRole==='guest' && lanPendingOrder) return
        const id=b.dataset.setting || (b.closest('.current')?'annuler':b.dataset.task)
        requested=id
        cour.order(id)
      }
    }
  }
  function syncMode() {
    hud.hidden=true
    hud.disabled=careerMode
    hud.onclick=careerMode?null:open
    hud.title=careerMode?'':'Y · Contrats de cour, exercices véhicules et conteneurs'
    if(careerMode) hud.removeAttribute('aria-keyshortcuts')
    else hud.setAttribute('aria-keyshortcuts','Y')
    training.syncMode()
  }
  function refresh() {
    if(importsUI.visible) return importsUI.refresh()
    if(training.visible) return
    const c=cour.state,j=c.job
    set(panel.querySelector('.cour-conditions span'),[c.rain?'Pluie':'Temps sec',c.night?'Nuit':'Jour',
      c.fault || !!activeEvent('outage')?'Porte en panne':'Porte automatique'].join(' · '))
    set(panel.querySelector('.cour-conditions strong'),careerMode?blockedLoad(c) || blockedTruck(c):'')
    for(const b of panel.querySelectorAll('[data-setting]')) {
      b.hidden=careerMode
      const key={pluie:'rain',nuit:'night',panne:'fault'}[b.dataset.setting]
      b.setAttribute('aria-pressed',String(c[key]))
    }
    const busy=active(j),planned=careerMode && shift.paliers && paliers.program(day()).activity
    for(const b of panel.querySelectorAll('[data-task]')) {
      const kind=b.dataset.task,task=offer(kind),card=b.parentElement
      const current=busy && j.kind===kind,done=paid(j,kind)
      const noLift=kind==='lateral' && !canLift()
      const unavailable=noLift || kind==='transfert' && !trailer()
      const next=current?j:{kind,index:careerMode?day()-1:j.index+(j.kind===null?0:1)}
      if(!current && kind==='conteneur') next.index+=[0,1,2].find(k=>!c.imports.slots[(next.index+k)%3])??0
      const target=destination(next)
      const route=pickup(next).label+' → '+(kind==='lateral'?'Semi L1':target.label)
      card.classList.toggle('current',current)
      card.classList.toggle('planned',kind===planned)
      set(card.querySelector('h3'),(kind===planned?'Mission du jour · ':'')+task.name)
      set(card.querySelector('.cour-rate'),(careerMode?task.reward+' € · ':'')+time(task.limit))
      set(card.querySelector('.cour-target'),current?
        guide(j).label+' · '+time(j.seconds)+' · '+j.condition+' %'+(careerMode?' · '+amount(j)+' €':''):route)
      const driving=current && j.phase==='route'
      b.disabled=done || driving || !current && (busy || unavailable || kind==='lateral' && j.loaded)
      set(b,done?'Déjà réglé':driving?'En livraison':current?'Annuler le contrat':busy?'Indisponible':
        noLift?'Gerbeur requis · P':unavailable?'Tracteur requis':kind==='lateral' && j.loaded?'Semi en départ':careerMode?'Accepter':'S’entraîner')
    }
    set(panel.querySelector('#cour-rule'),careerMode?
      'Un règlement par contrat et par jour. La prime dépend de l’état du colis. Au-delà du délai indiqué, elle diminue progressivement de 40 % au maximum.':
      'Entraînement libre · Répétez les contrats sans conséquence sur la carrière. Pour la bobine, le chrono démarre à la dépose du conteneur.')
  }
  function result(response) {
    if(!panel?.open) return
    message.classList.toggle('problem',!response.ok)
    set(message,response.text || '')
    if(response.ok && offer(requested)) close()
    else refresh()
  }
  function open(preferred,returnTo=null) {
    if(!mayWork() || (careerMode && !returnTo && !offer(preferred))) return
    if(!front.hidden || benchmarkScene || !cour.state || document.querySelector('dialog[open]')) return
    cancelRecovery()
    keys.clear()
    requested=null
    onBack=returnTo
    panel.classList.toggle('from-tablet',!!returnTo)
    set(panel.querySelector('#cour-close'),careerMode?'Retour · Échap':'Retour · Y')
    message.textContent=''
    training.open()
    panel.showModal()
    if(offer(preferred)) {
      const b=panel.querySelector(`[data-task="${preferred}"]`)
      b.parentElement.scrollIntoView({block:'nearest'})
      if(!b.disabled) b.focus({preventScroll:true})
    }
    syncDriverPointer()
    effects.play('open',.61)
  }
  function fromTablet(tab,preferred) {
    if(!tablet.open || !front.hidden || !mayWork() || !cour.state || benchmarkScene) return
    const shop=tab==='shop',content=document.getElementById('order-content')
    const scroll=orderTab===tab?content.scrollTop:0
    // Les boutons sont recréés lors des mises à jour du stock ou des contrats.
    tablet.close()
    open(null,()=>{
      orderTab=tab
      contractOrderFocus=null
      tablet.showModal()
      renderOrders()
      content.scrollTop=scroll
      tablet.querySelector(shop?'#show-imports':'[data-contract-cour]')?.focus({preventScroll:true})
      effects.play('click',.45)
    })
    set(panel.querySelector('#cour-close'),shop?'Retour boutique · Échap':'Retour aux contrats · Échap')
    if(shop) importsUI.open(preferred)
  }
  // Seul un retour volontaire restaure la tablette, jamais une déconnexion
  // ou le départ automatique vers un contrat de cour.
  function back() {
    close(onBack)
  }
  function close(resume=null) {
    if(!panel?.open) return
    onBack=null
    panel.close()
    keys.clear()
    if(typeof resume==="function" && front.hidden && careerMode && mayWork()) resume()
    else document.activeElement.blur()
    syncDriverPointer()
  }
  return {initial,valid,validLoads,number,is,bill,action,arrive,step,pay,approachDeck,deckContact,blocks,onDeck,restoreDeck,init,syncMode,draw,open,fromTablet,back,close,result,
    destination(){
      const j=cour.state?.job
      if(!j?.kind) return 'Contrat de cour'
      return j.kind==='transfert'?'Remorque → '+destination(j).label:destination(j).label
    },
    get opened(){return !!panel?.open},
    get flatbed(){const j=cour.state?.job;return j?.kind==='transfert' && active(j)}}
})()
