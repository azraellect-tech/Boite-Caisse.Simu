// Le bilan reste le seul état de fin de journée, y compris sur le serveur.
// L'appel est local au joueur qui vient de franchir 18 h sans badger.
const bossCall=(()=>{
  const panel=document.getElementById('boss-call')
  let stopVoice
  function show() {
    document.getElementById('boss-day').textContent='Jour '+shift.day
    panel.showModal()
    effects.play('open',.61)
    panel.classList.add('boss-live')
    stopVoice=effects.patron(()=>{
      // Recadrer les gestes sur le départ réel du son après décodage.
      for(const a of panel.getAnimations({subtree:true}))
        if(a.animationName?.startsWith('qboss-')) a.currentTime=0
    })
  }
  function dismiss() {
    if(!panel.open) return
    stopVoice?.()
    stopVoice=null
    panel.classList.remove('boss-live')
    panel.close()
  }
  panel.oncancel=e=>e.preventDefault()
  document.getElementById('boss-confirm').onclick=dismiss
  return {show,dismiss,get open(){return panel.open}}
})()
