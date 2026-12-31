// The file contains visual parts in local metres. The game owns the joints,
// physical shapes, paint, live screens and all equipment/visibility decisions.
function createModelKit() {
  const finishes={
    steel:material(0x32465a,'enamel'), metal:material(0xa6b6c1,'metal'),
    chrome:material(0x9caebd,'chrome'), rubber:material(0x171f26,'rubber'),
    resin:material(0x253644,'resin'), amber:material(0xffad11,'resin'),
    red:material(0xb72c1a,'resin'), blue:material(0x197ccd,'enamel'),
    frame:framePaint,trim:trimPaint,blade:bladeFinish,guard:material(yellow,'guard')
  }
  const parts=new Map(),fixed=[]
  let player,active=false
  const required=['wheel','cluster','levers','tines','frame','chain','ram','mid','top','cap',
    'pump','midOuter','topOuter','carriage','foot','lock','light','dock','handle']
  const reduced=['wheel','tines','carriage','frame','midOuter','topOuter','cap']
  const mounts={wheel,cluster,levers:interior,tines:forks,frame:mastFrame,chain:mastFrame,
    ram:middleMast,mid:middleMast,top:mast,cap:mast,pump:fittings.pump[0],
    midOuter:middleMast,topOuter:mast,carriage:forks}
  // Capture the baseline before attaching anything. Keep the LCD and the
  // transparent lens in front of it. Optional equipment keeps its own parent.
  const baseline=[...standardLift,...wheel.children,...middleMast.children,...mast.children,
    ...forks.children.filter(m=>m.isMesh && (m.userData.blade || m.userData.detail)),
    ...mastFrame.children.filter(m=>m.isMesh && m.userData.detail),
    ...fittings.pump.slice(0,2).flatMap(g=>g.children),basicLevers,
    ...cluster.children.filter(m=>m!==lcd && m.material.userData.surface!=='glass')]
  function load({scene:asset}) {
    asset.updateMatrixWorld(true)
    asset.traverse(node=>{
      if(!node.isMesh) return
      const [name,finish]=node.name.split('_')
      const g=node.geometry
      if(!finishes[finish] || !g.index || !g.attributes.normal || !g.attributes.uv)
        throw Error('Pièce GLB invalide · '+node.name)
      g.applyMatrix4(node.matrixWorld)
      g.computeBoundingSphere()
      if(!parts.has(name)) parts.set(name,[])
      parts.get(name).push({g,finish})
      node.material.dispose()
    })
    for(const key of [...required,...reduced.map(k=>k+'Far')])
      if(!parts.has(key)) throw Error('Pièce GLB absente · '+key)
    dirty=true
    return true
  }
  const ready=new GLTFLoader().loadAsync('modeles/quai07.glb').then(load).catch(error=>{
    parts.clear()
    const option=document.querySelector('#film-models option[value="6"]')
    option.disabled=true
    option.textContent='GLB indisponible'
    document.querySelector('#film-models').value='5'
    console.warn('Retour aux modèles d’origine.',error)
    dirty=true
    return false
  })

  // Keep the full-detail pieces for the three playable cameras. Screws,
  // bezels and cables would be subpixel in mirrors and the floor reflection.
  const closeOnly=new Set(['wheel','levers','cluster','chain','light','handle','lock','dock','pump'])
  for(const view of [camera,driver,forkCamera]) view.layers.enable(1)
  function batch(parent,name,getMaterial,transforms) {
    const group=new THREE.Group()
    group.name=name
    group.userData.glb=true
    group.visible=false
    parent.add(group)
    for(const {g,finish} of parts.get(name)) {
      const m=getMaterial(finish)
      const mesh=transforms?new THREE.InstancedMesh(g,m,transforms.length):new THREE.Mesh(g,m)
      if(transforms) {
        transforms.forEach((matrix,index)=>mesh.setMatrixAt(index,matrix))
        mesh.computeBoundingSphere()
      }
      if(closeOnly.has(name) || (name==='foot' && finish==='metal') ||
         (name==='frame' && finish!=='frame')) mesh.layers.set(1)
      mesh.receiveShadow=true
      group.add(mesh)
    }
    return group
  }

  function buildTruck(remote) {
    const joint=node=>remote?remote.parts.get(node):node
    const base=baseline.map(joint).filter(Boolean)
    const groups={}
    function finishForTruck(id) {
      const original=finishes[id]
      if(id==='blade') return graphics.active(original)
      if(!cabCopies.has(original)) {
        const copy=original.clone()
        const reference=truckPaintSurfaces[0]
        copy.opacity=reference.opacity
        copy.transparent=reference.transparent
        copy.depthWrite=reference.depthWrite
        cabCopies.set(original,copy)
        cabSurfaces.push(graphics.active(copy))
      }
      const local=cabCopies.get(original)
      if(!remote) return graphics.active(local)
      if(!remote.materials.has(local)) {
        const other=local.clone()
        Object.assign(other,{opacity:1,transparent:false,depthWrite:true})
        remote.materials.set(local,other)
      }
      return graphics.active(remote.materials.get(local))
    }
    for(const [name,node] of Object.entries(mounts)) {
      const parent=joint(node)
      if(!parent) continue
      for(const key of reduced.includes(name)?[name,name+'Far']:[name]) {
        const group=groups[key]=batch(parent,key,finishForTruck)
        for(const mesh of group.children) {
          mesh.castShadow=['frame','midOuter','topOuter','carriage','cap','tines'].includes(name)
          if(!remote && name!=='tines' && node!==interior && node!==cluster) addCabDepth(mesh)
        }
      }
    }
    return {base,groups}
  }

  function selectTruck(kit,inside,far,carriage) {
    for(const mesh of kit.base) {
      const outside=standardSlides.includes(mesh)
      mesh.visible=!active && (!outside || !inside) && (!mesh.userData.detail || graphics.detailed)
    }
    const g=kit.groups
    for(const name of reduced) {
      const show=active && !(inside && (name==='midOuter' || name==='topOuter'))
      g[name].visible=show && !far
      g[name+'Far'].visible=show && far
    }
    g.ram.visible=g.pump.visible=g.chain.visible=active && !far
    g.mid.visible=g.top.visible=active && inside
    if(g.levers) g.cluster.visible=g.levers.visible=active && inside
    // The tines are always opaque, even while the frame fades for placement.
    const blade=graphics.active(inside?darkSteel:bladeFinish)
    g.tines.children[0].material=g.tinesFar.children[0].material=blade
    if(!active) return
    // Each link advances with half the travel of the carriage.
    g.chain.position.y=((carriage.position.y-pivotY)*.5)%.065
  }

  function buildDepot() {
    const finish=id=>graphics.active(finishes[id])
    // Shared local matrices keep attachments aligned with moving doors,
    // the north extension, and the optional side loading bay.
    for(const row of storageRows) {
      const placements=row.guards.map(node=>{
        const turn=node.position.z<row.z?Math.PI:0
        return new THREE.Matrix4().makeRotationY(turn).setPosition(node.position.x,0,node.position.z)
      })
      const feet=batch(row.guards[0].parent,'foot',finish,placements)
      feet.children[0].castShadow=true
      const pins=[]
      for(const bay of row.bays) for(const side of [-1,1]) for(const y of row.levels.slice(1))
        pins.push(new THREE.Matrix4().makeTranslation(bay.x+side*(spacing/2-.121),ground+y-.069,row.z+halfDepth+.027))
      const locks=batch(row.frame,'lock',finish,pins)
      fixed.push((close,px,pz)=>{
        feet.visible=close && Math.abs(pz-row.z)<9
        locks.visible=feet.visible && row.alpha===1
        for(const guard of row.guards) guard.visible=!feet.visible
      })
    }
    for(const d of [...baseExits,reliefDock]) {
      const unit=batch(d.portal,'dock',finish)
      const panel=d.door.children[3]
      const handle=batch(panel,'handle',finish)
      handle.scale.set(1,1,1).divide(panel.scale)
      fixed.push((close,px,pz)=>{
        unit.visible=handle.visible=close && Math.hypot(d.portal.position.x-px,d.portal.position.z-pz)<12
      })
    }
    const beams=new Map()
    for(const lamp of hallLamps) {
      if(!beams.has(lamp.position.z)) beams.set(lamp.position.z,[])
      beams.get(lamp.position.z).push(lamp)
    }
    for(const [at,lamps] of beams) {
      const group=batch(lamps[0].parent,'light',finish,
        lamps.map(lamp=>new THREE.Matrix4().setPosition(lamp.position)))
      fixed.push((close,px,pz)=>{group.visible=close && (wide===driverView || walking.active) && Math.abs(pz-at)<10})
    }
  }

  function update(requested) {
    const use=requested && graphics.detailed && parts.size>0
    if(!player && !use) return
    if(!player) {
      player=buildTruck(null)
      buildDepot()
    }
    if(!use && active) for(const meshes of parts.values()) for(const {g} of meshes) g.dispose()
    active=use
    const far=wide===1 && !placement.progress
    selectTruck(player,wide===driverView,far,forks)
    for(const {model:lanModel} of lanTrucks()) if(lanModel) {
      lanModel.kit??=buildTruck(lanModel)
      const p=lanModel.truck.position
      selectTruck(lanModel.kit,false,far || Math.hypot(p.x-x,p.z-z)>8,lanModel.forks)
    }
    for(const show of fixed) show(active && !far,walking.state?.x??x,walking.state?.z??z)
  }
  return {ready,update,get active(){return active}}
}
