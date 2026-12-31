// Two trucks on the same side of one double pallet. Only the host owns
// the load, so a bay, truck or invoice always sees exactly one unit.
const tandem=(()=>{
  let link=null,remote=false
  function reset() {link=null;remote=false}
  function wait(g,tier) {
    if(g.p.special?.sku!=='PD' || Math.abs(g.v)<.43) return false
    const parallel=Math.abs(Math.sin(g.angle))<.1
    const ready=lanPeer && parallel && !tier && Math.abs(Math.abs(g.v)-.79)<.1 &&
      g.front-g.back>.82 && g.right-g.left>.5 && !g.p.loose && !mastTilt && !sideShift
    if(!ready) {
      fork.carry=false
      instruction=lanPeer?'Palette double · Alignez les deux chariots côte à côte, lames à plat sous les repères jaunes.':
        'Palette double · En solo, engagez les deux lames au centre.'
    } else instruction='Prêt pour le tandem · L’autre pilote doit aussi appuyer sur Espace.'
    return true
  }
  function message() {
    return (remote?'Tandem · L’hôte conduit':'Tandem · Vous conduisez')+' · Charge basse · Espace sur un des deux postes pour déposer'
  }
  function join() {
    if(link || cargo || lanPeer.cargo || !fork.carry || !lanPeer.carry || fork.base || lanPeer.base ||
      truckPose || lanPeer.truckPose || mastTilt || sideShift || lanPeer.mastTilt || lanPeer.sideShift ||
      Math.abs(lift-slack)>.012 || Math.abs(lanPeer.lift-slack)>.012 ||
      Math.cos(heading-lanPeer.heading)<.997 || batteryEmpty() || lanPeer.energy<=0) return
    const a=support(0)
    if(a?.p.special?.sku!=='PD' || a.p.loose || Math.abs(Math.sin(a.angle))>.1) return
    let b
    withLanPeer(()=>{b=support(0)})
    const good=g=>g?.p===a.p && Math.abs(Math.abs(g.v)-.79)<.1 && g.front-g.back>.82 && g.right-g.left>.5
    if(!good(a) || !good(b) || a.v*b.v>=0 || Math.abs(a.u-b.u)>.15) return
    const dx=lanPeer.x-x,dz=lanPeer.z-z,c=Math.cos(heading),s=Math.sin(heading)
    const u=dx*c+dz*s,v=dz*c-dx*s
    if(Math.abs(v)<1.5 || Math.abs(v)>1.73) return
    link={slot:selectedLanSlot,u,v,angle:lanPeer.heading-heading}
    const {p,...contact}=a
    cargo=p
    Object.assign(p,contact,{left:Math.min(a.left,b.left+v),right:Math.max(a.right,b.right+v),
      back:Math.max(a.back,b.back+u),front:Math.min(a.front,b.front+u),
      bay:null,tiedBay:null,moved:true,withdrawing:false,destination:null,vx:0,vz:0,pushed:false})
    velocity=omega=lanPeer.velocity=lanPeer.omega=0
    instruction=lanPeer.instruction=''
    tabletDirty=true
    notifyLanBusiness()
  }
  function partner(t) {
    const pos=offset(t,link.u,link.v)
    return rect(pos.x,pos.z,t.a+link.angle)
  }
  function clear(t) {
    const next=shapes(partner(t),null,0,0,lift)
    const before=shapes(rect(lanPeer.x,lanPeer.z,lanPeer.heading),null,0,0,lanPeer.lift)
    return !rackBlocks(next,before) && !resting().some(p=>hits(next,footprint(p),p.tier,before))
  }
  function sync(dt,old) {
    const t=partner(rect(x,z,heading))
    withLanPeer(()=>{
      x=t.x;z=t.z;heading=t.a
      velocity=lanOther.velocity-lanOther.omega*link.v
      omega=lanOther.omega
      lift=lanOther.lift
      liftSpeed=lanOther.liftSpeed
      fork.base=0
      fork.carry=lanOther.carry
      animateWheels(dt,Math.sign(omega),velocity*dt,heading-old.heading)
      updateBattery(dt,old.lift)
      animateBeacon(dt)
    })
    paintLanTruck(lanPeer)
  }
  function release() {
    fork.base=0
    fork.carry=lanPeer.carry=false
    velocity=omega=lanPeer.velocity=lanPeer.omega=0
    if(lift<=slack) lower(0)
  }
  function input() {
    const requested=lanActions.splice(0).includes(0)
    if(requested || lanPeer.energy<=0 || batteryEmpty()) release()
  }
  function finish() {
    link=null
    if(lanPeer) {
      lanPeer.carry=false
      lanPeer.base=0
      lanPeer.instruction=''
    }
    instruction=''
  }
  function disconnect() {
    if(!link || link.slot!==selectedLanSlot) return
    lift=liftSpeed=velocity=omega=fork.base=0
    fork.carry=false
    lower(0,0,{requestShipment:false})
  }
  function park(data) {
    if(!link) return
    // A snapshot must also be playable with the host alone. Unload with
    // both trucks still aligned and never trigger a departure during save.
    const load=byId(data.pallets,data.cargo.id)
    Object.assign(load,{tier:0,bay:null,destination:null,vx:0,vz:0})
    data.cargo=null
    for(const s of [data,link.slot===1?data.fleet.guest:data.fleet.extra[link.slot-2].guest]) {
      Object.assign(s,{lift:0,velocity:0,omega:0,liftSpeed:0,base:0,carry:false,bend:0,yawTransfer:0})
      s.axes=s.axes.map(()=>[0,0])
    }
  }
  return {get slot(){return link?.slot},get active(){return !!link && (!drivingGuestTruck || link.slot===selectedLanSlot)},get remote(){return remote},set remote(on){remote=on},
    reset,wait,join,clear,input,sync,finish,release,park,disconnect,message}
})()
