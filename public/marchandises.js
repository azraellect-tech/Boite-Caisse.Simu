// The first seven indices are permanent, including in old purchase journals.
// Only a confirmed substitution changes a day. No additional reservation ID.
const freight=(()=>{
  const list=[
    ['TU','Tuyaux longs','Réseaux Delta','#63d4de',890,70,275,'E01','Surveillez les extrémités en virage.',2.52,.68,'metal'],
    ['BO','Bobine de câble','Câblerie Nord','#f09255',1080,110,340,'E02','Freinez en douceur. Le touret roule entre ses cales.',1.4,.85,'wood'],
    ['FU','Fûts cerclés','Huileries du Cap','#7b9ffe',960,85,285,'E01','Entrez droit et limitez le roulis des fûts.',1.4,.89,'metal'],
    ['CI','Citerne','Hydro Service','#3cd2ad',1230,125,395,'E02','Laissez le liquide se stabiliser avant de tourner.',1.4,.86,'metal'],
    ['VI','Vitrage vertical','Miroiterie Atlas','#a0e9fa',780,140,445,'E01','Gardez le mât bas. Le vitrage craint les chocs.',1.4,1.03,'mineral'],
    ['MA','Machine décentrée','Atelier Forge','#f5c34b',1290,150,440,'E02','Centrez les lames sous le repère jaune du moteur.',1.4,.89,'metal'],
    ['PD','Palette double','Logistique Horizon','#eb927e',1340,130,460,'E01','Seul, visez le centre. À deux, engagez une paire de lames par côté.',2.34,.77,'wood'],
    ['SA','Sacs de vrac','Minoterie du Val','#d9ba84',830,55,225,'E02','Démarrez progressivement pour éviter le glissement des sacs.',1.4,.79,'cardboard']
  ].map(([sku,goods,client,color,mass,price,rate,dock,handling,span,height,surface])=>({
    sku,goods,client,color,mass,price,rate,dock,handling,span,height,surface,special:true,
    glass:sku==='VI',value:price*40,fragility:sku==='VI'?'Très élevée':['MA','CI','BO'].includes(sku)?'Élevée':'Standard'
  }))
  // Choix facultatif du diesel. Garder la rotation des huit offres et les
  // indices des vieux journaux, même après l’acquisition du D50.
  const block={sku:'BL',goods:'Bloc de fonte',client:'Fonderie du Parc',color:'#ffad64',
    mass:1850,price:180,rate:580,dock:'E02',handling:'Diesel requis · Gardez la charge basse.',
    span:1.4,height:.53,surface:'metal',special:true,glass:false,value:7200,fragility:'Standard'}
  const bySku=sku=>sku===block.sku?block:list.find(p=>p.sku===sku)
  let trial=null,result=null
  function alternative(date,s=shift) {
    const info=planning.day(date,s)
    if(!info) return null
    // Le programme du matin a déjà réservé les unités des travaux techniques.
    // Seule une journée ordinaire peut céder l'un de ses appels à une option.
    if(s.paliers && (info.level<3 || info.activity || info.pause)) return null
    // Keep the mission, heavy goods, groupage and cancellable last call.
    const options=[1,3,4,0].filter(i=>i<info.orders.length-1 && !(info.group && !i) && info.orders[i][1]<5)
    const slot=options.find(i=>info.orders[i][1]!==2) ?? options[0]
    if(slot===undefined) return null
    const [at,owner,qty]=info.orders[slot]
    const item=s.blocks?.includes(date)?block:list[(date-planning.start(s))%list.length]
    return {slot,item,at:at*minuteMs,qty,owner}
  }
  function seconds(date,s=shift,heavy=s.blocks?.includes(date)) {
    return s.paliers?s.paliers.seconds+(heavy?55:45):0
  }
  function fits(date,s,cost) {
    if(!s.paliers) return true
    const day=paliers.program(date,s)
    const offer=alternative(date,s)
    return !!offer && day.total-offer.qty*day.seconds+cost<=paliers.budget
  }
  function substitute(order,slot,s) {
    if(!s.specials?.includes(order.day)) return order
    const offer=alternative(order.day,s)
    if(offer?.slot!==slot) return order
    return {...order,...offer.item,priority:false,size:1}
  }
  function valid(s) {
    const days=s.specials
    if(s.blocks!==undefined && (!Array.isArray(s.blocks) || !Array.isArray(days) ||
      new Set(s.blocks).size!==s.blocks.length || !s.blocks.every(d=>days.includes(d)))) return false
    if(days===undefined) return true
    return Array.isArray(days) && days.length<=s.day+3 && new Set(days).size===days.length &&
      days.every(date=>Number.isSafeInteger(date) && date>=5 && date<=s.day+3 && alternative(date,s) &&
        (!s.paliers || date<=s.day && fits(date,s,seconds(date,s))))
  }
  function windowOpen(date) {
    if(!careerMode || !Number.isSafeInteger(date) || date<shift.day || date>shift.day+3 ||
       shift.elapsed>=closing || shift.specials?.includes(date) || handling.byDay(date)) return false
    if(date!==shift.day && shift.paliers) return false
    const offer=alternative(date)
    return !!offer && (date>shift.day || shift.elapsed<offer.at)
  }
  function available(date,heavy=false) {
    return windowOpen(date) && fits(date,shift,seconds(date,shift,heavy))
  }
  function accept(date,heavy=false) {
    if(heavy && !yard.owned('diesel')) return false
    if(lanRole==='guest' || !available(date,heavy)) return false
    if(heavy) (shift.blocks??=[]).push(date)
    ;(shift.specials??=[]).push(date)
    tabletDirty=true
    refreshSkipLabel()
    renderDeliveryHud()
    saveCareer()
    if(lanRole==='host') notifyLanBusiness()
    return true
  }
  function offerCard(date) {
    if(handling.byDay(date)) return ''
    const offer=alternative(date)
    if(!offer) return ''
    const {item,qty,owner,slot,at}=offer
    const accepted=shift.specials?.includes(date)
    if(!accepted && !available(date)) return ''
    const order=orderInfo(beforeDay(date).orders+slot)
    const when=clockLabel(at)
    const diesel=available(date,true) && yard.owned('diesel')?
      `<button data-special="${date}" data-block="1">Choisir le bloc de fonte · D50 · 1 850 kg · E02 · Achat 180 € · Départ 580 €</button>`:''
    const button=available(date)?`<button data-special="${date}" class="primary">Choisir ce lot</button>`:''
    return `<div class="freight-terms" style="--route:${item.color}"><b class="rack">${item.sku}</b>
      <div><strong>${item.goods} · ${item.mass} kg</strong> <b>${item.dock} · ${dueLabel(order)}</b>
      <p>${item.client} · Achat ${euros.format(item.price)} · Départ à temps ${euros.format(item.rate)}</p>
      <p>${item.handling}</p>
      <small>${accepted?'Lot choisi · 1 unité à prévoir dans la boutique.':
        `Option avant J${date} à ${when} · Remplace ${qty} × ${products[owner].goods} par une seule charge. Choix définitif.`}</small>
      </div><div>${button}${diesel}</div></div>`
  }
  const span=p=>p?.special?.span ?? 1.4
  const feet=p=>p?.special?.sku==='PD'?[-.79,0,.79]:[-.61,0,.61]
  const depth=p=>p?.special?.sku==='PD'?2.34:1.4
  const bodyDepth=p=>p?.special?.span>1.4?p.special.span:1.27
  function plate(p) {
    return rect(p.x,p.z,p.a,.7,depth(p)/2)
  }
  function setup(p,item) {
    const selected=item?.special?item:null
    if(p.special===selected) return
    p.special=selected
    p.motion=null
    p.cg={...p.baseCg}
    if(selected) {
      p.cg={x:0,z:selected.sku==='MA'?.20:0,height:selected.height}
      if(['CI','BO','FU','SA'].includes(selected.sku)) p.motion=[0,0,0,0]
    }
    freightModels.install(p,selected)
    if(p.motion) animate(p)
    const body=neighbours[p.id-1]
    if(body) {
      const shape=body.shapes[0]
      shape.halfExtents.z=span(p)/2
      shape.updateConvexPolyhedronRepresentation()
      shape.updateBoundingSphereRadius()
      body.updateBoundingRadius()
      body.aabbNeedsUpdate=true
    }
  }
  function validMotion(data) {
    return data==null || Array.isArray(data) && data.length===4 &&
      data.every((v,i)=>Number.isFinite(v) && Math.abs(v)<=(i%2?3:.25))
  }
  function restore(p,motion) {
    if(!p.motion) return
    if(motion) p.motion=[...motion]
    animate(p)
  }
  // Liquid and imperfectly secured loads respond in pallet coordinates.
  // Position displaces the load centre and drives the corresponding mesh.
  function animate(p) {
    const [dx,,dz]=p.motion
    const sku=p.special.sku
    const fraction=sku==='CI'?.68:sku==='BO'?.88:.75
    p.cg.x=dx*fraction
    p.cg.z=dz*fraction
    freightModels.motion(p,dx,dz)
  }
  function react(p,dt,ax,az) {
    if(!p.motion || p.lost || p.loose) return
    const sku=p.special.sku
    const [spring,damping,force,limit]=response[sku]
    // Secure the load to the deck, never the forklift to the pallet.
    // The cage of an IBC can be lashed, its contents still slosh.
    const recoil=force*controlDesk.mobility(p)
    for(const i of [0,2]) {
      if(i===2 && sku==='BO') continue
      const m=p.motion
      let v=clamp(m[i+1]+dt*((i?az:ax)*recoil-spring*m[i]-damping*m[i+1]),-3,3)
      m[i]=clamp(m[i]+v*dt,-limit,limit)
      if(Math.abs(m[i])>=limit && v*m[i]>0) {
        v*=-.28
      }
      m[i+1]=v
      if(Math.abs(m[i])+Math.abs(v)<.0001) m[i]=m[i+1]=0
    }
    animate(p)
  }
  const response={CI:[26,2.1,.64,.19],BO:[11,2.6,.65,.14],FU:[76,7,.55,.055],SA:[29,8,.50,.092]}
  function inertia(p,dt,ax,az,c,s) {
    react(p,dt,ax*c+az*s,az*c-ax*s)
  }
  function hint() {
    if(tandem.active || tandem.remote) return tandem.message()
    if(cargo?.special && !cargo.lost && !instruction && cargo.damage<=.05 && fork.carry && lift===fork.target &&
       !exits.some(d=>onExit(cargo,d))) {
      const {bill:b,special:item}=cargo
      return `${b.ref} · ${item.goods} · ${b.dock || 'Réserve'} · ${item.handling}`
    }
    if(!careerMode && trial && !cargo && !instruction) {
      const again=lanRole==='guest'?'L’hôte peut relancer avec F1':'F1 pour changer'
      if(broken) return 'Charge cassée · '+again
      if(result) {
        const status=result===trial.dock?'Livraison réussie sur '+result:'Erreur de quai · '+result+' au lieu de '+trial.dock
        return status+' · '+again
      }
      if(inlets[0].load) return `${trial.goods} · Réception en cours sur D01 · Destination ${trial.dock}`
      if(!exits.some(d=>d.load) && !fork.carry && lift===0 && !support(0))
        return `${trial.goods} · ${trial.dock} · ${trial.handling} · ${again}`
    }
    return ''
  }
  return {list,block,bySku,alternative,seconds,fits,windowOpen,substitute,valid,available,accept,offerCard,span,feet,depth,bodyDepth,plate,
    setup,validMotion,restore,react,inertia,hint,get trial(){return trial},set trial(sku){trial=bySku(sku) || null},
    get result(){return result},set result(id){result=id}}
})()
