// Instrumentation de l’essai 7.2. Aucune préférence ni sauvegarde modifiée.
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
    return true
  }
  function sample(r,now) {
    const stats=renderer.info,auto=stats.autoReset
    stats.autoReset=false
    stats.reset()
    const timing=gpuSample(r)
    const begin=performance.now()
    if(benchmarkScene) {
      // Ne pas rejouer en double les salves de la chauffe quand l’horloge revient à zéro.
      if(r.start===undefined) particles.reset()
      animate((now-(r.start??now))/1000)
    }
    try {draw()} finally {
      r.cpu.push(performance.now()-begin)
      if(timing) gl.endQuery(timer.TIME_ELAPSED_EXT)
      stats.autoReset=auto
    }
    r.calls.push(stats.render.calls)
    r.triangles.push(stats.render.triangles)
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
  let atDock=false
  function animate(seconds) {
    if(!benchmarkScene) return
    if(atDock) beacon.rotation.y=(seconds*2*Math.PI/1.2)%(2*Math.PI)
    if(lightingOption.checked) particles.demo(seconds,film.fx)
  }
  function stage({count:n,cab,mode,samples,materials,phase,models,profile,dock,leds},first) {
    atDock=dock
    wide=cab?driverView:1
    x=cab?(dock?aisleX:bays[2].x):0
    z=cab?(dock?north+5.25:bays[2].z+5):warehouseSouth()-3
    for(const group of upgradedPart.lighting) group.visible=leds
    beacon.rotation.y=0
    film.test(mode,samples,materials,phase,models,profile)
    particles.reset()
    animate(0)
    if(first) {
      while(pallets.length<n) addPallet()
      pallets.forEach((p,i)=>{
        recycle(p)
        if(i>=n) return
        const bay=bays[Math.floor(i/6)]
        Object.assign(p,{active:true,x:bay.x+(i%2?.84:-.84),z:bay.z,
          tier:Math.floor(i/2)%3,a:.02,bay,stored:true})
        assignShipment(p,shipment(p.id,p.mass,false))
      })
      update()
    }
    draw()
    if(lighting.enabled!==lightingOption.checked || pallets.filter(p=>p.active && p.model.visible).length!==n)
      throw Error('La scène de référence est incomplète.')
  }
  function summary(r) {
    discardQuery()
    r.gpuMedian=r.gpu.length?median(r.gpu):''
    return [(1000*r.times.length/(r.last-r.start)),median(r.times),median(r.times,.95),
      median(r.times,.99),median(r.calls),median(r.triangles),median(r.cpu),...stockCounts,groupedStock,wide===driverView?"Cabine":"Générale",secondaryStats.shadows,secondaryStats.rear,...shadowCoverage(),...contactBatch.counts(),lighting.enabled?film.samples:gl.getParameter(gl.SAMPLES)]
  }
  return {get measuring(){return !!run},measure,stop,prepare,stage,sample,summary,animate,get beacon(){return atDock},warm:()=>draw(),get enhanced(){return graphics.enhanced},get local(){return indirect.enabled},
    get ready(){return workshop?.ready},get glb(){return !!workshop?.active}}
})()

const benchmarkScene=window!==window.top && location.search==='?benchmark'
if(!benchmarkScene) {
  const ui=document.querySelector('#bench')
  const get=id=>document.getElementById('bench-'+id)
  const openButton=document.getElementById('open-bench')
  const stage=get('stage'),status=get('status'),progress=get('progress')
  const warmup=5000
  let duration,tasks,test
  // Une référence par scène, stock, caméra et état des rampes. Chaque effet
  // de la série est mesuré isolément, jamais par rapport au précédent.
  function plan() {
    test=get('test').value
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
    const needsCustom=profiles?.includes('custom') && !custom
    if(profiles) {
      // Même état graphique qu'en conduite. À chaque changement de vue,
      // de stock, de scène ou de rampes, remesurer Ultra en premier.
      const list=profiles.map(id=>profileBenchmark(id,custom))
      sets.push({list},{list,dock:true})
    } else if(previous[test]) sets.push({list:previous[test]})
    else if(test==='suite') {
      sets.push({list:variants(['ssao','gtao','dust','impacts','steps','wear','all'])},
        {dock:true,list:variants(['docks','beacons','all'])})
    } else sets.push({dock:['beacons','docks','all'].includes(test),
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
    } else protocol.textContent=notes[test]+(previous[test]?' Effets avancés coupés.':' AgX · Enrichis · Localisé · GLB.')
    const lights=get('led').value
    const sizes=get('stock').value==='144'?[144]:[2,72,144]
    tasks=[]
    for(const leds of lights==='both'?[false,true]:[lights==='on'])
      for(const cab of [false,true]) for(const count of sizes) for(const {dock=false,list} of sets) {
        const ref=tasks.length
        for(const v of list) tasks.push({leds,cab,count,ref,dock,profile:'base',
          materials:film.materials,phase:film.light,models:film.models,...v})
      }
    const seconds=tasks.length*(duration+warmup)/1000
    progress.max=seconds
    const blocked=needsCustom || sets[0].list.length<2 || !lighting.supported
    get('start').disabled=blocked
    get('start').textContent='Lancer les '+tasks.length+' mesures'
    const fixed=profiles?'2 scènes':test==='aa'?film.name:'MSAA '+(film.samples?'×'+film.samples:'désactivé')
    get('estimate').textContent=needsCustom?'Aucun profil personnalisé enregistré':blocked?'Comparaison indisponible sur ce PC':
      fixed+' · '+Math.floor(seconds/60)+' min'+(seconds%60?' '+seconds%60+' s':'')+' hors chargement'
    if(get('report').hidden) status.textContent=''
  }
  for(const key of ['test','duration','stock','led']) get(key).onchange=plan
  let frameId,child,rows=[],height,exportName
  function cleanup() {
    cancelAnimationFrame(frameId)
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
  ui.onclose=cleanup
  window.addEventListener('keydown',e=>{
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
  function results() {
    cleanup()
    const body=ui.querySelector('tbody')
    body.replaceChildren()
    const percent=value=>value===''?'—':value.toLocaleString('fr-FR',{maximumFractionDigits:2,signDisplay:'exceptZero'})+' %'
    for(const row of rows) {
      const tr=body.insertRow()
      const cells=[row[13],row[0],describe(row),row[34],row[26],row[20]?'×'+row[20]:'Sans',...row.slice(2,9),row[27]||'—',
        percent(row[28]),percent(row[23]),percent(row[22])]
      cells.forEach(v=>{
        tr.insertCell().textContent=typeof v==='string'?v:v.toLocaleString('fr-FR',{maximumFractionDigits:3})
      })
    }
    const last=rows.at(-1)
    status.textContent=rows.length+' mesures · Cabine · 144 palettes · '+describe(last)+' · FPS '+percent(last[22])+
      ' · JS '+percent(last[23])+' · GPU '+percent(last[28])
    get('report').hidden=false
  }
  get('export').onclick=()=>{
    const columns=['Version','Révision','Largeur','Hauteur','Palettes','Mode','FPS','Médiane ms','P95 ms','P99 ms','Appels','Triangles','JS ms','Proches','Intermédiaires','Lointaines','Regroupées','Vue','Appels ombres','Appels rétros','Travées couvertes','Travées D couvertes','Contacts pieds','Contacts pneus','MSAA','Durée s','Écart FPS %','Écart JS %','Matériaux','Éclairage','Rampes LED','GPU ms','Écart GPU %','Mesures GPU','Modèles','Écart appels %','Écart triangles %','Effet','Scène','Occlusion','Pas volumétriques','Poussières','Impacts','Brume quais','Ombres gyrophares','Usure protections','Gyrophare actif',
      'Profil','Référence','MSAA demandé','Graphismes','Éclairage immersif','Ombres dynamiques','Contacts détaillés','Halos','Écart P95 %','Écart P99 %']
    const lines=rows.map(row=>[gameVersion,window.quaiLan?.revision||'',height*16/9,height,...row].map(v=>
      typeof v==='number'?String(+v.toFixed(3)).replace('.',','):v).join(';'))
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob(['\uFEFF'+[columns.join(';'),...lines].join('\r\n')],{type:'text/csv;charset=utf-8'}))
    a.download=exportName
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  get('start').onclick=()=>{
    if(child) return
    plan()
    if(get('start').disabled) return
    height=Number(get('size').value)
    const tag=({profiles:'Profils','profiles-custom':'Quatre-Profils',custom:'Personnalise',models:'Modeles',light:'Eclairage',materials:'Materiaux',aa:'MSAA',tone:'Filmique',suite:'Serie',ao:'Occlusion'})[test]||test
    exportName='Quai-07-Benchmark-'+tag+'-7.2-'+height+'p-'+duration/1000+'s-'+get('stock').value+'-LED-'+get('led').value+'.csv'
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
    frame.onload=async()=>{
      if(child!==frame) return
      try {
        const engine=frame.contentWindow.essaiReflets
        const available=await engine.ready
        if(child!==frame) return
        if(!available && tasks.some(v=>v.models==='6'))
          return fail('Les modèles GLB sont indisponibles.')
        engine.prepare(height)
        function next() {
          const index=rows.length
          if(index===tasks.length) return results()
          const task=tasks[index]
          const {cab,count,mode,samples,materials,phase,models,leds,ref,profile,dock}=task
          const settings=profile.settings
          const title=settings?qualityProfiles.labels[profile.id]:''
          const hdr=!settings || settings.detailed && settings.immersive
          const label=hdr?film.names[mode]:'Sans HDR'
          const fx=settings?(hdr?settings.fx:phase7.base):phase7.preset(profile)
          const effect=title || (['models','light','materials','tone','aa'].includes(test)?'':phase7.labels[profile])
          const location=dock?'Quai · gyrophare':'Stock'
          engine.stage(task,ref===index)
          if(engine.glb!==(models==='6')) return fail('Modèles 3D indisponibles.')
          if((materials==='4')!==engine.enhanced) return fail('Textures PBR indisponibles.')
          if(engine.local!==(phase==='5')) return fail('Sondes HDR indisponibles.')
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
                status.textContent=(index+1)+'/'+tasks.length+' · '+(cab?'Cabine':'Générale')+' · '+count+' palettes · '+
                  (effect || label+' · PBR '+materials+' · Éclairage '+phase+' · Modèles '+models+' · MSAA '+samples)+
                  ' · '+location+' · '+(leds?'Avec LED':'Sans LED')+' · '+
                  (warm?'Chauffe':'Mesure')+' · '+Math.max(0,Math.ceil(((warm?warmup:duration)-elapsed)/1000))+' s'
              }
              if(!warm && elapsed>=duration) {
                const row=[count,label,...engine.summary(r),duration/1000]
                const reference=ref===index?row:rows[ref]
                const delta=col=>reference[col]?100*(row[col]/reference[col]-1):0
                row.push(delta(2),delta(8),materials,phase,leds?'Oui':'Non',r.gpuMedian)
                row.push(r.gpuMedian && reference[27]?delta(27):'',r.gpu.length,models,delta(6),delta(7))
                const flag=value=>value?'Oui':'Non'
                const shadows=settings?.shadows??true
                row.push(effect,location,fx.ao==='off'?'Sans':fx.ao.toUpperCase(),hdr?fx.steps:0,
                  ...[fx.dust,fx.impacts,fx.docks,fx.beacons && shadows,fx.wear,dock].map(flag))
                const baseline=ref===index?(effect || describe(row)+' · MSAA '+row[20]):reference[44]
                row.push(title,baseline,hdr?(settings?.aa??samples):'WebGL',
                  settings?.detailed===false?'Classique':'PBR',flag(hdr),flag(shadows),flag(settings?.contact??true),
                  hdr?Number(settings?.glow??1):0,delta(4),delta(5))
                rows.push(row)
                return next()
              }
              frameId=requestAnimationFrame(tick)
            } catch(error) { fail(error.message) }
          }
          frameId=requestAnimationFrame(tick)
        }
        next()
      } catch(error) { fail(error.message) }
    }
    frame.src='?benchmark'
    stage.append(frame)
  }
} else window.essaiReflets=essaiReflets
