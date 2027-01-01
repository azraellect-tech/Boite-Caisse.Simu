// Le programme se lit aussi dans la tablette de fin de service. Les liens vers
// les engins et les missions ne sont actifs qu'au cours de la journée jouée.
const paliersUI=(()=>{
  const style=document.createElement('style')
  style.textContent=`
  .pal-ui{margin:0 0 .85em;padding:.8em 1em;color:#e1edf3;background:#152b38;
    border:1px solid #375465;border-radius:8px;line-height:1.4;overflow-wrap:anywhere}
  .pal-ui strong{color:#f5fbff;font-weight:750}
  .pal-ui small{font-size:.89em;color:#bed1dc}
  .pal-ui b{color:#8ce5cd}
  .pal-ui p{margin:.25em 0;font-size:.95em}
  .pal-ui .pal-note{display:block;color:#ffca71}
  .pal-ui .pal-row{display:flex;align-items:center;justify-content:space-between;gap:.24em .85em;flex-wrap:wrap}
  #tablet .pal-ui button,.pal-ui button{white-space:normal;line-height:1.25;font-size:.92em;
    border:1px solid #597689;border-radius:5px;padding:.44em .72em;background:#1f3a4b;color:#f1f8fb}
  #tablet .pal-ui button:hover,.pal-ui button:hover{border-color:#b1ebdf;background:#254b59}
  #pal-plan{display:grid;grid-template-columns:1fr minmax(17em,32%);gap:.45em 1.15em;align-items:center;
    border-left:3px solid #86ddc6}
  #tablet #pal-plan .pal-link{background:none;color:#98ecd7;border:0;padding:.2em 0;text-align:left}
  #tablet #pal-plan .pal-link:hover{text-decoration:underline}
  .pal-budget{padding-left:1.1em;border-left:1px solid #395763;font-variant-numeric:tabular-nums}
  .pal-meter{position:relative;height:.47em;background:#344d5c;border-radius:.2em;margin:.4em 0}
  .pal-meter i{display:block;background:#7de1c7;height:100%;border-radius:inherit}
  .pal-meter::after{content:'';position:absolute;left:var(--target);width:2px;inset-block:-.14em;background:#ecf6f7}
  .pal-meter.warn i{background:#ffbf47}
  .pal-track{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:.38em;margin:.6em 0}
  #tablet .pal-track button,.pal-track button{padding:.35em 0;border-color:#3a5666;color:#bbceda;font-weight:750}
  .pal-track span{display:block;font-weight:500;font-size:.89em}
  #tablet .pal-track .pal-ok,.pal-track .pal-ok{color:#89e1c0;background:#163b3e}
  #tablet .pal-track [aria-current],.pal-track [aria-current]{background:#ffbf47;color:#12212a;border-color:#ffbf47}
  #tablet .pal-track [aria-pressed=true]:not([aria-current]),.pal-track [aria-pressed=true]:not([aria-current]){
    border-color:#cfeef9;color:white;background:#295368}
  .pal-track button:focus-visible{outline:2px solid white;outline-offset:1px}
  .pal-goal{padding-top:.2em}
  @media(max-width:650px){
    #pal-plan{grid-template-columns:1fr}
    .pal-budget{padding:.42em 0 0;border:0;border-top:1px solid #395763}
    .pal-ui{padding:.65em .75em}
    .pal-track{gap:.22em}
  }`
  document.head.append(style)

  const current=()=>front.hidden && shift.elapsed<closing
  const time=secs=>Math.floor(secs/60)+' min'+(secs%60?' '+String(secs%60).padStart(2,'0')+' s':'')
  const go=(action,label)=>`<button data-pal="${action}">${label}</button>`
  const rendered=new WeakMap()
  function update(el,html) {
    if(rendered.get(el)===html) return
    const focused=el.contains(document.activeElement)?document.activeElement.dataset.pal:null
    el.innerHTML=html
    rendered.set(el,html)
    if(focused) el.querySelector(`[data-pal="${focused}"]`)?.focus({preventScroll:true})
  }
  function section(label) {
    const el=document.createElement('section')
    el.className='pal-ui'
    el.setAttribute('aria-label',label)
    return el
  }
  function bonus(activity) {
    const rate=paliers.rate(activity)
    if(!rate) return ''
    const rule=activity.startsWith('C')?'issu du conteneur '+activity:'de la première commande rangé en rayon'
    return ` <small><b>+${euros.format(rate)}</b> par colis ${rule} et livré le jour prévu.</small>`
  }
  function shortcut(plan) {
    const a=plan.activity
    if(['unload','load','swap','double'].includes(a)) {
      const job=handling.byDay(shift.day) || handling.current()
      if(!job && !handling.eligible(shift.day)) return ''
      return job?.done?'<b>Mission terminée</b>':go('semi',job?'Suivre la mission':'Voir la mission')
    }
    if(['lateral','transfert'].includes(a)) return go(a,a==='lateral'?'Quai L1 · Y':'Navette · Y')
    if(/^C0[123]$/.test(a)) return go(a,'Conteneur '+a+' · Y')
    if(['rack','deep'].includes(a)) return go('stock','Voir le stock')
    return ''
  }
  function navigate(e) {
    const button=e.target.closest('button')
    const action=button?.dataset.pal
    if(!action) return
    if(action==='campaign') {
      selectOrderTab(action)
      document.querySelector(`#campaign-tab .pal-track [data-pal="${button.dataset.stage}"]`)?.click()
      return
    }
    if(action==='stock') return selectOrderTab(action)
    if(!current()) return
    if(action==='semi') {
      const offer=document.getElementById('job-offer')
      offer.scrollIntoView({block:'nearest'})
      offer.querySelector('button:not(:disabled)')?.focus()
      return
    }
    closeOrders()
    if(action.startsWith('C')) {
      contratsCour.open()
      importsUI.open(Number(action.slice(1))-1)
    } else contratsCour.open(action)
  }
  let brief
  function orders(date,visible) {
    const plan=visible && paliers.brief(date)
    if(!plan) {
      if(brief) brief.hidden=true
      return
    }
    if(!brief) {
      brief=section('Programme de manutention')
      brief.id='pal-plan'
      servicePlan.before(brief)
      brief.onclick=navigate
    }
    brief.hidden=false
    const {level,count,seconds,total,carry,contracts,overflow}=plan
    const duration=closing/1000,margin=duration-total
    const warning=total>paliers.budget
    const details=[count+' colis prévus',carry && carry+' en report',contracts && contracts+' sous contrat'].filter(Boolean)
    const preview=date>shift.day
    update(brief,`<div>
      <div class="pal-row"><strong>${plan.title}</strong>
        <button data-pal="campaign" data-stage="${level}" class="pal-link">Palier ${level}/7 · ${paliers.stages[level-1].code} ›</button></div>
      <p>${plan.guide}${bonus(plan.activity)}</p>
      <div class="pal-row"><small>${details.join(' · ')}</small>${date===shift.day && current()?shortcut(plan):''}</div>
      ${preview?'<small class="pal-note">Le programme peut évoluer selon vos progrès et les contrats signés.</small>':''}
      ${overflow?`<small class="pal-note">Engagements antérieurs · ${overflow} colis au-delà du volume conseillé.</small>`:''}
      </div>
      <div class="pal-budget">
        <div class="pal-row"><small>Estimation</small><strong>${time(total)} / ${time(duration)}</strong></div>
        <div class="pal-meter ${warning?'warn':''}" style="--target:${paliers.budget*100/duration}%" aria-hidden="true"><i style="width:${Math.min(100,total*100/duration)}%"></i></div>
        <div class="pal-row"><small>${seconds} s / trajet</small>
          <small class="${warning?'pal-note':''}">${margin<0?'Dépassement':'Marge'} · ${time(Math.abs(margin))}</small></div>
      </div>`)
  }
  function campaign(panel) {
    let road=panel.querySelector('.pal-road')
    const today=paliers.day(shift.day)
    if(!today) {
      road?.remove()
      return
    }
    const {stages}=paliers
    const status=paliers.status()
    const {level,mastered,owned,waiting}=status
    if(!road) {
      road=section('Paliers de carrière')
      road.classList.add('pal-road')
      panel.prepend(road)
      road.onclick=e=>{
        const action=e.target.closest('button')?.dataset.pal
        if(!action) return
        if(action==='garage') {
          if(!current() || !tablet.open) return
          const {level,owned}=paliers.status()
          const vehicle=stages[level] && !owned?stages[level]:stages[level-1]
          closeOrders()
          document.getElementById('fleet-toggle').click()
          document.querySelector(`#fleet-list [data-vehicle="${vehicle.id}"]`)?.click()
        } else {
          road.dataset.preview=action
          campaign(panel)
        }
      }
      road.onkeydown=e=>{
        if(!e.target.closest('.pal-track') || !['ArrowLeft','ArrowRight'].includes(e.key)) return
        e.preventDefault()
        e.stopPropagation()
        const i=Number(e.target.dataset.pal)+(e.key==='ArrowRight'?1:-1)
        const button=road.querySelector(`[data-pal="${i}"]`)
        button?.focus()
        button?.click()
      }
    }
    if(Number(road.dataset.level)!==level) {
      road.dataset.level=level
      road.dataset.preview=level
    }
    const display=Number(road.dataset.preview)
    const active=display===level,stage=stages[display-1],next=stages[level]
    const passed=display<level
    const label=active?'Objectif de maîtrise':passed?'Palier validé':'À venir'
    const track=stages.map(({name,code},i)=>{
      const n=i+1
      return `<button data-pal="${n}" aria-pressed="${display===n}" title="${name}"
        aria-label="Palier ${n} · ${name}${n<level?' · validé':''}"
        ${n===level?'aria-current="step"':n<level?'class="pal-ok"':''}>
        <span>${n<level?'✓ ':''}${n}</span>${code}</button>`
    }).join('')
    const lines=[]
    if(active) {
      lines.push(`<small>${mastered?'<b>Maîtrise acquise</b>':status.progress}</small>`)
      if(next) {
        const cost=euros.format(yard.spec(next.id).price)
        lines.push(`<small>Palier ${level+1} · ${next.code} · ${next.name} · ${owned?'<b>Acquis</b>':'Achat requis · '+cost}</small>`)
      }
      if(waiting) {
        const ready=mastered && (!next || owned)
        const text=ready?(next?'Palier suivant au prochain service.':'Les sept paliers sont validés.'):
          'Le palier continue jusqu’à la validation des objectifs.'
        lines.push(`<small class="${ready?'':'pal-note'}">${text}</small>`)
      }
    }
    const action=active?(panel.id==='campaign-tab' && current()?go('garage','Voir au garage · P'):''):
      go(level,'Retour au palier '+level)
    update(road,`<div class="pal-row"><strong>Palier ${level}/${stages.length} · ${stages[level-1].name}</strong>
      <small>Étape ${today.step} / ${stages[stages.length-1].to}</small></div>
      <div class="pal-track" role="group" aria-label="Consulter les paliers">${track}</div>
      <div class="pal-goal" aria-live="polite">
        <div class="pal-row"><b>${active?label:label+' · '+stage.name}</b>
          <small>Étapes ${stage.from} à ${stage.to}</small></div>
        <p>${active?status.goal:stage.goal}</p>
        <div class="pal-row"><div>${lines.join('<br>')}</div>${action}</div>
      </div>`)
  }
  return {orders,campaign}
})()
