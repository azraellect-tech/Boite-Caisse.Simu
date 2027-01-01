// One WebGL context for the fitting room. Draw only when the camera,
// garment or viewport changes. Cards retain a small raster, not an actor.
function makeStudio(stage) {
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
  renderer.setClearColor(0,0)
  renderer.toneMapping=THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.13
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,24)
  function soft(color,power,x,y,z) {
    const light=new THREE.DirectionalLight(color,power)
    light.position.set(x,y,z)
    scene.add(light)
    return light
  }
  const sky=new THREE.HemisphereLight(0xfffaf3,0xd4e8ff,1.42)
  scene.add(sky)
  const key=soft(0xfff0d7,2.1,4,6,-3)
  const rim=soft(0xbde5ff,1.2,-4,4,2)
  const fillLight=soft(0xfff5e1,1.1,2,2,4)
  const deck=new THREE.Group()
  const disk=(r,h,y,color)=>{
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,96),new THREE.MeshStandardMaterial({color,roughness:.7}))
    mesh.position.y=y
    deck.add(mesh)
  }
  disk(.684,.057,-.043,0x243f50)
  disk(.682,.009,-.013,0xffbb39)
  disk(.677,.01,-.005,0x4b6875)
  const ring=new THREE.Mesh(new THREE.RingGeometry(.578,.584,96),new THREE.MeshBasicMaterial({color:0x9abdc5}))
  ring.rotation.x=-Math.PI/2
  ring.position.y=.001
  deck.add(ring)
  const shade=document.createElement('canvas')
  shade.width=shade.height=128
  const brush=shade.getContext('2d'),shadow=brush.createRadialGradient(64,64,5,64,64,64)
  shadow.addColorStop(0,'#000f22ba')
  shadow.addColorStop(.68,'#00142550')
  shadow.addColorStop(1,'#00142500')
  brush.fillStyle=shadow
  brush.fillRect(0,0,128,128)
  const texture=new THREE.CanvasTexture(shade)
  for(const z of [-.11,.11,0]) {
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(z?.59:2,z?.36:2),
      new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}))
    mesh.rotation.x=-Math.PI/2
    mesh.position.set(.03,z?.003:-.074,z)
    deck.add(mesh)
  }
  scene.add(deck)
  const thumbnails=new Map()
  let actor,signature,handView,focus='set',angle=.46,zoom=1,tilt=.105,frame,queue,changed=null
  const target=new THREE.Vector3()
  function render(canvas,model,centre,span,yaw,pitch,display,bust=null) {
    const w=canvas.width,h=canvas.height,aspect=w/h
    if(!w || !h) return
    const width=Math.max(span*aspect,display || bust?span*.516:span)
    camera.left=-width/2
    camera.right=width/2
    camera.top=width/(2*aspect)
    camera.bottom=-camera.top
    camera.position.set(6*Math.cos(yaw),6*Math.tan(pitch),6*Math.sin(yaw)).add(centre)
    camera.lookAt(centre)
    camera.updateProjectionMatrix()
    // Give portraits more side light without adding another
    // pass or changing the lighting of the cards and hand close-ups.
    const portrait=!!bust || display && focus!=='gloves'
    const softFill=portrait && (bust || actor.look).body===1
    sky.intensity=softFill?1.06:portrait?.94:1.42
    key.intensity=softFill?2.82:portrait?3.05:2.1
    key.color.setHex(portrait?0xfff4ea:0xfff0d7)
    rim.intensity=portrait?1.82:1.2
    fillLight.intensity=softFill?.78:portrait?.61:1.1
    deck.visible=display
    scene.add(model)
    if(renderer.domElement.width<w || renderer.domElement.height<h)
      renderer.setSize(Math.max(w,renderer.domElement.width),Math.max(h,renderer.domElement.height),false)
    renderer.setViewport(0,0,w,h)
    renderer.setScissor(0,0,w,h)
    renderer.setScissorTest(true)
    try { renderer.render(scene,camera) } finally { scene.remove(model) }
    const paint=canvas.getContext('2d')
    paint.clearRect(0,0,w,h)
    paint.drawImage(renderer.domElement,0,renderer.domElement.height-h,w,h,0,0,w,h)
  }
  // Les fiches du salon conservent uniquement huit petites images RGBA.
  // Une mise à jour des places ou du statut « prêt » n’exige aucun rendu.
  const portraits=new Map(),sample=document.createElement('canvas')
  sample.width=336
  sample.height=384
  function portrait(canvas,code) {
    let image=portraits.get(code)
    if(!image) {
      image=document.createElement('canvas')
      image.width=168
      image.height=192
      const look=uniforms.unpack(code)
      const subject=createOperator(false,look)
      try {
        // Buste de trois quarts, yeux vers la caméra. Élargir le cadre
        // pour les coiffes hautes (toque, couronne) et les cheveux afro.
        subject.pose(0,0,.7,.35)
        const {model}=subject
        model.updateMatrixWorld(true)
        const head=model.getObjectByName('casque')
        const top=new THREE.Box3().setFromObject(head,true).max.y
        const rise=Math.max(0,top-1.764)
        target.set(.018,1.49+rise/2,0)
        render(sample,model,target,.636+rise,.54,.04,false,look)
        image.getContext('2d').drawImage(sample,0,0,image.width,image.height)
      } finally {
        subject.dispose()
        renderer.renderLists.dispose()
      }
      if(portraits.size===8) portraits.delete(portraits.keys().next().value)
    } else portraits.delete(code)
    portraits.set(code,image)
    canvas.width=image.width
    canvas.height=image.height
    canvas.getContext('2d').drawImage(image,0,0)
  }
  function show() {
    frame=0
    if(changed) {
      const next=createOperator(false,changed)
      actor?.dispose()
      actor=next
      changed=null
      handView=undefined
    }
    if(!actor) return
    const inspect=focus==='gloves'
    const hand=actor.model.getObjectByName('Main droite')
    if(inspect!==handView) {
      // Inspect the back of an open hand, away from the scanner grip.
      actor.pose(0,0,0,0,0,0,0,1,inspect?null:{id:'idle',tool:'scanner'})
      if(inspect) hand.parent.parent.rotation.z+=.64
      handView=inspect
    }
    const ratio=Math.min(1.6,window.devicePixelRatio || 1)
    const w=Math.round(stage.clientWidth*ratio),h=Math.round(stage.clientHeight*ratio)
    if(stage.width!==w || stage.height!==h) {stage.width=w;stage.height=h}
    const [x,y,z,span]={
      set:[0,.95,0,2.47],head:[.012,1.62,0,.78],hair:[0,1.43,0,1.16],top:[0,1.16,0,1.31],
      legs:[0,.65,0,1.08],shoes:[.05,.21,0,.82],gloves:[.008,0,0,.32],
      scanner:[.28,1.28,.39,.69]
    }[focus]
    target.set(x,y,z)
    if(inspect) hand.localToWorld(target)
    render(stage,actor.model,target,span/zoom,angle,tilt,true)
  }
  function schedule() {
    if(!frame) frame=requestAnimationFrame(show)
  }
  function aim(part) {
    focus=part
    angle=part==='gloves'?1.32:part==='scanner'||part==='hair'?2.22:.46
    tilt=part==='shoes'?.24:.105
    zoom=1
    schedule()
  }
  function move(dx,dy,scale=1) {
    angle+=dx
    tilt=THREE.MathUtils.clamp(tilt+dy,-.24,.62)
    zoom=THREE.MathUtils.clamp(zoom*scale,.72,2.45)
    schedule()
  }
  function card(key,index,code,body) {
    const shared=key==='scanner' || index!==18 && (key==='shoes' || key==='gloves')
    const id=code || key+index+(shared?'':'/'+body)
    if(thumbnails.has(id)) return thumbnails.get(id)
    const canvas=document.createElement('canvas')
    canvas.width=240
    canvas.height=192
    const look=code?uniforms.unpack(code):uniforms.outfit(index,false,body)
    if(key!=='set' && key!=='gloves') look.gloves=uniforms.outfit(0).gloves
    const subject=createOperator(false,look)
    subject.pose(0,0,0)
    const {model}=subject
    model.updateMatrixWorld(true)
    const isolated=new THREE.Group()
    const wants={
      head:['casque'],top:['veste','manche','gant-1','gant1'],legs:['bassin','cuisse-1','cuisse1','pantalon'],
      shoes:['chaussure','chaussure1','chaussure-1'],gloves:['Main droite'],scanner:['scan']
    }
    if(key!=='set') model.traverseVisible(node=>{
      if(!node.isMesh || !wants[key].includes(node.name)) return
      const mesh=new THREE.Mesh(node.geometry,node.material)
      if(key==='gloves') mesh.rotation.z=Math.PI/2
      else if(key!=='scanner') node.matrixWorld.decompose(mesh.position,mesh.quaternion,mesh.scale)
      isolated.add(mesh)
    })
    const obj=key==='set'?model:isolated
    const box=new THREE.Box3().setFromObject(obj,true)
    const size=box.getSize(new THREE.Vector3())
    const yaw=key==='scanner'?2.17:key==='gloves'?1.35:key==='shoes'?.9:.48
    const pitch=key==='scanner'?.24:key==='shoes'?.29:.11
    const span=Math.max(size.y*Math.cos(pitch)+size.x*Math.sin(pitch),
      (size.z*Math.cos(yaw)+size.x*Math.sin(yaw))*.8)*1.1
    render(canvas,obj,box.getCenter(target),span,yaw,pitch,false)
    subject.dispose()
    thumbnails.set(id,canvas)
    return canvas
  }
  function fill(list,key,body) {
    clearTimeout(queue)
    function next() {
      const h=list.clientHeight
      if(!h) return
      const visible=[...list.querySelectorAll('[data-id]')].filter(tile=>{
        if(!tile.querySelector('[data-pending]')) return false
        const y=tile.getBoundingClientRect().top-list.getBoundingClientRect().top
        return y<h+60 && y>-tile.offsetHeight-60
      })
      const todo=visible.find(tile=>tile.matches('[aria-pressed=true]')) || visible[0]
      if(!todo) return
      todo.querySelector('[data-pending]').replaceWith(card(key,+todo.dataset.id,todo.dataset.look,body))
      queue=setTimeout(next,12)
    }
    queue=setTimeout(next,12)
  }
  let drag
  stage.onpointerdown=e=>{
    if(e.button!==0) return
    drag=[e.clientX,e.clientY]
    stage.setPointerCapture(e.pointerId)
  }
  stage.onlostpointercapture=()=>{drag=null}
  stage.onpointermove=e=>{
    if(!drag) return
    move((e.clientX-drag[0])*.012,(e.clientY-drag[1])*.005)
    drag=[e.clientX,e.clientY]
  }
  stage.onwheel=e=>{e.preventDefault();move(0,0,e.deltaY>0?.89:1.12)}
  new ResizeObserver(()=>{if(actor) schedule()}).observe(stage)
  function clear() {
    clearTimeout(queue)
    cancelAnimationFrame(frame)
    frame=0
    drag=changed=null
    actor?.dispose()
    actor=signature=null
    renderer.renderLists.dispose()
  }
  return {aim,move,fill,clear,portrait,forget(code){thumbnails.delete(code)},update(look) {
    const next=uniforms.pack(look)
    if(next===signature) return
    signature=next
    changed=look
    schedule()
  },get focus(){return focus}}
}

const fittingRoom=(()=>{
  function available() {
    const p=walking.state,g=lanRole==='guest'
    return !!p && !p.seat && !p.board && !p.fall && staffHall.near(p) &&
      !jack.held(g) && !recharge.held(g) && !floorWork.motion(g)
  }
  const glyphs={
    male:'M19 11V4h-7m7 0-5.8 5.8M15 15a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z',
    female:'M18 8.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM12 14.5V22m-3.5-3.5h7',
    set:'M12 7V5a2 2 0 1 0-2-2M3 16l9-7 9 7a1 1 0 0 1 0 2H3a1 1 0 0 1 0-2Z',
    head:'M3 16v-2a9 9 0 0 1 6-8m6 0a9 9 0 0 1 6 8v2M10 12 9 4h6l-1 8M2 16h20v3H2z',
    top:'m8 3-6 4 2 5 3-1v10h10V11l3 1 2-5-6-4a4 4 0 0 1-8 0ZM12 8v13M7 15h10',
    legs:'M6 3h12l2 18h-6l-2-11-2 11H4zM6 7h12M9 7l-4 4m10-4 4 4',
    shoes:'M3 5h8l2 7 6 2a4 4 0 0 1 2 4v2H3zM4 17h17M10 9h2m-1 3h2',
    gloves:'M7 13V5a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 1 1 3 0v7-4a1.5 1.5 0 0 1 3 0v6c0 3-1 4-2 6H9l-6-7a1.6 1.6 0 0 1 2-2zM9 22h8',
    scanner:'M4 5l12-2v9H5L3 9zM8 12l-2 9h5l2-9m6-7 3-1m-3 4h3m-3 3 3 1M7 8v1',
    face:'M5 10v3c0 4 4 8 7 8s7-4 7-8v-3a7 7 0 1 0-14 0ZM9 11v1m6-1v1m-5 4q2 2 4 0M5 9q6 0 8-5 1 5 6 5',
    classic:'M17 7c7-2 7 8 1 7M7 21l2-4H6q-2 0-2-2v-2H2l2-4a7 7 0 0 1 14 2q0 3-3 6l1 4M4 8q6 0 8-4 0 6 6 6',
    waves:'M7 21l2-4H6q-2 0-2-2v-2H2l2-4a7 7 0 0 1 14 0c0 4 5 5 2 11M4 8q5 0 7-4c0 7 9 10 5 17M10 10c0 4 5 6 2 11',
    color:'M21 10c0-5-5-8-10-8a10 10 0 0 0 0 20c4 0 1-4 2-6 2-3 8 0 8-6ZM7 9h.1m3-3h.1m5 1h.1M6 14h.1',
    grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    random:'M3 5h3c6 0 6 14 12 14h3m-3-3 3 3-3 3M3 19h3c2 0 3-2 4-4m4-6c1-2 2-4 4-4h3m-3-3 3 3-3 3',
    heart:'M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5Z',
    check:'m4 12 5 5L20 6',reset:'M4 5v6h6M4 11a8 8 0 1 1 2 7',
    left:'M4 5v6h6M4 11a8 8 0 1 1 2 7',right:'M20 5v6h-6m6 0a8 8 0 1 0-2 7',
    plus:'M5 12h14M12 5v14',minus:'M5 12h14',
    fit:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6M9 12h6m-3-3v6',
  }
  const icon=id=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[id]}"/></svg>`
  const tool=(id,title)=>`<button type="button" id="wd-${id}" aria-label="${title}" title="${title}">${icon(id)}</button>`
  const bodies=['Masculin','Féminin']
  const hairNames=['Brun foncé','Châtain','Cuivré','Blond','Argent','Bleu pétrole']
  const traits=[['Rasé','Moustache','Barbe','Lunettes'],['Naturel','Taches de rousseur','Maquillage','Lunettes']]
  const bodyIcon=id=>icon(id?'female':'male')
  const labels={set:'Tenues',head:'Tête',top:'Buste',legs:'Bas',shoes:'Pieds',gloves:'Gants',scanner:'Scanette'}
  const titles={set:'Ensembles',head:'Couvre-chefs',top:'Hauts',legs:'Bas',shoes:'Chaussures',gloves:'Gants',scanner:'Scanettes'}
  const swatches='fff9ed d1dcde 9cabb7 6c8495 475b6d 233848 121923 392822 8f5332 bf8760 eab478 ffdaa9 ffd02d ff9e18 f66028 d83035 962136 f9779a ea369c 9c39ce 6835ba 4845df 1761c3 43a6ed fcf793 fbc78a f39776 ff8674 b5474b fcc7e3 d4a2ff a6baff 98eaff 21d1e5 1197a5 125d70 c3ea36 83c74c 39b565 1d793f 194234 019576 39d3a6 a3fcd0 eee7bd c3c593 768543 444b2a'.split(' ')
  const {parts,names,outfit,hex,pack,unpack}=uniforms
  const room=document.createElement('dialog')
  room.id='wardrobe'
  room.setAttribute('aria-labelledby','wd-heading')
  room.innerHTML=`<div id="wd-studio">
    <div id="wd-title"><div class="wd-label"><i></i>Quai 07 &nbsp; / &nbsp; Personnel</div><h2 id="wd-heading">Vestiaire</h2></div>
    ${tool('heart','Ajouter aux favoris')}
    ${tool('random','Composer une tenue au hasard')}
    <canvas id="wd-stage" aria-label="Aperçu du cariste. Glissez pour tourner, utilisez la molette pour zoomer."></canvas>
    <div id="wd-view" class="wd-row">${tool('left','Tourner à gauche')}${tool('right','Tourner à droite')}<span></span>${tool('minus','Éloigner')}${tool('plus','Rapprocher')}${tool('fit','Vue complète ou détail')}</div>
  </div>
  <div id="wd-pane">
    <nav id="wd-tabs" aria-label="Catégories">${Object.entries(labels).map(([k,v])=>`<button data-slot="${k}">${icon(k)}${v}</button>`).join('')}</nav>
    <div id="wd-head" class="wd-split">
      <div class="wd-row"><strong id="wd-name"></strong><span id="wd-count"></span></div>
      <div class="wd-row" id="wd-modes">${[['grid','Modèles'],['heart','Favoris'],['face','Visage et cheveux'],['color','Couleurs']].map(([k,v])=>`<button data-mode="${k}" aria-label="${v}" title="${v}">${icon(k)}<span>${v}</span></button>`).join('')}</div>
    </div>
    <div id="wd-list" aria-label="Catalogue" tabindex="0"></div>
    <div id="wd-colors" hidden>
      <div id="wd-dyes">${[1,2].map(n=>`<button data-channel="${n}"><i></i><div>${n===1?'Teinte principale':'Finitions'}<code></code></div></button>`).join('')}</div>
      <div><span class="wd-label">Nuancier</span><div id="wd-swatches">${swatches.map(s=>`<button class="wd-color" data-dye="${s}" style="--dye:#${s}" title="#${s}" aria-label="Couleur #${s}"></button>`).join('')}</div></div>
      <div><span class="wd-label">Couleur sur mesure</span><div id="wd-edit">
        ${['Rouge','Vert','Bleu'].map((v,n)=>`<label>${v}<input type="range" min="0" max="255" step="1" data-rgb="${n}"><code></code></label>`).join('')}
        <div id="wd-picker"><input id="wd-custom" type="color" aria-label="Sélecteur de couleur">
        <input id="wd-hex" maxlength="7" pattern="#?[a-fA-F0-9]{6}" aria-label="Code hexadécimal" spellcheck="false"></div>
      </div></div>
      <div class="wd-split"><button id="wd-restore" class="wd-outline">Couleurs d’origine</button>
       <button id="wd-match" class="wd-outline">${icon('color')}Assortir la tenue</button></div>
      <div class="wd-sub" id="wd-tip"></div>
    </div>
    <div id="wd-face" hidden>
      <div id="wd-badge">
        <label for="wd-pseudo" class="wd-label">Pseudo du badge</label>
        <input id="wd-pseudo" maxlength="16" autocomplete="off" spellcheck="false" aria-describedby="wd-name-note">
        <small id="wd-name-note" class="wd-sub" role="status"></small>
      </div>
      <div id="wd-cut" hidden>
        <span class="wd-label">Coiffure</span>
        <div class="wd-row">
          <button class="wd-outline" data-cut="0">${icon('classic')}Classique</button>
          <button class="wd-outline" data-cut="1">${icon('waves')}Longs ondulés</button>
        </div>
        <div id="wd-covered" class="wd-sub" role="status" hidden>Ce couvre-chef masque les cheveux longs. La coiffure reste enregistrée.
          <button id="wd-cap">Essayer avec la casquette</button>
        </div>
      </div>
      ${[['hair','Cheveux et sourcils'],['skin','Teint']].map(([k,label])=>`<div><span class="wd-label">${label}</span><div class="wd-row">
        ${uniforms[k].map((v,i)=>{
          const title=k==='hair'?hairNames[i]:label+' '+(i+1)
          return `<button class="wd-color" data-face="${k==='hair'?1:0}" data-value="${i}" style="--dye:#${hex(v)}" title="${title}" aria-label="${title}"></button>`
        }).join('')}
        ${k==='hair'?`<div id="wd-hair">
          <input id="wd-hair-custom" type="color" aria-label="Couleur des cheveux sur mesure" title="Couleur sur mesure">
          <input id="wd-hair-hex" maxlength="7" pattern="#?[a-fA-F0-9]{6}" aria-label="Code hexadécimal des cheveux" spellcheck="false">
        </div>`:''}</div></div>`).join('')}
      <div><span class="wd-label">Style du visage</span><div class="wd-row">
      ${traits[0].map((v,i)=>`<button class="wd-outline" data-trait data-face="2" data-value="${i}">${v}</button>`).join('')}</div></div>
      <div class="wd-sub">Votre visage reste le même quand vous changez de tenue.</div>
    </div>
  </div>
  <div id="wd-bar">
    <div class="wd-row" id="wd-model">
      <span class="wd-label" id="wd-person">Personnage</span>
      <div id="wd-body" role="group" aria-labelledby="wd-person">
        ${bodies.map((v,i)=>`<button type="button" data-body="${i}">${bodyIcon(i)}${v}</button>`).join('')}
      </div>
    </div>
    <div class="wd-split" id="wd-confirm">
      <div id="wd-status" aria-live="polite"><small class="wd-label"></small><strong></strong></div>
      <div id="wd-actions" class="wd-row">
        <button id="wd-reset" title="Revenir à la tenue portée" aria-label="Revenir à la tenue portée">${icon('reset')}<span>Réinitialiser</span></button>
        <button id="wd-cancel">Annuler</button><button id="wd-save">${icon('check')}Porter cette tenue</button>
      </div>
    </div>
  </div>`
  document.body.append(room)
  const $=key=>room.querySelector('#wd-'+key)
  const list=$('list')
  let draft,slot,mode,channel,initial,initialName,studio,styles,lobby=null
  const pseudo=$('pseudo')
  const renamed=()=>!$('badge').hidden && pseudo.value!==initialName
  function checkName() {
    const ok=lanLobby.validName(lanLobby.cleanName(pseudo.value))
    pseudo.setAttribute('aria-invalid',String(!ok))
    $('name-note').textContent=ok?'Aussi utilisé dans le salon.':'1 à 16 caractères. Commencez par une lettre ou un chiffre.'
    $('reset').disabled=pack(draft)===initial && !renamed()
    return ok
  }
  pseudo.oninput=checkName
  const favKey='quai07.favoris.v1',limit=18
  let favorites=[]
  try {
    const saved=JSON.parse(localStorage.getItem(favKey))
    if(Array.isArray(saved)) favorites=[...new Set(saved.filter(uniforms.valid).map(code=>pack(unpack(code))))].slice(0,limit)
  } catch {}
  function updateHeart() {
    const saved=favorites.includes(pack(draft)),full=!saved && favorites.length>=limit
    const button=$('heart')
    button.setAttribute('aria-pressed',String(saved))
    button.title=full?'18 favoris déjà enregistrés':saved?'Retirer des favoris':'Ajouter aux favoris'
    button.setAttribute('aria-label',button.title)
    button.disabled=full
  }
  $('heart').onclick=()=>{
    const code=pack(draft),index=favorites.indexOf(code)
    if(index>=0) {
      favorites.splice(index,1)
      studio.forget(code)
    } else if(favorites.length<limit) favorites.unshift(code)
    if(mode==='heart') switchMode('heart')
    updateHeart()
    try { localStorage.setItem(favKey,JSON.stringify(favorites)) }
    catch { $('status').querySelector('small').textContent='Favoris pour cette session seulement' }
  }
  const bare=k=>k==='gloves' && draft.gloves[0]===18
  const bareChest=suit=>!suit.body && suit.top[0]===18
  const base=(suit=draft)=>slot==='set'?(bareChest(suit)?'legs':'top'):slot
  const colorTab=$('modes').querySelector('[data-mode="color"]')
  const dyeable=()=>!(bare(slot) && !draft.body || slot==='top' && bareChest(draft))
  const guest=()=>lobby?!!lobby.slot:lanRole==='guest'
  function refresh() {
    if(mode==='color' && !dyeable()) return switchMode('grid')
    const tabName=bare(slot)?'Vernis':'Couleurs'
    colorTab.hidden=!dyeable()
    colorTab.querySelector('span').textContent=tabName
    colorTab.title=tabName
    colorTab.setAttribute('aria-label',tabName)
    const all=parts.every(k=>draft[k][0]===draft.top[0])
    const selected=slot==='set'?(all?draft.top[0]:-1):draft[slot][0]
    updateHeart()
    for(const button of $('body').children)
      button.setAttribute('aria-pressed',String(+button.dataset.body===draft.body))
    if(!list.hidden) for(const tile of list.querySelectorAll('[data-id]')) {
      const code=tile.dataset.look
      const match=code?code===pack(draft):+tile.dataset.id===selected
      tile.setAttribute('aria-pressed',String(match))
      const suit=match?draft:code?unpack(code):outfit(+tile.dataset.id,false,draft.body)
      const [id,a,b]=suit[base(suit)]
      const skin=id===18 && (slot==='gloves' || slot==='top' && !draft.body)
      const pair=skin?(slot==='gloves' && draft.body && b?[a]:[]):[a,b]
      tile.querySelector('.wd-pair').innerHTML=pair.map(n=>`<span style="background:#${hex(n)}"></span>`).join('')
    }
    $('status').querySelector('small').textContent=pack(draft)===initial?'Tenue portée':'En essayage'
    $('status').querySelector('strong').textContent=selected<0?'Tenue sur mesure':uniforms.label(slot,selected,draft.body)
    $('reset').disabled=pack(draft)===initial && !renamed()
    if(mode==='color') refreshDye()
    if(mode==='face') refreshFace()
    studio.update(draft)
  }
  function refreshFace() {
    $('cut').hidden=!draft.body
    $('covered').hidden=!draft.longHair || uniforms.canWearLongHair(draft)
    for(const button of $('cut').querySelectorAll('[data-cut]'))
      button.setAttribute('aria-pressed',String(+button.dataset.cut===+draft.longHair))
    const custom=draft.hairColor!==null
    const code='#'+hex(draft.hairColor??uniforms.hair[draft.face[1]])
    $('hair').classList.toggle('chosen',custom)
    $('hair-custom').value=code
    if(document.activeElement!==$('hair-hex')) $('hair-hex').value=code.toUpperCase()
    for(const item of $('face').querySelectorAll('[data-face]')) {
      const {face,value}=item.dataset
      item.setAttribute('aria-pressed',String(!(face==='1' && custom) && draft.face[face]===+value))
      if(item.hasAttribute('data-trait')) item.textContent=traits[draft.body][value]
    }
  }
  function refreshDye() {
    const nails=bare(slot)
    if(nails) channel=1
    const piece=draft[base()],v=piece[channel],code='#'+hex(v)
    for(const item of $('dyes').children) {
      const k=+item.dataset.channel,natural=nails && k===2
      const c='#'+hex(natural?uniforms.skin[draft.face[0]]:piece[k])
      item.setAttribute('aria-pressed',String(nails?!!piece[2]!==natural:channel===k))
      item.querySelector('div').firstChild.nodeValue=nails?(natural?'Naturels':'Vernis'):(k===1?'Teinte principale':'Finitions')
      item.querySelector('code').textContent=natural?'Sans vernis':c.toUpperCase()
      item.querySelector('i').style.background=c
    }
    for(const item of $('swatches').children) item.setAttribute('aria-pressed',String('#'+item.dataset.dye===code))
    for(const slider of room.querySelectorAll('[data-rgb]')) {
      const shift=16-8*Number(slider.dataset.rgb),min=v&~(255<<shift)
      slider.value=v>>shift&255
      slider.nextElementSibling.textContent=slider.value
      slider.style.background=`linear-gradient(90deg,#${hex(min)},#${hex(min|(255<<shift))})`
    }
    $('custom').value=code
    if(document.activeElement!==$('hex')) $('hex').value=code.toUpperCase()
    $('match').hidden=slot==='set' || nails
    $('tip').textContent=nails?'Choisis une couleur pour la poser sur les ongles. « Naturels » retire le vernis et garde la teinte en mémoire.':
      slot==='set'?'Les couleurs s’appliquent à toute la tenue. Le teint et le vernis restent inchangés.':
      '« Assortir la tenue » reprend ces deux couleurs sur les autres pièces. Le teint et le vernis restent inchangés.'
  }
  function color(n) {
    if(bare(slot)) draft.gloves[2]=1
    for(const k of slot==='set'?parts:[slot]) {
      if(slot==='set' && bare(k)) continue
      draft[k][channel]=n
    }
    refresh()
  }
  function switchMode(next) {
    if(studio.focus==='hair' && next!=='face') studio.aim('head')
    const book=next==='heart'
    if(book || (mode==='heart' && next!=='heart') || next==='grid') {
      const entries=book?favorites:names[slot]
      // Keep stable item numbers and make the new entry visible on opening.
      const ids=entries.map((_,i)=>i)
      if(!book) ids.splice(1,0,ids.pop())
      list.innerHTML=ids.map(id=>{
        const entry=entries[id]
        const look=book && unpack(entry)
        const label=book?uniforms.label('top',look.top[0],look.body)+' · '+uniforms.label('head',look.head[0],look.body):
          uniforms.label(slot,id,draft.body)
        const title=book?bodies[look.body]+' · '+label:label
        return `<button class="wd-tile" data-id="${id}" ${book?'data-look="'+entry+'"':''} title="${title}" aria-label="${title}">
          <canvas data-pending aria-hidden="true"></canvas><small>${label}</small>
          <span class="wd-index" aria-hidden="true">${String(id+1).padStart(2,'0')}${book?bodyIcon(look.body):''}</span>
          <span class="wd-check">${icon('check')}</span><span class="wd-pair"></span></button>`
      }).join('')
      if(!entries.length) list.innerHTML=`<button id="wd-empty" class="wd-outline">${icon('heart')}Ajouter cette tenue aux favoris</button>`
    }
    mode=next
    for(const tab of $('modes').children) {
      tab.hidden=tab.dataset.mode==='face' && slot!=='head' || tab.dataset.mode==='heart' && slot!=='set'
      tab.setAttribute('aria-pressed',String(tab.dataset.mode===mode))
    }
    $('name').textContent=book?'Favoris':mode==='face'?'Visage':titles[slot]
    $('count').hidden=!book && mode!=='grid'
    $('count').textContent=book?favorites.length+'/'+limit:names[slot].length
    $('colors').hidden=mode!=='color'
    $('face').hidden=mode!=='face'
    list.hidden=!book && mode!=='grid'
    if(!list.hidden) studio.fill(list,slot,draft.body)
    else $(mode==='face'?'face':'colors').scrollTop=0
    refresh()
  }
  function select(key) {
    slot=key
    channel=1
    for(const tab of $('tabs').children) tab.setAttribute('aria-pressed',String(tab.dataset.slot===slot))
    studio.aim(slot)
    switchMode('grid')
    const tile=list.querySelector('[aria-pressed=true]')
    list.scrollTop=0
    if(tile) list.scrollTop=Math.max(0,tile.getBoundingClientRect().top-list.getBoundingClientRect().top-list.clientHeight*.25)
  }
  function portrait(canvas,code,slot=0) {
    studio??=makeStudio($('stage'))
    studio.portrait(canvas,uniforms.valid(code)?code:uniforms.defaultCode(slot))
  }
  function openLobby(callback,slot=lanSelf()) {
    if(room.open || front.hidden || screenId!=='salon' || document.querySelector('dialog[open]')) return false
    lobby={callback,slot}
    open(uniforms.localCode() || uniforms.defaultCode(slot))
    return true
  }
  function closeLobby() {
    if(lobby) close()
  }
  function enter() {
    if(!available() || !front.hidden || benchmarkScene || document.querySelector('dialog[open]')) return
    cancelRecovery()
    open(pack(uniforms.current(guest())))
  }
  function open(code) {
    initial=code
    draft=unpack(initial)
    $('badge').hidden=!!(lobby || lanRole)
    if(!$('badge').hidden) {
      pseudo.value=initialName=lanLobby.personalName()
      checkName()
    }
    styles=[]
    keys.clear()
    room.showModal()
    if(!lobby) syncDriverPointer()
    effects.play('open',.61)
    studio??=makeStudio($('stage'))
    select('set')
    $('tabs').firstElementChild.focus()
  }
  function close() {
    if(!room.open) return
    const inLobby=!!lobby
    lobby=null
    keys.clear()
    room.close()
    studio?.clear()
    list.replaceChildren()
    draft=null
    if(!inLobby) {
      dirty=true
      syncDriverPointer()
    }
  }
  function finish(applied) {
    const callback=lobby?.callback
    close()
    callback?.(applied)
  }
  $('save').onclick=()=>{
    if(!lobby && !available()) return close()
    if(renamed()) {
      if(!checkName()) {
        select('head')
        switchMode('face')
        pseudo.focus()
        return
      }
      lanLobby.saveName(lanLobby.cleanName(pseudo.value))
    }
    const saved=uniforms.apply(draft)
    if(lobby) return finish(true)
    close()
    badgeSwipe.warm()
    if(guest()) sendLanInput()
    else if(lanPeer) inputChanged=true
    walking.inform(saved?'Tenue enregistrée sur ce poste.':'Stockage indisponible. Tenue portée pour cette session.')
  }
  $('reset').onclick=()=>{
    draft=unpack(initial)
    styles=[]
    if(renamed()) {pseudo.value=initialName;checkName()}
    select(slot)
  }
  $('cancel').onclick=()=>finish(false)
  room.oncancel=e=>{e.preventDefault();finish(false)}
  room.onkeydown=e=>{
    // Focus can remain on the last fitting-room button until the next paint.
    if(!room.open) return
    e.stopPropagation()
    if(e.key==='Escape') { e.preventDefault();finish(false) }
    if(!e.target.matches('input') && (e.key==='ArrowLeft' || e.key==='ArrowRight')) {
      e.preventDefault()
      studio.move(e.key==='ArrowLeft'?-.32:.32,0)
    }
  }
  room.oncontextmenu=e=>e.preventDefault()
  $('random').onclick=()=>{
    for(const key of parts) draft[key]=outfit(Math.floor(Math.random()*names.set.length),guest(),draft.body)[key]
    select('set')
  }
  $('left').onclick=()=>studio.move(-Math.PI/4,0)
  $('right').onclick=()=>studio.move(Math.PI/4,0)
  $('fit').onclick=()=>studio.aim(studio.focus==='set'?slot:'set')
  $('minus').onclick=()=>studio.move(0,0,.81)
  $('plus').onclick=()=>studio.move(0,0,1.23)
  $('body').onclick=e=>{
    const button=e.target.closest('[data-body]')
    if(!button || draft.body===+button.dataset.body) return
    // Keep each model's facial styling during an A/B comparison.
    // Only glasses are common to both sets of optional details.
    styles[draft.body]={trait:draft.face[2],hair:draft.face[1],hairColor:draft.hairColor,longHair:draft.longHair}
    const old=outfit(18,false,draft.body),next=outfit(18,false,+button.dataset.body)
    // Only switch untouched beach dyes. Preserve the nail preference
    // when trying the other body, including a deliberately natural finish.
    for(const k of parts) {
      if(draft[k][0]!==18 || bare(k)) continue
      for(const i of [1,2]) if(draft[k][i]===old[k][i]) draft[k][i]=next[k][i]
    }
    draft.body=+button.dataset.body
    const saved=styles[draft.body]
    draft.face[2]=saved?.trait??(draft.face[2]===3?3:0)
    draft.face[1]=saved?.hair??(draft.face[1]===old.face[1]?next.face[1]:draft.face[1])
    draft.longHair=saved?.longHair??false
    if(saved) draft.hairColor=saved.hairColor
    if(studio.focus==='hair') studio.aim('head')
    else if(!['set','head','top'].includes(studio.focus)) studio.aim('set')
    if(mode==='grid') switchMode('grid')
    else refresh()
  }
  $('tabs').onclick=e=>{
    const button=e.target.closest('[data-slot]')
    if(button) select(button.dataset.slot)
  }
  $('modes').onclick=e=>{
    const button=e.target.closest('[data-mode]')
    if(button) switchMode(button.dataset.mode)
  }
  list.onscroll=()=>{if(room.open && !list.hidden) studio.fill(list,slot,draft.body)}
  new ResizeObserver(list.onscroll).observe(list)
  list.onclick=e=>{
    if(e.target.closest('#wd-empty')) return $('heart').click()
    const item=e.target.closest('[data-id]')
    if(!item) return
    const suit=outfit(+item.dataset.id,guest(),draft.body)
    if(item.dataset.look) draft=unpack(item.dataset.look)
    else if(slot==='set') for(const k of parts) draft[k]=suit[k]
    else draft[slot]=suit[slot]
    refresh()
  }
  $('face').onclick=e=>{
    const cut=e.target.closest('[data-cut]')
    if(cut && draft.body) {
      draft.longHair=cut.dataset.cut==='1'
      studio.aim(draft.longHair && uniforms.canWearLongHair(draft)?'hair':'head')
      refresh()
    }
    const item=e.target.closest('[data-face]')
    if(item) {
      draft.face[item.dataset.face]=+item.dataset.value
      if(item.dataset.face==='1') draft.hairColor=null
      else if(studio.focus==='hair') studio.aim('head')
      refresh()
    }
  }
  $('cap').onclick=()=>{draft.head=outfit(1).head;studio.aim('hair');refresh()}
  $('hair-custom').oninput=$('hair-hex').oninput=e=>{
    if(!/^#?[a-fA-F0-9]{6}$/.test(e.target.value)) return
    draft.hairColor=parseInt(e.target.value.replace('#',''),16)
    refresh()
  }
  $('hair-hex').onblur=()=>{if(draft) $('hair-hex').value=$('hair-custom').value.toUpperCase()}
  $('dyes').onclick=e=>{
    const button=e.target.closest('[data-channel]')
    if(!button) return
    if(bare(slot)) {
      draft.gloves[2]=+(button.dataset.channel==='1')
      refresh()
    } else {
      channel=+button.dataset.channel
      refreshDye()
    }
  }
  $('swatches').onclick=e=>{
    const item=e.target.closest('[data-dye]')
    if(item) color(parseInt(item.dataset.dye,16))
  }
  $('custom').oninput=e=>color(parseInt(e.target.value.slice(1),16))
  $('hex').oninput=e=>{
    if(/^#?[a-fA-F0-9]{6}$/.test(e.target.value)) color(parseInt(e.target.value.replace('#',''),16))
  }
  $('hex').onblur=()=>{if(draft) $('hex').value='#'+hex(draft[base()][channel]).toUpperCase()}
  $('edit').oninput=e=>{
    if(!e.target.matches('[data-rgb]')) return
    const shift=16-8*Number(e.target.dataset.rgb)
    color((draft[base()][channel]&~(255<<shift))|(+e.target.value<<shift))
  }
  $('restore').onclick=()=>{
    for(const k of slot==='set'?parts:[slot]) {
      if(slot==='set' && bare(k)) continue
      draft[k]=outfit(draft[k][0],guest(),draft.body)[k]
    }
    refresh()
  }
  $('match').onclick=()=>{
    const [,a,b]=draft[base()]
    for(const k of parts) if(!bare(k)) draft[k]=[draft[k][0],a,b]
    studio.aim('set')
    refresh()
  }
  return {available,enter,close,openLobby,closeLobby,portrait,get open(){return room.open}}
})()
