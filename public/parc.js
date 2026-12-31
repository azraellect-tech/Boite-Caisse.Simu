// 17.6 — Un parc commun, quatre postes de conduite et des chariots réellement garés.
// Les positions actives et les commandes hydrauliques restent dans le simulateur
// existant. Une sortie à pied ne déplace jamais l'engin.
const yard=(()=>{
  // Ordre d’acquisition, indépendant des places physiques du garage.
  // Les rayons sont ceux du pivot en mode lent à vide (Maj, 0,75 m/s).
  const catalog=[
    ['elec','Transpalette électrique',0,1600,0,10,15,1.65,1.02,1.05,.86,.92,1.17,
      'Compact et maniable pour les trajets au sol. Livraison directe ou rangement au pied des rayons.',
      'Espace · Lever ou poser au sol','Déplacez une palette de 5 m et posez-la intacte au sol.',35],
    ['gerbeur','Gerbeur',235,1150,1,11,16,1.90,1.12,1.25,.85,1.28,1.11,
      'Levage rapide et gabarit étroit pour desservir le premier étage.',
      'Espace · Prise   ↑ ↓ · Étage','Rangez une palette au premier étage d’un rayon.',55],
    ['base','Électrique classique',350,1350,2,18.09,24,2.32,1.42,.75/.42,1,1,1,
      'Chariot rapide pour les deux étages. Un seul exemplaire partagé après achat.',
      'Espace · Prise   ↑ ↓ · Étage','',0],
    ['retract','Chariot à mât rétractable',460,1350,3,14,19,2.04,1.26,1.35,.94,1.12,.93,
      'Troisième étage et déport de 1,60 m. Rentrez le mât avant de rouler.',
      'M · Déployer ou rentrer le mât   ↑ ↓ · Étage','Posez une palette en rayon à l’étage avec le mât sorti.',85],
    ['diesel','Gros chariot diesel',530,2500,2,21,27,2.85,1.68,2.65,.79,1.15,.85,
      'Charges lourdes et virages larges. Plein de gazole à la pompe ou lors de la révision.',
      'Espace · Prise   ↑ ↓ · Étage','Transportez au moins 1 000 kg sur 4 m puis déposez la charge.',95],
    ['pince','Chariot à pinces',385,1350,2,13,18,2.42,1.46,2.15,.88,.86,.9,
      'Mâchoires latérales pour les palettes simples. Centrez le colis avant de serrer.',
      'Espace · Serrer et lever ou desserrer','Déplacez une palette simple de 4 m entre les pinces sans nouveau dégât.',70],
    ['tracteur','Tracteur de remorques',610,0,0,16,22,2.35,1.42,2.40,.77,0,.78,
      'Remorque chargée de 1 900 kg. Alignez le crochet avec la flèche à l’arrêt. Dételez avant le plein.',
      'Espace · Atteler ou dételer','Amenez la remorque chargée sur la cible puis dételez à l’arrêt.',110]
  ].map(([id,name,price,capacity,tier,speed,secondSpeed,length,width,radius,accel,pump,tone,desc,controls,mission,reward])=>({
    id,name,price,capacity,tier,lift:[.2,2.1,4,5.9][tier]*(id==='tracteur'?0:1),
    speed,secondSpeed,length,width,radius,steer:.75/(.42*radius),accel,pump,tone,desc,controls,mission,reward,fuel:id==='diesel'||id==='tracteur'
  }))
  const specs=new Map(catalog.map(v=>[v.id,v]))
  const local=()=>drivingGuestTruck?lanSlot(true):lanSelf()
  // Sans marqueur, le chariot classique reste acquis et le T18 reste partagé.
  // Chaque nouvelle carrière fournit un T18 par poste, y compris en solo
  // pour que les autres caristes puissent rejoindre la partie à tout moment.
  const stroke=1.60
  const fresh=(progression=false)=>({stroke,...(progression?{progression:1}:{}),
    active:Array(4).fill(progression?'elec':'base'),parked:[],purchases:[],ledger:[],reserve:{},wear:{},
    trailer:null,reach:0,extended:false,clamp:0,job:null})
  let data=fresh(),version=0,tracked=null,solids=[],interpolated=null
  function starter(s) {
    return (arguments.length?s:data)?.progression===1?'elec':'base'
  }
  const current=(guest=local())=>data.active[lanSlot(guest)]
  const spec=(id=current())=>specs.get(id) || specs.get('base')
  // Même géométrie pour l’animation, les collisions et la montée à bord.
  const trains=new Map(catalog.map(({id,length,width})=>{
    const compact=id==='elec'||id==='gerbeur',big=id==='diesel'
    const rear=1.07-length,half=width/2
    const radius=compact?.208:big?.366:id==='tracteur'?.287:id==='retract'?.286:id==='base'?.33:.329
    const tireWidth=compact?.148:big?.259:.21
    const axle=rear+(compact?.29:big?.55:id==='retract'?.375:.49)
    const track=id==='base'?.57:half-tireWidth/2-.062
    // Centre et épaisseur du pare-chocs arrière, communs au modèle et à l'atelier.
    const bumper=id==='base'?{x:-1.192,y:.735,depth:.126}:
      {x:rear+.096,y:compact?.600:big?.764:.703,depth:.105}
    return [id,{rear,half,axle,radius,tireWidth,track,bumper,compact,big,step:compact?.198:-.064}]
  }))
  const runningGear=(id=current())=>trains.get(id)||trains.get('base')
  const boost=id=>id==='retract'?stroke*(interpolated?.reach??data.reach):0
  const personal=(id,s=data)=>id===starter(s)
  // Les états déjà stockés encodent J1/J2 par false/true. Ne jamais
  // réinterpréter un ancien true avec le contexte réseau de J3 ou J4.
  const slot=(id,n,s=data)=>n && personal(id,s)?(id==='base'?'guest':'guestElec')+(n>1?n:''):id
  const home=(id=current(),guest=local())=>depotPlan.slot(id,personal(id) && guest?lanSlot(guest):0)
  const place=(id,guest=local())=>String(home(id,guest).num).padStart(2,'0')
  const owns=(id,s=data)=>id==='elec' || id==='base' && !s.progression || s.purchases.some(item=>item.id===id)
  const owned=id=>specs.has(id) && (!careerMode || owns(id))
  const nextPurchase=()=>catalog.find(item=>!owned(item.id))
  const parked=(id,n)=>data.parked.find(p=>p.id===id && (!personal(id) || n===+p.guest))
  const driver=n=>n===local()?{x,z,heading,energy:shift.energy,velocity,omega,lift,cargo,sideShift,mastTilt,truckPose,carryingTruck}:
    drivingGuestTruck && !n?lanOther:lanTruckAt(n)
  const pedestrian=n=>walking.remoteAt(n)
  const activeBy=(id,n)=>personal(id)?(current(n)===id?n:-1):data.active.indexOf(id)
  const capacity=(id,n)=>id==='base' && partInventory('battery',n).has('battery')?150:100
  function position(id,guest=local()) {
    guest=lanSlot(guest)
    const n=activeBy(id,guest),p=n<0?parked(id,guest):driver(n)
    if(!p) return null
    const cap=capacity(id,n<0?guest:n)
    return {id,x:p.x,z:p.z,heading:p.heading,energy:Math.min(100,100*p.energy/cap),
      wear:data.wear[slot(id,guest)]||0,active:n>=0 && (n===guest || !available(n)),guest:n>=0?lanGuestKey(n):p.guest}
  }
  const hitch=t=>offset(rect(t.x,t.z,t.heading),-1.20,0)
  const tongue=t=>offset(rect(t.x,t.z,t.heading),2.6,0)
  // La navette chargée porte IN1 au premier étage, même après sa sortie du stock.
  const trailerTop=c=>c?.job.phase==='route'?ground+pitchHeight+palletHeight:
    c?.job.kind==='transfert' && c.job.phase==='quai'?2.20:2.154
  const trailerBox=t=>({...rect(t.x,t.z,t.heading,1.9,.97),gateTop:trailerTop(cour.state)})
  function parkedBoxes(p) {
    const frame=rect(p.x,p.z,p.heading)
    const b=[fleetChassis(frame,p.id)]
    if(p.id!=='tracteur') for(const v of [-.305,.305]) b.push(offset(frame,1.72,v,.68,.058))
    return b
  }
  function rebuild() {
    solids=data.parked.flatMap(parkedBoxes)
    if(data.trailer) solids.push(trailerBox(data.trailer))
  }
  function change() {
    rebuild()
    version++
    dirty=true
    tabletDirty=true
  }
  function reset() {
    data=fresh(careerMode)
    tracked=interpolated=null
    data.pausedReach=false
    change()
  }
  function blocks(b,old,ownTrailer=false) {
    for(let i=0;i<solids.length-(ownTrailer?1:0);i++) if(obstructs(b,solids[i],old)) return true
    return false
  }
  function clear(b,drivers=true) {
    if(outside(b) || inRack(b) || rackContact(b) || inlets.some(i=>overlaps(b,i.area)) ||
      semi.enters(b) || jack.intersects(b) || stationBases.some(base=>overlaps(base,b)) ||
      pallets.some(p=>(p.active||p.inbound) && (drivers || !p.tier) && overlaps(b,footprint(p)))) return false
    const n=local()
    for(const {slot:guest,truck:t,pedestrian:p} of [{slot:n,truck:driver(n),pedestrian:pedestrian(n)},...lanTrucks()]) {
      if(p && overlaps(b,rect(p.x,p.z,0,.34,.34))) return false
      if(!t || !drivers) continue
      const cab=rect(t.x,t.z,t.heading)
      if(shapes(cab,t.cargo,t.sideShift,t.mastTilt,t.lift,current(guest)).all.some(r=>overlaps(r,b))) return false
    }
    return true
  }
  // A delivery never teleports a parked vehicle or fills an aisle. Reserve
  // the space on both sides of the cab so the operator can still get in.
  function delivery(id,guest,returning=false) {
    const {x,z,heading,trailer}=home(id,guest)
    const f=rect(x,z,heading)
    const back=1.07-spec(id).length,front=id==='tracteur'?1.07:2.40
    // Au départ d’un conducteur il peut déjà y avoir un collègue à la
    // portière. Seule l’emprise réelle doit alors rester libre.
    const halfWidth=returning?spec(id).width/2+.025:1.35
    const space=offset(f,(back+front)/2,0,(front-back)/2+.025,halfWidth)
    if(blocks(space) || !clear(space)) return null
    // A disconnected driver can leave the trailer in the warehouse.
    const tow=id==='tracteur' && !data.trailer
    if(tow) {
      const body=offset(rect(trailer.x,trailer.z,trailer.heading),.35,0,2.25,1.25)
      if(blocks(body) || !clear(body)) return null
    }
    const max=capacity(id,guest)
    return {p:{id,guest:lanGuestKey(guest),x,z,heading,energy:Math.min(max,data.reserve[slot(id,guest)]??max)},trailer:tow?{...trailer}:null}
  }
  function park(spot) {
    data.parked.push(spot.p)
    delete data.reserve[slot(spot.p.id,spot.p.guest)]
    if(spot.trailer) data.trailer=spot.trailer
  }
  function stockGarage() {
    if(careerMode || lanRole==='guest') return
    for(const {id} of catalog) {
      if(id==='base' || position(id,false)) continue
      const spot=delivery(id,0)
      if(spot) {park(spot);change()}
    }
  }
  function dropZone(r) {
    // The entire marked circle must fit outside the garage and its approach.
    const door=depotPlan.approach
    const f=rect(r.x,r.z,r.heading)
    const stops=[{x:door.x,z:-.1},offset(f,8,0),offset(f,7.2,0),
      ...[-8,8,0,-12,12].flatMap(x=>[-.1,-11.8,3].map(z=>({x,z})))]
    for(const {x,z} of stops) {
      const area=rect(x,z,0,2.05,2.05)
      if(z+area.d>south || overlaps(area,door) || Math.hypot(x-r.x,z-r.z)<=7) continue
      if(!blocks(area) && clear(area)) return {x,z}
    }
    return null
  }
  function reason(id,type,guest=local()) {
    guest=lanSlot(guest)
    if(!specs.has(id) || !['buy','select','mission','service'].includes(type)) return 'Choix inconnu.'
    if(!driver(guest) || benchmarkScene || careerMode && shift.elapsed>=closing) return 'Service indisponible.'
    if(type==='buy') {
      if(owned(id)) return 'Déjà disponible.'
      const next=nextPurchase()
      if(next.id!==id) return 'Débloquez d’abord le véhicule suivant · '+next.name+'.'
      if(statement(shift.day).cash<spec(id).price) return 'Trésorerie insuffisante.'
      return ''
    }
    if(!owned(id)) return 'Achetez cet engin avant de le choisir.'
    const n=activeBy(id,guest),mine=n===guest
    if(type==='mission') {
      if(exercices.active) return 'Atelier en cours · Utilisez Y pour quitter l’exercice.'
      if(id==='base') return 'Choisissez un engin spécialisé.'
      if(data.job && !data.job.done) return data.job.id===id?'':'Un défi est déjà en cours.'
      if(careerMode && paid(id,shift.day)) return 'Prime déjà obtenue aujourd’hui.'
      return ''
    }
    if(n>=0 && !mine && (type!=='select' || !available(n))) return 'Utilisé par un autre cariste.'
    if(type==='select') return mine && !pedestrian(guest)?'Déjà au volant.':''
    const t=driver(guest)
    if(mine && (t.cargo || t.lift || t.velocity || t.omega || t.truckPose || t.carryingTruck)) return 'Immobilisez l’engin à vide.'
    if(id==='tracteur' && data.trailer?.attached) return 'Dételez la remorque.'
    if(!cost(id,guest)) return 'Aucun entretien nécessaire.'
    if(careerMode && statement(shift.day).cash<cost(id,guest)) return 'Trésorerie insuffisante.'
    return ''
  }
  const fuelCost=energy=>(100-energy)*.62
  function cost(id,guest=local()) {
    guest=lanSlot(guest)
    const p=position(id,guest)
    const wear=data.wear[slot(id,guest)]||0
    return Math.ceil(wear*.46+(spec(id).fuel?fuelCost(p?.energy??data.reserve[id]??100):0))
  }
  // Le plein à la station ne remet pas l'usure à zéro. Débit et paiement
  // sont validés ensemble par l'hôte à la fin du geste.
  function fuelQuote(guest) {
    guest=lanSlot(guest)
    const t=driver(guest)
    if(!t || !spec(current(guest)).fuel) return null
    const price=careerMode?Math.ceil(fuelCost(t.energy)):0
    const disabled=t.energy>=100?'Réservoir plein.':
      careerMode && statement(shift.day).cash<price?'Trésorerie insuffisante.':null
    return {price,disabled}
  }
  function refuel(guest) {
    guest=lanSlot(guest)
    if(lanRole==='guest') return false
    const offer=fuelQuote(guest)
    if(!offer || offer.disabled) return false
    log(current(guest),'fuel',offer.price)
    if(guest===local()) shift.energy=100
    else driver(guest).energy=100
    change()
    if(careerMode) updateCash()
    return 'Réservoir plein'+(offer.price?' · '+offer.price+' €':'')+' · Raccrochez le pistolet.'
  }
  function pay(account,day) {
    for(const e of [...data.purchases,...data.ledger]) {
      if(e.day>day) continue
      const purchase=e.type==='buy',bonus=e.type==='mission'
      const amount=bonus?spec(e.id).reward:-e.price // Conserver les anciens achats du T18 à 120 €.
      account.cash+=amount
      if(day!==e.day) continue
      if(purchase) account.spent-=amount
      else account.net+=amount
      account.entries.push({time:clockLabel(e.time),label:(bonus?'Défi · ':purchase?'Garage · ':e.type==='fuel'?'Gazole · ':'Entretien · ')+spec(e.id).name,
        amount,change:0,xp:0,category:bonus?'bonus':purchase?'equipment':'expense'})
    }
  }
  function paid(id,day,s=data) {
    return s.ledger.some(e=>e.id===id && e.day===day && e.type==='mission')
  }
  function log(id,type,price=0) {
    if(!careerMode) return
    const entries=type==='buy'?data.purchases:data.ledger
    entries.push({id,type,day:shift.day,time:shift.elapsed,price})
  }
  function action(id,type,guest=local()) {
    guest=lanSlot(guest)
    const denied=reason(id,type,guest)
    if(denied) return {ok:false,text:denied}
    if(lanRole==='guest') {
      if(lanPendingOrder) return {ok:false,text:'Attendez la réponse du dépôt.'}
      requestLanOrder({action:'vehicle',item:id,type,day:shift.day})
      if(type==='select' || type==='mission') tracked=type==='mission' && data.job && !data.job.done?null:id
      return {ok:true,text:'Demande envoyée au dépôt.'}
    }
    let text
    const v=spec(id)
    if(type==='buy') {
      log(id,type,v.price)
      const spot=delivery(id,guest)
      if(spot) park(spot)
      text=spot?'Achat effectué · Garage sud, place '+place(id,guest)+'.':
        'Achat effectué · Engin en réserve. Libérez la place '+place(id,guest)+' puis choisissez « Livrer ».'
    } else if(type==='service') {
      const charge=cost(id,guest)
      log(id,type,charge)
      data.wear[slot(id,guest)]=0
      if(v.fuel) {
        const p=parked(id,guest)
        if(p) p.energy=100
        else if(data.reserve[id]!==undefined) data.reserve[id]=100
        else if(guest!==local()) driver(guest).energy=100
        else shift.energy=100
      }
      text=v.fuel?'Révision et plein terminés.':'Révision terminée.'
    } else if(type==='mission' && data.job && !data.job.done) {
      data.job=null
      if(!guest) tracked=null
      text='Défi abandonné sans frais.'
    } else {
      const here=position(id,guest)
      const spot=here?null:delivery(id,guest)
      if(!spot && !here) return {ok:false,text:'Place '+place(id,guest)+' occupée au garage sud. Libérez-la puis réessayez.'}
      const tow=type==='mission' && id==='tracteur'
      const stop=tow?dropZone(data.trailer || spot.trailer):null
      if(tow && !stop) return {ok:false,text:'Libérez une aire de dépose dans l’entrepôt.'}
      if(spot) park(spot)
      if(!guest) tracked=id
      text='Rejoignez le flanc de l’engin à pied puis appuyez sur X.'
      if(type==='mission') {
        data.job={id,done:false,progress:v.mission,reward:v.reward}
        if(stop) data.job.stop=stop
        text=v.mission
      }
    }
    change()
    if(careerMode) {updateCash();saveCareer()}
    if(lanRole==='host' && !guest) {notifyLanBusiness();sendLanState()}
    return {ok:true,text}
  }
  // L’hôte traite chaque montée dans l’ordre. Le cariste sorti conserve
  // le lien avec l’engin (notamment pour la charge) jusqu’à sa reprise.
  function available(n) {
    const id=current(n)
    if(personal(id) || !parked(starter(),n) || id==='tracteur' && data.trailer?.attached ||
       id==='retract' && data.reach || id==='pince' && data.clamp) return false
    const p=pedestrian(n),t=driver(n)
    return !!p && !p.seat && !p.board && !p.fall && !!t && !t.cargo && !t.truckPose && !t.carryingTruck &&
      !t.velocity && !t.omega && !t.lift && recharge.phase(n)==='free' && !recharge.fueling(n) && !floorWork.motion(n)
  }
  function assign(n,t,next) {
    data.active[n]=next.id
    Object.assign(t,{vehicle:next.id,x:next.x,z:next.z,heading:next.heading,energy:Math.min(next.energy,capacity(next.id,n)),driveGear:1,
      base:0,carry:false,sideShift:0,mastTilt:0,bend:0,steeringInput:0,yawTransfer:0,instruction:'',
      axes:t.axes.map(()=>[0,0]),spins:t.spins.map(()=>0)})
    if(n===local()) {setLanTruck(t);tracked=null}
  }
  function switchSeat(p,t,guest) {
    if(lanRole==='guest') return 'Attendez la réponse du dépôt.'
    const n=lanSlot(guest)
    // Dans le garage, deux marchepieds peuvent être à portée. Sélectionner
    // le plus proche avant de vérifier son propriétaire, sans report sur le voisin.
    const candidates=[...data.parked]
    for(let i=0;i<data.active.length;i++) if(i!==n) {
      const other=driver(i)
      if(other) candidates.push({...other,id:current(i),from:i})
    }
    const distance=q=>Math.hypot(p.x-q.x,p.z-q.z)
    const next=candidates.filter(q=>distance(q)<2.2 && passages.boardingPoint(p.x,p.z,guest,q))
      .sort((a,b)=>distance(a)-distance(b))[0]
    if(!next || passages.canBoard(p.x,p.z,guest) && distance(t)<=distance(next)) return ''
    if(personal(next.id) && (next.from??+next.guest)!==n) return 'Véhicule personnel d’un autre cariste.'
    if(next.from!==undefined && !available(next.from)) return 'Cet engin est déjà utilisé.'
    if(recharge.phase(n)==='connected') return 'Débranchez votre chariot avant de changer d’engin.'
    if(recharge.phase(n)==='broken') return 'Fiche coincée. Attendez la réparation au prochain service.'
    if(t.cargo || t.truckPose || t.carryingTruck || t.velocity || t.omega || t.lift) return 'Votre véhicule doit être à l’arrêt et à vide.'
    const id=current(n)
    if(id==='tracteur' && data.trailer?.attached) return 'Dételez avant de changer de véhicule.'
    const old={id,guest:lanGuestKey(n),x:t.x,z:t.z,heading:t.heading,energy:t.energy}
    let remove=next
    if(next.from!==undefined) {
      // Réactiver le véhicule personnel exactement là où il a été laissé.
      // L’ancien pilote reste à pied et l’engin commun ne bouge pas.
      remove=parked(starter(),next.from)
      assign(next.from,next.from===local()?readLanTruck():driver(next.from),remove)
    }
    data.parked.splice(data.parked.indexOf(remove),1,old)
    assign(n,t,next)
    if(id==='pince') data.clamp=0
    change()
    return ''
  }
  function disconnect(guest) {
    guest=lanSlot(guest)
    const id=current(guest)
    if(id===starter()) return
    const base=parked(starter(),guest)
    if(!base) return
    data.reserve[slot(id,guest)]=shift.energy
    if(id==='tracteur' && data.trailer) data.trailer.attached=false
    if(id==='retract') {data.reach=0;data.extended=false;data.pausedReach=false}
    if(id==='pince') data.clamp=0
    data.active[guest]=starter()
    data.parked.splice(data.parked.indexOf(base),1)
    x=base.x;z=base.z;heading=base.heading;shift.energy=base.energy;driveGear=1
    sideShift=mastTilt=lift=fork.base=bend=steeringInput=0
    fork.carry=false
    // La place peut avoir été occupée depuis l’emprunt. Dans ce cas
    // seulement, garder la machine en réserve pour une livraison différée.
    const spot=delivery(id,guest,true)
    if(spot) park(spot)
    change()
  }
  function chargeBase(guest,cap=150) {
    guest=lanSlot(guest)
    // L’arrivée d’un collègue sans l’option ne doit pas vider l’E25
    // commun. Sa capacité est plafonnée lorsqu’il monte effectivement.
    if(cap<150 && !personal('base')) return
    const b=parked('base',guest),key=slot('base',guest)
    const adjust=energy=>cap===150?150:Math.min(energy,cap)
    if(b) {b.energy=adjust(b.energy);change()}
    else if(Object.hasOwn(data.reserve,key)) {data.reserve[key]=adjust(data.reserve[key]);change()}
  }
  function complete(id) {
    const job=data.job
    if(!job || job.done || job.id!==id || careerMode && (paid(id,shift.day) || shift.elapsed>=closing)) return
    job.done=true
    job.progress='Défi réussi'+(careerMode?' · +'+spec(id).reward+' €':'')
    instruction=job.progress
    log(id,'mission')
    change()
    if(careerMode) updateCash()
    if(lanRole==='host') notifyLanBusiness()
  }
  function pick(p) {
    if(exercices.active) exercices.pick(p)
    const job=data.job
    if(!job || job.done || job.id!==current() || p.lost || contratsCour.is(p)) return
    job.load={number:p.bill.number,x:p.x,z:p.z,wear:p.wear||0}
    change()
  }
  function deposit(p,tier) {
    if(exercices.active) exercices.deposit(p,tier)
    else if(careerMode) paliers.deposit(p,tier,current())
    const job=data.job,id=current()
    if(!job || job.id!==id || job.done || !job.load || job.load.number!==p.bill.number) return
    const d=Math.hypot(p.x-job.load.x,p.z-job.load.z)
    const rack=tier>0 && onShelf(footprint(p),tier) && !!p.bay
    const ok=id==='elec'?tier===0 && d>=5:
      id==='gerbeur'?tier===1 && rack:
      id==='retract'?rack && data.reach>.95:
      id==='diesel'?p.mass>=1000 && d>=4:
      id==='pince' && data.clamp>.95 && d>=4
    if(ok && !p.lost && !p.loose && (p.wear||0)===job.load.wear) complete(id)
    else {instruction='Défi en cours · '+spec(id).mission;change()}
    delete job.load
  }
  function towGoal() {
    const job=data.job
    if(!job || job.done || job.id!=='tracteur' || !data.trailer) return null
    if(!data.trailer.attached) return {...tongue(data.trailer),label:'Attelage'}
    return job.stop && {...job.stop,label:'Dépose · 2 m'}
  }
  function attach() {
    const trailer=data.trailer
    if(!trailer || truckPose || carryingTruck || Math.abs(velocity)+Math.abs(omega)>.02) return 'Arrêtez le tracteur avant la manœuvre.'
    if(trailer.attached) {
      trailer.attached=false
      if(exercices.active) exercices.hitch(trailer)
      const goal=data.job?.stop
      if(goal && Math.hypot(trailer.x-goal.x,trailer.z-goal.z)<=2) complete('tracteur')
      change()
      return data.job?.id==='tracteur' && data.job.done?data.job.progress:'Remorque dételée.'
    }
    const a=hitch({x,z,heading}),b=tongue(trailer)
    if(Math.hypot(a.x-b.x,a.z-b.z)>.72 || Math.cos(heading-trailer.heading)<.64)
      return 'Reculez dans l’axe, crochet à moins de 70 cm de la flèche.'
    const next=offset(rect(a.x,a.z,trailer.heading),-2.6,0)
    const area=trailerBox({...trailer,x:next.x,z:next.z})
    if(!clear(area,false) || blocks(area,null,true) || opposingTruck()?.all.some(b=>overlaps(area,b)))
      return 'Dégagez le pourtour de la remorque.'
    Object.assign(trailer,{x:next.x,z:next.z,attached:true})
    if(exercices.active) exercices.hitch(trailer)
    change()
    return 'Attelage verrouillé · Prenez les virages au large.'
  }
  // Drawbar pivot follows the tractor, rear axle resists lateral sliding.
  // Compute a candidate before moving either body so a collision stops both.
  function follow(t) {
    const r=data.trailer
    if(!r?.attached || current()!=='tracteur') return null
    const a=hitch({x:t.x,z:t.z,heading:t.a})
    const axle=offset(rect(r.x,r.z,r.heading),-1.05,0)
    const h=Math.atan2(a.z-axle.z,a.x-axle.x)
    const next={x:a.x-2.6*Math.cos(h),z:a.z-2.6*Math.sin(h),heading:h,attached:true}
    const b=trailerBox(next),old=trailerBox(r)
    if(Math.cos(h-t.a)<.39 || obstructs(fleetChassis(t,'tracteur'),b) ||
      !clear(b,false) || blocks(b,old,true) || opposingTruck()?.all.some(p=>obstructs(b,p,old))) return false
    return next
  }
  function followCommit(next) {
    if(!next) return
    data.trailer=next
    solids[solids.length-1]=trailerBox(next)
  }
  function command(step) {
    const id=current()
    if(id==='tracteur') {
      instruction=step?'Tracteur sans fourches · Espace pour l’attelage.':attach()
      return true
    }
    if(step===2) {
      if(id==='retract') {
        if(Math.abs(velocity)>.2 || truckPose || carryingTruck || batteryEmpty()) instruction='Immobilisez le chariot, alimentation disponible.'
        else {data.pausedReach=false;data.extended=!data.extended;instruction=data.extended?'Sortie du mât…':'Rentrée du mât…';change()}
      }
      return true
    }
    if(step>0 && tierFor(fork.base)>=spec().tier) {
      if(exercices.active) exercices.limit(id)
      instruction=id==='elec'?'Levée courte uniquement.':id==='gerbeur'?'Gerbeur limité au premier étage.':'Hauteur maximale atteinte.'
      return true
    }
    return false
  }
  function refuse(g) {
    const id=current()
    let why=''
    if(id!=='pince' && importsYard.clampOnly(g.p)) why='Sans palette · Utilisez les pinces du P24.'
    else if(g.p.mass>spec().capacity) why='Charge trop lourde · Limite '+spec().capacity+' kg.'
    else if(id==='pince' && (freight.span(g.p)>1.45 || Math.abs(g.v)>.15 || Math.abs(Math.sin(g.angle))>.17 ||
      g.front-g.back<.82)) why='Pinces · Centrez une palette simple dans l’axe.'
    if(!why) return false
    if(exercices.active) exercices.refusal(id,g.p)
    fork.carry=false
    fork.base=tiers[Math.min(spec().tier,tierFor(lift))]
    instruction=why
    return true
  }
  function adjustment(dt) {
    if(current()==='pince') {
      data.clamp=approach(data.clamp,Number(!!cargo || fork.carry),dt*2.9)
      return
    }
    if(data.pausedReach || current()!=='retract' || data.reach===+data.extended || batteryEmpty() || truckPose) return
    const t=rect(x,z,heading),previous=shapes(t),old=data.reach
    data.reach=approach(old,+data.extended,dt*1.1)
    const next=shapes(t)
    if(rackBlocks(next,previous) || resting().some(p=>hits(next,footprint(p),p.tier,previous)) ||
      opposingTruck()?.all.some(b=>next.all.some((q,i)=>obstructs(q,b,previous.all[i])))) {
      data.reach=old
      instruction='Mât bloqué · Dégagez la trajectoire ou inversez avec M.'
      // M reverses the requested direction after a blocked extension.
      data.pausedReach=true
      change()
      return
    }
    if(cargo) Object.assign(cargo,{x:next.load.x,z:next.load.z})
    if(data.reach===+data.extended) instruction=data.extended?'Mât sorti · M pour rentrer.':'Mât rentré.'
  }
  function condition(dt,previousLift) {
    const id=current()
    if(id==='base') return
    const key=slot(id,local())
    const use=(Math.abs(velocity)*.018+Math.abs(omega)*.012)*dt+Math.abs(lift-previousLift)*.085
    if(use>0) data.wear[key]=Math.min(100,(data.wear[key]||0)+use*(cargo?1.35:1))
  }
  const health=()=>1-.35*Math.max(0,((data.wear[slot(current(),local())]||0)-60)/40)
  function motion() {
    const {reach,clamp,trailer}=data
    return {reach,clamp,trailer,damage:data.active.map((id,i)=>data.wear[slot(id,i)]||0)}
  }
  function syncMotion(m) {
    if(m.damage) data.active.forEach((id,i)=>{if(id!=='base') data.wear[slot(id,i)]=m.damage[i]??0})
    data.reach=m.reach
    data.clamp=m.clamp
    data.trailer=m.trailer && {...m.trailer}
    rebuild()
  }
  function interpolate(a,b,t) {
    if(!a || !b || a===b) {interpolated=null;return}
    const mix=(u,v)=>u+(v-u)*t
    const u=a.trailer,v=b.trailer
    interpolated={reach:mix(a.reach,b.reach),clamp:mix(a.clamp,b.clamp),trailer:v}
    if(u?.attached && v?.attached) {
      const dh=v.heading-u.heading
      interpolated.trailer={x:mix(u.x,v.x),z:mix(u.z,v.z),heading:u.heading+t*Math.atan2(Math.sin(dh),Math.cos(dh)),attached:true}
    }
  }
  const finite=(v,min,max)=>Number.isFinite(v) && v>=min && v<=max
  const pointOK=p=>p && Number.isFinite(p.x) && Number.isFinite(p.z) && depotPlan.validPoint(p.x,p.z)
  const poseOK=p=>pointOK(p) && Number.isFinite(p.heading)
  const validMotion=m=>!!m && (!m.damage || Array.isArray(m.damage) && [2,4].includes(m.damage.length) && m.damage.every(v=>finite(v,0,100))) && finite(m.reach,0,1) && finite(m.clamp,0,1) &&
    (m.trailer===null || !!poseOK(m.trailer) && typeof m.trailer.attached==='boolean')
  function valid(s,day=null) {
    if(!validMotion(s) || (day!==null && (!Number.isSafeInteger(s.day) || s.day<1 || s.day>day)) ||
      (s.stroke!==undefined && s.stroke!==stroke) || (s.pausedReach!==undefined && typeof s.pausedReach!=='boolean') ||
      (s.progression!==undefined && s.progression!==1) || !Array.isArray(s.active) || ![2,4].includes(s.active.length) ||
      !s.active.every(id=>specs.has(id)) || typeof s.extended!=='boolean' ||
      !Array.isArray(s.parked) || s.parked.length>7 || !Array.isArray(s.purchases) || s.purchases.length>6 ||
      !Array.isArray(s.ledger) || !s.wear || !s.reserve) return false
    const used=new Set()
    function add(id,guest) {
      const key=slot(id,guest,s)
      if(!specs.has(id) || used.has(key) || day!==null && !owns(id,s)) return false
      used.add(key)
      return true
    }
    const dates=new Map(),paidDays=new Set()
    const dateOK=e=>e && specs.has(e.id) && Number.isSafeInteger(e.day) && e.day>=1 &&
      (!day || e.day<=day) && finite(e.time,0,closing)
    for(const [i,e] of s.purchases.entries()) {
      if(!dateOK(e) || e.type!=='buy' || dates.has(e.id)) return false
      if(s.progression) {
        const previous=s.purchases[i-1]
        if(e.id!==catalog[i+1].id || e.price!==spec(e.id).price ||
          previous && (e.day<previous.day || e.day===previous.day && e.time<previous.time)) return false
      } else if(e.id==='base' || e.price!==(e.id==='elec'?120:spec(e.id).price)) return false
      dates.set(e.id,e.day)
    }
    // Le T18 offert peut être entretenu et gagner sa prime dès le premier jour.
    if(!dates.has('elec')) dates.set('elec',1)
    for(const e of s.ledger) {
      if(!dateOK(e) || !dates.has(e.id) || e.day<dates.get(e.id)) return false
      if(e.type==='mission') {
        const key=e.day+'/'+e.id
        if(paidDays.has(key) || e.price!==0) return false
        paidDays.add(key)
      } else if(e.type==='fuel') {
        if(!spec(e.id).fuel || !Number.isInteger(e.price) || !finite(e.price,1,62)) return false
      } else if(e.type!=='service' || !Number.isInteger(e.price) || !finite(e.price,1,108)) return false
    }
    if(!s.active.every((id,i)=>add(id,i))) return false
    for(const p of s.parked)
      if(!poseOK(p) || !(typeof p.guest==='boolean' || Number.isInteger(p.guest) && p.guest>=0 && p.guest<s.active.length) || !add(p.id,+p.guest) ||
         !finite(p.energy,0,p.id==='base'?150:100)) return false
    if(s.active.some((_,i)=>!used.has(slot(starter(s),i,s))) || s.trailer?.attached && !s.active.includes('tracteur') ||
       s.reach && !s.active.includes('retract') || s.clamp && !s.active.includes('pince')) return false
    for(const o of [s.wear,s.reserve]) {
      if(typeof o!=='object' || Array.isArray(o)) return false
      for(const [key,value] of Object.entries(o)) {
        const id=s.progression && /^guestElec[23]?$/.test(key)?'elec':key
        if(!specs.has(id) || id==='base' && o===s.wear || !finite(value,0,id==='base'?150:100) ||
           day && !dates.has(id)) return false
      }
    }
    if([...used].some(id=>Object.hasOwn(s.reserve,id)) || !!s.trailer!==(used.has('tracteur') || Object.hasOwn(s.reserve,'tracteur'))) return false
    const j=s.job
    return j===null || !!j && specs.has(j.id) && j.id!=='base' && (!day || dates.has(j.id)) &&
      typeof j.done==='boolean' && j.reward===spec(j.id).reward && typeof j.progress==='string' && j.progress.length<180 &&
      (!j.stop || pointOK(j.stop) && Math.abs(j.stop.x)<=sideWall) &&
      (!j.load || pointOK(j.load) && Number.isInteger(j.load.number) && finite(j.load.wear,0,200))
  }
  // Les anciennes carrières dupliquaient l’E25 au moment de l’achat.
  // Garder en priorité l’exemplaire en service, puis le premier stationné.
  function migrate(save) {
    const s=save.yard
    if(!Array.isArray(s?.active) || s.active.length!==2 || !Array.isArray(s.parked)) return
    if(s.progression===1) {
      if(s.active.every(id=>id==='base')) {
        const second=save.fleet?.guest
        if(!second) return
        // Conserver le porteur chargé ou branché en priorité. Quand
        // les deux transportent une palette, leurs charges restent en place.
        const guestFirst=second.load || save.recharge?.guest && save.recharge.state!=='free'
        const n=guestFirst && !save.cargo?0:1
        const t=n?second:save
        const at=s.parked.findIndex(p=>p?.id==='elec' && +p.guest===n)
        if(at<0) return
        const [own]=s.parked.splice(at,1)
        s.active[n]='elec'
        if(n) t.vehicle='elec'
        const energy=n?t:save.shift
        if(energy) energy.energy=Math.min(100,own.energy)
        if(t.pedestrian && !t.cargo && !t.load) Object.assign(t,{x:own.x,z:own.z,heading:own.heading})
      }
      const active=s.active.includes('base')
      // Privilégier la place 01 de l’hôte, la 02 devient personnelle
      // pour J3 et doit rester libre si le doublon y était encore garé.
      const keep=!active && (s.parked.find(p=>p?.id==='base' && !p.guest) || s.parked.find(p=>p?.id==='base'))
      s.parked=s.parked.filter(p=>p?.id!=='base' || p===keep)
      if(s.reserve) {
        if(active || keep) delete s.reserve.base
        else if(s.reserve.guest!==undefined) s.reserve.base??=s.reserve.guest
        delete s.reserve.guest
      }
    }
    completeSlots(s)
  }
  function completeSlots(s) {
    if(s.active.length===2) s.active.push(starter(s),starter(s))
  }
  function restore(s) {
    data=s?structuredClone(s):fresh()
    completeSlots(data)
    // Les anciennes sauvegardes codent le déport comme une fraction de
    // 65 cm. Conserver la portée physique et attendre M avant tout mouvement.
    if(!data.stroke) {
      data.reach*=.65/stroke
      data.pausedReach=data.reach>0
      data.stroke=stroke
    }
    if(data.day && data.day<shift.day) {
      data.job=null
      for(const b of data.parked) if(!spec(b.id).fuel)
        b.energy=capacity(b.id,+b.guest)
      for(const id of Object.keys(data.reserve)) if(!spec(id).fuel) data.reserve[id]=100
    }
    if(!lanRole) for(let n=1;n<data.active.length;n++) {
      const id=data.active[n]
      if(id===starter()) continue
      data.active[n]=starter()
      data.reserve[slot(id,n)]=100
      data.parked=data.parked.filter(p=>p.id!==starter() || +p.guest!==n)
      if(id==='tracteur' && data.trailer) data.trailer.attached=false
      if(id==='retract') {data.reach=0;data.extended=false;data.pausedReach=false}
      if(id==='pince') data.clamp=0
    }
    tracked=interpolated=null
    change()
  }
  function sync(s) {
    const old=current()
    data=structuredClone(s)
    completeSlots(data)
    if(current()!==old) tracked=null
    interpolated=null
    change()
  }
  let marker
  function markStop(job) {
    const stop=job && !job.done && job.stop
    if(!stop && !marker) return
    if(!marker) {
      // La tolérance de dépose est centrée sur la remorque, pas sur la cabine.
      marker=new THREE.Group()
      const paint=new THREE.MeshBasicMaterial({color:0x47f3ce,transparent:true,opacity:.87,depthWrite:false})
      for(const size of [2,.45]) {
        const ring=new THREE.Mesh(new THREE.RingGeometry(size-.085,size,64),paint)
        ring.rotation.x=-Math.PI/2
        marker.add(ring)
      }
      for(const sign of [-1,1]) {
        const label=windowLabel(sign)
        marker.add(label)
      }
      scene.add(marker)
    }
    marker.visible=!!stop
    if(stop) marker.position.set(stop.x,.048,stop.z)
    function windowLabel(direction) {
      const label=sign('DÉPOSE  •  17.6',0,0,direction*1.25,2.1,'#82ffdc',true)
      if(direction<0) label.rotateZ(Math.PI)
      return label
    }
  }
  // Only maintain Cannon bodies when a load (or another truck) is falling.
  // Normal driving and walking share the cheaper 2D footprints above.
  const bodies=[]
  let cachedSolids
  function syncObstacles() {
    if(cachedSolids!==solids) {
      for(const b of bodies) world.removeBody(b)
      bodies.length=0
      cachedSolids=solids
      for(const r of solids) {
        const h=r.d<.1?.08:r.d>.9?2.16:2
        const body=obstacle(2*r.w,h,2*r.d,r.x,r.d<.1?.15:h/2,r.z)
        body.quaternion.setFromAxisAngle(vec(0,1,0),-r.a)
        body.aabbNeedsUpdate=true
        bodies.push(body)
      }
    }
    if(data.trailer) {
      const t=data.trailer,b=bodies.at(-1)
      b.position.x=t.x
      b.position.z=t.z
      b.quaternion.setFromAxisAngle(vec(0,1,0),-t.heading)
      b.aabbNeedsUpdate=true
    }
  }
  function draw(seated) {
    markStop(data.job)
    const m=interpolated || data
    const model=(id,guest)=>({id,guest,reach:id==='retract'?m.reach:0,clamp:id==='pince'?m.clamp:0})
    const remote=[]
    for(const {slot,truck,model:source} of lanTrucks()) if(source)
      remote.push({...model(current(slot),slot),source,steeringInput:truck.steeringInput})
    fleetVisuals.draw(model(current(),local()),remote,data.parked,seated,m.trailer)
  }
  return {catalog,current,spec,starter,nextPurchase,runningGear,syncObstacles,position,home,place,stockGarage,owned,cost,reason,action,reset,chargeBase,
    valid,validMotion,migrate,restore,sync,syncMotion,interpolate,motion,wire:()=>structuredClone(data),
    save:()=>data.progression || data.purchases.length || data.ledger.length || data.parked.length || data.job?{...structuredClone(data),day:shift.day}:undefined,
    pay,fuelQuote,refuel,command,refuse,adjustment,condition,boost,health,follow,followCommit,blocks,trailerTop,
    draw,pick,deposit,switchSeat,disconnect,
    get displayTrailer(){return (interpolated || data).trailer},
    get solids(){return solids},get job(){return data.job},get version(){return version},
    get busy(){return !data.pausedReach && data.reach!==+data.extended || data.clamp>0 && data.clamp<1},
    get target(){return tracked && (tracked!==current() || walking.active)?position(tracked):null},
    get goal(){return towGoal()},get coupled(){return !!data.trailer?.attached},
    get pressure(){return data.clamp},get out(){return data.reach}}
})()
