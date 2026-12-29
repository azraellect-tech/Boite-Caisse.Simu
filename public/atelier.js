// Foot actions are timed by the host. A request names the operation and
// target. Its reach, duration, effect and result are always computed here.
const floorWork=(()=>{
  const $=id=>document.getElementById(id)
  const actions=$('field-action'),guide=$('field-guide'),record=$('field-report')
  const permits=/^[a-zA-Z0-9-]{1,40}$/
  const roles=[false,true]
  const actor=guest=>guest===(lanRole==='guest')?walking.state:walking.remote
  const motion=guest=>pending[+guest]
  let pending=[null,null],training=null,chosen='',receipt=null,serial=0,seen=0
  let timer=0,stamp=0,previous=-1,settling=false
  const sessions=[
    ['Parcours complet','Commencez sur la palette L001. Suivez la flèche vers le timon, la pompe, l’armoire et le quai E04. À deux, vous pouvez vous répartir les postes.'],
    ['Scanner et inspecter','Relevez la référence et la destination, puis contrôlez le colis. Les deux fiches donnent des renseignements différents.'],
    ['Sangler et filmer','Posez les sangles et appliquez le film sur L001. Inspectez ensuite le colis pour vérifier les protections.'],
    ['Manœuvrer le transpalette','Saisissez le timon et levez L001. Avancez de 1,5 m au moins. Déposez la palette et relâchez le timon.'],
    ['Dépanner la pompe','Depuis l’arrière du chariot, diagnostiquez le défaut de levage, réparez la pompe puis testez-la.'],
    ['Rétablir le courant','Ouvrez l’armoire Énergie 07. Cherchez la panne, réarmez le circuit et refermez la porte.'],
    ['Manœuvrer la porte E04','Utilisez la commande murale pour ouvrir le rideau à vide. Attendez la fin de course, puis refermez-le.']
  ]
  const tasks=[
    ['scan','Scanner la référence',1],['inspect','Inspecter le colis',1],
    ['strap','Sangler la palette',2],['wrap','Filmer le colis',2],
    ['jack-grab','Saisir le timon',3],['jack-lift','Lever la palette',3],
    ['jack-drop','Déplacer de 1,5 m et déposer',3],['jack-release','Relâcher le timon',3],
    ['service-check','Contrôler la pompe',4],['service-repair','Réparer la pompe',4],
    ['service-test','Tester la pompe',4],['door-open','Ouvrir l’armoire',5],
    ['repair-diagnose','Diagnostiquer la coupure',5],['repair-reset','Rétablir le courant',5],
    ['door-close','Fermer l’armoire',5],['door-quay-open','Ouvrir E04',6],['door-quay-close','Fermer E04',6]
  ]
  const course=n=>tasks.filter(t=>!n || t[2]===n)
  const matches=(id,key)=>id===key || (['scan','inspect','strap','wrap'].includes(key) && id.startsWith(key+'-'))
  const next=()=>training && course(training.n).find(t=>!training.done.includes(t[0]))
  const jackStart=[-5,6.1]
  function goal(k) {
    if(k<=2) return pallets[0]
    if(k===3) return jack.save() || {x:jackStart[0],z:jackStart[1]}
    if(k===4) return {x:x-1.6*Math.cos(heading),z:z-1.6*Math.sin(heading)}
    if(k===5) return {x:4,z:warehouseSouth()-.35}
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
      jack.place(...jackStart,0)
      if(n===3) { [px,pz]=jackStart; yaw=0 }
    }
    if(!n || n===4 || n===5) interventions.exercise(!n?'all':n===4?'pumpFault':'outage')
    if(n===4) {px=2.2;pz=3;yaw=Math.PI}
    if(n===5) {px=4;pz=warehouseSouth()-1.6}
    if(n===6) {px=-sideWall+1.4;pz=-10.26;yaw=Math.PI}
    walking.restore({x:px,z:pz,yaw,face:yaw,pitch:-.24,first:false,view:driverView})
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
      <small>${t?'Service terminé pour cette mission.':'Facultatif · X pour descendre, E pour agir, R pour choisir. Un seul paiement par jour pour l’équipe.'}</small></div></div>`
  }
  let checks={},pickup=null
  function track(id,loaded) {
    const p=loaded && pallets.find(p=>p.id===loaded)
    if(id==='jack-lift' && p) pickup={id:loaded,x:p.x,z:p.z}
    const moved=id==='jack-drop' && p && pickup?.id===loaded && Math.hypot(p.x-pickup.x,p.z-pickup.z)>=1.5
    if(id==='jack-drop') pickup=null
    if(training) {
      const t=course(training.n).find(t=>matches(id,t[0]))
      if(t && !training.done.includes(t[0]) && (id!=='jack-drop' || moved) &&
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
  function options(p,guest) {
    if(!p || p.board || p.seat) return []
    const handle=jack.actions(p,guest)
    if(jack.held(guest)) return handle
    const items=[...handle,...controlDesk.actions(p,guest),...interventions.actions(p,guest)]
    const distance=a=>Math.hypot(a.x-p.x,a.z-p.z)
    return items.sort((a,b)=>distance(a)-distance(b))
  }
  function choose(items) {
    const target=next()?.[0]
    return items.find(a=>a.id===chosen) || (target && items.find(a=>matches(a.id,target) && !a.disabled)) ||
      items.find(a=>!a.disabled) || items[0]
  }
  function feedback(result) {
    const {msg,report}=result
    clearTimeout(timer)
    record.hidden=true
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
        const val=document.createElement('b')
        val.textContent=value
        row.append(key,val)
        record.append(row)
      }
      line('p',report.hint)
      record.hidden=false
      timer=setTimeout(()=>{record.hidden=true},9500)
    }
    walking.inform(msg||'')
  }
  function notify(guest,msg,report) {
    if(guest) receipt={serial:++serial,msg,report}
    else feedback({msg,report})
  }
  function start(guest,id) {
    const p=actor(guest)
    if(!p || p.board || p.seat || motion(guest) || !permits.test(id)) return
    const a=options(p,guest).find(a=>a.id===id)
    const other=motion(!guest)
    const target=id=>id.startsWith('jack')?'jack':/^(scan|inspect|strap|wrap)-/.test(id)?'load'+id.split('-')[1]:
      id.startsWith('service')?'pump'+guest:id.startsWith('door-quay')?'E04':'cabinet'
    if(!a || a.disabled || other && !id.startsWith('service') && target(other.id)===target(id)) {
      notify(guest,a?.disabled || (other?'Votre partenaire intervient déjà ici.':'Approchez-vous de la commande.'))
      return
    }
    const face=id.startsWith('jack')?p.face:Math.atan2(a.z-p.z,a.x-p.x)
    pending[+guest]={id,label:a.label,x:p.x,z:p.z,face,progress:0,seconds:Math.max(.25,a.seconds || .6)}
    if(!guest) {record.hidden=true;walking.inform('')}
    dirty=true
  }
  function finish(guest,run,p) {
    const id=run.id
    const a=options(p,guest).find(a=>a.id===id)
    if(!a || a.disabled) return notify(guest,a?.disabled || 'Cible hors de portée.')
    const desk=/^(scan|inspect|strap|wrap)/.test(id)
    const tool=desk?controlDesk:id.startsWith('jack')?jack:interventions
    const loaded=jack.save()?.load
    const result=tool.perform(id,p,guest)
    if(!result) return notify(guest,'Action indisponible. Vérifiez la position.')
    const bonus=track(id,id==='jack-lift'?jack.save()?.load:loaded)
    const report=/^(scan|inspect)/.test(id)?controlDesk.report(id):null
    if(!guest) chosen=''
    notify(guest,bonus || (report?'':result),report)
    changed()
    if(careerMode) {
      tabletDirty=true
      if(lanPeer) notifyLanBusiness()
      saveCareer()
    }
    if(lanPeer) inputChanged=true
    playSharedSound('confirm',.36,p)
  }
  function step(dt) {
    interventions.step(dt)
    for(const guest of roles) {
      const run=motion(guest)
      if(!run) continue
      const p=actor(guest)
      if(!p || p.board || p.seat || Math.hypot(run.x-p.x,run.z-p.z)>.17) {
        pending[+guest]=null
        if(p) notify(guest,'Action interrompue en mouvement.')
      } else {
        run.progress=Math.min(1,run.progress+dt/run.seconds)
        if(run.progress===1) {
          pending[+guest]=null
          finish(guest,run,p)
        }
      }
    }
  }
  function changed() {
    stamp++
    dirty=true
  }
  function disconnect() {
    pending[1]=null
    jack.release(true)
    receipt=null
    if(!jack.save()?.load) pickup=null
    changed()
  }
  function reset() {
    pending=[null,null]
    pickup=training=receipt=null
    previous=-1
    serial=seen=0
    checks={}
    chosen=''
    settling=false
    record.hidden=guide.hidden=actions.hidden=true
    clearTimeout(timer)
    jack.reset()
    controlDesk.reset()
    interventions.reset()
    changed()
  }
  function save() {
    const tools=jack.save(),equipment=interventions.save(),loads=controlDesk.save()
    return tools || loads || equipment || pickup || Object.keys(checks).length?
      {tools,equipment,loads,pickup,day:shift.day,checks:{...checks}}:undefined
  }
  function valid(s) {
    const w=s.field
    if(w===undefined) return true
    if(!w || !s.shift || !Array.isArray(s.pallets) || !jack.valid(w.tools) ||
      !interventions.valid(w.equipment) || w.equipment?.drill || !controlDesk.valid(w.loads,s.pallets) ||
      !Number.isSafeInteger(w.day) || w.day<1 || w.day>s.shift.day) return false
    const load=w.tools?.load
    if(load && (load===s.cargo?.id || load===s.fleet?.guest?.load?.id ||
        !s.pallets.some(p=>p?.id===load && p.active && !p.lost && !p.fall && !p.loose && !p.tier))) return false
    if(w.pickup && (!load || w.pickup.id!==load || ![w.pickup.x,w.pickup.z].every(Number.isFinite))) return false
    return !!w.checks && typeof w.checks==='object' && !Array.isArray(w.checks) &&
      Object.entries(w.checks).every(([k,v])=>/^-?\d+$/.test(k) && Number.isInteger(v) && v>0 && v<8)
  }
  function restore(w) {
    if(!w) return
    interventions.restore(w.equipment)
    controlDesk.restore(w.loads)
    jack.restore(w.tools)
    pickup=w.pickup && {...w.pickup}
    checks=w.day===shift.day?{...w.checks}:{}
    changed()
  }
  function wire(full) {
    const update=full || previous!==stamp
    const tools=jack.save(),equipment=interventions.save()
    const active=pending.some(Boolean)
    const result=receipt
    receipt=null
    previous=stamp
    // Use the acknowledged delta chain for static protections. The moving
    // handle, shutters and active poses can change between transactions.
    const final=settling
    settling=active || interventions.busy
    if(!update && !active && !tools && !equipment && !result && !final) return
    const data={tools,equipment}
    if(active) data.active=pending.map(r=>r && {id:r.id,label:r.label,progress:r.progress})
    if(result) data.result=result
    if(update) {
      data.loads=controlDesk.save()
      data.training=training
      if(training) data.pickup=pickup
    }
    return data
  }
  function acceptable(w) {
    if(w===undefined) return true
    if(!w || !jack.valid(w.tools) || !interventions.valid(w.equipment) ||
       w.loads!==undefined && !controlDesk.valid(w.loads)) return false
    if(w.active && (!Array.isArray(w.active) || w.active.length!==2 ||
       !w.active.every(a=>!a || permits.test(a.id) && typeof a.label==='string' && Number.isFinite(a.progress) &&
         a.progress>=0 && a.progress<=1))) return false
    if(w.result && (!Number.isSafeInteger(w.result.serial) || typeof w.result.msg!=='string' ||
       w.result.report && (!Array.isArray(w.result.report.rows) || !w.result.report.rows.every(Array.isArray)))) return false
    if(w.pickup && ![w.pickup.x,w.pickup.z].every(Number.isFinite)) return false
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
    pending=w.active || [null,null]
    const before=jack.yaw(true)
    jack.sync(w.tools)
    const after=jack.yaw(true)
    if(after!=null && walking.state) {
      if(before==null) walking.state.yaw=after
      else walking.look(after-before,0)
    }
    interventions.sync(w.equipment)
    if(w.loads!==undefined) controlDesk.sync(w.loads)
    if(w.training!==undefined) {training=w.training;pickup=w.pickup || null}
    if(w.result && w.result.serial>seen) {
      chosen=''
      seen=w.result.serial
      feedback(w.result)
    }
  }
  function input(k) {
    if(!['r','e','i'].includes(k)) return false
    const guest=lanRole==='guest'
    if(k==='i') {record.hidden=true;return true}
    if(motion(guest)) return true
    const items=options(walking.state,guest),a=choose(items)
    if(!a) {walking.inform('Approchez-vous d’une palette, du timon ou d’une commande.');return true}
    if(k==='r') chosen=items[(items.indexOf(a)+1)%items.length].id
    else if(a.disabled) walking.inform(a.disabled)
    else if(guest) sendLanInput(undefined,a.id)
    else start(false,a.id)
    hud()
    return true
  }
  function text(id,value) {
    const node=$(id)
    if(node.textContent!==value) node.textContent=value
  }
  function hud() {
    const p=walking.state,guest=lanRole==='guest'
    if(!p || p.board || p.seat) {
      actions.hidden=guide.hidden=record.hidden=true
      chosen=''
      return
    }
    const run=motion(guest)
    const items=run?[]:options(p,guest),a=choose(items)
    if(chosen && a?.id!==chosen) chosen=''
    actions.hidden=!a && !run
    if(!actions.hidden) {
      const meter=$('field-time')
      text('field-title',run?.label || a.label)
      text('field-details',run?'Restez en place pendant le geste.':a.disabled || a.hint)
      text('field-number',run?Math.floor(run.progress*100)+' %':items.length>1?(items.indexOf(a)+1)+' / '+items.length:'')
      $('field-more').hidden=!!run || items.length<2
      actions.classList.toggle('blocked',!!a?.disabled)
      meter.hidden=!run
      if(run) meter.value=run.progress
    }
    guide.hidden=!training
    if(training) {
      const t=next(),total=course(training.n).length
      text('field-count',training.done.length+' / '+total+'   ·   '+(t?sessions[t[2]][0]:'Exercice réussi'))
      const arrow=$('field-compass')
      arrow.hidden=!t
      if(!t) text('field-target',lanRole==='guest'?'Parcours terminé en équipe.':'F2 pour choisir un autre essai.')
      else {
        const q=goal(t[2]),dx=q.x-p.x,dz=q.z-p.z
        arrow.style.transform='rotate('+(Math.atan2(dz,dx)-p.yaw)+'rad)'
        const distance=Math.hypot(dx,dz)
        const extra=t[0]==='jack-drop' && pickup && jack.save()?.load?
          ' · '+(Math.floor(10*Math.hypot(pallets[0].x-pickup.x,pallets[0].z-pickup.z))/10).toFixed(1)+' m':
          distance>1.6?' · '+distance.toFixed(1)+' m':''
        text('field-target',t[1]+extra.replace('.',','))
      }
    }
  }
  function draw(pedestrian) {
    if(benchmarkScene) return
    interventions.draw()
    jack.draw(lanRole==='guest'?(jack.held(true)?pedestrian:lanOther?.pedestrian):null)
    controlDesk.draw()
  }
  function pose(guest) {
    return jack.held(guest)?{id:'jack',progress:1,hands:jack.hands(guest)}:motion(guest)
  }
  return {practice,sessions,course,reset,step,draw,save,valid,restore,wire,sync,acceptable,disconnect,validRounds,
    motion,pose,start,input,hud,pay,card,changed,get training(){return training},
    get close(){return !actions.hidden},
    get busy(){return !!(pending[0] || pending[1] || interventions.busy)},
    get sending(){return !!receipt || settling || previous!==stamp || this.busy}}
})()
