// Le salon reste indépendant de la simulation. Les identifiants de profil
// ne quittent jamais l’hôte dans les fiches publiques.
const lanLobby=(()=>{
  const el=id=>document.getElementById('salon-'+id)
  const field=el('name'),ready=el('ready'),start=el('start'),skin=el('skin')
  const seats=Array.from({length:4},(_,i)=>{
    const row=el('seat').content.firstElementChild.cloneNode(true)
    row.style.setProperty('--seat',['#ffbf43','#57c5fb','#64dfaf','#cba0ff'][i])
    el('players').append(row)
    return {row,portrait:row.querySelector('canvas'),role:row.querySelector('.salon-role'),
      name:row.querySelector('h4'),state:row.querySelector('.salon-state')}
  })
  const store='quai07.lan.name'
  let role=null,address='',me=0,career=false,running=false,starting=false
  let players=[],ids=[],debounce,preview,copyTimer
  const returning=new Map(),previews=new Map()
  const clean=value=>typeof value==='string'?value.normalize('NFC').trim().replace(/ +/g,' '):''
  const valid=value=>typeof value==='string' && value.length>0 && value.length<=16 && /^[\p{L}\p{N}][\p{L}\p{N}\p{M} ._’'-]*$/u.test(value)
  const suit=value=>value==='' || uniforms.valid(value)
  const key=name=>name.normalize('NFKC').toLowerCase()
  function problem(name,i) {
    if(!valid(name)) return 'Choisissez un pseudo de 1 à 16 caractères, commençant par une lettre ou un chiffre.'
    if(players.some((p,n)=>p && n!==i && key(name)===key(p.name))) return 'Ce pseudo est déjà pris dans l’équipe.'
    return ''
  }
  function defaultName(i) {
    let n=i+1
    while(problem('Cariste '+n,i)) n++
    return 'Cariste '+n
  }
  let temporaryName=''
  function savedName() {
    if(temporaryName) return temporaryName
    try {return clean(localStorage.getItem(store))} catch {return ''}
  }
  function personalName() {
    const name=savedName()
    return valid(name)?name:'Cariste 1'
  }
  function saveName(name) {
    try {localStorage.setItem(store,name);temporaryName=''} catch {temporaryName=name}
  }
  function nextPreview() {
    if(preview || !previews.size || fittingRoom.open || lanRole) return
    preview=setTimeout(()=>{
      preview=null
      if(fittingRoom.open || lanRole || !role || !previews.size) return
      const [i,code]=previews.entries().next().value
      previews.delete(i)
      const canvas=seats[i].portrait
      fittingRoom.portrait(canvas,code,i)
      canvas.hidden=false
      nextPreview()
    },32)
  }
  function stopPreviews() {
    clearTimeout(preview)
    preview=null
    previews.clear()
  }
  const leadSlot=()=>players.findIndex(p=>p && (!running || p.ready))
  const leader=()=>lanDedicated && !serverOnly && me===leadSlot()
  function draw() {
    if(serverOnly) return
    if(!role || lanRole) return
    const self=players[me],group=players.filter(Boolean)
    const count=group.length,total=group.filter(p=>p.ready).length
    const error=problem(clean(field.value),me)
    for(const [i,seat] of seats.entries()) {
      const p=players[i]
      seat.row.classList.toggle('empty',!p)
      seat.row.classList.toggle('mine',i===me)
      seat.row.classList.toggle('ready',!!p?.ready)
      seat.role.textContent='J'+(i+1)+(lanDedicated?(i===leadSlot()?'  ·  CHEF':''):i===0?'  ·  HÔTE':'')+(me===i?'  ·  VOUS':'')
      seat.name.textContent=p?.name || 'Place libre'
      seat.state.textContent=!p?'':p.ready?running?'En jeu':'Prêt':'En préparation'
      if(!p) {
        previews.delete(i)
        seat.code=undefined
        seat.portrait.hidden=true
      } else if(seat.code!==p.outfit) {
        seat.code=p.outfit
        seat.portrait.hidden=true
        previews.set(i,p.outfit)
      }
    }
    nextPreview()
    el('mode').textContent=!self?'Connexion…':(lanDedicated?'Dédié · ':'')+(career?'Carrière':'Service libre')+(running?' en cours':'')
    el('count').textContent=count+' / 4'
    el('total').textContent=running?total+' en jeu':!total?'Aucun joueur prêt':total+' sur '+count+(total>1?' prêts':' prêt')
    field.disabled=skin.disabled=!self || self.ready
    field.setAttribute('aria-invalid',String(!!error))
    ready.setAttribute('aria-pressed',String(!!self?.ready))
    ready.textContent=self?.ready?'Annuler « Prêt »':running?'Prêt · Rejoindre':'Prêt'
    ready.disabled=!self || !!error && !self.ready
    start.hidden=running || role!=='host' && !leader()
    start.disabled=start.hidden || count<(lanDedicated?1:2) || total!==count || starting
    const note=el('note')
    note.classList.toggle('invalid',!!error)
    note.textContent=!self?'Connexion au salon…':error || (running?'Le service a déjà commencé. Rejoignez vos collègues dès que vous êtes prêt.':
      !lanDedicated && count<2?'Communiquez votre adresse à un collègue pour jouer à deux, trois ou quatre.':
      !self.ready?'Choisissez votre tenue puis cliquez sur « Prêt ».':
      !start.disabled?'Toute l’équipe est prête. Vous pouvez lancer la partie.':
      total===count?'Toute l’équipe est prête. Le chef peut lancer la partie.':'En attente des autres joueurs…')
  }
  // Les fiches ne transitent que lors des changements du salon ou du groupe.
  function publish() {
    // Réévaluer une fois les départs et attributions de sièges terminés.
    if(running && career) queueMicrotask(()=>{
      if(lanRole!=='host' || !running || !front.hidden) return
      const pending=shift.onDuty===false
      refreshAttendance()
      if(pending && shift.onDuty) saveCareer()
      sendLanState()
    })
    if(running) for(const [i,p] of players.entries()) {
      if(p?.ready && (!i || lanTruckAt(i))) p.outfit=uniforms.code(i)
    }
    const room={career,running,players}
    for(let to=serverOnly?0:1;to<4;to++) if(ids[to]) lanBridge.sendLobby({to,toPlayerId:ids[to],room})
    if(serverOnly) dedicatedServer.report()
    draw()
  }
  function setProfile(i,data) {
    const p=players[i]
    if(!p || running && p.ready || !suit(data.outfit) || typeof data.ready!=='boolean') return
    const name=clean(data.name)
    const returningName=running && returning.get(ids[i])
    const resume=returningName && !problem(returningName,i)
    const ok=!problem(name,i)
    if(resume || ok) p.name=resume?returningName:name
    p.outfit=data.outfit
    p.ready=!!resume || ok && data.ready
    if(p.ready) {
      if(i===0 && !serverOnly) saveName(p.name)
      if(running) returning.set(ids[i],p.name)
    }
    if(serverOnly && p.ready) {
      uniforms.receive(p.outfit,i)
      dedicatedServer.claim(i,ids[i])
    }
    publish()
    if(running && p.ready) {
      if(i===0) dedicatedServer.admit()
      else admitLanGuest(i,ids[i],p.outfit)
    }
  }
  function submit(wantReady) {
    clearTimeout(debounce)
    const self=players[me]
    if(!self || lanRole || !role) return
    const name=clean(field.value)
    if(wantReady && problem(name,me)) return draw()
    if(wantReady) field.value=name
    const data={name,outfit:uniforms.localCode(),ready:wantReady}
    if(role==='host') setProfile(0,data)
    else lanBridge.sendLobby(data)
  }
  function receive(room) {
    if(!room || !Array.isArray(room.players) || room.players.length!==4 || !lanDedicated && !room.players[0] || !room.players[me] ||
      typeof room.running!=='boolean' || typeof room.career!=='boolean' || running && !room.running ||
      room.players.some(p=>p!==null && (!p || typeof p.name!=='string' || !valid(p.name) || !suit(p.outfit) || typeof p.ready!=='boolean'))) return
    const first=!players[me]
    players=room.players
    career=room.career
    running=room.running
    const self=players[me]
    if(lanRole) {
      if(lanDedicated) {
        document.getElementById('next-day').hidden=!career || !leader()
        if(career && screenId==='complete') renderReport()
        updateLanStatus()
      }
      dirty=true
      return
    }
    if(self.ready) {
      field.value=self.name
      saveName(self.name)
      if(running) {
        stopPreviews()
        fittingRoom.closeLobby()
        startLanGame('guest',address)
        return
      }
    } else if(first) {
      const saved=savedName()
      field.value=problem(saved,me)?self.name:saved
      submit(false)
    }
    draw()
    if(first && !self.ready) field.select()
  }
  function begin(side,ip,mode) {
    reset()
    role=side
    address=ip
    me=role==='host'?0:localLanSlot
    career=mode
    players=Array(4).fill(null)
    if(serverOnly) return
    field.value=savedName() || defaultName(me)
    if(role==='host') {
      if(!valid(field.value)) field.value=defaultName(0)
      players[0]={name:field.value,outfit:uniforms.localCode(),ready:false}
    }
    el('address').textContent=ip
    el('invite').textContent=lanDedicated?'Adresse du serveur':'Adresse de l’hôte'
    draw()
    showScreen('salon',me?'salon-back':'salon-name')
  }
  function reset() {
    role=null
    starting=running=false
    ids=[]
    players=[]
    returning.clear()
    stopPreviews()
    clearTimeout(debounce)
    clearTimeout(copyTimer)
    fittingRoom.closeLobby()
    for(const seat of seats) seat.code=undefined
  }
  function message(m) {
    if(!role) return false
    if(role==='guest') {
      if(m.kind!=='lobby') return false
      receive(m.room)
      return true
    }
    const i=m.slot
    if(!Number.isInteger(i) || i<(serverOnly?0:1) || i>3 || !validPlayerId(m.playerId)) return true
    if(m.kind==='connected') {
      if(ids[i]) return true
      ids[i]=m.playerId
      players[i]={name:defaultName(i),outfit:'',ready:false}
      publish()
      return true
    }
    if(!ids[i] || ids[i]!==m.playerId) return true
    if(m.kind==='lobby') {
      if(serverOnly && (m.start || m.next || m.rescue || m.deposit || m.purchase)) {
        if(i===leadSlot()) dedicatedServer.action(m)
      } else setProfile(i,m)
      return true
    }
    const playing=running && players[i].ready
    if(m.kind==='peer-left') {
      ids[i]=players[i]=null
      publish()
    }
    return !playing
  }
  function launchGroup() {
    const group=players.filter(Boolean)
    if(role!=='host' || starting || running || group.length<(serverOnly?1:2) || !group.every(p=>p.ready)) return
    starting=true
    stopPreviews()
    start.disabled=true
    forGuestSlots(slot=>{lanConnectionId=ids[slot] || null})
    lanConnected=true
    startLanGame('host',address,career)
    if(lanRole!=='host') {
      if(serverOnly) dedicatedServer.fail(lanFeedback.textContent)
      return
    }
    starting=false
    running=true
    if(serverOnly) dedicatedServer.launched()
    for(let i=serverOnly?0:1;i<4;i++) if(ids[i]) returning.set(ids[i],players[i].name)
    publish()
    fullFrame=0
    sendLanState()
  }
  function back() {
    cancelLanJoin()
    showScreen('lan','lan-host-career')
  }
  field.oninput=()=>{
    clearTimeout(debounce)
    draw()
    debounce=setTimeout(()=>submit(false),180)
  }
  field.onkeydown=e=>{
    if(e.key==='Enter' && !e.isComposing && !e.repeat) {e.preventDefault();ready.click()}
  }
  ready.onclick=()=>submit(!players[me]?.ready)
  start.onclick=()=>leader()?lanBridge.sendLobby({start:true}):launchGroup()
  skin.onclick=()=>{
    clearTimeout(debounce)
    fittingRoom.openLobby(applied=>{
      if(applied) submit(false)
      nextPreview()
      skin.focus()
    },me)
  }
  el('back').onclick=back
  el('copy').onclick=async()=>{
    try {
      await navigator.clipboard.writeText(address.split(' / ')[0])
      el('invite').textContent='Adresse copiée'
    } catch {
      el('invite').textContent='Sélectionnez l’adresse'
    }
    clearTimeout(copyTimer)
    copyTimer=setTimeout(()=>{el('invite').textContent=lanDedicated?'Adresse du serveur':'Adresse de l’hôte'},2000)
  }
  return {begin,reset,message,back,leader,leadSlot,launchGroup,publish,get running(){return running},
    personalName,validName:valid,cleanName:clean,saveName,
    get players(){return players},get ids(){return ids},name:i=>players[i]?.name || '',get starting(){return starting},
    get guest(){return role==='guest'},install(){
      players.forEach((p,i)=>{if(p && (serverOnly || i!==me)) uniforms.receive(p.outfit,i)})
    }}
})()
