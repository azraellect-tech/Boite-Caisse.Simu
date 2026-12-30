// Approvisionnement par conteneur. L’achat et la réception sont deux événements
// distincts. Seule la dépose du conteneur attribue des numéros aux marchandises.
const importStock=(()=>{
  const catalog=[
    {skus:['FO','PA','IN','IM','TE'],min:4,max:6,discount:20},
    {skus:['EL','VE','VI'],min:3,max:5,discount:25,vehicle:'pince'},
    {skus:['BL'],min:2,max:3,discount:30,vehicle:'diesel'}
  ]
  const rent=15
  const get=(id,s=shift)=>s.imports?.[id-1] || null
  const label=bay=>'C0'+(bay+1)
  const item=sku=>products.find(p=>p.sku===sku)
  const fail=text=>({ok:false,text})
  function price(bay,skus) {
    const group=Number.isInteger(bay) && catalog[bay]
    if(!group || !Array.isArray(skus) || skus.length<group.min || skus.length>group.max ||
       !skus.every(sku=>group.skus.includes(sku))) return null
    const standard=skus.reduce((sum,sku)=>sum+item(sku).price,0)
    return {standard,discount:group.discount,count:skus.length,cost:Math.round(standard*(100-group.discount)/100)}
  }
  function quote(bay,skus) {
    const estimate=price(bay,skus)
    if(!estimate) return {cost:0,standard:0,discount:0,count:0,error:'Composition du lot invalide.'}
    const vehicle=catalog[bay].vehicle
    const error=!careerMode?'':shift.elapsed>=closing || shift.day<shift.stockDay?'Importations fermées pour la journée.':
      vehicle && !yard.owned(vehicle)?'Garage · '+yard.spec(vehicle).name+' requis.':
      estimate.cost>statement(shift.day).cash?'Trésorerie insuffisante.':''
    return {...estimate,cost:careerMode?estimate.cost:0,error}
  }
  function buy(bay,skus) {
    if(lanRole==='guest') return fail('Achat réservé à l’hôte.')
    const {cost,error}=quote(bay,skus)
    if(error) return fail(error)
    const list=(shift.imports??=[])
    if(list.some(e=>e.bay===bay && e.first===null)) return fail('Livraison déjà prévue en '+label(bay)+'.')
    const id=list.length+1
    list.push({id,bay,skus:[...skus],day:shift.day,elapsed:shift.elapsed,cost,
      first:null,delivered:null,arrival:null,fees:[]})
    return {ok:true,id,cost,text:'Commande confirmée · '+label(bay)+' · '+skus.length+' colis.'}
  }

  // Les lots D01/D02 gardent leur calendrier et leurs indices historiques.
  // Une arrivée en cour peut s’intercaler devant ou au milieu de leur file.
  // Indexer uniquement les tranches déjà livrées, même si deux camions arrivent
  // dans l’ordre inverse des achats. Le cache disparaît avec la partie.
  const indexes=new WeakMap()
  function index(list) {
    let cache=indexes.get(list)
    if(cache) return cache
    const rows=list.filter(e=>e.first!==null).sort((a,b)=>a.first-b.first)
    let count=0
    const ranges=rows.map(e=>({e,end:e.first+e.skus.length,through:count+=e.skus.length}))
    cache={ranges,count}
    indexes.set(list,cache)
    return cache
  }
  const received=(s=shift)=>s.imports?index(s.imports).count:0
  const pending=(s=shift)=>s.imports?.reduce((n,e)=>e.first===null?n+e.skus.length:n,0) || 0
  function range(n,s) {
    if(!s.imports) return null
    const {ranges}=index(s.imports)
    let lo=0,hi=ranges.length
    while(lo<hi) {
      const m=(lo+hi)>>1
      if(ranges[m].e.first<=n) lo=m+1
      else hi=m
    }
    return ranges[lo-1] || null
  }
  function origin(n,s=shift) {
    const r=range(n,s)
    return r && n<r.end?r.e:null
  }
  function receipt(n,s) {
    const r=range(n,s)
    if(!r || n>=r.end) return n-(r?.through || 0)
    const e=r.e,product=item(e.skus[n-e.first])
    const {goods,value,fragility}=product
    return {owner:products.indexOf(product),client:null,goods,value,fragility,
      day:e.delivered,arrival:e.arrival,dock:null,due:null}
  }
  function freeOrder(n,s) {
    const e=origin(n,s)
    if(!e) return null
    const product=item(e.skus[n-e.first])
    return product.client?product:clients[products.indexOf(product)]
  }
  function unload(id,positions) {
    const e=get(id)
    if(lanRole==='guest' || !e || e.first!==null || !Array.isArray(positions) ||
      positions.length!==e.skus.length || positions.some(p=>!p || ![p.x,p.z,p.a].every(Number.isFinite)))
      return fail('Manifeste indisponible ou déjà livré.')
    const available=pallets.filter(p=>(careerMode || p.id>freeLoads) &&
      !p.active && !p.outbound && !p.fall && !p.loose && !p.inbound)
    if(available.length+poolLimit-pallets.length<positions.length)
      return fail('Stock saturé · Libérez des places pour décharger le conteneur.')
    // Vérifier la capacité pour l’ensemble du lot avant d’attribuer un seul numéro.
    while(available.length<positions.length) available.push(addPallet())
    e.first=(careerMode?issuedCount(shift):freeLoads+received())+1
    e.delivered=shift.day
    e.arrival=shift.elapsed
    indexes.delete(shift.imports)
    const numbers=positions.map(({x,z,a},i)=>{
      const p=available[i],n=e.first+i
      recycle(p)
      assignShipment(p,shipment(n,masses[(p.id-1)%masses.length],careerMode))
      Object.assign(p,{x,z,a,active:true})
      locateStock(p)
      pose(p)
      return n
    })
    if(careerMode) reserveStock()
    return {ok:true,numbers,text:label(e.bay)+' · '+numbers.length+' colis réceptionnés.'}
  }
  function fee(id,amount=rent) {
    const e=get(id)
    if(!careerMode || lanRole==='guest' || amount!==rent || !e?.delivered ||
      shift.day<e.delivered+2 || e.fees.includes(shift.day) || e.fees.length>=3)
      return fail('Aucuns frais supplémentaires.')
    e.fees.push(shift.day)
    return {ok:true,text:label(e.bay)+' · Immobilisation · '+rent+' €.'}
  }
  function pay(account,day) {
    if(!shift.imports) return
    function post(d,time,label,cost,category) {
      if(d>day) return
      account.cash-=cost
      if(d!==day) return
      account.net-=cost
      account.entries.push({time,label,amount:-cost,change:0,xp:0,category})
    }
    for(const e of shift.imports) {
      post(e.day,clockLabel(e.elapsed),'Importation '+label(e.bay)+' · '+e.skus.length+' colis',e.cost,'supplies')
      for(const date of e.fees) post(date,'08:00','Immobilisation · '+label(e.bay),rent,'expense')
    }
  }
  function refresh() {
    tabletDirty=dirty=true
    if(lanRole==='host') notifyLanBusiness()
    if(careerMode) {
      updateCash()
      renderDeliveryHud()
      autoSaveCareer()
    }
  }
  function valid(s,free=false,park=undefined) {
    if(s.imports===undefined) return true
    if(!Array.isArray(s.imports) || !free && (!Array.isArray(s.supply?.lots) || s.day<s.stockDay)) return false
    const when=(d,t)=>Number.isSafeInteger(d) && d>=s.stockDay && d<=s.day &&
      Number.isFinite(t) && t>=0 && t<=closing && (d<s.day || t<=s.elapsed)
    const waiting=new Set()
    let last=null
    for(const [i,e] of s.imports.entries()) {
      if(!e || e.id!==i+1 || !when(e.day,e.elapsed) || e.elapsed===closing ||
         !Array.isArray(e.fees) || e.fees.length>3 ||
         last && (e.day<last.day || e.day===last.day && e.elapsed<last.elapsed)) return false
      last=e
      const bill=price(e.bay,e.skus)
      if(!bill || e.cost!==(free?0:bill.cost)) return false
      const vehicle=catalog[e.bay].vehicle
      // Les instantanés commerciaux LAN et le parc sont envoyés séparément.
      if(park!==undefined && vehicle && !park?.purchases.some(p=>p.id===vehicle &&
         (p.day<e.day || p.day===e.day && p.time<=e.elapsed))) return false
      if(e.first===null) {
        if(e.delivered!==null || e.arrival!==null || e.fees.length || waiting.has(e.bay)) return false
        waiting.add(e.bay)
        continue
      }
      if(!Number.isSafeInteger(e.first) || e.first<=0 || !when(e.delivered,e.arrival) ||
         e.delivered<e.day || e.delivered===e.day && e.arrival<e.elapsed ||
         free && e.fees.length || !e.fees.every((d,i)=>Number.isSafeInteger(d) && d>=e.delivered+2 &&
           d<=s.day && (!i || d>e.fees[i-1]))) return false
    }
    // Ne jamais faire confiance à un index construit avant validation des données.
    indexes.delete(s.imports)
    let next=1,previous=null
    for(const {e,end,through} of index(s.imports).ranges) {
      const ordinary=e.first-1-(through-e.skus.length)
      if(e.first<next || previous && (e.delivered<previous.delivered ||
        e.delivered===previous.delivered && e.arrival<previous.arrival)) return false
      if(free?ordinary!==freeLoads:ordinary>releasedCount({day:e.delivered,elapsed:e.arrival,supply:s.supply})) return false
      next=end
      previous=e
    }
    return free || next-1<=issuedCount(s)
  }
  const validFree=imports=>valid({imports,stockDay:1,day:1,elapsed:0},true)
  return {catalog,quote,buy,get,origin,unload,fee,pay,refresh,valid,validFree,receipt,freeOrder,received,pending}
})()
