// Phase 8. Trajets de rendu à horloge absolue dans le seul cadre F10.
// Sur chaque cycle de 15 s, une même date doit toujours donner la même pose.
const validation8=(()=>{
  const routes={
    general:{view:'Générale',name:'Stock',fixed:true},
    cabin:{view:'Cabine',name:'Stock',fixed:true},
    lift:{view:'Cabine',name:'Prise et levée · caméra des fourches'},
    deposit:{view:'Suivi',name:'Dépose · vue arrière automatique'},
    turn:{view:'Suivi',name:'Demi-tour dans l’annexe'},
    outage:{view:'Cabine',name:'E03 · coupure et retour du courant'},
    duo:{view:'Suivi',name:'Deux chariots · gyrophares simulés'}
  }
  const ids=Object.keys(routes)
  // Les sept scènes historiques restent identiques. La paire jour / pluie
  // réutilise la même trajectoire chronométrée et le même profil.
  const outdoor=['siteDay','siteRain']
  routes.siteDay={view:'Cabine',name:'Cour 17.7 · Jour sec'}
  routes.siteRain={view:'Cabine',name:'Cour 17.7 · Nuit pluvieuse'}
  function plan({test,route,mode,sizes,lights,custom}) {
    const tasks=[]
    if(test==='fork') {
      const preset=profileBenchmark('ultra')
      for(const leds of lights) for(const count of sizes) {
        const common={...preset,route:'lift',cab:true,dock:false,count,leds,ref:tasks.length}
        tasks.push({...common,legacyFork:true},{...common,legacyFork:false})
      }
      return {tasks,missing:false}
    }
    if(test==='yard') {
      const preset=profileBenchmark('ultra')
      for(const leds of lights) for(const count of sizes) {
        const ref=tasks.length
        for(const route of outdoor) tasks.push({...preset,route,count,leds,cab:true,dock:false,ref})
      }
      return {tasks,missing:false}
    }
    const selected=test==='origin'?ids.filter(k=>routes[k].fixed):test==='circuit' && route!=='all'?[route]:ids
    const profiles=test!=='circuit' || mode==='ultra'?['ultra']:
      mode==='four'?[...qualityProfiles.fixed,'custom']:qualityProfiles.fixed
    const missing=profiles.includes('custom') && !custom
    for(const leds of lights) for(const count of sizes) for(const id of selected){
      const {view,fixed}=routes[id]
      const ref=tasks.length
      const common={count,leds,route:id,ref,cab:view==='Cabine',dock:false}
      const original=test!=='circuit' && fixed
      if(original) tasks.push({...common,original:true,profile:'base',models:'Origine',phase:'Origine',materials:'Origine'})
      for(const key of profiles) tasks.push({...common,...profileBenchmark(key,custom),solo:!original && profiles.length===1})
    }
    return {tasks,missing}
  }

  let route='',blackout=false
  const cycle=t=>(t%15+15)%15
  const ease=(t,a,b)=>THREE.MathUtils.smoothstep(t,a,b)
  const reach=1.72
  // Les deux charges mobiles font partie du stock demandé.
  function setup(id) {
    route=id
    if(benchmarkScene && typeof cour!=='undefined') cour.reset()
    blackout=false
    resetPlacementView()
    cargo=lanOther=null
    if(lanModel) removeLanTruck()
    forkCameraEnabled=id==='lift'
    if(forkCameraEnabled) purchases.set('forkcam',1)
    else purchases.delete('forkcam')
    for(const group of upgradedPart.forkcam) group.visible=forkCameraEnabled
    syncCampaignDock(id==='outage')
    wide=routes[id].view==='Suivi'?0:routes[id].view==='Cabine'?driverView:1
    lift=0
    fork.carry=false
    heading=-Math.PI/2
    for(const {rim} of tyres) rim.rotation.z=0
    animateWheels(1,0,0,0)
    resetDriver()
    if(id==='duo') lanOther={...readLanTruck(),paint:guestTruckPaint,cargo:pallets[1]}
  }
  function moveLoad(load,px,pz) {
    Object.assign(load,{x:px,z:pz-reach,a:0,bay:null,stored:false,u:reach,v:0,angle:Math.PI/2})
  }
  function liftCycle(t) {
    const bay=bays[0],p=pallets[0]
    // Arrivée, insertion au sol, extraction avant la montée, puis retour dans la même place.
    const d=2*(1-ease(t,0,2)+ease(t,13,15))+2.55*(ease(t,2.7,5)-ease(t,10,12.3))
    x=bay.x-.84
    z=bay.z+reach+d
    lift=clearance*(ease(t,2,2.7)-ease(t,12.3,13))+tiers[2]*(ease(t,5,7.3)-ease(t,7.7,10))
    const held=lift>slack
    cargo=held?p:null
    fork.carry=held
    if(held) moveLoad(p,x,z)
    else Object.assign(p,{x,z:bay.z,bay,stored:true,a:0})
    head.tilt=lookHeight()
    for(const {rim} of tyres) rim.rotation.z=d/tyreRadius
    alignForks()
    pose(p)
    // Projection et transparences du jeu, sans dépendance au nombre d’images.
    if(route==='deposit'){
      const blend=1-ease(d,1.1,2.4)
      if(!held || !blend) resetPlacementView()
      else {
        trackPlacement(1)
        placement.progress=blend*ease(lift,slack,clearance)
      }
    }
  }
  function animate(seconds) {
    const t=cycle(seconds)
    if(route==='lift' || route==='deposit') liftCycle(t)
    if(outdoor.includes(route)) {
      const c=cour.state,tour=c.traffic
      c.night=c.rain=route==='siteRain'
      c.gate=4.5*ease(t,0,1.3)*(1-ease(t,5,7))
      // Départ dans A–B, approche de L1, fin devant le second hall.
      x=10+66*ease(t,0,15)
      z=-13.46
      heading=0
      head.turn=-1.42*(ease(t,3.8,8.9)-ease(t,9.3,14))
      head.tilt=-.08
      const stop=29+15*Math.PI/2+23.25
      Object.assign(tour.l1,{s:stop-16*(1-ease(t,0,7)),v:t<7?3:0,docked:t>=7,curtain:ease(t,7,10)})
      Object.assign(tour.bypass,{s:32+4*t,v:4,wait:0})
      tour.clock=t%2
      alignForks()
    }
    if(route==='outage'){
      x=sideWall-6.2
      z=sideDockZ
      heading=0
      head.turn=.49*Math.sin(t*2*Math.PI/15)
      head.tilt=-.08
      blackout=t>=4 && t<11
      alignForks()
    }
    if(route==='turn'){
      // Arc continu aller-retour dans l'allée entre C et D.
      const a=Math.PI*(1-Math.cos(t*2*Math.PI/15))/2
      heading=a
      x=-2+3.45*Math.sin(a)
      z=(rows[2].z+rows[3].z)/2-3.45*Math.cos(a)
      animateWheels(1,-.48,0,0)
      for(const {rim,side} of tyres) rim.rotation.z=-a*(3.45-side*halfTrack)/tyreRadius
      alignForks()
    }
    if(route==='duo'){
      const travel=3.4*(1-Math.cos(t*2*Math.PI/15))
      x=-1.85
      z=6.4-travel
      lift=clearance
      cargo=pallets[0]
      fork.carry=true
      moveLoad(cargo,x,z)
      for(const {rim} of tyres) rim.rotation.z=-travel/tyreRadius
      alignForks()
      pose(cargo)
      Object.assign(lanOther,{x:1.85,z:z-1,lift,carry:true,beaconAngle:seconds*2*Math.PI/1.2+Math.PI,
        spins:tyres.map(({rim})=>rim.rotation.z)})
      moveLoad(lanOther.cargo,lanOther.x,lanOther.z)
      paintLanTruck(lanOther,true)
      pose(lanOther.cargo)
    }
    if(route) beacon.rotation.y=cargo?seconds*2*Math.PI/1.2:0
  }
  return {routes,plan,setup,animate,get outage(){return blackout}}
})()
