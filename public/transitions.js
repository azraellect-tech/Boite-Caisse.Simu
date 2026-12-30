// Cour 17.7.10 · un seul trajet chronométré dans une iframe neuve.
// Aucune simulation réseau ni écriture de carrière. Le stock inclut TU1.
const transitions177=(()=>{
  const actions=[
    [0,'Hall au repos'],[2,'Ouverture est','porte'],[4,'Fermeture'],[6,'Réouverture est','porte'],
    [9,'Franchissement'],[12,'Traversée'],[16,'Approche de L1'],
    [20,'Prise de TU1'],[23,'Dépose'],[25,'Reprise de TU1'],
    [27,'Levée de 1,90 m'],[31,'Caméra des fourches','fourches'],
    [32.5,'Caméra coupée'],[33.5,'Caméra réactivée','fourches'],
    [35,'Vue générale'],[39,'Retour en cabine'],[41,'Demi-tour']
  ]
  const duration=45
  const ease=(t,a,b)=>THREE.MathUtils.smoothstep(t,a,b)
  let load,source
  function setup(task) {
    const c=cour.state
    c.night=c.rain=task.rain
    const response=cour.order('lateral')
    if(!response.ok) throw Error(response.text)
    load=pallets.find(contratsCour.is)
    source={x:load.x,z:load.z}
    purchases.set('forkcam',1)
    for(const group of upgradedPart.forkcam) group.visible=true
    if(task.duo) {
      // Un collègue en charge sur la voie sud, sans connexion ni horloge LAN.
      const p=pallets[0]
      Object.assign(p,{bay:null,tier:0,stored:false,u:1.72,v:0,angle:0})
      lanOther={...readLanTruck(),paint:guestTruckPaint,cargo:p,carry:true,lift:clearance,heading:Math.PI,z:-7}
    }
    animate(0)
  }
  function animate(t,feed=false) {
    // Deux passages de 1,5 s sur la même pose chargée à L1. Seule la caméra
    // change. Le panorama retrouve le trafic du parcours original à 35 s.
    if(t>=31 && t<35) t=31
    const c=cour.state,tour=c.traffic
    // Le premier pas d'ouverture montre les 6 cm qui déclenchent la cour.
    const opening=start=>t<start?0:Math.min(4.5,.06+3.6*(t-start))
    c.gate=opening(2)-opening(4)+opening(6)-opening(12)
    const stop=29+15*Math.PI/2+23.25
    Object.assign(tour.l1,{s:stop-16*(1-ease(t,8,15)),v:t<15?3:0,docked:t>=15,curtain:ease(t,15,18)})
    Object.assign(tour.bypass,{s:8+2.55*t,v:2.55,wait:0})
    tour.clock=t%2

    // Trajet vers le nord, insertion à 2 m du centre de la palette.
    const turn=Math.PI/2*ease(t,16,18)
    const back=ease(t,41,43)
    const home=Math.PI/2*ease(t,43,45)
    x=13+(source.x-4-13)*ease(t,9,16)+4*Math.sin(turn)-3*(1-Math.cos(home))
    z=-12.6-4*(1-Math.cos(turn))+(source.z+2+16.6)*ease(t,18,20)+6*back-3*Math.sin(home)
    heading=-turn-home
    const carry=t>=20 && t<23 || t>=25
    const rise=tiers[1]*(ease(t,27,30)-ease(t,40,42))
    const lower=t<23?1-ease(t,22.4,23):1
    lift=carry?slack+(.001+(clearance-slack-.001)*ease(t,t<23?20:25,t<23?20.6:25.6))*lower+rise:
      slack*(ease(t,19.5,20)-ease(t,23,23.5)+ease(t,24.5,25))
    fork.carry=carry
    cargo=carry?load:null
    Object.assign(load,carry?{x:x+2*Math.cos(heading),z:z+2*Math.sin(heading),a:heading,u:2,v:0,angle:0}:
      {x:source.x,z:source.z,a:-Math.PI/2})
    wide=t>=35 && t<39?1:driverView
    forkCameraEnabled=feed
    head.tilt=lookHeight()
    beacon.rotation.y=carry?t*2*Math.PI/1.2:0
    for(const {rim} of tyres) rim.rotation.z=-(x-13-z-12.6)/tyreRadius
    alignForks()
    pose(load)
    if(lanOther) {
      lanOther.x=73-46*ease(t,8,40)
      lanOther.beaconAngle=t*2*Math.PI/1.2+Math.PI
      lanOther.spins.fill(lanOther.x/tyreRadius)
      Object.assign(lanOther.cargo,{x:lanOther.x-1.72,z:lanOther.z,a:Math.PI})
      paintLanTruck(lanOther,true)
      pose(lanOther.cargo)
    }
    particles.demo(t,{impacts:false})
  }

  // Temps JS exclusifs. Les libellés servent aussi à l'export de la page hôte.
  const phases={
    animation:'Animation',weather:'Cour et météo',stock:'Stock',mirrors:'Rétroviseurs',
    shadows:'Ombres',reflection:'Reflet du sol',main:'Vue principale',
    post:'Post-traitement',fork:'Caméra des fourches',scene:'Autre rendu'
  }
  const counters={bays:'Lots recalculés',atlases:'Atlas redessinés',mirrorPasses:'Rétros rendus'}
  async function begin(gl,gpuSample,discardQuery,median) {
    const stats=renderer.info
    const records=actions.map(([from,name,pair],i)=>({
      from,name,pair,until:actions[i+1]?.[0]??duration,
      times:[],cpu:[],gpu:[],calls:[],triangles:[],shadows:[],rear:[],fork:[],
      programs:0,textures:0,buffers:0,vaos:0,peakFirstSecond:0
    }))
    // Compter les créations même si le moteur libère une autre ressource
    // dans la même image. Les crochets ne vivent que dans l'iframe F10.
    const hooks={linkProgram:'programs',createTexture:'textures',createBuffer:'buffers',createVertexArray:'vaos'}
    const originals={}
    const prep={programs:0,textures:0,buffers:0,vaos:0}
    let current=prep
    for(const [method,key] of Object.entries(hooks)) {
      const original=originals[method]=gl[method]
      gl[method]=function(...args){current[key]++;return original.apply(this,args)}
    }
    const auto=stats.autoReset
    let stopped=false
    function stop() {
      if(stopped) return
      stopped=true
      renderProbe.active=false
      Object.assign(gl,originals)
      stats.autoReset=auto
      discardQuery()
    }
    const start=performance.now()
    try {await courPreparation.prepare()} catch(e) {stop();throw e}
    prep.ms=performance.now()-start
    renderProbe.active=true
    stats.autoReset=false
    let index=0,last
    // L'intervalle de l'image n'est connu qu'au RAF suivant. Réutiliser
    // cette fiche et ne copier que la première image et le record de l'action.
    const pending={}
    const fields=[...Object.keys(phases).filter(k=>k!=='animation'),...Object.keys(counters)]
    current=records[0]
    function finish() {
      stop()
      const references=new Map()
      return records.map(r=>{
        const over=ms=>r.times.filter(v=>v>ms).length
        const elapsed=r.times.reduce((s,n)=>s+n,0)
        // median trie sur place. Conserver les échantillons chronologiques avant le tri.
        const first=r.times[0],firstCpu=r.cpu[0]
        const ref=references.get(r.pair)
        if(r.pair && !ref) references.set(r.pair,{name:r.name,first,peak:r.peakFirstSecond})
        return {
          action:r.name,from:r.from,view:r.view,feed:r.feed,seconds:elapsed/1000,frames:r.times.length,
          first,firstCpu,firstPrograms:r.initial.programs,firstTextures:r.initial.textures,
          firstForkMs:r.firstForkMs,firstForkCalls:r.fork[0],cpuAtWorst:r.peak.cpu,
          initial:r.initial,peak:r.peak,
          pair:r.pair,ref:ref?.name,deltaFirst:ref?first-ref.first:'',deltaPeak:ref?r.peakFirstSecond-ref.peak:'',
          peakFirstSecond:r.peakFirstSecond,earlyPrograms:r.earlyPrograms,earlyTextures:r.earlyTextures,
          fps:1000*r.times.length/elapsed,median:median(r.times),p95:median(r.times,.95),p99:median(r.times,.99),
          max:r.times.at(-1),over33:over(33),over50:over(50),over100:over(100),worstAt:r.worstAt,
          programs:r.programs,textures:r.textures,buffers:r.buffers,vaos:r.vaos,
          calls:median(r.calls),triangles:median(r.triangles),
          shadows:median(r.shadows),rear:median(r.rear),fork:median(r.fork),
          cpu:median(r.cpu),peakCpu:r.cpu.at(-1),gpu:r.gpu.length?median(r.gpu):'',samples:r.gpu.length
        }
      })
    }
    // L'intervalle jusqu'au prochain raf appartient à l'image précédente.
    // Ne jamais sauter une action, même après un blocage de plusieurs secondes.
    function sample(now) {
      if(last!==undefined) {
        const interval=now-last
        current.times.push(interval)
        if(last-current.start<1000) {
          current.peakFirstSecond=Math.max(current.peakFirstSecond,interval)
          current.earlyPrograms=current.programs
          current.earlyTextures=current.textures
        }
        if(!current.peak || interval>current.worst) {
          current.worst=interval
          current.peak={...pending}
          current.worstAt=(last-records[0].start)/1000
        }
        if(now-current.start>=(current.until-current.from)*1000) {
          discardQuery()
          current=records[++index]
          if(!current) return {rows:finish()}
        }
      }
      last=now
      current.start??=now
      const t=current.from+(now-current.start)/1000
      stats.reset()
      const {programs,textures,buffers,vaos}=current
      const timing=gpuSample(current)
      const before=performance.now()
      let drawStart
      try {
        animate(t,current.pair==='fourches')
        drawStart=performance.now()
        draw()
      } finally {
        if(timing) gl.endQuery(timing)
      }
      const end=performance.now()
      pending.cpu=end-before
      pending.animation=drawStart-before
      pending.draw=end-drawStart
      for(const field of fields) pending[field]=renderProbe[field]
      pending.programs=current.programs-programs
      pending.textures=current.textures-textures
      pending.buffers=current.buffers-buffers
      pending.vaos=current.vaos-vaos
      pending.calls=stats.render.calls
      pending.triangles=stats.render.triangles
      pending.index=current.cpu.length+1
      pending.offset=now-current.start
      current.cpu.push(pending.cpu)
      if(current.cpu.length===1) {
        current.initial={...pending}
        current.firstForkMs=secondaryStats.forkMs
      }
      current.view=wide===driverView?'Cabine':'Générale'
      current.feed=!forkCameraScreen.hidden
      if(forkCameraEnabled!==current.feed) throw Error('Bascule de la caméra des fourches indisponible.')
      current.calls.push(stats.render.calls)
      current.triangles.push(stats.render.triangles)
      current.shadows.push(secondaryStats.shadows)
      current.rear.push(secondaryStats.rear)
      current.fork.push(secondaryStats.forkCalls)
      return {elapsed:t,action:current.name,step:index+1,total:records.length}
    }
    return {prep,sample,stop}
  }
  return {duration,setup,begin,phases,counters}
})()
