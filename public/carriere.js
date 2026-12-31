// The shop and the overnight estimate must account for the same physical
// pallets. An issued number leaves the queue before it reaches the floor.
function supplyNeeds(orders,forecastDay=shift.day) {
  const rows=products.map(item=>({item,free:0,pending:0,missing:0}))
  const group=forecastDay>shift.day && planning.day(forecastDay)?.group
  if(group) rows[group.product].pending+=group.qty
  const issued=issuedCount(shift)-importStock.received()
  for(const entry of shift.imports || []) {
    if(entry.first!==null) continue
    for(const sku of entry.skus) rows[products.findIndex(p=>p.sku===sku)].pending++
  }
  for(const lot of shift.supply.lots)
    rows[lot.product].pending+=clamp(lot.first+lot.qty-1-issued,0,lot.qty)
  for(let n=issued+1;n<=shift.supply.base;n++) {
    const receipt=receiptFor(n)
    if(receipt) rows[receipt.owner].pending++
  }
  for(const p of pallets) {
    if(!p.bill?.received || p.bill.code || p.bill.dock || outcomes.has(p.bill.number) ||
       p.lost || p.loose?.broken || p.lanBroken || p.shipped || p.outbound || p.destination) continue
    const row=rows.find(r=>r.item.goods===p.bill.goods)
    if(!row) continue
    if(p.inbound) row.pending++
    else if(p.active) row.free++
  }
  const remaining=rows.map(r=>r.free+r.pending)
  const gaps=[]
  let cost=0,count=0,covered=0
  for(const order of orders) {
    if(!order.dueDay) continue
    const i=products.findIndex(p=>p.goods===order.goods)
    const open=order.size-orderRefs(order).length
    if(!open || i<0) continue
    // Keep allocations local. The actual FIFO reservations happen on opening.
    const allocated=Math.min(remaining[i],open)
    remaining[i]-=allocated
    covered+=allocated
    const qty=open-allocated
    if(!qty) continue
    rows[i].missing+=qty
    cost+=qty*products[i].price
    count+=qty
    gaps.push({order,item:products[i],qty})
  }
  return {rows,gaps,cost,count,covered}
}

function tomorrowBudget(balance) {
  // Reservations are in opening order. Include replacements for lost or
  // misrouted goods, never an old order already covered by its references.
  const carry=[]
  for(const id of reservations.keys()) {
    const order=orderInfo(id)
    if(orderRefs(order).length<order.size) carry.push(order)
  }
  const tomorrow=ordersOn(shift.day+1)
  const plan=supplyNeeds(carry.concat(tomorrow),shift.day+1)
  const first=plan.gaps.find(g=>g.item.price<=balance)
  const start=first && Math.min(first.qty,Math.floor(balance/first.item.price),99)
  return {...plan,balance,shortage:Math.max(0,plan.cost-balance),
    suggestion:first && {...first,qty:start,cost:start*first.item.price}}
}

function budgetPreview(balance) {
  const group=planning.day(shift.day+1)?.group
  const {cost,count,covered,shortage,suggestion,rows}=tomorrowBudget(balance)
  const percent=cost?clamp(Math.round(100*balance/cost),0,100):100
  const label=count===1?'palette':'palettes'
  const detail=rows.filter(row=>row.missing).map(({item,missing})=>
    `<span title="${item.goods}">${missing} × ${item.sku}</span>`).join('')
  let advice=''
  if(shortage && suggestion) {
    const {order,item,qty,cost}=suggestion
    const when=order.day<=shift.day?'report':clockLabel(order.arrival)
    advice=`<div class="first-lot">Pour commencer · <b>${qty} × ${item.goods}</b> pour <b>${euros.format(cost)}</b>
      <span>${order.client} · ${order.code} · ${when}</span></div>`
  } else if(shortage) {
    advice='<div class="first-lot">Le solde ne permet d’acheter aucune des palettes manquantes.</div>'
  }
  return `<section class="tomorrow" data-short="${!!shortage}" aria-label="Budget du lendemain" aria-live="polite">
    <div class="budget-head"><b>Jour ${shift.day+1} · Marchandises</b><span>Solde après achat <b>${euros.format(balance)}</b></span></div>
    <div class="budget-line"><b>${count} ${label} à acheter · ${euros.format(cost)}</b>
      <span>${shortage?'Il manque '+euros.format(shortage)+' pour tout acheter à 8 h':
        (cost?'Après les marchandises · '+euros.format(balance-cost):'Besoins couverts')}</span></div>
    <div class="budget-track" aria-hidden="true"><div style="width:${percent}%"></div></div>
    <div class="budget-detail">${detail}<span>Reports inclus · ${covered?'Déjà en réserve ou en route · '+covered:'Réserve et arrivages pris en compte'}</span></div>
    ${group?`<span>Transit du Port fournit ${group.qty} × ${products[group.product].goods} à ${clockLabel(transit)}. Lot déjà déduit.</span>`:''}
    ${advice}
  </section>`
}

// Service time follows the running simulation, independently of rendering.
// The host measures it once for the team. A jump with T is not time played.
const careerPace=(()=>{
  const stages=[
    ['equipment','Première amélioration'],
    ['cash','10 000 € en caisse'],
    ['dock','Contrats de transport à E03'],
    ['depot','Rachat du dépôt']
  ]
  const fresh=()=>({ms:0,duo:0,partial:false,marks:{}})
  function resumeOldCareer() {
    const pace=campaign.pace=fresh()
    pace.partial=true
    // Unknown durations are distinct from stages still ahead.
    if(purchases.size || [1,2,3].some(i=>lanInventory(i).size) || guestPastPurchases.length) pace.marks.equipment=null
    if(campaign.chapter>=3 || statement(shift.day).cash>=10000) pace.marks.cash=null
    if(campaign.chapter>=4) pace.marks.dock=null
    if(campaign.acquiredDay) pace.marks.depot=null
  }
  function valid(pace,day) {
    if(pace===undefined) return true
    const duration=t=>Number.isFinite(t) && t>=0 && t<=Number.MAX_SAFE_INTEGER
    const times=p=>p && duration(p.ms) && duration(p.duo) && p.duo<=p.ms
    if(!times(pace) || typeof pace.partial!=='boolean' ||
       !pace.marks || typeof pace.marks!=='object' || Array.isArray(pace.marks)) return false
    return Object.entries(pace.marks).every(([key,m])=>stages.some(([id])=>id===key) &&
      (m===null?pace.partial:times(m) && m.ms<=pace.ms && m.duo<=pace.duo &&
        Number.isSafeInteger(m.day) && m.day>=1 && m.day<=day && duration(m.at) && m.at<=closing))
  }
  function tick(ms,paired) {
    const pace=campaign.pace
    if(!pace || ms<=0) return
    pace.ms+=ms
    if(paired) pace.duo+=ms
  }
  function mark(key) {
    const pace=campaign.pace
    if(!pace || lanRole==='guest' || Object.hasOwn(pace.marks,key)) return
    pace.marks[key]={day:shift.day,at:shift.elapsed,ms:pace.ms,duo:pace.duo}
    if(lanRole==='host') notifyLanBusiness()
  }

  // Read only when the page is opened. Never copy a solo run into a
  // network packet, or a hosted career into the solo save.
  let other=null
  function compare() {
    other=null
    try {
      const text=localStorage.getItem(lanRole?saveKey:lanSaveKey)
      if(text) other=parseCareer(text)?.campaign?.pace || null
    } catch { /* The current career remains visible without local storage. */ }
  }
  const runs=()=>lanRole?[other,campaign.pace]:[campaign.pace,other]
  function duration(ms) {
    const sec=Math.floor(ms/1000)
    const pair=n=>String(n).padStart(2,'0')
    return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(pair).join(':')
  }
  function difference(solo,lan,key) {
    const a=solo?.marks[key],b=lan?.marks[key]
    if(!a || !b || solo.partial || lan.partial || !b.duo) return null
    return Math.floor(b.ms/1000)-Math.floor(a.ms/1000)
  }
  function cell(run,key) {
    const m=run?.marks[key]
    if(!m) return `<td class="pace-empty">${m===null?'Acquis avant le suivi':'—'}</td>`
    return `<td>${duration(m.ms)}<small>J${m.day} · ${clockLabel(m.at)}</small></td>`
  }
  function markup() {
    if(!campaign.pace) return ''
    const [solo,lan]=runs()
    const partial=solo?.partial || lan?.partial
    const note=partial?'Suivi partiel sur une ancienne partie. Les temps commencent à la reprise.':
      !other?'Ouvrez une carrière '+(lanRole?'solo':'LAN comme hôte')+' sur ce PC pour comparer les temps.':
      'L’écart compare les durées totales. Une valeur négative indique un jalon atteint plus vite en LAN.'
    return `<section class="pace" aria-label="Temps de carrière">
      <div class="pace-top"><h3>Temps de service</h3>
        <button type="button" data-export-pace>Exporter en CSV</button></div>
      <table><thead><tr><th scope="col">Jalon</th>
        <th scope="col">Solo</th><th scope="col">LAN</th><th scope="col">Écart LAN</th></tr></thead>
      <tbody>${stages.map(([key,title])=>{
        const diff=difference(solo,lan,key)
        const delta=diff===null?'—':(diff<0?'−':diff>0?'+':'')+duration(Math.abs(diff)*1000)
        return `<tr data-stage="${key}" data-reached="${Object.hasOwn(campaign.pace.marks,key)}">
          <th scope="row">${title}</th>${cell(solo,key)}${cell(lan,key)}
          <td class="${diff===null?'pace-empty':diff<=0?'pace-fast':'pace-slow'}">${delta}</td></tr>`
      }).join('')}</tbody></table>
      <div class="pace-current">${solo?'<span data-solo></span>':''}${lan?'<span data-lan></span>':''}</div>
      <div class="pace-note">${note} Les sauts avec T et les bilans sont exclus.</div>
    </section>`
  }
  function refresh(panel) {
    const clock=panel.querySelector('.pace-current')
    if(!clock) return
    const [solo,lan]=runs()
    if(solo) clock.querySelector('[data-solo]').textContent='Solo · '+duration(solo.ms)
    if(lan) clock.querySelector('[data-lan]').textContent='LAN · '+duration(lan.ms)+' dont '+duration(lan.duo)+' en équipe'
    panel.querySelector('[data-export-pace]').onclick=exportCSV
  }
  function exportCSV() {
    const [solo,lan]=runs()
    const rows=[['Version','Révision','Mode','Suivi','Jalon','État','Jour','Heure du jeu','Service (s)','En équipe (s)','Écart LAN (s)']]
    for(const [key,title] of stages) {
      for(const [mode,run] of [['Solo',solo],['LAN',lan]]) {
        if(!run) continue
        const m=run.marks[key]
        rows.push([gameVersion,window.quaiLan?.revision || '',mode,run.partial?'Partiel':'Complet',title,
          m?'Atteint':m===null?'Acquis avant le suivi':'En cours',m?.day,m && clockLabel(m.at),
          m && Math.floor(m.ms/1000),mode==='LAN' && m?Math.floor(m.duo/1000):'',
          mode==='LAN'?difference(solo,lan,key):''])
      }
    }
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
    link.download=`Quai-07-Progression-${lanRole?'LAN':'Solo'}-J${shift.day}.csv`
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  }
  return {fresh,resumeOldCareer,valid,tick,mark,compare,markup,refresh,duration}
})()
