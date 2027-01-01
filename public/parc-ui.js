// The garage only displays the host's catalogue and availability. A selected
// vehicle stays where its driver left it; boarding always happens on foot.
function createFleetUI() {
  const $=id=>document.getElementById(id)
  const style=document.createElement('style')
  style.textContent=`
#fleet-buttons{display:flex;align-items:center;gap:7px}
#fleet-toggle{display:flex;align-items:center;justify-content:center;gap:.45em;background:#1a303d;
 color:#f7fdff;border-color:#516e80;padding:.45em .75em;min-height:34px}
#fleet-toggle svg{width:1.45em;height:1.45em;color:#ffbd46}
#fleet-toggle kbd,#fleet-close kbd{font:bold .92em monospace;min-width:1.6em;padding:.08em .25em;border-width:1px 1px 2px}
@media (max-width:1180px),(max-height:560px){
 #fleet-buttons{display:grid;grid-template-columns:1fr;gap:2px}
 #fleet-buttons button{padding:1px 6px;font-size:12px;min-height:0;height:22px}
 #fleet-toggle kbd{font-size:10px}
 #fleet-toggle svg{height:15px}
}
@media(max-width:470px){
 #fleet-buttons button{font-size:10px;max-width:88px;padding:1px 3px}
 #fleet-toggle svg{display:none}
}
#fleet-route{position:absolute;top:2%;left:50%;transform:translateX(-50%);z-index:2;
 display:flex;gap:.68em;align-items:center;max-width:29%;font-size:clamp(11px,1.14vw,17px);
 border:1px solid #61899a;border-radius:8px;pointer-events:none;background:#0f2231f5;
 padding:.55em .86em;box-shadow:0 3px 8px #08121735;font-variant-numeric:tabular-nums}
#fleet-route svg{flex:none;width:1.62em;height:1.62em;color:#ffbf47}
#fleet-route small{display:block;color:#9bead4;font-size:.88em;font-weight:680}
#fleet-route strong{display:block;margin-top:.08em;line-height:1.23}
#view:has(#field-guide:not([hidden])) #fleet-route{left:72%}
@container (width >= 920px){
 body:not(.on-foot) #view:has(#job-hud:not([hidden])) #fleet-route{top:calc(2% + 6em)}
}
@container (width < 790px){
 #fleet-route{padding:.35em .53em;gap:.36em}
}
@container (width < 590px) and (height >= 190px){
 #fleet-route{top:calc(2% + 33px);max-width:48%}
}
@container (width < 590px) and (height < 190px){
 #fleet-route{font-size:10px;padding:.2em .33em;max-width:27%}
}
#fleet-dialog{--line:#344e5f;--accent:#ffbd46;--aqua:#8debd0;--muted:#bad0da;
 --gap:clamp(10px,1.5vw,19px);max-width:none;max-height:none;width:min(1030px,96vw);
 height:min(660px,94dvh);padding:0;overflow:hidden;background:#0e1e2a;color:#f4fafc;
 border:1px solid #53707e;border-radius:16px;box-shadow:0 20px 70px #0008;
 font-size:clamp(14px,1.23vw,16px);font-variant-numeric:tabular-nums;line-height:1.35}
#fleet-dialog::backdrop{background:#061421cd;backdrop-filter:blur(6px)}
#fleet-dialog[open]{display:flex;flex-direction:column}
#fleet-dialog button{font-size:inherit;color:#edf6fb;border:1px solid #4d6678;background:#1c3444;
 white-space:normal;line-height:1.2;font-weight:650;padding:.61em .84em}
#fleet-dialog button:focus-visible{outline:2px solid white;outline-offset:-3px}
#fleet-dialog button:enabled:hover{border-color:var(--aqua);filter:brightness(1.15)}
#fleet-dialog button:disabled{opacity:.63;cursor:default}
#fleet-head,#fleet-foot,#fleet-actions,#fleet-task,#fleet-budget,#fleet-close{display:flex;align-items:center;gap:.8em}
#fleet-head{padding:.92em var(--gap);border-bottom:1px solid var(--line);background:#152a38}
#fleet-head h2,#fleet-name{margin:0;font-size:1.57em;line-height:1.15;letter-spacing:-.02em}
#fleet-head>svg{width:2em;height:2em;color:var(--accent)}
#fleet-budget{margin-left:auto;color:var(--muted);gap:.52em}
#fleet-balance{font-size:1.1em;color:var(--aqua)}
#fleet-close{gap:.47em}
#fleet-dialog #fleet-close{padding:.42em .77em}
#fleet-body{display:grid;grid-template-columns:minmax(0,31fr) minmax(0,69fr);min-height:0;flex:1}
#fleet-list{padding:var(--gap);display:grid;grid-template-rows:repeat(7,minmax(45px,1fr));gap:.37em;
 overflow:auto;border-right:1px solid var(--line);scrollbar-width:thin}
#fleet-dialog #fleet-list button{display:flex;align-items:center;gap:.7em;padding:.35em .65em;text-align:left;
 background:transparent;border-color:transparent;min-width:0}
#fleet-dialog #fleet-list [aria-pressed=true]{background:#173d46;border-color:#68cbb7;box-shadow:inset 3px 0 #83ebce}
#fleet-dialog #fleet-list button:enabled:hover{background:#193947}
#fleet-list svg{width:3.37em;height:2.24em;flex:none}
#fleet-list small{display:block;margin-top:.25em;font-weight:540;font-size:.81em;color:var(--muted)}
#fleet-list [aria-pressed=true] small{color:var(--aqua)}
#fleet-list [data-next] small{color:var(--accent);font-weight:700}
#fleet-list [data-locked] small{color:#a7bac8}
#fleet-image #fleet-size{position:absolute;right:.7em;top:.82em;text-align:right;font:700 .8em/1.45 monospace;
 background:#102431ed;border-radius:.32em;padding:.2em .48em;letter-spacing:0;pointer-events:none}
#fleet-image #fleet-size span{display:block;color:#a6e8df}
#fleet-detail{display:flex;flex-direction:column;justify-content:space-between;overflow:auto;scrollbar-width:thin;
 padding:var(--gap);gap:.87em}
#fleet-specimen{display:grid;grid-template-columns:1.17fr 1fr;align-items:center;gap:var(--gap);flex:1}
#fleet-image{position:relative;display:grid;place-items:center;overflow:hidden;isolation:isolate;
 background:radial-gradient(ellipse at 42% 34%,#294b5d,#132d3d 72%);height:100%;min-height:144px;
 border:1px solid var(--line);border-radius:11px}
#fleet-image::before{content:'';position:absolute;inset:30% -120% -40%;transform:perspective(100px) rotateX(38deg);
 background:linear-gradient(90deg,#85cee821 1px,transparent 1px),linear-gradient(#85cee821 1px,transparent 1px);
 background-size:28px 28px;mask-image:linear-gradient(transparent,black)}
#fleet-image canvas,#fleet-image>svg{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
#fleet-image small{position:absolute;left:.88em;top:.82em;letter-spacing:.1em;
 font:700 .77em monospace;color:#c6e4ee}
#fleet-spin{position:absolute;right:.44em;bottom:.44em;display:flex;gap:3px}
#fleet-dialog #fleet-spin button{background:#122432dd;color:#e3f7ff;padding:.25em;
 width:2em;height:1.86em;font-weight:700;line-height:1}
#fleet-info small,#fleet-task-name{display:block;color:var(--aqua);font-weight:750;
 font-size:.8em;letter-spacing:.05em;text-transform:uppercase}
#fleet-name{margin:.26em 0;border:0;padding:0;color:white}
#fleet-info p,#fleet-task p{line-height:1.36;font-size:.92em;color:#d5e5ee}
#fleet-info #fleet-controls{margin-top:.7em;font-weight:670;color:#ffcf77}
#fleet-numbers{display:grid;grid-template-columns:repeat(4,1fr);margin:0;padding:.77em 0;
 border-block:1px solid var(--line)}
#fleet-numbers div{padding:0 .7em;border-left:1px solid var(--line)}
#fleet-numbers div:first-child{padding-left:0;border-left:0}
#fleet-numbers dt{color:var(--muted);font-size:.84em;font-weight:610}
#fleet-numbers dd{font-weight:760;font-size:1.12em;margin:.2em 0 0;white-space:nowrap}
#fleet-task{justify-content:space-between;background:#162f3d;border:1px solid #2a4d5b;
 padding:.77em 1em;border-radius:8px;gap:.56em}
#fleet-task-name{margin-bottom:.22em}
#fleet-task p{color:#e2f0f7}
#fleet-task button{flex:none;max-width:35%}
#fleet-dialog #fleet-mission{background:#1b4547;border-color:#509887;color:#b9fae7}
#fleet-actions{gap:.5em;flex-wrap:wrap}
#fleet-dialog #fleet-main{background:var(--accent);border-color:#ffcd75;color:#191810;flex:1}
#fleet-dialog #fleet-main:disabled{background:#29404c;border-color:#526671;color:#d7e5ea}
#fleet-service{flex:1}
#fleet-notice{display:block;color:var(--muted);line-height:1.28;min-height:1.28em;font-size:.89em}
#fleet-notice:is([data-state=warning],[data-state=blocked]){color:#ffcb83}
#fleet-notice[data-state=ok]{color:var(--aqua)}
#fleet-foot{padding:.78em var(--gap);justify-content:space-between;font-size:.82em;color:var(--muted);
 background:#132634;border-top:1px solid var(--line)}
#fleet-foot kbd{margin-right:.15em;font-size:1em;padding:.08em .27em;border-bottom-width:2px;min-width:1.3em}
#fleet-foot span:last-child{text-align:right}
@media(max-width:950px),(max-height:625px){
 #fleet-dialog{font-size:13px;--gap:12px}
 #fleet-head{padding:.7em var(--gap)}
 #fleet-detail{gap:.65em}
 #fleet-list svg{width:2.8em;height:2em}
 #fleet-dialog #fleet-list button{padding:.28em .55em}
 #fleet-list small{margin-top:.14em}
 #fleet-foot{padding:.6em var(--gap)}
}
@media(max-width:760px),(max-height:500px){
 #fleet-dialog{font-size:12px;--gap:8px;border-radius:11px;width:98vw;height:97dvh}
 #fleet-head{gap:.5em;padding:.43em var(--gap)}
 #fleet-head h2,#fleet-name{font-size:1.38em}
 #fleet-detail{gap:.51em}
 #fleet-list{grid-template-rows:repeat(7,minmax(34px,1fr));gap:3px}
 #fleet-dialog #fleet-list button{gap:.48em;padding:.18em .5em}
 #fleet-list small{font-size:.88em}
 #fleet-list svg{width:2.2em}
 #fleet-numbers{padding:.55em 0}
 #fleet-numbers dd{font-size:1em}
 #fleet-numbers dt,#fleet-info p,#fleet-task p{font-size:.95em}
 #fleet-numbers div{padding:0 .44em}
 #fleet-task{padding:.48em .67em}
 #fleet-image{min-height:118px}
 #fleet-dialog button{padding:.49em .65em}
 #fleet-specimen{grid-template-columns:.94fr 1fr}
 #fleet-foot{font-size:.9em;padding:.56em var(--gap)}
}
@media (max-width:670px),(max-height:440px){
 #fleet-list svg,#fleet-foot span:last-child{display:none}
 #fleet-foot{justify-content:space-around}
}
@media(max-height:380px){
 #fleet-foot,#fleet-head>svg,#fleet-image small,#fleet-image #fleet-size{display:none}
 #fleet-dialog{--gap:5px}
 #fleet-list{grid-template-rows:repeat(7,minmax(33px,1fr))}
 #fleet-image{min-height:80px}
 #fleet-detail{gap:.3em}
 #fleet-numbers{padding:.32em 0}
 #fleet-dialog #fleet-info p,#fleet-dialog #fleet-task p{font-size:.92em;line-height:1.2}
 #fleet-name{font-size:1.16em;margin:.2em 0}
 #fleet-dialog #fleet-list button{font-size:11px}
 #fleet-info #fleet-controls{margin-top:.23em}
}
@media(max-width:565px){
 #fleet-head>svg,#fleet-budget span,#fleet-foot,#fleet-list svg{display:none}
 #fleet-body{grid-template-columns:100%;grid-template-rows:auto minmax(0,1fr)}
 #fleet-list{display:flex;border:0;border-bottom:1px solid var(--line);padding-bottom:4px}
 #fleet-dialog #fleet-list button{flex:0 0 10.8em;padding:.5em .7em}
 #fleet-specimen{grid-template-columns:1fr;flex:none}
 #fleet-image{height:min(22dvh,176px)}
 #fleet-numbers{grid-template-columns:repeat(2,1fr);gap:8px 0}
 #fleet-numbers div:nth-child(odd){padding-left:0;border:0}
 #fleet-dialog #fleet-task{align-items:flex-start}
}
`
  document.head.append(style)
  const colors={base:'#ffb629',elec:'#23d3c4',gerbeur:'#ff716b',retract:'#51b6fa',diesel:'#ff8b38',
    pince:'#c788ff',tracteur:'#dfec83'}
  const short={base:'Chariot',elec:'Transpalette',gerbeur:'Gerbeur',retract:'Rétractable',diesel:'Thermique',
    pince:'Pinces',tracteur:'Tracteur'}
  function icon(id) {
    const low=id==='elec' || id==='gerbeur',tow=id==='tracteur'
    const cab=tow?'M12 19V5H30L35 19Z':low?'':'M7 17L10 4H26L31 17'
    const front=tow?'M3 24H8M5 22V26':id==='pince'?'M33 8V24M34 14H46V23H34Z':
      (id==='elec'?'M13 18L9 9L5 9':'M33 5V26')+'M29 26H47'
    return `<svg viewBox="0 0 50 32" aria-hidden="true" color="${colors[id]}">
      <g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round">
      <path d="${front}"/>${cab?`<path d="${cab}"/>`:''}
      ${id==='diesel'?'<path d="M4 20V8H6"/>':id==='gerbeur'?'<path d="M29 6V21M14 11V17H20"/>':''}
      </g>
      <rect x="${low?11:5}" y="${id==='elec'?16:14}" width="${low?18:tow?34:25}" height="11" rx="3" fill="currentColor"/>
      <path d="M15 19H22" stroke="#132432" stroke-width="2"/>
      <g stroke="#c1d4e0" fill="#182632" stroke-width="2">
        <circle cx="${low?16:11}" cy="25" r="4"/>
        <circle cx="${tow?33:low?39:26}" cy="25" r="${low?2.4:5}"/>
      </g>
    </svg>`
  }
  const building=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linejoin="round" aria-hidden="true"><path d="M2 21V7l10-4 10 4v14h-4V10H6v11ZM6 14h12M6 17h12"/></svg>`
  const panel=document.createElement('dialog')
  panel.id='fleet-dialog'
  panel.setAttribute('aria-labelledby','fleet-title')
  panel.innerHTML=`<div id="fleet-head">${building}<h2 id="fleet-title">Garage sud</h2>
      <div id="fleet-budget"><span></span><strong id="fleet-balance"></strong></div>
      <button id="fleet-close">Fermer <kbd>P</kbd></button>
    </div>
    <div id="fleet-body">
      <div id="fleet-list" role="group" aria-label="Véhicules du parc"></div>
      <div id="fleet-detail">
        <div id="fleet-specimen">
          <div id="fleet-image" role="group" aria-label="Aperçu du véhicule">
            <small></small>
            <span id="fleet-size" title="Châssis hors fourches et rayon de braquage en mode lent à vide"><span></span><span></span></span>
            <div id="fleet-spin">
              <button aria-label="Tourner le modèle vers la gauche" data-turn="-1">↶</button>
              <button aria-label="Tourner le modèle vers la droite" data-turn="1">↷</button>
            </div>
          </div>
          <div id="fleet-info">
            <small id="fleet-status"></small><h3 id="fleet-name"></h3>
            <p id="fleet-description"></p><p id="fleet-controls"></p>
          </div>
        </div>
        <dl id="fleet-numbers">
          <div><dt>Capacité</dt><dd id="fleet-capacity"></dd></div>
          <div><dt>Levée</dt><dd id="fleet-lift"></dd></div>
          <div><dt>1re / 2e · km/h</dt><dd id="fleet-speed"></dd></div>
          <div><dt id="fleet-source"></dt><dd id="fleet-energy"></dd></div>
        </dl>
        <div id="fleet-task">
          <div><strong id="fleet-task-name"></strong>
            <p id="fleet-mission-text"></p>
          </div>
          <button id="fleet-mission" data-action="mission" aria-describedby="fleet-mission-text"></button>
        </div>
        <div id="fleet-actions">
          <button id="fleet-main" aria-describedby="fleet-notice"></button>
          <button id="fleet-service" data-action="service"></button>
          <button id="fleet-cancel" hidden>Annuler</button>
        </div>
        <div id="fleet-notice" role="status"></div>
      </div>
    </div>
    <div id="fleet-foot">
      <span><kbd>↑</kbd> <kbd>↓</kbd> Choisir</span><span><kbd>Tab</kbd> Actions</span>
      <span><kbd>Entrée</kbd> Valider</span><span id="fleet-mode"></span>
    </div>`
  document.body.append(panel)
  const buttons=document.createElement('div')
  buttons.id='fleet-buttons'
  buttons.innerHTML=`<button id="fleet-toggle" aria-keyshortcuts="P" aria-haspopup="dialog"
    aria-controls="fleet-dialog">${building}Garage <kbd>P</kbd></button>`
  $('restart').before(buttons)
  buttons.append($('restart'))
  const route=document.createElement('aside')
  route.id='fleet-route'
  route.hidden=true
  route.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1L22 22L12 17L2 22Z"/></svg>
    <div><small></small><strong></strong></div>`
  $('view').append(route)
  const needle=route.firstElementChild,lead=route.querySelector('small'),label=route.querySelector('strong')
  const rows=new Map(),list=$('fleet-list'),image=$('fleet-image')
  const primary=$('fleet-main'),service=$('fleet-service'),mission=$('fleet-mission')
  const note=$('fleet-notice'),cancel=$('fleet-cancel')
  const text=(node,value)=>{if(node.textContent!==value) node.textContent=value}
  const set=(id,value)=>text($('fleet-'+id),value)
  const spec=id=>yard.catalog.find(v=>v.id===id)
  const amount=n=>euros.format(n)
  const distance=d=>d.toFixed(1).replace('.',',')+' m'
  let selected,confirming,waiting,angle=0,displayed='',stamp=0
  for(const item of yard.catalog) {
    const row=document.createElement('button')
    row.dataset.vehicle=item.id
    row.setAttribute('aria-controls','fleet-detail')
    row.innerHTML=icon(item.id)+'<span><strong></strong><small></small></span>'
    row.querySelector('strong').textContent=item.name
    row.onclick=()=>choose(item.id)
    list.append(row)
    rows.set(item.id,row)
  }

  // Render on demand, never a second animation loop. The meshes share the
  // depot's paint and tyres, but are never attached to the live vehicle.
  const models=new Map()
  let showroom
  function studio() {
    const gl=new THREE.WebGLRenderer({alpha:true,antialias:true})
    gl.setSize(520,360,false)
    gl.domElement.setAttribute('aria-hidden','true')
    gl.toneMapping=THREE.AgXToneMapping
    gl.toneMappingExposure=1.12
    image.prepend(gl.domElement)
    const scene=new THREE.Scene()
    const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,80)
    scene.add(new THREE.HemisphereLight(0xfffaf0,0x93bdde,2.2))
    for(const [x,y,z,tint,power] of [[4,7,5,0xffeed9,3.1],[-3,4,-3,0x9bc9ff,2.7]]) {
      const beam=new THREE.DirectionalLight(tint,power)
      beam.position.set(x,y,z)
      scene.add(beam)
    }
    const turntable=new THREE.Group()
    const pad=document.createElement('canvas')
    pad.width=pad.height=128
    const ctx=pad.getContext('2d'),shade=ctx.createRadialGradient(64,64,5,64,64,64)
    shade.addColorStop(0,'#000c')
    shade.addColorStop(.63,'#0007')
    shade.addColorStop(1,'#0000')
    ctx.fillStyle=shade
    ctx.fillRect(0,0,128,128)
    const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),
      new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(pad),transparent:true,depthWrite:false}))
    shadow.rotation.x=-Math.PI/2
    scene.add(turntable)
    camera.position.set(3.2,2.31,5.8)
    camera.lookAt(0,0,0)
    return {gl,scene,camera,turntable,shadow}
  }
  function preview(id) {
    if(displayed===id) return
    if(displayed) angle=id==='tracteur'?1.21:0
    displayed=id
    const model=models.get(id) || fleetVisuals.preview(id)
    if(!model) return
    models.set(id,model)
    showroom??=studio()
    const {gl,scene,camera,turntable,shadow}=showroom
    turntable.clear().add(model,shadow)
    model.position.set(0,0,0)
    const bounds=new THREE.Box3().setFromObject(model)
    model.position.sub(bounds.getCenter(new THREE.Vector3()))
    turntable.rotation.y=angle
    const size=bounds.getSize(new THREE.Vector3())
    shadow.position.set(model.position.x,bounds.min.y+model.position.y,0)
    shadow.scale.set(4.2,size.z*1.6,1)
    const h=Math.max(size.y*.56+size.z*.25,size.x*.43)
    camera.top=h;camera.bottom=-h
    camera.right=h*520/360;camera.left=-camera.right
    camera.updateProjectionMatrix()
    gl.render(scene,camera)
  }
  function status(item) {
    if(!yard.owned(item.id)) return (item===yard.nextPurchase()?'Prochain · ':'Verrouillé · ')+amount(item.price)
    if(item.id===yard.current()) return walking.active?'Votre engin':'Au volant'
    const p=yard.position(item.id)
    if(!p) return 'En réserve'
    if(p.active) return 'Partenaire'
    const bay=yard.home(item.id)
    return Math.hypot(p.x-bay.x,p.z-bay.z)<.55?'Au garage':'Stationné'
  }
  function notice(value,state='') {
    text(note,value)
    note.dataset.state=state
  }
  function render() {
    const item=spec(selected)
    const v=yard.position(selected)
    const owned=yard.owned(selected),current=yard.current()===selected
    const cash=careerMode?statement(shift.day).cash:0
    const job=yard.job,ongoing=job?.id===selected && !job.done
    const type=owned?'select':'buy',cost=owned?yard.cost(selected):item.price
    const why=yard.reason(selected,type),blocked=yard.reason(selected,'mission')
    const repair=owned?yard.reason(selected,'service'):''
    text($('fleet-budget').firstElementChild,careerMode?'Solde':'Parc')
    set('balance',careerMode?amount(cash):'Essai libre')
    set('mode',lanRole?'En réseau · Temps réel':'Simulation en pause')
    const next=yard.nextPurchase()
    for(const entry of yard.catalog) {
      const row=rows.get(entry.id)
      row.toggleAttribute('data-next',entry===next)
      row.toggleAttribute('data-locked',!yard.owned(entry.id) && entry!==next)
      row.setAttribute('aria-pressed',String(selected===entry.id))
      row.tabIndex=selected===entry.id?0:-1
      text(row.querySelector('small'),yard.place(entry.id)+' · '+status(entry))
    }
    text(image.querySelector('small'),'PLACE '+yard.place(item.id))
    const dim=m=>m.toFixed(2).replace('.',',')
    text($('fleet-size').firstElementChild,dim(item.length)+' × '+dim(item.width)+' m')
    text($('fleet-size').lastElementChild,'Rayon Maj · '+dim(item.radius)+' m')
    const state=!owned?(item===next?'Prochain achat':'Verrouillé'):status(item)+(v?' · Usure '+Math.round(v.wear)+' %':'')
    set('status',(careerMode?String(yard.catalog.indexOf(item)+1)+' / 7 · ':'')+state)
    set('name',item.name)
    set('description',item.desc)
    set('controls',item.controls)
    set('capacity',item.capacity?item.capacity.toLocaleString('fr-FR')+' kg':'—')
    set('lift',item.lift?distance(item.lift):'—')
    set('speed',item.speed.toLocaleString('fr-FR')+' / '+item.secondSpeed)
    set('source',v?(item.fuel?'Réservoir':'Batterie'):'Motorisation')
    set('energy',v?Math.round(v.energy)+' %':item.fuel?'Diesel':'Électrique')
    $('fleet-task').hidden=!item.mission
    const taskName=ongoing?'Défi en cours':job?.id===selected && job.done?'Défi réussi':'Défi'
    set('task-name',taskName+(careerMode?' · '+amount(ongoing?job.reward:item.reward):''))
    set('mission-text',ongoing && job.progress && job.progress!==item.mission?item.mission+' · '+job.progress:item.mission)
    mission.textContent=ongoing?'Abandonner':'Lancer le défi'
    mission.disabled=!!blocked || !!waiting || !!confirming
    mission.title=blocked
    primary.dataset.action=type
    primary.textContent=!owned?(item===next?'Acheter · '+amount(item.price):'Verrouillé'):
      current && !walking.active?'Au volant':v?'Rejoindre à pied':'Livrer'
    primary.disabled=!!why || !!waiting
    primary.title=why
    service.hidden=!owned || !!confirming
    service.disabled=!!repair || !!waiting
    service.title=repair
    service.textContent=(item.fuel?'Révision et plein':'Entretien')+(cost && careerMode?' · '+amount(cost):'')
    cancel.hidden=!confirming
    if(confirming) {
      const action=confirming.type
      const quote=action==='mission'?'Abandonner le défi ?':action==='buy'?
        'Acheter cet engin pour '+amount(item.price)+' ?':'Effectuer l’entretien pour '+amount(cost)+' ?'
      const caution=action==='buy' && bankrupt(cash-item.price)
      notice(caution?quote+' Attention, solde insuffisant pour commander un colis.':quote,'warning')
      primary.dataset.action=action
      primary.disabled=!!yard.reason(selected,action)
      primary.textContent='Confirmer'
    } else if(!note.dataset.state || note.dataset.state==='blocked') {
      const reason=why || (job && !job.done && job.id!==selected?blocked:'')
      const detail=reason || (v?'Rejoignez le flanc du véhicule à pied, puis appuyez sur X pour monter.':
        'Livraison en place '+yard.place(item.id)+'. Si elle est occupée, l’engin reste en réserve.')
      notice(detail,reason?'blocked':'')
    }
    preview(item.id)
  }
  function choose(id,focus=true) {
    if(waiting) return
    selected=id
    confirming=null
    notice('')
    $('fleet-detail').scrollTop=0
    render()
    if(focus) {
      const row=rows.get(id)
      row.focus({preventScroll:true})
      row.scrollIntoView({block:'nearest',inline:'nearest'})
    }
  }
  function result(reply) {
    const type=waiting
    waiting=null
    if(!panel.open) return
    if(reply.ok && (type==='select' || type==='mission')) {
      close()
      update()
      return
    }
    notice(reply.text || (reply.ok?'Action effectuée.':'Action indisponible.'),reply.ok?'ok':'warning')
    render()
    if(!primary.disabled) primary.focus()
  }
  function act(type) {
    if(waiting) return
    const why=yard.reason(selected,type)
    if(why) {notice(why,'warning');return}
    const abandon=type==='mission' && yard.job?.id===selected && !yard.job.done
    const price=type==='service' && careerMode?yard.cost(selected):type==='buy'?spec(selected).price:0
    if((abandon || price>0) && (!confirming || confirming.type!==type || confirming.price!==price)) {
      confirming={type,price}
      render()
      primary.focus()
      return
    }
    if(confirming?.type==='mission' && !abandon) return choose(selected)
    confirming=null
    waiting=abandon?'cancel':type
    const response=yard.action(selected,type)
    if(lanRole==='guest' && lanPendingOrder?.action==='vehicle') {
      notice('Demande envoyée à l’hôte…','pending')
      render()
    } else result(response)
  }
  function open() {
    if(!mayWork()) return
    if(!front.hidden || benchmarkScene || document.querySelector('dialog[open]')) return
    cancelRecovery()
    keys.clear()
    panel.showModal()
    syncDriverPointer()
    effects.play('open',.61)
    if(waiting) render()
    else choose(yard.target?.id || yard.current())
  }
  function close() {
    if(!panel.open) return
    keys.clear()
    panel.close()
    confirming=null
    syncDriverPointer()
    document.activeElement.blur()
  }
  function reset() {
    close()
    waiting=selected=null
    route.hidden=true
  }
  $('fleet-toggle').onclick=open
  $('fleet-close').onclick=close
  panel.oncancel=e=>{e.preventDefault();close()}
  cancel.onclick=()=>choose(selected)
  for(const button of [primary,mission,service]) button.onclick=()=>act(button.dataset.action)
  function turn(step) {
    angle+=step*Math.PI/6
    displayed=''
    preview(selected)
  }
  for(const button of panel.querySelectorAll('[data-turn]')) button.onclick=()=>turn(+button.dataset.turn)
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey || e.altKey || e.metaKey) return
    const toggle=e.key.toLowerCase()==='p'
    if(!panel.open && (!toggle || !front.hidden || document.querySelector('dialog[open]'))) return
    e.stopImmediatePropagation()
    if(toggle || e.key==='Escape') {
      e.preventDefault()
      if(e.repeat) return
      if(!panel.open) open()
      else if(confirming && !toggle) choose(selected)
      else close()
      return
    }
    if(e.key==='ArrowLeft' || e.key==='ArrowRight') {
      e.preventDefault()
      if(!e.repeat) turn(e.key==='ArrowRight'?1:-1)
    } else if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)) {
      e.preventDefault()
      const a=yard.catalog,n=a.length,i=a.indexOf(spec(selected))
      const index=e.key==='Home'?0:e.key==='End'?n-1:(i+(e.key==='ArrowDown'?1:n-1))%n
      choose(a[index].id)
    } else if(e.key==='Enter' && (e.repeat || list.contains(e.target))) {
      e.preventDefault()
      if(!e.repeat) primary.click()
    }
  },true)

  function update() {
    if(panel.open && performance.now()-stamp>240) {
      stamp=performance.now()
      render()
    }
    const p=walking.state,id=yard.current()
    const staff=p && depotPlan.staff(p.x,p.z)
    $('fleet-toggle').hidden=!mayWork()
    if(p) text($('walk-meter').querySelector('small'),!mayWork()?'POINTEUSE':staff?(p.z<16?'SORTIE':'GARAGE'):short[id].toUpperCase())
    const wanted=yard.target
    const dest=wanted || yard.goal
    route.hidden=!dest || !!staff || !!p?.fall || !!benchmarkScene
    if(route.hidden) return
    const tractor=!p && !wanted && id==='tracteur'
    const origin=tractor?(yard.coupled?yard.motion().trailer:{x:x-1.20*Math.cos(heading),z:z-1.20*Math.sin(heading)}):p
    const fromX=origin?origin.x:x,fromZ=origin?origin.z:z
    let dx=dest.x-fromX,dz=dest.z-fromZ
    const range=Math.hypot(dx,dz)
    // Guide through the opening instead of leading the driver into the
    // partition when approaching a bay diagonally from the warehouse.
    const door=depotPlan.approach
    const detour=(fromZ-south)*(dest.z-south)<0 &&
      Math.abs(fromX+dx*(south-fromZ)/dz-door.x)>door.w-(p ? .45 : 1.15)
    if(detour) {dx=door.x-fromX;dz=south-fromZ}
    // Keep the arrow in screen space, including side glances and overhead views.
    const m=(p?walking.camera:wide===driverView?driver:camera).matrixWorld.elements
    const angle=Math.atan2(dx*m[0]+dz*m[2],dx*m[2]-dz*m[0])
    needle.style.transform='rotate('+angle.toFixed(3)+'rad)'
    const guest=lanRole==='guest'
    const taken=wanted?.active && wanted.guest!==guest
    const board=wanted && p && !taken && range<2.2 && passages.boardingPoint(p.x,p.z,guest,wanted)
    const action=taken?'Partenaire':wanted && !p?'X · Descendre':detour?'Porte sud':
      !wanted?'Défi':board?'X · Monter':'À pied'
    text(lead,action+' · '+distance(detour?Math.hypot(dx,dz):range))
    text(label,wanted?yard.place(wanted.id)+' · '+short[wanted.id]:dest.label)
  }
  function hint() {
    if(walking.active) return ''
    const v=spec(yard.current())
    if(yard.job?.id===v.id && !yard.job.done) return yard.job.progress+' · '+v.controls
    if(['base','gerbeur','diesel'].includes(v.id) || cargo && v.id!=='pince' && v.id!=='retract') return ''
    return v.name+' · '+v.controls
  }
  return {get open(){return panel.open},close,reset,update,hint,result}
}
