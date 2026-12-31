// Foot controls. Gate positions advance on the host's clock. A client only
// receives snapshots and draws the same machine, never a second repair.
const interventions=(()=>{
  const cabinetX=4,gateOffset=2.34
  const DRILL_POWER=1,DRILL_PUMP=2
  const UNCHECKED=0,CHECKED=1,SERVICED=2,LEAK=3,PURGED=4,TESTED=5
  const initial=()=>({day:0,drill:0,breaker:0,host:UNCHECKED,guest:UNCHECKED,guest2:UNCHECKED,guest3:UNCHECKED,shared:{},
    door:0,open:false,gate:0,raised:false})
  let job=initial()
  const day=()=>careerMode?shift.day:0
  const operators=['host','guest','guest2','guest3']
  // Une réparation reste sur la machine lorsque le prochain cariste monte.
  // Seul le véhicule de départ existe en plusieurs exemplaires.
  function maintenance(guest,stage) {
    const id=yard.current(guest),personal=id===yard.starter()
    const pumps=personal?job:job.shared,key=personal?operators[lanSlot(guest)]:id
    if(stage!==undefined) pumps[key]=stage
    return pumps[key]??UNCHECKED
  }
  const own=()=>drivingGuestTruck || lanRole==='guest'
  const reserved=()=>semi.active(handling.latest(),semi.west)
  const moving=()=>job.door!==Number(job.open) ||
    (job.gate!==Number(job.raised) && !activeEvent('outage'))
  function reset() { job=initial() }
  function exercise(type) {
    reset()
    if(type==='outage' || type==='all') job.drill|=DRILL_POWER
    if(type==='pumpFault' || type==='all') job.drill|=DRILL_PUMP
  }
  function save() {
    if(!job.drill && !job.breaker && !job.host && !job.guest && !job.guest2 && !job.guest3 && !Object.keys(job.shared).length &&
      !job.door && !job.open && !job.gate && !job.raised) return null
    return {...job,shared:{...job.shared}}
  }
  function valid(data) {
    const integer=(n,max)=>Number.isInteger(n) && n>=0 && n<=max
    const ratio=n=>Number.isFinite(n) && n>=0 && n<=1
    return data==null || typeof data==='object' && !Array.isArray(data) &&
      integer(data.day,Number.MAX_SAFE_INTEGER) && integer(data.drill,3) &&
      (!data.day || !data.drill) && integer(data.breaker,2) &&
      integer(data.host,TESTED) && integer(data.guest,TESTED) &&
      (data.guest2===undefined || integer(data.guest2,TESTED)) && (data.guest3===undefined || integer(data.guest3,TESTED)) &&
      (data.shared===undefined || data.shared && typeof data.shared==='object' && !Array.isArray(data.shared) &&
        Object.entries(data.shared).every(([id,n])=>yard.catalog.some(v=>v.id===id && v.pump) && integer(n,TESTED))) &&
      typeof data.open==='boolean' && typeof data.raised==='boolean' &&
      ratio(data.door) && ratio(data.gate)
  }
  function restore(data) {
    reset()
    if(!data || !valid(data)) return
    for(const k of Object.keys(job)) job[k]=data[k]??job[k]
    job.shared={...data.shared}
    if(!data.shared) operators.forEach((k,i)=>{
      if(job[k] && yard.current(i)!==yard.starter()) {
        maintenance(i,job[k])
        job[k]=UNCHECKED
      }
    })
  }
  function today() {
    if(job.day===day()) return
    job.day=day()
    job.host=job.guest=job.guest2=job.guest3=UNCHECKED
    job.shared={}
    job.breaker=job.drill=0
  }
  // Existing incident schedule remains the fallback. No new penalty for a
  // player who waits for normal service to resume. Each truck owns its pump.
  function repaired(id,date,guest=own()) {
    return job.day===date && (id==='outage'?job.breaker===2:
      id==='pumpFault' && maintenance(guest)===TESTED)
  }
  function event(id,guest=own()) {
    if(id!=='outage' && id!=='pumpFault') return
    if(repaired(id,day(),guest)) return false
    if(!careerMode && (job.drill & (id==='outage'?DRILL_POWER:DRILL_PUMP))) return true
  }
  function pumpBoost(guest=own()) {
    const phase=maintenance(guest)
    return job.day===day() && (phase===TESTED || phase===SERVICED && !fault(guest))?1.05:1
  }
  // On the host, a guest can be servicing a different truck than the one
  // currently selected for driving. Query the schedule for that driver.
  function fault(guest) {
    const override=event('pumpFault',guest)
    if(override!==undefined) return override
    if(!careerMode) return false
    const entry=operationsEvent(shift.day)
    return entry?.id==='pumpFault' && shift.elapsed>=entry.at*minuteMs && shift.elapsed<entry.until*minuteMs
  }
  function step(dt) {
    today()
    job.door=approach(job.door,Number(job.open),dt/1.26)
    if(!job.gate && !job.raised) return
    // The automatic truck cycle always has priority over the local panel.
    if(reserved()) {
      job.raised=false
      job.gate=0
    } else if(job.gate!==Number(job.raised) && !activeEvent('outage')) {
      job.gate=approach(job.gate,Number(job.raised),dt/1.9)
    }
  }
  function sound(channels) {
    if(job.door!==Number(job.open)) channels.push(['energy-shutter','door',.12,1.22,
      {x:cabinetX,z:warehouseSouth()}])
    if(job.gate!==Number(job.raised) && !reserved() && !activeEvent('outage'))
      channels.push(['west-shutter','door',.15,.84,semi.west])
  }
  // Le dos du boîtier s'encastre de 16 mm dans la face du pare-chocs.
  const caseDepth=.12
  function pumpMount(guest) {
    const id=yard.current(guest)
    if(!yard.spec(id).pump) return null
    const b=yard.runningGear(id).bumper
    return {u:b.x-b.depth/2-caseDepth/2+.016,y:b.y}
  }
  function pumpTarget(guest=own()) {
    const t=lanSlot(guest)===lanSlot(own())?{x,z,heading,truckPose}:lanTruckAt(lanSlot(guest))
    const mount=pumpMount(guest)
    if(!mount || !t || t.truckPose) return null
    const c=Math.cos(t.heading),s=Math.sin(t.heading)
    return {x:t.x+mount.u*c,z:t.z+mount.u*s,c,s}
  }
  function actions(p,guest=false) {
    const list=[]
    if(!p || p.board || p.seat) return list
    const near=(x,z,r=1.86)=>{
      const dx=x-p.x,dz=z-p.z
      return dx*dx+dz*dz<=r*r && (p.yaw==null || dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw)>0)
    }
    function offer(x,z,id,label,hint,seconds,disabled) {
      list.push({id,label,hint,seconds,x,z,disabled})
    }
    const south=warehouseSouth()-.16
    if(near(cabinetX,south)) {
      const cabinet=(...args)=>offer(cabinetX,south,...args)
      if(job.door!==Number(job.open))
        cabinet('door-wait','Énergie 07','Porte de l’armoire en mouvement',0,'Attendez la fin de la course.')
      else if(!job.open)
        cabinet('door-open','Ouvrir l’armoire','Énergie 07 · Rideau manuel',.45)
      else {
        if(activeEvent('outage')) {
          if(job.breaker===1)
            cabinet('repair-reset','Réarmer le relais','Défaut identifié · Relancer les circuits du dépôt',1.45)
          else cabinet('repair-diagnose','Tester les circuits','Énergie 07 · Localiser la coupure',1.2)
        }
        cabinet('door-close','Fermer l’armoire',activeEvent('outage')?'Courant coupé':'Circuits sous tension',.45)
      }
    }
    const gateX=semi.west.x+.16,gateZ=semi.west.z+gateOffset
    if(near(gateX,gateZ)) {
      const lock=reserved()?'E04 réservé à la semi-remorque.':
        activeEvent('outage')?'Courant coupé · Armoire Énergie 07 au mur sud.':
        job.gate!==Number(job.raised)?'Attendez la fin de la course.':undefined
      offer(gateX,gateZ,job.raised?'door-quay-close':'door-quay-open',
        job.raised?'Fermer le rideau E04':'Ouvrir le rideau E04','Barrière de quai verrouillée',.6,lock)
    }
    const rear=pumpTarget(guest)
    if(!rear || !near(rear.x,rear.z,1.45) || (p.x-rear.x)*rear.c+(p.z-rear.z)*rear.s>0) return list
    const service=(...args)=>offer(rear.x,rear.z,...args)
    const stage=job.day===day()?maintenance(guest):UNCHECKED
    if(fault(guest)) {
      if(stage===LEAK)
        service('service-repair','Purger la pompe','Circuit désamorcé · Rétablir la pression',2)
      else if(stage===PURGED)
        service('service-test','Vérifier la pression','Contrôle final du circuit hydraulique',1.25)
      else service('service-check','Contrôler la pompe','Pression réduite · Lancer le diagnostic',1.1)
    } else if(stage===SERVICED || stage===TESTED)
      service('service-ok','Pompe entretenue','Levage accéléré de 5 %',0,'Entretien déjà effectué pour ce service.')
    else if(stage===CHECKED)
      service('service-maintain','Entretenir la pompe','Nettoyer le filtre · Levage +5 % pour ce service',1.85)
    else service('service-check','Contrôler la pompe','Vérifier le filtre et la pression',1.1)
    return list
  }
  function perform(id,p,guest=false) {
    today()
    // Revalidate after the timed action. Another player may have operated
    // the same door or the scheduled power cut may already be over.
    const action=actions(p,guest).find(a=>a.id===id && !a.disabled)
    if(!action) return false
    let message
    switch(id) {
      case 'door-open':
      case 'door-close':
        job.open=id==='door-open'
        message=job.open?'Ouverture de l’armoire Énergie 07.':'Fermeture de l’armoire.'
        break
      case 'door-quay-open':
      case 'door-quay-close':
        job.raised=id==='door-quay-open'
        message=job.raised?'E04 · Ouverture du rideau, barrière verrouillée.':'E04 · Fermeture du rideau.'
        break
      case 'repair-diagnose':
        job.breaker=1
        message='Relais de protection déclenché. Réarmez-le.'
        break
      case 'repair-reset':
        job.breaker=2
        replenish()
        dispatch(0)
        message='Courant rétabli. Refermez l’armoire.'
        break
      case 'service-check':
        maintenance(guest,fault(guest)?LEAK:CHECKED)
        message=maintenance(guest)===LEAK?'Présence d’air dans le circuit. Purgez la pompe.':'Pression normale. Nettoyez le filtre pour améliorer le levage.'
        break
      case 'service-repair':
        maintenance(guest,PURGED)
        message='Pompe purgée. Vérifiez la pression.'
        break
      case 'service-test':
      case 'service-maintain':
        maintenance(guest,id==='service-test'?TESTED:SERVICED)
        message=(id==='service-test'?'Pression rétablie.':'Filtre nettoyé.')+' Levage +5 % pour ce service.'
        break
      default: return false
    }
    tabletDirty=true
    dirty=true
    return message
  }

  // Painted housings and exposed metal use the warehouse's PBR finishes.
  // The legends are screen printed on individual plates; no web assets.
  const midnight=0x173445,petrol=0x176467,ice=0xdbe0de,alloy=0x879baa
  function group(parent,x=0,y=0,z=0) {
    const node=new THREE.Group()
    parent.add(node)
    node.position.set(x,y,z)
    return node
  }
  function disk(node,x,y,z,r,d,m,n=24) {
    const b=part(node,x,y,z,m,new THREE.CylinderGeometry(r,r,d,n))
    b.rotation.x=Math.PI/2
    return b
  }
  function plate(node,x,y,z,w,h,bg,paint,lit=false) {
    const image=document.createElement('canvas')
    image.width=w>1?768:384
    image.height=Math.round(image.width*h/w)
    const ctx=image.getContext('2d')
    const W=image.width,H=image.height
    ctx.fillStyle=bg
    ctx.fillRect(0,0,W,H)
    function text(label,px,py,size,ink='#ecf8f6',max=.94) {
      ctx.fillStyle=ink
      ctx.font='900 '+Math.round(H*size)+'px sans-serif'
      ctx.textAlign='center'
      ctx.textBaseline='middle'
      ctx.fillText(label,px*W,py*H,max*W)
    }
    paint(text,ctx,W,H)
    const map=new THREE.CanvasTexture(image)
    map.anisotropy=4
    map.colorSpace=THREE.SRGBColorSpace
    const m=new THREE.MeshStandardMaterial({map,metalness:.18,roughness:.49})
    if(lit) {
      m.emissiveMap=map
      m.emissive.setScalar(.68)
    }
    return part(node,x,y,z,m,new THREE.PlaneGeometry(w,h))
  }
  function lens(color) {
    return new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.55,
      roughness:.25,metalness:.08})
  }
  // Common safety colours for low pressure, tests in progress and ready.
  let indicators
  function lamp(node,x,y,z,r) {
    disk(node,x,y,z,r*1.35,.025,alloy)
    disk(node,x,y,z+.014,r*1.15,.011,rubber)
    const bulb=disk(node,x,y,z+.022,r,.012,indicators.ready)
    return status=>{bulb.material=indicators[status]}
  }
  function dial(node,x,y,z,r,legend) {
    const gauge=group(node,x,y,z)
    disk(gauge,0,0,0,r,.028,alloy,40)
    disk(gauge,0,0,.015,r*.943,.013,rubber,40)
    const c=document.createElement('canvas')
    c.width=c.height=256
    const ctx=c.getContext('2d')
    ctx.fillStyle='#efece1'
    ctx.fillRect(0,0,256,256)
    ctx.translate(128,128)
    for(const [a,b,color] of [[-2,-.63,'#e05732'],[-.6,.23,'#f2af26'],[.26,2,'#138b71']]) {
      ctx.beginPath()
      ctx.arc(0,0,97,a-Math.PI/2,b-Math.PI/2)
      ctx.lineWidth=14
      ctx.strokeStyle=color
      ctx.stroke()
    }
    for(let i=0;i<=20;i++) {
      ctx.save()
      ctx.rotate(i*.2-2)
      ctx.fillStyle='#122f40'
      ctx.fillRect(-2,-109,4,i%5?11:27)
      ctx.restore()
    }
    ctx.font='900 33px sans-serif'
    ctx.textAlign='center'
    ctx.fillStyle='#193547'
    ctx.fillText(legend,0,80)
    const map=new THREE.CanvasTexture(c)
    map.colorSpace=THREE.SRGBColorSpace
    part(gauge,0,0,.023,new THREE.MeshStandardMaterial({map,roughness:.4}),new THREE.CircleGeometry(r*.89,40))
    const needle=group(gauge,0,0,.027)
    box(needle,0,r*.31,0,r*.07,r*.86,.004,0xc03928)
    disk(gauge,0,0,.033,r*.11,.008,midnight)
    return value=>{needle.rotation.z=1.89-value*3.78}
  }
  function cabinet() {
    // All parts fit within the 20 cm wall setback used by the collision hull.
    // The cabinet remains east of the garage opening.
    const node=group(southWall,cabinetX,0,0)
    node.name='Armoire Énergie 07'
    node.rotation.y=Math.PI
    panelBox(node,0,1.43,.075,2.38,2.72,.05,.019,midnight)
    const head=group(node,0,2.525,.144)
    panelBox(head,0,0,0,2.35,.42,.104,.03,petrol)
    plate(head,0,0,.053,2.25,.354,'#113242',text=>{
      text('ÉNERGIE',.34,.51,.69,'#ecf8f6',.59)
      text('07',.725,.5,.75,'#ffb22f',.17)
    },true)
    const pilot=lamp(head,.904,0,.061,.084)
    for(const sign of [-1,1]) {
      panelBox(node,sign*1.108,1.306,.139,.129,2.12,.104,.021,alloy)
      box(node,sign*1.037,1.309,.149,.032,2.14,.016,0x101b23)
      for(const y of [.368,1.289,2.218]) disk(node,sign*1.108,y,.195,.024,.008,midnight,6)
    }
    box(node,0,.175,.136,2.26,.158,.085,steel)
    box(node,0,.164,.18,2.06,.082,.005,safetyStrip)
    const controls=group(node,0,0,.1)
    box(controls,0,1.277,0,2.03,2.075,.008,0xb7c7cf)
    plate(controls,0,2.132,.008,1.82,.18,'#243f4e',text=>text('DISTRIBUTION    /    TABLEAU  A',.5,.5,.56))
    const cells=[]
    for(const [i,name] of ['QUAIS','LUMIÈRE','RECHARGE'].entries()) {
      const row=group(controls,(i-1)*.605,1.721,.012)
      panelBox(row,0,0,0,.552,.512,.017,.007,midnight)
      plate(row,0,.159,.011,.492,.114,'#162b36',text=>text(name,.5,.5,.61))
      cells.push(lamp(row,-.151,-.053,.019,.053))
      for(let j=0;j<3;j++) {
        const px=.007+j*.083
        box(row,px,-.055,.019,.074,.231,.025,ice)
        box(row,px,-.044,.034,.048,.077,.014,steel)
        disk(row,px,-.135,.035,.01,.004,rubber,6)
      }
    }
    const test=group(controls,-.48,1.015,.02)
    panelBox(test,0,0,0,.77,.774,.025,.012,petrol)
    const volts=dial(test,0,.064,.021,.258,'V')
    plate(test,0,-.273,.014,.672,.11,'#143347',text=>text('TENSION',.5,.5,.7))
    const relay=group(controls,.443,1.014,.016)
    panelBox(relay,0,0,0,.79,.78,.024,.011,midnight)
    plate(relay,0,.282,.014,.71,.13,'#ffb62b',text=>text('RÉARMEMENT',.5,.5,.57,'#15222d'))
    panelBox(relay,0,-.043,.021,.392,.454,.014,.006,rubber)
    const lever=group(relay,0,0,.04)
    panelBox(lever,0,0,0,.439,.132,.034,.014,0xc33724)
    for(let i=-1;i<=1;i++) box(lever,0,i*.029,.017,.336,.014,.004,0xe95834)
    for(const [y,label] of [[.078,'I'],[-.193,'0']])
      plate(relay,-.29,y,.015,.118,.123,'#153343',text=>text(label,.5,.5,.89))
    const check=lamp(relay,.289,-.071,.018,.052)
    for(let i=0;i<4;i++) box(controls,0,.319+i*.057,.013,1.788,.024,.026,steel)
    // Above the header, individual laths disappear behind the lintel.
    // The leading rail and its handle stay accessible in the open pose.
    const shutter=group(node,0,0,.174),rows=[]
    const count=16,spacing=2.048/count
    // Opaque flexible liner behind the laths. Prevents the bright status
    // LEDs from flickering through the seams when the door is moving.
    const liner=box(shutter,0,0,.005,2.063,1,.002,midnight)
    for(let i=0;i<count;i++) rows.push(
      box(shutter,0,(i+.5)*spacing,0,2.065,spacing-.007,.018,i?0x718696:yellow))
    const grip=group(shutter,0,.066,.013)
    box(grip,0,0,0,.53,.067,.017,midnight)
    for(const s of [-1,1]) box(grip,s*.25,0,.005,.034,.076,.02,alloy)
    const warning=plate(shutter,0,1.315,.011,.672,.54,'#ffc035',(text,ctx,w,h)=>{
      ctx.beginPath()
      ctx.moveTo(.5*w,.042*h)
      ctx.lineTo(.18*w,.69*h)
      ctx.lineTo(.82*w,.69*h)
      ctx.closePath()
      ctx.lineWidth=9
      ctx.strokeStyle='#14232f'
      ctx.stroke()
      ctx.beginPath()
      for(const [a,b] of [[.533,.202],[.41,.462],[.499,.462],[.462,.638],[.601,.386],[.511,.386]]) ctx.lineTo(a*w,b*h)
      ctx.fillStyle='#14232f'
      ctx.fill()
      text('ACCÈS TECHNIQUE',.5,.854,.122,'#14232f')
    })
    graphics.apply(node)
    return (outage)=>{
      const status=outage?(job.breaker===1?'test':'fault'):'ready'
      pilot(status)
      const off=outage?'fault':'ready'
      for(const led of cells) led(off)
      check(status)
      volts(outage?.006:.806)
      lever.position.y=outage?-.176:.089
      const lift=job.door*(2.048-spacing)
      shutter.position.y=.252+lift
      liner.scale.y=2.048-lift
      liner.position.y=liner.scale.y/2
      for(const row of rows) row.visible=row.position.y+lift<2.1
      controls.visible=!!lift
      // Roll the printed warning up with the laths, keeping the lettering
      // at a constant size as the sign progressively enters the case.
      const height=clamp(2.313-shutter.position.y-1.045,0,.54)
      warning.visible=height>.001
      warning.position.y=1.045+height/2
      warning.scale.y=warning.material.map.repeat.y=height/.54
    }
  }
  function gate() {
    // The existing leveller remains upright. The warehouse boundary stays
    // solid as the raised shutter exposes a view across the service yard.
    const node=group(westDock.site)
    node.name='E04 · Commande locale et garde-corps'
    const pad=group(node,-gateOffset,1.43,.07)
    panelBox(pad,0,0,0,.561,.886,.104,.038,midnight)
    panelBox(pad,0,0,.054,.491,.82,.023,.011,alloy)
    plate(pad,0,.26,.067,.41,.178,'#173445',text=>text('E04',.5,.5,.75,'#ffc635'),true)
    const buttons=[]
    for(const s of [-1,1]) {
      const row=group(pad,0,-.071+.142*s,.067)
      disk(row,-.082,0,.009,.113,.025,rubber)
      disk(row,-.082,0,.034,.087,.038,s===1?0x10a57b:0xc03726)
      plate(row,-.082,0,.055,.086,.084,s===1?'#168367':'#b63222',
        text=>text(s===1?'▲':'▼',.5,.5,.86),true)
      buttons.push(lamp(row,.132,0,.012,.038))
    }
    const safety=group(node),rail=group(safety,0,.33,0)
    for(const s of [-1,1]) {
      panelBox(rail,1.293*s,1.161,-.172,.138,.5,.231,.04,steel)
      disk(rail,1.293*s,1.204,-.045,.047,.021,ice,6)
    }
    box(rail,0,1.231,-.123,2.675,.169,.102,midnight)
    box(rail,0,1.237,-.067,2.515,.124,.013,safetyStrip)
    plate(rail,0,1.232,-.056,1.093,.165,'#9b271f',text=>text('ACCÈS INTERDIT',.5,.5,.67),true)
    // An industrial facade opposite the dock gives the opening real depth.
    const yard=group(safety,0,0,-9)
    box(yard,0,3,-.974,28,12,.1,0x8294a0)
    box(yard,0,3.8,-.893,28,.32,.11,midnight)
    box(yard,0,1.27,-.871,4.76,4.45,.14,0x9caeb6)
    box(yard,0,2.93,-.77,4.76,.08,.134,ice)
    plate(yard,0,1.76,-.793,3.1,.78,'#214355',text=>text('COUR    /    04',.5,.5,.59))
    for(const s of [-1,1]) {
      box(yard,2.42*s,1.305,-.825,.163,4.62,.26,steel)
      box(yard,1.96*s,-.30,-.27,.147,1.267,.147,yellow)
      box(yard,1.96*s,.151,-.27,.156,.118,.156,midnight)
      box(yard,s*5,2.46,4.99,.1,10.43,12,0x7890a0)
    }
    graphics.apply(node)
    return (outage)=>{
      const locked=reserved()
      safety.visible=job.gate>0 && !locked
      if(!locked) openShutter(westDock.door,3.15,job.gate)
      const status=locked || outage?'fault':job.gate===Number(job.raised)?'ready':'test'
      buttons[0](job.raised?status:'off')
      buttons[1](job.raised?'off':status)
    }
  }
  function pump() {
    // One inspection unit is enough: it is attached to the rear bumper of
    // the local driver's parked truck and never becomes part of the rig.
    const node=group(scene)
    node.name='Contrôle hydraulique'
    panelBox(node,0,0,0,.514,.196,caseDepth,.026,midnight)
    panelBox(node,0,0,.053,.48,.164,.035,.014,alloy)
    const pressure=dial(node,-.146,0,.074,.076,'bar')
    plate(node,.072,.022,.072,.241,.077,'#132f3f',text=>text('POMPE',.5,.52,.79,'#ffc248'),true)
    const pilot=lamp(node,.166,-.044,.081,.017)
    for(let i=0;i<6;i++) box(node,-.026+.028*i,-.039,.073,.014,.025,.007,midnight)
    graphics.apply(node)
    return ()=>{
      const guest=lanRole==='guest'
      const mount=walking.active && !truckPose && !benchmarkScene && pumpMount(guest)
      node.visible=!!mount
      if(!mount) return
      const low=fault(guest),stage=job.day===day()?maintenance(guest):UNCHECKED
      node.position.set(mount.u,mount.y,0).applyQuaternion(truck.quaternion).add(truck.position)
      node.quaternion.copy(truck.quaternion)
      node.rotateY(-Math.PI/2)
      pilot(low?(stage>=LEAK?'test':'fault'):'ready')
      pressure(low?(stage===PURGED?.57:.12):.803)
    }
  }
  let updateCabinet,updateGate,updatePump
  function draw() {
    if(benchmarkScene) return
    if(!indicators) indicators={off:lens(0x102730),fault:lens(0xff351f),
      test:lens(0xffa921),ready:lens(0x4effb9)}
    updateCabinet??=cabinet()
    updateGate??=gate()
    updatePump??=pump()
    const off=activeEvent('outage')
    updateCabinet(off)
    updateGate(off)
    updatePump()
  }
  return {actions,perform,pumpTarget,step,reset,save,valid,restore,sync:restore,
    get busy(){return moving()},exercise,event,repaired,pumpBoost,draw,sound}
})()
