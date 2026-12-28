// Instrumentation de l'essai 6. Aucune préférence ni sauvegarde modifiée.
const essaiReflets=(()=>{
  let run=null
  const panel=document.createElement('output')
  panel.hidden=true
  panel.style.cssText='position:fixed;bottom:8%;left:50%;transform:translateX(-50%);z-index:9999;background:#071821ed;color:white;font:14px/1.5 monospace;padding:8px 14px;border:1px solid #ffc060;border-radius:6px;pointer-events:none;white-space:pre;text-align:center'
  document.body.append(panel)
  function show(message) {
    panel.hidden=false
    panel.textContent='Modèles '+film.models+' (F4) · Éclairage '+film.light+' (F5) · Matériaux '+film.materials+' (F6) · '+film.name+' · F7 comparer · F8 choisir · F9 mesurer / fermer\n'+message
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
  function prepare(height,leds) {
    if(!benchmarkScene || !lighting.supported) throw Error('Éclairage immersif indisponible sur ce PC.')
    careerMode=false
    reset()
    gl=renderer.getContext()
    timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
    for(const group of upgradedPart.lighting) group.visible=leds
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
  function stage(n,first,cab,mode,samples,materials,phase,models) {
    wide=cab?driverView:1
    x=cab?bays[2].x:0
    z=cab?bays[2].z+5:warehouseSouth()-3
    film.test(mode,samples,materials,phase,models)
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
    if(!lighting.enabled || pallets.filter(p=>p.active && p.model.visible).length!==n)
      throw Error('La scène de référence est incomplète.')
  }
  function summary(r) {
    discardQuery()
    r.gpuMedian=r.gpu.length?median(r.gpu):''
    return [(1000*r.times.length/(r.last-r.start)),median(r.times),median(r.times,.95),
      median(r.times,.99),median(r.calls),median(r.triangles),median(r.cpu),...stockCounts,groupedStock,wide===driverView?"Cabine":"Générale",secondaryStats.shadows,secondaryStats.rear,...shadowCoverage(),...contactBatch.counts(),film.samples]
  }
  return {get measuring(){return !!run},measure,stop,prepare,stage,sample,summary,warm:()=>draw(),get enhanced(){return graphics.enhanced},get local(){return indirect.enabled},
    get ready(){return workshop?.ready},get glb(){return !!workshop?.active}}
})()

const benchmarkScene=window!==window.top && location.search==='?benchmark'
if(!benchmarkScene) {
  const ui=document.querySelector('#bench')
  const get=id=>document.getElementById('bench-'+id)
  const openButton=document.getElementById('open-bench')
  const stage=get('stage'),status=get('status'),progress=get('progress')
  const sizes=[2,72,144],warmup=5000
  let duration,variants
  function plan() {
    const type=get('test').value,msaa=type==='aa'
    get('protocol').textContent={
      models:'Les modèles d’origine et les modèles GLB utilisent AgX, les matériaux enrichis, l’éclairage localisé et le même MSAA.',
      light:'Uniforme et Localisé utilisent AgX, les matériaux enrichis et le même MSAA.',
      materials:'Standard et Enrichis utilisent AgX, l’éclairage uniforme et le même MSAA.',
      tone:'Actuel, ACES et AgX utilisent les mêmes matériaux, le même éclairage et le même MSAA.',
      aa:'Le test commence sans anticrénelage puis applique chaque niveau MSAA disponible à ton rendu.'
    }[type]
    const agx={mode:film.names.indexOf('AgX'),samples:film.samples}
    variants=type==='models'?['5','6'].map(models=>({...agx,phase:'5',materials:'4',models})):
      type==='light'?['4','5'].map(phase=>({...agx,phase,materials:'4',models:'5'})):
      type==='materials'?['3','4'].map(materials=>({...agx,phase:'4',materials,models:'5'})):
      msaa?lighting.levels.map(samples=>({samples,mode:film.names.indexOf(film.name)})):
      film.names.map((name,mode)=>({mode,samples:film.samples}))
    duration=Number(get('duration').value)*1000
    const count=variants.length*6
    progress.max=count*(warmup+duration)/1000
    get('start').disabled=variants.length<2
    get('start').textContent='Lancer les '+count+' mesures'
    const fixed=msaa?film.name:'MSAA '+(film.samples?'×'+film.samples:'désactivé')
    status.textContent=variants.length<2?'Ce PC ne propose pas de MSAA HDR.':
      fixed+' · '+Math.floor(progress.max/60)+' min '+progress.max%60+' s · Garde la fenêtre au premier plan. Échap pour annuler.'
  }
  for(const key of ['test','duration']) get(key).onchange=plan
  let frameId,child,rows=[],height
  function cleanup() {
    cancelAnimationFrame(frameId)
    child=null
    stage.replaceChildren()
    stage.hidden=progress.hidden=true
    get('config').hidden=false
    get('note').hidden=!get('report').hidden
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
    status.textContent=message+' Relance le test.'
  }
  document.addEventListener('visibilitychange',()=>{
    if(child && document.hidden) fail('Mesure interrompue en arrière-plan.')
  })
  const describe=row=>row[1]+' · PBR '+row[24]+' · '+(row[25]==='5'?'Localisé':'Uniforme')+' · '+(row[30]==='6'?'GLB':'Origine')
  function results() {
    cleanup()
    const body=ui.querySelector('tbody')
    body.replaceChildren()
    for(const row of rows) {
      const tr=body.insertRow()
      const cells=[row[13],row[0],describe(row),row[20]?'×'+row[20]:'Sans',...row.slice(2,9),row[27]||'—']
      cells.forEach((v,i)=>{
        tr.insertCell().textContent=typeof v==='string'?v:v.toLocaleString('fr-FR',{maximumFractionDigits:2})
      })
    }
    const percent=value=>value.toLocaleString('fr-FR',{maximumFractionDigits:1,signDisplay:'exceptZero'})+' %'
    const last=rows.slice(-variants.length)
    status.textContent='Cabine · 144 palettes · Écarts par rapport à '+describe(last[0])+' (MSAA '+last[0][20]+') · '+
      last.slice(1).map(row=>describe(row)+' (MSAA '+row[20]+') · FPS '+percent(row[22])+' · JS '+percent(row[23])+
        (row[28]===''?'':' · GPU '+percent(row[28]))+
        (row[30]===last[0][30]?'':' · Appels '+percent(row[31])+' · Triangles '+percent(row[32]))).join(' · ')
    get('note').hidden=true
    get('report').hidden=false
  }
  get('export').onclick=()=>{
    const columns=['Version','Révision','Largeur','Hauteur','Palettes','Mode','FPS','Médiane ms','P95 ms','P99 ms','Appels','Triangles','JS ms','Proches','Intermédiaires','Lointaines','Regroupées','Vue','Appels ombres','Appels rétros','Travées couvertes','Travées D couvertes','Contacts pieds','Contacts pneus','MSAA','Durée s','Écart FPS %','Écart JS %','Matériaux','Éclairage','Rampes LED','GPU ms','Écart GPU %','Mesures GPU','Modèles','Écart appels %','Écart triangles %']
    const lines=rows.map(row=>[gameVersion,window.quaiLan?.revision||'',height*16/9,height,...row].map(v=>
      typeof v==='number'?String(+v.toFixed(3)).replace('.',','):v).join(';'))
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob(['\uFEFF'+[columns.join(';'),...lines].join('\r\n')],{type:'text/csv;charset=utf-8'}))
    const type=rows[0][30]!==rows[1][30]?'Modeles':rows[0][25]!==rows[1][25]?'Eclairage':rows[0][24]!==rows[1][24]?'Materiaux':rows[0][1]===rows[1][1]?'MSAA':'Filmique'
    a.download='Quai-07-Benchmark-'+type+'-6-'+height+'p-'+rows[0][21]+'s.csv'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  get('start').onclick=()=>{
    if(child) return
    plan()
    height=Number(get('size').value)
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
        const leds=get('led').checked
        const available=await engine.ready
        if(child!==frame) return
        if(!available && variants.some(v=>(v.models??film.models)==='6'))
          return fail('Les modèles GLB sont indisponibles.')
        engine.prepare(height,leds)
        function next() {
          const index=rows.length
          const group=Math.floor(index/variants.length),step=index%variants.length
          if(group===6) return results()
          const cab=group>=3,count=sizes[group%3]
          const {mode,samples,materials=film.materials,phase=film.light,models=film.models}=variants[step],label=film.names[mode]
          engine.stage(count,step===0,cab,mode,samples,materials,phase,models)
          if(engine.glb!==(models==='6')) return fail('Modèles 3D indisponibles.')
          if(materials==='4' && !engine.enhanced) return fail('Textures PBR indisponibles.')
          if(engine.local!==(phase==='5')) return fail('Sondes HDR indisponibles.')
          const r={times:[],calls:[],triangles:[],cpu:[],gpu:[]}
          let start,second=-1
          function tick(now) {
            if(child!==frame) return
            try {
              start??=now
              const warm=now-start<warmup
              if(warm) engine.warm()
              const elapsed=warm?now-start:engine.sample(r,now)
              const total=warm?elapsed:warmup+elapsed
              if(Math.floor(total/1000)!==second) {
                second=Math.floor(total/1000)
                progress.value=index*(duration+warmup)/1000+second
                status.textContent=(index+1)+'/'+(6*variants.length)+' · '+(cab?'Cabine':'Générale')+' · '+count+' palettes · '+label+' · PBR '+materials+' · Éclairage '+phase+' · Modèles '+models+' · MSAA '+samples+' · '+
                  (warm?'Chauffe':'Mesure')+' · '+Math.max(0,Math.ceil(((warm?warmup:duration)-elapsed)/1000))+' s'
              }
              if(!warm && elapsed>=duration) {
                const row=[count,label,...engine.summary(r),duration/1000]
                const reference=step?rows[index-step]:row
                const delta=col=>reference[col]?100*(row[col]/reference[col]-1):0
                row.push(delta(2),delta(8),materials,phase,leds?'Oui':'Non',r.gpuMedian)
                row.push(r.gpuMedian && reference[27]?delta(27):'',r.gpu.length,models,delta(6),delta(7))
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
