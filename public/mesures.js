// Instrumentation de l'essai 2.0. Aucune préférence ni sauvegarde modifiée.
const essaiReflets=(()=>{
  let contacts=true,run=null
  const panel=document.createElement('output')
  panel.hidden=true
  panel.style.cssText='position:fixed;bottom:8%;left:50%;transform:translateX(-50%);z-index:9999;background:#071821ed;color:white;font:14px/1.5 monospace;padding:8px 14px;border:1px solid #ffc060;border-radius:6px;pointer-events:none;white-space:pre;text-align:center'
  document.body.append(panel)
  function show(message) {
    panel.hidden=false
    panel.textContent='Essai 2.0 · '+(contacts?'Ombres et contacts 2.0':'Ombres et contacts 1.4')+' · F8 basculer · F9 mesurer / fermer\n'+message
  }
  function stop() {
    delete panel.dataset.result
    run=null
    panel.hidden=true
  }
  window.addEventListener('keydown',e=>{
    if(!['F8','F9'].includes(e.key) || e.repeat || !front.hidden) return
    e.preventDefault()
    if(run || (e.key==='F9' && panel.dataset.result)) {
      delete panel.dataset.result
      return stop()
    }
    delete panel.dataset.result
    if(!lighting.enabled || menu.open || tablet.open) {
      panel.dataset.result='1'
      return show('Reprendre la conduite avec Éclairage immersif activé.')
    }
    if(e.key==='F8') {
      contacts=!contacts
      dirty=true
      show('F9 pour lancer une mesure de 60 s')
    } else {
      run={times:[],calls:[],triangles:[],cpu:[],view:wide,width:canvas.width,height:canvas.height}
      show('Préparation…')
    }
  })
  function median(values,q=.5) {
    values.sort((a,b)=>a-b)
    return values[Math.ceil(values.length*q)-1]
  }
  function sample(r,now) {
    const stats=renderer.info,auto=stats.autoReset
    stats.autoReset=false
    stats.reset()
    const begin=performance.now()
    try {draw()} finally {stats.autoReset=auto}
    r.cpu.push(performance.now()-begin)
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
  function stage(n,optimized,cab) {
    wide=cab?driverView:1
    x=cab?bays[2].x:0
    z=cab?bays[2].z+5:warehouseSouth()-3
    contacts=optimized
    if(!optimized) {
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
    return [(1000*r.times.length/(r.last-r.start)),median(r.times),median(r.times,.95),
      median(r.times,.99),median(r.calls),median(r.triangles),median(r.cpu),...stockCounts,groupedStock,wide===driverView?"Cabine":"Générale",secondaryStats.shadows,secondaryStats.rear,...shadowCoverage(),...contactBatch.counts()]
  }
  return {get contacts(){return contacts},measure,stop,prepare,stage,sample,summary,warm:()=>draw()}
})()

const benchmarkScene=window!==window.top && location.search==='?benchmark'
if(!benchmarkScene) {
  const ui=document.querySelector('#bench')
  const get=id=>document.getElementById('bench-'+id)
  const openButton=document.getElementById('open-bench')
  const stage=get('stage'),status=get('status'),progress=get('progress')
  const sizes=[2,72,144],warmup=5000,duration=60000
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
    if(!rows.length) status.textContent='13 min · Garde la fenêtre au premier plan. Échap pour annuler.'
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
  function results() {
    cleanup()
    const body=ui.querySelector('tbody')
    body.replaceChildren()
    for(const row of rows) {
      const tr=body.insertRow()
      const cells=[row[13],...row.slice(0,9)]
      cells.forEach((v,i)=>{
        tr.insertCell().textContent=typeof v==='string'?v:v.toLocaleString('fr-FR',{maximumFractionDigits:2})
      })
    }
    const percent=value=>value.toLocaleString('fr-FR',{maximumFractionDigits:1,signDisplay:'exceptZero'})+' %'
    const delta=(i,col)=>percent(100*(rows[i+1][col]/rows[i][col]-1))
    status.textContent=height*16/9+' × '+height+' · '+'Rangée D '+rows[4][17]+' → '+rows[5][17]+'/6 · JS cabine '+delta(10,8)+
      ' · JS générale '+delta(4,8)+' (144 palettes)'
    get('note').hidden=true
    get('report').hidden=false
  }
  get('export').onclick=()=>{
    const columns=['Version','Révision','Largeur','Hauteur','Palettes','Mode','FPS','Médiane ms','P95 ms','P99 ms','Appels','Triangles','JS ms','Proches','Intermédiaires','Lointaines','Regroupées','Vue','Appels ombres','Appels rétros','Travées couvertes','Travées D couvertes','Contacts pieds','Contacts pneus']
    const lines=rows.map(row=>[gameVersion,window.quaiLan?.revision||'',height*16/9,height,...row].map(v=>
      typeof v==='number'?String(+v.toFixed(3)).replace('.',','):v).join(';'))
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob(['\uFEFF'+[columns.join(';'),...lines].join('\r\n')],{type:'text/csv;charset=utf-8'}))
    a.download='Quai-07-Benchmark-Ombres-2.0-'+height+'p.csv'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  get('start').onclick=()=>{
    if(child) return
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
    frame.onload=()=>{
      if(child!==frame) return
      try {
        const engine=frame.contentWindow.essaiReflets
        engine.prepare(height)
        function next() {
          const index=rows.length
          if(index===12) return results()
          const cab=index>=6,count=sizes[Math.floor(index%6/2)],optimized=index%2===1
          const label=optimized?'2.0':'1.4'
          engine.stage(count,optimized,cab)
          const r={times:[],calls:[],triangles:[],cpu:[]}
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
                progress.value=index*65+second
                status.textContent=(index+1)+'/12 · '+(cab?'Cabine':'Générale')+' · '+count+' palettes · '+label+' · '+
                  (warm?'Chauffe':'Mesure')+' · '+Math.max(0,Math.ceil(((warm?warmup:duration)-elapsed)/1000))+' s'
              }
              if(!warm && elapsed>=duration) {
                rows.push([count,label,...engine.summary(r)])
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
