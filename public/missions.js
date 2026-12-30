// F2 shares the same job rules, placements and controls as the career.
const handlingView=(()=>{
  const $=id=>document.getElementById(id)
  const dialog=$('job-dialog'),list=$('job-list'),offer=$('job-offer')
  const hud=$('job-hud'),needle=$('job-arrow')
  const chooser=$('semi-bay')
  const gear=$('semi-gear')
  let selected=7,bay,singleAuto=false,pairDrive=0
  const drive=()=>semi.double({id:selected})?pairDrive:singleAuto?semi.bit(semi.primary({dock:bay})):0
  gear.onchange=()=>{
    if(semi.double({id:selected})) pairDrive=+gear.value
    else singleAuto=!!+gear.value
    select(selected)
  }
  function equipmentText(j) {
    return semi.bays(j).map(d=>d.id+' · '+semi.mode(j,d)).join('  /  ')
  }
  function instructions(j) {
    const task=handling.definition(j)
    if(!j.drive || semi.double(j)) return task.brief
    if(task.kind==='unload') return 'Le tapis sort M01 puis M02. Reprenez chaque palette au seuil et rangez-la sur son repère.'
    if(task.kind==='swap') return 'Retirez M01 du tapis, puis déposez M02 et M03 à tour de rôle. Reculez entre les transferts.'
    return 'Déposez M01, puis M02 et M03 sur le tapis. Reculez après chaque dépose. Le camion range les palettes.'
  }
  const icons=[
    'M3 5h18v14H3zM9 5v14m6-14v14M3 12h18',
    'M3 8h17l-4-4m4 12H3l4 4',
    'M12 3 2 20h20L12 3Zm0 6v4m0 3v.2',
    'M12 3 2 8l10 5 10-5-10-5ZM2 8v9l10 5 10-5V8m-10 5v9M7 6l10 5',
    'M4 17V8h14v9H4Zm0-6H2v4h2m14-4h4v4h-4M7 6V4h7v4M2 20h19M8 11v3m3-3v3m3-3v3',
    'M7 3H3v4m14-4h4v4M3 17v4h4m10 0h4v-4M7 8v8m3-8v8m4-8v8m3-8v8',
    'M2 11h8v8H2zm12-5h8v13h-8zM1 22h22M6 11v3m12-8v4'
  ]
  const trailerIcon='M2 5h13v12H2zM15 10h4l3 4v3h-7M8 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0M21 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0'
  const jobs=handling.catalog.map((t,i)=>`<button data-job="${i}" class="${semi.is({id:i})?'semi':''}"><b>${String(i+1).padStart(2,'0')}</b>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"
      stroke-linecap="round" aria-hidden="true"><path d="${icons[i] || trailerIcon}"/></svg>${t.name}</button>`).join('')
  let field=false,station=0
  const symbols=[
    'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM15 18l2 2 4-5',
    icons[5],
    'M3 6h18v13H3zM8 6v13m8-13v13M3 12h18',
    'M2 3h4l4 14h12M7 17h3M8 20h1m10 0h1M12 14V8h8v6z',
    'M4 20a2 2 0 0 1 0-3l8-8a6 6 0 0 1 7-7l-4 4 3 3 4-4a6 6 0 0 1-7 7l-8 8a2 2 0 0 1-3 0Z',
    'M14 2 4 14h7l-1 8 10-13h-7Z',
    'M3 21V3h18v18M6 7h12M6 11h12M6 15h12',
    'M2 19h20M2 7h6v6H2zM11 8l5 4 2-3m-7 7 5-4 5 3M17 5a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
    'M15 3v5m5-5v5m-8 0h11v2a5.5 5.5 0 0 1-11 0zM17.5 16v1a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-3M7 3 2 9h6l-5 5'
  ]
  const stations=floorWork.sessions.map(([label],i)=>`<button data-field="${i}"><b>${i?'0'+i:'★'}</b>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"
      stroke-linecap="round" aria-hidden="true"><path d="${symbols[i]}"/></svg>${label}</button>`).join('')
  function stationView(n) {
    station=n
    for(const button of list.children) button.setAttribute('aria-pressed',String(+button.dataset.field===n))
    chooser.hidden=$('semi-drive').hidden=true
    const [title,brief]=floorWork.sessions[n]
    if(n===8) {
      $('job-map').innerHTML=`<rect width="440" height="216" rx="8" fill="#10242f"/>
        <g stroke-linejoin="round" stroke-linecap="round" stroke-width="3">
          <path d="M92 154v13c0 25 90 18 105 3 27-27 21-70 66-70" stroke="#8dedcd" fill="none" stroke-dasharray="4 7"/>
          <rect x="44" y="46" width="70" height="109" rx="8" stroke="#8dedcd" fill="#1e5b54"/>
          <rect x="54" y="56" width="50" height="37" rx="3" fill="#10242f"/>
          <path d="M83 60 69 77h10l-4 13 14-18H79z" fill="#8dedcd"/>
          <path d="M340 136V72h-22l-22 33h-56v47h128V92h-12v57h52" stroke="#ffbf47" fill="#71552b"/>
          <g fill="#10242f" stroke="#a2bcc8">
            <circle cx="264" cy="151" r="15"/><circle cx="333" cy="151" r="19"/>
          </g>
          <circle cx="264" cy="113" r="8" fill="#8dedcd" stroke="#10242f"/>
          <path d="M264 92V49h-42" stroke="#8dedcd" fill="none"/>
        </g>
        <g font-family="system-ui" font-weight="700" font-size="15" fill="#8dedcd">
          <text x="44" y="33">1 · Borne</text><text x="154" y="36">2 · Prise arrière gauche</text>
        </g>`
      $('job-summary').innerHTML=`<small>4 GESTES · SOLO OU LAN</small><h3>${title}</h3>
        <p>${brief}</p><p class="job-keys"><span><kbd>Clic droit</kbd>Manipuler la fiche</span>
        <span><kbd>X</kbd>Remonter à bord</span><span><kbd>F2</kbd>Relancer l’essai</span></p>`
      return
    }
    if(n===7) {
      $('job-map').innerHTML=`<rect width="440" height="216" rx="8" fill="#10242f"/>
        <g transform="translate(24 42)">
          <path d="M0 0H212V132H0Z" fill="#273c49" stroke="#90a8b2" stroke-width="3"/>
          <path d="M12 66H206" stroke="#57707b" stroke-width="116" stroke-dasharray="9 6"/>
          <rect x="34" y="26" width="82" height="80" rx="4" fill="#daaa73" stroke="#ffe0a2" stroke-width="2"/>
          <path d="M75 26v80" stroke="#a5764a" stroke-width="10"/>
          <path d="M149 49l16 17-16 17m25-34 16 17-16 17" stroke="#ffbf47" stroke-width="5" fill="none"/>
          <circle cx="266" cy="66" r="13" fill="#ffbf47"/>
          <path d="M266 9v20m-8-10 8-10 8 10m-8 104v-20m-8 10 8 10 8-10" stroke="#8bf1dc" stroke-width="3" fill="none"/>
          <text x="298" y="72" fill="#ffcf77" font-size="16" font-weight="700">VOUS</text>
        </g>`
      $('job-summary').innerHTML=`<small>ESSAI LIBRE · SOLO OU LAN</small><h3>${title}</h3>
        <p>${brief}</p><p class="job-keys"><span><kbd>Q / D</kbd>Se décaler</span><span><kbd>F2</kbd>Relancer l’essai</span></p>`
      return
    }
    const steps=floorWork.course(n)
    const points=[[70,61],[219,61],[368,61],[368,158],[219,158],[70,158]]
    const names=['Étiquette','Protection','Transpalette','Pompe','Énergie 07','Quai E04']
    $('job-map').innerHTML=`<defs><pattern id="field-grid" width="12" height="12" patternUnits="userSpaceOnUse">
      <circle cx="6" cy="6" r=".8" fill="#294556"/></pattern></defs>
      <rect width="440" height="216" rx="8" fill="url(#field-grid)"/>
      <path d="M70 52H368V149H70" fill="none" stroke="#69899a" stroke-dasharray="4 5" stroke-width="2"/>`+
      points.map(([x,y],i)=>{
        const color=(!n || i+1===n)?'#8bf1dc':'#6e8996'
        return `<g transform="translate(${x} ${y-9})" stroke="${color}">
          <circle r="23" fill="#153642" stroke-width="1.5"/>
          <path transform="translate(-12 -12)" d="${symbols[i+1]}" stroke-width="1.9" fill="none" stroke-linejoin="round"/>
          <text y="41" stroke="none" fill="${color}" text-anchor="middle" font-family="system-ui" font-weight="650" font-size="12">${i+1} · ${names[i]}</text></g>`
      }).join('')
    const keys=[['Molette',n===3?'Choisir le transpalette':'Choisir l’outil']]
    if(n!==3) keys.push(['Clic droit','Utiliser l’outil'])
    if(!n || n===1 || n===5) keys.push(['R','Changer de geste'])
    if(!n || n===3) keys.push(['E','Sortir / ranger le transpalette'],['Espace','Lever / baisser'])
    if(!n || n===1 || n===2) keys.push(['I','Fermer la fiche'])
    $('job-summary').innerHTML=`<small>${steps.length} GESTES  ·  SOLO OU LAN</small><h3>${title}</h3>
      <p>${brief}</p><p class="job-keys">${keys.map(([key,label])=>
        `<span><kbd>${key}</kbd>${label}</span>`).join('')}</p>`
  }
  function tab(foot) {
    field=foot
    $('job-tab').setAttribute('aria-pressed',String(!field))
    $('field-tab').setAttribute('aria-pressed',String(field))
    $('job-heading').textContent=field?'Travail à pied':'Missions et semi-remorques'
    $('job-start').textContent=field?'Démarrer l’exercice':'Démarrer la mission'
    list.innerHTML=field?stations:jobs
    select(field?station:selected)
  }
  $('job-tab').onclick=()=>tab(false)
  $('field-tab').onclick=()=>tab(true)
  list.innerHTML=jobs
  function select(index) {
    if(field) return stationView(index)
    selected=index
    const task=handling.catalog[index]
    for(const button of list.children) button.setAttribute('aria-pressed',String(+button.dataset.job===index))
    const j={id:index,layout:0}
    $('semi-drive').hidden=!semi.is(j)
    chooser.hidden=!semi.is(j) || semi.double(j)
    if(!chooser.hidden) j.dock=bay
    const {from,to}=handling.plan(j)
    if(semi.is(j)) {
      for(const b of chooser.children) b.setAttribute('aria-pressed',String(b.dataset.bay===semi.primary(j).id))
      const options=semi.double(j)?['Deux camions sans tapis','E03 tapis · E04 chariot','E03 chariot · E04 tapis','Deux tapis embarqués']:
        ['Au chariot','Tapis embarqué']
      gear.innerHTML=options.map((name,i)=>`<option value="${i}">${name}</option>`).join('')
      gear.value=String(semi.double(j)?pairDrive:Number(singleAuto))
      j.drive=drive()
      $('job-map').innerHTML=semiDiagram(index,j.dock,j.drive)
      $('job-summary').innerHTML=`<small>${semi.double(j)?'E03 + E04':semi.primary(j).id}  ·  ${from.length} PALETTES  ·  SOLO OU LAN</small>
        <h3>${task.name}</h3><p>${instructions(j)}</p>
        <p>${semi.double(j)?equipmentText(j):j.drive?'Tapis embarqué · Restez dans le dépôt.':'Plancher plat · Entrez au chariot, fourches basses.'}</p>`
      return
    }
    const px=x=>220+x*15,py=z=>139+z*6.2
    const mint='#87edd5',gold='#ffbf47'
    const text=(x,y,t,color='#94aeba')=>`<text x="${x}" y="${y}" fill="${color}" text-anchor="middle" font-family="system-ui" font-size="12" font-weight="700">${t}</text>`
    let map=`<defs><pattern id="grid-points" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r=".9" fill="#264051"/></pattern></defs>
      <rect width="440" height="216" fill="url(#grid-points)"/>
      <path d="M37 9H403V189H37Z" stroke="#516578" fill="none"/>
      <path d="M39 59H400 M39 142H400" stroke="#40596a" stroke-dasharray="6 6"/>`
    for(const [i,row] of storageRows.slice(0,2).entries()) {
      map+=text(21,py(row.z)+4,i?'B':'A','#d2e0eb')
      for(const b of row.bays) map+=`<rect x="${px(b.x)-27}" y="${py(b.z)-12}" width="54" height="24" rx="3" fill="#192f3e" stroke="#355367"/>`+
        text(px(b.x),py(b.z)+4,b.id)
    }
    const point=(p,i,color)=>{
      const x=px(p.x),y=py(p.z)
      return `<rect x="${x-22}" y="${y-11}" width="44" height="22" rx="3" fill="${color}"/>`+
        text(x,y+4,handling.ref(i),'#0a1a21')
    }
    for(const [i,p] of from.entries()) {
      const t=to[i]
      if(t) {
        const mid=(py(t.z)+py(p.z))/2+(p.z===t.z?30:0)
        map+=`<path d="M${px(p.x)} ${py(p.z)}V${mid}H${px(t.x)}V${py(t.z)}" fill="none" stroke="${gold}" stroke-width="2" stroke-dasharray="4 4"/>`+point(t,i,gold)
      }
      map+=point(p,i,mint)
    }
    $('job-map').innerHTML=map+text(119,208,to.length?'■  Prise':'■  À relever',mint)+
      text(320,208,to.length?'■  Dépose':'3 références',gold)
    $('job-summary').innerHTML=`<small>${from.length} ${from.length===1?'CHARGE':'CHARGES'}  ·  SOLO OU LAN</small>
      <h3>${task.name}</h3><p>${task.brief}</p>`
  }
  chooser.onclick=e=>{
    const button=e.target.closest('button')
    if(!button) return
    bay=button.dataset.bay==='E04'?'E04':undefined
    select(selected)
  }
  list.onclick=e=>{
    const button=e.target.closest('button')
    if(button) select(+(field?button.dataset.field:button.dataset.job))
  }
  function show() {
    if(lanRole==='guest' || menu.open || tablet.open || document.querySelector('dialog[open]') ||
      (front.hidden?careerMode:screenId!=='choices') || benchmarkScene) return
    keys.clear()
    if(shift.exercise && !semi.double(shift.exercise)) bay=shift.exercise.dock
    selected=shift.exercise?.id ?? selected
    station=floorWork.training?.n ?? station
    tab(!shift.exercise && (field || !!floorWork.training))
    $('job-note').textContent=front.hidden?'Démarrer relance le service libre'+(lanPeer?' pour les deux pilotes.':'.'):
      'Votre carrière reste intacte. En LAN, l’hôte choisit la mission après la connexion du deuxième pilote.'
    dialog.showModal()
    syncDriverPointer()
  }
  $('open-jobs').onclick=show
  $('close-jobs').onclick=()=>dialog.close()
  dialog.onclose=()=>{last=performance.now();syncDriverPointer()}
  window.addEventListener('keydown',e=>{
    if(dialog.open) {
      e.stopImmediatePropagation()
      if(e.key==='F2' && !e.repeat) {e.preventDefault();dialog.close()}
      else if(['ArrowUp','ArrowDown'].includes(e.key)) {
        e.preventDefault()
        const n=list.children.length
        const index=((field?station:selected)+(e.key==='ArrowDown'?1:n-1))%n
        select(index)
        list.children[index].focus()
      }
    } else if(e.key==='F2' && !e.shiftKey && !e.repeat) {
      e.preventDefault()
      e.stopImmediatePropagation()
      show()
    }
  },true)
  $('job-start').onclick=()=>{
    if(!dialog.open || lanRole==='guest' || front.hidden && careerMode) return
    dialog.close()
    if(lanRole==='host') {
      fullFrame=0
      lanHeld=[]
      lanActions.length=0
    }
    if(field) return launch(false,null,driverView,null,{field:station})
    launch(false,null,driverView,null,semi.is({id:selected})?
      {id:selected,dock:chooser.hidden?undefined:bay,drive:drive()}:selected)
  }
  function card(day) {
    const j=handling.byDay(day) || (day===shift.day && handling.current())
    const planned=handling.assignment(day)
    if(!j && planned) {
      if(day!==shift.day || !handling.eligible(day)) return ''
      const task=handling.definition(planned)
      const action=semi.double(planned)?'pair':planned.dock?'west':'semi'
      return `<div class="job-terms"><div><strong>${equipmentText(planned)} · ${task.name} · ${euros.format(task.pay)}</strong>
        <p>${instructions(planned)}</p><small>Mission du jour · ${task.goods.length} palettes fournies. E à l’arrêt pour ouvrir et valider. Reprise possible demain.</small></div>
        <button class="primary" data-start-${action}="${day}">Prendre la mission</button></div>`
    }
    if(!j && (!freight.windowOpen(day) || handling.current())) return ''
    const internal=handling.idFor(day,shift)
    const task=j?handling.definition(j):handling.catalog[internal]
    const slot=freight.alternative(day)
    const details=j?(j.done?`Terminée à ${clockLabel(j.time)} le jour ${j.done} · +10 XP`:
      `En cours depuis J${j.day} · E pour agir à l’arrêt. La mission peut se poursuivre demain.`):
      `À choisir le jour ${day} avant ${clockLabel(slot.at)} · Cette mission remplace ${slot.qty} × ${products[slot.owner].goods} et exclut le lot spécial. Charges fournies par le client.`
    const road=handling.semiFor(day,shift),next=handling.catalog[road]
    const label=semi.is(j)?equipmentText(j):'Manutention'
    const pair=handling.catalog[handling.doubleId]
    const fleet={id:handling.doubleId,drive:handling.equipment(day,handling.doubleId)}
    const local=!j && handling.offered(internal,day,shift)
    const east=!j && handling.offered(road,day,shift)
    const west=!j && handling.offered(road,day,shift,'E04')
    const both=!j && handling.offered(handling.doubleId,day,shift)
    return (j || local?`<div class="job-terms"><div><strong>${label} · ${task.name} · ${euros.format(task.pay)}</strong>
      <p>${semi.is(j)?instructions(j):task.brief}</p><small>${details}</small></div>
      ${!j && !handling.equipped(task)?'<small>Gerbeur requis · Garage (P)</small>':handling.eligible(day)?`<button class="primary" data-start-job="${day}">Prendre la mission</button>`:''}</div>`:'')+
      (!east && !west && !both?'':`<div class="job-terms"><div><strong>Semi · ${next.name} · ${euros.format(next.pay)}</strong>
        <p>${equipmentText(fleet)}</p><small>${local?'Avec tapis, prenez ou déposez les palettes au seuil. Au chariot, entrez dans la remorque. E pour ouvrir et valider.':details}</small></div>
        ${handling.eligible(day)?`<div class="semi-actions">
          ${east?`<button class="primary" data-start-semi="${day}">E03 · ${semi.mode(fleet,semi.east)}</button>`:''}
          ${west?`<button class="primary" data-start-west="${day}">E04 · ${semi.mode(fleet,semi.west)}</button>`:''}
          ${both?`<button data-start-pair="${day}">Deux tournées · ${euros.format(pair.pay)}</button>`:''}</div>`:''}</div>`)
  }
  let previous=''
  function renderOffer() {
    const html=calendar.hidden?'':card(orderDay)+floorWork.card(orderDay)
    offer.hidden=!html
    if(previous!==html) {
      offer.innerHTML=html
      previous=html
    }
  }
  offer.onclick=e=>{
    const button=e.target.closest('button')
    if(!button) return
    const {startJob,startSemi,startWest,startPair}=button.dataset
    const date=Number(startJob ?? startSemi ?? startWest ?? startPair)
    if(!tablet.open || orderTab!=='orders' || date!==orderDay || !handling.eligible(date)) return
    const task=handling.assignment(date)?.id ?? (startPair?handling.doubleId:startJob?handling.idFor(date,shift):handling.semiFor(date,shift))
    const dock=startWest?'E04':undefined
    if(lanRole==='guest') return requestLanOrder({action:'job',date,task,dock})
    if(handling.begin(date,task,dock)) {
      effects.play('confirm',.63)
      renderOrders(true)
    } else button.closest('.job-terms').querySelector('small').textContent='Zone occupée. Attendez la fin du transfert ou dégagez les accès.'
  }
  function interact() {
    const j=handling.current()
    if(!j) return
    if(lanRole==='guest') return requestLanOrder({action:'jobStep',date:j.day,task:j.id})
    if(!handling.act(j.day,readLanTruck())) {
      message.textContent='Arrêtez le chariot à vide et vérifiez les consignes de la mission.'
    }
  }
  // Reusable painted floor plates. Only redraw their textures when
  // a destination, its stage or its acceptance state changes.
  const plates=[]
  function mark(index,site,title,color,axis=false) {
    if(!plates[index]) {
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=256
      const map=new THREE.CanvasTexture(canvas)
      map.colorSpace=THREE.SRGBColorSpace
      const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),
        new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
      mesh.rotation.x=-Math.PI/2
      scene.add(mesh)
      plates[index]=mesh
    }
    const mesh=plates[index]
    mesh.visible=true
    mesh.position.set(site.x,ground+tiers[site.tier]+.02,site.z)
    mesh.scale.set(site.depth?2.36:site.bay?3.5:2.52,site.depth?2.23:site.bay?2:2.52,1)
    const key=title+color+axis
    if(mesh.name===key) return
    mesh.name=key
    const map=mesh.material.map,ctx=map.image.getContext('2d')
    ctx.clearRect(0,0,256,256)
    ctx.fillStyle=color+'26'
    ctx.fillRect(0,0,256,256)
    ctx.strokeStyle=color
    ctx.lineWidth=7
    ctx.strokeRect(4,4,248,248)
    ctx.save()
    ctx.translate(128,128)
    ctx.textAlign='center'
    ctx.fillStyle=color
    ctx.font='bold 22px system-ui'
    for(let n=0;n<2;n++) {
      ctx.fillText(title,0,108,222)
      if(axis) {
        ctx.beginPath()
        ctx.moveTo(-100,-56);ctx.lineTo(100,-56)
        ctx.moveTo(76,-73);ctx.lineTo(100,-56);ctx.lineTo(76,-39)
        ctx.stroke()
      }
      ctx.rotate(Math.PI)
    }
    ctx.restore()
    map.needsUpdate=true
  }
  function display(title,detail,point,ok=false) {
    hud.hidden=false
    hud.toggleAttribute('data-ok',ok)
    const angle=point?Math.atan2(point.z-z,point.x-x)-heading:0
    const distance=point?' · '+Math.round(Math.hypot(point.x-x,point.z-z))+' m':''
    needle.style.transform=`rotate(${angle}rad)`
    const lines={'job-name':title,'job-step':detail+distance,'job-arrow':ok?'✓':point?'↑':'E'}
    for(const [id,value] of Object.entries(lines)) if($(id).textContent!==value) $(id).textContent=value
  }
  function update() {
    const j=handling.latest()
    delete hud.dataset.s01
    $('semi-trim').hidden=true
    for(const mesh of plates) if(mesh) mesh.visible=false
    if(!j || j.done && !shift.exercise && (j.done!==shift.day || shift.elapsed-j.time>7000)) {
      hud.hidden=true
      return ''
    }
    const {name,kind,pay,brief}=handling.definition(j)
    if(j.done) {
      display(name,shift.exercise?'Mission réussie':'Terminée · +'+euros.format(pay)+' · +10 XP',null,true)
      return shift.exercise?(lanRole==='guest'?'Mission réussie avec votre partenaire.':'Mission réussie · F2 pour en choisir une autre.'):''
    }
    const driver={x,z,heading,cargo}
    const {items,allItems,dock,ramp,missing,first,extra,ready,unsafe,count,manifest}=handling.progress(j,driver)
    if(dock) hud.dataset.s01=ramp===2?'open':'stop'
    const title=name+' · '+count+'/'+items.length
    for(const {i,target,done} of allItems) {
      if(!target || semi.double(j) && semi.time(j,semi.assigned(j,i))>=5) continue
      mark(i,target,handling.ref(i)+' · '+target.label.toUpperCase(),done?'#67f6c0':'#ffb937',kind==='machine')
    }
    if(kind==='recover' && !items[0].done) mark(1,items[0].site,'INCIDENT','#ff714d')
    const work=handling.taskLoad(cargo)
    const idle=!work && cargo || truckPose || carryingTruck || cargo?.lost || cargo?.damage>.65 || instruction
    if(manifest && !missing) {
      const near=semi.canAct(driver,dock)
      const auto=semi.powered(j,dock)
      const tell=(step,hint,at=null)=>{
        display(dock.id+' · '+(auto?'Tapis embarqué · '+count+'/'+items.length:title),step,at)
        return idle?'':hint
      }
      if(ramp===-1) {
        if(!near) return tell('Rejoindre '+dock.id,'Approchez du quai à vide pour ouvrir la remorque.',dock)
        if(!semi.clear(dock,j)) return tell('Seuil occupé','Reculez et dégagez le passage devant '+dock.id+'.',dock)
        if(cargo) return tell('E · Ouvrir le quai','Reposez la palette puis ouvrez le quai à vide.',dock)
        return tell(auto?'E · Activer le tapis':'E · Déployer le pont','À l’arrêt et à vide, appuyez sur E. Attendez le feu vert.')
      }
      if(ramp!==2) return tell(ramp<2?'Ouverture du quai':'Fermeture du quai','Feu rouge · Restez en retrait pendant la manœuvre.')
      if(manifest.expected) {
        const {mass,centre,balanced,expected,aboard}=manifest
        const trim=$('semi-trim'),bar=trim.querySelector('i')
        trim.hidden=false
        trim.toggleAttribute('data-balanced',!!mass && balanced)
        $('semi-weight').textContent=`À bord ${aboard}/${expected} · ${mass} kg`+
          (mass && (!auto || aboard===expected && !j[semi.feedKey(dock)])?
            ` · ${balanced?'Équilibré':centre<semi.length/2?'Trop côté porte':'Trop au fond'}`:'')
        bar.hidden=!mass
        if(mass) bar.style.setProperty('--trim',(centre/semi.length*100)+'%')
      }
      if(auto) {
        const pad=semi.pad(dock),next=items.find(it=>!it.done)
        const n=j[semi.feedKey(dock)]
        if(activeEvent('outage')) return tell('Tapis hors tension','Le transfert reprendra au retour du courant.',pad)
        if(n) return tell('Transfert de '+handling.ref(n-1),'Tapis en marche. Laissez le seuil libre.',pad)
        if(next) {
          const {p,site,target,i}=next,ref=handling.ref(i)
          mark(4,pad,ref+' · TAPIS','#71ffe0')
          const wrong=pallets.find(q=>q!==p && handling.stable(q) && semi.onPad(q,dock))
          if(wrong) return tell('Retirer '+wrong.bill.ref,'Libérez le tapis pour '+ref+'.',wrong)
          if(p===lanOther?.cargo) return tell('Coéquipier · '+ref,'Laissez votre coéquipier terminer la manœuvre.',p)
          if(site.depth) {
            if(p===cargo) return tell(ref+' → '+target.label,'Déposez la palette à sa réception.',target)
            if(dock.side*p.x>sideWall) return tell('Dégager le tapis','Reculez pour laisser sortir '+ref+'.',pad)
            return tell('Prendre '+ref,'Reprenez la palette au seuil du camion.',p)
          }
          if(p===cargo) return tell(semi.onPad(p,dock)?'Espace · Déposer '+ref:ref+' → Tapis',
            'Déposez au centre du tapis, puis reculez pour déclencher le chargement.',pad)
          if(semi.onPad(p,dock)) return tell('Dégager le tapis','Retirez les fourches et libérez le seuil.',pad)
          return tell('Prendre '+ref,'Présentez '+ref+' sur le tapis. Respectez l’ordre de chargement.',p)
        }
      }
      if(!manifest.ordered) return tell('Ordre à corriger','Replacez '+handling.ref(items.at(-1).i)+' côté porte. Le premier arrêt doit rester accessible.',dock)
      if(!first) {
        if(!manifest.balanced) return tell('Répartir la charge',manifest.centre<semi.length/2?
          'Avancez une palette vers le fond. Visez le centre vert.':'Rapprochez une palette de la porte. Visez le centre vert.',dock)
        if(!ready) return tell('Libérer le quai','Dégagez le seuil, les chariots et toute palette étrangère à ce chargement.',dock)
        return near?tell('E · Autoriser le départ','À vide et à l’arrêt, appuyez sur E pour fermer la semi.'):
          tell('Rejoindre '+dock.id,'Revenez à proximité du quai pour valider.',dock)
      }
      const {p,site,target,i}=first
      const aboard=work && cargo===p,ref=handling.ref(i)
      if(aboard && semi.placed(cargo,target)) return tell('Espace · Déposer '+ref,
        'Position correcte. Immobilisez le chariot, déposez la palette et reculez.')
      const label=aboard?target.label:p===lanOther?.cargo?'Coéquipier':'Prendre'
      const hint=target.stop?`Arrêt ${target.stop} · ${ref} au repère ${target.label}. Entrez droit, fourches basses.`:
        'Ressortez en marche arrière. Déposez '+ref+' sur '+target.label+'.'
      return tell(aboard?ref+' → '+label:label+' '+ref,hint,aboard?target:p || site)
    }
    if(missing) {
      const lost=items.find(it=>missing & (1<<it.i))
      display((dock?dock.id+' · ':'')+title,lost.p?'Casse · dégagez les lames':'E · Remplacer '+handling.ref(lost.i),lost.site)
      return idle?'':'Dégagez le point de départ. E à vide pour recevoir le remplacement.'
    }
    if(!first) {
      const pack=kind==='repack' && !j.packed
      if(extra) display(title,'Sortir '+extra.bill.ref+' de A',extra)
      else if(unsafe) display(title,'Dégagez les fourches',null)
      else display(title,pack?'E · Regrouper les demi-lots':'E · Valider la mission',null)
      if(idle) return ''
      if(!ready) return extra?'Videz aussi les autres emplacements de la rangée A.':'Reposez les charges et retirez les fourches avant de valider.'
      return 'À l’arrêt et à vide, appuyez sur E pour '+(pack?'reconstituer la palette.':'terminer la mission.')
    }
    const {i,p,site,target}=first
    const ref=handling.ref(i)
    let detail,point
    if(work && cargo===p) {
      point=target
      detail=kind==='count'?'Reposer '+ref:ref+' → '+(kind==='clear'?'Rangée B':target.label)
    } else {
      point=p || site
      const loc=p?.bay?p.bay.id+(p.tier?' · '+tierName[p.tier]:''):p?.bill.incident?'Incident':'Sol'
      detail=kind==='count' && handling.aimed(driver,p)?'E · Relever '+ref:
        (p===lanOther?.cargo?'Coéquipier · ':kind==='count'?'Relever ':'Prendre ')+ref+' · '+loc
    }
    display(title,detail,point)
    if(idle) return ''
    if(work && exits.some(d=>d.portal.visible && onExit(cargo,d))) return 'Charge de mission · Suivez le repère de la mission.'
    if(kind==='machine' && work) return 'Alignez le moteur avec les flèches du socle. Abaissez la machine avant la dépose.'
    if(j.packed) return 'Palette reconstituée · Rangez M01 en '+target.label+'.'
    return brief
  }
  return {update,renderOffer,interact,get open(){return dialog.open}}
})()
