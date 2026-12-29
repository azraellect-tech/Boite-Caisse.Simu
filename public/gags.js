// The last four seconds belong to the carrier. The host chooses one act
// per parcel. Rendering, equipment preferences and previews never roll dice.
const tunnelActs=Object.create(null)
const tunnelGags=(()=>{
  const list=[
    ['glove','La main géante',25],['tube','Le tube pneumatique',20],
    ['punch','Manipulation délicate',15],['duck','Le canard cariste',12],
    ['ufo','Enlèvement extraterrestre',10],['courier','Le colis livreur',8],
    ['curling','Curling sur palette',5],['magic','Le magicien',4],
    ['snail','Livraison express',1],['duel','Pierre, feuille, café',0]
  ]
  const duel=list.length-1,begin=8.3,depth=14.55,scale=.62,storageKey='quai07.tunnelGags'
  function pick(percent){
    for(let i=0;i<duel;i++) if((percent-=list[i][2])<0) return i
    return duel-1
  }
  const valid=i=>Number.isInteger(i) && i>=0 && i<=duel
  // Use independent draws so toggling the show cannot change orders or incidents.
  const roll=()=>pick(crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*100)
  function pair(){
    const [a,b]=baseExits
    if(a.load && b.load && a.time>=begin && b.time>=begin &&
        Math.abs(a.time-b.time)<=physicsStep*multiplier('conveyor')+1e-8)
      a.gag=b.gag=duel
  }
  const clamp=v=>Math.max(0,Math.min(1,v))
  const ease=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
  const materials=new Map(),shapes=new Map(),finishes=new Map(),acts=new Map()
  // Tileable albedo, microsurface normal and roughness. Shared by colour
  // variants, generated once per finish and independent of the save seed.
  function maps(type){
    if(finishes.has(type)) return finishes.get(type)
    const n=128,N=n*n,height=new Float32Array(N)
    const pixels=()=>new Uint8Array(N*4)
    const albedo=pixels(),normal=pixels(),rough=pixels()
    let seed=935
    const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const grain=['steel','gold','wood'].includes(type),fabric=type==='fabric'
    for(let y=0;y<n;y++){
      const row=noise()
      for(let x=0;x<n;x++){
        const k=y*n+x,rx=x*Math.PI/64,ry=y*Math.PI/64
        const wave=grain?.42*row+.33*Math.sin(16*ry+Math.sin(4*rx))+.25*noise():
          fabric?.45*Math.sin(32*rx)*Math.cos(32*ry)+.3*noise():
          type==='fur'?.55*Math.sin(31*rx+3*Math.sin(3*ry+rx))+.25*noise():
          type==='leather'?.6*Math.sin(20*rx+Math.cos(14*ry))*Math.sin(21*ry)+.3*noise():noise()
        const h=height[k]=.5+.45*wave
        const pigment=255-Math.round((type==='wood'?45:fabric || type==='paper'?26:12)*(1-h))
        albedo.set([pigment,pigment,pigment,255],4*k)
        rough.set([255,Math.round(171+84*h),255,255],4*k)
      }
    }
    for(let y=0;y<n;y++) for(let x=0;x<n;x++){
      const k=y*n+x,dx=height[y*n+(x+1)%n]-height[k],dy=height[(k+n)%N]-height[k]
      normal.set([128-100*dx,128-100*dy,250,255],4*k)
    }
    function texture(data,srgb){
      const tex=new THREE.DataTexture(data,n,n)
      tex.wrapS=tex.wrapT=THREE.RepeatWrapping
      tex.generateMipmaps=true
      tex.minFilter=THREE.LinearMipmapLinearFilter
      tex.magFilter=THREE.LinearFilter
      if(srgb) tex.colorSpace=THREE.SRGBColorSpace
      tex.needsUpdate=true
      return tex
    }
    const result={map:texture(albedo,true),normalMap:texture(normal),roughnessMap:texture(rough)}
    finishes.set(type,result)
    return result
  }
  let probe
  function studio(){
    if(probe) return probe
    const c=document.createElement('canvas')
    c.width=256;c.height=128
    const ctx=c.getContext('2d'),g=ctx.createLinearGradient(0,0,0,128)
    ;['#b7d9ed','#516783','#142638','#735748'].forEach((col,i)=>g.addColorStop(i/3,col))
    ctx.fillStyle=g;ctx.fillRect(0,0,256,128)
    for(const [x,w,color] of [[4,17,'#89fff1'],[71,44,'#fff5dc'],[174,29,'#ffffff'],[220,9,'#defaff']]){
      ctx.fillStyle=color;ctx.fillRect(x,25,w,44)
    }
    probe=new THREE.CanvasTexture(c)
    probe.mapping=THREE.EquirectangularReflectionMapping
    probe.colorSpace=THREE.SRGBColorSpace
    return probe
  }
  function mat(color,kind='paint'){
    if(color?.isMaterial) return color
    const key=kind+':'+color
    if(!materials.has(key)){
      const steel=kind==='steel' || kind==='gold',glass=kind==='glass'
      const strength=({leather:.48,wood:.38,fabric:.48,fur:.36,paper:.23,glass:.02})[kind]??.11
      const m=new THREE.MeshStandardMaterial({color,...maps(kind),normalScale:new THREE.Vector2(strength,strength),
        metalness:steel?.78:0,roughness:({steel:.33,gold:.27,rubber:.73,fur:.83,glass:.16,paint:.38})[kind]??.72,
        envMap:studio(),envMapIntensity:steel?1.95:.48})
      if(kind==='glow'){m.emissive.set(color);m.emissiveIntensity=1.35}
      if(glass){m.transparent=true;m.opacity=.31;m.depthWrite=false}
      m.name='Tri · '+kind
      materials.set(key,m)
    }
    return materials.get(key)
  }
  function shape(key,build){
    if(!shapes.has(key)) shapes.set(key,build())
    return shapes.get(key)
  }
  function add(parent,o,x,y,z){parent.add(o);o.position.set(x,y,z);return o}
  const group=(parent,x=0,y=0,z=0)=>add(parent,new THREE.Group(),x,y,z)
  const mesh=(o,g,m,x,y,z)=>add(o,new THREE.Mesh(g,mat(m)),x,y,z)
  function ball(o,x,y,z,w,h,d,m){
    const body=mesh(o,shape('ball',()=>new THREE.SphereGeometry(1,24,16)),m,x,y,z)
    body.scale.set(w,h,d)
    return body
  }
  function rounded(w,h,d,r){
    const g=new THREE.BoxGeometry(1,1,1,5,5,5)
    const {position,normal}=g.attributes,delta=new THREE.Vector3()
    const cut=(v,l)=>Math.sign(v)*(l*.5-r+Math.max(0,Math.abs(v)-.1)*2.5*r)
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
      const a=cut(x,w),b=cut(y,h),c=cut(z,d)
      const u=Math.sign(x)*(w*.5-r),v=Math.sign(y)*(h*.5-r),s=Math.sign(z)*(d*.5-r)
      delta.set(a-u,b-v,c-s).normalize()
      normal.setXYZ(i,delta.x,delta.y,delta.z)
      position.setXYZ(i,u+r*delta.x,v+r*delta.y,s+r*delta.z)
    }
    return g
  }
  function box(o,x,y,z,w,h,d,m,r=0){
    r=Math.min(w*.49,h*.49,d*.49,r)
    if(r>0) return mesh(o,shape(['box',w,h,d,r].join(),()=>rounded(w,h,d,r)),m,x,y,z)
    const body=mesh(o,shape('box',()=>new THREE.BoxGeometry()),m,x,y,z)
    body.scale.set(w,h,d)
    return body
  }
  function cyl(o,x,y,z,a,b,h,m,n=32){
    return mesh(o,shape(['c',a,b,h,n].join(),()=>new THREE.CylinderGeometry(a,b,h,n)),m,x,y,z)
  }
  function ring(o,x,y,z,r,w,m){
    return mesh(o,shape('r'+r+'/'+w,()=>new THREE.TorusGeometry(r,w,12,40)),m,x,y,z)
  }
  function rod(o,a,b,r,m){
    const v=new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a))
    const body=cyl(o,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,r,v.length(),m,14)
    body.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize())
    return body
  }
  function tag(o,text,x,y,z,w,h,ink='#ffffff',background=null){
    const key=['label',text,ink,background,w,h].join()
    if(!materials.has(key)){
      const c=document.createElement('canvas')
      c.width=512;c.height=Math.max(48,Math.round(512*h/w))
      const ctx=c.getContext('2d')
      if(background){ctx.fillStyle=background;ctx.fillRect(0,0,c.width,c.height)}
      ctx.font='900 '+Math.floor(c.height*.82)+'px sans-serif'
      ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.fillText(text,256,c.height*.53,498)
      const material=mat(0xffffff,'paper').clone()
      material.map=new THREE.CanvasTexture(c);material.map.colorSpace=THREE.SRGBColorSpace
      material.alphaTest=.4;material.side=THREE.DoubleSide
      materials.set(key,material)
    }
    return mesh(o,shape('label'+w+'/'+h,()=>new THREE.PlaneGeometry(w,h)),materials.get(key),x,y,z)
  }
  const kit={group,ball,box,cyl,ring,rod,tag,mat,ease,clamp}


  function shadow(root){
    const c=document.createElement('canvas')
    c.width=c.height=64
    const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,32)
    g.addColorStop(0,'#000c');g.addColorStop(.54,'#0007');g.addColorStop(1,'#0000')
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
    const plane=mesh(root,shape('shade',()=>new THREE.PlaneGeometry(2.5,2.1)),
      new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}),0,.01,0)
    plane.rotation.x=-Math.PI/2
    return plane
  }
  // The ribbed wall belongs to the building. In the warehouse its housing
  // fills the rest of the line, and the tunnel already supplies the belt.
  function platform(length){
    const room=new THREE.Group(),panel=mat(0x244753,'steel'),trim=mat(0x86ffdb,'glow')
    const front=2.235,end=length?(length-depth)/scale:front+.25
    box(room,0,2.3,-(front+end)/2,5.75,5.25,end-front,0x173444)
    for(let i=-6;i<=6;i++){
      box(room,i*.423,2.25,-2.19,.401,5,.06,panel,.028)
      box(room,i*.423,.47,-2.14,.28,.05,.05,0x799498)
    }
    for(const s of [-1,1]){
      box(room,2.58*s,2.25,-2.03,.22,4.8,.29,mat(0x557c89,'steel'),.04)
      for(let j=0;j<3;j++) box(room,2.58*s,1.04+j*.98,-1.87,.061,.86,.021,trim)
      if(length) continue
      box(room,2.75*s,2.3,0,.13,4.83,4.5,0x264757)
      box(room,2.47*s,.1,0,.13,.23,4.45,0xdaa32c,.05)
    }
    box(room,0,4.45,-2.08,5,.13,.2,0x253d4b)
    box(room,0,4.4,-1.965,4.67,.04,.05,trim)
    if(!length){
      box(room,0,-.116,0,5.5,.18,4.64,0x152931)
      for(let i=-7;i<=7;i++) box(room,0,-.045,.30*i,4.79,.084,.272,mat(0x819da6,'steel'),.03)
    }
    return room
  }
  function installBackdrop(tunnel,length){
    const wall=platform(length)
    wall.position.set(0,ground+.006,-depth)
    wall.scale.setScalar(scale)
    // Share draw calls for repeated panels, fasteners and light strips.
    const groups=new Map()
    for(const part of wall.children){
      const key=part.geometry.id+'/'+part.material.id
      if(!groups.has(key)) groups.set(key,[])
      groups.get(key).push(part)
    }
    for(const parts of groups.values()){
      const first=parts[0]
      if(parts.length===1) continue
      const batch=new THREE.InstancedMesh(first.geometry,first.material,parts.length)
      parts.forEach((part,i)=>{
        part.updateMatrix()
        batch.setMatrixAt(i,part.matrix)
        wall.remove(part)
      })
      wall.add(batch)
    }
    for(const part of wall.children) part.userData.noShadow=true
    tunnel.add(wall)
    return wall
  }
  function parcel(holder){
    const skin=mat(0xdca263,'paper'),oak=mat(0xab7346,'wood')
    for(let i=-1;i<=1;i++) {
      box(holder,.585*i,.097,0,.18,.18,1.34,oak,.016)
      box(holder,0,.023,.596*i,1.4,.046,.16,oak,.008)
    }
    for(let i=-2;i<=2;i++) box(holder,0,.193,.279*i,1.4,.06,.24,mat(0xe2af72,'wood'),.01)
    box(holder,0,.795,0,1.28,1.15,1.21,skin,.034)
    for(const s of [-1,1]) box(holder,s*.46,.79,0,.076,1.18,1.23,mat(0x156c72,'fabric'),.014)
    box(holder,0,1.371,0,.17,.011,1.2,0xcd8d4a)
    tag(holder,'Q 07',0,.86,.609,.62,.34,'#10353c','#fff7de')
    for(let i=0;i<15;i++) box(holder,(i-7)*.03,.578,.61,i%3?.012:.026,.116,.005,0x2d3034)
  }
  let stage
  function pose(id,t,preview=false){
    if(!stage){
      const room=new THREE.Group()
      room.name='Tunnel actors'
      const places=[group(room),group(room)]
      const samples=places.map(h=>group(h))
      samples.forEach(parcel)
      stage={room,places,samples,shades:[shadow(room),shadow(room)]}
    }
    const {room,places,samples,shades}=stage
    const key=list[id][0]
    if(!acts.has(key)){
      const root=new THREE.Group()
      const play=tunnelActs[key](kit,root)
      acts.set(key,{root,play})
    }
    const act=acts.get(key)
    if(stage.act!==act){
      stage.act?.root.removeFromParent()
      stage.act=act
      room.add(act.root)
    }
    for(const [i,p] of places.entries()){
      p.position.set(id===duel?(i?.82:-.82):0,0,0)
      p.rotation.set(0,0,0);p.scale.setScalar(1)
      p.visible=!i || id===duel
      samples[i].visible=preview
    }
    act.play(Math.min(4,Math.max(0,t)),...places)
    for(const [i,p] of places.entries()){
      const shade=shades[i]
      shade.visible=p.visible
      shade.material.opacity=.8/(1+Math.max(0,p.position.y)*1.5)
      shade.position.set(p.position.x,.009,p.position.z)
      shade.scale.setScalar(Math.abs(p.scale.x))
    }
    return room
  }
  const option=document.querySelector('#tunnel-option')
  try {option.checked=localStorage.getItem(storageKey)!=='off'} catch {}
  option.onchange=()=>{
    try {localStorage.setItem(storageKey,option.checked?'on':'off')} catch {}
  }
  const eye=new THREE.Vector3(),target=new THREE.Vector3()
  function watching(d,view){
    view.getWorldPosition(eye)
    d.portal.updateWorldMatrix(true,false)
    const centre=d.portal.getWorldPosition(target)
    const delta=eye.z-centre.z
    // Trace to the centre through the physical aperture, then check gaze.
    if(delta<=0 || Math.abs(eye.x-centre.x)*depth/(depth+delta)>1.64) return false
    centre.z-=depth;centre.y=1.36
    centre.project(view)
    // At rest the driver's gaze points down towards the forks. The far end
    // is still in view, just above the crosshair, on widescreen displays.
    return Math.abs(centre.x)<.31 && Math.abs(centre.y)<.61 && Math.abs(centre.z)<1
  }
  // The actual pallet gets a display transform for the main pass only.
  // Never write a theatrical pose into physics, inventory, mirrors or LAN.
  function render(view,draw){
    const d=option.checked && !benchmarkScene && baseExits.find(line=>
      line.load && valid(line.gag) && line.time>extendedAt && watching(line,view))
    if(!d){quiet();return draw()}
    const t=d.time-begin,id=d.gag
    const room=pose(id,t),both=id===duel
    if(t<0) stage.shades[0].visible=false
    if(both && t<.52){
      // The other line feeds in from its own side behind the side panel.
      const gap=1-ease(0,.52,t)
      for(const [i,p] of stage.places.entries()){
        p.position.x+=(i?1:-1)*gap*(baseExits[i]===d?-.82:2.87)
        stage.shades[i].position.x=p.position.x
      }
    }
    const restores=[]
    try {
      room.position.copy(d.backdrop.position)
      room.scale.copy(d.backdrop.scale)
      d.portal.add(room)
      room.updateMatrixWorld(true)
      // Let the real load reach the room before the hand-off. The mechanical
      // clock and the payment boundary stay identical with the option off.
      const k=clamp((d.time-extendedAt)/(begin-extendedAt))
      const mix=ease(.23,1,k)
      for(let i=0;i<(both?2:1);i++){
        const holder=stage.places[i]
        const load=both?baseExits[i].load:d.load
        if(!load) continue
        const model=load.model,wasVisible=model.visible
        const saved=model.matrix.clone(),world=model.matrixWorld.clone(),oldAuto=model.matrixAutoUpdate
        restores.push(()=>{
          model.matrixAutoUpdate=oldAuto
          model.matrix.copy(saved)
          model.matrixWorld.copy(world)
          model.matrixWorldNeedsUpdate=true
          model.visible=wasVisible
        })
        model.matrixAutoUpdate=false
        model.visible=holder.visible && t<3.99
        if(t<0){
          const ratio=1-(1-scale)*mix
          const at=d.portal.position
          const finalZ=at.z-depth
          const source=d.startDepth
          model.matrix.makeRotationY(-load.a).scale(new THREE.Vector3(ratio,ratio,ratio))
          model.matrix.setPosition(load.x,ground+.006*mix,
            finalZ+(1-k)*(source+depth))
        }else{
          model.matrix.multiplyMatrices(holder.matrixWorld,new THREE.Matrix4().makeRotationY(-load.a))
        }
        model.matrixWorldNeedsUpdate=true
      }
      if(t>=0 && !activeEvent('outage')) sound(d,id,t,false)
      else quiet()
      return draw()
    }finally{
      for(const restore of restores) restore()
      room.removeFromParent()
    }
  }


  // Telescoping brass intake with a rubber lip and a transparent return bend.
  tunnelActs.tube=(kit,root)=>{
    const steel=mat(0xb9e8e4,'steel'),brass=mat(0xffbe38,'gold'),sea=mat(0x20bbb6,'paint')
    const seal=mat(0x152532,'rubber'),glass=mat(0x8fe6fb,'glass')
    const pipe=group(root),head=group(pipe),hose=group(head,0,0,0)
    const points=[]
    for(let i=0;i<13;i++){
      const a=i/12*Math.PI*.5
      points.push(new THREE.Vector3(.92-.92*Math.cos(a),3.16+.92*Math.sin(a),0))
    }
    const bend=new THREE.CatmullRomCurve3(points)
    const elbow=new THREE.Mesh(new THREE.TubeGeometry(bend,22,.55,32,false),glass)
    pipe.add(elbow)
    cyl(pipe,2.1,4.08,0,.55,.55,2.4,glass).rotation.z=Math.PI/2
    for(const x of [1.01,2.4]){
      cyl(pipe,x,4.08,0,.61,.61,.16,brass).rotation.z=Math.PI/2
      ring(pipe,x-.1,4.08,0,.54,.055,seal).rotation.y=Math.PI/2
    }
    for(const a of [.15,.78]){
      const path=new THREE.CatmullRomCurve3(points.map(p=>p.clone().add(new THREE.Vector3(0,a*.33,.506))))
      pipe.add(new THREE.Mesh(new THREE.TubeGeometry(path,16,.014,5,false),mat(0xb7eaff,'glow')))
      rod(pipe,[.92,4.08+a*.33,.506],[3,4.08+a*.33,.506],.014,0xdaffff)
    }
    cyl(hose,0,.5,0,.548,.55,1,glass)
    for(const y of [0,.28]){
      cyl(head,0,y,0,.67,.67,.125,sea)
      ring(head,0,y+.045,0,.65,.042,brass).rotation.x=Math.PI/2
    }
    const bell=group(head,0,-.08)
    cyl(bell,0,.01,0,.663,.87,.27,brass)
    ring(bell,0,-.139,0,.858,.09,seal).rotation.x=Math.PI/2
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6
      ball(bell,.79*Math.sin(a),-.023,.79*Math.cos(a),.053,.052,.054,steel)
    }
    const meter=group(head,0,.34,.68)
    cyl(meter,0,0,0,.305,.305,.09,brass).rotation.x=Math.PI/2
    cyl(meter,0,0,.053,.26,.26,.02,0xfff9cd).rotation.x=Math.PI/2
    for(let i=-3;i<=3;i++){
      const a=i*.62
      rod(meter,[.178*Math.sin(a),.178*Math.cos(a),.07],[.23*Math.sin(a),.23*Math.cos(a),.07],.017,i>1?0xf93e30:seal)
    }
    const needle=group(meter,0,0,.079)
    rod(needle,[0,-.04,0],[0,.195,0],.024,0xef3431)
    ball(needle,0,0,.01,.046,.046,.03,seal)
    const trails=Array.from({length:10},(_,i)=>rod(pipe,[0,0,0],[0,.26,0],.014,i%2?0x9eeaff:0xfffce5))
    return (t,p)=>{
      pipe.visible=t>0 && t<3.98
      const approach=ease(.05,.81,t),exit=ease(3.43,3.98,t),suck=ease(.89,1.56,t)
      const stuck=ease(1.5,1.68,t)*ease(2.42,2.26,t)
      const pop=ease(2.21,2.49,t),rise=ease(2.37,2.82,t),turn=ease(2.75,3.14,t)
      const buzz=stuck*Math.sin(t*74)
      pipe.position.y=(1-ease(0,.5,t)+exit)*3.3
      head.position.set(.03*buzz,3.15-1.10*approach+.17*pop+.032*buzz,0)
      hose.scale.y=Math.max(.02,3.18-head.position.y)
      bell.scale.setScalar(1+.14*stuck+.039*buzz+.20*Math.sin(pop*Math.PI))
      needle.rotation.z=1.61-3.24*suck+3*pop-.16*buzz
      p.position.set(.036*buzz,.51*suck+.41*pop+1.94*rise,.02)
      const shrink=1-.57*pop
      p.scale.set(shrink*(1+.1*stuck),shrink*(1-.07*stuck),shrink)
      p.rotation.z=.034*buzz+.13*Math.sin(t*13)*suck*(1-pop)
      if(t>=2.75){
        const at=bend.getPointAt(turn)
        p.rotation.z=-turn*Math.PI/2
        p.position.set(at.x-.296*Math.sin(turn*Math.PI/2)+3.6*ease(3.07,3.5,t),at.y-.296*Math.cos(turn*Math.PI/2),0)
      }
      p.visible=t<3.49
      trails.forEach((v,i)=>{
        const u=(t*2.7+i*.37)%1,a=i*2.4
        v.visible=t>.86 && t<2.46
        v.position.set(Math.sin(a)*(1.07-.38*u),.3+1.48*u,Math.cos(a)*(1.07-.38*u))
        v.scale.y=Math.sin(u*Math.PI)
      })
    }
  }

  // Short, non-musical foley, fed into the game's existing limiter and volume.
  // Only trigger crossings of the playhead. No backlog on reconnect or seek.
  const cues={
    glove:[[.63,'puff'],[1.21,'pock'],[1.56,'puff'],[2.45,'plink'],[3.22,'zip']],
    tube:[[.10,'zip'],[.82,'suck'],[1.56,'rattle'],[2.31,'pop'],[2.73,'zip']],
    punch:[[.56,'rattle'],[1.21,'boing'],[1.67,'pock'],[2.16,'plink']],
    duck:[[.15,'rattle'],[1.7,'quack'],[2.35,'quack'],[2.61,'pock'],[3.14,'rattle']],
    ufo:[[.08,'swoop'],[.87,'ray'],[2.76,'pock'],[3.19,'zip']],
    courier:[[.11,'steps'],[.99,'pock'],[2.12,'alarm'],[2.79,'steps'],[3.26,'steps']],
    curling:[[.19,'puff'],[.72,'brush'],[1.42,'brush'],[2.1,'brush'],[2.8,'plink']],
    magic:[[.58,'pop'],[.73,'swoop'],[1.72,'pock'],[1.89,'boing'],[3.08,'pop']],
    snail:[[.2,'puff'],[1.29,'pock'],[2.27,'rattle'],[3.07,'jet']],
    duel:[[.5,'pock'],[.87,'pock'],[1.24,'pock'],[1.58,'pop'],[2.5,'plink'],[2.85,'puff'],[3.18,'zip']]
  }
  const wav=a=>Math.sin(2*Math.PI*a)
  const decay=(x,a)=>Math.exp(-a*x)
  function registerSounds(){
    const bank={
      puff:[.27,(t,n,l)=>l*decay(t,11)],
      pock:[.23,(t,n,l)=>(.40*wav(124*t-207*t*t)+.18*l)*decay(t,19)],
      plink:[.4,t=>(.16*wav(1060*t)+.072*wav(2410*t))*decay(t,11)],
      pop:[.18,t=>.5*wav(153*t+1525*t*t)*decay(t,17)],
      boing:[.68,(t,n,l)=>(.33*wav(167*t-69*t*t+1.45*wav(8*t)*decay(t,3))+.51*l*decay(t,18))*decay(t,4)],
      zip:[.48,(t,n,l)=>(.19*wav(214*t+790*t*t)+.24*l)*Math.sin(t*6.54)],
      quack:[.25,(t,n,l)=>{
        const f=344*t+335*t*t-1740*t*t*t+.029*wav(43*t)
        return (.25*wav(f)+.15*wav(2*f)+.1*wav(3*f)+.08*l)*Math.min(1,62*t)*decay(t,6)
      }],
      rattle:[.71,(t,n,l)=>(.13*wav(t*81)+.51*l)*(.42+.51*wav(t*18))*Math.sin(4.42*t)],
      suck:[1.52,(t,n,l)=>(.37*l+.07*n+.09*wav(t*179+162*t*t+.28*wav(24*t)))*Math.sin(2.06*t)],
      swoop:[.91,t=>.14*wav(t*486-144*t*t+1.73*wav(6*t))*Math.sin(3.45*t)],
      ray:[1.72,t=>.12*wav(204*t+94*t*t+.93*wav(16*t))*Math.sin(1.82*t)],
      alarm:[.33,t=>.13*wav(t*867)*Math.max(0,wav(t*6))],
      steps:[.49,(t,n,l)=>(.32*wav(152*t)+.53*l)*decay(t%.123,35)],
      brush:[.66,(t,n,l)=>(.17*n+.26*l)*Math.sin(t*20)**2],
      jet:[.71,(t,n,l)=>(.87*l+.12*n+.14*wav(t*96+303*t*t))*Math.sin(t*4.42)]
    }
    for(const [key,[duration,fn]] of Object.entries(bank)) warehouseSounds['gag-'+key]=[duration,false,fn]
  }
  let heard=null
  const sounds=[]
  function quiet(){
    while(sounds.length) sounds.pop()()
    heard=null
  }
  function sound(owner,id,t,preview){
    if(heard && (heard.owner!==owner || heard.id!==id || t<heard.time)) quiet()
    const from=heard?.time??0
    heard={owner,id,time:t}
    if(t-from>.27 || t<=from) return
    for(const [at,key] of cues[list[id][0]]) if(from<at && at<=t){
      const fade=effects.play('gag-'+key,preview?.68:.54,preview?null:{x:owner.x,z:north-depth})
      if(fade) sounds.push(fade)
    }
  }


  // A separate camera and two prop parcels keep the viewer independent
  // of the current career, multiplayer state, render targets and controls.
  const el=id=>document.getElementById('gag-'+id)
  const dialog=el('dialog'),buttons=el('list'),play=el('play'),seek=el('seek')
  let studioView,index=0,time=0,playing=false,previous=0,frame
  function viewer(){
    const display=new THREE.WebGLRenderer({canvas:el('view'),antialias:true})
    display.toneMapping=THREE.AgXToneMapping
    display.toneMappingExposure=1.22
    const set=new THREE.Scene()
    set.background=new THREE.Color(0x10232e)
    set.add(platform())
    set.add(new THREE.HemisphereLight(0xfffaff,0xacc7ce,1.58))
    for(const [color,power,x,y,z] of [[0xffeed9,2.1,-4,6,5],[0x82ffde,1.68,3,3,-3]]){
      const lamp=new THREE.DirectionalLight(color,power)
      lamp.position.set(x,y,z)
      set.add(lamp)
    }
    const lens=new THREE.OrthographicCamera(-2.65,2.65,2.325,-2.325,.1,50)
    lens.position.set(0,3.04,10)
    lens.lookAt(0,2.22,0)
    return {display,set,lens}
  }
  function showFrame(){
    const {display,set,lens}=studioView
    const room=pose(index,time,true)
    if(room.parent!==set){
      room.position.set(0,0,0)
      room.scale.setScalar(1)
      set.add(room)
    }
    display.render(set,lens)
    seek.value=Math.min(time,4)
    el('time').textContent=Math.min(time,4).toFixed(2).replace('.',',')+' / 4 s'
  }
  function run(now){
    if(!dialog.open || !playing) return
    const dt=(now-previous)/1000
    if(!document.hidden && dt>=.015){
      previous=now
      time+=Math.min(.1,dt)
      if(time>4.5){time=0;quiet()}
      sound(dialog,index,time,true)
      showFrame()
    }else if(document.hidden) previous=now
    frame=requestAnimationFrame(run)
  }
  function playback(next){
    playing=next
    if(!playing) quiet()
    play.textContent=playing?'Pause':'Lecture'
    cancelAnimationFrame(frame)
    if(playing){
      if(time>=4) time=0
      previous=performance.now()
      frame=requestAnimationFrame(run)
    }
  }
  function select(i){
    index=i
    time=0
    quiet()
    for(const b of buttons.children) b.setAttribute('aria-pressed',String(+b.dataset.gag===i))
    el('name').textContent=list[i][1]
    dialog.querySelector('.gag-actions small').textContent=i===duel?'E01 et E02 simultanés':'Essai hors partie'
    showFrame()
    playback(true)
  }
  list.forEach(([,name,weight],i)=>{
    const b=document.createElement('button')
    b.dataset.gag=i
    b.innerHTML=`<b>${String(i+1).padStart(2,'0')}</b>${name}<small>${weight?weight+' %':'Duo'}</small>`
    if(!weight) b.title='Ultra rare · Deux arrivées simultanées sur E01 et E02'
    b.onclick=()=>select(i)
    buttons.append(b)
  })
  function open(){
    if(front.hidden || screenId!=='choices' || benchmarkScene || document.querySelector('dialog[open]')) return
    studioView??=viewer()
    dialog.showModal()
    select(index)
  }
  document.getElementById('open-gags').onclick=open
  play.onclick=()=>playback(!playing)
  el('restart').onclick=()=>select(index)
  seek.oninput=()=>{
    playback(false)
    time=+seek.value
    heard={owner:dialog,id:index,time}
    showFrame()
  }
  el('close').onclick=()=>dialog.close()
  dialog.onclose=()=>{
    playback(false)
    stage?.room.removeFromParent()
    heard=null
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey || e.metaKey || e.altKey) return
    if(dialog.open){
      e.stopImmediatePropagation()
      if(e.key==='Tab' || e.key==='Enter' || e.code==='Space' && e.target.tagName==='BUTTON') return
      if(e.target===seek && e.key.startsWith('Arrow')) return
      e.preventDefault()
      if(e.repeat) return
      if(e.code==='KeyG' || e.key==='Escape') dialog.close()
      if(e.code==='Space') playback(!playing)
      if(e.key==='ArrowDown' || e.key==='ArrowUp'){
        select((index+list.length+(e.key==='ArrowDown'?1:-1))%list.length)
        buttons.children[index].focus()
      }
    }else if(e.code==='KeyG' && !e.repeat && !front.hidden && screenId==='choices') open()
  },true)
  return {list,pick,valid,roll,pair,registerSounds,installBackdrop,render,quiet}
})()
