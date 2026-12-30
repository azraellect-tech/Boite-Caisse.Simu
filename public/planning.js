// The host and the save file carry a seed, a cutover date and the pilot's
// decisions. Reading a forecast must never advance a random number stream.
const planning=(()=>{
  const profiles=[
    {name:'Calme',calls:4,min:10,spread:3},
    {name:'Régulière',calls:5,min:14,spread:2},
    {name:'Soutenue',calls:6,min:16,spread:3},
    {name:'Groupage',calls:6,min:19,spread:3}
  ]
  const offers=[
    {client:'Festival Lumen',owner:3,dock:'E02',bonus:40,rule:'express',label:'Départ express'},
    {client:'Hôtel des Rives',owner:4,dock:'E01',bonus:35,rule:'stored',label:'À ranger en rayon avant l’ouverture'},
    {client:'Musée du Port',owner:6,dock:'E02',bonus:55,rule:'intact',label:'Verrerie intacte, sans choc'},
    {client:'Clinique du Lac',owner:0,dock:'E02',bonus:40,rule:'express',label:'Départ express'},
    {client:'Salon Pixel',owner:2,dock:'E01',bonus:45,rule:'intact',label:'Matériel intact, sans choc'},
    {client:'Archives du Canal',owner:1,dock:'E01',bonus:35,rule:'stored',label:'À ranger en rayon avant l’ouverture'}
  ]
  const cache=new WeakMap()
  function create(from) {
    return {from,seed:crypto.getRandomValues(new Uint32Array(1))[0],choices:[]}
  }
  function random(seed,index,stream) {
    let n=seed^Math.imul(index+1,0x9e3779b1)^Math.imul(stream,0x85ebca6b)
    return limit=>{
      n=(n+0x6d2b79f5)|0
      let x=Math.imul(n^(n>>>15),1|n)
      x^=x+Math.imul(x^(x>>>7),61|x)
      return Math.floor(((x^(x>>>14))>>>0)*limit/4294967296)
    }
  }
  function shuffle(list,draw) {
    for(let i=list.length-1;i>0;i--) {
      const j=draw(i+1)
      ;[list[i],list[j]]=[list[j],list[i]]
    }
    return list
  }
  // Comparing the previous raw last entry is enough: only the first two
  // entries can swap at a seam, and every deck has at least four entries.
  function deck(p,block,stream) {
    function deal(i) {
      const draw=random(p.seed,i,stream)
      if(stream===1 && i===0) return draw(2)?[1,3,0,2]:[2,3,0,1]
      const n=stream===1?4:stream===2?operatingEvents.length:offers.length
      return shuffle(Array.from({length:n},(_,i)=>i),draw)
    }
    const list=deal(block)
    if(block && list[0]===deal(block-1).at(-1)) [list[0],list[1]]=[list[1],list[0]]
    return list
  }
  function memo(p) {
    let m=cache.get(p)
    if(!m || m.seed!==p.seed || m.from!==p.from) {
      m={seed:p.seed,from:p.from,days:new Map(),events:new Map()}
      cache.set(p,m)
    }
    return m
  }
  const start=s=>Math.max(s.planning?.from ?? Infinity,s.stockDay+4)
  function day(date,s=shift) {
    const p=s.planning
    if(s.paliers) return date===1?null:paliers.scheduled(date,s,offers)
    const from=start(s)
    if(!p || date<from) return null
    const days=memo(p).days
    if(days.has(date)) return days.get(date)
    const offset=date-from,block=Math.floor(offset/4)
    const sequence=deck(p,block,1)
    const kind=sequence[offset%4],profile=profiles[kind]
    const draw=random(p.seed,date,4)
    const target=profile.min+draw(profile.spread)
    const group=kind===3?{product:[0,1,3,4][draw(4)],qty:6}:null
    let mission=null
    if(kind===1 || kind===2) {
      const number=block*2+sequence.slice(0,offset%4).filter(i=>i===1 || i===2).length
      mission=offers[deck(p,Math.floor(number/offers.length),3)[number%offers.length]]
    }
    // Leave room for the original six codes per day. Empty slots are never
    // issued and existing contracts retain their separate negative indices.
    const n=profile.calls
    const owners=Array(n)
    const freight=date-Math.max(s.freightDay,s.stockDay+4)
    if(freight>=0 && freight%4<2) owners[group?1:0]=5+freight%4
    if(group) owners[0]=group.product
    if(mission) owners[2]=mission.owner
    // Keep a comparable share of high-margin electronics despite the
    // reserved slots. Randomise the times at which the priority calls open.
    const slots=shuffle(Array.from({length:n},(_,i)=>i).filter(i=>owners[i]===undefined),draw)
    const second=n===6 && (!group || draw(2))
    const priority=Number(second)+Number(mission?.owner!==2)
    const others=shuffle([0,1,3,4],draw)
    slots.forEach((slot,i)=>{owners[slot]=i<priority?2:others.pop()})
    const sizes=Array(n).fill(2)
    if(group) sizes[0]=group.qty
    for(let left=target-sizes.reduce((a,b)=>a+b,0);left>0;left--) {
      const available=sizes.map((q,i)=>q<(i===2 && mission?3:4)?i:-1).filter(i=>i>=0)
      sizes[available[draw(available.length)]]++
    }
    const orders=sizes.map((qty,i)=>{
      const at=group && !i?10:16+Math.round(i*432/(n-1))+draw(40)
      const deadline=group && !i?370:at+158+draw(124)
      return [at,owners[i],qty,deadline]
    })
    const result={name:profile.name,orders,group,mission}
    days.set(date,result)
    return result
  }
  function eventStart(s) {
    return Math.max(operationsStart(s),start(s)+1)
  }
  function event(date,s) {
    if(s.paliers) return paliers.event(date,s)
    const offset=date-eventStart(s)
    if(offset<0 || offset%3===2) return null
    const p=s.planning,events=memo(p).events
    const size=operatingEvents.length
    const index=Math.floor(offset/3),block=Math.floor(index/size)
    if(!events.has(block)) {
      const draw=random(p.seed,block,5)
      events.set(block,deck(p,block,2).map(i=>({at:draw(2),event:operatingEvents[i]})))
    }
    const selected=events.get(block)[index%size]
    return selected.at===offset%3?selected.event:null
  }
  // Count complete blocks arithmetically. Save validation checks only the
  // current partial blocks, independently of the length of a career.
  function counts(before,s) {
    if(s.paliers) return paliers.counts(before,s)
    const from=start(s)
    const legacy=Math.max(0,Math.min(before,from)-operationsStart(s))
    const size=operatingEvents.length
    const result={missing:0,groups:0,urgent:Math.ceil(legacy/size),cancel:Math.ceil(Math.max(0,legacy-2)/size)}
    if(before<=from) return result
    const length=before-from,blocks=Math.floor(length/4)
    result.missing=blocks*3
    result.groups=blocks
    for(let d=from+blocks*4;d<before;d++) {
      const info=day(d,s)
      result.missing+=6-info.orders.length
      if(info.group) result.groups++
    }
    const cycles=Math.floor(Math.max(0,before-eventStart(s))/(3*size))
    result.urgent+=cycles
    result.cancel+=cycles
    for(let d=eventStart(s)+cycles*3*size;d<before;d++) {
      const id=event(d,s)?.id
      if(id==='cancel' || id==='urgent') result[id]++
    }
    return result
  }
  function valid(s) {
    if(!paliers.valid(s)) return false
    const p=s.planning
    if(p===undefined) return true
    if(!p || !Number.isSafeInteger(p.from) || p.from<5 ||
       !Number.isInteger(p.seed) || p.seed<0 || p.seed>0xffffffff ||
       !Array.isArray(p.choices) || p.choices.length>s.day+3) return false
    const seen=new Set()
    for(const choice of p.choices) {
      if(!Number.isSafeInteger(choice?.day) || choice.day<p.from || choice.day>s.day+3 ||
         typeof choice.accepted!=='boolean' || seen.has(choice.day) || !day(choice.day,s)?.mission) return false
      seen.add(choice.day)
    }
    return true
  }
  function choice(date,s=shift) {
    const p=s.planning
    if(!p) return
    const m=memo(p)
    if(m.decisions?.size!==p.choices.length)
      m.decisions=new Map(p.choices.map(c=>[c.day,c.accepted]))
    return m.decisions.get(date)
  }
  function deadline(m,arrival) {
    return clockLabel(arrival+(m.rule==='express'?95:170)*minuteMs)
  }
  function decorate(info,slot,order,s) {
    if(info.group && slot===0)
      return {...order,client:'Transit du Port',rate:45,group:true,priority:false}
    if(slot!==2 || !info.mission || !choice(order.day,s)) return order
    const m=info.mission
    return {...order,client:m.client,dock:m.dock,mission:m,
      dueDay:order.day,due:deadline(m,order.arrival)}
  }
  function bonus(order,receipt) {
    const m=order.mission
    return m && (m.rule==='express' || (m.rule==='stored'?receipt.sorted:receipt.intact))?m.bonus:0
  }
  function canDecide(date) {
    if(shift.paliers && date!==shift.day) return false
    if(!careerMode || !Number.isSafeInteger(date) || date<shift.day || date>shift.day+3 ||
       shift.elapsed>=closing || choice(date)!==undefined) return false
    const info=day(date)
    return !!info?.mission && (date>shift.day || shift.elapsed<info.orders[2][0]*minuteMs)
  }
  function decide(date,accepted) {
    if(lanRole==='guest' || typeof accepted!=='boolean' || !canDecide(date)) return false
    shift.planning.choices.push({day:date,accepted})
    schedules.delete(shift.supply)
    tabletDirty=true
    refreshSkipLabel()
    renderDeliveryHud()
    saveCareer()
    if(lanRole==='host') notifyLanBusiness()
    return true
  }
  function nextSupply(date,s) {
    const group=day(date,s)?.group
    if(!group) return s.supply
    const {base,lots}=s.supply,last=lots.at(-1)
    const first=last?last.first+last.qty:base+1
    return {base,lots:[...lots,{...group,first,day:date,elapsed:0,price:0}]}
  }
  function badge() {
    const info=day(shift.day)
    if(info?.mission && shift.elapsed<info.orders[2][0]*minuteMs && choice(shift.day)===undefined) return 'Mission'
    if(operationsEvent(shift.day)) return 'Imprévu'
    return info?.group?'Groupage':''
  }
  function summary(date) {
    const info=day(date)
    if(!info) return ''
    const m=info.mission
    let detail=''
    if(info.group) detail=` · ${info.group.qty} palettes fournies à ${clockLabel(transit)}`
    else if(m && choice(date)!==false) detail=` · ${choice(date)?'Mission acceptée':'Offre'} · ${m.client}`
    return `${info.name} · ${requested(ordersOn(date))} palettes demandées${detail}`
  }
  function card(date) {
    const info=day(date)
    if(!info) return ''
    const {mission:m,group}=info
    if(group) {
      const order=orderInfo(beforeDay(date).orders)
      return `<div><strong>Transit du Port · Groupage</strong>
        <p>${group.qty} palettes · ${order.goods} · Réception à ${clockLabel(transit)} sur D01 et D02, selon les places libres.
        La boutique déduit déjà cet arrivage des besoins.</p></div>
        <b>${order.dock} · ${order.due} · ${euros.format(order.rate)} / palette</b>`
    }
    if(!m && shift.paliers) return ''
    if(!m) return '<div><strong>Journée calme</strong><p>Profitez des creux pour ranger les réserves et préparer les prochaines commandes.</p></div>'
    const [at,owner,qty]=info.orders[2]
    const arrival=at*minuteMs,opening=clockLabel(arrival),decision=choice(date)
    const expired=date<shift.day || (date===shift.day && shift.elapsed>=arrival)
    if(decision===false || (decision===undefined && expired))
      return `<div><strong>Offre ${decision===false?'refusée':'expirée'} · ${m.client}</strong>
        <p>La commande habituelle de ${opening} est maintenue sans pénalité.</p></div>`
    const accepted=decision===true
    const original=clients[owner] || products[owner]
    const actions=canDecide(date)?`<div class="mission-actions">
      <button data-mission="no" data-date="${date}">Refuser</button>
      <button class="primary" data-mission="yes" data-date="${date}">Accepter</button></div>`:''
    return `<div><div class="mission-head"><strong>${accepted?'Mission acceptée':'Mission facultative'} · ${m.client}</strong>
        <b>+${euros.format(m.bonus)} / palette</b></div>
      <p>${qty} × ${original.goods} · ${opening} → ${m.dock} à ${deadline(m,arrival)} au plus tard</p>
      <p>${m.label} · Prime par palette conforme et livrée à temps.</p>
      ${accepted?'':`<small>${actions?'Décidez':'Décision possible en service'} avant J${date} à ${opening}. Sans accord, ${original.client} conserve ce lot, sans pénalité.</small>`}
      </div>${actions}`
  }
  return {create,start,day,event,counts,valid,choice,decorate,bonus,canDecide,decide,nextSupply,badge,summary,card}
})()
