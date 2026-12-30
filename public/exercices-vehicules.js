// Atelier Y. Le parc, les fourches, les refus et les contacts restent ceux du jeu.
// Seuls les départs et les critères de réussite sont propres à l'entraînement.
const exercices=(()=>{
  const list=[
    ['elec','Levée courte · 6 m au sol',
      'Prenez la palette de 740 kg sur D01. Testez la butée avec ↑ et reculez de 6 m jusqu’au cercle. Déposez avec Espace.'],
    ['pince','Refus, centrage et serrage',
      'Les pinces sont décalées. Essayez Espace, maintenez H pour recentrer le tablier, puis reprenez la palette. Reculez de 6 m et posez dans le cercle.'],
    ['gerbeur','Butée et rangement en A04',
      'Reprenez la palette et approchez de la travée A04. Levez au premier étage, testez la butée avec une deuxième pression sur ↑ puis rangez la palette.'],
    ['retract','Du premier au deuxième étage',
      'Reprenez la palette en A04 au premier étage. Reculez, montez au deuxième et déployez le mât avec M à l’arrêt. Posez, rentrez le mât puis reculez.'],
    ['tracteur','Virage, marche arrière et attelage',
      'Attelez avec Espace, sortez du garage, virez et reculez. Dételez hors du cercle, réattelez puis centrez la remorque dans la cible avant de dételer.'],
    ['diesel','Deux engins pour une citerne',
      'Tentez de prendre les 1 230 kg avec le transpalette. Après le refus, dégagez D01 et changez de véhicule à pied avec X. Transportez la citerne au diesel et posez-la dans la cible.'],
    ['porte','Deux allers-retours au seuil est',
      'Au volant du diesel, reculez vers la cour puis revenez dans le hall. Reprenez la citerne et refaites le trajet, charge basse. Suivez les feux et la course du tablier.']
  ].map(([id,summary,goal])=>({id,summary,goal,place:yard.place(id==='porte'?'diesel':id,false),
    name:id==='porte'?'Porte est en mouvement':yard.spec(id).name}))
  const passed=new Set()
  let s=null
  const allowed=()=>!careerMode && !lanRole && !benchmarkScene && front.hidden
  function start(id,series=false,source=null) {
    if(!allowed() || !list.some(v=>v.id===id)) return false
    if(series && id==='elec') passed.clear()
    const sku=id==='diesel' || id==='porte'?'CI':null
    launch(false,null,driverView,sku,{fleet:{id,series,source}})
    return true
  }
  function next() {
    if(!s?.done || !s.series || s.index>=5) return false
    return start(list[s.index+1].id,true,s.index<3?s.result:null)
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
    const rack=bays.find(b=>b.id==='A04')
    const first=position(inlets[0].x,0),second=position(first.x+6,0),third=position(first.x+12,0)
    const shelf=tier=>position(rack.x-.85,rack.z+.20,tier,-Math.PI/2)
    const bay=id==='gerbeur' || id==='retract'
    const initial=source || ({pince:second,gerbeur:third,retract:shelf(1),
      porte:position(sideWall-14.5,depotPlan.gateZ)})[id] || first
    const target=bay?shelf(id==='gerbeur'?1:2):id==='pince'?third:second
    s={id,index:list.findIndex(v=>v.id===id),series,source:initial,target,done:false,
      stopped:false,rejected:false,gripped:false,placed:false,travel:0,passes:0}
    // Préparer le bon poste, sans achat, prime, ni immobilisation du passage D01.
    const v=id==='diesel'?'elec':id==='porte'?'diesel':id
    const fleet=yard.wire()
    const seat=fleet.parked.find(p=>p.id===v)
    const base=depotPlan.slot('base')
    fleet.active[0]=v
    Object.assign(seat,{id:'base',x:base.x,z:base.z,heading:base.heading})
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
    s.gripped=yard.current()===s.id && (s.id!=='retract' || p.tier===1 && p.bay?.id==='A04')
  }
  function deposit(p,tier) {
    if(!s || s.done || s.load!==p || !s.gripped || yard.current()!==s.id) return
    s.gripped=false
    const {id,target}=s
    if(tier!==target.tier || p.lost || p.loose || p.wear) return
    if(tier) {
      s.placed=p.bay?.id==='A04' && (id==='gerbeur'?s.stopped:yard.out>.95)
    } else {
      const enough=range(s.source,p)>=(id==='elec'?5:4)
      s.placed=enough && range(p,target)<=1 && (id==='elec'?s.stopped:
        id==='pince'?s.rejected && yard.pressure>.95:s.rejected && p.mass>=1000)
    }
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
    const inside=p.tier?p.bay?.id==='A04' && fullyInside(footprint(p),p.bay):range(s.target,p)<=1
    if(p.loose || p.pushed || p.tier!==s.target.tier || !inside) {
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
    if(s.done) return g('Exercice réussi',s.series && s.index<5?'Y · Exercice suivant':s.series?'Y · Bilan du relais':'Y · Rejouer ou changer d’engin')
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
      if(id==='diesel' && !s.rejected) return g('Citerne · 1 230 kg','Espace · Testez la limite du 03',mark(p))
      if(id==='pince' && !s.rejected) return g('Pinces décalées','Espace · Essayez la prise décentrée',mark(p))
      if(id==='pince' && Math.abs(sideShift)>.02) return g('Prise refusée','Maintenez H pour recentrer les pinces',mark(p))
      const grip=lift===tiers[p.tier] && !fork.carry && support(p.tier)
      const ready=grip && grip.front-grip.back>=.8
      const how=ready?'Espace · Soulevez la charge':fork.carry?'Espace · Revenez en mode Déposer':
        p.tier>tierFor(fork.base)?'↑ · Montez les lames à vide':p.tier<tierFor(fork.base)?'↓ · Baissez les lames':'Maj + Z · Engagez les deux lames'
      return g(p.tier?'Reprise · A04':'Prise · '+p.bill.ref,how,mark(p))
    }
    if(id==='elec' && !s.stopped) return g('Levée courte','↑ · Essayez de monter d’un étage')
    if(id==='pince' && !s.rejected) return g('Essai décentré manqué','Y · Recommencez et essayez Espace avant H')
    if(id==='gerbeur' || id==='retract') {
      if(!s.gripped) return g('Reprise requise','Y · Recommencez depuis A04')
      const tier=s.target.tier,dest=mark(s.target)
      if(p.withdrawing) return g('Retrait · A04','S · Reculez hors du rayon avant de lever')
      if(tierFor(fork.base)<tier) return g('A04 · '+tierName[tier],'↑ · Montez face au repère blanc',dest)
      if(id==='gerbeur' && !s.stopped) return g('Butée du gerbeur','↑ · Essayez le deuxième étage',dest)
      if(id==='retract' && yard.out<.95) return g('Déport de 65 cm','M · Sortez le mât à l’arrêt',dest)
      const bay=bays.find(b=>b.id==='A04')
      const ready=fullyInside(footprint(p),bay) && lift===tiers[tier]+clearance
      return g('A04 · '+tierName[tier],ready?'Espace · Posez sur la tablette':'Maj + Z · Rentrez tous les pieds',dest)
    }
    const d=range(p,s.target)
    if(fork.base) return g('Retour au sol','↓ · Abaissez la charge',mark(s.target))
    const reverse=(s.target.x-p.x)*Math.cos(heading)+(s.target.z-p.z)*Math.sin(heading)<0
    return g('Dépose · '+meters(d),d<=1 && range(p,s.source)>=(id==='elec'?5:4)?'Stop · Espace pour poser':
      reverse?'S · Reculez vers le cercle':'Z · Avancez vers le cercle',{...mark(s.target),radius:1})
  }
  return {list,start,stop,next,retry,reset,prepare,limit,refusal,pick,deposit,hitch,step,guide,
    get active(){return !!s},get id(){return s?.id},get index(){return s?.index},
    get series(){return !!s?.series},get done(){return !!s?.done},get completed(){return [...passed]}}
})()
