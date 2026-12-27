// Instrumentation de l'essai 1.1. Aucune préférence ni sauvegarde modifiée.
const essaiReflets=(()=>{
  let simplified=true,run=null
  const panel=document.createElement('output')
  panel.hidden=true
  panel.style.cssText='position:fixed;bottom:8%;left:50%;transform:translateX(-50%);z-index:9999;background:#071821ed;color:white;font:14px/1.5 monospace;padding:8px 14px;border:1px solid #ffc060;border-radius:6px;pointer-events:none;white-space:pre;text-align:center'
  document.body.append(panel)
  function show(message) {
    panel.hidden=false
    panel.textContent='Essai 1.1 · '+(simplified?'Reflet simplifié':'Reflet original')+' · F8 basculer · F9 mesurer / fermer\n'+message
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
      simplified=!simplified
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
  function measure(now) {
    const r=run
    if(!r) return false
    if(menu.open || tablet.open || document.hidden || !lighting.enabled ||
       r.view!==wide || r.width!==canvas.width || r.height!==canvas.height) {
      stop()
      return false
    }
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
  return {get simplified(){return simplified},measure,stop}
})()
