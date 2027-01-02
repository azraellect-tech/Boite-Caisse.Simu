// Cour 17.7.16. L'hôte fait avancer une file de mouvements et un seul
// porte-conteneur. Les réservations appartiennent aux emplacements, les
// achats et les références de stock au journal de l'entreprise.
const importsYard=(()=>{
  const south=-23.61,half=Math.PI/2
  const bays=[27.5,34.5,41.5].map((x,i)=>{
    const length=i===2?6.06:12.19,z=south-length/2
    return {i,x,z,length,code:'C0'+(i+1),area:{x,z,a:0,w:1.22,d:length/2,c:1,s:0}}
  })
  const types=importStock.catalog.map((v,i)=>({...v,vehicle:v.vehicle||'elec',
    name:['Lots courants','Marchandises fragiles','Fonderie'][i],short:['T18','P24','D50'][i]}))
  const smooth=v=>v<0?0:v>1?1:v*v*(3-2*v)
  const slot=(id,n,legacy=false)=>({id,n,status:legacy?'yard':'waiting',doors:legacy?[1,1]:[0,0],
    targets:legacy?[1,1]:[0,0],stuck:0})
  const initial=(legacy=false)=>({seq:legacy?3:0,slots:bays.map(({i})=>legacy?slot(-1,i+1,true):null),trip:null})
  const inRange=(v,a,b)=>Number.isFinite(v) && v>=a && v<=b
  function valid(d) {
    if(d===undefined) return true // ancien service avec trois caisses à poste
    if(!d || !Number.isSafeInteger(d.seq) || d.seq<0 || !Array.isArray(d.slots) || d.slots.length!==3) return false
    if(d.billed!==undefined && (!Number.isSafeInteger(d.billed) || d.billed<1)) return false
    const serial=new Set(),ids=new Set(),t=d.trip
    if(t!==null && (!t || !Number.isInteger(t.i) || !d.slots[t.i] || !sideRoute.valid(t.r,t.i) ||
      !['in','pads','lift','fold','out'].includes(t.phase) || !inRange(t.p,0,1) ||
      (t.phase==='in'?t.r.leg!==0:t.phase==='out'?t.r.leg===0 && !sideRoute.parked(t.r):!sideRoute.parked(t.r)) ||
      typeof t.back!=='boolean' || typeof t.blocked!=='boolean')) return false
    for(const [i,s] of d.slots.entries()) {
      if(s===null) continue
      if(!s || !['waiting','arrival','yard','return','pickup'].includes(s.status) ||
        !Number.isSafeInteger(s.id) || s.id< -1 || !Number.isSafeInteger(s.n) || s.n<=0 || s.n>d.seq ||
        s.id===-1 && ['waiting','arrival'].includes(s.status) ||
        serial.has(s.n) || s.id>0 && ids.has(s.id) ||
        !Array.isArray(s.doors) || s.doors.length!==2 || !s.doors.every(v=>inRange(v,0,1)) ||
        !Array.isArray(s.targets) || s.targets.length!==2 || !s.targets.every(v=>v===0 || v===1) ||
        ![0,1,2,3].includes(s.stuck) || s.status!=='yard' && !closed(s)) return false
      serial.add(s.n)
      ids.add(s.id)
      if(s.status==='arrival' && (t?.i!==i || t.back || ['fold','out'].includes(t.phase)) ||
         s.status==='pickup' && (t?.i!==i || !t.back)) return false
    }
    if(t && (t.back?d.slots[t.i].status!=='pickup':
        ['fold','out'].includes(t.phase)?!['yard','return'].includes(d.slots[t.i].status):d.slots[t.i].status!=='arrival')) return false
    return true
  }
  function matchesJob(d,job) {
    // Une réservation BC1 en attente doit avoir son contrat et réciproquement.
    const expected=job.kind==='conteneur' && job.phase==='attente'?job.index%3:-1
    if(!d) return expected===-1
    return d.slots.every((s,i)=>(s?.id===0 && ['arrival','waiting'].includes(s.status))===(i===expected))
  }
  function validOrders(d,calendar) {
    if(!d) return !calendar.imports?.length
    if(d.billed>calendar.day) return false
    return d.slots.every((s,i)=>{
      if(!s || s.id<=0) return true
      const bill=importStock.get(s.id,calendar)
      return bill?.bay===i && (bill.delivered!=null)===!['waiting','arrival'].includes(s.status)
    }) && (!calendar.imports || calendar.imports.every(b=>b.delivered!=null || d.slots[b.bay]?.id===b.id))
  }
  function door(i,k,q,wide=false) {
    const sign=k?1:-1,a=q*(wide?164:115)*Math.PI/180
    return rect(bays[i].x+sign*(1.18-.59*Math.cos(a)),south+.59*Math.sin(a),-sign*a,.59,.045)
  }
  const closed=s=>!s.doors.some(Boolean) && !s.targets.some(Boolean)
  const leaf=t=>smooth((t-.22)/.78)
  function transfer(t) {
    const f=t.phase==='lift'?t.p:['fold','out'].includes(t.phase)?1:0
    return t.back?1-f:f
  }
  function scene(c) {
    const d=c.imports,t=d?.trip
    let truck=null
    if(t) truck={...sideRoute.pose(t.r),i:t.i,back:t.back,blocked:t.blocked,phase:t.phase,transfer:transfer(t),
      pads:t.phase==='pads'?t.p:t.phase==='lift'?1:t.phase==='fold'?1-t.p:0}
    const boxes=bays.map(({x,z,i})=>{
      const s=d?.slots[i]
      if(!s || s.status==='waiting') return null
      const props={wide:s.id===-1,doors:s.doors.map(leaf),locks:s.doors.map(v=>smooth(v/.22))}
      if(s.status==='arrival'||s.status==='pickup' && !['in','pads'].includes(t.phase)) {
        const f=truck.transfer,a=truck.b,side=-3.20*smooth((f-.18)/.57)
        const y=1.26+.5*smooth(f/.18)-1.76*smooth((f-.75)/.25)
        const p=offset(rect(truck.x,truck.z,a),-5.70,side)
        return {...props,x:p.x,z:p.z,a,y}
      }
      return {...props,x,z,a:half,y:0}
    })
    return {truck,boxes}
  }
  function geometry(c,walls,roofs) {
    const d=c.imports
    if(!d) return
    const t=d.trip
    if(t) walls.push(...sideRoute.obstacles(t.r))
    for(const {x,z,length,i,area} of bays) {
      const s=d.slots[i]
      if(!s || s.status==='waiting') continue
      if(s.status==='arrival' || s.status==='pickup' && ['lift','fold','out'].includes(t.phase)) {
        if(t.phase==='lift') {
          const box=scene(c).boxes[i]
          walls.push({...rect(box.x,box.z,box.a,length/2,1.22),h:2.88+box.y})
        }
        continue
      }
      roofs.push(area)
      walls.push({...rect(x,z-length/2+.04,0,1.22,.04),h:2.88})
      for(const k of [0,1]) {
        walls.push({...rect(x+(k?1:-1)*1.18,z,0,.04,length/2),h:2.88})
        walls.push({...door(i,k,leaf(s.doors[k]),s.id===-1),h:2.75})
      }
    }
    if(t && !['in','out'].includes(t.phase)) {
      const {truck}=scene(c),q=smooth(truck.pads/.70),b=bays[t.i]
      if(q>0) for(const sign of [-1,1]) walls.push({
        ...rect(b.x-3.20+1.675*q,b.z+sign*(b.length/2+.5),0,1.25+2.025*q,.35),h:1.45})
    }
  }
  function interpolate(a,b,t) {
    if(!a || !b) return b
    const u=a.trip,v=b.trip,mix=(x,y)=>x+(y-x)*t
    if(!u && !v && !b.slots.some(s=>s?.doors.some(q=>q>0&&q<1))) return b
    let trip=v
    if(u && v && u.i===v.i && u.back===v.back && u.phase===v.phase)
      trip={...v,p:mix(u.p,v.p),r:sideRoute.interpolate(u.r,v.r,t)}
    return {...b,trip,slots:b.slots.map((s,i)=>{
      const old=a.slots[i]
      return old && s && old.n===s.n?{...s,doors:s.doors.map((q,k)=>mix(old.doors[k],q))}:s
    })}
  }
  function at(p) {
    if(!p?.active || p.x<25 || p.x>44 || p.z>south+.7) return ''
    const b=bays.find(b=>cour.state?.imports?.slots[b.i]?.status==='yard' && overlaps(b.area,footprint(p)))
    return b?'Conteneur '+b.code:''
  }
  function clampOnly(p) {
    return p?.bill?.number>0 && importStock.origin(p.bill.number)?.bay===1 && productFor(p.bill)?.sku==='EL'
  }
  // Emballage sur deux cales de protection. Conserver la garde des bras
  // du P24 et ôter tout le bois de la palette standard, clous compris.
  function packaging(p) {
    const bare=clampOnly(p)
    if(bare===!!p.cradle?.visible) return
    if(!p.cradle) {
      p.cradle=new THREE.Group()
      p.model.add(p.cradle)
      for(const side of [-1,1]) {
        const x=side*.538
        box(p.cradle,x,.16,0,.202,.32,1.27,material(0xdad7ca,'cardboardEdge'))
        for(const z of [-.61,.61]) box(p.cradle,x,.171,z,.208,.306,.06,material(0xf1c459,'paint'))
        box(p.cradle,x,.013,0,.209,.026,1.27,0x263645)
      }
      p.cradle.traverse(configureShadows)
      graphics.apply(p.cradle)
    }
    p.cradle.visible=bare
    for(const node of p.model.children) if(node.userData.deck) {
      node.userData.bare=bare
      node.visible=!bare && (!node.userData.detail || graphics.detailed)
    }
  }
  // Obstacles mobiles indépendants du camion et des parois. Inclure les
  // caristes descendus, les lames, les engins garés et les charges détachées.
  function occupants(zone,ignoreFreight=false) {
    const hit=b=>overlaps(zone,b)
    if(shapes(rect(x,z,heading)).all.some(hit) || opposingTruck()?.all.some(hit) ||
       yard.solids.some(hit) || jack.solids().some(hit)) return 'engin'
    for(const p of [0,1,2,3].map(walking.remoteAt))
      if(p && hit(rect(p.x,p.z,0,.32,.32))) return 'piéton'
    if(ignoreFreight) return ''
    for(const p of pallets) {
      if((p.active || p.inbound) && hit(footprint(p))) return 'marchandise'
      if(p.fall || p.loose?.carton || p.lanBroken) {
        const pos=p.box.position
        if(hit(rect(pos.x,pos.z,p.a,.84,freight.span(p)*.5))) return 'colis tombé'
      }
    }
    return ''
  }
  const fail=text=>({ok:false,text})
  const good=text=>({ok:true,text})
  function lockout(i) {
    const {area}=bays[i],s=cour.state.imports.slots[i]
    if(!s || s.status!=='yard') return 'Conteneur indisponible.'
    if(!closed(s)) return 'Fermez et verrouillez les deux portes à pied avec E.'
    const obj=occupants(area)
    if(obj) return 'Enlèvement impossible · '+obj+' dans le conteneur.'
    return ''
  }
  function reserve(c,i,id) {
    const d=c.imports
    if(d.slots[i]) return fail(bays[i].code+' occupé · Demandez l’enlèvement avant de réserver.')
    d.slots[i]=slot(id,++d.seq)
    return good(bays[i].code+' réservé · Livraison par Side Loader.')
  }
  function near(c,p) {
    if(!p || p.fall || p.seat || p.board || p.z<south-.1 || p.z>south+3.3) return null
    const b=bays.find(b=>Math.abs(p.x-b.x)<=2.2 && c.imports.slots[b.i]?.status==='yard')
    if(!b) return null
    const i=b.i,s=c.imports.slots[i],k=Number(p.x>b.x)
    return {i,k,s,code:b.code}
  }
  const folding=(c,i)=>c.imports.trip?.i===i && c.imports.trip.phase==='fold'
  function hint(c,p) {
    const spot=near(c,p)
    if(!spot) return ''
    const {s,k,code}=spot
    if(folding(c,spot.i)) return code+' · Attendez le repli des appuis du camion.'
    if(s.stuck) return code+' · Porte bloquée, dégagez le débattement ou inversez avec E.'
    const action=s.targets[k]?'Fermer et verrouiller':'Déverrouiller et ouvrir'
    return code+' · E '+action+' le battant '+(k?'droit':'gauche')+' · Restez en retrait'
  }
  function interact(c) {
    if(jack.held(lanRole==='guest') || recharge.held(lanRole==='guest')) return false
    const spot=near(c,walking.state)
    if(!spot) return false
    const {i,k,s}=spot
    request({type:'door',i,k,n:s.n,open:!s.targets[k]})
    return true
  }
  function control(c,m,guest=false) {
    if(lanRole==='guest' || !c.imports || !Number.isInteger(m.i) || !bays[m.i] ||
       benchmarkScene || exercices.active || careerMode && shift.elapsed>=closing) return fail('Service indisponible.')
    const {i,k}=m,d=c.imports,s=d.slots[i],type=types[i]
    if(m.type==='order') {
      if(s) return fail('Emplacement déjà réservé.')
      if(freight.trial || shift.exercise) return fail('Terminez la séance en cours.')
      if(!yard.owned(type.vehicle)) return fail('Engin requis · '+yard.spec(type.vehicle).name+'.')
      if(!Array.isArray(m.skus) || m.skus.length<type.min || m.skus.length>type.max ||
         !m.skus.every(sku=>type.skus.includes(sku))) return fail('Composition du lot invalide.')
      const sale=importStock.buy(i,m.skus)
      if(!sale.ok) return sale
      reserve(c,i,sale.id)
      importStock.refresh()
      return good(sale.text+' Fermez le menu pour suivre le camion.')
    }
    if(!s || m.n!==s.n || s.status!=='yard') return fail('L’état de cet emplacement a changé.')
    if(folding(c,i)) return fail('Attendez le repli des appuis du camion.')
    if(m.type==='collect') {
      const why=lockout(i)
      if(why) return fail(why)
      s.n=++d.seq
      s.status='return'
      importStock.refresh()
      return good(bays[i].code+' · Enlèvement demandé.')
    }
    if(m.type!=='door' || ![0,1].includes(k) || typeof m.open!=='boolean') return fail('Commande inconnue.')
    const spot=near(c,walking.remoteAt(lanSlot(guest)))
    if(!spot || spot.i!==i || spot.k!==k || jack.held(guest) || recharge.held(guest))
      return fail('À pied · Placez-vous devant le battant, les mains libres.')
    if(!!s.targets[k]===m.open) return fail('Ce battant a déjà été actionné.')
    if(!m.open && occupants(bays[i].area,true)) return fail('Dégagez le conteneur avant de fermer.')
    s.targets[k]=Number(m.open)
    playSharedSound('rack',.22,bays[i])
    return good('Manœuvre du battant '+(k?'droit':'gauche')+'.')
  }
  function request(m) {
    if(lanRole==='guest') {
      if(!lanPendingOrder) requestLanOrder({action:'import',...m})
      return
    }
    const result=control(cour.state,m)
    dirty=true
    if(m.type==='door') {
      instruction=result.text
      if(result.ok && careerMode) autoSaveCareer()
    } else importsUI.result(result)
    return result
  }
  function animateDoors(c,dt) {
    for(const b of bays) {
      const s=c.imports.slots[b.i]
      if(!s || s.status!=='yard') continue
      s.stuck=0
      for(const k of [0,1]) {
        let q=s.doors[k]
        const target=s.targets[k]
        if(q===target) continue
        const end=approach(q,target,dt/1.65)
        while(q!==end) {
          const v=approach(q,end,.012)
          if(occupants(door(b.i,k,leaf(v),s.id===-1)) || !target && occupants(b.area,true)) {
            s.stuck|=1<<k
            break
          }
          q=v
        }
        s.doors[k]=q
        if(q===target) playSharedSound('rack',.17,b)
        dirty=true
      }
    }
  }
  function land(c,t) {
    const b=bays[t.i],s=c.imports.slots[t.i]
    if(s.id===0) {
      if(!contratsCour.arrive(c)) return false
    } else {
      const offer=importStock.get(s.id)
      if(!offer || !importStock.unload(s.id,offer.skus.map((sku,k)=>({
        x:b.x,z:south-1.10-1.71*k,a:-half
      }))).ok) return false
    }
    s.status='yard'
    return true
  }
  function queue(d) {
    let n=Infinity,i=-1
    d.slots.forEach((s,j)=>{
      if(s && ['waiting','return'].includes(s.status) && s.n<n) {i=j;n=s.n}
    })
    if(i<0) return
    const s=d.slots[i],back=s.status==='return'
    s.status=back?'pickup':'arrival'
    d.trip={r:sideRoute.initial(i),i,back,phase:'in',p:0,blocked:false}
  }
  const times={pads:3,lift:7,fold:2.6}
  function danger(t) {
    const b=bays[t.i]
    if(t.phase==='fold') {
      // La charge est posée ou arrimée. Seuls les appuis sont encore en mouvement.
      for(const end of [-1,1]) {
        const why=occupants(rect(b.x-1.53,b.z+end*(b.length/2+.5),0,3.54,.48))
        if(why) return why
      }
      return ''
    }
    return occupants(rect(b.x-1.48,b.z,0,3.56,b.length/2+1.12))
  }
  function step(c,dt) {
    const d=c.imports
    if(!d) return
    animateDoors(c,dt)
    if(careerMode && d.billed!==shift.day) {
      d.billed=shift.day
      let updated=false
      for(const s of d.slots) if(s?.status==='yard' && s.id>0 && importStock.fee(s.id).ok) updated=true
      if(updated) importStock.refresh()
    }
    if(!d.trip) queue(d)
    const t=d.trip
    if(!t) return
    if(t.phase==='in' || t.phase==='out') {
      const arriving=t.phase==='in'
      if(sideRoute.step(c,t.r,!arriving,dt)) {
        t.blocked=false
        if(arriving) t.phase='pads'
        else {
          if(t.back) d.slots[t.i]=null
          d.trip=null
        }
      } else t.blocked=t.r.blocked===true
    } else {
      t.blocked=!!danger(t)
      if(!t.blocked) {
        t.p=Math.min(1,t.p+dt/times[t.phase])
        if(t.p===1) {
          const delivered=t.phase==='lift' && !t.back
          if(delivered && !land(c,t)) {t.blocked=true;return}
          t.phase=t.phase==='pads'?'lift':t.phase==='lift'?'fold':'out'
          t.p=0
          if(delivered) importStock.refresh()
        }
      }
    }
    if(importsUI.visible || x>13 || walking.state?.x>13) dirty=true
  }
  function sound(c,channels) {
    const t=c.imports?.trip
    if(!t) return
    sideRoute.sound(t.r,channels)
    if(times[t.phase] && !t.blocked) channels.push(['side-crane','door',.12,.85,bays[t.i]])
  }
  function progress(c,i) {
    const d=c.imports,s=d.slots[i],t=d.trip
    if(!s) return 'Disponible'
    if(folding(c,i)) return t.blocked?'Écartez-vous des appuis':'Repli des appuis'
    if(s.status==='yard') {
      if(s.stuck) return 'Battant bloqué'
      if(s.doors.some((q,k)=>q!==s.targets[k])) return 'Portes en mouvement'
      return closed(s)?'Fermé et verrouillé':s.doors.every(v=>v===1)?'Accès ouvert':'Ouverture partielle'
    }
    if(!t || t.i!==i) return s.status==='return'?'Reprise en attente':'Livraison en attente'
    if(t.blocked && t.phase==='lift' && t.p===1 && !t.back) return 'Stock saturé · Libérez des places'
    if(t.blocked) return times[t.phase]?'Sécurité · Dégagez la zone':'En attente de passage'
    return {in:t.back?'Retour à vide':'Camion en approche',pads:'Mise sur appuis',
      lift:t.back?'Chargement du vide':'Dépose du conteneur',fold:'Repli des appuis',out:'Départ du camion'}[t.phase]
  }
  return {initial,valid,matchesJob,validOrders,bays,types,packaging,door,scene,geometry,interpolate,at,clampOnly,lockout,
    reserve,hint,interact,control,request,step,sound,progress}
})()
