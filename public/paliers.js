// Le journal enregistre les décisions à l'ouverture de chaque service.
// Les prévisions utilisent la même recette mais ne consomment aucun tirage.
const paliers=(()=>{
  const stages=[
    [1,2,'T18','elec','Transpalette','Livrez une commande complète.'],
    [3,5,'G16','gerbeur','Gerbeur','Rangez une palette au premier étage avec le G16.'],
    [6,9,'E25','base','Électrique','Terminez un chargement ou un déchargement en semi.'],
    [10,13,'R20','retract','Mât rétractable','Posez une palette au troisième étage avec le R20.'],
    [14,17,'D50','diesel','Gros diesel','Déposez un bloc de fonte de 1 850 kg avec le D50.'],
    [18,21,'P24','pince','Pinces','Déplacez et déposez une charge avec le P24.'],
    [22,28,'TR7','tracteur','Tracteur','Terminez une navette vers le hall 02.']
  ].map(([from,to,code,id,name,goal])=>({from,to,code,id,name,goal}))
  const activities={3:'rack',4:'rack',6:'unload',8:'load',9:'group',10:'deep',12:'C01',13:'deep',
    14:'C03',16:'lateral',17:'swap',18:'C02',19:'group',20:'glass',22:'transfert',24:'double',27:'C01',28:'load'}
  const manifests={C01:['FO','FO','PA','IM'],C02:['EL','VE','VI'],C03:['BL','BL'],glass:['VE','VE']}
  // Titre, plafond, unités techniques, surcoût unitaire, temps fixe, conseil, forfait.
  const plan=[
    ['Premiers départs',5,0,0,0,'D01 vers E01 et E02. Une palette à la fois, au sol, sans incident.'],
    ['Deux arrivées',6,0,0,0,'D01 puis D02, en petits lots. Repérer le bon tapis de départ.'],
    ['Premier rangement',7,1,35,0,'Ranger une palette au premier étage, puis la ressortir pour E01.'],
    ['Reprise en rayon',8,2,35,0,'Préparer deux colis en avance, puis livrer les deux tapis.'],
    ['Rangement libre',6,0,0,0,'Service court sur les tapis. Garder du temps pour les achats et le garage.'],
    ['Semi motorisée',6,2,20,30,'Décharger deux palettes au seuil de la semi E04 et les poser en réception.'],
    ['Rotation rapide',9,0,0,0,'Répartir les colis entre les réceptions et les tapis E01 et E02.'],
    ['Chargement manuel',6,3,40,45,'Charger trois palettes dans la semi E03, du fond vers la porte.'],
    ['Premier groupage',7,0,0,0,'Lot fourni par le client en deux vagues. Départ par le tapis E02.'],
    ['Double profondeur',7,2,55,0,'Ranger deux palettes au troisième étage de A04, fond puis façade. Les reprendre en ordre inverse.'],
    ['Flux régulier',10,0,0,0,'D01 et D02 vers les deux tapis. Organiser les départs dans l’ordre souhaité.'],
    ['Conteneur C01',6,4,30,120,'Ouvrir les deux battants à pied. Extraire quatre colis, les expédier sur tapis et rendre le vide.'],
    ['Réserve haute',8,2,50,0,'Prélever deux colis en hauteur avant leur départ par E01.'],
    ['Fonte en C03',6,2,55,120,'Réceptionner deux blocs de 1 850 kg au D50 et les expédier par E02.'],
    ['Tapis en alternance',10,0,0,0,'Alterner les lots vers E01 et E02 pour libérer les réceptions.'],
    ['Semi latérale L1',7,1,0,180,'Prendre les tuyaux en cour et charger par le flanc de la semi débâchée.',true],
    ['Échange en semi',8,3,35,45,'Décharger une palette en E04, puis en charger deux dans le même camion.'],
    ['Fragiles en C02',6,3,40,120,'Sortir trois charges au P24, dont un appareil sur cales. Contrôler leur état à pied.'],
    ['Groupage',10,0,0,0,'Groupage fourni par le client en deux vagues, complété par des lots ordinaires.'],
    ['Verrerie',8,2,35,30,'Contrôler et sécuriser deux palettes fragiles avant le départ vers E01.'],
    ['Départs réguliers',11,0,0,0,'Tapis de réception et de départ. Une commande prioritaire dans le volume prévu.'],
    ['Navette inter-halls',5,1,0,360,'Charger la remorque au chariot, passer au TR7 et dételer devant le hall 02.',true],
    ['Réceptions simples',10,0,0,0,'Revenir aux deux tapis, sans opération extérieure.'],
    ['Deux tournées',7,4,35,75,'Charger deux palettes à E03, puis deux à E04. Un seul camion à traiter à la fois.'],
    ['Journée calme',8,0,0,0,'Réception et traitement sur tapis. Créneau libre pour ranger et réviser les engins.'],
    ['Pointe sur tapis',12,0,0,0,'Uniquement des trajets directs. Grouper les commandes par destination.'],
    ['Nouvel arrivage C01',6,4,30,120,'Réceptionner quatre colis en C01, les acheminer vers E01 et E02 et faire reprendre le vide.'],
    ['Service autonome',9,3,20,30,'Préparer trois palettes pour un départ par semi motorisée, puis terminer sur tapis.']
  ]
  const budget=540,tempos=[30,35,40,45,50,55,60,65,70,75]
  const levelOf=step=>stages.findIndex(stage=>step<=stage.to)+1
  const create=seconds=>({seconds:tempos.includes(seconds)?seconds:45,days:[{step:1,carry:0}]})
  const next=step=>step===28?22:step+1
  const sum=offers=>offers.reduce((n,o)=>n+o.size,0)
  function due(date,s) {
    return contractOffers.filter(offer=>s.contracts?.some(c=>c?.accepted && c.slot===offer.slot &&
      date>c.day && (date-c.day-1)%contractCycle===0))
  }
  function canSign(offer,s=shift) {
    if(!s.paliers) return true
    // Toujours au moins un service sans contrat par rotation. Même au rythme
    // de 75 s, une opération longue pourra être replacée ce jour-là.
    const waves=Array.from({length:contractCycle},(_,i)=>sum(due(s.day+1+i,s)))
    waves[0]+=offer.size
    return waves[0]<=5 && waves.includes(0)
  }
  function nextStep(last,{level,waiting,mastered,owned}) {
    if(waiting && !mastered) return stages[level-1].from
    if((waiting && !owned) || last.pause) return last.step
    return next(last.step)
  }
  const projections=new WeakMap()
  function forecast(date,s) {
    const path=s.paliers
    const row=path.days[date-1]
    if(row) return row
    const last=path.days.at(-1)
    if(s===shift && date===s.day+1) {
      // En journée on suppose les expéditions terminées, mais jamais un achat
      // d'engin futur. Au bilan, reprendre exactement les reports du passage à J+1.
      if(s.elapsed===closing) {
        if(!projections.has(s)) projections.set(s,advance().days.at(-1))
        return projections.get(s)
      }
      const step=last.pause?last.step:last.step===stages[levelOf(last.step)-1].to?
        nextStep(last,status()):next(last.step)
      return {step,carry:0}
    }
    const index=last.step+date-path.days.length-Number(!!last.pause)
    return {step:index>28?22+(index-29)%7:index,carry:0}
  }
  function program(date,s=shift) {
    const {seconds}=s.paliers
    const row=forecast(date,s)
    const {step,carry}=row,level=levelOf(step)
    const commitments=due(date,s),contracts=sum(commitments)
    let [title,max,n,extra,fixed,guide,flat]=plan[step-1]
    let activity=activities[step] || null
    const price=flat?fixed:n*(seconds+extra)+fixed
    const pending=row.pending || 0
    const busy=['load','double'].includes(activity) && step!==28 && commitments.some(o=>contractDock(o,date,s)==='E03')
    const pause=!!(row.pause || busy || (activity && (carry+contracts)*seconds+price>budget))
    if(pause) {
      title='Consolidation'
      guide=pending?'Terminez la mission en cours avant de reprendre le parcours.':
        'Priorité aux engagements en cours. L’opération est reportée sans pénalité.'
      activity=null
      n=0
      max=6
    }
    const special=pause?pending:price
    const slots=Math.max(0,Math.floor((budget-special)/seconds))
    const ordinary=Math.min(slots,Math.max(max-n,carry+contracts))
    const overflow=Math.max(0,carry+contracts-slots)
    const fresh=Math.max(0,ordinary-carry-contracts)
    if(activity==='group' && fresh<2) {
      activity=null
      title='Livraisons en cours'
      guide='Traitez les commandes engagées avant de reprendre les groupages.'
    }
    return {step,level,title,guide,activity,seconds,carry,contracts,ordinary,technical:n,fresh,
      total:ordinary*seconds+special,count:ordinary+n,overflow,pause}
  }

  // Au plus six appels, pour conserver les numéros et les commandes différées.
  // Les lots de conteneur correspondent exactement aux références commandées.
  // Beaucoup de colis relisent le même appel lors du contrôle des sauvegardes.
  // Une signature, un nouveau parcours ou l'ouverture de E03 invalide les prévisions.
  const calendars=new WeakMap()
  function scheduled(date,s,offers) {
    let c=calendars.get(s.paliers)
    if(!c || c.seed!==s.planning.seed || c.seconds!==s.paliers.seconds ||
       c.contracts!==s.contracts || c.signed!==s.contracts?.length || c.dock!==s.campaignDockDay ||
       c.days!==s.paliers.days.length) {
      c={seed:s.planning.seed,seconds:s.paliers.seconds,contracts:s.contracts,signed:s.contracts?.length,
        dock:s.campaignDockDay,days:s.paliers.days.length,cache:new Map()}
      calendars.set(s.paliers,c)
    }
    const hit=c.cache.get(date)
    if(hit) {
      const row=forecast(date,s)
      if(hit.step===row.step && hit.carry===row.carry && hit.pause===!!row.pause) return hit
    }
    const info=day(date,s,offers)
    if(info) c.cache.set(date,info)
    return info
  }
  function day(date,s=shift,offers) {
    if(!s.paliers || !Number.isSafeInteger(date) || date<1) return null
    const info=program(date,s)
    if(date===1) return {...info,name:info.title,orders:calls[0],group:null,mission:null}
    const {step,activity,fresh,technical}=info
    const seed=(s.planning.seed+date)>>>0
    const lines=[]
    const add=(owner,qty)=>lines.push([owner,qty])
    const group=activity==='group'?{qty:Math.min(4,fresh),product:1}:null
    if(group) add(group.product,group.qty)
    for(const sku of manifests[activity] || []) {
      const owner=products.findIndex(p=>p.sku===sku)
      const found=lines.find(line=>line[0]===owner)
      if(found) found[1]++
      else add(owner,1)
    }
    const storage=activity==='rack' || activity==='deep'
    if(storage) add(step===4?1:0,technical)
    let units=fresh-(group?.qty || 0)
    // L'informatique finance l'entretien et l'acquisition suivante même à petit débit.
    if(units) {
      const qty=Math.min(units,units>=8?3:2)
      add(2,qty)
      units-=qty
    }
    const slots=Math.min(6-lines.length,Math.ceil(units/2))
    for(let i=0;i<slots;i++) {
      const qty=Math.ceil(units/(slots-i))
      add([0,1,3,4][(seed+i)%4],qty)
      units-=qty
    }
    if(!activity && lines.length>1) lines.unshift(lines.splice(1,1)[0])
    // Horaires historiques, utilisés seulement pour relire les anciens comptes.
    const orders=lines.map(([owner,qty],i)=>{
      const start=storage?155:15
      const at=start+Math.round(i*(380-start)/Math.max(1,lines.length-1))
      return [at,owner,qty,Math.min(600,Math.max(i===0 && activity?535:340,at+255))]
    })
    let mission=null
    if(offers && info.level>=3 && !activity && !info.pause && orders.length>=3 &&
      (step===21 || (step!==26 && date%4===3))) {
      mission=offers[step===21?0:seed%offers.length]
      orders[2][1]=mission.owner
    }
    return {...info,name:info.title,orders,group,mission}
  }
  const rate=activity=>activity==='rack'?40:activity==='deep' || activity?.startsWith('C')?65:0
  function premium(order,receipt) {
    if(!shift.paliers || order.index<0) return 0
    const activity=planning.day(order.day)?.activity
    if((activity==='rack' || activity==='deep') && receipt.sorted &&
        order.index===beforeDay(order.day).orders) return rate(activity)
    if(!activity?.startsWith('C')) return 0
    const source=importStock.origin(receipt.number)
    return source && source.bay===Number(activity.slice(1))-1?rate(activity):0
  }
  function brief(date,s=shift) {
    const d=day(date,s)
    if(!d || d.activity) return d
    const job=handling.byDay(date,s),special=s.specials?.includes(date)
    if(!job && !special) return d
    const option=freight.alternative(date,s)
    if(!option) return d
    const task=job && handling.definition(job)
    const duration=job?handling.seconds(job.id,job.dock,date,s):freight.seconds(date,s)
    const n=job?task.goods.length:1
    return {...d,title:job?task.name:option.item.goods,guide:job?task.brief:option.item.handling,
      count:d.count-option.qty+n,ordinary:d.ordinary-option.qty,technical:n,
      total:d.total-option.qty*d.seconds+duration}
  }
  function event(date,s) {
    const d=planning.day(date,s)
    if(!d || d.pause || d.activity || d.total>490 || ![11,15,23].includes(d.step)) return null
    return operatingEvents[[1,3,4,5,6][(s.planning.seed+date)%5]]
  }
  function counts(before,s) {
    const result={missing:0,groups:0,urgent:0,cancel:0}
    for(let date=2;date<before;date++) {
      const info=planning.day(date,s)
      result.missing+=6-info.orders.length
      if(info.group) result.groups++
    }
    return result
  }
  function mastered(row,level) {
    if(row.skill) return true
    if(level===1) return campaignMetrics({}).complete>0
    if(level===3) return !!shift.jobs?.some(j=>j.done===shift.day && ['unload','load','swap','double'].includes(handling.definition(j).kind))
    if(level===7) return !!cour.state?.job?.ledger.some(e=>e.day===shift.day && e.kind==='transfert')
    return false
  }
  function status() {
    if(!shift.paliers) return null
    const row=shift.paliers.days.at(-1),level=levelOf(row.step)
    const stage=stages[level-1],target=stages[level]
    const done=mastered(row,level)
    return {level,mastered:done,owned:!target || yard.owned(target.id),waiting:row.step===stage.to && !row.pause,
      goal:stage.goal,progress:done?'Objectif atteint':'À réaliser en service'}
  }
  function deposit(p,tier,id) {
    if(!shift.paliers || lanRole==='guest' || p.lost || p.loose || shift.elapsed>=closing) return
    const row=shift.paliers.days.at(-1),level=levelOf(row.step)
    if(row.skill || stages[level-1].id!==id) return
    if((level===2 && tier===1 && p.bay) || (level===4 && tier===3 && p.bay) ||
       (level===5 && p.mass>=1850) || level===6) {
      row.skill=true
      tabletDirty=true
      if(lanRole==='host') notifyLanBusiness()
    }
  }
  function advance() {
    const path=shift.paliers
    if(!path) return null
    const state=status(),{level,mastered:done}=state
    const step=nextStep(path.days.at(-1),state)
    let carry=0
    for(const id of reservations.keys()) {
      const order=orderInfo(id)
      carry+=Math.max(0,order.size-orderRefs(order).filter(n=>outcomes.get(n)?.dock===order.dock).length)
    }
    const row={step,carry}
    if(done && levelOf(step)===level) row.skill=true
    const job=handling.current(),outdoor=cour.state?.job
    if(job) row.pending=handling.seconds(job.id,job.dock,job.day,shift)
    if(['quai','attente','route'].includes(outdoor?.phase))
      row.pending=(row.pending || 0)+(outdoor.kind==='transfert'?360:180)
    if(row.pending) {
      row.pending=Math.min(budget,row.pending)
      row.pause=true
    }
    const pathNext={seconds:path.seconds,days:[...path.days,row]}
    if(program(shift.day+1,{...shift,paliers:pathNext}).pause) row.pause=true
    return pathNext
  }
  function valid(s) {
    const p=s.paliers
    if(p===undefined) return true
    if(!p || !s.planning || s.stockDay!==1 || !tempos.includes(p.seconds) || !Array.isArray(p.days) ||
       p.days.length!==s.day || !p.days.length || !Array.isArray(s.contracts)) return false
    return p.days.every((row,i)=>{
      if(!row || !Number.isInteger(row.step) || row.step<1 || row.step>28 ||
        !Number.isSafeInteger(row.carry) || row.carry<0 || row.carry>i*18 ||
        (row.pause!==undefined && row.pause!==true) || (row.skill!==undefined && row.skill!==true) ||
        (row.pending!==undefined && (!row.pause || !Number.isInteger(row.pending) || row.pending<1 || row.pending>budget))) return false
      if(!i) return row.step===1 && !row.pause
      const prev=p.days[i-1],stage=stages[levelOf(prev.step)-1]
      return prev.pause?row.step===prev.step:row.step===next(prev.step) ||
        prev.step===stage.to && (row.step===stage.from || row.step===prev.step)
    })
  }
  return {scheduled,rate,premium,budget,program,create,day,brief,event,counts,valid,canSign,stages,status,deposit,advance,manifests}
})()
