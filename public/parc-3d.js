// Parc de manutention. Toutes les cotes sont en mètres, X vers les fourches.
// Les variantes suivent les articulations physiques du chariot d'origine.
// Leur racine reste hors du véhicule que duplique le partenaire LAN.
function createFleetVisuals() {
  const V=THREE.Vector3,pi=Math.PI,S=[-1,1]
  const steel=0x465b68,dark=0x182833,black=0x10191e,rubber=0x252d34,chrome=0xc4d2d5
  const frost=0xe5eeed,amber=0xffbc22,red=0xe63c2b,cyan=0x36e7cf,white=0xffffff
  const models={
    base:[0xffaf1b,'E25','ÉLECTRIQUE'],
    elec:[0x04b8ab,'T18','TRANSPALETTE'],
    gerbeur:[0xef4541,'G16','GERBEUR'],
    retract:[0x177fd2,'R20','RÉTRACTABLE'],
    diesel:[0xf37b23,'D50','DIESEL'],
    pince:[0x9854d6,'P24','PINCES'],
    tracteur:[0xc8d849,'TR7','TRACTION']
  }
  const names=Object.keys(models)
  const paint=0,metal=1,tire=2,warning=3,grate=4,tread=5,vent=6,cloth=7
  const emblem=8,lens=15,parking=16,plate=23,reflective=24,canvas=25,livery=26,mass=27
  const shapes=new Map(),finishes=new Map()
  let maps
  // Small print, ribbed treads and paint share the same atlas. A matching
  // roughness/metalness sheet keeps the rubber matte beside polished steel.
  function atlas() {
    const sheets=Array.from({length:3},()=>{
      const c=document.createElement('canvas')
      c.width=c.height=1024
      return c.getContext('2d')
    })
    let seed=7625
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const [ink,orm,grain]=sheets
    function fill(ctx,color,x=0,y=0,w=256,h=128) {
      ctx.fillStyle=color
      ctx.fillRect(x,y,w,h)
    }
    function text(label,size,x,y,color,width=228) {
      ink.fillStyle=color
      ink.font='900 '+size+'px system-ui'
      ink.textAlign='center'
      ink.textBaseline='middle'
      ink.fillText(label,x,y,width)
    }
    for(let k=0;k<32;k++) {
      for(const ctx of sheets) {
        ctx.save()
        ctx.translate(256*(k%4),128*Math.floor(k/4))
        ctx.beginPath()
        ctx.rect(0,0,256,128)
        ctx.clip()
      }
      const rigid=k===metal,soft=[tire,tread,cloth,canvas].includes(k)
      fill(ink,'#fff')
      fill(orm,rigid?'#ff60c9':soft?'#ffda0a':k===lens?'#ff3516':'#ff7935')
      fill(grain,'#888')
      if(k===warning) {
        fill(ink,'#ffb719')
        for(let x=-100;x<300;x+=64) {
          ink.fillStyle='#192832'
          ink.beginPath()
          ink.moveTo(x,0);ink.lineTo(x+32,0);ink.lineTo(x+96,128);ink.lineTo(x+64,128);ink.fill()
        }
      } else if(k===grate || k===tread) {
        for(const [ctx,col] of [[ink,'#80878b'],[grain,'#151616']]) {
          ctx.strokeStyle=col
          ctx.lineWidth=k===tread?4:3
          for(let x=-20;x<280;x+=17) {
            ctx.beginPath()
            if(k===tread) {
              ctx.moveTo(x,0);ctx.lineTo(x+9,56);ctx.lineTo(x+9,72);ctx.lineTo(x,128)
            } else for(let j=0;j<12;j++) {
              const u=x+(j%2)*8,y=j*11
              ctx.moveTo(u,y);ctx.lineTo(u+6,y+(j%2?7:-7))
            }
            ctx.stroke()
          }
        }
      } else if(k===vent) {
        fill(ink,'#314450')
        for(let y=8;y<124;y+=14) {
          fill(ink,'#101d24',5,y,246,8)
          fill(ink,'#72808a',5,y,246,2)
          fill(grain,'#222',5,y,246,9)
        }
      } else if(k>=emblem && k<lens) {
        const [color,code,kind]=models[names[k-emblem]]
        fill(ink,'#102733')
        fill(ink,'#'+color.toString(16).padStart(6,'0'),8,9,11,110)
        text(code,75,136,54,'#ffffff')
        text(kind,20,136,103,'#bfdae2')
      } else if(k>=parking && k<plate) {
        fill(ink,'#38555f')
        text('PARC   /   07',29,128,34,'#afc6c6')
        text(models[names[k-parking]][1],64,128,86,'#fff2c2')
      } else if(k===plate) {
        fill(ink,'#173140')
        text('QUAI',41,128,35,'#deeff5')
        text('07',77,128,86,'#ffb625')
      } else if(k===reflective) {
        for(let x=0;x<256;x+=64) fill(ink,'#e7452a',x,0,32,128)
      } else if(k===livery) {
        fill(ink,'#143543')
        text('QUAI 07',48,128,45,'#f5f6ef')
        fill(ink,'#ffb626',28,73,200,7)
        text('LOGISTIQUE',22,128,101,'#b3d2d7')
      } else if(k===mass) {
        fill(ink,'#ebf3ee')
        text('MASSE CHARGÉE',23,128,34,'#1b3746')
        text('1 900 kg',49,128,84,'#142933')
      } else if(k===canvas) {
        for(let i=0;i<256;i++) {
          const value=Math.round(233+9*Math.sin(i*.18)+6*Math.sin(i*.43))
          fill(ink,'rgb('+[value,value,value]+')',i,0,1,128)
          fill(grain,'rgb('+[value,value,value]+')',i,0,1,128)
        }
      }
      if(k!==lens) for(let j=0;j<3600;j++) {
        const x=random()*256,y=random()*128
        fill(grain,random()>.5?'#939393':'#767676',x,y,1,1)
        if(soft || rigid) fill(ink,'rgba(0,0,0,.065)',x,y,rigid?6:1,1)
      }
      for(const ctx of sheets) ctx.restore()
    }
    return sheets.map(({canvas},i)=>{
      const texture=new THREE.CanvasTexture(canvas)
      if(!i) texture.colorSpace=THREE.SRGBColorSpace
      texture.anisotropy=4
      return texture
    })
  }
  function finish(type) {
    if(finishes.has(type)) return finishes.get(type)
    const [map,properties,bumpMap]=maps??=atlas()
    const preset={map,vertexColors:true}
    const m=type.startsWith('classic')?new THREE.MeshPhongMaterial({...preset,shininess:27,specular:0x303a3e}):
      new THREE.MeshStandardMaterial({...preset,metalness:1,roughness:1,roughnessMap:properties,
        metalnessMap:properties,bumpMap,bumpScale:.0018})
    finishes.set(type,m)
    return m
  }
  // Bake each rigid subassembly once. Wheels, the sliding mast, fork carrier
  // and jaws have their own pivots. A parked model shares the same buffers.
  function geometry(key,build) {
    if(shapes.has(key)) return shapes.get(key)
    const points=[],normals=[],uv=[],colors=[],faces=[]
    const color=new THREE.Color(),a=new V(),n=new V()
    function add(shape,c,x,y,z,tile) {
      const first=points.length/3,attr=shape.attributes
      color.setHex(c)
      for(let i=0;i<attr.position.count;i++) {
        a.fromBufferAttribute(attr.position,i)
        n.fromBufferAttribute(attr.normal,i)
        points.push(a.x+x,a.y+y,a.z+z)
        normals.push(n.x,n.y,n.z)
        colors.push(color.r,color.g,color.b)
        uv.push(((tile%4)*256+4+248*attr.uv.getX(i))/1024,
          1-(Math.floor(tile/4)*128+124-120*attr.uv.getY(i))/1024)
      }
      for(const i of shape.index.array) faces.push(first+i)
    }
    function box(c,x,y,z,w,h,d,r=0,tile=paint,angle=0) {
      const steps=r?3:1,g=new THREE.BoxGeometry(w,h,d,steps,steps,steps)
      if(r) {
        const {position,normal}=g.attributes
        r=Math.min(r,w*.47,h*.47,d*.47)
        const hi=new V(w/2-r,h/2-r,d/2-r),lo=hi.clone().negate()
        for(let i=0;i<position.count;i++) {
          a.fromBufferAttribute(position,i)
          for(const k of ['x','y','z']) if(Math.abs(a[k])<hi[k]+r/2) a[k]=Math.sign(a[k])*hi[k]
          n.copy(a).clamp(lo,hi)
          a.sub(n).normalize()
          normal.setXYZ(i,a.x,a.y,a.z)
          a.multiplyScalar(r).add(n)
          position.setXYZ(i,a.x,a.y,a.z)
        }
      }
      if(angle) g.rotateZ(angle)
      add(g,c,x,y,z,tile)
    }
    function round(c,x,y,z,r,d,axis='z',tile=metal,segments=16) {
      const g=new THREE.CylinderGeometry(r,r,d,segments)
      if(axis==='z') g.rotateX(pi/2)
      if(axis==='x') g.rotateZ(-pi/2)
      add(g,c,x,y,z,tile)
    }
    function bar(c,x,y,z,u,v,w,r,tile=paint,segments=10) {
      const dir=new V(u-x,v-y,w-z),g=new THREE.CylinderGeometry(r,r,dir.length(),segments)
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),dir.normalize()))
      add(g,c,(x+u)/2,(y+v)/2,(z+w)/2,tile)
    }
    function decal(tile,x,y,z,w,h,angle=0,c=white) {
      const g=new THREE.PlaneGeometry(w,h)
      if(angle==='top') g.rotateX(-pi/2)
      else if(angle) g.rotateY(angle)
      add(g,c,x,y,z,tile)
    }
    build({box,round,bar,decal,add})
    const g=new THREE.BufferGeometry()
    for(const [name,list,size] of [['position',points,3],['normal',normals,3],['uv',uv,2],['color',colors,3]])
      g.setAttribute(name,new THREE.Float32BufferAttribute(list,size))
    g.setIndex(faces)
    g.computeBoundingSphere()
    shapes.set(key,g)
    return g
  }
  function group(parent,x=0,y=0,z=0) {
    const g=new THREE.Group()
    g.position.set(x,y,z)
    parent.add(g)
    return g
  }
  function part(parent,key,build) {
    const m=new THREE.Mesh(geometry(key,build),finish('pbr'))
    m.name=key
    m.castShadow=m.receiveShadow=true
    parent.add(m)
    return m
  }
  // The driving point, mast pivot, eye and hands keep their world calibration.
  // Build the frame from its front face back towards the counterweight, just
  // like shapes(). Scaling the whole truck would also scale the fork pockets.
  function chassis(id,p,running) {
    const {box,round,bar,decal}=p
    const [color]=models[id],label=emblem+names.indexOf(id)
    const {rear,half,axle,step,compact,big,bumper}=running
    const tug=id==='tracteur',reach=id==='retract'
    const height=big?1.245:compact?1.076:1.15
    const edge=tug?frost:color
    // Floor, battery trays and side steps. Even the shortest T18 has a seat
    // at x = -0.325, with a slim backrest above its shortened rear axle.
    const short=id==='elec',back=short?-.538:-.577
    // Drop the footwell between the battery pedestal and the dash. The
    // tread is at 520 mm, with space for the heels under the seat edge.
    const floor=rear+.065,seatFront=-.112
    box(dark,(floor+.956)/2,.326,0,.956-floor,.308,half*1.03,.058)
    box(steel,(floor+.968)/2,.463,0,.968-floor,.084,half*1.67,.031,metal)
    box(black,.091,cabFit.floor-.011,0,.44,.022,half*1.57,.009,grate)
    box(dark,(floor+seatFront)/2,.644,0,seatFront-floor,.354,.608,.041)
    box(rubber,-.325,.854,0,.445,.13,.61,.056,cloth)
    box(rubber,back,1.119,0,short?.075:.136,.628,.602,.062,cloth,short?0:.096)
    box(black,back-(short?0:.038),1.443,0,short?.078:.107,.174,.391,.046,tire)
    for(const s of S) {
      box(dark,-.336,.871,s*.289,.39,.151,.064,.03,tire)
      box(dark,-.33,1.008,s*.312,.374,.076,.061,.025,tire)
      bar(steel,-.504,.835,s*.314,-.485,1.017,s*.314,.025,metal)
      box(steel,step,.311,s*(half-.142),compact?.281:.46,.075,.284,.024,metal)
      box(black,step,.355,s*(half-.105),compact?.259:.432,.019,.157,0,grate)
      // Laisser le passage des chaussures entre le bloc batterie et
      // le capot. Le dessus de la grille sert d'appui intermédiaire.
      box(edge,step,.473,s*(half-.145),compact?.281:.455,.165,.234,.024)
      decal(vent,step,.473,s*(half-.026),compact?.209:.356,.106,s<0?pi:0)
      box(black,step,.564,s*(half-.145),compact?.246:.408,.018,.213,.007,grate)
    }
    const slab=half-(compact?.049:.072)
    const top=compact?.617:big?.781:.72
    const face=rear+.049,front=compact?.027:-.547
    const span=front-face,centre=(front+face)/2
    // The compact trucks retain full-length side pods for the charge port.
    // Only the centre stack ends behind the driver's heels.
    const end=compact?seatFront:front
    box(color,(end+face)/2,compact?.698:(height+top)/2,0,end-face,compact?.149:height-top,compact?.72:slab*2,.062)
    box(rubber,bumper.x,bumper.y,0,bumper.depth,.174,slab*2+.01,.038,tire)
    box(steel,(end+face)/2,(top+.482)/2,0,end-face,top-.462,2*slab,.034)
    for(const s of S) {
      if(compact) {
        box(color,centre,.557,s*(half-.101),span,.242,.168,.044)
        box(dark,centre,.474,s*(half-.057),span,.068,.099,.028)
        box(frost,centre,.547,s*(half-.016),span-.12,.033,.009)
        // The socket on the left is mounted on the outside of the battery
        // housing, at the same offset that recharge.port() uses for the lead.
        box(color,centre,.856,s*(slab+.34)/2,span,.44,slab-.34,.041)
      }
      const labelW=Math.min(.474,span-.071)
      if(s>0 || big || tug) decal(label,centre,big && s<0?1.005:.931,s*(slab+.002),labelW,.19,s<0?pi:0)
      const side=s*(slab-.123)
      box(dark,face-.006,height-.158,side,.058,.137,.197,.025)
      box(red,face-.04,height-.136,side,.018,.064,.148,.007,lens)
      box(amber,face-.04,height-.195,side,.018,.034,.148,.006,lens)
      box(frost,face-.009,top+.018,s*slab*.56,.012,.021,slab*.63,0,reflective)
      if(!compact) for(const ax of [axle,.66]) {
        if(reach && ax>0) continue
        const y=big?.78:tug?.65:reach?.63:.706
        const w=big?.81:reach?.715:.778
        box(dark,ax,y,s*(half-.176),w,.092,.352,.036,tire)
        box(edge,ax,y+.052,s*(half-.144),w-.043,.045,.244,.017)
      }
    }
    if(!tug) decal(vent,face-.002,compact?.677:(height+top)/2,0,.517,compact?.094:height-top-.124,-pi/2)
    if(compact) {
      // Low ride-on power unit, visible isolator and open access rails.
      box(color,.609,.66,0,.656,.445,half*1.78,.074)
      box(dark,.609,.875,0,.641,.084,half*1.71,.038)
      box(steel,.61,.934,0,.448,.062,.77,.024)
      box(black,.619,.976,0,.317,.029,.637,.011,grate)
      // The socket stays bolted to the power unit. Only the handlebar
      // above the bearing turns, even at full steering lock.
      const {x,y,z}=cabFit.tiller
      box(rubber,.359,.914,z,.128,.071,.165,.021,tire)
      bar(dark,.365,.903,z,x,y,z,.044)
      round(steel,x,y,z,.055,.05,'y',metal)
      round(red,.493,.959,-.396,.036,.051,'y',lens)
      round(amber,.493,.932,-.396,.05,.024,'y')
      for(const s of S) {
        const rail=s*(half-.047)
        box(color,.569,.752,rail,.541,.281,.079,.031)
        decal(vent,.568,.754,rail+s*.042,.392,.162,s<0?pi:0)
        box(black,.31,.786,rail,.062,.181,.091,.022,tire)
        bar(color,.009,.796,rail,.013,1.12,rail,.031)
        bar(color,.013,1.12,rail,face+.14,1.12,rail,.031)
        bar(color,face+.14,1.12,rail,face+.057,1.038,rail,.031)
        bar(dark,.014,1.12,rail,face+.172,1.12,rail,.035,tire)
      }
      // A cranked pole keeps the live beacon at its original mount.
      const pole=Math.max(face+.084,-.59)
      round(color,pole,1.233,.398,.046,.386,'y')
      bar(dark,pole,1.392,.398,-.59,1.597,.44,.03)
      round(dark,-.59,1.847,.44,.03,.533,'y')
      if(id==='gerbeur') {
        box(dark,.794,1.016,0,.088,.159,.959,.016)
        decal(warning,.748,1.029,0,.899,.079,-pi/2)
        for(const s of S) bar(steel,.794,1.079,s*.318,.794,1.499,s*.318,.018)
      }
    } else {
      box(steel,.546,.592,0,.488,.244,.61,.032,metal)
      box(edge,.437,.844,0,.386,.272,1.095,.041)
      box(dark,.43,.981,0,.394,.037,1.092,.014)
      box(rubber,.561,.937,cabFit.wheel.z,.228,.164,.206,.032,tire)
      box(rubber,.25,.861,0,.055,.073,1.04,.024,tire)
      for(const s of S) {
        const z=s*(big?.569:reach?.51:.529)
        bar(dark,-.704,1.027,z,-.661,2.0,z,big?.059:.047)
        bar(dark,.557,.946,z,reach?.409:.623,2.0,z,big?.051:.042)
        bar(edge,.531,.965,z,reach?.396:.6,1.98,z,.025)
        box(edge,-.688,1.508,z,.098,.738,.097,.012,paint,-.044)
        box(dark,-.699,1.825,z,.121,.113,.113,.017)
        box(dark,.63,1.901,s*.437,.126,.112,.212,.018)
        box(white,.7,1.901,s*.437,.018,.075,.179,.008,lens)
        box(edge,-.016,1.995,s*(reach?.57:.574),1.55,.14,.12,.031)
      }
      if(big || tug || id==='base') {
        box(edge,0,2.022,0,1.566,.124,big?1.398:1.255,.051)
        for(let i=-2;i<=2;i++) box(steel,-.029,2.09,.183*i,1.039,.02,.061,.008,metal)
      } else {
        for(let i=-2;i<=2;i++) box(steel,.276*i,2.001,0,.084,.093,1.103,.022)
        box(edge,.721,2,0,.138,.14,1.161,.025)
        box(edge,-.663,2,0,.238,.14,1.161,.026)
        if(reach) for(const s of S) {
          bar(steel,-.703,1.582,s*.546,-.472,1.987,s*.546,.052)
          bar(steel,.103,1.98,s*.546,.425,1.732,s*.546,.039)
        }
      }
      if(big) {
        // On the D50 the engine extends behind the protective cab.
        box(dark,-1.49,1.245,0,.364,.038,1.012,.013,grate)
        for(let i=0;i<5;i++) box(steel,-1.63+i*.068,1.272,0,.036,.027,.91,.008,metal)
        // Exhaust stack with slotted heat shield, rain cap and silencer.
        round(steel,-.984,1.388,.47,.093,.494,'y')
        round(dark,-.984,1.782,.47,.058,1.083,'y')
        for(let j=0;j<7;j++) round(chrome,-.984,1.23+j*.058,.47,.094,.033,'y')
        bar(black,-.984,2.274,.47,-1.146,2.323,.47,.058,tire)
        bar(steel,-.71,1.769,.471,-.984,1.769,.47,.029)
        round(black,-.922,1.304,-.433,.103,.155,'y',tire)
        round(steel,-.922,1.4,-.433,.124,.05,'y')
        for(let i=-3;i<=3;i++) box(black,-1.041,1.248,.078*i,.293,.016,.041,.005)
        decal(warning,face-.005,.855,0,.91,.057,-pi/2)
      }
      if(tug) {
        box(frost,.772,.675,0,.519,.553,1.248,.091)
        box(dark,.881,.954,0,.261,.067,1.164,.025)
        box(black,.971,.464,0,.195,.214,1.329,.046,tire)
        decal(warning,1.071,.473,0,1.139,.11,pi/2)
        decal(vent,1.036,.748,0,.621,.211,pi/2)
        for(const s of S) {
          box(dark,1.026,.755,.45*s,.042,.149,.209,.017)
          box(white,1.054,.76,.45*s,.021,.107,.157,.01,lens)
          box(frost,-.03,.878,s*.595,1.037,.389,.067,.028)
          box(color,-.03,.843,s*.633,1.039,.133,.019)
          box(black,-.421,.998,s*.636,.17,.047,.03,.008)
          box(dark,.016,1.115,s*.573,1.22,.066,.094,.021)
          bar(dark,-.656,1.939,s*.564,.631,1.939,s*.564,.045)
        }
        bar(black,.582,1.003,.302,.598,1.128,.074,.01,tire)
        bar(black,.598,1.128,-.223,.598,1.128,.383,.012,tire)
        // Clevis open towards the trailer, pin centre x = -1.20.
        for(const y of [.288,.457]) box(steel,-1.137,y,0,.281,.054,.244,.016,metal)
        round(amber,-1.20,.38,0,.037,.284,'y')
        round(steel,-1.20,.535,0,.065,.038,'y')
        decal(livery,face-.007,.923,0,.472,.19,-pi/2)
      }
      if(reach) {
        box(steel,.649,.23,0,.367,.169,1.25,.039,metal)
        box(color,.666,.435,0,.383,.317,1.137,.042)
        box(dark,.647,.589,0,.429,.083,1.204,.031)
      }
      if(reach) for(const s of S) {
        // Fixed outriggers under the mast carriage. The reach axis slides
        // inside two inverted channels and never carries the small rollers.
        box(steel,1.177,.146,s*.55,1.51,.138,.141,.029)
        box(color,1.142,.232,s*.55,1.436,.084,.153,.028)
        box(chrome,1.165,.282,s*.55,1.34,.019,.068,.008,metal)
        box(dark,1.816,.181,s*.55,.264,.198,.141,.042)
        decal(warning,1.4,.221,s*.63,.678,.047,s<0?pi:0)
      }
      if(id==='pince') for(const s of S) {
        box(amber,-.697,1.611,s*.574,.074,.376,.032,.011)
        decal(warning,-.687,1.618,s*.594,.08,.349,s<0?pi:0)
      }
    }
    // Mirror arms align with the optical camera mounts.
    for(const s of S) {
      bar(steel,.54,.936,s*(compact?.36:.503),.628,1.691,s*.524,.017,metal)
      bar(steel,.628,1.691,s*.524,.557,1.691,s*.701,.016,metal)
    }
    round(black,-.59,2.101,.44,.098,.052,'y',tire)
  }
  function wheelParts(parent,r,width,side,hub) {
    return part(parent,'Roue '+[r,width,side,hub],({round,add,box})=>{
      const w=width/2
      round(rubber,0,0,0,r*.98,width,'z',tread,32)
      for(const s of S) {
        add(new THREE.TorusGeometry(r*.92,r*.078,5,28),black,0,0,s*w*.86,tire)
        round(black,0,0,s*w,r*.885,.025,'z',tire,24)
      }
      round(chrome,0,0,side*(w+.014),r*.644,.015,'z',metal,24)
      round(steel,0,0,side*(w+.024),r*.555,.013,'z',metal,24)
      round(hub,0,0,side*(w+.036),r*.294,.034,'z',paint)
      round(black,0,0,side*(w+.056),r*.158,.012,'z',metal)
      if(r>.14) {
        for(let i=0;i<6;i++) round(chrome,.437*r*Math.cos(i*pi/3),.437*r*Math.sin(i*pi/3),
          side*(w+.04),r*.061,.018,'z',metal,6)
        box(frost,0,.756*r,side*(w+.013),.028,r*.192,.008)
        box(amber,.039,.756*r,side*(w+.013),.018,r*.192,.008)
      }
    })
  }
  function liftGear(id,root) {
    if(id==='tracteur') return null
    const [color]=models[id],low=id==='elec',reach=id==='retract'
    const pivot=group(root,1.04,.19,0),frame=group(pivot,-1.04,-.19,0)
    const mid=group(frame),high=group(frame),carriage=group(frame,1.04,.19,0)
    part(frame,'Mât '+id,({box,round,bar,decal})=>{
      if(low) {
        box(dark,.929,.405,0,.147,.701,.944,.041)
        for(const s of S) round(chrome,.998,.402,s*.324,.04,.635,'y')
        return
      }
      const top=reach?2.36:id==='gerbeur'?2.093:2.249
      const spread=reach?.512:.464
      for(const s of S) {
        box(dark,.979,top/2+.033,s*spread,.149,top,.104,.013,metal)
        box(color,.91,top/2+.046,s*spread,.023,top-.073,.112,.009)
        box(chrome,1.048,top/2+.022,s*spread,.019,top-.052,.066,0,metal)
        round(steel,.856,.57,s*(spread-.052),.049,1.002,'y')
        round(chrome,.856,top-.649,s*(spread-.052),.024,1.235,'y')
        round(chrome,.856,1.081,s*(spread-.052),.055,.046,'y')
        round(black,.856,.178,s*(spread-.052),.057,.042,'y',tire)
        round(black,.865,top*.51,s*(spread-.109),.014,top-.128,'y',tire)
        round(steel,.972,.224,s*(spread+.048),.086,.072,'z')
        round(chrome,.972,.224,s*(spread+.093),.048,.022,'z')
        round(black,.967,top-.059,s*(spread-.104),.082,.041,'z')
        round(chrome,.967,top-.059,s*(spread-.104),.035,.056,'z')
        if(reach) {
          box(dark,1.027,.325,s*.533,.387,.115,.193,.026)
          round(chrome,1.031,.382,s*.533,.046,.592,'x')
        } else {
          bar(steel,.637,.324,s*.416,.854,.844,s*.416,.039,metal)
        }
      }
      box(steel,.982,top-.052,0,.147,.132,spread*2,.021)
      decal(warning,.904,top-.047,0,.608,.081,-pi/2)
      box(dark,.98,.168,0,.143,.137,.882,.022)
    })
    // Three moving sections keep the R20 rails overlapping even at 5.90 m.
    const extra=reach?group(frame):null
    if(!low) for(const [stage,g] of [[0,mid],[1,high],[2,extra]]) {
      if(!g) continue
      part(g,'Glissières '+stage,({box,round})=>{
        const track=[.351,.287,.415][stage],tint=stage===1?steel:dark
        for(const s of S) {
          const z=s*track
          box(tint,.997,1.111,z,.084,2.053,.06,.008,metal)
          box(chrome,.949,1.117,z,.013,2.037,.039,0,metal)
          round(chrome,.987,.223,z,.039,.086,'z')
        }
        // The three crosspieces must not share faces when stowed.
        box(tint,.994-stage*.009,2.082+stage*.023,0,.085,.079,track*2+.069,.012,metal)
      })
    }
    // The base slides along the outriggers, then two nested steel guides
    // push only the fork carriage forward. Their root follows the lifted
    // rail. Their tips follow the fork heel, including side shift and tilt.
    let slide
    if(reach) {
      slide=part(frame,'Tablier télescopique R20',({box,round})=>{
        for(const s of S) {
          const z=s*.294
          for(const y of [.136,.337]) {
            box(dark,.143,y,z,.39,.105,.109,.011,metal)
            box(steel,.488,y,z,.349,.085,.085,.009,metal)
            box(chrome,.824,y,z,.351,.063,.062,.007,metal)
          }
          round(steel,.241,.237,z,.038,.548,'x')
          round(chrome,.74,.237,z,.022,.458,'x')
        }
        box(dark,0,.237,0,.086,.36,.755,.021,metal)
      })
      slide.visible=false
    }
    const blades=part(carriage,'Lames '+(low?'électriques':'acier'),({box,bar})=>{
      for(const s of S) {
        const z=s*.305
        box(low?0x4a747e:0x879ca9,.647,-.04,z,1.294,.08,.115,.011,metal)
        box(chrome,1.318,-.048,z,.084,.05,.111,.008,metal,-.16)
        box(steel,-.023,.166,z,.081,.485,.104,.014,metal)
      }
      box(dark,-.032,.172,0,.081,.091,.975,.013)
      box(steel,-.041,.357,0,.086,.084,.981,.013)
      if(!low) for(let j=-2;j<=2;j++) bar(steel,-.022,.19,j*.109,-.022,.354,j*.109,.014,metal)
    })
    blades.userData.blade=true
    // On the pallet truck a pair of articulated bogies remains on the
    // floor when the forks rise. The axles pivot backwards under the load.
    let bogies
    if(low) {
      const links=part(frame,'Biellettes de levage',({box,round})=>{
        for(const s of S) {
          box(steel,.168,0,s*.305,.355,.046,.078,.014,metal)
          round(chrome,0,0,s*.305,.032,.105)
          round(chrome,.336,0,s*.305,.026,.108)
        }
      })
      const yoke=part(frame,'Balanciers',({box})=>{
        for(const s of S) for(const t of S) box(black,0,0,s*.305+t*.047,.194,.047,.012,.005,tire)
      })
      const rolls=S.map(s=>{
        const pair=part(yoke,'Galets polyuréthane',({round,box})=>{
          for(const t of S) {
            const z=.305*t
            round(0xd5a35b,0,0,z,.058,.081,'z',tire)
            round(chrome,0,0,z,.021,.117)
            box(steel,0,0,z,.024,.009,.121)
          }
        })
        pair.position.x=.067*s
        return pair
      })
      bogies=angle=>{
        links.position.set(.695,-.062,0).applyQuaternion(carriage.quaternion).add(carriage.position)
        const tilt=Math.asin(THREE.MathUtils.clamp((links.position.y-.07)/.336,-1,1))
        links.rotation.z=-tilt
        yoke.position.set(links.position.x+.336*Math.cos(tilt),.07,links.position.z)
        for(const r of rolls) r.rotation.z=angle*.33/.058
      }
      bogies(0)
    }
    const jaws=[]
    if(id==='pince') {
      part(carriage,'Vérin double effet',({box,round})=>{
        box(dark,.016,.516,0,.139,.161,1.247,.018)
        round(steel,.004,.778,0,.068,.802,'z')
        round(chrome,.004,.778,0,.038,1.409,'z')
        for(const s of S) round(amber,.004,.778,.384*s,.078,.073,'z')
      })
      for(const s of S) {
        const arm=group(carriage,0,0,s*.847)
        part(arm,'Pince '+s,({box,round,decal,bar})=>{
          box(amber,.581,.67,0,1.143,.735,.061,.025)
          box(rubber,.603,.67,-s*.041,1.109,.678,.034,.014,tire)
          for(let j=0;j<7;j++) box(black,.141+j*.152,.672,-s*.058,.025,.621,.009,0,tire)
          box(dark,.016,.646,0,.149,.529,.145,.024)
          for(const y of [.431,.899]) {
            box(steel,.592,y,.044*s,1.039,.078,.041,.013,metal)
            round(chrome,.044,y,s*.081,.046,.042,'z')
            round(black,.044,y,s*.106,.018,.014,'z')
          }
          box(steel,.098,.78,-s*.141,.119,.079,.257,.012)
          bar(dark,.061,.727,s*.061,.343,.9,s*.061,.03,metal)
          decal(warning,.99,.664,.033*s,.279,.219,s<0?pi:0)
          decal(plate,.557,.665,.033*s,.304,.194,s<0?pi:0)
        })
        jaws.push({arm,s})
      }
    }
    return {pivot,mid,high,extra,slide,carriage,jaws,bogies}
  }
  function vehicle(id) {
    const model=new THREE.Group(),[color,code]=models[id]
    model.name='Parc · '+code
    const running=yard.runningGear(id)
    part(model,'Châssis '+id,p=>chassis(id,p,running))
    const gear=liftGear(id,model)
    const wheels=[],small=id==='gerbeur'||id==='elec',tug=id==='tracteur',reach=id==='retract'
    const {radius,track,tireWidth,axle}=running
    for(const s of S) for(const rear of [true,false]) {
      const tiny=reach && !rear
      const r=tiny?.113:radius
      const pivot=group(model,tiny?1.829:rear?axle:.66,r+.012,s*(tiny?.53:track))
      const width=tiny?.076:tireWidth
      const rim=wheelParts(pivot,r,width,s,color)
      wheels.push({s,rear,pivot,rim,r,width})
    }
    // A tiller replaces the wheel on both compact power trucks.
    let tiller
    if(small) {
      const {x,y,z,height}=cabFit.tiller
      tiller=group(model,x,y,z)
      part(tiller,'Timon électrique',({box,bar,round})=>{
        round(dark,0,.033,0,.046,.048,'y')
        box(rubber,-.014,.096,0,.14,.121,.19,.037)
        box(red,-.088,.101,0,.043,.082,.14,.014,lens)
        for(const s of S) {
          bar(black,0,height,.073*s,0,height,.226*s,.026,tire)
          bar(dark,0,.092,.217*s,.082,.034,.216*s,.017)
          bar(dark,.082,.034,.216*s,.044,.027,.039*s,.017)
          round(amber,0,.116,.103*s,.031,.04,'z',paint)
        }
      })
    }
    const shellMirrors=part(model,'Rétroviseurs',({box})=>{
      for(const s of S) {
        box(black,.509,1.695,.701*s,.132,.191,.263,.036,tire)
        box(steel,.439,1.695,.701*s,.012,.162,.232,.005,metal)
      }
    })
    if(tug) {
      if(!finishes.has('glass')) finishes.set('glass',new THREE.MeshPhongMaterial({
        color:0x669ca9,specular:0xa0e6f4,shininess:78,transparent:true,opacity:.18,
        depthWrite:false,side:THREE.DoubleSide
      }))
      const windows=geometry('Vitres du tracteur',({add})=>{
        add(new THREE.PlaneGeometry(1.055,.946).rotateY(pi/2).rotateZ(-.065),white,.589,1.472,0,paint)
        add(new THREE.PlaneGeometry(1.053,.791).rotateY(-pi/2).rotateZ(-.045),white,-.687,1.537,0,paint)
      })
      // The exterior glazing is omitted from the driver's direct line
      // of sight, along with the opaque stand-ins for the rear mirrors.
      shellMirrors.add(new THREE.Mesh(windows,finishes.get('glass')))
    }
    const accessories=part(model,'Équipement '+id,({box,bar,round,add})=>{
      round(amber,-.59,2.224,.44,.089,.171,'y',lens)
      round(black,-.59,2.149,.44,.099,.034,'y',tire)
      if(!small) {
        const {x,y,z,angle,radius}=cabFit.wheel
        bar(steel,x+.39*Math.cos(angle),y+.39*Math.sin(angle),z,x,y,z,.041,metal)
        const g=new THREE.TorusGeometry(radius,.019,6,24)
        g.rotateX(angle).rotateY(-pi/2)
        add(g,black,x,y,z,tire)
        box(black,.351,1.048,.205,.179,.147,.303,.024)
      }
    })
    return {model,gear,wheels,tiller,accessories,shellMirrors}
  }
  function carrier() {
    const model=new THREE.Group(),wheels=[]
    model.name='Remorque de fret'
    const roof=part(model,'Remorque',({box,round,bar,decal})=>{
      box(dark,0,.529,0,3.737,.21,1.635,.054)
      box(chrome,0,.652,0,3.784,.125,1.91,.039,metal)
      box(steel,0,.734,0,3.729,.082,1.867,.027)
      box(0x356474,0,1.438,0,3.641,1.324,1.799,.076,canvas)
      box(0x5c8791,0,2.105,0,3.707,.097,1.861,.042,canvas)
      round(dark,-.962,.344,0,.081,1.61,'z')
      for(const s of S) {
        box(dark,-.956,.642,.805*s,.883,.069,.308,.018)
        box(rubber,-1.34,.408,s*.78,.035,.43,.287,.014,tire)
        decal(livery,0,1.441,.903*s,1.236,.579,s<0?pi:0)
        decal(mass,1.291,1.078,.903*s,.447,.196,s<0?pi:0)
        box(dark,0,.791,s*.895,3.683,.165,.086,.016)
        decal(reflective,0,.799,s*.941,3.603,.079,s<0?pi:0)
        for(const x of [-1.745,-.831,.831,1.745]) {
          box(black,x,1.461,s*.907,.085,1.357,.034,.013,cloth)
          box(amber,x,1.461,s*.926,.05,1.357,.011,0,cloth)
          box(steel,x,1.002,s*.939,.109,.177,.042,.016,metal)
          round(chrome,x,1.017,s*.965,.031,.023,'z')
        }
        // A-frame, drawbar eye and road lamps.
        bar(steel,1.474,.455,s*.58,2.583,.372,s*.019,.054,metal)
        box(dark,-1.864,.544,s*.62,.062,.157,.301,.027)
        box(red,-1.902,.565,s*.62,.02,.077,.252,.007,lens)
        box(amber,-1.902,.507,s*.62,.02,.034,.252,.007,lens)
        box(steel,-1.84,1.445,s*.749,.047,1.404,.06,.016,metal)
        round(chrome,-1.863,1.397,s*.45,.021,1.052,'y')
        for(const y of [.901,1.873]) box(dark,-1.877,y,s*.45,.043,.088,.109,.012)
      }
      decal(livery,-1.829,1.492,0,.734,.334,-pi/2)
      decal(reflective,-1.898,.674,0,1.738,.057,-pi/2)
      round(dark,2.6,.374,0,.098,.064,'y')
      round(chrome,2.6,.374,0,.069,.074,'y')
    })
    for(const s of S) {
      const rim=wheelParts(model,.332,.235,s,0x457786)
      rim.position.set(-.962,.344,s*.787)
      wheels.push({s,rim})
    }
    const foot=part(model,'Béquille de remorque',({box,round})=>{
      round(steel,0,-.153,0,.032,.328,'y')
      round(chrome,0,-.318,0,.02,.17,'y')
      box(rubber,0,-.398,0,.169,.031,.14,.012)
    })
    foot.position.set(1.829,.442,0)
    // During a yard transfer the trailer exchanges its cover for a
    // loading table at the first shelf height. The drawbar stays low.
    const platform=part(model,'Plateau de navette',({box,round,bar,decal})=>{
      box(dark,0,.529,0,3.737,.21,1.635,.054)
      round(dark,-.962,.344,0,.081,1.61,'z')
      round(dark,2.6,.374,0,.098,.064,'y')
      round(chrome,2.6,.374,0,.069,.074,'y')
      box(steel,0,1.855,0,3.773,.18,1.916,.028,metal)
      for(const s of S) {
        bar(steel,1.474,.455,s*.58,2.583,.372,s*.019,.054,metal)
        box(dark,-1.864,.544,s*.62,.062,.157,.301,.027)
        box(red,-1.902,.565,s*.62,.02,.077,.252,.007,lens)
        box(amber,-1.902,.507,s*.62,.02,.034,.252,.007,lens)
        box(dark,-.956,.642,.805*s,.883,.069,.308,.018)
        for(const t of S) {
          bar(amber,t*1.16,.64,s*(.63+t*.058),-t*1.16,1.78,s*(.63+t*.058),.067)
          round(chrome,t*1.16,1.756,s*.629,.1,.25,'z',metal)
        }
        round(chrome,0,1.21,s*.645,.124,.298,'z',metal)
        round(dark,0,1.21,s*.8,.074,.044,'z')
        decal(reflective,0,1.852,s*.96,3.688,.104,s<0?pi:0)
        box(amber,s*1.79,2.065,0,.112,.266,1.888,.019)
        decal(warning,s*1.848,2.065,0,1.841,.182,s*pi/2)
      }
    })
    return {model,wheels,foot,roof,platform}
  }
  function bay(parent,id) {
    const mesh=part(parent,'Emplacement '+id,({box,decal})=>{
      const {rear,half}=yard.runningGear(id)
      const end=id==='tracteur'?1.235:2.464,side=id==='pince'?1.04:half+.182
      for(const x of [rear-.098,end]) for(const s of S) {
        box(frost,x,.048,s*(side-.21),.047,.004,.473)
        box(frost,x+(x<0?.227:-.227),.048,s*side,.433,.004,.052)
      }
      decal(parking+names.indexOf(id),.10,.051,side,.566,.246,'top')
    })
    mesh.castShadow=false
    return mesh
  }
  const stage=new THREE.Group(),slots=new Map(),restored=[]
  stage.name='Parc de véhicules'
  let trailer,offsetCluster=false
  const instrumentHome=new V()
  function hide(node) {
    if(!node.visible) return
    restored.push(node)
    node.visible=false
  }
  function replace(source,unit,seated,remote) {
    // Keep the original wheel column, live instruments, lenses, lighting
    // and camera anchors. Never reparent the physics joints or the driver.
    const steering=remote?source.parts.get(column):column
    const controls=remote?source.controls:cabControls
    for(const n of source.truck.children) {
      if(n.isCamera || n===source.beacon || n===interior || n===controls.node || (n===steering && !unit.tiller)) continue
      hide(n)
    }
    if(!seated) return
    for(const n of interior.children) {
      if(n===cluster || mirrors.some(m=>m.mount===n) || n===basicLevers || n.userData.glb) continue
      hide(n)
    }
    if(unit.tiller) {
      instrumentHome.copy(cluster.position)
      cluster.position.set(.387,1.104,.254)
      offsetCluster=true
    }
  }
  function useFinish(unit,style) {
    if(unit.style===style) return
    unit.style=style
    unit.model.traverse(m=>{
      if(!m.isMesh || m.userData.depthPass || m.material===finishes.get('glass')) return
      m.material=finish(style)
    })
  }
  const slotKey=(id,guest)=>id===yard.starter()?id+'-'+(+guest):id
  function show(state,source,remote,seated,style) {
    if(!state || !models[state.id] || source && state.id==='base') return
    const {id}=state
    const key=slotKey(id,state.guest)
    let unit=slots.get(key)
    if(!unit) {
      unit=vehicle(id)
      unit.mark=bay(unit.model,id)
      slots.set(key,unit)
      stage.add(unit.model)
    }
    const {model,gear,accessories,wheels,tiller,mark,shellMirrors}=unit
    unit.parked=!source
    model.visible=true
    mark.visible=!source && state.z<south
    accessories.visible=!source
    shellMirrors.visible=!seated
    if(source) {
      replace(source,unit,seated,remote)
      model.position.copy(source.truck.position)
      model.quaternion.copy(source.truck.quaternion)
    } else {
      model.position.set(state.x,0,state.z)
      model.rotation.set(0,-state.heading,0)
    }
    useFinish(unit,style)
    if(source && !remote && cabSurfaces[0].opacity<1) {
      // Only the active truck fades while placing a load. Use the existing
      // depth pass to avoid making the stack of overlapping plates opaque.
      const translucent=finish(style+'-fade')
      fade([translucent],cabSurfaces[0].opacity)
      model.traverse(m=>{
        if(!m.isMesh || m.userData.depthPass || m.userData.blade || m.material===finishes.get('glass')) return
        if(!m.children.some(n=>n.userData.depthPass)) addCabDepth(m)
        m.material=translucent
      })
      unit.style=null
    }
    for(const {s,rear,pivot,rim,r} of wheels) {
      const drive=source?.wheels.find(w=>w.side===s && w.rear===rear)
      pivot.rotation.y=drive?.knuckle.rotation.y || 0
      rim.rotation.z=(drive?.rim.rotation.z || 0)*.33/r
    }
    if(tiller) tiller.rotation.y=source?cabFit.tiller.angle(remote,state.steeringInput):0
    if(!gear) return
    const {pivot,mid,high,extra,slide,carriage,jaws}=gear
    const travel=slide && source?yard.boost(id):0,rail=Math.min(.65,travel)
    pivot.position.x=1.04+rail
    pivot.rotation.z=source?.mastPivot.rotation.z || 0
    high.position.y=source?.mast.position.y || 0
    mid.position.y=extra?2*high.position.y/3:source?.middleMast.position.y || 0
    if(extra) extra.position.y=high.position.y/3
    if(source) {
      carriage.position.copy(source.forks.position)
      carriage.quaternion.copy(source.forks.quaternion)
    } else {
      carriage.position.set(1.04,.19,0)
      carriage.quaternion.identity()
    }
    if(slide) {
      const advance=travel-rail
      slide.visible=advance>0
      if(slide.visible) {
        slide.position.copy(carriage.position)
        // The simulation adds horizontal travel in truck space. Express it
        // in the tilted mast's frame so the visual tip still meets the load.
        slide.rotation.z=-pivot.rotation.z
        slide.scale.x=advance
        carriage.position.x+=advance*Math.cos(slide.rotation.z)
        carriage.position.y+=advance*Math.sin(slide.rotation.z)
      }
    }
    gear.bogies?.(source?.wheels[0].rim.rotation.z || 0)
    for(const {arm,s} of jaws) arm.position.z=s*(.847-.152*(state.clamp || 0))
  }
  function tow(p,style) {
    if(!trailer && !p) return
    if(!trailer) {
      trailer=carrier()
      stage.add(trailer.model)
    }
    const {model,wheels,foot}=trailer
    model.visible=!!p
    if(!p) {trailer.last=null;return}
    trailer.platform.visible=contratsCour.flatbed
    trailer.roof.visible=!trailer.platform.visible
    useFinish(trailer,style)
    const last=trailer.last
    if(last && p.attached && Math.hypot(p.x-last.x,p.z-last.z)<1) {
      const path=(p.x-last.x)*Math.cos(p.heading)+(p.z-last.z)*Math.sin(p.heading)
      const delta=Math.sin(p.heading-last.yaw)
      for(const {s,rim} of wheels) rim.rotation.z-=(path-s*.787*delta)/.332
    }
    trailer.last={x:p.x,z:p.z,yaw:p.heading,attached:p.attached}
    model.position.set(p.x,0,p.z)
    model.rotation.y=-p.heading
    foot.rotation.z=p.attached?-pi/2:0
  }
  function end() {
    for(const m of restored) m.visible=true
    restored.length=0
    if(offsetCluster) {
      cluster.position.copy(instrumentHome)
      offsetCluster=false
    }
    stage.removeFromParent()
  }
  function draw(local,remote,parked=[],seated=false,train=null) {
    if((!local||local.id==='base') && (!remote||remote.every(s=>s.id==='base')) && !parked.length && !train) return
    const style=graphics.detailed?'pbr':'classic'
    for(const unit of slots.values()) unit.model.visible=false
    for(const state of parked) show(state,null,false,false,style)
    if(local?.id!=='base') show(local,{truck,beacon,wheels:tyres,mastPivot,mast,middleMast,forks},false,seated,style)
    if(remote) for(const state of remote) show(state,state.source,true,false,style)
    tow(train,style)
    scene.add(stage)
  }
  // The park is detached between frames. The main material traversal
  // cannot release its PBR-only channels when returning to Classic.
  function releasePBR() {
    if(!maps) return
    maps[1].dispose()
    maps[2].dispose()
  }
  function parkedInGarage(visit) {
    if(!stage.parent) return
    for(const unit of slots.values()) {
      const {model,parked}=unit
      if(parked && model.visible && model.position.z>south &&
        depotPlan.inside(model.position.x,model.position.z)) visit(model)
    }
    if(trailer?.model.visible && !trailer.last?.attached) {
      const {x,z}=trailer.model.position
      if(z>south && depotPlan.inside(x,z)) visit(trailer.model)
    }
  }
  function activeWheels(guest) {
    const n=lanSlot(guest),id=yard.current(n)
    if(id==='base') return n===lanSelf()?tyres:(n===selectedLanSlot?lanModel:lanRoster[n].lanModel).wheels
    return slots.get(slotKey(id,n)).wheels
  }
  return {draw,end,releasePBR,parkedInGarage,activeWheels,preview(id){return vehicle(models[id]?id:'base').model}}
}
