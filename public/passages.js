// A standing pedestrian is a vertical cylinder. Queries only read the current
// warehouse and truck poses, including while a pallet is still settling.
const passages=(()=>{
  const radius=.28, height=1.8, lens=.12, epsilon=1e-7
  // "guest" identifies a player, regardless of which machine is drawing.
  // During vehicle simulation the globals already represent the driver
  // being stepped. No input or camera swap is needed to test a candidate.
  const localTruck=()=>({vehicle:yard.current(),x,z,heading,sideShift,mastTilt,lift,bend,steeringInput,cargo,truckPose,carryingTruck})
  function owner(guest) {
    const i=lanSlot(guest)
    if(drivingGuestTruck) {
      if(!i) return lanOther
      if(i===lanSlot(true)) return localTruck()
    }
    return i===lanSelf()?localTruck():lanTruckAt(i)
  }
  const slots=[0,1,2,3]
  // La paire hôte / invité actif conserve ses identifiants historiques.
  const visitor=i=>i===0?false:i===lanRemoteSlot()?true:i
  const frameOf=s=>rect(s.x,s.z,s.heading)

  // Keep the indices stable across motion, even while the lift passes
  // above a pedestrian. Both directions of contact use these same parts.
  function volumes(parts,state,camera=false) {
    const {chassis,load,blades}=parts
    const {cargo,lift,mastTilt,bend,steeringInput,truckPose}=state
    const air=truckPose?.y||0
    const bottom=camera?ground+1.18-lens:ground,top=camera?2.30:ground+height
    const solids=[]
    if(air+.20<top && air+2.07>bottom) solids[0]=chassis
    const base=air+pivotY+lift*Math.cos(mastTilt),rise=1.36*Math.sin(mastTilt-bend)
    if(base-.08+Math.min(0,rise)<top && base+Math.max(0,rise)>bottom) {
      solids[1]=blades[0]
      solids[2]=blades[1]
    }
    if(load) {
      const low=Math.max(ground,base-.24+(cargo.u-pivotX)*Math.sin(mastTilt))
      if(low<top && low+(cargo.lost ? .32 : palletHeight)>bottom) solids[3]=load
    }
    if(steeringInput && air<top && air+.67>bottom) for(const side of [-1,1]) {
      const tangent=steeringInput*.86
      const yaw=chassis.a-Math.atan2(wheelbase*tangent,wheelbase-side*halfTrack*tangent)
      const gear=yard.runningGear(parts.vehicle)
      const axle=offset(chassis,gear.axle+chassis.w-1.07,side*gear.track)
      solids[side<0?4:5]=rect(axle.x,axle.z,yaw,gear.radius,gear.tireWidth/2)
    }
    return solids
  }
  // A carton can be metres away from its original pallet. Use the same
  // projected extents for walking and for unfolding the pallet jack.
  const detached=p=>p.fall || p.loose?.carton || (p.lanBroken && p.box.parent===scene)
  function tilted(mesh,a,w,h,d,offsetY,bottom,top,visit) {
    const m=new THREE.Matrix4().makeRotationFromQuaternion(mesh.quaternion).elements
    const {x,y,z}=mesh.position
    const mid=y+offsetY*m[5],dy=w*Math.abs(m[1])+h*Math.abs(m[5])+d*Math.abs(m[9])
    if(mid-dy>=top || mid+dy<=bottom) return
    const extent=(u,v)=>w*Math.abs(m[0]*u+m[2]*v)+h*Math.abs(m[4]*u+m[6]*v)+d*Math.abs(m[8]*u+m[10]*v)
    const c=Math.cos(a),s=Math.sin(a)
    return visit(rect(x+offsetY*m[4],z+offsetY*m[6],a,extent(c,s),extent(-s,c)))
  }
  function onBridge(d) {
    // Include a fallen operator. The leveller must stay down while the
    // operator gets up, even though moving vehicles can now pass over them.
    const inside=p=>p && d.side*(p.x-d.x)>-.4-radius && Math.abs(p.z-d.z)<1.77+radius
    return slots.some(i=>inside(walking.remoteAt(i)))
  }
  const trailerEnd=()=>sideWall+semi.gap+semi.length-.12
  function radiusAt(px,pz) {
    // A centred pallet leaves 48 cm per side in the trailer. Allow a
    // sideways squeeze so a person behind the cargo can still leave.
    if(Math.abs(px)<sideWall-.55) return radius
    const d=px>0?semi.east:semi.west
    return Math.abs(pz-d.z)<semi.half && semi.open(d) ? .21 : radius
  }
  // Même plan que les deux rangées de voitures et le chemin violet.
  let personnel
  function footWalls() {
    const wall=(l,r,n,s)=>rect((l+r)/2,(s+n)/2,0,(r-l)/2,(s-n)/2)
    const {left,bottom}=depotPlan
    const list=[wall(left-.2,left+.2,south,18.045),wall(left-.2,left+.2,19.455,bottom),
      wall(-19,left,17.92,18.045),wall(-19,left,19.455,19.58),
      wall(-19,-18.82,3,18.045),wall(-19,-18.82,19.455,26),
      wall(-48,-19,2.85,3),wall(-48,-19,26,26.15),wall(-48.2,-48,3,26),
      ...staffHall.walls(wall)]
    for(let i=0;i<6;i++) for(const j of [0,1]) {
      if((i+j)%3) list.push(rect(-45.425+i*2.85,6.775+j*11.9,0,1,2.21))
    }
    return list
  }
  // Segment œil–visage. On teste les volumes du dépôt sans parcourir les
  // triangles des modèles ni relire la profondeur sur le GPU.
  function visibleHead(eye,face,slot) {
    const dx=face.x-eye.x,dy=face.y-eye.y,dz=face.z-eye.z
    function cuts(b,low=0,high=b.h??8) {
      const px=eye.x-b.x,pz=eye.z-b.z
      let start=0,end=1
      function axis(u,v,r) {
        if(Math.abs(v)<epsilon) return Math.abs(u)<=r
        const t=-u/v,d=r/Math.abs(v)
        start=Math.max(start,t-d)
        end=Math.min(end,t+d)
        return start<end
      }
      return axis(eye.y-(high+low)*.5,dy,(high-low)*.5) &&
        axis(px*b.c+pz*b.s,dx*b.c+dz*b.s,b.w) && axis(pz*b.c-px*b.s,dz*b.c-dx*b.s,b.d)
    }
    for(const wall of garageWalls) if(wall.x!==depotPlan.left && cuts(wall)) return false
    if(Math.min(eye.x,face.x)<depotPlan.left+.21) {
      personnel??=footWalls()
      for(const wall of personnel) if(cuts(wall)) return false
    }
    // À l'est, tenir compte du jour réel sous le tablier, y compris
    // lorsque la circulation est réservée à un autre chariot.
    if(Math.max(eye.x,face.x)>=sideWall-.2) {
      let hidden=false
      const c=cour.state
      cour.walls(b=>{if(!hidden && cuts(b)) hidden=true},c?.owner??0,Math.max(eye.y,face.y))
      if(hidden) return false
    }
    for(const dock of semi.docks) {
      if(Math.max(eye.x*dock.side,face.x*dock.side)<sideWall-.2) continue
      const edge=dock.side>0?-3.3:north
      if(Math.max(eye.z,face.z)<edge || Math.min(eye.z,face.z)>south) continue
      const half=semi.open(dock)?semi.half:0
      if(cuts(rect(dock.x,(edge+dock.z-half)/2,0,.2,(dock.z-half-edge)/2)) ||
         cuts(rect(dock.x,(south+dock.z+half)/2,0,.2,(south-dock.z-half)/2))) return false
    }
    for(const row of rows) {
      if(!cuts(row.bounds)) continue
      if(row.posts.some(post=>cuts(post))) return false
      for(const h of row.levels) if(h && cuts(row.bounds,h-deck,h+.05)) return false
    }
    if(cuts(housing) || yard.solids.some(b=>cuts(b,0,b.d<.1 ? .18 : 1.55))) return false
    for(const i of slots) {
      const t=owner(i)
      if(!t) continue
      const base=t.truckPose?.y||0,frame=frameOf(t),id=t.vehicle
      const cab=i===lanSelf() && !walking.active
      if(!cab && (i!==slot || walking.remoteAt(i)) && cuts(fleetChassis(frame,id),base,base+1.24)) return false
      // Même depuis sa propre cabine, une tête peut être entièrement
      // occultée par un montant. Tester le plan incliné du mât en local
      // pour préserver le jour entre les glissières et le centre du cadre.
      if(id==='elec' || id==='tracteur') continue
      const u=eye.x-t.x,v=eye.z-t.z,tilt=Math.tan(t.mastTilt)
      const delta=dx*frame.c+dz*frame.s+dy*tilt
      if(Math.abs(delta)<epsilon) continue
      const hit=(.98+Math.min(.65,yard.boost(id))-u*frame.c-v*frame.s-(eye.y-base-pivotY)*tilt)/delta
      if(hit<=0 || hit>=1) continue
      const h=eye.y+dy*hit-base
      if(h<0 || h>Math.max(2.31,t.lift+.85)) continue
      const z=Math.abs((v+dz*hit)*frame.c-(u+dx*hit)*frame.s)
      if(id==='base') {
        if(z>(cab ? .315 : .18) && z<.5) return false
      } else if(z>.256 && z<.385 || z>.39 && z<(id==='retract' ? .565 : .52)) return false
    }
    for(const p of pallets) {
      if(!p.active && !p.inbound) continue
      const base=p.model.position.y,top=base+(p.lost ? .32 : p.bill?.half ? .87 : palletHeight)
      if(Math.min(eye.y,face.y)>=top || Math.max(eye.y,face.y)<=base) continue
      if(cuts(footprint(p),base,top)) return false
    }
    return true
  }
  function nearby(px,pz,reach,guest,camera=false,skipJack=false,throwing=false,source=null) {
    const list=[],bottom=camera?ground+1.18-lens:ground,top=camera?2.30:ground+height
    function add(b) {
      if(Math.abs(b.x-px)<=reach+Math.abs(b.c)*b.w+Math.abs(b.s)*b.d &&
         Math.abs(b.z-pz)<=reach+Math.abs(b.s)*b.w+Math.abs(b.c)*b.d) list.push(b)
    }
    // The first shelf has less than standing clearance. Include the small
    // projections of the yellow foot guards beyond the shelf itself.
    for(const row of rows) {
      if(Math.abs(row.z-pz)>reach+halfDepth+postWidth) continue
      add(row.bounds)
      for(const post of row.posts) add(post)
    }
    add(housing)
    for(const w of garageWalls) if(w.x!==depotPlan.left) add(w)
    if(px-reach<depotPlan.left+.21) {
      if(!personnel) personnel=footWalls()
      personnel.forEach(add)
      // Le quai E04 et le parking n’ont pas de liaison entre eux.
      const l=-sideWall+.2
      if(!semi.open(semi.west)) add(rect(l-.1,(north+south)/2,0,.1,(south-north)/2))
      else add(rect(-trailerEnd()-.1,westDockZ,0,.1,semi.half))
    }
    // La dalle au nord de la façade n’est accessible que côté cour.
    add(rect(0,north,0,sideWall,.2))
    if(px+reach>=sideWall-.2) {
      cour.walls(add,guest,top)
      // E03 a sa propre voie en contrebas. Une semi ouverte ne doit
      // jamais ajouter de paroi dans la cour à la hauteur du passage est.
      const l=sideWall-.2,r=semi.open(semi.east)?trailerEnd():l
      add(rect((l+105)/2,(-3.3-semi.half)/2,0,(105-l)/2,(3.3-semi.half)/2))
      add(rect((l+105)/2,(30+semi.half)/2,0,(105-l)/2,(30-semi.half)/2))
      add(rect((r+105)/2,0,0,(105-r)/2,semi.half))
    }
    yard.solids.forEach(add)
    if(charger.visible) stationBases.forEach(add)
    // Floor markings, rollers and the travel reservations used by the
    // vehicle AI have no standing height. Only the jambs block a crossing.
    for(const d of inlets)
      for(const sign of [-1,1]) add(rect(d.x-1.82,d.z+1.41*sign,0,.14,.12))
    function gate(frame) {
      for(const sign of [-1,1]) add(offset(frame,sign*1.86,.13,.115,.15))
    }
    for(const d of baseExits) gate(d.frame)
    const job=handling.current()
    for(const d of semi.docks) {
      gate(rect(d.x,d.z,d.side*Math.PI/2))
      // The trailer floor is flush once the bridge (or belt) is down.
      // Split the side wall into two solids flanking the open passage.
      if(d===semi.east || !semi.open(d)) continue
      const start=sideWall-.2,end=trailerEnd(),cx=d.side*(start+end)/2
      for(const sign of [-1,1]) {
        const edge=d.z+sign*semi.half,limit=sign>0?warehouseSouth():north
        add(rect(cx,(edge+limit)/2,0,(end-start)/2,Math.abs(limit-edge)/2))
      }
    }
    for(const p of pallets) {
      if(throwing && (p===source || p.id===source || p.inbound || p.outbound || p.loose || p.lanLoose ||
        p.fall || p.lanBroken || p.vx || p.vz || jack.carries(p) ||
        p.bill && (job?.feed===-p.bill.number || job?.feed2===-p.bill.number))) continue
      const split=detached(p)
      if(split) tilted(p.box,p.a,.635,.52,freight.bodyDepth(p)/2,0,bottom,top,add)
      if(!p.active && !p.inbound || p===cargo || lanCarrying(p)) continue
      const high=(split || p.lost) ? .32 : palletHeight
      if(p.loose || p.lanLoose) {
        tilted(p.model,p.a,palletWidth/2,high/2,freight.span(p)/2,high/2,bottom,top,add)
        continue
      }
      const y=ground+tiers[p.tier]
      if(y>=top || y+high<=bottom || Math.abs(p.x-px)>reach+freight.span(p) ||
         Math.abs(p.z-pz)>reach+freight.span(p)) continue
      add(footprint(p))
    }

    if(throwing) return list
    for(const i of slots) {
      const s=owner(i)
      if(!s) continue
      // Sans charge, même les fourches du mât déployé restent à moins de 5 m.
      if(!s.cargo && (Math.abs(s.x-px)>reach+5 || Math.abs(s.z-pz)>reach+5)) continue
      const parts=shapes(frameOf(s),s.cargo,s.sideShift,s.mastTilt,s.lift,s.vehicle)
      volumes(parts,s,camera).forEach(add)
    }
    jack.solids(camera,skipJack?guest:null).forEach(add)
    // A point with an extra radius gives an exact moving disk against
    // disk test, also for the other player's path past the cab door.
    for(const i of slots) {
      if(i===lanSlot(guest)) continue
      const other=walking.remoteAt(i)
      if(other && !other.fall) list.push({...rect(other.x,other.z,0,0,0),round:radiusAt(other.x,other.z)})
    }
    return list
  }

  // Sweep a disk continuously against oriented boxes. A flat face clips
  // only motion into the obstacle. Each rounded corner is a circle, so a
  // diagonal movement around a pallet does not catch on its bounding box.
  function sweep(solids,px,pz,dx,dz,probe,escape=false,walls=true) {
    const hit={t:1,x:0,z:0},speed2=dx*dx+dz*dz
    function contact(t,nx,nz) {
      if(t>=-epsilon && t<hit.t) {
        hit.t=Math.max(0,t)
        hit.x=nx
        hit.z=nz
      }
    }
    function wall(gap,motion,nx,nz) {
      if(gap < -epsilon && !escape) contact(0,nx,nz)
      else if(motion<0) contact(Math.max(0,gap)/-motion,nx,nz)
    }
    if(walls) {
      wall(102-probe-px,-dx,-1,0)
      wall(48-probe+px, dx, 1,0)
      wall(pz+86-probe, dz,0, 1)
      wall(depotPlan.bottom-.2-probe-pz,-dz,0,-1)
    }
    for(const box of solids) {
      const {c,s,w,d}=box,r=probe+(box.round||0)
      const u=(px-box.x)*c+(pz-box.z)*s,v=(pz-box.z)*c-(px-box.x)*s
      const a=dx*c+dz*s,b=dz*c-dx*s
      const du=u-clamp(u,-w,w),dv=v-clamp(v,-d,d)
      const dist2=du*du+dv*dv
      if(dist2<=(r+epsilon)**2) {
        // A conveyor or falling carton may move into a previously clear
        // position. Allow retreat and sideways motion without teleporting.
        // At tangency a second projection can leave round-off pointing
        // inside. Ignore that residue to preserve sliding at any yaw.
        if(!escape && dist2<(r-epsilon)**2) contact(0,0,0)
        else if(du*a+dv*b < -1e-12) {
          const dist=Math.sqrt(dist2)
          contact(0,(du*c-dv*s)/dist,(du*s+dv*c)/dist)
        }
        continue
      }
      if(!speed2) continue
      if(a) {
        const n=a<0?1:-1,t=(n*(w+r)-u)/a
        if(Math.abs(v+b*t)<=d) contact(t,n*c,n*s)
      }
      if(b) {
        const n=b<0?1:-1,t=(n*(d+r)-v)/b
        if(Math.abs(u+a*t)<=w) contact(t,-n*s,n*c)
      }
      for(const sx of [-1,1]) for(const sz of [-1,1]) {
        const x=u-sx*w,z=v-sz*d,dot=x*a+z*b
        if(dot>=0) continue
        const cross=x*b-z*a,disc=r*r*speed2-cross*cross
        if(disc<=0) continue
        const t=(-dot-Math.sqrt(disc))/speed2
        if(t< -epsilon || t>=hit.t) continue
        const nx=(x+t*a)/r,nz=(z+t*b)/r
        if(nx*sx>=0 && nz*sz>=0) contact(t,nx*c-nz*s,nx*s+nz*c)
      }
    }
    return hit
  }
  function free(px,pz,guest=false) {
    return (depotPlan.validPoint(px,pz,north) || depotPlan.staff(px,pz)) &&
      sweep(nearby(px,pz,radius,guest),px,pz,0,0,radiusAt(px,pz)).t===1
  }
  // The target is on the parcel itself. A few centimetres of tolerance
  // allow a label just inside a shelf edge to remain accessible.
  function accessible(p,point,guest=false) {
    const dx=point.x-p.x,dz=point.z-p.z,d=Math.hypot(dx,dz)
    const solids=nearby(p.x,p.z,d+.01,guest,true)
    return sweep(solids,p.x,p.z,dx,dz,.01,true).t*d>=d-.06
  }
  function path(p,to,guest=false) {
    const dx=to.x-p.x,dz=to.z-p.z,held=jack.held(guest)
    const solids=nearby(p.x,p.z,radius+Math.hypot(dx,dz),guest,false,held)
    return sweep(solids,p.x,p.z,dx,dz,radius,held).t===1
  }
  function slide(solids,px,pz,dx,dz) {
    for(let i=0;i<5 && dx*dx+dz*dz>epsilon*epsilon;i++) {
      const hit=sweep(solids,px,pz,dx,dz,radiusAt(px,pz),true)
      px+=dx*hit.t
      pz+=dz*hit.t
      if(hit.t===1) break
      const into=dx*hit.x+dz*hit.z
      dx=(dx-hit.x*into)*(1-hit.t)
      dz=(dz-hit.z*into)*(1-hit.t)
    }
    return {x:px,z:pz}
  }
  function move(px,pz,dx,dz,guest=false) {
    return slide(nearby(px,pz,radius+Math.hypot(dx,dz),guest),px,pz,dx,dz)
  }
  function throwStep(p,dx,dz,guest=false,source=null) {
    const solids=nearby(p.x,p.z,radius+Math.hypot(dx,dz),guest,false,false,true,source)
    return slide(solids,p.x,p.z,dx,dz)
  }
  function recovery(px,pz,guest=false,avoid=[]) {
    if(!Number.isFinite(px) || !Number.isFinite(pz)) return null
    // Sample one local scene, then search outwards for shoulder room.
    // A close but narrow opening is preferable to a distant relocation.
    const reach=5.4,comfort=radius+.16
    const all=nearby(px,pz,reach+comfort,guest)
    for(const box of avoid) if(box) all.push(box)
    const fits=(x,z,r)=>sweep(all,x,z,0,0,r).t===1
    if(fits(px,pz,comfort)) return {x:px,z:pz}
    const fixed=nearby(px,pz,reach+radius,guest,false,false,true)
    let spare=null
    for(let i=0;i<=30;i++) {
      const d=reach*i/30,n=Math.max(1,Math.ceil(2*Math.PI*d/.17))
      if(spare && d>spare.d+.72) break
      for(let j=0;j<n;j++) {
        const a=2*Math.PI*j/n,dx=d*Math.cos(a),dz=d*Math.sin(a)
        const x=px+dx,z=pz+dz
        if(!fits(x,z,radiusAt(x,z))) continue
        // A vehicle can move over a fallen operator. A wall, pallet or
        // rack must never turn a get-up into a shortcut through scenery.
        if(sweep(fixed,px,pz,dx,dz,radiusAt(px,pz),true).t<1) continue
        if(fits(x,z,comfort)) return {x,z}
        if(!spare) spare={x,z,d}
      }
    }
    return spare?{x:spare.x,z:spare.z}:null
  }
  // The door is between the fore and aft pillars, above the tread plate.
  // Local -Z is the driver's left. Never jump over clutter to a clear spot.
  function step(frame,side,s) {
    const gear=yard.runningGear(s.vehicle ?? s.id)
    return offset(frame,gear.step,side*(gear.half+radius+.002))
  }
  function exit(guest=false) {
    const s=owner(guest)
    if(!s || s.truckPose || s.carryingTruck) return null
    const frame=frameOf(s)
    for(const side of [-1,1]) {
      const door=step(frame,side,s)
      if(!free(door.x,door.z,guest)) continue
      const dx=-.21*side*frame.s,dz=.21*side*frame.c
      const t=sweep(nearby(door.x,door.z,radius+.21,guest),door.x,door.z,dx,dz,radius).t
      return {x:door.x+dx*t,z:door.z+dz*t}
    }
    return null
  }
  function boardingPoint(px,pz,guest=false,s=owner(guest)) {
    if(!s || s.truckPose || s.carryingTruck) return false
    const frame=frameOf(s)
    const side=(pz-s.z)*frame.c-(px-s.x)*frame.s<0?-1:1
    const door=step(frame,side,s)
    const distance=Math.hypot(door.x-px,door.z-pz)
    if(!(distance<=1)) return null
    const solids=nearby(px,pz,radius+distance+.21,guest)
    const clear=b=>sweep(solids,px,pz,b.x-px,b.z-pz,radius).t===1
    if(!clear(door)) return null
    const foot={x:door.x-.21*side*frame.s,z:door.z+.21*side*frame.c}
    return clear(foot)?foot:door
  }
  const canBoard=(px,pz,guest=false)=>!!boardingPoint(px,pz,guest)
  function cameraDistance(px,pz,dx,dz,maxDistance,guest=false) {
    if(px< -16 && walking.state)
      maxDistance=staffHall.clearance(px,pz,maxDistance,walking.state.pitch)
    const solids=nearby(px,pz,lens+maxDistance,guest,true)
    return maxDistance*sweep(solids,px,pz,dx*maxDistance,dz*maxDistance,lens).t
  }
  // Signed clearance permits a truck or pallet already touching a person
  // to back away. Never increase penetration or cross into a new contact.
  function clearanceTo(p,box) {
    const dx=p.x-box.x,dz=p.z-box.z
    const u=Math.abs(dx*box.c+dz*box.s)-box.w
    const v=Math.abs(dz*box.c-dx*box.s)-box.d
    return u>0 && v>0?Math.hypot(u,v):Math.max(u,v)
  }
  function blocksPerson(p,box,before) {
    if(!p || p.fall) return false
    const distance=clearanceTo(p,box)
    return distance<radiusAt(p.x,p.z)-epsilon && (!before || distance<clearanceTo(p,before)-epsilon)
  }
  const vulnerable=p=>!!p && !p.fall && !p.board && !(p.seat>0)
  function blocker(p,ignoreWalking) {
    return p && !p.fall && !(ignoreWalking && vulnerable(p))?p:null
  }
  function hits(p,box,before) {
    if(blocksPerson(p,box,before)) return true
    if(!before) return false
    // Relative movement also catches a pallet crossing the whole player
    // during a long frame. Separating an existing contact is not a hit.
    const dx=before.x-box.x,dz=before.z-box.z
    const r=radiusAt(p.x,p.z)
    return dx*dx+dz*dz>r*r && clearanceTo(p,before)>=r-epsilon &&
      sweep([before],p.x,p.z,dx,dz,r,true,false).t<1
  }
  function hitTruck(parts,previous=null,state=null,old=null,loadContacts=null) {
    const struck=[]
    if(!slots.some(i=>vulnerable(walking.remoteAt(i)))) return struck
    state??=localTruck()
    const before=previous && volumes(previous,old || state)
    const next=volumes(parts,state)
    function check(p,visitor) {
      if(!vulnerable(p)) return
      if(next[3] && hits(p,next[3],before?.[3])) {
        loadContacts?.push(visitor)
        struck.push(visitor)
      } else if(next.some((b,i)=>i!==3 && hits(p,b,before?.[i]))) struck.push(visitor)
    }
    for(const i of slots) check(walking.remoteAt(i),visitor(i))
    return struck
  }
  function hitPallet(box,before=null,tier=0) {
    const struck=[]
    if(tier!==0) return struck
    for(const i of slots) {
      const p=walking.remoteAt(i)
      if(vulnerable(p) && hits(p,box,before)) struck.push(visitor(i))
    }
    return struck
  }
  function blocks(parts,previous=null,state=null,old=null,ignoreWalking=false) {
    const nearby=slots.some(i=>blocker(walking.remoteAt(i),ignoreWalking))
    if(!nearby && !jack.near(parts.chassis)) return false
    state??=localTruck()
    const before=previous && volumes(previous,old || state)
    const next=volumes(parts,state)
    if(jack.blocks({chassis:parts.chassis,all:next},before && {all:before})) return true
    return nearby && slots.some(i=>{
      const p=blocker(walking.remoteAt(i),ignoreWalking)
      return p && next.some((b,j)=>blocksPerson(p,b,before?.[j]))
    })
  }
  function clearJack(next,old,guest) {
    for(const slot of slots) {
      const other=walking.remoteAt(slot)
      if(other && slot!==lanSlot(guest) && next.some((b,i)=>blocksPerson(other,b,old?.[i]))) return false
    }
    const blocked=q=>next.some((b,i)=>obstructs(b,q,old?.[i]))
    if(yard.solids.some(blocked) || jack.solids(false,guest).some(blocked)) return false
    if(charger.visible && stationBases.some(blocked)) return false
    for(const p of pallets) {
      const split=detached(p)
      if(split && tilted(p.box,p.a,.635,.52,freight.bodyDepth(p)/2,0,ground,ground+palletHeight,blocked)) return false
      if(p.active && (p.loose || p.lanLoose)) {
        const h=(split || p.lost)?.16:palletHeight/2
        if(tilted(p.model,p.a,palletWidth/2,h,freight.span(p)/2,h,ground,ground+palletHeight,blocked)) return false
      }
    }
    for(const d of inlets) for(const side of [-1,1])
      if(blocked(rect(d.x-1.82,d.z+1.41*side,0,.14,.12))) return false
    for(const d of exits) for(const side of [-1,1])
      if(blocked(offset(d.frame,side*1.86,.13,.115,.15))) return false
    for(const d of semi.docks) for(const side of [-1,1])
      if(blocked(rect(d.x-d.side*.13,d.z+1.86*side,0,.15,.115))) return false
    for(const i of slots) {
      const s=owner(i)
      if(!s) continue
      const parts=shapes(frameOf(s),s.cargo,s.sideShift,s.mastTilt,s.lift,s.vehicle)
      if(volumes(parts,s).some(blocked)) return false
    }
    return true
  }
  function blocksPallet(box,before,tier=0,ignoreWalking=false) {
    return tier===0 && (yard.blocks(box,before) || slots.some(i=>blocksPerson(blocker(walking.remoteAt(i),ignoreWalking),box,before)) ||
      jack.blocks({chassis:box,all:[box]},before && {all:[before]}))
  }
  return {free,exit,canBoard,boardingPoint,visibleHead,move,cameraDistance,blocks,blocksPallet,clearJack,path,accessible,
    hitTruck,hitPallet,throwStep,recovery,onBridge,get standingTop(){return ground+height}}
})()
