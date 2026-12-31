// Instrumentation de l’essai 8.1. Aucune préférence ni sauvegarde modifiée.
const benchmarkScene=window!==window.top && location.search==='?benchmark'
const reference0=benchmarkScene && location.pathname.endsWith('/phase0/index.html')
function profileBenchmark(id,custom) {
  const settings=id==='custom'?custom:qualityProfiles.preset(id)
  if(!settings) return null
  const {detailed,immersive,models,materials,light,tone,aa}=settings
  const hdr=detailed && immersive
  return {profile:{id,settings},mode:film.names.indexOf(tone),samples:qualityProfiles.samples(aa,lighting),
    materials:detailed?materials:'Classique',phase:hdr?light:'Sans HDR',models:detailed?models:'5'}
}

const essaiReflets=(()=>{
  let run=null
  const panel=document.createElement('output')
  panel.hidden=true
  panel.style.cssText='position:fixed;bottom:8%;left:50%;transform:translateX(-50%);z-index:9999;background:#071821ed;color:white;font:14px/1.5 monospace;padding:8px 14px;border:1px solid #ffc060;border-radius:6px;pointer-events:none;width:max-content;max-width:96vw;white-space:pre-wrap;text-align:center'
  document.body.append(panel)
  function show(message) {
    panel.hidden=false
    panel.textContent=qualityProfiles.labels[film.profile]+' · Occlusion '+(film.fx.ao==='off'?'Sans':film.fx.ao.toUpperCase())+' · '+film.fx.steps+' pas · Modèles '+film.models+' (F4) · Éclairage '+film.light+' (F5) · Matériaux '+film.materials+' (F6) · '+film.name+' · F7 comparer · F8 choisir · F9 mesurer / fermer\n'+message
  }
  function stop() {
    delete panel.dataset.result
    run=null
    panel.hidden=true
  }
  window.addEventListener('keydown',e=>{
    if(e.key!=='F9' || e.repeat || !front.hidden || film.dialog.open) return
    e.preventDefault()
    if(run || panel.dataset.result) {
      delete panel.dataset.result
      return stop()
    }
    delete panel.dataset.result
    if(!lighting.enabled || menu.open || tablet.open) {
      panel.dataset.result='1'
      return show('Reprendre la conduite avec Éclairage immersif activé.')
    }
    film.compare(false)
    run={times:[],calls:[],triangles:[],cpu:[],view:wide,width:canvas.width,height:canvas.height}
    show('Préparation…')
  })
  function median(values,q=.5) {
    values.sort((a,b)=>a-b)
    return values[Math.ceil(values.length*q)-1]
  }
  // Sample GPU time without waiting on the driver. Never carry a pending
  // measurement into the next variant. Unsupported PCs leave the CSV blank.
  let gl,timer,pending
  function discardQuery() {
    if(pending) gl.deleteQuery(pending)
    pending=null
  }
  function gpuSample(r) {
    if(!timer || r.cpu.length%6) return false
    if(gl.getParameter(timer.GPU_DISJOINT_EXT)) {
      discardQuery()
      return false
    }
    if(pending) {
      if(!gl.getQueryParameter(pending,gl.QUERY_RESULT_AVAILABLE)) return false
      const ms=gl.getQueryParameter(pending,gl.QUERY_RESULT)/1e6
      if(Number.isFinite(ms) && ms>0) r.gpu.push(ms)
      discardQuery()
    }
    pending=gl.createQuery()
    if(!pending) return false
    gl.beginQuery(timer.TIME_ELAPSED_EXT,pending)
    return timer.TIME_ELAPSED_EXT
  }
  function sample(r,now) {
    const stats=renderer.info,auto=stats.autoReset
    stats.autoReset=false
    stats.reset()
    const timing=gpuSample(r)
    const begin=performance.now()
    if(benchmarkScene) {
      // Ne pas rejouer en double les salves de la chauffe quand l’horloge revient à zéro.
      if(!reference0 && r.start===undefined) particles.reset()
      animate((now-(r.start??now))/1000)
    }
    try {draw()} finally {
      r.cpu.push(performance.now()-begin)
      if(timing) gl.endQuery(timer.TIME_ELAPSED_EXT)
      stats.autoReset=auto
    }
    r.calls.push(stats.render.calls)
    r.triangles.push(stats.render.triangles)
    if(route && !reference0){
      const frame=[...stockCounts,groupedStock,secondaryStats.shadows,secondaryStats.rear]
      if(route==='lift') frame.push(secondaryStats.forkCalls,secondaryStats.forkTriangles,secondaryStats.forkMs)
      r.detail??=frame.map(()=>[])
      frame.forEach((v,i)=>r.detail[i].push(v))
    }
    r.start??=now
    if(r.last!==undefined) r.times.push(now-r.last)
    r.last=now
    const elapsed=now-r.start
    return elapsed
  }
  function measure(now) {
    const r=run
    if(!r) return false
    if(menu.open || tablet.open || document.hidden || !lighting.enabled ||
       r.view!==wide || r.width!==canvas.width || r.height!==canvas.height) {
      stop()
      return false
    }
    const elapsed=sample(r,now)
    if(elapsed<60000) {
      const remaining=Math.ceil((60000-elapsed)/1000)
      if(remaining!==r.remaining) show('Mesure en cours · '+remaining+' s · F9 annuler')
      r.remaining=remaining
    } else {
      run=null
      panel.dataset.result='1'
      const ms=q=>median(r.times,q).toFixed(1)
      show(r.width+' × '+r.height+' · '+pallets.filter(p=>p.active).length+' charges actives · '+
        (1000*r.times.length/elapsed).toFixed(1)+' FPS\nImage médiane / P95 / P99 : '+ms(.5)+' / '+ms(.95)+' / '+ms(.99)+' ms\n'+
        median(r.calls)+' appels · '+median(r.triangles)+' triangles · draw() '+median(r.cpu).toFixed(1)+' ms')
    }
    return true
  }
  // Uniquement dans le document de test, sans boucle de simulation.
  function prepare(height) {
    if(!benchmarkScene || !lighting.supported) throw Error('Éclairage immersif indisponible sur ce PC.')
    careerMode=false
    reset()
    gl=renderer.getContext()
    timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
    syncWarehouse(4)
    for(const dock of inlets) Object.assign(dock,{moving:false,load:null})
    x=0
    z=warehouseSouth()-3
    heading=-Math.PI/2
    wide=1
    detailOption.checked=lightingOption.checked=renderer.shadowMap.enabled=true
    document.documentElement.classList.add('bench-scene')
    document.body.append(canvas)
    renderer.setSize(height*16/9,height,false)
    canvas.addEventListener('webglcontextlost',()=>parent.document.querySelector('#bench-close').click())
  }
  let atDock=false,route=null,legacyFork=false
  function animate(seconds) {
    if(!benchmarkScene || reference0) return
    if(route) {
      validation8.animate(seconds)
      if(lightingOption.checked) particles.demo(seconds,{impacts:false})
      return
    }
    if(atDock) beacon.rotation.y=(seconds*2*Math.PI/1.2)%(2*Math.PI)
    if(lightingOption.checked) particles.demo(seconds,film.fx)
  }
  function stage(task,first) {
    const {count:n,cab,mode,samples,materials,phase,models,profile,dock,leds}=task
    route=task.route
    legacyFork=route==='lift' && !!task.legacyFork
    if(!!task.original!==reference0) throw Error('Moteur de rendu incorrect.')
    atDock=dock
    wide=cab?driverView:1
    x=cab?(dock?aisleX:bays[2].x):0
    z=cab?(dock?north+5.25:bays[2].z+5):warehouseSouth()-3
    for(const group of upgradedPart.lighting) group.visible=leds
    beacon.rotation.y=0
    if(!reference0){
      film.test(mode,samples,materials,phase,models,profile)
      particles.reset()
      if(task.transitions) validation8.setup('cabin')
      else if(route) validation8.setup(route)
    }
    if(first || route) {
      while(pallets.length<n) addPallet()
      pallets.forEach((p,i)=>{
        recycle(p)
        if(i>=n-(task.transitions?1:0)) return
        const bay=bays[Math.floor(i/6)]
        Object.assign(p,{active:true,x:bay.x+(i%2?.84:-.84),z:bay.z,
          tier:Math.floor(i/2)%3,a:i===0 && (route==='lift' || route==='deposit')?0:.02,bay,stored:true})
        assignShipment(p,shipment(p.id,p.mass,false))
      })
      if(task.transitions) transitions177.setup(task)
      update()
    }
    if(!task.transitions) animate(0)
    draw()
    if(route==='lift' && forkCameraScreen.hidden) throw Error('Caméra des fourches indisponible.')
    const fixed=!route || validation8.routes[route].fixed
    if(lighting.enabled!==lightingOption.checked || pallets.filter(p=>p.active && (!fixed || p.model.visible)).length!==n)
      throw Error('La scène de référence est incomplète.')
  }
  function summary(r) {
    discardQuery()
    r.gpuMedian=r.gpu.length?median(r.gpu):''
    const metrics=[1000*r.times.length/(r.last-r.start),median(r.times),median(r.times,.95),
      median(r.times,.99),median(r.calls),median(r.triangles),median(r.cpu)]
    const view=route?validation8.routes[route].view:wide===driverView?'Cabine':'Générale'
    if(reference0){
      // La phase 0 ne fournit pas de compteurs spécifiques aux passes.
      const supported=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)
      const msaa=supported?.includes(2)?2:supported?.includes(4)?4:0
      return [...metrics,pallets.filter(p=>p.active).length,0,0,0,view,'','','','','','',msaa]
    }
    const [near,mid,far,grouped,shadows,mirrors,...fork]=r.detail?r.detail.map(values=>median(values)):
      [...stockCounts,groupedStock,secondaryStats.shadows,secondaryStats.rear]
    if(route==='lift') r.fork=fork
    return [...metrics,near,mid,far,grouped,view,shadows,mirrors,...shadowCoverage(),
      ...contactBatch.counts(),lighting.enabled?film.samples:gl.getParameter(gl.SAMPLES)]
  }
  function gpuName() {
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
  }
  return {get measuring(){return !!run},measure,stop,prepare,stage,sample,summary,animate,gpuName,
    beginTransitions:()=>transitions177.begin(gl,gpuSample,discardQuery,median),
    get legacyFork(){return legacyFork},
    get outage(){return !!route && validation8.outage},get beacon(){return atDock},warm:()=>draw(),get enhanced(){return graphics.enhanced},get local(){return indirect.enabled},
    get ready(){return reference0 || workshop?.ready},get glb(){return !!workshop?.active}}
})()

if(!benchmarkScene) {
  const ui=document.querySelector('#bench')
  const get=id=>document.getElementById('bench-'+id)
  const openButton=document.getElementById('open-bench')
  const stage=get('stage'),status=get('status'),progress=get('progress')
  const warmup=5000
  let duration,tasks,test,hardware={}
  window.addEventListener('load',()=>{
    window.quaiLan?.benchmarkInfo?.().then(info=>{hardware=info || {}}).catch(()=>{})
  },{once:true})
  if(typeof validation8!=='undefined') for(const [id,{view,name}] of Object.entries(validation8.routes))
    get('route').add(new Option(view+' · '+name,id))
  function labelScene(task) {
    return task.route?validation8.routes[task.route]:{name:task.dock?'Quai · gyrophare':'Stock',view:task.cab?'Cabine':'Générale'}
  }
  // Une référence par scène, stock, caméra et état des rampes. Chaque effet
  // de la série est mesuré isolément, jamais par rapport au précédent.
  function plan() {
    test=get('test').value
    const quick=test==='transitions'
    get('quick').hidden=!quick
    get('standard').hidden=get('warm').hidden=quick
    get('routes').hidden=test!=='circuit'
    if(quick) {
      duration=transitions177.duration*1000
      const task={...profileBenchmark('ultra'),transitions:true,cab:true,dock:false,ref:0,
        rain:get('quick-rain').value==='rain',duo:get('quick-duo').value==='2',
        height:Number(get('quick-size').value),count:Number(get('quick-stock').value),
        leds:get('quick-led').value==='on'}
      tasks=[task]
      get('protocol').textContent='Deux ouvertures à l’est, traversée, prise et levée de TU1 à L1, deux activations de la caméra des fourches à l’arrêt, panorama et demi-tour. Sans tour de chauffe. TU1 est inclus dans le stock.'
      get('start').disabled=!lighting.supported
      get('start').textContent='Lancer la mesure'
      progress.max=transitions177.duration
      get('estimate').textContent=lighting.supported?'Ultra · '+progress.max+' s hors chargement et préparation':'Comparaison indisponible sur ce PC'
      if(get('report').hidden) status.textContent=''
      return
    }
    duration=Number(get('duration').value)*1000
    const agx={mode:film.names.indexOf('AgX'),samples:film.samples}
    const defaults={...agx,models:'6',phase:'5',materials:'4'}
    const previous={
      models:['5','6'].map(models=>({...defaults,models})),
      light:['4','5'].map(phase=>({...defaults,phase,models:'5'})),
      materials:['3','4'].map(materials=>({...defaults,phase:'4',materials,models:'5'})),
      aa:lighting.levels.map(samples=>({samples,mode:film.names.indexOf(film.name)})),
      tone:film.names.map((name,mode)=>({mode,samples:film.samples}))
    }
    const variants=ids=>['base',...ids].map(profile=>({...defaults,profile}))
    const sets=[]
    const custom=film.custom
    const profiles={
      profiles:qualityProfiles.fixed,
      'profiles-custom':[...qualityProfiles.fixed,'custom'],
      custom:['ultra','custom']
    }[test]
    let needsCustom=profiles?.includes('custom') && !custom
    const final=['yard','fork','final','origin','circuit'].includes(test)
    if(profiles) {
      // Même état graphique qu'en conduite. À chaque changement de vue,
      // de stock, de scène ou de rampes, remesurer Ultra en premier.
      const list=profiles.map(id=>profileBenchmark(id,custom))
      sets.push({list},{list,dock:true})
    } else if(previous[test]) sets.push({list:previous[test]})
    else if(test==='suite') {
      sets.push({list:variants(['ssao','gtao','dust','impacts','steps','wear','all'])},
        {dock:true,list:variants(['docks','beacons','all'])})
    } else if(!final) sets.push({dock:['beacons','docks','all'].includes(test),
      list:variants(test==='ao'?['ssao','gtao']:[test])})
    const notes={
      models:'Les modèles 5 et 6 utilisent AgX, les matériaux enrichis et l’éclairage localisé.',
      light:'Uniforme et Localisé utilisent AgX, les matériaux enrichis et les modèles d’origine.',
      materials:'Standard et Enrichis utilisent AgX, l’éclairage uniforme et les modèles d’origine.',
      tone:'Actuel, ACES et AgX utilisent les mêmes matériaux, le même éclairage et le même MSAA.',
      aa:'Sans anticrénelage puis avec chaque niveau MSAA disponible pour ton rendu.',
      suite:'Une référence par scène, puis chaque effet seul et les effets réunis. Les essais au quai utilisent le même gyrophare en rotation. Un seul CSV réunit les résultats.',
      all:'Référence au quai puis GTAO, poussières, impacts, brume, ombres des gyrophares et usure, avec 20 pas.',
      ao:'Compare la phase 6 sans occlusion, puis SSAO et GTAO à demi-résolution.',
      ssao:'Sans occlusion puis SSAO à demi-résolution, avec filtrage des contours.',
      gtao:'Sans occlusion puis GTAO à demi-résolution, avec filtrage des contours.',
      dust:'Active uniquement les poussières qui dérivent sous les luminaires et les baies.',
      impacts:'Bois, carton et métal alternent sur les deux lames toutes les 1,5 s. Simulation sans dégâts.',
      steps:'Compare les 20 pas de diffusion de la phase 6 au calcul allégé en 12 pas.',
      docks:'Compare l’air habituel à une brume légère autour des portes de quai.',
      beacons:'Même gyrophare en rotation, sans puis avec son ombre sur les surfaces et dans le faisceau.',
      wear:'Compare les protections d’origine à une usure différente sur chaque sabot.'
    }
    const protocol=get('protocol')
    if(profiles) {
      const msaa=n=>n?'×'+n:'sans'
      const names=sets[0].list.filter(Boolean).map(({profile,samples})=>{
        const {id,settings}=profile
        const title=qualityProfiles.labels[id]
        if(!settings.detailed || !settings.immersive) return title+' (sans HDR)'
        const adapted=settings.aa!=='auto' && Number(settings.aa)!==samples
        return title+' (MSAA '+msaa(samples)+(adapted?', ×'+settings.aa+' indisponible':'')+')'
      })
      protocol.textContent=needsCustom?'Dans Options, choisis Personnalisé et règle le rendu sur ce PC avant de lancer ce test.':
        'Référence Ultra pour chaque vue, stock et état des rampes. Deux scènes, stock et quai avec gyrophare. '+names.join(' · ')+'.'
    } else if(!final) protocol.textContent=notes[test]+(previous[test]?' Effets avancés coupés.':' AgX · Enrichis · Localisé · GLB.')
    const lights=get('led').value
    const sizes=get('stock').value==='144'?[144]:[2,72,144]
    tasks=[]
    const ledStates=lights==='both'?[false,true]:[lights==='on']
    if(final){
      const mode=get('quality').value,route=get('route').value
      const plan8=validation8.plan({test,route,mode,sizes,lights:ledStates,custom})
      tasks=plan8.tasks
      needsCustom=plan8.missing
      const runs='Levée avec caméra des fourches, dépose, demi-tour, coupure à E03 et deux chariots simulés hors réseau.'
      const preview={
        yard:'Cour 17.7 · Même trajet en cabine, de la porte est au hall 02 avec deux semi-remorques. Jour sec puis nuit pluvieuse en Ultra. Chaque cycle dure 15 s.',
        fork:'Même prise et levée en Ultra, caméra allumée dans les deux cas. Chaque série compare la caméra initiale (8.0) à la caméra optimisée (8.1).',
        final:'Phase 0 et Ultra à stock identique en vues générale et cabine. Cinq parcours supplémentaires en Ultra. '+runs,
        origin:'Moteur d’origine (9e77418) puis Ultra sur le même PC, en vues générale et cabine. MSAA automatique d’origine et ×4 demandé en Ultra.',
        circuit:(route==='all'?runs:validation8.routes[route].name+'.')+
          (mode==='ultra'?' Mesure directe en Ultra.':' Chaque profil est comparé à Ultra dans la même scène.')
      }
      const samples=qualityProfiles.samples('4',lighting)
      const fallback=samples===4?'':' Ultra sur ce PC '+(samples?'en MSAA ×'+samples:'sans MSAA')+'.'
      protocol.textContent=needsCustom?'Choisis d’abord Personnalisé dans les options de ce PC.':preview[test]+fallback
    } else for(const leds of ledStates)
      for(const cab of [false,true]) for(const count of sizes) for(const {dock=false,list} of sets) {
        const ref=tasks.length
        for(const v of list) tasks.push({leds,cab,count,ref,dock,profile:'base',
          materials:film.materials,phase:film.light,models:film.models,...v})
      }
    const oneSeries=tasks,resolution=get('size').value
    tasks=[]
    for(const height of resolution==='both'?[1080,720]:[Number(resolution)])
      for(let repeat=1;repeat<=Number(get('repeat').value);repeat++){
        const start=tasks.length
        for(const item of oneSeries) tasks.push({...item,ref:start+item.ref,height,repeat})
      }
    const seconds=tasks.length*(duration+warmup)/1000
    progress.max=seconds
    const blocked=needsCustom || (!final && sets[0].list.length<2) || !lighting.supported
    get('start').disabled=blocked
    get('start').textContent=tasks.length===1?'Lancer la mesure':'Lancer les '+tasks.length+' mesures'
    const scenes=final?new Set(tasks.map(t=>t.route)).size:0
    const fixed=test==='fork'?'Ultra · 8.0 / 8.1':final?scenes+(scenes>1?' scènes':' scène'):
      profiles?'2 scènes':test==='aa'?film.name:'MSAA '+(film.samples?'×'+film.samples:'désactivé')
    get('estimate').textContent=needsCustom?'Aucun profil personnalisé enregistré':blocked?'Comparaison indisponible sur ce PC':
      fixed+' · '+Math.floor(seconds/60)+' min'+(seconds%60?' '+seconds%60+' s':'')+' hors chargement'
    if(get('report').hidden) status.textContent=''
  }
  for(const key of ['test','duration','stock','led','size','repeat','route','quality','quick-led','quick-size','quick-stock','quick-duo','quick-rain']) get(key).onchange=plan
  let frameId,child,rows=[],exportName,transitions,stopTransitions
  function cleanup() {
    cancelAnimationFrame(frameId)
    stopTransitions?.()
    stopTransitions=null
    child=null
    stage.replaceChildren()
    stage.hidden=progress.hidden=true
    get('config').hidden=false
    get('note').hidden=false
    get('close').textContent='Fermer · Échap'
  }
  function openBench() {
    if(front.hidden || screenId!=='choices' || lanRole || ui.open) return
    plan()
    ui.showModal()
  }
  openButton.onclick=openBench
  get('close').onclick=()=>ui.close()
  get('back').onclick=()=>{
    ui.scrollTop=0
    get('test').focus({preventScroll:true})
  }
  ui.onclose=cleanup
  window.addEventListener('keydown',e=>{
    if(benchLan.open) return
    if(ui.open) {
      e.stopImmediatePropagation()
      if(e.key==='Escape') { e.preventDefault();ui.close() }
    } else if(e.key==='F10' && !front.hidden && screenId==='choices') {
      e.preventDefault()
      openBench()
    }
  },true)
  function fail(message) {
    cleanup()
    rows=[]
    get('report').hidden=true
    status.textContent=message+' Relance le test.'
  }
  document.addEventListener('visibilitychange',()=>{
    if(child && document.hidden) fail('Mesure interrompue en arrière-plan.')
  })
  function describe(row) {
    return row[43] || row[33] || (row[1]+' · PBR '+row[24]+' · '+(row[25]==='5'?'Localisé':'Uniforme')+' · '+(row[30]==='6'?'GLB':'Origine'))
  }
  const {phases,counters}=transitions177
  const phaseKeys=Object.keys(phases)
  const firstCounts={...counters,buffers:'Tampons créés',vaos:'VAO créés'}
  const resources={programs:'Programmes créés',textures:'Textures créées',...firstCounts,calls:'Appels',triangles:'Triangles'}
  const ms=n=>n.toLocaleString('fr-FR',{maximumFractionDigits:2})
  const dominant=frame=>phaseKeys.reduce((a,b)=>frame[b]>frame[a]?b:a)
  function diagnose(row,open=false) {
    const {initial,peak}=row,key=dominant(peak)
    const section=get('diagnostic')
    get('diagnostic-title').textContent=row.action+' · Pic à '+ms(row.worstAt)+' s · '+
      'Principal poste JS · '+phases[key]+' '+ms(peak[key])+' ms'
    const timing=get('diagnostic-time'),work=get('diagnostic-work')
    function line(parent,label,a,b,highlight=false) {
      const line=document.createElement('div')
      if(highlight) line.className='bench-highlight'
      for(const value of [label,a,b]) {
        const span=document.createElement('span')
        span.textContent=typeof value==='number'?ms(value):value
        line.append(span)
      }
      parent.append(line)
    }
    timing.replaceChildren()
    work.replaceChildren()
    line(timing,'Temps en ms','1ʳᵉ image','Pic')
    line(timing,'Durée de l’image',row.first,row.max,true)
    line(timing,'JS total',initial.cpu,peak.cpu)
    line(timing,'JS rendu',initial.draw,peak.draw)
    for(const k of phaseKeys) line(timing,phases[k],initial[k],peak[k],k===key)
    line(work,'Compteurs','1ʳᵉ image','Pic')
    line(work,'Image de l’action',1,peak.index,true)
    for(const [k,name] of Object.entries(resources)) line(work,name,initial[k],peak[k])
    if(open) {
      section.open=true
      get('diagnostic-title').focus({preventScroll:true})
      section.scrollIntoView({block:'start'})
    }
  }
  function results() {
    cleanup()
    const quick=!!transitions
    get('quick-head').hidden=get('quick-info').hidden=get('comparisons').hidden=get('diagnostic').hidden=get('back').hidden=!quick
    get('diagnostic').open=false
    get('info').hidden=quick
    const fork=test==='fork'
    get('fork-head').hidden=get('fork-info').hidden=!fork
    get('main-head').hidden=fork || quick
    const body=ui.querySelector('tbody')
    body.replaceChildren()
    if(quick) {
      for(const row of rows) {
        const tr=body.insertRow()
        const button=document.createElement('button')
        button.textContent=row.action
        button.setAttribute('aria-controls','bench-diagnostic')
        button.title='Comparer la première image et le pic'
        button.onclick=()=>diagnose(row,true)
        tr.insertCell().append(button)
        if(row.over50) tr.className='bench-slow'
        for(const v of [row.fps,row.p95,row.p99,row.max,row.first,row.over33,row.over50,row.over100,row.programs,row.textures])
          tr.insertCell().textContent=typeof v==='string'?v:ms(v)
      }
      // L'ouverture peut ralentir quelques images après le tout premier pas.
      for(const pair of ['porte','fourches']) {
        const [a,b]=rows.filter(row=>row.pair===pair)
        const key=pair==='porte'?'peakFirstSecond':'first'
        const delta=(b[key]-a[key]).toLocaleString('fr-FR',{maximumFractionDigits:2,signDisplay:'exceptZero'})
        get(pair+'-diff').textContent=ms(a[key])+' → '+ms(b[key])+' ms ('+delta+' ms)'
      }
      const worst=rows.reduce((a,b)=>a.max>=b.max?a:b)
      diagnose(worst)
      const total=key=>rows.reduce((sum,row)=>sum+row[key],0)
      const {task,prep}=transitions
      status.textContent='Ultra · '+task.height+'p · '+(task.rain?'Nuit pluvieuse':'Jour sec')+
        ' · '+ms(total('frames')/total('seconds'))+' FPS · Max. '+ms(worst.max)+' ms · '+total('over50')+
        ' au-delà de 50 ms · Préparation cour '+ms(prep.ms)+' ms'
      get('report').hidden=false
      body.closest('table').parentElement.scrollTo(0,0)
      status.scrollIntoView({block:'start'})
      get('export').focus({preventScroll:true})
      return
    }
    const percent=value=>value===''?'—':value.toLocaleString('fr-FR',{maximumFractionDigits:2,signDisplay:'exceptZero'})+' %'
    for(const row of rows) {
      const tr=body.insertRow()
      const cells=fork?[row.height+'p',row.repeat,row[0],row[26],row.camera,row[2],percent(row[22]),row[4],
        row.low,row.fork[0],percent(row.forkDelta[0]),row.fork[1],row.fork[2],row[6],row[8],row[27]||'—',percent(row[28])]:
        [row.height+'p',row.repeat,row[13],row[0],describe(row),row[44]||'—',row[34],row[26],row[20]?'×'+row[20]:'Sans',...row.slice(2,9),row[27]||'—',
        percent(row[28]),percent(row[23]),percent(row[22])]
      cells.forEach(v=>{
        tr.insertCell().textContent=typeof v==='string'?v:v.toLocaleString('fr-FR',{maximumFractionDigits:3})
      })
    }
    if(fork) {
      const low=rows.filter(row=>row.before).reduce((a,b)=>a[2]<b[2]?a:b)
      const fps=value=>value.toLocaleString('fr-FR',{maximumFractionDigits:2})
      status.textContent='Ultra · Moyenne la plus basse en 8.1 · '+low.height+'p · '+low[0]+' palettes · '+
        (low[26]==='Oui'?'Avec LED':'Sans LED')+' · '+fps(low.before)+' → '+fps(low[2])+' FPS ('+percent(low[22])+')'
      get('report').hidden=false
      return
    }
    const candidates=rows.filter(row=>row[43]==='Ultra')
    const worst=(candidates.length?candidates:rows).reduce((a,b)=>a[2]<b[2]?a:b)
    status.textContent=(rows.length===1?'1 mesure · FPS moyens ':rows.length+' mesures · FPS moyens les plus bas ')+(candidates.length?'en Ultra ':'')+
      worst[2].toLocaleString('fr-FR',{maximumFractionDigits:2})+' · '+worst.height+'p · '+worst[13]+' · '+
      worst[34]+' · '+worst[0]+' palettes · '+(worst[26]==='Oui'?'Avec LED':'Sans LED')
    get('report').hidden=false
  }
  function transitionTable({task,setupMs,prep,gpu}) {
    const columns=['Version','Révision','Largeur','Hauteur','Profil','Mode','MSAA','Palettes','Rampes LED','Météo','Chariots',
      'Scène','Vue','Caméra fourches','Début prévu s','Durée s','Images','FPS','Médiane ms','P95 ms','P99 ms','Max ms',
      'Instant du pic s','Première image ms','Max première seconde ms','Programmes première seconde','Textures première seconde',
      'Images > 33 ms','Images > 50 ms','Images > 100 ms','Programmes créés','Textures créées',
      'Appels','Triangles','Appels ombres','Appels rétros','Appels fourches','JS ms','JS max ms','GPU ms','Mesures GPU',
      'Chargement et hall ms','Préparation cour ms','Programmes préparation','Textures préparation','CPU','RAM Gio','GPU','Pilote','Système',
      'JS première image ms','Programmes première image','Textures première image','JS fourches première image ms',
      'Appels fourches première image','JS image du pic ms','Référence','Écart première image ms','Écart max première seconde ms',
      'N° image du pic dans l’action','Délai du pic dans l’action ms','Écart pic et première image ms','Écart JS pic et première image ms',
      'Tampons préparation','VAO préparation','Tampons créés','VAO créés']
    // Garder les 59 colonnes de 17.7.9 dans le même ordre. Les appels et
    // créations de la fiche du pic sont ceux d'une seule image, pas un cumul.
    const frameTimes={draw:'Rendu',...phases}
    for(const which of ['première image','au pic']) {
      columns.push('Principal poste JS '+which,...Object.values(frameTimes).map(name=>'JS '+name+' '+which+' ms'),
        ...Object.values(which==='au pic'?resources:firstCounts).map(name=>name+' '+which))
    }
    const frameValues=(frame,counts)=>[phases[dominant(frame)],...Object.keys(frameTimes).map(k=>frame[k]),
      ...Object.keys(counts).map(k=>frame[k])]
    const cells=rows.map(r=>[gameVersion,window.quaiLan?.revision||'',task.height*16/9,task.height,'Ultra','AgX',
      task.samples,task.count,task.leds?'Oui':'Non',task.rain?'Nuit pluvieuse':'Jour sec',task.duo?2:1,
      r.action,r.view,r.feed?'Oui':'Non',r.from,r.seconds,r.frames,r.fps,r.median,r.p95,r.p99,r.max,r.worstAt,
      r.first,r.peakFirstSecond,r.earlyPrograms,r.earlyTextures,r.over33,r.over50,r.over100,r.programs,r.textures,r.calls,r.triangles,r.shadows,r.rear,r.fork,
      r.cpu,r.peakCpu,r.gpu,r.samples,setupMs,prep.ms,prep.programs,prep.textures,
      hardware.cpu,hardware.ram,gpu,hardware.driver,hardware.system,
      r.firstCpu,r.firstPrograms,r.firstTextures,r.firstForkMs,r.firstForkCalls,r.cpuAtWorst,r.ref,r.deltaFirst,r.deltaPeak,
      r.peak.index,r.peak.offset,r.max-r.first,r.cpuAtWorst-r.firstCpu,
      prep.buffers,prep.vaos,r.buffers,r.vaos,...frameValues(r.initial,firstCounts),...frameValues(r.peak,resources)])
    return {columns,cells}
  }
  get('export').onclick=()=>{
    const columns=['Version','Révision','Largeur','Hauteur','Palettes','Mode','FPS','Médiane ms','P95 ms','P99 ms','Appels','Triangles','JS ms','Proches','Intermédiaires','Lointaines','Regroupées','Vue','Appels ombres','Appels rétros','Travées couvertes','Travées D couvertes','Contacts pieds','Contacts pneus','MSAA','Durée s','Écart FPS %','Écart JS %','Matériaux','Éclairage','Rampes LED','GPU ms','Écart GPU %','Mesures GPU','Modèles','Écart appels %','Écart triangles %','Effet','Scène','Occlusion','Pas volumétriques','Poussières','Impacts','Brume quais','Ombres gyrophares','Usure protections','Gyrophare actif',
      'Profil','Référence','MSAA demandé','Graphismes','Éclairage immersif','Ombres dynamiques','Contacts détaillés','Halos','Écart P95 %','Écart P99 %',
      'Passage','Révision moteur','Images','Images > 20 ms','Images > 33,33 ms','FPS du 1 % le plus lent','Préparation ms',
      'Chariots','Caméra fourches','Coupure E03','CPU','RAM Gio','GPU','Pilote','Système','Ouverture du menu ms',
      'Rendu fourches','Appels fourches','Triangles fourches','JS fourches ms',
      'Écart appels fourches %','Écart triangles fourches %','Écart JS fourches %','Images > 20 ms %']
    function csvCell(v){
      if(typeof v==='number') return String(+v.toFixed(3)).replace('.',',')
      const value=String(v??'').replace(/[\r\n]/g,' ')
      const text=/^\s*[=+@-]/.test(value)?"'"+value:value
      return /[;"]/.test(text)?'"'+text.replaceAll('"','""')+'"':text
    }
    const table=transitions?transitionTable(transitions):{columns,cells:rows.map(row=>[gameVersion,window.quaiLan?.revision||'',row.height*16/9,row.height,...row,
      row.repeat,...row.diagnostics,hardware.cpu,hardware.ram,row.gpu,hardware.driver,hardware.system,hardware.launch,
      row.camera,...row.fork,...row.forkDelta,row.slowShare])}
    const lines=table.cells.map(row=>row.map(csvCell).join(';'))
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob(['\uFEFF'+[table.columns.join(';'),...lines].join('\r\n')],{type:'text/csv;charset=utf-8'}))
    a.download=exportName
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  get('start').onclick=()=>{
    if(child) return
    plan()
    if(get('start').disabled) return
    const size=get('size').value==='both'?'1080p-720p':get('size').value+'p'
    const tag=({yard:'Cour',fork:'Fourches',final:'Bilan',origin:'Phase0-Ultra',circuit:'Parcours-'+get('route').value+'-'+get('quality').value,profiles:'Profils','profiles-custom':'Quatre-Profils',custom:'Personnalise',models:'Modeles',light:'Eclairage',materials:'Materiaux',aa:'MSAA',tone:'Filmique',suite:'Serie',ao:'Occlusion'})[test]||test
    exportName='Quai-07-Benchmark-'+tag+(test==='yard' || ['siteDay','siteRain'].includes(get('route').value) && test==='circuit'?'-17.7-':'-8.1-')+size+'-'+duration/1000+'s-'+get('stock').value+'-LED-'+get('led').value+(get('repeat').value==='3'?'-x3':'')+'.csv'
    transitions=null
    if(test==='transitions'){
      const {height,rain,duo,count,leds}=tasks[0]
      exportName='Quai-07-Benchmark-Transitions-17.7.10-'+height+'p-45s-'+count+'-LED-'+(leds?'on':'off')+
        (rain?'-Nuit':'-Jour')+(duo?'-Duo':'')+'.csv'
    }
    rows=[]
    ui.scrollTop=0
    get('config').hidden=get('note').hidden=get('report').hidden=true
    progress.value=0
    stage.hidden=progress.hidden=false
    get('close').textContent='Annuler · Échap'
    status.textContent='Préparation du dépôt…'
    const frame=document.createElement('iframe')
    frame.inert=true
    frame.title='Entrepôt de référence'
    child=frame
    let preparation=performance.now()
    const source=task=>task.original?'phase0/index.html?benchmark':'?benchmark'
    frame.onload=async()=>{
      if(child!==frame) return
      try {
        const first=tasks[rows.length]
        const engine=frame.contentWindow.essaiReflets
        if(!engine) return fail('Moteur '+(first.original?'de référence 9e77418':'Ultra')+' indisponible.')
        const available=await engine.ready
        if(child!==frame) return
        if(!available && tasks.some(v=>v.models==='6'))
          return fail('Les modèles GLB sont indisponibles.')
        engine.prepare(first.height)
        const gpu=engine.gpuName()
        if(first.transitions) {
          engine.stage(first,true)
          if(!engine.glb || !engine.enhanced || !engine.local) return fail('Profil Ultra indisponible.')
          const setupMs=performance.now()-preparation
          status.textContent='Préparation de la cour · Ultra…'
          const {sample,prep,stop}=await engine.beginTransitions()
          if(child!==frame) return stop()
          stopTransitions=stop
          transitions={task:first,setupMs,prep,gpu}
          let previous
          function tickTransition(now) {
            if(child!==frame) return
            try {
              const event=sample(now)
              if(event.rows) {
                rows=event.rows
                return results()
              }
              const second=Math.floor(event.elapsed)
              if(second!==progress.value || previous!==event.action) {
                previous=event.action
                progress.value=second
                status.textContent='Ultra · '+first.height+'p · '+event.step+' / '+event.total+' · '+event.action+' · '+(progress.max-second)+' s'
              }
              frameId=requestAnimationFrame(tickTransition)
            } catch(error) {fail(error.message)}
          }
          frameId=requestAnimationFrame(tickTransition)
          return
        }
        function next() {
          const index=rows.length
          if(index===tasks.length) return results()
          const task=tasks[index]
          const {count,mode,samples,materials,phase,models,leds,ref,profile,dock,original,route,solo}=task
          if(task.height!==first.height || !!original!==!!first.original) {
            status.textContent='Préparation · '+(original?'Phase 0':'Rendu actuel')+' · '+task.height+'p'
            frame.src=source(task)
            return
          }
          const settings=profile.settings
          const title=original?'Phase 0':settings?qualityProfiles.labels[profile.id]:''
          const hdr=!settings || settings.detailed && settings.immersive
          const label=original?'Actuel':hdr?film.names[mode]:'Sans HDR'
          const fx=settings?(hdr?settings.fx:phase7.base):phase7.preset(profile)
          const camera=route==='lift'?(task.legacyFork?'8.0 · Initiale':'8.1 · Optimisée'):''
          const effect=test==='yard'?(route==='siteDay'?'Jour sec':'Nuit pluvieuse'):test==='fork'?camera:title || (['models','light','materials','tone','aa'].includes(test)?'':phase7.labels[profile])
          const {name:location,view}=labelScene(task)
          engine.stage(task,ref===index)
          if(!original){
            if(engine.glb!==(models==='6')) return fail('Modèles 3D indisponibles.')
            if((materials==='4')!==engine.enhanced) return fail('Textures PBR indisponibles.')
            if(engine.local!==(phase==='5')) return fail('Sondes HDR indisponibles.')
          }
          const setupMs=performance.now()-preparation
          const r={times:[],calls:[],triangles:[],cpu:[],gpu:[]}
          let start,second=-1
          function tick(now) {
            if(child!==frame) return
            try {
              start??=now
              const warm=now-start<warmup
              if(warm) {engine.animate((now-start)/1000);engine.warm()}
              const elapsed=warm?now-start:engine.sample(r,now)
              const total=warm?elapsed:warmup+elapsed
              if(Math.floor(total/1000)!==second) {
                second=Math.floor(total/1000)
                progress.value=index*(duration+warmup)/1000+second
                status.textContent=(index+1)+'/'+tasks.length+' · '+view+' · '+count+' palettes · '+
                  (effect || label+' · PBR '+materials+' · Éclairage '+phase+' · Modèles '+models+' · MSAA '+samples)+
                  ' · '+location+' · '+task.height+'p · Passage '+task.repeat+' · '+(leds?'Avec LED':'Sans LED')+' · '+
                  (warm?'Chauffe':'Mesure')+' · '+Math.max(0,Math.ceil(((warm?warmup:duration)-elapsed)/1000))+' s'
              }
              if(!warm && elapsed>=duration) {
                const row=[count,label,...engine.summary(r),duration/1000]
                const reference=ref===index?row:rows[ref]
                const delta=col=>solo?'':reference[col]?100*(row[col]/reference[col]-1):0
                row.push(delta(2),delta(8),materials,phase,leds?'Oui':'Non',r.gpuMedian)
                row.push(r.gpuMedian && reference[27]?delta(27):'',r.gpu.length,models,delta(6),delta(7))
                const flag=value=>value?'Oui':'Non'
                const shadows=settings?.shadows??true
                row.push(effect,location,fx.ao==='off'?'Sans':fx.ao.toUpperCase(),hdr?fx.steps:0,
                  ...[fx.dust,fx.impacts,fx.docks,fx.beacons && shadows,fx.wear].map(flag),
                  ['lift','deposit'].includes(route)?'Pendant le transport':flag(dock || route==='duo'))
                const baseline=solo?'':ref===index?(effect || describe(row)+' · MSAA '+row[20]):reference[44]
                row.push(title,baseline,original?'auto':hdr?(settings?.aa??samples):'WebGL',
                  settings?.detailed===false?'Classique':'PBR',flag(hdr),flag(shadows),flag(!original && (settings?.contact??true)),
                  hdr?Number(settings?.glow??1):0,delta(4),delta(5))
                // summary() a déjà trié les temps d’image pour les centiles.
                const slow=r.times.slice(-Math.ceil(r.times.length/100))
                row.camera=camera
                if(test==='fork' && !task.legacyFork) row.before=reference[2]
                row.fork=r.fork || ['','','']
                row.forkDelta=row.fork.map((v,i)=>test==='fork' && reference.fork[i]>0?100*(v/reference.fork[i]-1):'')
                row.low=1000*slow.length/slow.reduce((total,t)=>total+t,0)
                const over20=r.times.filter(v=>v>20).length
                row.slowShare=100*over20/r.times.length
                row.height=task.height
                row.repeat=task.repeat
                row.gpu=gpu
                row.diagnostics=[original?'9e77418':window.quaiLan?.revision||'',r.times.length,
                  over20,r.times.filter(v=>v>1000/30).length,row.low,setupMs,route==='duo'?2:1,flag(route==='lift'),flag(route==='outage')]
                rows.push(row)
                preparation=performance.now()
                return next()
              }
              frameId=requestAnimationFrame(tick)
            } catch(error) { fail(error.message) }
          }
          frameId=requestAnimationFrame(tick)
        }
        next()
      } catch(error) { if(child===frame) fail(error.message) }
    }
    frame.src=source(tasks[0])
    stage.append(frame)
  }
} else window.essaiReflets=essaiReflets
