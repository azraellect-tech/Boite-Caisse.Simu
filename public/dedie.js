// Même entrepôt et mêmes règles que dans une partie hébergée. La place
// historique du conducteur local reçoit ses commandes du réseau elle aussi.
const dedicatedServer=(()=>{
  let config,previous,statsAt=0,steps=0,ms=0,frames=0,states=0,hz=0,netHz=0,stepMs=0
  let saved='',note='',lastPilot=0,lastKeys='',stopped=false,initial=null
  const profiles=Array(4).fill(null)
  const active=()=>lanLobby.running && lanLobby.players.some(p=>p?.ready)
  const admin=()=>lanLobby.players.filter(Boolean)
  const read=()=>initial
  function report(message) {
    if(!config || stopped) return
    if(message!==undefined) note=message
    const playing=lanLobby.running, group=admin()
    const status=!playing?'lobby':active()?'playing':'paused'
    lanBridge.report({status,career:config.career,players:lanLobby.players.map(p=>p && {name:p.name,ready:p.ready}),
      day:playing?shift.day:0,time:playing && careerMode?clockLabel(shift.elapsed):'',
      stock:playing?stockCount():0,hz,netHz,stepMs,saved,note,
      canStart:!playing && group.length>0 && group.every(p=>p.ready),
      canNext:playing && active() && screenId==='complete' && !!suspended})
  }
  function persist(data) {
    const text=serializeCareer({...data,dedicatedProfiles:profiles},verifiedJournal)
    if(text===savedText) return true
    if(!lanBridge.persist(config.slot,text)) {
      storageIssue='Écriture impossible'
      report('Enregistrement impossible. Vérifiez le disque.')
      return false
    }
    savedText=text
    saved=new Date().toLocaleTimeString('fr-FR')
    storageIssue=''
    return true
  }
  function save() {
    return !lanLobby.running || !careerMode || writeCareer(captureCareer())
  }
  function endDay() {
    keys.clear()
    notifyLanBusiness()
    fullFrame=0
    sendLanState()
    report('Bilan du jour '+shift.day+' disponible.')
  }
  function action(m) {
    if(!lanLobby.running) {
      if(m.start) lanLobby.launchGroup()
      return
    }
    if(!careerMode || !active()) return
    if((m.purchase || m.deposit) && screenId==='complete') {
      if(!purchaseDepot(!!m.deposit)) return
      renderReport()
    } else if(m.next && screenId==='complete') {
      document.getElementById('next-day').click()
      report('Jour '+shift.day+' · reprise du service.')
    } else if(m.rescue && screenId==='complete') document.getElementById('rescue')?.click()
    else if(m.skip && front.hidden) {
      advanceToNextEvent()
      const i=lanLobby.leadSlot()
      if(skipWarning && i>=0) lanBridge.sendLobby({to:i,toPlayerId:lanLobby.ids[i],
        room:{career:true,running:true,players:lanLobby.players,warning:document.getElementById('skip-warning').textContent}})
    } else return
    notifyLanBusiness()
    fullFrame=0
    sendLanState()
  }
  function parkPilot() {
    keys.clear()
    lastKeys=''
    recharge.disconnect(false)
    floorWork.disconnect(0)
    if(tandem.active) lanWithPeer(tandem.slot,()=>tandem.disconnect())
    lanPhysics.disconnect(0)
    parkDisconnected(false)
    walking.disconnect(0)
    walking.vacate()
    uniforms.drop(0)
    preferredTruckPaint=null
    notifyLanBusiness()
  }
  // Les améliorations d'un véhicule de départ suivent le profil, même si
  // une autre personne a utilisé sa place entre deux connexions.
  function changeOwner(id) {
    const old=profiles[0]
    if(old===id) return
    if(!old) {profiles[0]=id;return}
    if(old) {
      const parts=serializeParts(purchases).filter(p=>personalEquipment.has(p.id))
      inactiveGuests.set(old,{parts,energy:shift.energy,day:shift.day})
      for(const p of parts) purchases.delete(p.id)
    }
    forGuestSlots(()=>{
      if(lanGuestId!==id || lanPeer) return
      inactiveGuests.set(id,{parts:serializeParts(guestPurchases),day:shift.day,energy:lanParked?.energy??100})
      guestPurchases.clear()
      lanGuestId=lanParked=lanOther=null
      removeLanTruck()
    })
    const incoming=inactiveGuests.get(id)
    inactiveGuests.delete(id)
    for(const entry of incoming?.parts || []) purchases.set(entry.id,decodePart(entry))
    shift.energy=incoming?.day===shift.day?incoming.energy:100
    profiles[0]=id
    refreshArchivedInvestments()
    notifyLanBusiness()
  }
  function claim(i,id) {
    if(i>0) profiles[i]=id
    if(i===0 && !profiles[0] && lanLobby.running) profiles[0]=id
  }
  function bind() {
    if(!serverOnly) return
    const id=lanLobby.players[0]?.ready?lanLobby.ids[0]:null
    if(!id || profiles[0] && id!==profiles[0]) {
      parkPilot()
      if(id) {
        changeOwner(id)
        walking.arrive(false)
      }
    }
    if(id) {
      profiles[0]=id
      uniforms.receive(lanLobby.players[0].outfit,0)
      clearStream(0)
    }
  }
  function admit() {
    changeOwner(lanLobby.ids[0])
    walking.arrive(false)
    clearStream(0)
    lanRoster[0].lastReceipt=null
    choosePrimaryPeer()
    fullFrame=0
    sendLanState()
    save()
    report('Retour en service.')
  }
  function message(m) {
    if(m.kind==='peer-left') {
      parkPilot()
      clearStream(0)
      choosePrimaryPeer()
      save()
      fullFrame=0
      sendLanState()
      report(active()?'Le service continue.':'Pause automatique · dépôt vide.')
      return
    }
    if(m.kind==='command') return lanWithPeer(0,()=>{
      lanConnectionId=m.playerId
      doLanCommand(m,true)
    })
    if(m.kind!=='input') return
    const stream=lanRoster[0].stream
    if(stream && m.view<=stream.sent) {
      while(stream.queue.length && stream.queue[0]<=m.view) stream.queue.shift()
    }
    lastPilot=performance.now()
    const signature=m.keys.join()+'|'+(m.operator?.mask??0)
    if(signature!==lastKeys || m.actions.length || m.operator?.request || m.task) inputChanged=true
    lastKeys=signature
    if(uniforms.receive(m.outfit,0)) inputChanged=true
    if(validTruckPaint(m.paint)) preferredTruckPaint=m.paint
    if(front.hidden) {
      keys.clear()
      walking.pilot(m.operator)
      if(!m.operator?.request && !walking.active && !m.operator?.foot) {
        for(const k of m.keys) keys.add(k)
        for(const step of m.actions) handle(step,false)
      } else if(m.task && walking.active && m.operator?.foot && !m.operator.request) {
        if(m.task==='unwrap') floorWork.cancelFilm(false)
        else floorWork.start(false,m.task)
      }
    }
    if(m.repair && m.repair>=fullFrame && m.repair<=sentFrame ||
      careerMode && m.marketView!==marketRevision && lastPilot-marketLast>500 && m.view===sentFrame) {
      fullFrame=0
      sendLanState()
    }
  }
  // Horloge monotone indépendante des images et de la visibilité de la console.
  // Les incréments cumulés permettent un comparatif F10 même en cas de retard.
  let due=0,prevSteps=0,prevMs=0,prevStates=0
  function tick() {
    if(stopped) return
    const now=performance.now()
    if(active() && front.hidden) {
      if(now-lastPilot>500) keys.clear()
      frame(now)
      frames++
    } else last=now
    const span=now-statsAt
    if(span>=1000) {
      hz=frames*1000/span
      netHz=(states-prevStates)*1000/span
      stepMs=(ms-prevMs)/Math.max(1,steps-prevSteps)
      prevSteps=steps
      prevMs=ms
      prevStates=states
      frames=0
      statsAt=now
      report()
    }
    due=Math.max(due+1000/60,now)
    setTimeout(tick,Math.max(1,due-performance.now()))
  }
  function fail(note) {
    stopped=true
    lanBridge.report({status:'error',note})
  }
  async function command(data) {
    if(data.action==='stop') {
      stopped=true
      if(!save()) return fail('Arrêt · enregistrement refusé. La copie précédente est conservée.')
      lanBridge.report({status:'closed',saved})
    } else if(data.action==='start' && !config) {
      config=data
      if(config.career) {
        initial=lanBridge.restore(config.slot)
        if(initial!==null) {
          const checkedIds=text=>{
            const ids=parseCareer(text)?.dedicatedProfiles
            if(Array.isArray(ids) && ids.length===4 && ids.every(id=>id===null || validPlayerId(id))) return ids
          }
          let ids=checkedIds(initial)
          if(!ids) {
            initial=lanBridge.restore(config.slot,true)
            ids=checkedIds(initial)
          }
          if(!ids) return fail('Carrière illisible. Le fichier est conservé.')
          ids.forEach((id,i)=>profiles[i]=id)
        }
      }
      await startLan('host',config.career)
      if(stopped) return
      if(!lanHostId) return fail(lanFeedback.textContent)
      report('Salon ouvert. En attente des joueurs.')
      statsAt=due=performance.now()
      tick()
    } else if(data.action==='save') report(save()?'Carrière enregistrée.':'Enregistrement refusé.')
    else if(data.action==='launch') action({start:true})
    else if(data.action==='next') action({next:true})
  }
  if(serverOnly) {
    window.addEventListener('error',event=>{if(event.message) fail('Simulation interrompue · '+event.message)})
    lanBridge.onAdmin(data=>command(data).catch(e=>fail('Serveur · '+e.message)))
  }
  return {read,persist,action,report,endDay,claim,bind,admit,message,fail,
    get active(){return active()},
    launched(){last=performance.now();report('Service lancé.')},
    measured(cost,n){ms+=cost;steps+=n},
    sample(){states++;return {ms,steps}},
    resetSamples(){previous=null},
    accept(sample){
      if(previous && sample.steps>previous.steps) benchLan.sample({steps:sample.steps-previous.steps,simMs:sample.ms-previous.ms})
      previous=sample
    }}
})()
