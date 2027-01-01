// The host checks both timed gestures and the actual path around a load.
const floorWork=(()=>{
  const $=id=>document.getElementById(id)
  const actions=$('field-action'),guide=$('field-guide'),record=$('field-report')
  const permits=/^[a-zA-Z0-9-]{1,40}$/
  const roles=[0,1,2,3]
  const tools=['hands','scanner','film','jack']
  const toolNames={hands:'Mains libres',scanner:'Scanette',film:'Film noir',jack:'Transpalette'}
  const belt=$('field-tools')
  const icons=[...belt.querySelectorAll('[data-tool]')]
  const toolFor=id=>/^(scan|inspect)-/.test(id)?'scanner':id.startsWith('wrap-')?'film':id.startsWith('jack-')?'jack':'hands'
  const winding=run=>!!run?.id.startsWith('wrap-')
  const plugging=run=>!!run && /^(plug|fuel)-/.test(run.id)
  const equipped=p=>p?.tool || 'hands'
  const actor=guest=>walking.remoteAt(lanSlot(guest))
  const motion=guest=>pending[lanSlot(guest)]
  const tucking=guest=>motion(guest)?.id==='jack-grab' || motion(guest)?.id==='jack-release'
  let pending=Array(roles.length).fill(null),training=null,chosen='',receipts=[],serial=0,seen=0
  let timer=0,stamp=0,previous=-1,settling=false
  let reading=null,readerMode='scan',readerStatus='idle'
  const sessions=[
    ['Parcours complet','Scannez L001. Changez d’outil à la molette et suivez la flèche jusqu’au quai E04. En équipe, vous pouvez vous répartir les postes.'],
    ['Scanner et inspecter','Relevez la référence et la destination, puis contrôlez le colis. Les deux fiches donnent des renseignements différents.'],
    ['Sangler et filmer','Mains libres, sanglez L001 au clic droit. Choisissez le rouleau à la molette. Clic droit pour fixer le film puis deux tours dans le même sens.'],
    ['Manœuvrer le transpalette','Transpalette sélectionné à la molette, E pour le sortir. Espace pour lever L001. Avancez de 1,5 m au moins. À l’arrêt, Espace pour déposer, puis E pour ranger.'],
    ['Dépanner la pompe','Depuis l’arrière du chariot, diagnostiquez le défaut de levage, réparez la pompe puis testez-la.'],
    ['Rétablir le courant','Ouvrez l’armoire Énergie 07. Cherchez la panne, réarmez le circuit et refermez la porte.'],
    ['Manœuvrer la porte E04','Utilisez la commande murale pour ouvrir le rideau à vide. Attendez la fin de course, puis refermez-le.'],
    ['Chute au quai D01','Une palette arrive droit sur vous. Restez sur les rouleaux pour voir la chute ou faites un pas de côté pour l’éviter. Le cariste se relève tout seul.'],
    ['Recharger le chariot','Mains libres, clic droit pour prendre la fiche à la borne. Branchez-la au chariot, attendez la charge, puis débranchez et raccrochez. Un départ encore branché arrache le câble.']
  ]
  const tasks=[
    ['scan','Scanner la référence',1],['inspect','Inspecter le colis',1],
    ['strap','Sangler la palette',2],['wrap','Filmer le colis',2],
    ['jack-grab','Sortir le transpalette face à L001',3],['jack-lift','Lever la palette',3],
    ['jack-drop','Déplacer de 1,5 m et déposer',3],['jack-release','Ranger le transpalette',3],
    ['service-check','Contrôler la pompe',4],['service-repair','Réparer la pompe',4],
    ['service-test','Tester la pompe',4],['door-open','Ouvrir l’armoire',5],
    ['repair-diagnose','Diagnostiquer la coupure',5],['repair-reset','Rétablir le courant',5],
    ['door-close','Fermer l’armoire',5],['door-quay-open','Ouvrir E04',6],['door-quay-close','Fermer E04',6],
    ['plug-take','Prendre la fiche à la borne',8],['plug-connect','Brancher le chariot',8],
    ['plug-disconnect','Débrancher le chariot',8],['plug-return','Raccrocher à la borne',8]
  ]
  const course=n=>tasks.filter(t=>n?t[2]===n:t[2]<=6)
  const matches=(id,key)=>id===key || (['scan','inspect','strap','wrap'].includes(key) && id.startsWith(key+'-'))
  const next=()=>training && course(training.n).find(t=>!training.done.includes(t[0]))
  const jackStart=[-5,6.1]
  function goal([id,,k]) {
    if(k<=2) return pallets[0]
    if(k===3) {
      const p=walking.state
      if(!jack.held(lanRole==='guest') && Math.hypot(p.x-jackStart[0],p.z-jackStart[1])>.25)
        return {x:jackStart[0],z:jackStart[1]}
      return pallets[0]
    }
    if(k===4) return interventions.pumpTarget() || {x,z}
    if(k===5) return {x:4,z:warehouseSouth()-.35}
    if(k===8) return recharge.target(id,lanRole==='guest')
    return {x:-sideWall+.3,z:-10.26}
  }
  function practice(n) {
    training={n,done:[]}
    x=0;z=3;heading=Math.PI
    let px=-3.08,pz=4.75,yaw=Math.PI/2
    if(n<=3) {
      const p=pallets[0]
      assignShipment(p,shipment(++freeSerial,masses[0],false))
      Object.assign(p,{x:-3.08,z:6.1,a:0,tier:0,active:true})
      if(n===3) { [px,pz]=jackStart; yaw=0 }
    }
    if(!n || n===4 || n===5) interventions.exercise(!n?'all':n===4?'pumpFault':'outage')
    if(n===4) {
      const rear=interventions.pumpTarget()
      px=rear.x-.9*rear.c
      pz=rear.z-.9*rear.s
      yaw=heading
    }
    if(n===5) {px=4;pz=warehouseSouth()-1.6}
    if(n===6) {px=-sideWall+1.4;pz=-10.26;yaw=Math.PI}
    if(n===7) {px=inlets[0].x;pz=inlets[0].z;yaw=Math.PI}
    if(n===8) ({x:px,z:pz,yaw}=recharge.practice())
    walking.restore({x:px,z:pz,yaw,face:yaw,pitch:-.24,first:false,view:driverView,tool:n<=1?'scanner':n===3?'jack':'hands'})
    changed()
  }
  // Optional daily task, no new purchase or time limit. Amounts are
  // reconstructed from the day, never accepted from a save or a client.
  const rounds=[
    ['Contrôle qualité','Scanner, inspecter et protéger une même palette par sanglage ou filmage.',35,5],
    ['Entretien du parc','Contrôler puis entretenir une pompe, ou la dépanner et la tester.',25,4],
    ['Transfert manuel','Déplacer une charge de 1,5 m au transpalette et la déposer.',45,6]
  ]
  const kind=day=>(day-1)%rounds.length
  const today=()=>shift.rounds?.at(-1)?.day===shift.day?shift.rounds.at(-1):null
  function validRounds(s,elapsed=s.elapsed) {
    if(s.rounds===undefined) return true
    let day=0
    return Array.isArray(s.rounds) && s.rounds.length<=s.day && s.rounds.every(t=>{
      if(!t || !Number.isSafeInteger(t.day) || t.day<=day || t.day>s.day ||
        !Number.isFinite(t.time) || t.time<0 || t.time>=closing || t.day===s.day && t.time>elapsed) return false
      day=t.day
      return true
    })
  }
  function pay(account,day) {
    for(const t of shift.rounds||[]) {
      if(t.day>day) break
      const [name,,amount,xp]=rounds[kind(t.day)]
      account.cash+=amount
      account.xp+=xp
      if(t.day===day) {
        account.net+=amount
        account.entries.push({time:clockLabel(t.time),label:'À pied · '+name,amount,xp,change:0,category:'bonus'})
      }
    }
  }
  function card(day) {
    if(day!==shift.day) return ''
    const [name,brief,amount,xp]=rounds[kind(day)]
    const t=today()
    return `<div class="job-terms field-round"><div><strong>À pied · ${name} · ${amount} € et ${xp} XP</strong>
      <p>${t?'Mission réussie à '+clockLabel(t.time)+' · Prime créditée.':brief}</p>
      <small>${t?'Service terminé pour cette mission.':'Facultatif · X pour descendre, molette pour choisir, clic droit pour agir, E pour sortir ou ranger le transpalette. Une prime par jour pour l’équipe.'}</small></div></div>`
  }
  let checks={},pickups=Array(roles.length).fill(null)
  function track(id,loaded,guest) {
    const pickup=pickups[lanSlot(guest)]
    const p=loaded && pallets.find(p=>p.id===loaded)
    if(id==='jack-lift' && p) pickups[lanSlot(guest)]={id:loaded,x:p.x,z:p.z}
    const moved=id==='jack-drop' && p && pickup?.id===loaded && Math.hypot(p.x-pickup.x,p.z-pickup.z)>=1.5
    if(id==='jack-drop') pickups[lanSlot(guest)]=null
    if(training) {
      const t=course(training.n).find(t=>matches(id,t[0]))
      if(training.n===8 && t) {
        const step=next()
        if(t===step) training.done.push(id)
        else if(step && id==='plug-connect') training.done=['plug-take','plug-connect']
        else if(step && id==='plug-return') training.done=[]
      } else if(t && !training.done.includes(t[0]) && (id!=='jack-drop' || moved) &&
          (id!=='jack-lift' || p) && (id!=='jack-release' || training.done.includes('jack-drop')) &&
          (id!=='door-close' || !activeEvent('outage'))) training.done.push(t[0])
    }
    if(!careerMode || today() || shift.elapsed>=closing) return
    const k=kind(shift.day)
    let success=k===1 && ['service-test','service-maintain'].includes(id) || k===2 && moved
    if(!k) {
      const match=/^(scan|inspect|strap|wrap)-(\d+)-/.exec(id)
      if(!match) return
      const load=pallets.find(p=>p.id===+match[2])
      if(!load?.active || !load.bill) return
      const key=load.bill.number
      checks[key]=(checks[key]||0) | (match[1]==='scan'?1:match[1]==='inspect'?2:4)
      success=checks[key]===7
    }
    if(success) {
      ;(shift.rounds??=[]).push({day:shift.day,time:shift.elapsed})
      checks={}
      advanceCampaign(statement(shift.day))
      updateCash()
      return 'Prime d’équipe · +'+rounds[k][2]+' € et +'+rounds[k][3]+' XP'
    }
  }
  const target=id=>id.startsWith('fuel-')?'fuel':id.startsWith('plug-')?'plug':id.startsWith('jack')?'jack':/^(scan|inspect|strap|wrap)-/.test(id)?'load'+id.split('-')[1]:
    id.startsWith('door-quay')?'E04':'cabinet'
  function options(p,guest) {
    if(!p || p.board || p.seat || p.fall) return []
    if(jack.held(guest)) return jack.actions(p,guest)
    const items=recharge.actions(p,guest)
    if(!recharge.held(guest)) items.push(...jack.actions(p,guest),...controlDesk.actions(p,guest),...interventions.actions(p,guest))
    const distance=a=>Math.hypot(a.x-p.x,a.z-p.z)
    const slot=lanSlot(guest)
    for(const item of items) {
      if(item.id.startsWith('service') || item.id.startsWith('jack-')) continue
      if(pending.some((other,i)=>i!==slot && other && target(item.id)===target(other.id)))
        item.disabled='Un partenaire intervient déjà ici.'
    }
    return items.sort((a,b)=>distance(a)-distance(b))
  }
  function choose(items) {
    const target=next()?.[0]
    return items.find(a=>a.id===chosen) || (target && items.find(a=>matches(a.id,target) && !a.disabled)) ||
      items.find(a=>plugging(a) && !a.disabled) || items.find(a=>!a.disabled) || items[0]
  }
  function feedback(result) {
    const {msg,report}=result
    clearTimeout(timer)
    record.hidden=true
    reading=report?.screen || null
    dirty=true
    if(report) {
      record.replaceChildren()
      const line=(tag,text)=>{
        const node=document.createElement(tag)
        node.textContent=text
        record.append(node)
      }
      line('small',report.subtitle)
      line('strong',report.title)
      for(const [key,value] of report.rows) {
        const row=document.createElement('div')
        if(key==='État' && typeof value==='string' && /^\d{1,3} \/ [1-9]\d{0,2}$/.test(value)) {
          const [points,max]=value.split('/').map(Number)
          row.innerHTML=parcelMeter(points,max)
        } else {
          const val=document.createElement('b')
          val.textContent=value
          row.append(key,val)
        }
        record.append(row)
      }
      line('p',report.hint)
      record.hidden=false
      timer=setTimeout(()=>{record.hidden=true;dirty=true},9500)
    }
    walking.inform(msg||'')
  }
  function notify(guest,msg,report) {
    if(guest || serverOnly) receipts[lanSlot(guest)]={serial:++serial,msg,report}
    else feedback({msg,report})
  }
  function start(guest,id) {
    if(!mayWork(lanSlot(guest)) || badgeSwipe.active(lanSlot(guest))) return false
    const p=actor(guest)
    if(!p || p.board || p.seat || p.fall || motion(guest) || !permits.test(id)) return
    if(toolFor(id)!==equipped(p)) return notify(guest,'Molette · '+toolNames[toolFor(id)])
    const a=options(p,guest).find(a=>a.id===id)
    if(!a || a.disabled) return notify(guest,a?.disabled || 'Approchez-vous de la commande.')
    const face=id==='jack-grab'?p.yaw:id.startsWith('jack')?p.face:Math.atan2(a.z-p.z,a.x-p.x)
    const run={id,label:a.label,x:p.x,z:p.z,face,progress:0,seconds:Math.max(.25,a.seconds || .6)}
    if(winding(run)) {
      const q=pallets[Number(id.split('-')[1])-1]
      if(!controlDesk.wrappable(q,id)) return
      const angle=Math.atan2(p.z-q.z,p.x-q.x)
      Object.assign(run,{slot:q.id-1,cx:q.x,cz:q.z,rotation:q.a,startAngle:angle,angle,swept:0,direction:1,
        label:'Filmer la palette'})
    }
    pending[lanSlot(guest)]=run
    if(!guest) {record.hidden=true;walking.inform('')}
    dirty=true
  }
  function cancelFilm(guest,reason='Film retiré.') {
    if(!winding(motion(guest))) return
    pending[lanSlot(guest)]=null
    if(lanRole!=='guest') notify(guest,reason)
    changed()
  }
  function wind(guest,run,p,dt) {
    const q=pallets[run.slot]
    if(!controlDesk.wrappable(q,run.id) || q.x!==run.cx || q.z!==run.cz || q.a!==run.rotation)
      return cancelFilm(guest,'Film interrompu · La charge a bougé.')
    const r=footprint(q),dx=p.x-q.x,dz=p.z-q.z
    const u=Math.abs(dx*r.c+dz*r.s)-r.w,v=Math.abs(dz*r.c-dx*r.s)-r.d
    // Measure slack from the rotated pallet edge. Leave enough room to
    // walk behind the tiller. Camera spin and teleports cannot add turns.
    const gap=Math.hypot(Math.max(0,u),Math.max(0,v))
    if(!gap || gap>1.85 || Math.hypot(p.x-run.x,p.z-run.z)>Math.min(.24,dt*3.2+.001))
      return cancelFilm(guest,'Film interrompu · Restez près de la palette.')
    const angle=Math.atan2(dz,dx),delta=angle-run.angle
    run.angle=angle
    run.x=p.x
    run.z=p.z
    run.face=Math.atan2(-dz,-dx)
    // Signed winding cancels backtracking, including across the ±π seam.
    run.swept+=Math.atan2(Math.sin(delta),Math.cos(delta))
    run.direction=run.swept<0?-1:1
    run.progress=Math.min(1,Math.abs(run.swept)/(4*Math.PI))
    if(run.progress>=1-1e-10) {
      pending[lanSlot(guest)]=null
      finish(guest,run,p)
    }
  }
  function finish(guest,run,p) {
    const id=run.id
    const loaded=jack.state(guest)?.load
    let result
    if(winding(run)) result=controlDesk.seal(pallets[run.slot],id)
    else {
      const a=options(p,guest).find(a=>a.id===id)
      if(!a || a.disabled) return notify(guest,a?.disabled || 'Cible hors de portée.')
      const tool=/^(scan|inspect|strap)/.test(id)?controlDesk:id.startsWith('jack')?jack:plugging(run)?recharge:interventions
      result=tool.perform(id,p,guest)
    }
    if(!result) return notify(guest,'Action indisponible. Vérifiez la position.')
    const bonus=track(id,id==='jack-lift'?jack.state(guest)?.load:loaded,guest)
    const report=/^(scan|inspect)/.test(id)?controlDesk.report(id):null
    if(!guest) chosen=''
    notify(guest,bonus || (report?'':result),report)
    changed()
    if(careerMode) {
      tabletDirty=true
      if(lanPeer || serverOnly) notifyLanBusiness()
      saveCareer()
    }
    if(lanPeer) inputChanged=true
    if(report) playSharedSound('scanOK',.26,p)
    else if(winding(run)) playSharedSound('filmSnap',.26,p)
    else if(!id.startsWith('strap-') && !id.startsWith('jack-')) playSharedSound('confirm',.36,p)
  }
  function step(dt) {
    interventions.step(dt)
    // A fall or a lost connection can return the plug without a gesture.
    if(training?.n===8 && training.done.length && roles.every(g=>recharge.phase(g)==='free') && next()) {
      training.done=[]
      changed()
    }
    if(pending[0]) advance(false,dt)
    if(lanRole==='host') for(const i of roles)
      if(i && pending[i]) lanWithPeer(i,()=>advance(true,dt))
  }
  function advance(guest,dt) {
    const run=motion(guest)
    if(!run) return
    const p=actor(guest)
    if(p && !p.board && !p.seat && winding(run)) {
      wind(guest,run,p,dt)
      return
    }
    if(run.id==='fuel-fill' && !recharge.fuelReady(guest)) {
      pending[lanSlot(guest)]=null
      notify(guest,'Plein interrompu · Aucun frais.')
    } else if(!p || p.board || p.seat || Math.hypot(run.x-p.x,run.z-p.z)>.17) {
      pending[lanSlot(guest)]=null
      if(p) notify(guest,'Action interrompue en mouvement.')
    } else {
      const before=run.progress
      run.progress=Math.min(1,before+dt/run.seconds)
      // Cross each cue once on the host's simulation clock, even after a pause.
      if(run.id.startsWith('strap-')) {
        // Four pulls of the handle (ratchetPull). The second click lands near full tension.
        for(let i=0;i<4;i++) {
          const cue=.055+i*.25
          if(before<cue && run.progress>=cue) playSharedSound('ratchet'+i,.33,p)
        }
      }
      if(run.id.startsWith('jack-')) jack.cues(guest,run,before)
      if(tucking(guest)) {
        const out=run.id==='jack-grab',effort=out?.23:.52,puff=out?.36:.64
        if(before<effort && run.progress>=effort) playSharedSound(walking.voice(guest).effort,.52,p)
        if(before<puff && run.progress>=puff) playSharedSound(walking.voice(guest).puff,.53,p)
      }
      if(run.progress===1) {
        pending[lanSlot(guest)]=null
        finish(guest,run,p)
      }
    }
  }
  function changed() {
    stamp++
    dirty=true
  }
  function release(guest) {
    pending[lanSlot(guest)]=pickups[lanSlot(guest)]=null
    jack.release(guest)
    changed()
  }
  function disconnect(i=lanRemoteSlot()) {
    release(i)
    receipts[i]=null
  }
  function reset() {
    pending=Array(roles.length).fill(null)
    reading=null
    lastScroll=scroll=0
    pickups=Array(roles.length).fill(null)
    training=null
    receipts=[]
    previous=-1
    serial=seen=0
    checks={}
    chosen=''
    settling=false
    record.hidden=guide.hidden=actions.hidden=belt.hidden=true
    clearTimeout(timer)
    jack.reset()
    controlDesk.reset()
    interventions.reset()
    changed()
  }
  function save() {
    const tools=jack.save(),equipment=interventions.save(),loads=controlDesk.save()
    return tools || loads || equipment || Object.keys(checks).length?
      {tools,equipment,loads,pickups:pickups.slice(),day:shift.day,checks:{...checks}}:undefined
  }
  function validPickups(w) {
    const matches=(p,id)=>p==null || !!id && p.id===id && [p.x,p.z].every(Number.isFinite)
    if(!matches(w.pickup,w.tools?.load)) return false // Former shared transpalette
    return w.pickups===undefined || Array.isArray(w.pickups) && [2,roles.length].includes(w.pickups.length) &&
      w.pickups.every((p,i)=>matches(p,w.tools?.[i]?.load))
  }
  function valid(s) {
    const w=s.field
    if(w===undefined) return true
    if(!w || !s.shift || !Array.isArray(s.pallets) || !jack.valid(w.tools) ||
      !interventions.valid(w.equipment) || w.equipment?.drill || !controlDesk.valid(w.loads,s.pallets) ||
      !Number.isSafeInteger(w.day) || w.day<1 || w.day>s.shift.day) return false
    if(!validPickups(w)) return false
    for(const {load} of jack.saved(w.tools)) {
      if(load && (load===s.cargo?.id || load===s.fleet?.guest?.load?.id ||
          Array.isArray(s.fleet?.extra) && s.fleet.extra.some(t=>t?.guest?.load?.id===load) ||
          !s.pallets.some(p=>p?.id===load && p.active && !p.lost && !p.fall && !p.loose && !p.tier))) return false
    }
    return !!w.checks && typeof w.checks==='object' && !Array.isArray(w.checks) &&
      Object.entries(w.checks).every(([k,v])=>/^-?\d+$/.test(k) && Number.isInteger(v) && v>0 && v<8)
  }
  function restore(w) {
    if(!w) return
    interventions.restore(w.equipment)
    controlDesk.restore(w.loads)
    jack.restore(w.tools)
    pickups=roles.map(guest=>{
      const origin=w.pickups?.[lanSlot(guest)] || w.pickup
      return origin && origin.id===jack.state(guest)?.load?{...origin}:null
    })
    checks=w.day===shift.day?{...w.checks}:{}
    changed()
  }
  function wire(full) {
    const update=full || previous!==stamp
    const tools=jack.save(),equipment=interventions.save()
    const active=pending.some(Boolean)
    previous=stamp
    // Use the acknowledged delta chain for static protections. The moving
    // handle, shutters and active poses can change between transactions.
    const final=settling
    settling=active || interventions.busy
    if(!update && !active && !tools && !equipment && !final && !receipts.some(Boolean)) return
    const data={tools,equipment}
    if(active) data.active=pending.map(r=>r && {id:r.id,label:r.label,progress:r.progress,face:r.face,
      ...(winding(r)?{startAngle:r.startAngle,direction:r.direction}:{})})
    if(update) {
      data.loads=controlDesk.save()
      data.training=training
      if(training) data.pickups=pickups.slice()
    }
    return data
  }
  // L'état commun ne contient jamais les relevés des scanettes. Si la
  // fenêtre réseau d'un invité est pleine, son dernier relevé l'attend
  // jusqu'au prochain envoi effectif vers cette seule connexion.
  function forSlot(field,slot) {
    const result=receipts[slot]
    if(!result) return field
    receipts[slot]=null
    return {...field,result}
  }
  function acceptable(w) {
    if(w===undefined) return true
    if(!w || !jack.valid(w.tools) || !interventions.valid(w.equipment) ||
       w.loads!==undefined && !controlDesk.valid(w.loads)) return false
    if(w.active && (!Array.isArray(w.active) || ![2,roles.length].includes(w.active.length) ||
       !w.active.every(a=>!a || permits.test(a.id) && typeof a.label==='string' && Number.isFinite(a.progress) &&
         Number.isFinite(a.face) && a.progress>=0 && a.progress<=1 && (!winding(a) || Number.isFinite(a.startAngle) &&
          Math.abs(a.startAngle)<=Math.PI && Math.abs(a.direction)===1)))) return false
    if(w.result && (!Number.isSafeInteger(w.result.serial) || typeof w.result.msg!=='string' ||
       w.result.report && (!Array.isArray(w.result.report.rows) || !w.result.report.rows.every(Array.isArray)))) return false
    const label=w.result?.report?.screen
    if(label!==undefined && (!label || !['scan','inspect'].includes(label.mode) ||
       !Number.isSafeInteger(label.slot) || !Number.isSafeInteger(label.number) || !Number.isFinite(label.mass) ||
       typeof label.ref!=='string' || typeof label.health!=='string' ||
       label.mode==='scan' && typeof label.destination!=='string')) return false
    if(!validPickups(w)) return false
    return !w.training || Number.isInteger(w.training.n) && !!sessions[w.training.n] && Array.isArray(w.training.done) &&
      w.training.done.length<=tasks.length && w.training.done.every(k=>tasks.some(t=>t[0]===k))
  }
  function sync(w,full) {
    if(full) {
      record.hidden=true
      chosen=''
      seen=0
    }
    if(!w) return
    pending=w.active || Array(roles.length).fill(null)
    const before=jack.yaw(true)
    jack.sync(w.tools)
    const after=jack.yaw(true)
    if(walking.state && (plugging(motion(true)) || recharge.held(true))) {
      walking.state.tool='hands'
    } else if(tucking(true) && walking.state) {
      walking.state.tool='jack'
      walking.state.yaw=motion(true).face
    } else if(after!=null && walking.state) {
      // The player may have scrolled while the grab was in transit.
      // The tiller always occupies both hands until it is released.
      walking.state.tool='jack'
      if(before==null) walking.state.yaw=after
      else walking.look(after-before,0)
    }
    interventions.sync(w.equipment)
    if(w.loads!==undefined) controlDesk.sync(w.loads)
    if(w.training!==undefined) {training=w.training;pickups=w.pickups || Array(roles.length).fill(null)}
    if(w.result && w.result.serial>seen) {
      chosen=''
      seen=w.result.serial
      feedback(w.result)
    }
  }
  function equip(guest,tool) {
    const p=actor(guest)
    if(!p || p.board || p.seat || p.fall || !tools.includes(tool) || equipped(p)===tool ||
        jack.held(guest) || recharge.held(guest)) return false
    if(winding(motion(guest))) cancelFilm(guest)
    if(motion(guest)) return false
    p.tool=tool
    if(lanSlot(guest)===lanSelf()) {
      chosen=''
      record.hidden=true
      walking.inform('')
    }
    dirty=true
    return true
  }
  let scroll=0,lastScroll=0
  function wheel(event) {
    if(badgeSwipe.active(lanSelf())) return
    const guest=lanRole==='guest'
    if(recharge.held(guest) || plugging(motion(guest))) return
    // Treat small touchpad deltas as one notch and normal wheels as a
    // single change even if the operating system reports several lines.
    const d=event.deltaY
    const initial=!lastScroll || event.timeStamp-lastScroll>160 || scroll*d<0
    if(initial) scroll=0
    lastScroll=event.timeStamp
    scroll+=d
    if(!initial && !event.deltaMode && Math.abs(scroll)<14) return
    scroll=0
    const index=tools.indexOf(equipped(walking.state))
    const tool=tools[(index+Math.sign(d)+tools.length)%tools.length]
    if(equip(guest,tool)) {
      if(guest) sendLanInput()
      else if(lanPeer) inputChanged=true
      hud()
    }
  }
  function input(k) {
    if(!['r','e','i',' ','right'].includes(k)) return false
    if(walking.state?.fall || badgeSwipe.active(lanSelf())) return true
    const guest=lanRole==='guest'
    if(k==='i') {record.hidden=true;dirty=true;return true}
    if((k==='e' || k==='right') && fittingRoom.available()) {
      fittingRoom.enter()
      return true
    }
    if(k==='e' && exitOpen() && depotPlan.nearClock(walking.state) &&
        !motion(guest) && !jack.held(guest) && !recharge.held(guest)) {
      pressClock()
      return true
    }
    if(!mayWork()) {
      if(k==='e') pressClock()
      return true
    }
    if(motion(guest)) {
      if(k==='right' && winding(motion(guest))) {
        if(guest) sendLanInput(undefined,'unwrap')
        else cancelFilm(false)
        hud()
      }
      return true
    }
    const p=walking.state,held=jack.held(guest)
    if(equipped(p)==='jack' ? k!=='e' && !(held && k===' ') : k!=='right' && k!=='r') return true
    const all=options(p,guest),items=all.filter(a=>toolFor(a.id)===equipped(p))
    const a=held?items.find(a=>a.id===(k==='e'?'jack-release':jack.raised(guest)?'jack-drop':'jack-lift')):choose(items)
    if(!a) {
      if(recharge.held(guest)) {
        walking.inform(recharge.fueling(guest)?'Rejoignez la trappe arrière gauche ou raccrochez le pistolet.':
          'Rejoignez votre chariot ou rapportez la fiche à la borne.')
        return true
      }
      const alt=choose(all.filter(a=>toolFor(a.id)!=='jack'))
      walking.inform(alt?'Molette · '+toolNames[toolFor(alt.id)]:'Approchez-vous d’une palette ou d’une commande.')
      return true
    }
    if(k==='r') {
      chosen=items[(items.indexOf(a)+1)%items.length].id
      if(equipped(p)==='scanner') {record.hidden=true;dirty=true}
    }
    else if(a.disabled) walking.inform(a.disabled)
    else if(guest) {
      record.hidden=true
      sendLanInput(undefined,a.id)
    }
    else start(false,a.id)
    hud()
    return true
  }
  function text(id,value) {
    const node=$(id)
    if(node.textContent!==value) node.textContent=value
  }
  function chargeHint({percent,seconds,outage}) {
    return 'Batterie '+percent+' % · '+(seconds===0?'Charge terminée':outage?'Courant coupé':
      seconds===1?'1 s restante':seconds+' s restantes')
  }
  let focus=null
  function hud() {
    focus=null
    const p=walking.state,guest=lanRole==='guest'
    if(!p || p.board || p.seat || p.fall) {
      belt.hidden=actions.hidden=guide.hidden=record.hidden=true
      chosen=''
      return
    }
    if(!mayWork() && !fittingRoom.available()) {
      belt.hidden=actions.hidden=guide.hidden=record.hidden=true
      chosen=''
      return
    }
    const run=motion(guest),held=jack.held(guest),plug=recharge.held(guest),tool=equipped(p)
    const all=run?[]:options(p,guest),items=all.filter(a=>toolFor(a.id)===tool)
    const a=choose(items)
    if(tool==='scanner') {
      readerMode=(run || a)?.id.startsWith('inspect-')?'inspect':'scan'
      readerStatus=!a?'idle':a.disabled?'blocked':'ready'
      // Never show a green confirmation against a different shipment,
      // even when a new label was placed on the same reusable pallet.
      if(reading && a && a.id!==readerMode+'-'+reading.slot+'-'+reading.number) reading=null
    }
    const id=run?.id || all.find(item=>item.id.startsWith('scan-'))?.id
    if(id && target(id).startsWith('load')) focus=Number(id.split('-')[1])
    belt.hidden=false
    for(const icon of icons) {
      const id=icon.dataset.tool
      const on=id===tool
      if(icon.getAttribute('aria-pressed')!==String(on)) icon.setAttribute('aria-pressed',String(on))
      const locked=id!=='hands' && (plug || plugging(run))
      if(icon.getAttribute('aria-disabled')!==String(locked)) icon.setAttribute('aria-disabled',String(locked))
      icon.classList.toggle('usable',run?on:all.some(a=>toolFor(a.id)===id && !a.disabled))
    }
    if(chosen && a?.id!==chosen) chosen=''
    // La touche E est réservée à la borne tant que les mains sont libres.
    if(exitOpen() && depotPlan.nearClock(p) && !held && !plug && !run && tool==='jack') {
      actions.hidden=true
      return
    }
    const locker=fittingRoom.available()
    actions.hidden=!a && !run && !plug && !locker
    if(locker) {
      actions.classList.remove('wrapping','blocked')
      text('field-key','E')
      text('field-title','Ouvrir le vestiaire')
      text('field-details','Essayez les tenues et choisissez vos couleurs.')
      text('field-number','')
      $('field-more').hidden=$('field-time').hidden=true
    } else if(!actions.hidden) {
      const meter=$('field-time')
      const film=winding(run),lift=a?.id==='jack-lift'||a?.id==='jack-drop'
      actions.classList.toggle('wrapping',film)
      text('field-key',run || !a?'':lift?'Espace':tool==='jack'?'E':'Clic droit')
      const fuel=recharge.fueling(guest)
      text('field-title',run?.label || a?.label || (fuel?'Pistolet en main':'Fiche en main'))
      text('field-details',film?'Tournez autour du colis · Clic droit pour annuler':
        run?.id==='fuel-fill'?'Réservoir à '+recharge.fuelStatus().percent+' % · Restez en place.':
        run?'Restez en place pendant le geste.':!a?fuel?'Trappe arrière gauche ou retour à la pompe.':'Rejoignez votre chariot ou rapportez la fiche à la borne.':
        a.disabled || (a.id==='plug-disconnect'?chargeHint(recharge.status()):a.hint))
      text('field-number',film?'Tour '+(run.progress<.5?'1':'2')+' / 2':
        run?Math.floor(run.progress*100)+' %':items.length>1 && !held?(items.indexOf(a)+1)+' / '+items.length:'')
      $('field-more').hidden=held || !!run || items.length<2
      actions.classList.toggle('blocked',!!a?.disabled)
      meter.hidden=!run
      if(run) meter.value=run.progress
    }
    guide.hidden=!training
    if(training?.n===7) {
      $('field-compass').hidden=true
      text('field-count','D01 · Réception')
      text('field-target',p.fall?'Relevage automatique':inlets[0].load?'Palette en approche':'F2 pour relancer l’essai')
      return
    }
    if(training?.n===8) {
      const status=recharge.status()
      if(status.state==='broken' || status.state!=='free' && +status.guest!==lanSelf()) {
        $('field-compass').hidden=true
        text('field-count',status.state==='broken'?'Câble arraché':'Borne occupée')
        text('field-target',status.state==='broken'?'F2 pour relancer l’essai.':'Votre partenaire utilise la fiche.')
        return
      }
    }
    if(training) {
      const t=next(),total=course(training.n).length
      text('field-count',training.done.length+' / '+total+'   ·   '+(t?sessions[t[2]][0]:'Exercice réussi'))
      const arrow=$('field-compass')
      arrow.hidden=!t
      if(!t) text('field-target',lanRole==='guest'?'Parcours terminé en équipe.':'F2 pour choisir un autre essai.')
      else {
        const q=goal(t),dx=q.x-p.x,dz=q.z-p.z
        arrow.style.transform='rotate('+(Math.atan2(dz,dx)-p.yaw)+'rad)'
        const distance=Math.hypot(dx,dz)
        const pickup=pickups[lanSlot(guest)],load=pickup && pallets[pickup.id-1]
        const extra=t[0]==='jack-drop' && load && jack.state(guest)?.load===pickup.id?
          ' · '+(Math.floor(10*Math.hypot(load.x-pickup.x,load.z-pickup.z))/10).toFixed(1)+' m':
          distance>1.6?' · '+distance.toFixed(1)+' m':''
        const required=toolFor(t[0]+'-')
        const hint=required!==tool && !held && !run?' · Molette → '+toolNames[required]:''
        const info=t[0]==='plug-disconnect' && a?.id!=='plug-disconnect'?' · '+chargeHint(recharge.status()):''
        text('field-target',t[1]+extra.replace('.',',')+hint+info)
      }
    }
  }
  function draw(pedestrian) {
    if(benchmarkScene) return
    interventions.draw()
    jack.draw(pedestrian)
    controlDesk.draw()
  }
  function pose(guest) {
    if(jack.held(guest) && !tucking(guest)) return {id:'jack',tool:'jack',progress:1,hands:jack.hands(guest)}
    const p=actor(guest),tool=equipped(p),run=motion(guest)
    if(!p || p.board || p.seat || p.fall) return null
    if(plugging(run)) {
      const fuel=run.id.startsWith('fuel-'),fill=run.id==='fuel-fill'
      const id=fill?'plug-connect':run.id.replace('fuel-','plug-')
      const progress=fill?Math.min(1,run.progress/.15,(1-run.progress)/.15):run.progress
      return {...run,id,progress,fuel,tool:'hands',socket:recharge.target(run.id,guest)}
    }
    if(recharge.held(guest)) return {id:'plug-carry',tool:'hands',fuel:recharge.fueling(guest),progress:1}
    if(!run && tool==='hands') return null
    const action=run?{...run,tool}:{id:'idle',tool,progress:0}
    if(tool==='scanner' && lanSlot(guest)===lanSelf()) {
      const result=!run && !record.hidden && reading
      action.reader={mode:result?.mode || readerMode,status:result?'accepted':run?'busy':readerStatus,result}
    }
    return action
  }
  return {practice,sessions,course,reset,step,draw,save,valid,restore,wire,forSlot,sync,acceptable,release,disconnect,validRounds,
    tools,equip,wheel,cancelFilm,motion,tucking,pose,start,input,hud,pay,card,changed,get training(){return training},
    get close(){return !actions.hidden},get focus(){return focus},
    get busy(){return !!(pending.some(Boolean) || interventions.busy)},
    get sending(){return receipts.some(Boolean) || settling || previous!==stamp || this.busy}}
})()
