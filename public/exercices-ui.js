// Le dialogue Y reste propriétaire de la pause, du focus et du pointeur.
function createExercicesUI(panel,close,refreshContracts) {
  const find=id=>panel.querySelector('#'+id)
  const tab=find('cour-tab-exercices'),contracts=find('cour-tab-contrats')
  const root=find('cour-exercices'),list=exercices.list
  const series=list.filter(e=>e.id!=='porte')
  const style=document.createElement('style')
  style.textContent=`
#cour-tabs{display:flex;padding:.25em;gap:.25em;margin:1em 0;background:#091b27;border-radius:.72em}
#cour-dialog #cour-tabs button{flex:1;padding:.55em .3em;white-space:normal}
#cour-dialog #cour-tabs button[aria-pressed=false]:not(:hover){background:none;border-color:transparent;color:#bad0d8}
#cour-exercices{display:grid;gap:.8em}
#cour-exercices h3{border:0;padding:0}
#cour-exercices .ex-row,#cour-exercices .ex-actions{display:flex;align-items:center;gap:.6em;flex-wrap:wrap}
#cour-exercices .ex-row{justify-content:space-between}
#cour-exercices .ex-box{display:grid;gap:.7em;border:1px solid #47777b;border-radius:.75em;
 background:linear-gradient(105deg,#163944,#12303c);padding:1em}
#cour-exercices .ex-box section{flex:1 1 270px;display:grid;gap:.2em}
#cour-exercices .ex-accent{color:#ffcb6c}
#cour-dialog #cour-exercices .ex-go{color:#11212c;background:#ffbc45;border-color:#ffc458}
#cour-dialog #cour-exercices button{white-space:normal}
#cour-dialog #cour-exercices button:disabled{filter:none}
#cour-exercices .ex-count{font-variant-numeric:tabular-nums;color:#9bead4;font-weight:720}
#cour-exercices .ex-grid{display:grid;gap:.65em;grid-template-columns:repeat(2,minmax(0,1fr))}
#cour-dialog #cour-exercices .ex-card{display:flex;gap:.85em;align-items:center;padding:.82em;
 text-align:left;background:#182f3d;border:1px solid #405f6e;line-height:1.28;border-radius:.7em}
#cour-dialog #cour-exercices .ex-card:enabled:hover{background:#203e4d;border-color:#9fdbcd}
#cour-dialog #cour-exercices .ex-card[aria-current=step]{border-color:#ffbf47}
#cour-exercices .ex-card svg{flex:none;width:3.2em}
#cour-exercices .ex-card span{display:grid;gap:.21em;flex:1}
#cour-exercices .ex-card small{font-size:.77em;color:#a6c4d2;letter-spacing:.07em;text-transform:uppercase}
#cour-exercices .ex-card em{font-size:.9em;color:#c3d7de;font-style:normal;font-weight:480}
#cour-exercices .ex-card::after{content:'';flex:none;width:.43em;height:.43em;border:solid #abcbd8;
 border-width:2px 2px 0 0;transform:rotate(45deg);margin-right:.22em}
#cour-exercices .ex-card.finished small{color:#95ecd5}
@media(min-width:681px) and (max-height:840px){
 #cour-dialog:has(#cour-exercices:not([hidden])){font-size:clamp(13px,1.9dvh,15px);padding:1.2em}
 #cour-tabs{margin:.75em 0}
 #cour-dialog #cour-exercices .ex-card{padding:.68em .8em}
 #cour-exercices .ex-box{padding:.8em 1em}
}
@media(min-width:681px) and (max-height:590px){
 #cour-dialog:has(#cour-exercices:not([hidden])){font-size:12.5px;padding:.7em}
 #cour-dialog:has(#cour-exercices:not([hidden])) .cour-top .cour-eyebrow{display:none}
 #cour-dialog #cour-title{font-size:1.48em}
 #cour-tabs{margin:.44em 0}
 #cour-dialog #cour-tabs button,#cour-dialog #cour-close,#cour-dialog #cour-exercices button,#cour-dialog #cour-exercices .ex-card{padding:.35em .6em}
 #cour-exercices,#cour-exercices .ex-box,#cour-exercices .ex-grid{gap:.42em}
 #cour-exercices .ex-box{padding:.5em .8em}
 #cour-exercices .ex-box:has(.ex-actions:not([hidden])){display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap}
 #cour-exercices .ex-box>.ex-row{flex:1 1 270px}
 #cour-exercices .ex-card span{gap:.08em}
}
@media(max-width:680px){
 #cour-exercices .ex-grid{grid-template-columns:1fr}
 #cour-dialog #cour-title{font-size:1.4em}
 #cour-dialog #cour-close{padding:.52em .6em}
 #cour-exercices .ex-card svg{width:2.55em}
}
`
  document.head.append(style)
  const ready=()=>!careerMode && !lanRole
  // Le même dialogue sert à toutes les parties, y compris après un relais.
  function syncMode() {
    tab.hidden=tab.disabled=careerMode
    if(!careerMode) return
    tab.setAttribute('aria-pressed','false')
    root.hidden=true
    root.replaceChildren()
  }
  function leave(action) {
    close()
    action()
  }
  function select(show) {
    if(show && careerMode) return
    importsUI.hide()
    root.hidden=!show
    find('cour-contrats').hidden=show
    find('cour-title').textContent=show?'Atelier de conduite':'Cour extérieure'
    tab.setAttribute('aria-pressed',String(show))
    contracts.setAttribute('aria-pressed',String(!show))
    panel.scrollTop=0
    if(show) catalogue()
    else refreshContracts()
  }
  contracts.onclick=()=>select(false)
  tab.onclick=()=>select(true)
  find('cour-tabs').onkeydown=event=>{
    if(!['ArrowLeft','ArrowRight'].includes(event.key) || contracts.disabled) return
    event.preventDefault()
    const options=[contracts,tab,find('cour-tab-imports')].filter(el=>!el.hidden && !el.disabled)
    const other=options[(options.indexOf(event.target)+(event.key==='ArrowRight'?1:-1)+options.length)%options.length]
    other.click()
    other.focus()
  }
  // Les scènes sont des départs autonomes. Aucun simple changement d'onglet
  // ne doit réinitialiser une partie ou effacer une tentative.
  function confirmLaunch(source,title,text,action,quit=false) {
    if(!ready()) return
    root.innerHTML=`
      <div class="ex-box">
        <span class="cour-eyebrow">${quit?'Fin de l’exercice':'Préparation'}</span>
        <h3></h3><p></p>
        <p class="ex-accent" id="exercices-avertissement"></p>
        <div class="ex-actions">
          <button id="exercices-confirmer" class="ex-go" aria-describedby="exercices-avertissement"></button>
          <button id="exercices-annuler">Annuler</button>
        </div>
      </div>`
    root.querySelector('h3').textContent=title
    root.querySelector('p').textContent=text
    find('exercices-avertissement').textContent=exercices.active?
      'La tentative actuelle sera remplacée.':'Le service libre et ses contrats seront réinitialisés. Votre carrière reste intacte.'
    const ok=find('exercices-confirmer')
    ok.textContent=quit?'Retour au mode libre':'Démarrer'
    ok.onclick=()=>{if(ready()) leave(action)}
    find('exercices-annuler').onclick=()=>{
      catalogue()
      root.querySelector(source)?.focus()
    }
    panel.scrollTop=0
    ok.focus()
  }
  function catalogue() {
    const {active,done,id,completed}=exercices
    const index=list.findIndex(e=>e.id===id)
    const current=list[index],next=series[index+1]
    const score=series.filter(e=>completed.includes(e.id)).length
    const guide=active && exercices.guide()
    const finish=done && exercices.series && !next
    const stage=exercices.series?'Relais · '+(index+1)+' / '+series.length:'Exercice individuel'
    root.innerHTML=`
      <div class="ex-box">
        <div class="ex-row"><section>
          <span class="cour-eyebrow"></span><h3></h3><p></p>
        </section><button class="ex-go" id="exercices-serie">Lancer le relais</button></div>
        <div class="ex-actions" ${active?'':'hidden'}>
          <button class="ex-go" id="exercices-suivant" ${done && next?'':'hidden'}>Exercice suivant</button>
          <button id="exercices-reprendre">Reprendre</button>
          <button id="exercices-recommencer">Recommencer</button>
          <button id="exercices-quitter">Quitter l’exercice</button>
        </div>
      </div>
      <div class="ex-row"><strong>Au choix</strong>
        <span class="ex-count">${score} / ${series.length} validés</span></div>
      <div class="ex-grid"></div>`
    root.querySelector('.cour-eyebrow').textContent=active?stage:'Mode libre · Solo'
    root.querySelector('h3').textContent=finish?'Relais terminé · '+series.length+' sur '+series.length:
      active?current.name+(done?' · Réussi':''):'Le relais des sept engins'
    root.querySelector('p').textContent=!ready()?
      'Revenez à l’accueil, lancez le mode libre en solo et ouvrez les exercices avec Y.':
      !active?'Du quai D01 au troisième étage d’A04, puis charge lourde, pinces et attelage.':
      finish?'Les sept exercices sont réussis. Essayez la porte est en bonus ou rejouez un exercice.':
      done?(next?'À suivre · '+next.name:'Choisissez un autre exercice ou revenez en mode libre.'):
      [guide?.title,guide?.text].filter(Boolean).join(' · ')
    const relay=find('exercices-serie')
    relay.disabled=!ready()
    relay.hidden=active && exercices.series && !finish
    if(finish) relay.textContent='Rejouer le relais'
    relay.onclick=()=>confirmLaunch('#exercices-serie','Le relais des sept engins',
      'Commencez au transpalette électrique. Ouvrez Y après chaque réussite pour passer à l’engin suivant.',
      ()=>exercices.start(series[0].id,true))
    find('exercices-reprendre').onclick=close
    find('exercices-recommencer').onclick=()=>leave(()=>exercices.retry())
    find('exercices-suivant').onclick=()=>leave(()=>exercices.series?exercices.next():exercices.start(next.id))
    find('exercices-quitter').onclick=()=>confirmLaunch('#exercices-quitter','Quitter l’atelier ?',
      'Vous retrouverez votre chariot personnel au début d’un nouveau service libre.',()=>exercices.stop(),true)
    const grid=root.querySelector('.ex-grid')
    for(const [i,item] of list.entries()) {
      const row=document.createElement('button')
      row.dataset.exercice=item.id
      row.className='ex-card'
      row.disabled=!ready()
      if(active && id===item.id) row.setAttribute('aria-current','step')
      const passed=completed.includes(item.id)
      row.classList.toggle('finished',passed)
      const place=item.id==='porte'?'Bonus':('Étape '+(i+1)+' · Place '+String(item.place).padStart(2,'0'))
      const icon=document.querySelector('#fleet-list [data-vehicle="'+item.id+'"] svg')
      row.innerHTML='<span><small></small><strong></strong><em></em></span>'
      if(icon) row.prepend(icon.cloneNode(true))
      if(item.id==='porte') row.insertAdjacentHTML('afterbegin',`
        <svg viewBox="0 0 50 32" fill="none" stroke="#91ead9" stroke-width="2" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 28h7V4h30v24h7M15 28V4m20 0v24M15 9h20M15 14h20"/>
          <path stroke="#ffbf47" d="M25 29V18m-5 5 5-5 5 5"/>
        </svg>`)
      row.querySelector('small').textContent=place+(passed?' · Validé':'')
      row.querySelector('strong').textContent=item.name
      row.querySelector('em').textContent=item.summary
      row.onclick=()=>confirmLaunch('[data-exercice="'+item.id+'"]',item.name,item.goal,()=>exercices.start(item.id))
      grid.append(row)
    }
  }
  return {
    syncMode,
    open(){
      syncMode()
      contracts.disabled=exercices.active
      select(exercices.active)
    },
    get visible(){return !root.hidden}
  }
}
