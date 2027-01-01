// Les deux guides se consultent hors ligne. La recherche porte sur tous les
// chapitres, puis effacer la recherche ramène à la dernière rubrique lue.
function createGuide(panel, chapters, manual, back) {
  const hint=manual?'Rechercher dans le manuel':'Rechercher une touche ou une action'
  panel.innerHTML=`
    <div class="guide-bar">
      <button class="guide-back">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7"/></svg>
        Retour <kbd>Échap</kbd>
      </button>
      <label class="guide-search">
        <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        <input type="search" aria-label="${hint}" placeholder="${hint}" autocomplete="off">
      </label>
    </div>
    <div class="guide-body">
      <nav class="guide-index" aria-label="Rubriques"></nav>
      <div class="guide-content" tabindex="0" role="region" aria-label="Contenu"></div>
    </div>`
  const input=panel.querySelector('input')
  const index=panel.querySelector('nav')
  const content=panel.querySelector('.guide-content')
  const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/['’–-]/g,' ')
  const add=(parent,tag,text)=>{
    const el=document.createElement(tag)
    if(text) el.textContent=text
    parent.append(el)
    return el
  }
  let selected=0
  panel.querySelector('.guide-back').onclick=back
  const topics=chapters.map(({titre,questions,touches},id)=>{
    const link=add(index,'button',titre)
    link.onclick=()=>{selected=id;input.value='';render()}
    const rows=(questions || touches).map(([label,body])=>({
      label,body,key:normalize(label).split(/[^a-z0-9]+/),search:normalize([titre,label,body].join(' '))
    }))
    return {link,titre,rows}
  })
  function render() {
    content.replaceChildren()
    const terms=normalize(input.value).trim().split(/\s+/).filter(Boolean)
    const byKey=!manual && terms.length===1 && /^(?:[a-z]|f\d{1,2})$/.test(terms[0])
    let first=true
    topics.forEach(({link,titre,rows},id)=>{
      const active=!terms.length && selected===id
      link.setAttribute('aria-pressed',String(active))
      if(!active && !terms.length) return
      const matches=rows.filter(row=>byKey?row.key.includes(terms[0]):terms.every(t=>row.search.includes(t)))
      if(!matches.length) return
      const group=add(content,'section')
      add(group,'h3',titre)
      const list=manual?null:add(group,'dl')
      for(const {label,body} of matches) {
        if(manual) {
          const item=add(group,'details')
          add(item,'summary',label)
          add(item,'p',body)
          item.open=first
          first=false
        } else {
          add(add(list,'dt'),'kbd',label)
          add(list,'dd',body)
        }
      }
    })
    if(!content.children.length) add(content,'p','Aucun résultat. Essayez un autre mot ou sélectionnez une rubrique.')
    content.scrollTop=0
  }
  input.oninput=render
  index.onkeydown=e=>{
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) return
    const direction=e.key==='ArrowLeft' || e.key==='ArrowUp'?-1:1
    const current=topics.findIndex(t=>t.link===e.target)
    const {link}=topics[(current+direction+topics.length)%topics.length]
    e.preventDefault()
    link.focus()
    link.click()
  }
  return ()=>{
    input.value=''
    render()
    topics[selected].link.scrollIntoView({block:'nearest',inline:'nearest'})
    input.focus({preventScroll:true})
  }
}
