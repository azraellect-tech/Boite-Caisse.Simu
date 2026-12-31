// F10 mesure deux passages conduits par le joueur dans les parties en cours.
// Seul le dernier résultat de chaque mode reste sur ce PC.
const benchLan=(()=>{
  const noop=()=>{}
  if(benchmarkScene || window.quaiLan?.server) return {open:false,frame:noop,sample:noop}
  const dialog=document.getElementById('bench-lan')
  const el=id=>document.getElementById('bench-lan-'+id)
  const hud=el('hud'),duration=el('duration')
  const modes={host:'Hôte classique',client:'Client sur serveur dédié'}
  const storage='quai07.benchLan.v1',warmup=3000
  const saved={}
  let run=null,watchdog,notice,stored=true
  try {
    const data=JSON.parse(localStorage.getItem(storage))
    for(const mode of Object.keys(modes)) {
      const r=data?.[mode]
      if(r?.mode===mode && typeof r.date==='string' && Number.isFinite(r.fps) && r.fps>0 &&
        r.settings && typeof r.settings==='object') saved[mode]=r
    }
  } catch {}
  const currentMode=()=>lanRole==='host'?'host':lanRole==='guest' && lanDedicated?'client':null
  const playing=()=>front.hidden && !!lanRole
  const playerCount=()=>lanLobby.players.filter(p=>p?.ready).length || lanTrucks().length+1
  function settings(seconds) {
    const p=walking.state || {x,z}
    return {
      version:gameVersion,revision:window.quaiLan?.revision || '',seconds,
      game:careerMode?'Carrière':'Libre',players:playerCount(),
      width:canvas.width,height:canvas.height,profile:qualityProfiles.labels[film.profile],
      render:JSON.stringify({detailed:detailOption.checked,immersive:lightingOption.checked,models:film.models,
        materials:film.materials,light:film.light,tone:film.name,glow:film.glow,contacts:film.contacts,
        msaa:film.samples,fx:film.fx,shadows:renderer.shadowMap.enabled}),
      view:walking.active?(p.first?'À pied · FPS':'À pied · Suivi'):viewNames[wide],
      vehicle:walking.active?'À pied':yard.spec(yard.current()).name,
      zone:depotPlan.staff(p.x,p.z)?'Personnel':cour.exterior(p.x,p.z)?'Cour':p.z>south?'Garage':'Entrepôt',
      stock:pallets.filter(c=>c.active).length,
      weather:(cour.state?.night?'Nuit':'Jour')+(cour.state?.rain?' · pluie':' · sec')
    }
  }
  const fields={version:'Version',revision:'Révision',seconds:'Durée s',game:'Partie',players:'Joueurs',
    width:'Largeur',height:'Hauteur',profile:'Profil',render:'Réglages graphiques',view:'Vue',vehicle:'Véhicule',
    zone:'Zone',stock:'Palettes actives',weather:'Météo'}
  // Sens du gain : positif pour les FPS, négatif pour les coûts.
  // Les indicateurs de cadence restent neutres.
  const metrics=[
    ['fps','FPS moyens',1],['median','Médiane ms',-1],['p95','P95 ms',-1],['p99','P99 ms',-1],
    ['slow','Images > 33 ms',-1],['hz','États réseau/s'],['gap','P95 entre états ms'],
    ['rate','Pas de simulation/s'],['step','Simulation ms/pas',-1],['cost','Simulation ms/s',-1]
  ]
  function differences() {
    if(!saved.host || !saved.client) return null
    return Object.keys(fields).filter(key=>saved.host.settings[key]!==saved.client.settings[key])
  }
  function diff(key) {
    const a=saved.host?.[key],b=saved.client?.[key]
    return a>0 && Number.isFinite(b)?100*(b-a)/a:null
  }
  function number(n,digits=2,sign=false) {
    return Number.isFinite(n)?n.toLocaleString('fr-FR',{maximumFractionDigits:digits,
      signDisplay:sign?'exceptZero':'auto'}):'—'
  }
  function report() {
    const {host,client}=saved
    el('scores').hidden=!host && !client
    if(el('scores').hidden) return
    const mismatches=differences(),rows=el('data')
    const both=mismatches?.length===0
    rows.replaceChildren()
    for(const mode of Object.keys(modes)) {
      const r=saved[mode]
      el(mode).textContent=r?new Date(r.date).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}):'À mesurer'
    }
    const context=r=>r?r.settings.players+' j. · '+r.settings.profile+' · '+r.settings.seconds+' s':'—'
    const scene=r=>r?r.settings.width+' × '+r.settings.height+' · '+r.settings.stock+' pal.':'—'
    const add=(name,a,b)=>{
      const tr=rows.insertRow(),th=document.createElement('th')
      th.scope='row'
      th.textContent=name
      tr.append(th)
      for(const value of [a,b]) tr.insertCell().textContent=value
      return tr.insertCell()
    }
    add('Passage',context(host),context(client))
    add('Écran et stock',scene(host),scene(client))
    for(const [key,name,direction] of metrics) {
      const cell=add(name,number(host?.[key],3),number(client?.[key],3))
      const delta=both?diff(key):null
      cell.textContent=delta===null?'—':number(delta,1,true)+' %'
      if(delta && direction) cell.className=direction*delta>0?'gain':'loss'
    }
    el('match').textContent=!mismatches?'Prochain passage · '+(!host?modes.host:modes.client)+' sur ce PC.':
      both?'Écart du client par rapport à l’hôte classique. Les trajets restent manuels.':
      'Écarts masqués. Conditions de départ différentes · '+mismatches.map(k=>fields[k]).join(', ')+'.'
    el('storage').textContent=stored?'Dernier passage de chaque mode conservé sur ce PC.':'Stockage indisponible. Exportez avant de quitter.'
  }
  function open() {
    if(dialog.open || run) return
    clearTimeout(notice)
    hud.hidden=true
    const mode=playing() && currentMode()
    el('run').hidden=!mode
    el('help').textContent=mode?
      'Après 3 s de chauffe, refaites le même trajet à stock, effectif et réglages identiques. La partie continue. F10 pour annuler ou consulter le bilan.':
      'En partie LAN, appuyez sur F10 une fois comme hôte classique, puis comme client d’un serveur dédié sur ce même PC. Gardez les mêmes réglages et refaites le même trajet.'
    if(mode) {
      el('kind').textContent=modes[mode]
      const seconds=saved[mode==='host'?'client':'host']?.settings.seconds
      if(seconds===15 || seconds===60) duration.value=String(seconds)
    }
    report()
    dialog.showModal()
    if(playing()) {
      keys.clear()
      flushLanKeys()
      syncDriverPointer()
    }
  }
  function close() {
    dialog.close()
    if(playing()) syncDriverPointer()
  }
  function cancel(message) {
    clearInterval(watchdog)
    run=null
    hud.hidden=!message
    if(!message) return
    hud.textContent=message
    notice=setTimeout(()=>{hud.hidden=true},3500)
  }
  function start() {
    const mode=currentMode()
    if(!playing() || !mode || !dialog.open || run) return
    close()
    essaiReflets.stop()
    clearTimeout(notice)
    const now=performance.now()
    run={mode,seconds:Number(duration.value),ready:now+warmup,last:now,start:null,
      times:[],states:0,gaps:[],steps:0,cpu:0}
    hud.textContent='F10 · Chauffe 3 s'
    hud.hidden=false
    dirty=true
    watchdog=setInterval(()=>{
      if(!playing() || currentMode()!==run.mode) return cancel()
      if(document.hidden || document.querySelector('dialog[open]') || performance.now()-run.last>5000)
        return cancel('F10 · Mesure interrompue. Résultats précédents conservés.')
      if(run.settings && run.settings.players!==playerCount())
        cancel('F10 · Nombre de joueurs modifié. Relancez la mesure.')
    },300)
  }
  // Appelé sur les incréments du simulateur de l’hôte ou de l’état reçu
  // du dédié. Un état diffusé à trois clients ne compte qu’une fois.
  function sample({simMs,steps,states}) {
    if(!run || run.start===null) return
    if(Number.isFinite(steps) && steps>0 && Number.isFinite(simMs) && simMs>=0) {
      run.steps+=steps
      run.cpu+=simMs
    }
    if(Number.isFinite(states) && states>0) {
      const now=performance.now()
      if(run.states) run.gaps.push(now-run.latest)
      run.latest=now
      run.states+=states
    }
  }
  // Seul le rendu principal alimente les intervalles. On demande une image
  // supplémentaire même à l’arrêt, sans avancer le temps de simulation.
  function frame() {
    const r=run
    if(!r) return
    if(!playing() || currentMode()!==r.mode) return cancel()
    const now=performance.now()
    dirty=true
    if(r.start===null && now>=r.ready) {
      r.start=now
      r.settings=settings(r.seconds)
    } else if(r.start!==null) {
      r.times.push(now-r.last)
      if(now-r.start>=1000*r.seconds) return finish(r,now)
    }
    r.last=now
    const left=Math.ceil(((r.start===null?r.ready:r.start+1000*r.seconds)-now)/1000)
    if(left!==r.left) {
      r.left=left
      hud.textContent=(r.start===null?'Chauffe':modes[r.mode])+' · '+left+' s · F10 pour annuler'
    }
  }
  function finish(r,now) {
    const end=settings(r.seconds)
    if(['render','width','height','profile','players'].some(k=>r.settings[k]!==end[k]))
      return cancel('F10 · Effectif ou rendu modifié. Relancez la mesure.')
    const elapsed=(now-r.start)/1000
    const {times,gaps,steps,states,cpu}=r
    const quantile=(a,q)=>a[Math.ceil(a.length*q)-1]??null
    times.sort((a,b)=>a-b)
    gaps.sort((a,b)=>a-b)
    const row={date:new Date().toISOString(),mode:r.mode,settings:r.settings,elapsed,frames:times.length,
      fps:times.length/elapsed,median:quantile(times,.5),p95:quantile(times,.95),p99:quantile(times,.99),
      slow:times.filter(t=>t>33).length,states,hz:states/elapsed,gap:quantile(gaps,.95),
      steps,rate:steps/elapsed,step:steps?cpu/steps:null,cost:steps?cpu/elapsed:null}
    saved[r.mode]=row
    try {localStorage.setItem(storage,JSON.stringify(saved));stored=true} catch {stored=false}
    cancel(number(row.fps,1)+' FPS · P95 '+number(row.p95,1)+' ms · F10 pour les résultats')
  }
  function download() {
    const same=differences()?.length===0
    const lines=[['Date UTC','Poste',...Object.values(fields),'Durée réelle s','Images','États','Pas',
      ...metrics.map(m=>m[1]),...metrics.map(m=>'Écart '+m[1]+' %')]]
    for(const mode of Object.keys(modes)) {
      const r=saved[mode]
      if(r) lines.push([r.date,modes[mode],...Object.keys(fields).map(k=>r.settings[k]),
        r.elapsed,r.frames,r.states,r.steps,...metrics.map(([k])=>r[k]),
        ...metrics.map(([k])=>same && mode==='client'?diff(k):null)])
    }
    const field=v=>typeof v==='number'?String(Number(v.toFixed(4))).replace('.',','):
      '"'+String(v??'').replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"'
    const csv=lines.map(row=>row.map(field).join(';')).join('\r\n')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}))
    a.download='Quai-07-Benchmark-LAN.csv'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  el('report').onclick=open
  el('close').onclick=close
  el('start').onclick=start
  el('export').onclick=download
  dialog.oncancel=e=>{e.preventDefault();close()}
  window.addEventListener('keydown',e=>{
    if(dialog.open) {
      e.stopImmediatePropagation()
      if(e.key==='Escape' || e.key==='F10') {e.preventDefault();close()}
    } else if(e.key==='F10' && playing() && !document.querySelector('dialog[open]')) {
      e.preventDefault()
      e.stopImmediatePropagation()
      if(!e.repeat) {
        if(run) cancel('F10 · Mesure annulée.')
        else open()
      }
    } else if(run && e.key==='F9') {
      e.preventDefault()
      e.stopImmediatePropagation()
    }
  },true)
  document.addEventListener('visibilitychange',()=>{
    if(run && document.hidden) cancel('F10 · Mesure interrompue en arrière-plan.')
  })
  return {get open(){return dialog.open},frame,sample}
})()
