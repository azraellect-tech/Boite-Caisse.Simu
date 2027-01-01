// Le raccourci de la boutique et l'onglet Y partagent le même manifeste.
const importsUI=(()=>{
  let panel,tab,root,active=0,confirm=false,notice='',error=false,last='',owner
  const get=id=>document.getElementById(id)
  const {types,bays}=importsYard
  const defaults=()=>bays.map(b=>paliers.manifests[b.code].slice())
  const planned=()=>careerMode && shift.paliers && paliers.program(shift.day).activity
  let drafts
  const color=['#4097c8','#e47748','#46ae94']
  const money=n=>euros.format(n)
  function icon(i) {
    return `<svg viewBox="0 0 80 46" aria-hidden="true">
     <path fill="${color[i]}" d="M3 11 49 2 77 9 77 39 30 45 3 39Z"/>
     <path fill="#fff" opacity=".23" d="M3 11 49 2 77 9 30 17Z"/>
     <path fill="#081e2f" opacity=".35" d="M3 11 30 17 30 45 3 39Z"/>
     <path stroke="#082232" fill="none" stroke-width="2" opacity=".46" d="M35 19v22m5-23v22m5-23v22m5-23v22m5-23v22m5-23v22m5-23v22m5-23v22"/>
     <path stroke="#e1eff3" stroke-width="1.5" d="M9 15v23m7-21v23m7-21v23M6 27l18 4"/>
     <path fill="#fff4cc" d="M59 16l13-2v6l-13 2z"/></svg>`
  }
  function hide() {
    if(!root) return
    root.hidden=true
    tab.disabled=exercices.active
    tab.setAttribute('aria-pressed','false')
  }
  function open(preferred) {
    if(!panel?.open || exercices.active) return
    // Première visite du jour ou raccourci explicite de la tablette.
    // Un retour par Y conserve la baie et les quantités choisies.
    if(!drafts || shift!==owner) {
      owner=shift
      drafts=defaults()
      const code=planned()
      active=bays.find(b=>b.code===code)?.i ?? 0
    }
    if(Number.isInteger(preferred) && bays[preferred]) active=preferred
    confirm=false
    notice=last=''
    for(const n of ['contrats','exercices']) {
      get('cour-'+n).hidden=true
      get('cour-tab-'+n).setAttribute('aria-pressed','false')
    }
    get('cour-title').textContent='Importations'
    tab.setAttribute('aria-pressed','true')
    root.hidden=false
    panel.scrollTop=0
    refresh()
  }
  function fromTablet(preferred) {
    if(!tablet.open || !front.hidden || !mayWork() || !cour.state || benchmarkScene) return
    const content=get('order-content')
    const scroll=orderTab==='shop'?content.scrollTop:0
    // Passer d'un dialogue à l'autre sans reprendre la conduite entre les deux.
    tablet.close()
    contratsCour.open(null,()=>{
      orderTab='shop'
      contractOrderFocus=null
      tablet.showModal()
      renderOrders()
      content.scrollTop=scroll
      get('show-imports').focus({preventScroll:true})
      effects.play('click',.45)
    })
    open(preferred)
  }
  function init(el) {
    panel=el
    get('cour-tabs').insertAdjacentHTML('beforeend','<button id="cour-tab-imports" aria-controls="cour-imports" aria-pressed="false">Conteneurs</button>')
    tab=get('cour-tab-imports')
    tab.onclick=open
    get('show-imports').onclick=()=>fromTablet()
    panel.insertAdjacentHTML('beforeend','<div id="cour-imports" hidden></div>')
    root=get('cour-imports')
    root.onclick=e=>{
      const button=e.target.closest('button')
      if(!button || button.disabled) return
      const {select,sku,step,cmd}=button.dataset
      notice=''
      if(select!==undefined) {active=Number(select);confirm=false}
      if(cmd==='reset') {drafts[active]=paliers.manifests[bays[active].code].slice();confirm=false}
      if(sku) {
        const list=drafts[active]
        if(step==='1') list.push(sku)
        else if(list.includes(sku)) list.splice(list.lastIndexOf(sku),1)
        confirm=false
      }
      if(cmd==='commit' && confirm) {
        const msg={i:active,...confirm}
        confirm=false
        importsYard.request(msg)
      } else if(cmd==='order') confirm={type:'order',skus:drafts[active].slice()}
      else if(cmd==='collect') confirm={type:'collect',n:cour.state.imports.slots[active].n}
      else if(cmd==='cancel') confirm=false
      refresh()
    }
    const style=document.createElement('style')
    style.textContent=`
#cour-imports{font-size:.98em;--mint:#9ae6d9}
#cour-imports .im-bays{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.64em}
#cour-imports .im-bays button{display:flex;align-items:center;text-align:left;gap:.7em;padding:.8em;border-radius:.72em}
#cour-imports .im-bays button[aria-pressed=true]{border-color:#ffbf4a;background:#283839;color:#ffcb6b}
#cour-imports .im-bays svg{width:3.85em;flex-shrink:0}
#cour-imports .im-row .rack{font-size:1.1em}
#cour-imports .im-bays strong{font-size:1.16em}
#cour-imports small{font-size:.86em;display:block;color:#b9ced8;font-weight:500;line-height:1.45}
#cour-imports .im-body{display:grid;grid-template-columns:1.21fr 1fr;gap:1.35em;margin:1.1em 0 .72em}
#cour-imports .im-head,#cour-imports .im-row{display:flex;align-items:center;justify-content:space-between;gap:.55em}
#cour-imports .im-head{margin-bottom:.53em}
#cour-imports .im-head b{color:var(--mint);white-space:nowrap}
#cour-imports .im-row{padding:.37em 0;border-bottom:1px solid #284353;min-height:2.5em}
#cour-imports .im-row span{flex:1}
#cour-imports .im-row button{padding:.12em;width:2em;height:1.92em}
#cour-imports .im-row b{text-align:center;min-width:1.5em}
#cour-imports em{font-size:.87em;color:var(--mint);font-style:normal}
#cour-imports .im-card{align-self:start;padding:1.08em;background:#0a1c27;border-radius:.7em;line-height:1.45}
#cour-imports .im-card p{margin:.65em 0}
#cour-imports .im-cost{display:flex;justify-content:space-between;align-items:center;gap:.45em}
#cour-imports .im-cost strong{font-size:1.5em;color:#ffca66}
#cour-imports .im-actions{display:flex;gap:.48em;margin-top:.7em}
#cour-imports .im-actions button:last-child{flex:1}
#cour-imports .im-actions button:last-child:enabled{background:#ffbc45;color:#132632;border-color:#ffc96b}
#cour-imports .im-actions button:last-child:enabled:hover{background:#ffd47e}
#cour-imports .im-info{font-size:.89em;background:#1a3543;border-radius:.5em;padding:.68em .9em;color:#bee6e5;line-height:1.45}
#cour-imports .im-info[data-bad]{color:#ffb5a2}
#cour-imports .im-card small[data-warn]{color:#ffce80}
#tablet #show-imports{border-color:#71cabb;color:#a6f1de}
@media(min-width:681px) and (max-height:820px){
 #cour-dialog:has(#cour-imports:not([hidden])){font-size:clamp(12.5px,1.95dvh,15px);padding:1.15em}
 #cour-imports .im-row{padding:.24em 0}
}
@media(max-width:680px){
 #cour-imports .im-body{grid-template-columns:1fr}
 #cour-imports .im-bays button{flex-direction:column;text-align:center;padding:.5em .25em}
 #cour-imports .im-bays small{font-size:.8em}
}`
    document.head.append(style)
  }
  function result(reply) {
    notice=reply.text
    error=!reply.ok
    if(root && !root.hidden) refresh()
  }
  const action=(id,label,disabled=false)=>`<button data-cmd="${id}" ${disabled?'disabled':''}>${label}</button>`
  function refresh() {
    if(!root || root.hidden || !cour.state?.imports) return
    const c=cour.state,d=c.imports,i=active,s=d.slots[i],b=bays[i],t=types[i]
    const bill=s?.id>0?importStock.get(s.id):null
    if(confirm && (confirm.type==='order'?!!s:s?.n!==confirm.n)) confirm=false
    const skus=s?(bill?.skus || (s.id===0?['BO']:[])):drafts[i]
    const codeToday=planned()
    const cards=bays.map(({code,i})=>`
      <button data-select="${i}" aria-pressed="${i===active}">${icon(i)}
      <span><strong>${code}</strong>${code===codeToday?'<em> · Lot du jour</em>':''}<small>${importsYard.progress(c,i)}</small></span></button>`).join('')
    const waiting=!!lanPendingOrder
    const cash=careerMode?statement(shift.day).cash:0
    const delivered=s?.status==='yard'
    const why=delivered?importsYard.lockout(i):''
    const productsLeft=delivered?pallets.filter(p=>p.active && overlaps(footprint(p),b.area)):[]
    const cargoLabel=delivered?productsLeft.length+' encore dedans':s?.status==='pickup' || s?.status==='return'?'À vide':skus.length+' colis'
    let rows='',info='',buttons=''
    if(!s) {
      for(const sku of t.skus) {
        const p=products.find(item=>item.sku===sku),count=skus.filter(u=>u===sku).length
        rows+=`<div class="im-row">${goodsIcon.badge(p)}<span>${p.goods}<small>${sku==='EL'?'Sans palette · Pinces P24 · ':sku==='BL'?'1 850 kg · D50 · ':''}${money(p.price)} / unité</small></span>
          ${[-1,1].map(n=>`<button data-sku="${sku}" data-step="${n}" aria-label="${n<0?'Retirer':'Ajouter'} · ${p.goods}" ${confirm || (n<0?!count:skus.length>=t.max)?'disabled':''}>${n<0?'−':'+'}</button>`).join('<b>'+count+'</b>')}</div>`
      }
      const q=importStock.quote(i,skus)
      const reason=skus.length<t.min?'Sélectionnez au moins '+t.min+' colis.':q.error
      const value=skus.length<t.min?'—':careerMode?money(q.cost):'Gratuit'
      info=`<div class="im-cost"><b>${skus.length} / ${t.max} colis</b><strong>${value}</strong></div>
        <small>${careerMode?'Trésorerie · '+money(cash):'Essai libre · Aucun débit'}</small>
        <p>${confirm?'Confirmer la réservation de '+b.code+' et la livraison de ce lot ?':t.min+' à '+t.max+' colis · '+t.short+'<br>Dépose par Side Loader, environ 1 à 2 min après son départ. '+(d.trip?'Camion déjà en mission.':'')}</p>
        <small ${reason?'data-warn':''}>${reason || (careerMode?'Économie de '+money(q.standard-q.cost)+' sur le lot':'Tarif carrière · '+money(Math.round(q.standard*(100-q.discount)/100)))}</small>`
      buttons=action('order','Commander le lot',!!reason || waiting)
      if(codeToday===b.code && skus.join()!==paliers.manifests[b.code].join())
        buttons=action('reset','Rétablir le lot du jour',waiting)+buttons
    } else {
      for(const [k,sku] of skus.entries()) {
        const p=products.find(item=>item.sku===sku)
        const n=bill?.first?bill.first+k:s.id===0?-101:null
        const label=n===null || s.id===0 && ['waiting','arrival'].includes(s.status)?'En route':productsLeft.some(q=>q.bill?.number===n)?'À sortir':'Sorti'
        const ref=n===null?'N° '+(k+1):n<0?'BC1':(careerMode?'Q':'L')+String(n).padStart(3,'0')
        rows+=`<div class="im-row">${goodsIcon.badge(p)}<b>${ref}</b><span>${p.goods}${sku==='EL'?' · P24':''}</span><em>${label}</em></div>`
      }
      const status=importsYard.progress(c,i)
      const tips=d.trip?.i===i && d.trip.phase==='fold'?'Restez en retrait pendant le repli des appuis.':
        !delivered?(s.status==='waiting'?'Le camion dessert les emplacements dans l’ordre des demandes.':'Gardez la voie et les appuis dégagés. Le transfert s’arrête si quelqu’un entre dans la zone.'):
        why?(s.stuck?'Reculez pour libérer le débattement des portes.':productsLeft.length?'À pied, placez-vous à 2 m devant chaque battant et appuyez sur E. Sortez les charges en marche arrière.':'Fermez chaque battant avec E à pied pour permettre la reprise.'):'Le chauffeur peut reprendre le conteneur vide.'
      info=`<div class="im-cost"><b>${status}</b></div>
        <small>${s.id===0?'Contrat de cour · Hall 02':bill?money(bill.cost)+' · '+cargoLabel:'Conteneur sur site'}</small>
        <p>${confirm?'Confirmer le retour à vide de '+b.code+' ?':tips}</p>
        <small>${bill?.delivered && careerMode?'Déposé J'+bill.delivered+' · Frais '+money(15*bill.fees.length):''}</small>`
      if(delivered) buttons=action('collect','Demander l’enlèvement',!!why || waiting)
    }
    if(confirm) buttons=action('cancel','Annuler')+action('commit','Confirmer',waiting)
    const footer=waiting?'Envoi à l’hôte…':notice || (careerMode?
      'Dépose incluse. Après deux nuits sur place, 15 € par jour, limités à 45 € par conteneur. Demander l’enlèvement arrête les frais.':
      'Fermez avec Y pour reprendre la conduite. À pied, utilisez E devant chaque battant et le clic droit pour scanner un colis.')
    const html=`<div class="im-bays">${cards}</div><div class="im-body"><section><div class="im-head">
    <h3>${s?'Manifeste · '+b.code:t.name}</h3><b>${s?cargoLabel:'−'+t.discount+' %'}</b></div>
    ${rows || '<p>Aucun bon de livraison en cours.</p>'}</section>
    <aside class="im-card">${info}${buttons?'<div class="im-actions">'+buttons+'</div>':''}</aside></div>
    <div role="status" class="im-info" ${error&&notice?'data-bad':''}>${footer}</div>`
    if(html===last) return
    last=html
    const focused=root.contains(document.activeElement)?[...root.querySelectorAll('button')].indexOf(document.activeElement):-1
    root.innerHTML=html
    if(focused>=0) root.querySelectorAll('button')[focused]?.focus({preventScroll:true})
  }
  return {init,open,fromTablet,hide,result,refresh,get visible(){return !!panel?.open && !root.hidden}}
})()
