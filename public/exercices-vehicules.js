// Atelier Y. Le parc, les fourches, les refus et les contacts restent ceux du jeu.
// Seuls les départs et les critères de réussite sont propres à l'entraînement.
const exercices=(()=>{
  const list=[
    ['elec','Du quai D01 au pied d’A04',
      'Prenez L001 sur D01 avec Espace. Essayez la butée avec ↑, reculez tout droit jusqu’au cercle devant A04 et reposez la palette au sol.'],
    ['gerbeur','Premier étage et butée',
      'Reprenez la palette au sol. Levez au premier étage, testez la butée avec une deuxième pression sur ↑ puis rangez la palette en A04.'],
    ['base','Du premier au deuxième étage',
      'Reprenez L001 au premier étage d’A04. Reculez pour dégager le rayon, montez au deuxième étage puis reposez la palette en A04.'],
    ['retract','Au fond du troisième étage',
      'Reprenez L001 au deuxième étage d’A04. Reculez puis montez au troisième. À l’arrêt, déployez le mât avec M. Posez au fond et rentrez le mât.'],
    ['diesel','Surcharge et changement d’engin',
      'Essayez de lever le bloc de fonte de 1 850 kg avec le transpalette. Après le refus, dégagez D01 et rejoignez le diesel à pied avec X. Transportez la charge jusqu’au cercle.'],
    ['pince','Refus, centrage et serrage',
      'Les pinces sont décalées. Essayez Espace, maintenez H pour recentrer le tablier, puis reprenez la palette. Reculez de 6 m et posez dans le cercle.'],
    ['tracteur','Virage, marche arrière et attelage',
      'Attelez avec Espace, sortez du garage, virez et reculez. Dételez hors du cercle, réattelez puis centrez la remorque dans la cible avant de dételer.'],
    ['porte','Deux allers-retours au seuil est',
      'Au volant du diesel, reculez vers la cour puis revenez dans le hall. Reprenez la citerne et refaites le trajet, charge basse. Suivez les feux et la course du tablier.']
  ].map(([id,summary,goal])=>({id,summary,goal,place:yard.place(id==='porte'?'diesel':id,false),
    name:id==='porte'?'Porte est en mouvement':yard.spec(id).name}))
  const seriesLength=list.filter(v=>v.id!=='porte').length
  const passed=new Set()
  let s=null
  const allowed=()=>!careerMode && !lanRole && !benchmarkScene && front.hidden
  const canStart=id=>allowed() && list.some(v=>v.id===id)
  function start(id,series=false,source=null) {
    if(!canStart(id)) return false
    if(series && id==='elec') passed.clear()
    const sku=id==='diesel'?'BL':id==='porte'?'CI':null
    launch(false,null,driverView,sku,{fleet:{id,series,source}})
    return true
  }
  function next() {
    if(!s?.done || !s.series || s.index+1>=seriesLength) return false
    // Chaque reprise de L001 conserve la pose réelle, y compris son angle.
    const next=list[s.index+1].id
    return start(next,true,['gerbeur','base','retract'].includes(next)?s.result:null)
  }
  function retry() {
    return !!s && start(s.id,s.series,s.source)
  }
  function stop() {
    if(s && allowed()) launch(false)
  }
  function reset() { s=null }
  const position=(x,z,tier=0,a=0)=>({x,z,tier,a})
  const range=(p,b)=>Math.hypot(p.x-b.x,p.z-b.z)
  const mark=p=>({x:p.x,z:p.z,y:tiers[p.tier] || 0})
  function prepare({id,series,source}) {
    if(!canStart(id)) return false
    const rack=bays.find(b=>b.id==='A04')
    const first=position(inlets[0].x,0),second=position(first.x+6,0),third=position(first.x+12,0)
    // Tout le diamètre du cercle de dépose doit laisser la palette
    // en face de la travée pour la reprise au gerbeur, même en bordure.
    const stage=position(rack.x,0)
    const shelf=tier=>position(source?.x ?? rack.x-.85,rack.z+(tier===3?-1.35:.20),tier,-Math.PI/2)
    const bay={gerbeur:1,base:2,retract:3}[id]
    const initial=source || ({gerbeur:position(rack.x-.85,0),base:shelf(1),retract:shelf(2),pince:second,
      porte:position(sideWall-14.5,depotPlan.gateZ)})[id] || first
    const target=bay?shelf(bay):id==='elec'?stage:id==='pince'?third:second
    s={id,index:list.findIndex(v=>v.id===id),series,source:initial,target,done:false,
      stopped:false,rejected:false,retrieved:false,gripped:false,placed:false,travel:0,passes:0}
    // Préparer le bon poste, sans achat, prime, ni immobilisation du passage D01.
    const v=id==='diesel'?'elec':id==='porte'?'diesel':id
    const fleet=yard.wire()
    if(v!==fleet.active[0]) {
      const seat=fleet.parked.find(p=>p.id===v)
      const home=depotPlan.slot(fleet.active[0])
      Object.assign(seat,{id:fleet.active[0],x:home.x,z:home.z,heading:home.heading})
      fleet.active[0]=v
    }
    if(id==='diesel') Object.assign(fleet.parked.find(p=>p.id==='diesel'),{x:-7.9,z:-2.95,heading:Math.PI})
    yard.restore(fleet)
    wide=0
    if(id==='tracteur') {
      const t=depotPlan.slot(id)
      x=t.x;z=t.z;heading=t.heading
      s.target=position(depotPlan.axis,-.1)
      return
    }
    const p=s.load=pallets[0]
    assignShipment(p,shipment(++freeSerial,masses[0],false))
    Object.assign(p,initial,{active:true})
    locateStock(p)
    heading=bay?-Math.PI/2:Math.PI
    x=bay?p.x:p.x+4
    z=bay?p.z+4.1:p.z
    if(id==='pince' || id==='diesel') x=p.x+2
    if(id==='pince') {
      // Décalage réel au premier essai. H recentre les lames sans déplacer le colis.
      purchases.set('sideshift',equipment.find(v=>v.id==='sideshift'))
      syncEquipment()
      z+=.055
      sideShift=-.145
    }
    if(id==='porte') x=sideWall-7.5
  }
  function finish() {
    s.done=true
    passed.add(s.id)
    if(s.load) {
      const {x,z,tier,a}=s.load
      s.result=position(x,z,tier,a)
    }
    instruction='Exercice réussi · Y pour le bilan.'
    dirty=true
  }
  function limit(id) {
    if(s?.id===id) s.stopped=true
  }
  function refusal(id,p) {
    if(s && p===s.load && (s.id==='pince' && id==='pince' || s.id==='diesel' && id==='elec')) s.rejected=true
  }
  function pick(p) {
    if(!s || p!==s.load) return
    s.placed=false
    // Une dépose trop courte peut être reprise au même étage sans perdre
    // le bénéfice de la première reprise réelle à l’étage demandé.
    if(yard.current()===s.id && (!s.source.tier || p.tier===s.source.tier && p.bay?.id==='A04'))
      s.retrieved=true
    s.gripped=s.retrieved && yard.current()===s.id
  }
  function inTarget(p,bay=p.bay) {
    if(!s.target.tier) return range(s.target,p)<=1
    return bay?.id==='A04' && fullyInside(footprint(p),bay,s.target.tier) &&
      (s.id!=='retract' || p.z<bay.z-.9)
  }
  function deposit(p,tier) {
    if(!s || s.done || s.load!==p || !s.gripped || yard.current()!==s.id) return
    s.gripped=false
    const {id,target}=s
    if(tier!==target.tier || p.lost || p.loose || p.wear || !inTarget(p)) return
    if(tier) s.placed=id==='gerbeur'?s.stopped:id==='base' || yard.out>.95
    else s.placed=range(s.source,p)>=4 && (id==='elec'?s.stopped:
      id==='pince'?s.rejected && yard.pressure>.95:s.rejected && p.mass>yard.spec('elec').capacity)
  }
  // Ces événements viennent d'un attelage ou d'un dételage effectivement accepté.
  function hitch(t) {
    if(s?.id!=='tracteur' || s.done) return
    if(t.attached) {
      if(s.outside) s.again=true
    } else if(range(t,s.target)>2) s.outside=true
    else if(s.again && s.turned && s.travel>=.6) finish()
  }
  function step(dt) {
    if(!s || s.done || walking.active) return
    const id=yard.current(),p=s.load
    if(s.id==='tracteur') {
      if(id==='tracteur' && yard.coupled) {
        const t=yard.displayTrailer
        if(Math.abs(Math.sin(t.heading-heading))>.08) s.turned=true
        if(velocity<0) s.travel+=-velocity*dt
      }
      return
    }
    if(!p.active || p.wear || p.lost || p.fall || p.outbound) return
    if(s.id==='porte') {
      if(id!=='diesel' || s.passes<2 && cargo || s.passes>=2 && cargo!==p) return
      const dir=s.passes%2?-1:1
      if(dir*(x-sideWall)>=7.25 && Math.abs(z-depotPlan.gateZ)<3.2) {
        if(++s.passes===4) finish()
      }
      return
    }
    if(!s.placed || id!==s.id || cargo || fork.carry || lift!==fork.base) return
    if(p.loose || p.pushed || p.tier!==s.target.tier || !inTarget(p)) {
      s.placed=false
      return
    }
    if(s.id==='retract' && yard.out>.01) return
    if(shapes(rect(x,z,heading)).blades.some(b=>overlaps(b,footprint(p)))) return
    finish()
  }
  const guideTo=(title,text,target=null)=>({title,text,target})
  const meters=d=>d.toFixed(1).replace('.',',')+' m'
  function trailerGuide() {
    const t=yard.displayTrailer
    if(!t.attached) {
      const tongue=offset(rect(t.x,t.z,t.heading),2.6,0)
      const gap=range(offset(rect(x,z,heading),-1.2,0),tongue)
      return guideTo(s.outside?'Réatteler':'Atteler',gap>.72?'S · Alignez le crochet à moins de 70 cm':'À l’arrêt · Espace pour atteler',tongue)
    }
    const d=range(t,s.target)
    if(!s.turned) return guideTo('Virage','Z · Sortez tout droit, puis braquez légèrement')
    if(s.travel<.6) return guideTo('Marche arrière','S · Reculez encore de '+meters(.6-s.travel))
    if(!s.again) return guideTo('Dépose hors cible',d<=2?'Éloignez la remorque du cercle':'À l’arrêt · Espace pour dételer',{...s.target,radius:2})
    return guideTo('Remorque · '+meters(d),d<=2?'Stop · Espace pour dételer':'Centrez la remorque dans le cercle',{...s.target,radius:2})
  }
  function guide() {
    if(!s) return null
    const {id,load:p}=s
    const g=guideTo
    if(s.done) return g('Exercice réussi',s.series && s.index+1<seriesLength?'Y · Exercice suivant':s.series?'Y · Bilan du relais':'Y · Rejouer ou changer d’engin')
    if(p && (!p.active || p.wear || p.lost || p.fall || p.outbound)) return g('Charge perdue ou abîmée','Y · Recommencer cet exercice')
    const wanted=id==='porte'?'diesel':id==='diesel' && !s.rejected?'elec':id
    if(walking.active || yard.current()!==wanted) {
      const v=yard.position(wanted)
      const name=yard.spec(wanted).name
      if(walking.active) return g(name,'X · Montez par le flanc',v)
      if(id==='diesel' && s.rejected && yard.current()==='elec')
        return g('Surcharge refusée','Libérez l’axe de D01, puis X pour descendre',v)
      return g(name,'X · Descendez à vide, fourches basses',v)
    }
    if(id==='tracteur') return trailerGuide()
    if(id==='porte') {
      if(s.passes===2 && !cargo) return g('Citerne · 1 230 kg','Maj + Z puis Espace · Prenez la citerne',mark(p))
      if(s.passes===3 && !cargo) return g('Reprenez la citerne','Espace · Revenez en charge',mark(p))
      if(s.passes<2 && cargo) return g('Trajet à vide','Reposez la citerne dans le hall')
      const out=s.passes%2===0
      if(!out && x>=sideWall+7 && cour.state.gate>=depotPlan.gateHeight)
        return g('Arrêt côté cour','Attendez le début de la fermeture')
      return g((s.passes+1)+'/4 · '+(cargo?'En charge':'À vide'),
        out?'S · Reculez au vert vers la cour':'Z · Revenez au vert dans le hall',
        {x:sideWall+(out?7.5:-7.5),z:depotPlan.gateZ})
    }
    if(s.placed) return g('Dépose validée',yard.out>.01?'M · Rentrez le mât à l’arrêt':'S · Dégagez complètement les lames')
    if(p.loose) return g('Appui incomplet','Laissez stabiliser, puis reprenez la palette',mark(p))
    if(!cargo) {
      if(id==='diesel' && !s.rejected) return g('Bloc de fonte · 1 850 kg','Espace · Testez la limite du transpalette',mark(p))
      if(id==='pince' && !s.rejected) return g('Pinces décalées','Espace · Essayez la prise décentrée',mark(p))
      if(id==='pince' && Math.abs(sideShift)>.02) return g('Prise refusée','Maintenez H pour recentrer les pinces',mark(p))
      const grip=lift===tiers[p.tier] && !fork.carry && support(p.tier)
      const ready=grip && grip.front-grip.back>=.8
      const how=ready?'Espace · Soulevez la charge':fork.carry?'Espace · Revenez en mode Déposer':
        p.tier>tierFor(fork.base)?'↑ · Montez les lames à vide':p.tier<tierFor(fork.base)?'↓ · Baissez les lames':'Maj + Z · Engagez les deux lames'
      return g(p.tier?'Reprise · A04 · '+tierName[p.tier]:'Prise · '+p.bill.ref,how,mark(p))
    }
    if(id==='elec' && !s.stopped) return g('Levée courte','↑ · Essayez de monter d’un étage')
    if(id==='pince' && !s.rejected) return g('Essai décentré manqué','Y · Recommencez et essayez Espace avant H')
    if(s.target.tier) {
      if(!s.gripped) return g('Reprise requise','Y · Recommencez depuis A04')
      const tier=s.target.tier,dest=mark(s.target)
      if(p.withdrawing && tierFor(fork.base)!==tier) return g('Retrait · A04','S · Reculez hors du rayon avant de lever')
      const title='A04 · '+(id==='retract'?'3e étage · Fond':tierName[tier])
      if(tierFor(fork.base)<tier) return g(title,'↑ · Montez face au repère blanc',dest)
      if(lift!==fork.target) return g(title,'Attendez la fin de la levée',dest)
      if(id==='gerbeur' && !s.stopped) return g('Butée du gerbeur','↑ · Essayez le deuxième étage',dest)
      if(id==='retract' && yard.out<.95) return g('Déport de 1,60 m',
        yard.busy?'Attendez la fin du déploiement':'M · Sortez le mât à l’arrêt',dest)
      const bay=bays.find(b=>b.id==='A04')
      const ready=inTarget(p,bay)
      return g(title,ready?'Espace · Posez sur la tablette':
        p.z<dest.z?'Maj + S · Reculez vers le repère':'Maj + Z · Rentrez tous les pieds',dest)
    }
    const d=range(p,s.target)
    if(fork.base) return g('Retour au sol','↓ · Abaissez la charge',mark(s.target))
    const reverse=(s.target.x-p.x)*Math.cos(heading)+(s.target.z-p.z)*Math.sin(heading)<0
    return g('Dépose · '+meters(d),d<=1 && range(p,s.source)>=4?'Stop · Espace pour poser':
      reverse?'S · Reculez vers le cercle':'Z · Avancez vers le cercle',{...mark(s.target),radius:1})
  }
  return {list,seriesLength,start,stop,next,retry,reset,prepare,limit,refusal,pick,deposit,hitch,step,guide,
    get active(){return !!s},get id(){return s?.id},get index(){return s?.index},
    get series(){return !!s?.series},get done(){return !!s?.done},get completed(){return [...passed]}}
})()
