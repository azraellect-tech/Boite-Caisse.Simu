// Cour 17.7 — abscisse curviligne en mètres à la sellette. La géométrie,
// les collisions et la copie LAN utilisent la même épure articulée.
const trafic=(()=>{
  const pi=Math.PI,radius=15,arc=pi*radius/2,start=-5,queue=12.45
  const stop=29+arc+(80-56.75),stepSize=.05,halfWidth=1.275
  const bedOffset=-5.25,halfLength=6.75
  const line=branch=>branch?18:29
  const end=branch=>2*(line(branch)+arc)+38
  const merge=branch=>line(branch)+arc+38-3
  const mix=(a,b,t)=>a+(b-a)*t
  const smooth=t=>t*t*(3-2*t)
  function path(s,branch) {
    const n=line(branch),k=-86+n
    let d=s-n
    if(d<=0) return {x:95,z:s-86,a:pi/2}
    if(d<arc) return {x:80+radius*Math.cos(d/radius),z:k+radius*Math.sin(d/radius),a:pi/2+d/radius}
    d-=arc
    if(d<=38) return {x:80-d,z:k+radius,a:pi}
    d-=38
    if(d<arc) return {x:42-radius*Math.sin(d/radius),z:k+radius*Math.cos(d/radius),a:pi+d/radius}
    return {x:27,z:k-(d-arc),a:1.5*pi}
  }
  // Integrate dφ/ds = sin(θ−φ)/8 at mid-step, once. Both roads have the
  // same two turns after their initial straight. Replays need only s.
  const phi=[pi/2]
  for(let i=0;i*stepSize<=end(false)+14;i++) {
    const a=path(29+(i+.5)*stepSize,false).a,b=phi[i]
    phi.push(b+stepSize*Math.sin(a-b-stepSize*Math.sin(a-b)/16)/8)
  }
  function pose(s,branch=false) {
    const p=path(s,branch),u=Math.max(0,s-line(branch))/stepSize,i=Math.floor(u)
    p.b=mix(phi[i],phi[i+1],u-i)
    return p
  }
  const ready=c=>!!c.traffic.l1.docked && c.traffic.l1.curtain===1
  // La semi est encore légèrement en biais quand le tracteur s'arrête.
  // Sans état, viser la future place à quai avant l'arrivée de L1.
  function platform(c) {
    const bed=body(c?c.traffic.l1.s:stop,false)[1]
    bed.y=pitchHeight
    return bed
  }
  function slot(c) {
    if(c && c.traffic.l1.s<stop) return null
    const bed=platform(c)
    // Le flanc ouvert correspond à −Z dans le repère du plateau.
    const p=offset(bed,0,-.38)
    return {x:p.x,z:p.z,a:bed.a-1.5*pi,y:bed.y}
  }
  const reset=wait=>({s:start,v:0,wait,brake:false})
  function initial() {
    return {l1:{...reset(0),s:queue,docked:false,curtain:0},bypass:reset(12),entry:0,exit:0,clock:0}
  }
  function valid(t) {
    const number=(x,lo,hi)=>Number.isFinite(x) && x>=lo && x<=hi
    const truck=(v,branch)=>v && number(v.s,start,end(branch)+13) && number(v.wait,0,45) &&
      number(v.v,0,5) && typeof v.brake==='boolean'
    return !!(t && number(t.entry,0,1) && number(t.exit,0,1) && number(t.clock,0,2) &&
      truck(t.l1,false) && truck(t.bypass,true) && typeof t.l1.docked==='boolean' &&
      number(t.l1.curtain,0,1) && (t.l1.docked?t.l1.s===stop && t.l1.v===0:t.l1.curtain===0))
  }
  function interpolate(a,b,t) {
    const vehicle=(u,v)=>v.s<u.s?v:{...v,s:mix(u.s,v.s,t),v:mix(u.v,v.v,t)}
    return {l1:{...vehicle(a.l1,b.l1),curtain:mix(a.l1.curtain,b.l1.curtain,t)},
      bypass:vehicle(a.bypass,b.bypass),clock:(a.clock+t*((b.clock-a.clock+2)%2))%2,
      entry:mix(a.entry,b.entry,t),exit:mix(a.exit,b.exit,t)}
  }

  // Rectangles oriented with the tractor and trailer, never a single solid
  // that would cut a corner through the empty space inside a turn.
  function body(s,branch,pad=0) {
    const p=pose(s,branch)
    const span=(a,u,w)=>rect(p.x+u*Math.cos(a),p.z+u*Math.sin(a),a,w+pad,halfWidth+pad)
    return [span(p.a,1.9,2.6),span(p.b,bedOffset,halfLength)]
  }
  function obstacles(c) {
    const t=c.traffic,result=[]
    for(const branch of [false,true]) {
      const v=branch?t.bypass:t.l1
      if(v.s>start) {
        const [cab,bed]=body(v.s,branch)
        if(!branch && ready(c)) {
          bed.l1=true
          // Stop the tines at the far wall, the folded sheet and end posts.
          result.push(offset(bed,0,1.22,halfLength,.055),offset(bed,6.31,0,.44,halfWidth),
            offset(bed,-6.67,0,.08,halfWidth))
        }
        result.push(cab,bed)
      }
      const x=branch?27:95,f=branch?t.exit:t.entry
      for(const s of [-1,1]) result.push(rect(x+s*5.18,-68.5,0,.29,.34))
      if(f<.99) {
        const w=4.96*Math.cos(smooth(f)*pi/2)
        result.push(rect(x-5+w,-68.5,0,w+.07,.11))
      }
    }
    return result
  }
  function sensors(south=-28) {
    const list=[]
    function add(b) {if(b.x>14 && b.z<south) list.push(b)}
    if(x>14 && z<south) shapes(rect(x,z,heading)).all.forEach(add)
    if(lanOther && lanOther.x>14 && lanOther.z<south) opposingTruck().all.forEach(add)
    for(const guest of [false,true]) {
      const p=walking.other(guest)
      if(p) add(rect(p.x,p.z,0,.32,.32))
    }
    yard.solids.forEach(add)
    jack.solids().forEach(add)
    for(const p of pallets) {
      if(p.active && p!==cargo && p!==lanOther?.cargo && p.x>14 && p.z<south) add(footprint(p))
      if(p.fall || p.loose?.carton || p.lanBroken) {
        const {x,z}=p.box.position
        if(x>14 && z<south) add(rect(x,z,p.a,.84,freight.span(p)*.5))
      }
    }
    return list
  }
  // Sweep ahead by braking distance and a buffer. Probe both bodies along
  // their curved path, including the rear overhang swinging out at turn-in.
  function clearance(v,branch,users,braking) {
    if(!users.length) return Infinity
    const reach=2+v.v*v.v/(2*braking)
    const p=path(v.s,branch)
    const near=users.filter(b=>Math.abs(p.x-b.x)<=reach+16 && Math.abs(p.z-b.z)<=reach+16)
    if(!near.length) return Infinity
    for(let d=0;d<=reach;d+=.32) {
      const [cab,trailer]=body(v.s+d,branch,.26)
      if(near.some(b=>overlaps(cab,b)||overlaps(trailer,b))) return Math.max(0,d-.72)
    }
    return Infinity
  }
  const atDock=job=>job?.kind==='lateral' && (job.phase==='attente'||job.phase==='quai')
  function dock(c,users,dt) {
    const v=c.traffic.l1,job=c.job
    if(atDock(job)) v.wait=0
    else v.wait=Math.max(0,v.wait-dt)
    const hold=atDock(job) || v.wait>0
    const apron=rect(60.5,-39.25,0,12.5,4.55)
    // Une palette libre reste un obstacle même après le retrait du chariot.
    // La marchandise arrimée par le contrat a déjà quitté le stock physique.
    const bed=!hold && users.length && platform(c)
    v.brake=!hold && users.some(b=>overlaps(bed,b) || overlaps(apron,b))
    if(hold) v.curtain=Math.min(1,v.curtain+dt/2.5)
    else if(!v.brake) {
      v.curtain=Math.max(0,v.curtain-dt/2.5)
      if(v.curtain===0) v.docked=false
    }
  }
  function step(c,dt) {
    if(!(dt>0)) return
    const t=c.traffic,users=sensors()
    const {l1,bypass}=t
    t.clock=(t.clock+dt)%2
    const incoming=v=>v.s>=queue-.001 && v.s<33
    const going=(v,b)=>v.s>=end(b)-36 && v.s<end(b)-3
    function arm(f,open,x) {
      if(open) return Math.min(1,f+dt/1.45)
      if(f>0 && users.some(b=>overlaps(rect(x,-68.5,0,5.24,.82),b))) return f
      return Math.max(0,f-dt/1.45)
    }
    // Le porte-conteneur emprunte les deux portails et reprend la voie de
    // contournement en marche arrière. On laisse les semi engagées finir
    // leur course. Une L1 déjà à l’arrêt reste desservie pendant ce temps.
    const trip=c.imports?.trip
    const reserve=trip && (trip.phase==='in' || trip.phase==='out')
    const route=reserve && trip.r
    t.entry=arm(t.entry,incoming(l1)||incoming(bypass)||!!route && sideRoute.entry(route),95)
    t.exit=arm(t.exit,going(l1,false)||going(bypass,true)||!!route && sideRoute.exit(route),27)
    for(const branch of [false,true]) {
      const v=branch?bypass:l1,other=branch?l1:bypass
      if(v.docked) {
        dock(c,users,dt)
        if(reserve && !v.docked) {v.docked=true;v.brake=true}
        continue
      }
      if(v.s===start) {
        v.wait=Math.max(0,v.wait-dt)
        if(!branch && atDock(c.job)) v.wait=0
        if(reserve || v.wait || (other.s>start && other.s<37)) continue
      }
      let limit=end(branch)+13
      if(v.s<=queue && t.entry<1) limit=queue
      else if(v.s<=end(branch)-23 && t.exit<1) limit=end(branch)-23
      if(!branch && v.s<stop) limit=Math.min(limit,stop)
      // One reservation for the shared exit. L1 wins a simultaneous request,
      // but never cuts off a bypass truck already committed to its curve.
      if(v.s<=merge(branch) && (other.s>merge(!branch) ||
          branch && other.s>merge(false)-6)) limit=Math.min(limit,merge(branch))
      const decel=c.rain?2.45:3.4
      const clear=clearance(v,branch,users,decel)
      const gap=Math.min(limit-v.s,clear)
      const target=Math.min(c.rain?3.45:4.45,Math.sqrt(Math.max(0,2*decel*gap)))
      v.brake=target<v.v-.005 || gap<.01
      v.v=Math.max(v.v-decel*dt,Math.min(target,v.v+dt*1.52))
      const advance=Math.min(gap,v.v*dt)
      if(advance>=gap) v.v=0
      v.s+=advance
      if(!branch && limit===stop && v.s>=stop) {
        v.s=stop
        v.docked=true
        v.wait=42
      }
      if(v.s>=end(branch)+13) Object.assign(v,reset(branch?7:13))
    }
  }
  function sound(c,channels) {
    for(const branch of [false,true]) {
      const v=branch?c.traffic.bypass:c.traffic.l1
      if(v.s===start) continue
      const p=path(v.s,branch),id=branch?'cour-b':'cour-l'
      const engine={x:p.x+3*Math.cos(p.a),z:p.z+3*Math.sin(p.a),
        vx:v.v*Math.cos(p.a),vz:v.v*Math.sin(p.a)}
      const effort=v.v/4.5,pitch=.95+.69*effort
      channels.push([id,'dieselIdle',.19-.06*effort,pitch,engine],
        [id+'-pull','dieselPull',.31*effort,pitch/1.74,engine])
      if(v.curtain>0 && v.curtain<1 && !v.brake)
        channels.push(['cour-rideau','door',.12,.76,{x:62,z:-40.8}])
    }
  }
  // Geometry uses metres, +X towards the front bumper. On the westbound
  // loading lane the driver's left curtain (local −Z) faces the courtyard.
  function group(parent,name,x=0,y=0,z=0) {
    const node=new THREE.Group()
    node.name=name
    node.position.set(x,y,z)
    parent.add(node)
    return node
  }
  function lens(colour) {
    return new THREE.MeshStandardMaterial({color:colour,emissive:colour,roughness:.24,metalness:.18})
  }
  // Batch repeated structural profiles per rigid part and per material.
  function fittings(parent,build) {
    const pieces=new Map(),tmp=new THREE.Object3D()
    function add(m,x,y,z,w,h,d,pitch=0,roll=0) {
      if(!pieces.has(m)) pieces.set(m,[])
      tmp.position.set(x,y,z)
      tmp.rotation.set(pitch,0,roll)
      tmp.scale.set(w,h,d)
      tmp.updateMatrix()
      pieces.get(m).push(tmp.matrix.clone())
    }
    build(add)
    for(const [m,transforms] of pieces) {
      const row=new THREE.InstancedMesh(cube,material(m),transforms.length)
      transforms.forEach((value,i)=>row.setMatrixAt(i,value))
      row.receiveShadow=true
      parent.add(row)
    }
  }
  function axleSet(parent,axles,directrices=false) {
    const wheels=group(parent,'Train roulant')
    const tire=new THREE.CylinderGeometry(.496,.496,.346,28)
    const hub=new THREE.CylinderGeometry(.288,.288,.354,20)
    const cap=new THREE.CylinderGeometry(.153,.153,.379,14)
    for(const g of [tire,hub,cap]) g.rotateX(pi/2)
    const bolt=new THREE.CylinderGeometry(.031,.031,.042,6).rotateX(pi/2)
    const parts=[tire,hub,cap,bolt].map((geometry,j)=>{
      const m=material([rubber,0x899aa4,steel,0xb7c7cf][j])
      const row=new THREE.InstancedMesh(geometry,m,axles.length*2*(j===3?8:1))
      const front=axles.at(-1),rear=axles[0]
      row.boundingSphere=new THREE.Sphere(new THREE.Vector3((front+rear)/2,.5,0),(front-rear)/2+1.6)
      row.receiveShadow=true
      row.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      wheels.add(row)
      return row
    })
    const tr=new THREE.Object3D(),spoke=new THREE.Matrix4()
    const bolts=Array.from({length:8},(_,i)=>[.202*Math.sin(i*pi/4),.202*Math.cos(i*pi/4)])
    return (s,steering)=>{
      let i=0
      for(const x of axles) for(const side of [-1,1]) {
        tr.position.set(x,.502,side*1.044)
        tr.rotation.set(0,directrices || x>2?-steering:0,-s/.496,'YXZ')
        tr.updateMatrix()
        for(let j=0;j<3;j++) parts[j].setMatrixAt(i,tr.matrix)
        let n=8*i++
        for(const [u,v] of bolts) {
          spoke.makeTranslation(u,v,.181*side)
          parts[3].setMatrixAt(n++,spoke.premultiply(tr.matrix))
        }
      }
      for(const row of parts) row.instanceMatrix.needsUpdate=true
    }
  }
  function lettering(branch) {
    const canvas=document.createElement('canvas'),pen=canvas.getContext('2d')
    canvas.width=1024
    canvas.height=192
    const bg=branch?'#00695e':'#184766'
    const accent=branch?'#b9eddf':'#ffae22'
    pen.fillStyle=bg
    pen.fillRect(0,0,1024,192)
    pen.fillStyle=accent
    pen.fillRect(0,150,1024,8)
    pen.fillRect(0,162,1024,3)
    pen.save()
    pen.transform(1,0,-.27,1,0,0)
    for(let i=0;i<3;i++) pen.fillRect(88+32*i,33,23,97)
    pen.font='900 116px sans-serif'
    pen.fillStyle='#eef7f7'
    pen.fillText('QUAI',190,121)
    pen.fillStyle=accent
    pen.fillText('07',542,121)
    pen.font='700 36px sans-serif'
    pen.fillText('TRANSIT',787,88)
    pen.font='700 21px sans-serif'
    pen.fillStyle='#e7f5f8'
    pen.fillText(branch?'NAVETTE':'LATÉRAL   L1',788,119)
    pen.restore()
    for(let j=0;j<192;j+=2) {
      pen.fillStyle='#06152110'
      pen.fillRect(0,j,1024,1)
    }
    const map=new THREE.CanvasTexture(canvas)
    map.colorSpace=THREE.SRGBColorSpace
    map.anisotropy=4
    return new THREE.MeshStandardMaterial({map,roughness:.73})
  }
  function curtain(parent,m,side) {
    const sheet=group(parent,'Bâche coulissante',1.415,0,side*1.209)
    const folds=32,length=13.33,height=2.15
    const shape=new THREE.PlaneGeometry(length,height,folds*4,6)
    const {position,uv}=shape.attributes
    for(let i=0;i<position.count;i++) {
      const u=uv.getX(i),v=uv.getY(i)
      const ripple=.032*Math.sin(u*2*pi*folds)*(.71+.29*Math.cos(v*2*pi))
      position.setXYZ(i,(u-1)*length,1.854+v*height+.016*Math.cos(u*2*pi*folds),side*ripple)
      if(side<0) uv.setX(i,1-u)
    }
    shape.computeVertexNormals()
    // The inside face is unprinted. Using complementary sides on the same
    // folds also avoids a mirrored logo behind the cargo when L1 opens.
    const vinyl=m.clone()
    vinyl.side=side<0?THREE.BackSide:THREE.FrontSide
    const canvas=part(sheet,0,0,0,vinyl,shape)
    canvas.receiveShadow=true
    const liner=new THREE.MeshStandardMaterial({color:0x78949a,roughness:.88,
      side:side<0?THREE.FrontSide:THREE.BackSide})
    part(sheet,0,0,0,liner,shape).receiveShadow=true
    fittings(sheet,add=>{
      for(let j=0;j<folds;j++) {
        const x=-(j+.5)*length/folds
        add(steel,x,1.984,.035*side,.056,.299,.021)
        add(0xb7c7cf,x,1.969,.049*side,.084,.11,.015)
        add(rubber,x,1.97,.058*side,.052,.045,.009)
        add(0xb7c7cf,x,3.994,.043*side,.059,.079,.014)
      }
    })
    const rail=box(parent,-11.915,2.918,1.217*side,.059,2.23,.113,0xb7c7cf)
    return f=>{
      const k=1-.946*smooth(f)
      sheet.scale.x=k
      vinyl.color.setScalar(.64+.36*k)
      rail.position.x=1.415-length*k
    }
  }
  function shade(parent,x,w) {
    const patch=contactPatch(w,3.45,.78)
    patch.position.set(x,.032,0)
    parent.add(patch)
  }
  function tractor(cab,paint,head=lens(0xfff0c4),flash=lens(0xff8904)) {
    const chrome=0xb7c7cf,black=0x142029,glass=material(0x224658,'glass')
    shade(cab,2,6)
    panelBox(cab,3.221,2.239,0,2.508,2.563,2.51,.166,paint).castShadow=true
    panelBox(cab,3.044,3.568,0,2.223,.56,2.415,.219,paint)
    panelBox(cab,4.456,2.599,0,.077,1.016,2.308,.034,glass)
    panelBox(cab,4.438,1.53,0,.091,.885,1.59,.043,black)
    panelBox(cab,4.348,.759,0,.272,.469,2.525,.08,steel)
    fittings(cab,add=>{
      add(steel,1.387,.719,0,4.15,.347,1.736)
      add(black,0,1.048,0,1.66,.214,1.315)
      for(let i=0;i<5;i++) add(chrome,4.489,1.287+i*.123,0,.015,.025,1.307)
      add(paint,4.505,1.609,0,.025,.181,.22)
      add(chrome,4.488,.632,0,.031,.116,.539)
      for(const side of [-1,1]) {
        const z=1.256*side
        add(glass,3.629,2.598,z,1.334,.943,.027)
        add(black,3.091,2.598,z*1.014,.078,.953,.023)
        add(black,3.017,1.965,z*1.012,.272,.074,.038)
        add(steel,3.684,1.544,z*1.005,1.453,.029,.026)
        add(black,4.19,2.656,z*1.07,.049,.671,.059)
        add(chrome,4.129,2.63,z*1.088,.103,.461,.178)
        add(black,4.107,2.607,z*1.105,.098,.419,.158)
        add(chrome,1.58,.659,side*.995,1.317,.605,.431)
        for(const x of [1.22,1.94]) add(steel,x,.659,side*1.21,.059,.608,.023)
        for(const x of [2.351,2.687]) add(chrome,x,.73,side*1.24,.301,.127,.106)
        add(head,4.48,1.294,side*1.016,.043,.158,.345)
        add(head,4.481,.806,side*.99,.044,.094,.341)
        add(flash,4.489,1.073,side*1.074,.039,.096,.264)
        add(flash,4.091,3.733,side*.983,.208,.119,.149)
        add(black,3.52,1.01,side*1.09,1.33,.115,.309)
        add(black,2.447,2.104,side*1.258,.032,2.013,.018)
        add(chrome,3.329,1.635,side*1.262,1.689,.065,.02)
        add(black,2.221,2.824,side*1.256,.246,.523,.015)
        for(let i=0;i<5;i++) add(steel,2.221,2.638+i*.094,side*1.266,.215,.035,.01)
      }
    })
    const steer=axleSet(cab,[.25,3.544])
    return (distance,steering,clock,braking,dark)=>{
      steer(distance,steering)
      head.emissiveIntensity=dark?4.8:.94
      flash.emissiveIntensity=braking && Math.floor(clock*3)%2===0?4.7:dark?.61:.18
    }
  }
  function vehicle(parent,branch) {
    const root=group(parent,branch?'Navette · contournement':'Semi à rideau · L1')
    const cab=group(root,'Tracteur'),bed=group(root,'Semi-remorque')
    const paint=branch?0x069d92:0xf4a21d,chrome=0xb7c7cf,black=0x142029
    const head=lens(0xfff0c4),tail=lens(0xff2717),flash=lens(0xff8904)
    const steer=tractor(cab,paint,head,flash)
    shade(bed,-5.7,14.4)
    const roll=axleSet(bed,[-9.3,-8,-6.7])
    const fabric=lettering(branch)
    const open=curtain(bed,fabric,-1)
    curtain(bed,fabric,1)
    const roof=box(bed,bedOffset,4.041,0,2*halfLength,.104,2*halfWidth,0xdbe0de)
    const top=ground+pitchHeight,bottom=1.70
    const deck=box(bed,bedOffset,(bottom+top)/2,0,2*halfLength,top-bottom,2*halfWidth,0x728697)
    deck.name='Plateau de chargement'
    deck.receiveShadow=deck.castShadow=true
    fittings(bed,add=>{
      add(steel,-5.25,1.425,0,13.36,.536,1.54)
      add(0x899aa4,1.44,2.99,0,.093,2.19,2.48)
      for(const y of [2.28,3.48]) add(steel,-5.25,y,1.139,13.25,.069,.061)
      for(let i=0;i<=6;i++) add(chrome,1.334-i*2.186,2.936,1.16,.063,2.061,.049)
      for(const side of [-1,1]) {
        const z=side*1.239
        add(steel,-5.25,4.005,z,13.50,.132,.069)
        add(steel,-5.25,1.623,z,13.50,.139,.062)
        add(chrome,-5.25,1.701,z,13.5,.026,.067)
        add(0x91a1ac,-11.942,2.945,.61*side,.109,2.155,1.216)
        add(steel,-12.003,2.945,side*.064,.019,2.168,.05)
        for(const dz of [.231,1.041]) add(chrome,-12.015,2.942,side*dz,.033,2.093,.052)
        for(const y of [2.042,2.95,3.864]) add(steel,-12.013,y,side*1.07,.03,.096,.296)
        add(steel,-11.806,.777,.881*side,.269,1.182,.135)
        add(tail,-11.991,.91,.933*side,.037,.13,.31)
        add(flash,-11.994,.71,.936*side,.043,.091,.295)
        add(flash,-11.914,3.974,1.251*side,.138,.093,.063)
        for(let j=0;j<15;j++) add(j%2?chrome:0xe63426,-11.423+j*.87,1.612,side*1.272,.73,.078,.011)
        for(let j=0;j<6;j++) add(flash,-11.533+j*2.42,1.472,z,.153,.07,.042)
        for(const y of [.51,.812]) add(chrome,-3.194,y,side*1.12,5.201,.124,.12)
        for(const x of [-5.59,-3.194,-.8]) add(steel,x,.94,side*1.082,.074,.918,.094)
        add(black,-9.897,.579,side*1.054,.049,.844,.398)
      }
      add(steel,-11.853,.544,0,.214,.18,2.43)
      add(chrome,-11.988,.543,0,.021,.113,.511)
    })
    return (v,clock,dark)=>{
      root.visible=v.s>start
      if(!root.visible) return
      const p=pose(v.s,branch)
      root.position.set(p.x,0,p.z)
      cab.rotation.y=-p.a
      bed.rotation.y=-p.b
      roll(v.s,0)
      open(v.curtain||0)
      roof.visible=!v.curtain || wide===driverView || walking.active
      const stopping=v.brake || v.docked || v.v<.16
      const indicating=stopping || Math.abs(p.a-p.b)>.16
      steer(v.s,Math.atan(3.29*(path(v.s+.55,branch).a-path(v.s-.55,branch).a)/1.1),clock,indicating,dark)
      tail.emissiveIntensity=stopping?4.8:dark?1.54:.42
    }
  }
  function barrier(parent,x,label) {
    const gate=group(parent,label,x,0,-68.5),arm=group(gate,'Lisse',-5,1.08,0)
    const stop=lens(0xff210b),go=lens(0x39f6a4)
    fittings(gate,add=>{
      for(const s of [-1,1]) {
        const dx=s*5.18
        add(steel,dx,.478,0,.523,.956,.615)
        add(yellow,dx,.984,0,.488,.371,.574)
        add(steel,dx,1.707,0,.119,1.166,.12)
        add(rubber,dx,2.219,0,.482,.838,.336)
        for(const f of [-1,1]) {
          add(stop,dx,2.388,f*.176,.25,.251,.025)
          add(go,dx,2.036,f*.176,.25,.251,.025)
          add(steel,dx,2.598,f*.214,.489,.074,.262)
        }
      }
    })
    fittings(arm,add=>{
      add(0xf5f2e9,4.959,0,0,9.92,.133,.107)
      for(let i=0;i<13;i++) add(0xe53624,.451+i*.751,0,0,.36,.135,.118)
    })
    return f=>{
      arm.rotation.z=pi/2*smooth(f)
      stop.emissiveIntensity=f<1?4.9:0
      go.emissiveIntensity=f===1?4.9:0
    }
  }
  let models
  function init() {
    if(models) return
    const root=group(scene,'Trafic · cour nord')
    models={root,l1:vehicle(root,false),bypass:vehicle(root,true),
      entry:barrier(root,95,'Entrée PL'),exit:barrier(root,27,'Sortie PL')}
    graphics.apply(root)
  }
  function draw(c) {
    if(!models) init()
    models.root.visible=!!c && courVisuel.visible
    if(!models.root.visible) return
    const t=c.traffic
    models.entry(t.entry)
    models.exit(t.exit)
    models.l1(t.l1,t.clock,c.night||c.rain)
    models.bypass(t.bypass,t.clock,c.night||c.rain)
  }
  return {initial,valid,interpolate,step,obstacles,platform,ready,slot,sound,init,draw,sensors,tractor,axleSet,get root(){return models?.root}}
})()
