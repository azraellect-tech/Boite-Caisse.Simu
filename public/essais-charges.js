const freightUi=(()=>{
  const dialog=document.querySelector('#freight-dialog')
  const panel=document.querySelector('#freight-offer')
  const grid=document.querySelector('#freight-grid')
  const icons={
    TU:'<path d="M12 43V31L41 9h60v11L72 43zM31 43v-9L61 9M58 43v-9L88 9"/><circle cx="18" cy="38" r="6"/><circle cx="32" cy="38" r="6"/><circle cx="46" cy="38" r="6"/><circle cx="60" cy="38" r="6"/><circle cx="25" cy="26" r="6"/><circle cx="39" cy="26" r="6"/><circle cx="53" cy="26" r="6"/>',
    BO:'<path d="M41 6h27a20 20 0 0 1 0 40H41M63 11q10 15 0 30M70 11q10 15 0 30M77 11q10 15 0 30"/><circle cx="41" cy="26" r="20"/><circle cx="41" cy="26" r="7"/><path d="M41 10v4m0 24v4M25 26h4m24 0h4"/>',
    FU:'<path d="M20 13Q36 5 52 13v30q-16 8-32 0zM20 13q16 8 32 0M20 23q16 8 32 0M20 35q16 8 32 0M58 13q16-8 32 0v30q-16 8-32 0zM58 13q16 8 32 0M58 23q16 8 32 0M58 35q16 8 32 0"/>',
    CI:'<rect x="28" y="12" width="54" height="35" rx="4"/><path d="M48 11V6h14v5M28 22h54M28 35h54M40 12v35m15-35v35m15-35v35"/><path d="M30 30q12-9 24-2t26-2v18H30z" fill="currentColor" fill-opacity=".4"/>',
    VI:'<path d="M26 43l9-35h47l-9 35zm9-35 12 35h37L73 8M18 45h74M32 36l13-14m2 5 8-9m4 18 5-6"/>',
    MA:'<path d="M20 41h70v6H20zM43 40V18h39v22M49 18V9h24v9M22 40V27h20M54 21v17m8-17v17m8-17v17M82 28h9v6h-9"/><circle cx="32" cy="17" r="6"/>',
    PD:'<path d="M9 14h43v33H9zm49 0h43v33H58zM9 14l43 33m6-33 43 33M30 14v33m50-33v33M9 22h92M9 39h92"/>',
    SA:Array.from({length:3},(_,i)=>[21,55].map(x=>`<rect x="${x+i%2*3}" y="${10+i*12}" width="33" height="12" rx="6"/>`).join('')).join('')+'<path d="M39 10v36m31-36v36"/>'
  }
  grid.innerHTML=freight.list.map(item=>`<button data-load="${item.sku}" style="--ink:${item.color}">
    <span>${item.sku} · ${item.dock}<b>${item.mass} kg</b></span>
    <svg aria-hidden="true" viewBox="0 0 110 62" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      ${icons[item.sku]}<path stroke="#b48b59" stroke-width="4" d="M9 51h92M15 56h9m26 0h10m26 0h9"/>
    </svg>
    <strong>${item.goods}</strong><small>${item.handling}</small>
  </button>`).join('')
  function show() {
    if(lanRole==='guest' || menu.open || tablet.open || document.querySelector('dialog[open]') ||
      (front.hidden?careerMode:screenId!=='choices') || benchmarkScene) return
    keys.clear()
    document.querySelector('#freight-intro').textContent=front.hidden?
      'Choisir une charge relance ce service libre'+(lanPeer?' pour les deux pilotes':'')+'. Arrivage sur D01. Échap pour revenir.':
      'Choisissez une charge pour la recevoir sur D01. F1 permet de changer de lot. Votre carrière reste intacte.'
    dialog.showModal()
    syncDriverPointer()
  }
  document.querySelector('#open-freight').onclick=show
  document.querySelector('#close-freight').onclick=()=>dialog.close()
  dialog.onclose=()=>{last=performance.now();syncDriverPointer()}
  window.addEventListener('keydown',e=>{
    if(dialog.open) {
      e.stopImmediatePropagation()
      if(e.key==='F1' && !e.repeat) {e.preventDefault();dialog.close()}
    } else if(e.key==='F1' && !e.repeat) {
      e.preventDefault()
      e.stopImmediatePropagation()
      show()
    }
  },true)
  grid.onclick=e=>{
    const sku=e.target.closest('button')?.dataset.load
    if(!dialog.open || !freight.bySku(sku) || lanRole==='guest' || (front.hidden && careerMode)) return
    dialog.close()
    if(lanRole==='host') {
      fullFrame=0
      lanHeld=[]
      lanActions.length=0
    }
    launch(false,null,driverView,sku)
  }
  let previous=''
  function render() {
    const html=calendar.hidden?'':freight.offerCard(orderDay)
    panel.hidden=!html
    if(html!==previous) {
      panel.innerHTML=html
      previous=html
    }
  }
  panel.onclick=e=>{
    const date=Number(e.target.closest('[data-special]')?.dataset.special)
    if(!tablet.open || orderTab!=='orders' || date!==orderDay || !freight.available(date)) return
    const heavy=!!e.target.closest('[data-block]')
    if(lanRole==='guest') return requestLanOrder({action:'special',date,heavy})
    if(freight.accept(date,heavy)) {
      effects.play('confirm',.63)
      renderOrders(true)
    }
  }
  document.querySelector('#special-goods').onclick=()=>{
    document.querySelector('#qty-TU').closest('.product').scrollIntoView({block:'start'})
    document.querySelector('#qty-TU').focus({preventScroll:true})
  }
  document.querySelector('#see-cart').onclick=()=>checkout.scrollIntoView({block:'center'})
  return {render,get open(){return dialog.open}}
})()
