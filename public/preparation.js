// Cour 17.7 · Préparer ce qui serait découvert au premier centimètre de porte.
// Caméra et cible privées. Aucune avance d'horloge, de contrat ou de camion.
const courPreparation=(()=>{
  let running=null,prepared='',generation=0,scheduled=false
  const pause=()=>new Promise(resolve=>setTimeout(resolve,0))
  const directView=()=>!lighting.enabled || partInventory('forkcam').has('forkcam')
  function key() {
    return [graphics.detailed,film.materials,lighting.enabled,beam.castShadow,
      !!lanModel?.beam,renderer.shadowMap.enabled,directView()].join('/')
  }
  function textures(roots) {
    const maps=new Set([courVisuel.poolMap])
    const materials=new Set()
    for(const root of roots) root.traverse(o=>{
      if(!o.material) return
      for(const m of Array.isArray(o.material)?o.material:[o.material]) materials.add(m)
    })
    for(const m of materials) {
      for(const v of Object.values(m)) if(v?.isTexture) maps.add(v)
      if(m.uniforms) for(const {value} of Object.values(m.uniforms)) if(value?.isTexture) maps.add(value)
    }
    return [...maps].filter(t=>t?.image && !t.isRenderTargetTexture)
  }
  // Aucun état de Three.js n'est modifié pendant une attente asynchrone.
  function offscreen(target,render) {
    const previous=renderer.getRenderTarget()
    const shadows=renderer.shadowMap.needsUpdate
    const visible=trafic.root.visible
    try {
      renderer.setRenderTarget(target)
      renderer.shadowMap.needsUpdate=false
      trafic.root.visible=true
      return courVisuel.preview(render)
    } finally {
      trafic.root.visible=visible
      renderer.shadowMap.needsUpdate=shadows
      renderer.setRenderTarget(previous)
    }
  }
  // La caméra des fourches, comme le rendu sans HDR, écrit en sRGB sur
  // l'écran. Précompiler avec la cible par défaut sans y dessiner de pixels.
  // Une liste de feuilles suffit, elle ne déplace aucun objet de la scène.
  function compileDisplay(view) {
    const group=new THREE.Group(),seen=new Set()
    scene.traverseVisible(o=>{
      if(!o.material || o.children.length || !o.geometry) return
      const m=o.material
      if(!m.visible || m.id==null) return
      const variant=[m.id,o.type,!!o.instanceColor,!!o.geometry.attributes.color].join('/')
      if(seen.has(variant)) return
      seen.add(variant)
      group.children.push(o)
    })
    return renderer.compileAsync(group,view,scene)
  }
  async function warm(id,token) {
    const active=()=>token===generation && (benchmarkScene || front.hidden) &&
      !renderer.getContext().isContextLost() && id===key()
    const roots=[courVisuel.root,trafic.root]
    const view=new THREE.PerspectiveCamera(82,16/9,.035,195)
    const target=new THREE.WebGLRenderTarget(32,18)
    try {
      // Un téléversement lourd ou quelques petits par tranche de 2 ms.
      let start=performance.now()
      for(const t of textures(roots)) {
        if(!active()) return
        renderer.initTexture(t)
        if(t.image.width*t.image.height>=524288 || performance.now()-start>2) {
          await pause()
          start=performance.now()
        }
      }
      for(const root of roots) {
        if(!active()) return
        if(renderer.compileAsync) await offscreen(target,()=>renderer.compileAsync(root,view,scene))
        else await pause()
      }
      // Les programmes seuls ne préparent ni les tampons d'instances, ni les
      // variantes propres au reflet. Utiliser aussi les angles des rétrovisées.
      for(const [px,pz,angle,pass] of [[13,-12.6,0,'seuil'],[13,-12.6,0,'reflet'],
         [34,-12.6,Math.PI,'retro'],[66.965,-22.36,-Math.PI/2,'L1']]) {
        await pause()
        if(!active()) return
        view.position.set(px,1.67,pz)
        view.rotation.set(-.12,-Math.PI/2-angle,0,'YXZ')
        view.updateMatrixWorld()
        offscreen(target,()=>{
          if(pass==='reflet') return lighting.prepareReflection(view,prepareStockMirror,stockMirror)
          if(pass==='seuil') renderer.shadowMap.needsUpdate=true
          const rear=pass==='retro'
          if(rear) courVisuel.rearDetail(true)
          try { renderer.render(scene,view) }
          finally { if(rear) courVisuel.rearDetail(false) }
        })
      }
      if(active() && directView() && renderer.compileAsync) {
        await pause()
        if(!active()) return
        await offscreen(null,()=>compileDisplay(view))
      }
      if(active()) prepared=id
    } finally {
      target.dispose()
      dirty=true
    }
  }
  function prepare() {
    if(!courVisuel.root || !trafic.root) return Promise.resolve()
    const id=key()
    if(prepared===id) return Promise.resolve()
    if(running) return running.then(()=>prepare())
    running=warm(id,generation).finally(()=>{running=null})
    return running
  }
  function schedule() {
    // Laisser la première vraie image initialiser le profil et les ombres.
    if(scheduled) return
    scheduled=true
    requestAnimationFrame(()=>{
      scheduled=false
      if(!front.hidden || renderer.getContext().isContextLost()) return
      if(!renderer.info.programs?.length) return
      prepare().catch(e=>console.warn('Préparation de la cour interrompue',e))
    })
  }
  function invalidate() {
    generation++
    prepared=''
    if(!benchmarkScene) schedule()
  }
  return {prepare,schedule,invalidate}
})()
