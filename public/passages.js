// A standing pedestrian is a vertical cylinder. Queries only read the current
// warehouse and truck poses, including while a pallet is still settling.
const passages=(()=>{
  const radius=.28, height=1.8, lens=.12, epsilon=1e-7
  function nearby(px,pz,reach,camera=false) {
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
    if(charger.visible) add(rect(sideWall-.5,chargeZ,0,.25,.42))
    for(const d of inlets) {
      if(!camera) add(d.area)
      for(const sign of [-1,1]) add(rect(d.x-1.82,d.z+1.41*sign,0,.14,.12))
    }
    // Conveyor footprints are reserved from the sill to the near edge.
    // The lens can look across them. The dock posts are solid in both modes.
    function gate(frame,length) {
      for(const sign of [-1,1]) add(offset(frame,sign*1.86,.13,.115,.15))
      if(!camera && length) add(offset(frame,0,length/2,exitWidth/2,length/2))
    }
    const job=handling.latest()
    for(const d of exits) {
      if(d===reliefDock && semi.active(job,semi.east)) continue
      gate(d.frame,1.96+exitDepth/2)
      if(!camera && d.area) add(d.area)
    }
    for(const d of semi.docks) {
      const feed=semi.active(job,d) && semi.powered(job,d)
      gate(rect(d.x,d.z,d.side*Math.PI/2),feed?4.14:0)
    }
    // Include each detached carton independently. Use the projected extent
    // of a tilted load instead of its original level and upright footprint.
    function tilted(mesh,a,w,h,d,offsetY) {
      const m=new THREE.Matrix4().makeRotationFromQuaternion(mesh.quaternion).elements
      const {x,y,z}=mesh.position
      const mid=y+offsetY*m[5],dy=w*Math.abs(m[1])+h*Math.abs(m[5])+d*Math.abs(m[9])
      if(mid-dy>=top || mid+dy<=bottom) return
      const extent=(u,v)=>w*Math.abs(m[0]*u+m[2]*v)+h*Math.abs(m[4]*u+m[6]*v)+d*Math.abs(m[8]*u+m[10]*v)
      const c=Math.cos(a),s=Math.sin(a)
      add(rect(x+offsetY*m[4],z+offsetY*m[6],a,extent(c,s),extent(-s,c)))
    }
    for(const p of pallets) {
      const split=p.fall || p.loose?.carton
      if(split) tilted(p.box,p.a,.635,.52,freight.bodyDepth(p)/2,0)
      if(!p.active || p===cargo) continue
      const high=(split || p.lost) ? .32 : palletHeight
      if(p.loose) {
        tilted(p.model,p.a,palletWidth/2,high/2,freight.span(p)/2,high/2)
        continue
      }
      const y=ground+tiers[p.tier]
      if(y>=top || y+high<=bottom || Math.abs(p.x-px)>reach+freight.span(p) ||
         Math.abs(p.z-pz)>reach+freight.span(p)) continue
      add(footprint(p))
    }

    const frame=rect(x,z,heading)
    const {chassis,load,blades}=shapes(frame)
    add(chassis)
    if(!camera && steeringInput) for(const side of [-1,1]) {
      const tangent=steeringInput*.86
      const yaw=heading-Math.atan2(wheelbase*tangent,wheelbase-side*halfTrack*tangent)
      const axle=offset(frame,rearAxle,side*halfTrack)
      add(rect(axle.x,axle.z,yaw,tyreRadius,treadWidth/2))
    }
    const base=pivotY+lift*Math.cos(mastTilt),rise=1.36*Math.sin(mastTilt-bend)
    if(base-.08+Math.min(0,rise)<top && base+Math.max(0,rise)>bottom)
      for(const blade of blades) add(blade)
    if(load) {
      const low=Math.max(ground,base-.24+(cargo.u-pivotX)*Math.sin(mastTilt))
      if(low<top && low+(cargo.lost ? .32 : palletHeight)>bottom) add(load)
    }
    return list
  }

  // Sweep a disk continuously against oriented boxes. A flat face clips
  // only motion into the obstacle. Each rounded corner is a circle, so a
  // diagonal movement around a pallet does not catch on its bounding box.
  function sweep(solids,px,pz,dx,dz,r,escape=false) {
    const hit={t:1,x:0,z:0},speed2=dx*dx+dz*dz
    function contact(t,nx,nz) {
      if(t>=-epsilon && t<hit.t) {
        hit.t=Math.max(0,t)
        hit.x=nx
        hit.z=nz
      }
    }
    // The outer walls include the mouths of all doors, even open trailers.
    function wall(gap,motion,nx,nz) {
      if(gap < -epsilon && !escape) contact(0,nx,nz)
      else if(motion<0) contact(Math.max(0,gap)/-motion,nx,nz)
    }
    wall(sideWall-.2-r-px,-dx,-1,0)
    wall(sideWall-.2-r+px, dx, 1,0)
    wall(pz-north-.2-r, dz,0, 1)
    wall(warehouseSouth()-.2-r-pz,-dz,0,-1)
    for(const box of solids) {
      const {c,s,w,d}=box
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
  function free(px,pz) {
    return Number.isFinite(px) && Number.isFinite(pz) &&
      sweep(nearby(px,pz,radius),px,pz,0,0,radius).t===1
  }
  function move(px,pz,dx,dz) {
    const solids=nearby(px,pz,radius+Math.hypot(dx,dz))
    for(let i=0;i<5 && dx*dx+dz*dz>epsilon*epsilon;i++) {
      const hit=sweep(solids,px,pz,dx,dz,radius,true)
      px+=dx*hit.t
      pz+=dz*hit.t
      if(hit.t===1) break
      const into=dx*hit.x+dz*hit.z
      dx=(dx-hit.x*into)*(1-hit.t)
      dz=(dz-hit.z*into)*(1-hit.t)
    }
    return {x:px,z:pz}
  }
  // The door is between the fore and aft pillars, above the tread plate.
  // Local -Z is the driver's left. Never jump over clutter to a clear spot.
  function step(frame,side) {
    return offset(frame,-.055,side*(.71+radius+.002))
  }
  function exit() {
    const frame=rect(x,z,heading)
    for(const side of [-1,1]) {
      const door=step(frame,side)
      if(!free(door.x,door.z)) continue
      const dx=-.21*side*frame.s,dz=.21*side*frame.c
      const t=sweep(nearby(door.x,door.z,radius+.21),door.x,door.z,dx,dz,radius).t
      return {x:door.x+dx*t,z:door.z+dz*t}
    }
    return null
  }
  function canBoard(px,pz) {
    const frame=rect(x,z,heading)
    const side=(pz-z)*frame.c-(px-x)*frame.s<0?-1:1
    const door=step(frame,side)
    const dx=door.x-px,dz=door.z-pz,distance=Math.hypot(dx,dz)
    if(!(distance<=1)) return false
    return sweep(nearby(px,pz,radius+distance),px,pz,dx,dz,radius).t===1
  }
  function cameraDistance(px,pz,dx,dz,maxDistance) {
    const solids=nearby(px,pz,lens+maxDistance,true)
    return maxDistance*sweep(solids,px,pz,dx*maxDistance,dz*maxDistance,lens).t
  }
  return {free,exit,canBoard,move,cameraDistance}
})()
