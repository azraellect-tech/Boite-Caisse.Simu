// Le camion et les caisses n'ont pas d'horloge locale. L'épure partagée
// fixe leurs positions, y compris pendant une pause, une reprise ou en LAN.
const sideVisuals=(()=>{
  const pi=Math.PI,q=pi/2,edges=[-1,1]
  const steel=0x354854,dark=0x192b35,chrome=0xc4d4d7,orange=0xe85824
  const ivory=0xe8eddf,yellow=0xffbd29,red=0xc42825
  const white='#f7f9e9',ink='#143346'
  const mix=(a,b,t)=>a+(b-a)*t
  const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
  const length=i=>importsYard.bays[i].length
  let models,truck
  function group(parent,name,x=0,y=0,z=0) {
    const g=new THREE.Group()
    g.name=name
    g.position.set(x,y,z)
    parent.add(g)
    return g
  }

  // Local +Z points out the doors. The moving assembly includes the floor,
  // both leaves, hinges, locking bars and ISO corners. Its contact shadows
  // stay at ground level and are only visible once the box has landed.
  function container(i,{root,block,lower,post,signAt,hard,wood}) {
    const color=[0x2878a0,0xbb5530,0x338572][i]
    const rib=[0x215b7a,0x923e22,0x256456][i]
    const id='C0'+(i+1),len=length(i),front=len/2,rear=-front
    const box=group(root,'Conteneur '+id)
    const roof=group(box,'Toit '+id)
    const shade=group(root,'Appui '+id,importsYard.bays[i].x,0,importsYard.bays[i].z)
    const leaves=[]
    const n=i===2?4:8,step=len/n
    for(let row=0;row<n;row++) for(let j=0;j<6;j++)
      block(box,(j-2.5)*.405,.012,rear+(row+.5)*step,.405,.012,step,
        (row+j)%3===0?0xab855d:0xa27b55,wood)
    block(box,0,.019,front-.07,2.33,.012,.17,chrome,hard)
    block(roof,0,2.82,0,2.438,.102,len,color)
    for(let z=rear+.27;z<front-.17;z+=.44)
      block(roof,0,2.872,z,2.15,.019,.14,rib)
    block(box,0,1.414,rear+.04,2.44,2.79,.08,color)
    for(let dx=-.95;dx<1.10;dx+=.264)
      block(box,dx,1.44,rear+.04,.099,2.53,.1,rib)
    block(roof,0,2.747,front-.04,2.44,.154,.096,rib)
    signAt(box,id+'   /   '+(i===2?'20′':'40′'),0,1.75,rear+.10,1.73,.41)
    signAt(roof,id,0,2.743,front+.012,.66,.142)
    signAt(box,'QTRU   0700'+(i+1),0,1.84,rear-.025,1.67,.37,pi)
    for(const s of edges) {
      const x=s*1.18
      block(box,x,.146,0,.08,.28,len,rib)
      block(box,x,1.51,0,.06,2.6,len,color)
      block(box,x,2.78,0,.087,.16,len,rib)
      for(let j=.24;j<len-.1;j+=.31) block(box,x,1.45,front-j,.084,2.47,.102,rib)
      for(const z of [rear+.053,front-.05]) {
        block(box,x,1.49,z,.08,2.72,.101,rib)
        for(const y of [.114,2.785]) {
          block(box,x,y,z,.098,.159,.112,chrome,hard)
          block(box,x+s*.05,y,z,.009,.045,.055,dark,hard)
        }
      }
      signAt(box,'QUAI  07',x+s*.05,1.65,0,3.71,.89,s*q,white,
        ['#256688','#9e4727','#286a5c'][i])
      for(const y of [.5,1.28,2.1]) post(box,s*1.216,y,front+.024,.039,.266,chrome)
      const door=group(box,id+' · vantail '+(s<0?'gauche':'droit'))
      const bars=[]
      block(door,0,.145,0,1.177,.26,.09,rib)
      block(door,0,1.457,0,1.177,2.404,.068,color)
      for(const sign of edges) {
        for(const y of [.306,2.56]) block(door,0,y,.041*sign,1.173,.138,.016,rib)
        for(const k of edges) block(door,k*.55,1.44,.043*sign,.072,2.21,.018,rib)
        for(const y of [.58,1.18,1.82,2.36]) block(door,0,y,.04*sign,.95,.087,.012,rib)
      }
      for(const y of [.5,1.28,2.1]) block(door,s*.505,y,.047,.221,.095,.029,steel,hard)
      block(door,-s*.582,1.371,.044,.014,2.56,.022,dark,hard)
      for(const dx of [-.354,.354]) {
        const bar=group(door,'Tringle',dx,0,.097)
        bars.push(bar)
        post(bar,0,1.364,0,.021,2.58,chrome)
        for(const y of [.36,1.12,2.34]) {
          block(door,dx,y,.076,.087,.086,.055,steel,hard)
          block(door,dx,y,.115,.069,.061,.042,chrome,hard)
        }
        for(const y of [.104,2.608]) block(bar,-s*.039,y,0,.109,.063,.071,chrome,hard)
        block(bar,-s*.099,.941,.015,.216,.052,.041,chrome,hard)
        block(bar,-s*.183,.941,.015,.078,.065,.06,yellow)
        block(door,dx-s*.161,.91,.08,.06,.048,.077,steel,hard)
      }
      signAt(door,id,0,1.95,-.058,.59,.22,pi)
      signAt(door,s<0?'QTRU  07':i===2?'20′  HC':'40′  HC',0,1.95,.058,.58,.21)
      block(door,0,2.52,.053,.29,.113,.015,yellow)
      lower(shade,x,0,.75,len*1.1)
      leaves.push({door,bars})
    }
    lower(shade,0,rear,3.6,1.34)
    return {box,roof,shade,leaves,draw(p,perspective,driver) {
      box.visible=!!p
      const landed=!!p && p.y<.001
      shade.visible=landed
      if(!p) return false
      box.position.set(p.x,p.y,p.z)
      box.rotation.y=q-p.a
      // Cut away just the roof overhead, leaving the neighbouring loads intact.
      const above=walking.active && !driver.first && walking.camera.position.y>2.58
      const near=Math.abs(p.x-driver.x)<1.50 && Math.abs(driver.z-p.z)<front+1.30
      roof.visible=!landed || !p.doors.some(Boolean) || (perspective && !(above && near))
      for(let k=0;k<2;k++) {
        const {door,bars}=leaves[k]
        const d=importsYard.door(i,k,p.doors[k],p.wide)
        door.position.set(d.x-shade.position.x,0,d.z-shade.position.z)
        door.rotation.y=-d.a
        for(const bar of bars) bar.rotation.y=edges[k]*p.locks[k]*1.36
      }
      return landed
    }}
  }

  // Two buffers for the whole hydraulic system. Keep their geometry,
  // matrices and material slots when changing between 20 and 40 feet.
  function joints(parent,geometry,m,capacity) {
    const mesh=new THREE.InstancedMesh(geometry,m,capacity)
    mesh.name='Bras et stabilisateurs'
    mesh.castShadow=mesh.receiveShadow=true
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(-5.70,2,-1.7),9.2)
    parent.add(mesh)
    const temp=new THREE.Object3D(),color=new THREE.Color()
    const up=new THREE.Vector3(0,1,0),dir=new THREE.Vector3()
    let last=0,count=0
    function add(c,x,y,z,w,h,d,turn=0) {
      temp.position.set(x,y,z)
      temp.scale.set(w,h,d)
      if(turn===null) temp.quaternion.setFromUnitVectors(up,dir)
      else temp.rotation.set(0,0,turn)
      temp.updateMatrix()
      mesh.setMatrixAt(count,temp.matrix)
      mesh.setColorAt(count++,color.setHex(c))
    }
    function bar(c,x,y,z,u,v,w,thick,depth=thick) {
      dir.set(u-x,v-y,w-z)
      const len=dir.length()
      if(len<.0001) return
      dir.multiplyScalar(1/len)
      add(c,(x+u)/2,(y+v)/2,(z+w)/2,thick,len,depth,null)
    }
    function commit() {
      if(count>capacity) throw Error('Capacité hydraulique dépassée')
      mesh.count=count
      if(last!==count) mesh.instanceColor.needsUpdate=true
      last=count
      mesh.instanceMatrix.needsUpdate=true
      count=0
    }
    return {add,bar,commit}
  }
  function cranes(bed,{tube,shell,hard}) {
    const boxes=joints(bed,cube,shell,80),pipes=joints(bed,tube,hard,120)
    function stabiliser(x,side,t) {
      const reach=ease(t/.7)
      const z=side*(.90+(side===1?.35:3.70)*reach)
      // Les appuis se rangent au-dessus du train roulant. Le vérin du
      // portique avant de 40 pieds est décalé côté cabine pour éviter la roue.
      const forward=x>0
      if(forward) x+=.112
      const height=mix(1.09,.063,ease((t-.70)/.30))
      // Three telescopic sections remain nested even at full extension.
      for(let k=0;k<3;k++) {
        const h=.225-k*.042
        const tip=mix(.90*side,z,(k+1)/3),base=tip-1.43*side
        boxes.add(k?steel:yellow,x,1.336,(base+tip)/2,h+.033,h,1.53)
      }
      boxes.add(yellow,x,1.329,z,.31,.31,.42)
      const joint=mix(height+.08,1.37,.54)
      pipes.add(orange,x,(1.37+joint)/2,z,.123,1.37-joint,.123)
      pipes.add(chrome,x,(height+joint)/2,z,.085,joint-height,.085)
      if(forward) {
        boxes.add(dark,x,height,z,.42,.124,.70)
        boxes.add(yellow,x,height+.068,z,.37,.056,.55)
      } else {
        pipes.add(dark,x,height,z,.35,.124,.35)
        pipes.add(yellow,x,height+.068,z,.249,.049,.249)
      }
    }
    // Local -Z is the unloading side. Both cranes follow the centres of
    // the end faces. Hinge, ram and hook positions share the same anchors.
    function arm(x,s,t,dz,y) {
      const deploy=ease((t-.32)/.49),sling=ease((t-.81)/.19)
      const pz=-.85,py=1.60
      const tz=mix(-.51,dz,deploy),ty=mix(1.81,y+3.68,deploy)
      const l=2.65
      // Keep the main boom rigid. Its knuckle turns continuously from
      // stowed to deployed. A sliding jib absorbs the remaining length.
      const norm=Math.hypot(dz-pz,y+3.68-py)
      const alpha=Math.atan2(y+3.68-py,dz-pz)
      const tilt=Math.acos(Math.min(1,(l*l+norm*norm-2.26**2)/(2*l*norm)))
      const angle=mix(.847,alpha-tilt,deploy)
      const ey=py+l*Math.sin(angle),ez=pz+l*Math.cos(angle)
      boxes.add(orange,x,1.424,0,.69,.25,2.49)
      for(const side of edges) {
        const face=x+side*.176
        pipes.add(steel,face,py,pz,.19,.12,.19,q)
        pipes.add(chrome,face+side*.05,py,pz,.099,.098,.099,q)
        pipes.add(steel,face,ey,ez,.177,.12,.177,q)
        pipes.add(chrome,face+side*.046,ey,ez,.093,.092,.093,q)
      }
      boxes.bar(orange,x,py,pz,x,ey,ez,.32,.38)
      const midY=mix(ey,ty,.65),midZ=mix(ez,tz,.65)
      boxes.bar(yellow,x,ey,ez,x,midY,midZ,.29,.32)
      boxes.bar(steel,x,midY,midZ,x,ty,tz,.213,.226)
      const ramX=x+s*.216
      const upperY=mix(py,ey,.72),upperZ=mix(pz,ez,.72)
      pipes.bar(steel,ramX,1.53,.91,ramX,mix(1.53,upperY,.62),mix(.91,upperZ,.62),.101)
      pipes.bar(chrome,ramX,1.53,.91,ramX,upperY,upperZ,.058)
      pipes.bar(steel,ramX,mix(py,ey,.68),mix(pz,ez,.68),ramX,midY,midZ,.075)
      pipes.bar(chrome,ramX,midY,midZ,ramX,mix(ey,ty,.85),mix(ez,tz,.85),.045)
      pipes.add(dark,x,ty,tz,.133,.409,.133,q)
      pipes.add(chrome,x,ty,tz,.075,.447,.075,q)
      // Twin slings run outside the end walls to the bottom corner castings.
      for(const side of edges) {
        const hook=x-s*(.10+.43*sling)
        const hy=mix(ty-.175,y+.136,sling)
        const hz=mix(tz+side*.121,dz+side*1.18,sling)
        pipes.bar(steel,x-s*.11,ty,tz,hook,hy,hz,.022)
        pipes.add(yellow,hook,hy,hz,.059,.119,.059,q)
      }
    }
    let item=-1,a=-1,b=-1
    return (i,pads,transfer)=>{
      if(item===i && a===pads && b===transfer) return
      item=i;a=pads;b=transfer
      const dz=-3.20*ease((transfer-.18)/.57)
      const y=1.26+.5*ease(transfer/.18)-1.76*ease((transfer-.75)/.25)
      for(const s of edges) {
        const x=-5.70+s*(length(i)/2+.50)
        for(const side of edges) stabiliser(x,side,pads)
        arm(x,s,pads,dz,y)
      }
      boxes.commit()
      pipes.commit()
    }
  }
  function loader(env) {
    const {root,block,lower,hard,signAt}=env
    const model=group(root,'Side Loader'),cab=group(model,'Tracteur'),bed=group(model,'Remorque latérale')
    const steer=trafic.tractor(cab,0xd95623)
    // Le portique arrière du format court coulisse entre les essieux
    // à -10,32 et -8 m. Aucune roue sous les quatre patins.
    const roll=trafic.axleSet(bed,[-10.32,-8,-6.68],true)
    const crane=cranes(bed,env)
    crane(0,0,0)
    const light=c=>new THREE.MeshStandardMaterial({color:c,emissive:c,roughness:.27,metalness:.15})
    const amber=light(0xff9307),brake=light(0xff2717),reverse=light(0xfff6d2)
    lower(bed,-5.7,0,15.4,3.54,.8,.034)
    block(bed,-5.70,.985,0,14.4,.389,1.58,steel,hard)
    block(bed,-5.7,1.21,0,14.4,.10,2.50,dark,hard)
    for(const s of edges) {
      const rail=s*1.232
      block(bed,-5.7,1.137,rail,14.4,.24,.079,orange)
      for(let j=0;j<20;j++) block(bed,-12.52+j*.718,1.137,rail+s*.043,.624,.058,.013,j%2?ivory:red)
      for(let j=0;j<6;j++) block(bed,-12.56+j*2.636,1.043,rail+s*.044,.16,.067,.013,ivory,amber)
      block(bed,-4.19,.713,s*1.10,2.84,.584,.131,dark,hard)
      block(bed,-4.19,.713,s*1.174,2.72,.462,.056,orange)
      for(let j=0;j<3;j++) {
        const x=-5.06+.87*j
        block(bed,x,.713,s*1.214,.829,.42,.04,steel,hard)
        block(bed,x,.743,s*1.245,.19,.037,.018,chrome,hard)
      }
      for(const x of [-11.00,-5.95]) block(bed,x,.599,s*1.011,.092,.843,.459,dark)
      block(bed,-11.494,.796,s*1.14,1.017,.392,.183,steel,hard)
      signAt(bed,'SIDE  /  07',-11.494,.796,s*1.243,.973,.239,s<0?pi:0,white)
      block(bed,-12.78,.601,s*.805,.195,.623,.137,steel,hard)
      block(bed,-12.823,.883,s*.958,.114,.21,.53,dark)
      block(bed,-12.884,.889,s*1.14,.026,.13,.099,ivory,amber)
      block(bed,-12.884,.889,s*.79,.026,.13,.13,ivory,reverse)
      block(bed,-12.884,.889,s*.959,.026,.13,.16,ivory,brake)
      block(cab,3.20,3.875,s*.782,.324,.099,.232,dark,hard)
      block(cab,3.20,3.981,s*.782,.276,.139,.187,ivory,amber)
      signAt(cab,'SIDE  /  07',3.422,1.86,s*1.281,1.047,.203,s<0?pi:0,white,'#8c3317')
    }
    block(bed,-12.79,.402,0,.149,.153,2.42,chrome,hard)
    for(let i=0;i<7;i++) block(bed,-12.868,.402,-1.03+.34*i,.018,.137,.14,red)
    signAt(bed,'TR   07',-12.879,.811,0,.714,.16,-q,ink,white)
    // The operator sees both rear work lights before the legs extend.
    const lamps=group(bed,'Balisage')
    for(const s of edges) {
      block(lamps,-12.55,1.348,s*.99,.259,.166,.228,ivory,amber)
      block(lamps,-12.55,1.357,s*.99,.126,.112,.241,ivory,reverse)
    }
    return {model,draw(p,c) {
      model.visible=!!p && p.visible!==false
      if(!model.visible) return
      model.position.set(p.x,0,p.z)
      cab.rotation.y=-p.a
      bed.rotation.y=-p.b
      const clock=c.traffic.clock,night=c.night||c.rain
      const stopped=p.v<.1 || p.brake || p.blocked
      const blink=Math.floor(clock*3)%2===0
      steer(p.distance,p.steering,clock,stopped || p.reverse,night)
      roll(p.distance,p.rearSteering)
      brake.emissiveIntensity=stopped?3.9:night?1.8:.15
      reverse.emissiveIntensity=p.reverse || p.pads>0?2.7:0
      amber.emissiveIntensity=blink?4.1:.04
      crane(p.i,p.pads,p.transfer)
    }}
  }
  function init(env) {
    if(models) return
    models=[0,1,2].map(i=>container(i,env))
    truck=loader(env)
    graphics.apply(truck.model)
  }
  function draw(c,perspective,driver,mask) {
    const v=importsYard.scene(c)
    truck.draw(v.truck,c)
    for(let i=0;i<3;i++) {
      const p=v.boxes[i]
      const hidden=p && p.y>0 && v.truck?.visible===false && v.truck.i===i
      mask.setComponent(i,Number(models[i].draw(hidden?null:p,perspective,driver)))
    }
  }
  // Warm up even when the new company starts with three empty markings.
  function previewNodes() {
    return [truck.model,...models.flatMap(m=>[m.box,m.roof,m.shade])]
  }
  return {init,draw,previewNodes}
})()
