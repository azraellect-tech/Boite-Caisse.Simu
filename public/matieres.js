// Optional, local surface library for Quai 07. Physical dimensions are in metres.
// Only albedo is sRGB. Tangent normals and the packed ORM channels are linear.
function warehouseSurfaces(renderer,classic,photos) {
  let seed=7031
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
  function canvas(w,h,paint) {
    const c=document.createElement('canvas')
    c.width=w
    c.height=h
    paint(c.getContext('2d',{willReadFrequently:true}),w,h)
    return c
  }
  function texture(c,colour=true,repeat=1) {
    const map=new THREE.CanvasTexture(c)
    if(colour) map.colorSpace=THREE.SRGBColorSpace
    map.anisotropy=anisotropy
    if(repeat!==1) {
      map.wrapS=map.wrapT=THREE.RepeatWrapping
      map.repeat.set(repeat,repeat)
    }
    return map
  }
  function gradient(ctx,stops,w,h) {
    const g=ctx.createLinearGradient(0,0,w,h)
    for(const [t,col] of stops) g.addColorStop(t,col)
    return g
  }
  // An indoor reflection probe. Ceiling strips, skylights, racks and concrete
  // move across polished parts with the eye, without six more scene renders.
  const probe=new THREE.CubeTexture(Array.from({length:6},(_,face)=>canvas(128,128,(c,w,h)=>{
    c.scale(.5,.5)
    w*=2
    h*=2
    const roof=face===2
    c.fillStyle=face===3?'#938e85':roof?'#70818c':gradient(c,[
      [0,'#778ea4'],[.41,'#465b6e'],[.5,'#334252'],[.54,'#998572'],[1,'#746e65']
    ],0,h)
    c.fillRect(0,0,w,h)
    if(face===3) return
    for(let i=0;i<4;i++) {
      c.fillStyle='#192532'
      c.fillRect(i*64,0,5,roof?h:135)
      c.fillStyle='#e3f7ff'
      c.fillRect(i*64+13,roof?42:19,42,roof?13:6)
      if(roof) c.fillRect(i*64+13,196,42,13)
      else {
        c.fillStyle='#8cbdcf'
        c.fillRect(i*64+6,53,55,24)
        c.fillStyle='#f8fdff'
        c.fillRect(i*64+8,55,47,12)
        c.fillStyle=face%2?'#938578':'#8794a2'
        c.fillRect(i*64+7,111,50,2)
      }
    }
  })))
  probe.colorSpace=THREE.SRGBColorSpace
  probe.needsUpdate=true

  // The same relief controls the tangent normal and the micro-occlusion
  // of grooves. Raised, worn areas are smoother than recessed fibres.
  function relief(source,strength,repeat=1,metal=false) {
    const {width:w,height:h}=source
    const pixels=source.getContext('2d').getImageData(0,0,w,h).data
    const orm=new ImageData(w,h),mask=orm.data
    const normalMap=texture(canvas(w,h,c=>{
      const img=c.createImageData(w,h),out=img.data
      for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
        const i=(y*w+x)*4
        const l=x?i-4:repeat===1?i:i+4*(w-1), r=x<w-1?i+4:repeat===1?i:i-4*(w-1)
        const u=y?i-w*4:repeat===1?i:i+4*w*(h-1), d=y<h-1?i+w*4:repeat===1?i:i-4*w*(h-1)
        const dx=(pixels[l]-pixels[r])*strength/255,dy=(pixels[d]-pixels[u])*strength/255
        const len=127/Math.sqrt(1+dx*dx+dy*dy)
        out[i]=128+len*dx
        out[i+1]=128+len*dy
        out[i+2]=128+len
        out[i+3]=255
        const height=pixels[i]/255
        const recess=Math.max(0,(pixels[l]+pixels[r]+pixels[u]+pixels[d])/1020-height)
        mask[i]=255*(1-Math.min(.52,recess*strength*.92))
        // Dark deposits in the steel scratches interrupt the metallic surface.
        // The freshly worn nose of each fork is smoother than its heel.
        const deposit=metal?THREE.MathUtils.smoothstep(.57-height,0,.18):0
        mask[i+1]=255*(metal?.48+(1-height)*1.3+deposit*.35:.72+(1-height)*.6+recess*.33)
        mask[i+2]=metal?255*(1-deposit):0
        mask[i+3]=255
      }
      c.putImageData(img,0,0)
    }),false,repeat)
    const packed=texture(canvas(w,h,c=>c.putImageData(orm,0,0)),false,repeat)
    return {normalMap,aoMap:packed,roughnessMap:packed,metalnessMap:packed}
  }
  function grain(c,w,h,base,noise) {
    const img=c.createImageData(w,h),p=img.data
    for(let i=0;i<p.length;i+=4) {
      p[i]=p[i+1]=p[i+2]=base+noise*(rand()-.5)
      p[i+3]=255
    }
    c.putImageData(img,0,0)
  }
  function scratches(c,w,h,count,length) {
    for(let i=0;i<count;i++) {
      const x=rand()*w,y=rand()*h
      c.strokeStyle=rand()<.52?'#31291f36':'#ffffff81'
      c.lineWidth=.25+rand()
      c.beginPath()
      c.moveTo(x,y)
      c.lineTo(x+length*rand(),y+length*(rand()-.5)*.12)
      c.stroke()
    }
  }
  // Freshly ground edges on the forks and scuffed satin steel on the rams.
  const steel=canvas(512,128,(c,w,h)=>{
    grain(c,w,h,222,39)
    scratches(c,w,h,1250,180)
    c.fillStyle=gradient(c,[[0,'#ffffffca'],[.08,'#192a393f'],[.4,'#ffffff68'],[.9,'#00233b23'],[1,'#ffffffde']],0,h)
    c.fillRect(0,0,w,h)
  })
  const fork=canvas(512,128,(c,w,h)=>{
    c.drawImage(steel,0,0)
    c.fillStyle=gradient(c,[[0,'#11212d77'],[.55,'#2637460a'],[.9,'#d7e3ed38'],[1,'#ffffffcc']],w,0)
    c.fillRect(0,0,w,h)
    scratches(c,w,h,120,420)
    c.strokeStyle='#f7ffffae'
    c.lineWidth=7
    c.strokeRect(0,0,w,h)
  })
  const enamel=canvas(256,256,(c,w,h)=>{
    grain(c,w,h,249,15)
    c.strokeStyle='#35383e1f'
    c.lineWidth=6
    c.strokeRect(0,0,w,h)
    for(let i=0;i<28;i++) {
      c.fillStyle=rand()<.5?'#f4f3e7ad':'#383e443f'
      c.fillRect(rand()*w,rand()<.5?rand()*5:h-rand()*5,rand()*8,rand()*2)
    }
  })
  const plastic=canvas(256,256,(c,w,h)=>{
    grain(c,w,h,228,48)
    for(let i=0;i<3600;i++) {
      c.fillStyle=rand()<.5?'#1f28332b':'#ffffff40'
      c.fillRect(rand()*w,rand()*h,1.8,1.6)
    }
  })
  const moulded=canvas(256,128,(c,w,h)=>{
    grain(c,w,h,232,40)
    for(let y=0;y<h;y+=8) {
      c.fillStyle='#1818182b'
      c.fillRect(0,y,w,2)
      c.fillStyle='#ffffff88'
      c.fillRect(0,y+2,w,1)
    }
  })
  const glass=canvas(256,256,(c,w,h)=>{
    c.fillStyle=gradient(c,[[0,'#7595a2'],[.38,'#e4faff'],[.39,'#d1ebf3'],[.46,'#bad7e1'],
      [.47,'#f3fcff'],[.85,'#d6ecf4'],[1,'#739ba8']],w*.52,h)
    c.fillRect(0,0,w,h)
    scratches(c,w,h,22,25)
  })
  const slats=canvas(512,64,(c,w,h)=>{
    grain(c,w,h,234,25)
    for(let y=0;y<h;y+=16) {
      c.fillStyle='#162b415c'
      c.fillRect(0,y,w,2)
      c.fillStyle='#ffffffc9'
      c.fillRect(0,y+2,w,2)
    }
    c.fillStyle=gradient(c,[[0,'#1626388c'],[.06,'#1123330a'],[.5,'#ffffff28'],[.94,'#1123330a'],[1,'#1626388c']],w,0)
    c.fillRect(0,0,w,h)
  })
  const cladding=canvas(1024,256,(c,w,h)=>{
    grain(c,w,h,232,25)
    // Folded sheet panels with a double seam and rows of recessed rivets.
    for(let x=0;x<w;x+=32) {
      c.fillStyle=rand()<.5?'#ffffff1f':'#152b4209'
      c.fillRect(x,0,32,h)
      c.fillStyle='#1928376e'
      c.fillRect(x,0,2,h)
      c.fillStyle='#ffffffd0'
      c.fillRect(x+2,0,2,h)
      c.fillStyle='#4154632e'
      for(let j=1;j<=3;j++) c.fillRect(x+j*8,0,1,h)
      for(const y of [74,196]) {
        c.fillStyle='#36485a99'
        c.fillRect(x+4,y,2,2)
        c.fillStyle='#ffffffea'
        c.fillRect(x+4,y+1,1,1)
      }
    }
    c.fillStyle=gradient(c,[[0,'#18273a96'],[.24,'#edfaff59'],[.36,'#2d45633f'],
      [.51,'#ffffff10'],[.82,'#645a4a46'],[1,'#172a39a6']],0,h)
    c.fillRect(0,0,w,h)
  })
  const aggregate=canvas(512,512,(c,w,h)=>{
    grain(c,w,h,173,51)
    for(let i=0;i<5600;i++) {
      c.fillStyle=rand()<.48?'#3c3b3480':'#edede8b0'
      c.fillRect(rand()*w,rand()*h,.5+rand()*2,.6+rand()*1.7)
    }
    scratches(c,w,h,120,29)
  })
  const concrete=canvas(2048,2048,(c,w,h)=>{
    c.drawImage(classic.slab.image,0,0)
    c.fillStyle='#b2956826'
    c.fillRect(0,0,w,h)
    c.fillStyle=gradient(c,[[0,'#2b2c2f68'],[.13,'#fff6d623'],[.38,'#f6eddb00'],
      [.65,'#d5e5ee00'],[.86,'#fff6d620'],[1,'#2b2c2f68']],w,0)
    c.fillRect(0,0,w,h)
    for(let i=0;i<520;i++) {
      const x=rand()*w,y=rand()*h,r=4+rand()**3*95
      const stain=c.createRadialGradient(x,y,0,x,y,r)
      stain.addColorStop(0,rand()<.65?'#39312823':'#fff7e33a')
      stain.addColorStop(1,'#00000000')
      c.fillStyle=stain
      c.fillRect(x-r,y-r,2*r,2*r)
    }
    for(let i=0;i<21000;i++) {
      c.fillStyle=rand()<.65?'#39312947':'#fff9e854'
      c.fillRect(rand()*w,rand()*h,rand()*3,rand()*2)
    }
    // Hairline cracks and paired arcs from turning tyres.
    for(let i=0;i<25;i++){
      let x=rand()*w,y=rand()*h
      c.beginPath()
      c.moveTo(x,y)
      for(let j=0;j<20;j++) c.lineTo(x+=10*rand()-2,y+=16*rand()-7)
      c.strokeStyle='#30271f4a'
      c.lineWidth=.95
      c.stroke()
    }
    for(let i=0;i<20;i++) {
      const x=rand()*w,y=rand()*h,r=80+rand()*135,a=rand()*6.28
      for(const axle of [0,70]) for(let j=0;j<5;j++) {
        c.beginPath()
        c.arc(x,y,r+axle+2*j,a+rand()*.16,a+.68+rand()*.5)
        c.lineWidth=1.6
        c.strokeStyle='#141b2522'
        c.stroke()
      }
    }
  })
  const marking=canvas(256,256,(c,w,h)=>{
    grain(c,w,h,237,42)
    scratches(c,w,h,210,35)
    for(let i=0;i<600;i++){
      c.fillStyle='#40393a45'
      c.fillRect(rand()*w,rand()*h,1+rand()*2,rand()*4)
    }
  })
  // Rings sweep around a knot instead of stretching a single stripe down
  // every plank. Vary the knot and the cut across the pallet deck.
  function pine(offset) {
    return canvas(128,512,(c,w,h)=>{
      grain(c,w,h,237,42)
      const kx=28+offset*24,ky=153+offset*83
      for(let i=-16;i<w+16;i++) {
        const a=rand()*.49
        c.strokeStyle=rand()<.25?'#fff5b974':'rgba(105,44,12,'+a+')'
        c.lineWidth=.25+rand()*1.7
        c.beginPath()
        for(let y=0;y<=h;y+=4) {
          const v=i-kx
          const x=i+2.7*Math.sin(y*.022+i*.051)+3*Math.cos(.009*y+i*.1)
            +Math.sign(v)*16*Math.exp(-Math.abs(v)/16-((y-ky)**2)/2400)
          c.lineTo(x,y)
        }
        c.stroke()
      }
      for(let i=11;i>0;i--) {
        c.fillStyle=i%2?'#5927085e':'#f9d997a8'
        c.beginPath()
        c.ellipse(kx,ky,.89*i,i*1.95,.09,0,Math.PI*2)
        c.fill()
      }
      c.strokeStyle='#53291560'
      c.lineWidth=5
      c.strokeRect(0,0,w,h)
    })
  }
  const pressed=canvas(128,128,(c,w,h)=>{
    grain(c,w,h,222,70)
    for(let i=0;i<2400;i++){
      c.fillStyle=rand()<.55?'#76330c52':'#fffaca96'
      c.fillRect(rand()*w,rand()*h,rand()*6,rand()*2.2)
    }
    c.fillStyle=gradient(c,[[0,'#23140295'],[.17,'#75442621'],[.7,'#ffecb820'],[1,'#40230e5f']],0,h)
    c.fillRect(0,0,w,h)
  })
  const kraft=canvas(512,512,(c,w,h)=>{
    grain(c,w,h,214,44)
    for(let x=0;x<w;x+=5) {
      c.fillStyle='#65320e25'
      c.fillRect(x,0,1,h)
      c.fillStyle='#fff9de5c'
      c.fillRect(x+1,0,1,h)
    }
    scratches(c,w,h,4900,6)
    for(const i of [3,9,500,507]){
      c.fillStyle='#49220e59'
      c.fillRect(0,i,w,2)
      c.fillStyle='#fff4c791'
      c.fillRect(0,i+2,w,2)
    }
  })
  function paper(base) {
    return canvas(512,512,(c,w,h)=>{
      c.drawImage(base.image,0,0)
      c.globalCompositeOperation='multiply'
      c.globalAlpha=.72
      c.drawImage(kraft,0,0)
      c.globalCompositeOperation='source-over'
      c.globalAlpha=1
      c.fillStyle=gradient(c,[[0,'#341d1496'],[.018,'#ffecb336'],[.045,'#ffedcd00'],
        [.94,'#9b4e1400'],[.988,'#ffeeb537'],[1,'#481c0ba1']],w,0)
      c.fillRect(0,0,w,h)
    })
  }
  const tape=canvas(64,256,(c,w,h)=>{
    grain(c,w,h,239,21)
    for(let x=3;x<w;x+=5) {
      c.fillStyle='#7851183b'
      c.fillRect(x,0,1,h)
    }
    c.fillStyle='#4b2d16a8'
    c.fillRect(31,0,2,h)
  })

  // Three reads occlusion from R, roughness from G, metalness from B.
  // A coat of paint acts as a dielectric even on a steel substrate.
  const stone=relief(aggregate,1.05,7),paperGrain=relief(kraft,.68)
  const resin=relief(plastic,.38,2),brushed=relief(steel,.55,1,true)
  // The concrete grain repeats, but the roller tracks belong to the full slab.
  // Give polished tracks a lower roughness without duplicating the normal map.
  const floorORM=texture(canvas(1024,1024,(c,w,h)=>{
    c.drawImage(concrete,0,0,w,h)
    const wear=c.getImageData(0,0,w,h).data
    c.scale(2/7,2/7)
    c.fillStyle=c.createPattern(stone.aoMap.image,'repeat')
    c.fillRect(0,0,7*512,7*512)
    const orm=c.getImageData(0,0,w,h),p=orm.data
    for(let i=0;i<p.length;i+=4) p[i+1]*=.52+.48*THREE.MathUtils.smoothstep(wear[i],130,202)
    c.putImageData(orm,0,0)
  }),false)
  function finish(source,channels,roughness,envMapIntensity=.57,metalness=0) {
    return {map:source.isTexture?source:texture(source),...channels,roughness,metalness,envMapIntensity}
  }
  const styles={
    concrete:finish(concrete,{normalMap:stone.normalMap,aoMap:floorORM,roughnessMap:floorORM,metalnessMap:floorORM},.9),
    paint:finish(marking,relief(aggregate,.86),.76),
    enamel:finish(enamel,relief(enamel,.62),.44,.68),
    metal:finish(steel,brushed,.41,3.8,1),
    blade:finish(fork,relief(fork,.72,1,true),.58,4.3,1),
    shutter:finish(slats,relief(slats,1.6),.5,.75),
    siding:finish(cladding,relief(cladding,1.35),.61,.62),
    hazard:finish(classic.hazard,resin,.67),
    badge:finish(classic.badge,resin,.38),
    upright:finish(classic.upright,relief(classic.upright.image,.85),.52),
    rubber:finish(plastic,resin,.95,.32),
    resin:finish(plastic,resin,.61),
    strap:finish(moulded,relief(moulded,1.25),.47),
    tread:finish(classic.tread,relief(classic.tread.image,1.65),.98,.32),
    glass:{...finish(glass,relief(glass,.11),.105,1.54),ior:1.52},
    lens:finish(glass,relief(classic.reflector.image,.7),.22,1.03),
    woodBlock:finish(pressed,relief(pressed,1.15),.98,.45),
    carton:finish(paper(classic.carton),paperGrain,.98,.39),
    cardboardEdge:finish(kraft,paperGrain,.98,.39),
    lid:finish(paper(classic.lid),paperGrain,.96,.39),
    tape:finish(tape,relief(tape,.44),.31,1.1)
  }
  styles.guard=styles.ceiling=styles.enamel
  styles.chrome={...styles.metal,roughness:.19,envMapIntensity:4.7,normalScale:new THREE.Vector2(.2,.2)}
  styles.lacquer={...styles.enamel,clearcoat:.6,clearcoatRoughness:.23}
  for(let i=0;i<3;i++) {
    const wood=pine(i)
    styles['wood'+i]=finish(wood,relief(wood,1.12),.86,.48)
  }
  // Bake wear into the maps once. A mark affects gloss independently of pigment.
  function industrial() {
    const next={...styles}
    const packed=t=>({aoMap:t,roughnessMap:t,metalnessMap:t})
    function copy(t,w=t.image.width,h=t.image.height) {
      return canvas(w,h,c=>c.drawImage(t.image,0,0,w,h))
    }
    // Start from clean concrete. The legacy floor already has skid marks
    // baked into both its colour and its roughness, in the old slab UVs.
    const slab=canvas(2048,2048,(c,w,h)=>{
      grain(c,w,h,196,48)
      for(const size of [16,64,256]) {
        const layer=canvas(size,size,(g,a,b)=>grain(g,a,b,185,146))
        c.globalAlpha=.16
        c.drawImage(layer,0,0,w,h)
      }
      c.globalAlpha=1
      c.fillStyle=gradient(c,[[0,'#2b2c2f68'],[.13,'#fff6d623'],[.5,'#b2956826'],
        [.86,'#fff6d620'],[1,'#2b2c2f68']],w,0)
      c.fillRect(0,0,w,h)
    })
    const satin=canvas(1024,1024,(c,w,h)=>{
      c.fillStyle=c.createPattern(stone.aoMap.image,'repeat')
      c.fillRect(0,0,w,h)
    })
    for(const [target,key] of [[slab,'diff'],[satin,'arm']]) {
      const c=target.getContext('2d'),size=target.width
      c.globalAlpha=key==='diff'?.31:.62
      for(let y=0;y<6;y++) for(let x=0;x<4;x++) {
        const a=Math.round(y*size/6),b=Math.round((y+1)*size/6)
        c.drawImage(photos.concrete[key],x*size/4,a,size/4,b-a)
      }
    }
    const orm=satin.getContext('2d'),pixels=orm.getImageData(0,0,1024,1024)
    // Only the two clear longitudinal aisles are burnished. Fade out at
    // the approaches. The tyre spacing and width are those of the truck.
    for(let y=0;y<satin.height;y++) {
      const z=annexNorth+(y+.5)*(depotPlan.bottom-annexNorth)/satin.height
      const traffic=THREE.MathUtils.smoothstep(z,annexNorth+3.5,annexNorth+7)
        *(1-THREE.MathUtils.smoothstep(z,-6,-2))
      for(let x=0;x<satin.width;x++) {
        const i=4*(y*satin.width+x)
        const lane=Math.abs(Math.abs(((x+.5)/satin.width*2-1)*sideWall)-aisleX)
        const polish=traffic*(1-THREE.MathUtils.smoothstep(Math.abs(lane-halfTrack),0,treadWidth))
        pixels.data[i+1]=Math.min(230,85+pixels.data[i+1]*.61)-24*polish
        pixels.data[i+2]=0
      }
    }
    orm.putImageData(pixels,0,0)
    const normal=texture(photos.concrete.nor,false,4)
    normal.repeat.y=6
    next.concrete=finish(slab,{normalMap:normal,...packed(texture(satin,false))},.87)
    for(let i=0;i<3;i++) {
      const name='wood'+i,base=styles[name]
      function strip(key) {
        return canvas(128,512,c=>{
          c.translate(128,0)
          c.rotate(Math.PI/2)
          c.drawImage(photos.pine[key],0,80+i*310,1024,180,0,0,512,128)
        })
      }
      const board=copy(base.map,128,512),c=board.getContext('2d')
      c.globalAlpha=.22+i*.07
      c.drawImage(strip('diff'),0,0)
      c.globalAlpha=1
      // End grain occupies the last 40 pixels of the atlas.
      for(let r=9;r<150;r+=3+rand()*4) {
        c.beginPath()
        c.ellipse(32,530,r*1.3,r*.39,0,0,2*Math.PI)
        c.strokeStyle='#532b1340'
        c.stroke()
      }
      const grain=strip('nor'),g=grain.getContext('2d'),n=g.getImageData(0,0,128,512)
      const damp=strip('arm'),d=damp.getContext('2d'),a=d.getImageData(0,0,128,512)
      for(let k=0;k<n.data.length;k+=4) {
        // Clockwise in canvas space means -90° in tangent space.
        const x=n.data[k]
        n.data[k]=n.data[k+1]
        n.data[k+1]=255-x
        a.data[k+1]=105+.53*a.data[k+1]-i*12
        a.data[k+2]=0
      }
      g.putImageData(n,0,0)
      d.putImageData(a,0,0)
      next[name]=finish(board,{normalMap:texture(grain,false),...packed(texture(damp,false))},.92,.48)
    }
    // Most of the building and cab use the same painted steel. Neither a
    // long beam nor a lacquered body panel should inherit bumper abrasions.
    const coat=canvas(256,256,(c,w,h)=>grain(c,w,h,248,12))
    next.enamel=finish(coat,relief(coat,.28),.46,.68)
    next.lacquer={...styles.lacquer,...next.enamel}
    const lining=canvas(1024,128,(c,w,h)=>{
      grain(c,w,h,246,6)
      for(let x=0;x<w;x+=32) {
        c.fillStyle='#ced3d7'
        c.fillRect(x,0,1,h)
        c.fillStyle='#ffffff'
        c.fillRect(x+1,0,1,h)
      }
    })
    next.ceiling=finish(lining,relief(lining,.36),.81,.46)

    // Only the small corner guards and dock bumpers expose metal.
    const guard=copy(next.enamel.map),guardMask=copy(next.enamel.aoMap)
    for(const side of [-1,1]) for(let i=0;i<8;i++) {
      const w=2+rand()*7,h=1+rand()*2,x=side<0?2:guard.width-w-2
      const y=guard.height*(.2+.65*rand())
      for(const target of [guard,guardMask]) {
        const c=target.getContext('2d')
        c.fillStyle=target===guard?'#a89f90':'#efa992'
        c.fillRect(x,y,w,h)
      }
    }
    next.guard=finish(guard,{normalMap:next.enamel.normalMap,...packed(texture(guardMask,false))},.52,.98,1)

    // Parallel friction marks on the sliding faces of the forks.
    const blade=copy(styles.blade.map),polished=copy(styles.blade.aoMap)
    for(let i=0;i<36;i++) {
      const x=rand()*385,y=12+rand()*104,length=26+rand()*95
      for(const target of [blade,polished]) {
        const c=target.getContext('2d')
        c.fillStyle=target===blade?'#ffffff30':'#ff73ff70'
        c.fillRect(x,y,length,.85)
      }
    }
    next.blade={...styles.blade,map:texture(blade),...packed(texture(polished,false))}

    // Tread dust follows the rolling surface, never the rubber gaskets.
    const tread=copy(styles.tread.map),dust=tread.getContext('2d')
    dust.fillStyle=gradient(dust,[[0,'#b49e7900'],[.24,'#b49e791a'],[.76,'#b49e791a'],[1,'#b49e7900']],0,tread.height)
    dust.fillRect(0,0,tread.width,tread.height)
    next.tread={...styles.tread,map:texture(tread)}

    // The box map wraps all four sides. Only the lid has both straps
    // across its full length. Leave the sides and handling symbols clear.
    for(const name of ['carton','lid']) {
      const base=styles[name],paper=copy(base.map),c=paper.getContext('2d')
      const w=paper.width,h=paper.height
      if(name==='lid') for(const s of [-1,1]) {
        const x=w*(.5+s*.38/1.27),r=w*.055/1.27/2
        c.fillStyle='#63390924'
        c.fillRect(x-r-3,0,2*r+6,h)
      }
      for(const x of [0,w]) for(const y of [0,h]) {
        const fold=c.createRadialGradient(x,y,0,x,y,27)
        fold.addColorStop(0,'#74451b57')
        fold.addColorStop(1,'#74451b00')
        c.fillStyle=fold
        c.fillRect(x-27,y-27,54,54)
      }
      next[name]={...base,map:texture(paper)}
    }
    return next
  }
  const shared=new Set(Object.values(classic)),textures=new Set()
  for(const style of Object.values(styles)) {
    for(const t of [style.map,style.normalMap,style.aoMap]) if(!shared.has(t)) textures.add(t)
  }
  return {styles,probe,textures,industrial}
}

// Make a bevel in metres, then normalise to the unit cube used by the game.
// Position, scale, support points and collision shapes remain unchanged.
function workshopShape(mesh,enhanced) {
  const {x:w,y:h,z:d}=mesh.scale
  const blade=mesh.userData.blade
  const r=Math.min(mesh.userData.bevel,Math.min(w,h,d)*.45)
  const board=mesh.material.userData.surface?.startsWith('wood') && d>1
  const shape=new THREE.BoxGeometry(1,1,1,blade?4:3,3,3)
  const {position,normal,uv}=shape.attributes
  const size=mesh.scale,point=new THREE.Vector3(),n=new THREE.Vector3()
  for(let i=0;i<position.count;i++) {
    point.fromBufferAttribute(position,i)
    n.set(0,0,0)
    for(const key of ['x','y','z']) {
      const t=point[key],sign=Math.sign(t)
      if(blade && key==='x' && t===0) {
        point.x=.31
        continue
      }
      if(Math.abs(t)>.4) n[key]=sign
      point[key]=sign*(.5-r/size[key])
    }
    n.normalize()
    for(const key of ['x','y','z']) point[key]+=r*n[key]/size[key]
    if(blade) {
      // The top stays level. Only the underside and sides taper at the nose.
      const tip=Math.max(0,(point.x-.31)/.19)
      point.y+=tip*(.5-point.y)*.65
      point.z*=1-.18*tip
      if(n.y<-.9 && tip>0) n.x+=.65*h/(.19*w)
    }
    const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i)
    if(board && nx) uv.setXY(i,.5+nx*point.y*.39,.5+point.z)
    else if(board && nz) uv.setXY(i,.5+nz*point.x,.5+point.y*.14)
    else uv.setXY(i,.5+(nx?-nx*point.z:nz?nz*point.x:point.x),.5+(ny?-ny*point.z:point.y))
    if(board && enhanced) uv.setY(i,nz?.04+point.y*.068:.09+.91*uv.getY(i))
    n.multiply(size).normalize()
    position.setXYZ(i,point.x,point.y,point.z)
    normal.setXYZ(i,n.x,n.y,n.z)
  }
  return shape
}

// Keep the classic material intact. PBR variants share its editable colours
// and transfer live transparency and beacon state when changing presets.
function createGraphics(renderer,classic,cube) {
  const originals=new WeakMap(),variants=new Map(),shapes=new Map()
  const byMap=new Map(['carton','lid','upright','siding','shutter','tread','hazard','badge'].map(k=>[classic[k],k]))
  byMap.set(classic.slab,'concrete')
  byMap.set(classic.paper,'strap')
  byMap.set(classic.steelGrain,'enamel')
  let library=null,lighting=null,detailed=false,enhanced=false,advanced
  const photos={concrete:{},pine:{}}
  let loaded=0
  if(!window.quaiLan?.server && location.protocol!=='about:') for(const [kind,id] of [['concrete','concrete_floor_02'],['pine','coated_pine']]) {
    for(const [key,file] of [['diff',kind==='pine'?'diff_1k':'diff_2k'],['arm','arm_1k'],['nor','nor_gl_1k']]) {
      const img=photos[kind][key]=new Image()
      img.onload=()=>{if(++loaded===6) dirty=true}
      img.src='pbr/'+id+'_'+file+'.jpg'
    }
  }

  function original(m) {return originals.get(m) || m}
  function transfer(from,to) {
    to.opacity=from.opacity
    to.visible=from.visible
    to.depthWrite=from.depthWrite
    to.transparent=from.transparent
    to.emissiveIntensity=from.emissiveIntensity
  }
  function active(m) {
    if(!detailed) return original(m)
    if(variants.has(m)) return variants.get(m)
    if(!m.isMeshPhongMaterial && !m.isMeshLambertMaterial) return m
    const name=m.userData.surface || byMap.get(m.map)
    if(!name) return m
    const style=(enhanced?advanced:library.styles)[name]
    const options={...style,envMap:lighting.texture,emissiveMap:m.emissiveMap,side:m.side}
    const pbr=style.ior || style.clearcoat?new THREE.MeshPhysicalMaterial(options):new THREE.MeshStandardMaterial(options)
    pbr.userData.surface=name
    pbr.color=m.color
    pbr.emissive=m.emissive
    transfer(m,pbr)
    indirect.bind(pbr)
    variants.set(m,pbr)
    originals.set(pbr,m)
    return pbr
  }
  function update(list) {
    for(let i=0;i<list.length;i++) list[i]=active(list[i])
  }
  function apply(root) {
    root.traverse(mesh=>{
      if(!mesh.isMesh) return
      if(mesh.userData.detail) mesh.visible=detailed && !mesh.userData.bare
      if(mesh.userData.slab) {
        const shape=enhanced?mesh.userData.slab:detailed?mesh.userData.plain:cube
        if(mesh.geometry!==cube && mesh.geometry!==shape) mesh.geometry.dispose()
        mesh.geometry=shape
      }
      if(mesh.userData.planks) mesh.material=mesh.userData.planks[Number(enhanced)]
      if(mesh.userData.bevel) {
        const key=[enhanced,mesh.userData.blade,mesh.userData.bevel,...mesh.scale.toArray()].join('/')
        if(detailed && !shapes.has(key)) shapes.set(key,workshopShape(mesh,enhanced))
        mesh.geometry=detailed?shapes.get(key):cube
        for(const child of mesh.children) if(child.userData.depthPass) child.geometry=mesh.geometry
      }
      mesh.material=active(mesh.material)
    })
  }
  function select(enabled,scene,quality) {
    const use=enabled && quality==='4' && loaded===6
    if(enabled===detailed && use===enhanced) return false
    if(enabled) library??=warehouseSurfaces(renderer,classic,photos)
    if(use && !advanced) {
      advanced=library.industrial()
      for(const style of Object.values(advanced))
        for(const t of [style.map,style.normalMap,style.aoMap]) library.textures.add(t)
    }
    enhanced=use
    if(enabled===detailed) {
      const selected=use?advanced:library.styles
      for(const m of variants.values()) {
        m.setValues(selected[m.userData.surface])
        m.needsUpdate=true
      }
      const keep=new Set(Object.values(selected).flatMap(s=>[s.map,s.normalMap,s.aoMap]))
      for(const t of library.textures) if(!keep.has(t)) t.dispose()
    } else if(enabled) {
      // One filtered environment for every camera, with progressively wider
      // reflection lobes for rough surfaces. No extra scene pass per frame.
      const generator=new THREE.PMREMGenerator(renderer)
      lighting=generator.fromCubemap(library.probe)
      generator.dispose()
      library.probe.dispose()
    } else {
      for(const [base,pbr] of variants) {
        transfer(pbr,base)
        pbr.dispose()
      }
      variants.clear()
      lighting.dispose()
      lighting=null
      for(const t of library.textures) t.dispose()
      for(const g of shapes.values()) g.dispose()
      const fittings=new Set()
      scene.traverse(mesh=>{if(mesh.userData.detail) fittings.add(mesh.geometry)})
      for(const g of fittings) g.dispose()
    }
    detailed=enabled
    apply(scene)
    return true
  }
  // The remote forklift can disappear while this preset remains active.
  function disposeCopy(base) {
    variants.get(base)?.dispose()
    variants.delete(base)
    base.dispose()
  }
  return {select,original,active,apply,update,disposeCopy,get enhanced(){return enhanced},get detailed(){return detailed}}
}

// Bake small fittings by material. A whole bank of bolts costs one draw call.
// Instances share the baked geometry, including all 176 possible pallet slots.
const workshopParts=new Map()
function detailParts(parent,key,build) {
  if(!workshopParts.has(key)) {
    const groups=new Map()
    const block=new THREE.BoxGeometry()
    const cylinders=new Map()
    const matrix=new THREE.Matrix4(),normalMatrix=new THREE.Matrix3()
    const rotation=new THREE.Quaternion(),point=new THREE.Vector3()
    function add(shape,x,y,z,w,h,d,finish,rx=0,ry=0,rz=0) {
      const m=material(finish)
      if(!groups.has(m)) groups.set(m,{position:[],normal:[],uv:[],index:[]})
      const batch=groups.get(m)
      const offset=batch.position.length/3
      rotation.setFromEuler(new THREE.Euler(rx,ry,rz))
      matrix.compose(point.set(x,y,z),rotation,new THREE.Vector3(w,h,d))
      normalMatrix.getNormalMatrix(matrix)
      const {position,normal,uv}=shape.attributes
      for(let i=0;i<position.count;i++) {
        point.fromBufferAttribute(position,i).applyMatrix4(matrix)
        batch.position.push(point.x,point.y,point.z)
        point.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix)
        batch.normal.push(point.x,point.y,point.z)
        batch.uv.push(uv.getX(i),uv.getY(i))
      }
      for(const i of shape.index.array) batch.index.push(offset+i)
    }
    function bar(...a) {add(block,...a)}
    function pin(x,y,z,r,h,m,axis='y',sides=8) {
      if(!cylinders.has(sides)) cylinders.set(sides,new THREE.CylinderGeometry(1,1,1,sides))
      add(cylinders.get(sides),x,y,z,r,h,r,m,axis==='z'?Math.PI/2:0,0,axis==='x'?Math.PI/2:0)
    }
    build(bar,pin,add)
    const parts=[]
    for(const [m,batch] of groups) {
      const geometry=new THREE.BufferGeometry()
      for(const channel of ['position','normal','uv'])
        geometry.setAttribute(channel,new THREE.Float32BufferAttribute(batch[channel],channel==='uv'?2:3))
      geometry.setIndex(batch.index)
      parts.push({geometry,m})
    }
    workshopParts.set(key,parts)
  }
  for(const {geometry,m} of workshopParts.get(key)) {
    const mesh=new THREE.Mesh(geometry,m)
    mesh.userData.detail=true
    mesh.visible=false
    mesh.receiveShadow=true
    parent.add(mesh)
  }
}

function parcelDetails(pallet,carton) {
  detailParts(pallet,'deck-nails',(bar,pin)=>{
    const nail=material(0x756657,'metal')
    for(let i=-3;i<=3;i++) for(const z of [-.665,.665])
      for(const dx of [-.054,.054]) pin(i*.2+dx,.3206,z,.009,.002,nail,'y',6)
  })
  detailParts(carton,'packing',bar=>{
    // Seal the top seam and fold the tape down the two end panels.
    const tape=material(0xf6c679,'tape'),fold=material(0xb2793d,'cardboardEdge')
    bar(0,.522,0,.132,.003,1.272,tape)
    for(const side of [-1,1]) {
      bar(0,.44,side*.636,.132,.164,.003,tape)
      for(const z of [-1,1]) bar(.611*side,.0,.634*z,.008,1.018,.004,fold)
    }
  })
  // A metal crimp on each coloured packing strap. It disappears with it.
  for(const strap of carton.children.slice(1,3)) {
    detailParts(strap,'strap-crimp',(bar)=>{
      const clip=material(0x969da0,'metal')
      for(const s of [-1,1]) {
        bar(0,.288,s*.501,.98,.052,.004,clip)
        for(const y of [.274,.288,.302]) bar(0,y,s*.504,.81,.005,.003,clip)
      }
    })
  }
}

// Observation windows in the moving slats, with a projecting rubber gasket,
// an inset pane and a separate aluminium retaining lip.
function doorHardware(panel,sideways,index) {
  const horizontal=sideways?'in':'out'
  detailParts(panel,horizontal+(index===7?'window':index===0?'foot':'slat'),bar=>{
    const iron=material(0x647481,'metal'),glazing=material(0x91c8db,'glass')
    const seal=material(0x1b2b35,'rubber')
    const strip=(u,v,t,w,h,d,m)=>sideways?bar(t,v,u,d,h,w,m):bar(u,v,t,w,h,d,m)
    for(const s of [-1,1]) {
      strip(.448*s,0,.53,.027,.88,.12,iron)
      for(const v of [-.28,.28]) strip(.448*s,v,.61,.011,.13,.06,seal)
    }
    if(index===7) for(const u of [-.27,0,.27]) {
      strip(u,0,.54,.217,.955,.14,seal)
      strip(u,0,.621,.201,.82,.055,iron)
      strip(u,0,.656,.193,.74,.043,glazing)
    }
    if(index===0) strip(0,-.39,.53,.99,.19,.16,seal)
  })
}
function dockHardware(parent,key,x,z,yaw) {
  // Local +Z points into the warehouse. Sockets and bumpers sit outside the
  // conveyor path and move with the corresponding dock when it is expanded.
  const frame=new THREE.Group()
  frame.position.set(x,0,z)
  frame.rotation.y=yaw
  parent.add(frame)
  const incoming=key==='in',half=incoming?1.41:1.86
  detailParts(frame,'dock-'+key,(bar,pin)=>{
    const graphite=material(0x18272e,'rubber'),chrome=material(0xa6b8bf,'metal')
    const rail=material(0x405460,'metal'),paint=material(0xffb211,'guard')
    const w=2*half-.19
    bar(0,.016,-.05,w,.018,.31,rail)
    for(let i=-20;i<=20;i++) bar(i*w/42,.027,-.05,.027,.008,.215,graphite)
    for(const s of [-1,1]) {
      const line=half*s
      bar(line,1.87,.124,.163,1.58,.086,rail)
      bar(line-s*.051,1.84,.177,.019,1.58,.024,chrome)
      bar(line,.573,.16,.227,1.085,.14,graphite)
      for(let i=0;i<5;i++) {
        bar(line,.147+i*.207,.238,.192,.075,.025,paint,0,0,-s*.29)
        bar(line,1.2+i*.314,.175,.1,.047,.03,chrome)
      }
      for(const y of [.068,1.07,1.24,2.52]) {
        pin(line,y,.251,.028,.022,chrome,'z',6)
        pin(line,y,.264,.011,.008,graphite,'z',6)
      }
      // Glass running lights recessed into the lintel.
      const lx=s*(half-.19),ly=incoming?3:3.32
      bar(lx,ly,.23,.49,.18,.09,graphite)
      bar(lx,ly,.285,.412,.101,.031,0xffffef)
      for(let j=-2;j<=2;j++) bar(lx+j*.077,ly,.307,.009,.116,.014,chrome)
    }
  })
}
function rackHardware(frame,parent,z,levels) {
  const feet=new THREE.Group()
  feet.position.z=z
  parent.add(feet)
  detailParts(feet,'rack-anchors',(bar,pin)=>{
    const base=material(0x4c5961,'metal'),head=material(0xc8c8bc,'metal')
    for(let i=-3;i<=3;i++) for(const side of [-1,1]) {
      const x=i*spacing,rail=side*(halfDepth-.055)
      bar(x,.046,rail,.293,.029,.33,base)
      for(const dx of [-.106,.106]) pin(x+dx,.068,rail+side*.12,.021,.022,head,'y',6)
      for(const y of [.115,.31]) bar(x,y,rail+side*.077,.144,.068,.015,0x263645)
    }
  })
  // Each frame has its own fade materials. Keep the fittings in that frame.
  detailParts(frame,'rack-'+z,(bar,pin)=>{
    const lip=material(0x3c596a,'metal'),head=material(0xd8dee0,'metal')
    for(const y of levels.slice(1)) {
      const beamY=ground+y-deck/2
      for(let i=-3;i<=3;i++) {
        const x=i*spacing
        for(const gy of [-.054,.054]) pin(x,beamY+gy,z+halfDepth+.018,.025,.02,head,'z',6)
        if(i===3) continue
        bar(x+spacing/2,beamY-.058,z+halfDepth+.025,spacing-.28,.022,.019,lip)
        bar(x+spacing/2,beamY+.065,z+halfDepth+.024,spacing-.28,.013,.017,head)
        for(let j=1;j<=6;j++) {
          const u=x+j*spacing/7
          bar(u,ground+y+.001,z,.012,.002,2.03,lip)
          bar(u,ground+y-deck-.01,z,.073,.023,2.01,lip)
        }
      }
    }
  })
}

function truckHardware(truck,mastFrame,forks,wheel) {
  const aluminium=material(0xb7c4c6,'metal'),rail=material(0x5d6e7c,'metal')
  const graphite=material(0x24303a,'resin'),seal=material(0x151b21,'rubber')
  // These follow the same joints as the lift and the steering wheel. The
  // counterweight grille and tread plates belong to both the local and LAN cab.
  detailParts(truck,'truck',(bar,pin)=>{
    for(const s of [-1,1]) {
      for(const x of [-.67,.56]) {
        bar(x,1.05,.555*s,.11,.14,.014,rail)
        for(const y of [1.01,1.09]) pin(x,y,.565*s,.016,.018,aluminium,'z',6)
        for(const h of [1.17,1.71]) {
          bar(x,h,.51*s,.097,.038,.098,rail)
          pin(x-.051,h,.51*s,.011,.012,aluminium,'x',6)
        }
      }
      for(let i=0;i<8;i++) bar(-.252+.055*i,.34,.573*s,.026,.008,.113,aluminium)
      for(let i=0;i<7;i++) bar(-1.22,.825+.038*i,.347*s,.025,.014,.1,graphite)
      bar(-.869,.766,s*.615,.492,.043,.018,graphite)
      bar(-.889,.766,s*.626,.359,.009,.009,aluminium)
      for(const x of [-1.12,-.64]) pin(x,.762,s*.628,.013,.018,aluminium,'z',6)
      // Amber indicators, lamp seals and bumper guards.
      bar(-1.25,1.015,.405*s,.014,.024,.139,0xff9720)
      for(const z of [.24,.46]) pin(-1.26,.735,z*s,.023,.02,rail,'x',6)
      for(let i=0;i<4;i++) bar(-1.215,.883+.037*i,.24*s,.014,.013,.024,aluminium)
    }
    pin(-1.267,.684,0,.065,.057,rail,'x',16)
    pin(-1.299,.684,0,.036,.014,seal,'x',16)
  })
  detailParts(mastFrame,'mast',(bar,pin)=>{
    for(const s of [-1,1]) {
      // Twin lift chains, guide flanges and hydraulic fittings either side
      // of the driver's sight line.
      const z=s*.465
      bar(.899,1.18,z,.019,2.1,.033,seal)
      for(let j=0;j<35;j++) {
        const y=.161+j*.06
        for(const a of [-1,1]) bar(.887,y,z+a*.012,.013,.049,.008,rail)
        bar(.887,y+.018,z,.017,.007,.033,aluminium)
      }
      for(const y of [.29,.865,1.43,2.06]) {
        bar(.93,y,s*.445,.052,.045,.112,graphite)
        pin(.896,y,s*.418,.014,.023,aluminium,'x',6)
      }
      for(const y of [.843,.883,2.107]) {
        pin(.835,y,s*.4,.034,.027,rail,'y',12)
        pin(.835,y+.015,s*.4,.034,.008,aluminium,'y',12)
      }
    }
  })
  detailParts(forks,'fork-locks',(bar,pin)=>{
    for(const s of [-1,1]) {
      bar(-.071,.24,s*.305,.079,.208,.133,rail)
      for(const y of [.18,.29]) pin(-.116,y,s*.305,.021,.023,aluminium,'x',6)
      bar(-.005,.506,s*.305,.118,.053,.138,rail)
      pin(.009,.551,s*.305,.029,.056,aluminium)
    }
  })
  detailParts(wheel,'wheel',(bar,pin,add)=>{
    const rim=new THREE.TorusGeometry(.164,.0196,10,64,.28)
    for(let i=0;i<3;i++) {
      const a=i*Math.PI*2/3
      const x=Math.sin(a),y=-Math.cos(a)
      bar(.1*x,.1*y,.011,.021,.092,.008,rail,0,0,a)
      for(const r of [.068,.127]) pin(x*r,y*r,.017,.005,.006,aluminium,'z',6)
      add(rim,0,0,0,1,1,1,seal,0,0,a-1.71)
    }
    // Raised central horn with a chrome ring and a small horn symbol.
    add(new THREE.TorusGeometry(.043,.0028,6,40),0,0,.022,1,1,1,aluminium)
    pin(0,0,.049,.027,.009,graphite,'z',32)
    bar(-.008,0,.054,.009,.01,.002,aluminium)
    for(const s of [-1,1]) {
      bar(0,s*.007,.054,.014,.0025,.001,aluminium,0,0,s*.64)
      bar(.014,s*.005,.054,.002,.006,.001,aluminium,0,0,s*.36)
    }
    bar(.006,0,.054,.0025,.024,.001,aluminium)
    const spin=cabFit.wheel.spinner
    pin(spin.x,spin.y,spin.z+.022,.022,.021,rail,'z',24)
    pin(spin.x,spin.y,spin.z+.034,.017,.004,graphite,'z',24)
  })
}

// Les modèles classique et GLB partagent les mêmes axes mécaniques. Seul
// le socle est fourni par le GLB, afin qu'aucune poignée fixe ne subsiste.
function createCabControls(parent,base) {
  const black=material(0x121c25,'rubber'),resin=material(0x273945,'resin')
  const chrome=material(0xb5c4cc,'chrome'),amber=material(0xffae19,'resin')
  const red=material(0xfd291b,'resin')
  if(base) {
    panelBox(base,.238,.995,.509,.201,.176,.206,.014,resin)
    panelBox(base,.216,1.082,.509,.144,.015,.193,.006,steel)
  }
  function group(parent,name,x,y,z) {
    const g=new THREE.Group()
    g.name=name
    g.position.set(x,y,z)
    parent.add(g)
    return g
  }
  const node=group(parent,'Commandes de conduite',0,1.0895,0)
  // Hors cabine, l'intérieur détaillé (et donc son socle) est masqué.
  const support=box(node,.238,-.092,.509,.201,.184,.206,resin)
  // Sur les postes debout, raccorder le pupitre au montant du garde-corps.
  const bracket=box(node,.091,-.090,.488,.183,.055,.086,resin)
  // Profils de révolution en millimètres, du bas vers le haut.
  function turned(parent,finish,profile) {
    return part(parent,0,0,0,finish,new THREE.LatheGeometry(
      profile.map(([h,r])=>new THREE.Vector2(r/1000,h/1000)),24))
  }
  function stem(name,x,z) {
    const ring=group(node,'Embase '+name,x,0,z)
    turned(ring,black,[[0,38],[5,38],[9,36],[11,29],[12,0]])
    const pivot=group(ring,name,0,.011,0)
    const folds=[[-8,28]]
    for(let i=0;i<5;i++) {
      const y=i*9,r=34-i*3.7
      folds.push([y,r],[y+3,r],[y+7,r-6])
    }
    turned(pivot,black,folds)
    turned(pivot,chrome,[[41,13],[44,17],[53,17],[56,11],[114,11]])
    return pivot
  }
  const selector=stem('Sélecteur de marche',.193,.557)
  const hydraulic=stem('Commande de hauteur',.236,.451)
  const pushOnly=group(node,'Poussoir fixe',.236,0,.451)
  turned(pushOnly,resin,[[0,38],[29,38],[34,36],[38,31],[38,0]])
  turned(pushOnly,chrome,[[24,38],[25,39],[28,39],[29,38]])
  // Le bouton coulisse dans la couronne ambre, sur le manche ou le pupitre.
  const handle=group(node,'Poignée de prise',0,0,0)
  turned(handle,black,[[0,13],[9,23],[16,34],[20,35],[22,33],[24,35],
    [27,35],[29,33],[31,35],[35,35],[39,32],[44,32]])
  turned(handle,amber,[[37,34],[41,37],[56,37],[60,33],[60,25],[57,24],[47,24]])
  const button=turned(handle,red,[[44,23],[69,23],[73,21],[75,17],[76,0]])
  button.name='Bouton rouge'
  // La grille est incrustée dans la face du pommeau, inclinée vers le siège.
  const knob=instrument(0,.15,0,-.55,selector)
  knob.rotation.y-=.28
  panelBox(knob,0,0,-.005,.074,.105,.065,.016,black)
  panelBox(knob,0,0,.026,.067,.098,.009,.004,chrome)
  panelBox(knob,0,0,.031,.064,.095,.008,.004,resin)
  const plate=document.createElement('canvas')
  plate.width=192
  plate.height=324
  const ctx=plate.getContext('2d'),texture=new THREE.CanvasTexture(plate)
  texture.colorSpace=THREE.SRGBColorSpace
  texture.anisotropy=4
  const grid=part(knob,0,0,.0356,new THREE.MeshBasicMaterial({map:texture}),new THREE.PlaneGeometry(.057,.088))
  grid.name='Grille 2 · 1 · R'
  function drawGrid(gear) {
    ctx.fillStyle='#0a1116'
    ctx.fillRect(0,0,192,324)
    ctx.font='900 96px sans-serif'
    ctx.textAlign='center'
    ctx.fillStyle='#8ca1af'
    ctx.fillRect(28,58,9,208)
    for(const [g,y,label] of [[2,58,'2'],[1,162,'1'],[-1,266,'R']]) {
      ctx.fillStyle=g===gear?(g===-1?'#ff7852':'#ffb82e'):'#acbcc3'
      ctx.beginPath()
      ctx.arc(32,y,g===gear?18:12,0,Math.PI*2)
      ctx.fill()
      if(g===gear) {
        ctx.beginPath()
        ctx.roundRect(58,y-49,123,98,17)
        ctx.fill()
      }
      ctx.fillStyle=g===gear?'#11191d':'#effaff'
      ctx.fillText(label,119,y+35)
    }
    texture.needsUpdate=true
  }
  // La pose est propre à chaque poste. Les cibles sont exprimées en mètres
  // dans le repère du châssis, en partant des pièces réellement animées.
  const hand={reach:0,selector:0,point:new THREE.Vector3(),axis:new THREE.Vector3()}
  const grip=new THREE.Vector3()
  function locate(out,part,height) {
    out.set(0,height,0)
    for(let p=part;p!==node;p=p.parent) out.applyQuaternion(p.quaternion).add(p.position)
    out.add(node.position)
  }
  function contact() {
    const fixed=pushOnly.visible
    locate(hand.point,selector,knob.position.y)
    locate(grip,fixed?button:handle,fixed?.076:.030)
    hand.point.lerp(grip,1-hand.selector)
    hand.point.y+=.045*Math.sin(Math.PI*hand.selector)
    hand.axis.set(0,1,0).applyQuaternion(selector.quaternion)
    if(fixed) grip.set(0,0,-1)
    else grip.set(0,1,0).applyQuaternion(hydraulic.quaternion)
    hand.axis.lerp(grip,1-hand.selector).normalize()
  }
  let vehicle,marked,last,moving=false,reach=0,across=0,hold=0
  let selected=0,stroke=0
  const smooth=t=>t*t*(3-2*t)
  function release() {
    moving=false
    hand.reach=reach=hold=stroke=across=selected=0
  }
  function reset() {
    vehicle=null
    release()
  }
  function update(gear,axis,pressed,id,now=performance.now(),occupied=true) {
    const change=vehicle!==id
    const dt=change?0:clamp((now-last)/1000,0,.06)
    last=now
    support.visible=!base || !interior.visible
    if(change) {
      vehicle=id
      const only=id==='elec' || id==='tracteur'
      bracket.visible=id==='elec' || id==='gerbeur'
      hydraulic.parent.visible=!only
      pushOnly.visible=only
      const mount=only?pushOnly:hydraulic
      mount.add(handle)
      handle.position.y=only?.031:.099
    }
    if(marked!==gear) {
      marked=gear
      drawGrid(gear)
    }
    if(pushOnly.visible) axis=0
    const shift=gear===2?-.31:gear===-1?.31:0,travel=-.014*pressed
    if(change || !occupied) {
      release()
      selector.rotation.z=shift
      hydraulic.rotation.z=-.305*axis
      button.position.y=travel
      return
    }

    // On rejoint la poignée avant de la déplacer. Une course courte peut
    // déjà être terminée à l'arrivée de la main. Conserver son impulsion.
    if(axis) stroke=axis
    const height=-.305*stroke
    const shifting=selector.rotation.z!==shift
    const lifting=hydraulic.rotation.z!==height || button.position.y!==travel
    const busy=selected?shifting:lifting
    if(!busy) {
      if(lifting) selected=0
      else if(shifting) selected=1
      else if(axis) selected=0
    }
    if(shifting || lifting || axis) hold=.16
    else hold=Math.max(0,hold-dt)
    if(!reach) across=selected
    across=approach(across,selected,dt/.14)
    reach=approach(reach,hold?1:0,dt/.21)
    hand.reach=smooth(reach)
    hand.selector=smooth(across)
    if(reach===1 && across===selected) {
      if(selected) selector.rotation.z=approach(selector.rotation.z,shift,dt*3.1)
      else {
        hydraulic.rotation.z=approach(hydraulic.rotation.z,height,dt*2.8)
        button.position.y=approach(button.position.y,travel,dt*.16)
        if(hydraulic.rotation.z===height) stroke=axis
      }
    }
    if(reach) contact()
    // Une main immobile sur le levier n'exige plus de rendu supplémentaire.
    moving=shifting || lifting || across!==selected || reach!==(hold?1:0) || (!axis && hold>0)
  }
  return {node,update,reset,hand,get moving(){return moving}}
}

function cabinHardware(parent,cluster,mirrors) {
  const black=material(0x101921,'rubber'),resin=material(0x263542,'resin')
  const silver=material(0xb7c4c6,'metal')
  detailParts(parent,'console',(bar,pin)=>{
    // Recessed defroster vents and a bank of rocker switches.
    for(const side of [-1,1]) {
      bar(.479,.957,side*.204,.087,.019,.341,black)
      for(let i=0;i<11;i++) bar(.479,.97,side*(.058+i*.029),.068,.007,.009,resin,0,.22)
      for(const z of [.052,.373]) pin(.479,.971,side*z,.006,.007,silver,'y',6)
      for(let j=0;j<2;j++) {
        const z=side*(.365+j*.041)
        bar(.327,.965,z,.084,.03,.037,black)
        bar(.325,.987,z,.075,.025,.032,resin,0,0,.12)
        bar(.35,1.004,z,.012,.003,.021,j?0xffaf26:0xb6d5e0)
      }
    }
    // Centre console rail below the LCD.
    bar(.283,.956,.005,.115,.016,.076,resin)
    for(let i=0;i<5;i++) bar(.24+.022*i,.966,.005,.01,.005,.065,black)
    pin(.393,.96,.01,.027,.021,black,'y',20)
    pin(.393,.978,.01,.021,.021,0xd5351f,'y',20)
  })
  detailParts(cluster,'screen-bezel',(bar,pin)=>{
    for(const s of [-1,1]) {
      bar(0,.075*s,.03,.315,.006,.009,black)
      bar(.156*s,0,.03,.006,.155,.009,black)
      for(const t of [-1,1]) pin(.163*s,.08*t,.027,.004,.004,black,'z',6)
    }
    bar(0,.086,.036,.34,.01,.037,resin)
  })
  // The glass is a thin, low-opacity coat in front of live camera textures,
  // never a replacement for the moving mirror or instrument image.
  const coat=material(0xd2faff,'glass').clone()
  Object.assign(coat,{transparent:true,opacity:.105,depthWrite:false})
  for(const [mount,w,h] of [[cluster,.305,.143],...mirrors.map(m=>[m.mount,.305,.199])]) {
    const pane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),coat)
    pane.position.z=.031
    pane.userData.detail=true
    pane.visible=false
    mount.add(pane)
  }
  for(const {mount} of mirrors) detailParts(mount,'mirror-case',(bar,pin)=>{
    for(const s of [-1,1]){
      bar(0,.105*s,.032,.321,.009,.011,black)
      bar(.157*s,0,.032,.009,.211,.011,black)
      for(const t of [-1,1]) pin(.164*s,.112*t,.023,.004,.008,silver,'z',6)
    }
  })
}

// Clerestory glazing, steel mullions and an insulated service conduit.
// Back and side panels live in the same cutaway groups as the original walls.
function hallWindows(parent,x,z,yaw,length) {
  const group=new THREE.Group()
  group.position.set(x,0,z)
  group.rotation.y=yaw
  parent.add(group)
  detailParts(group,'clerestory-'+length,(bar,pin)=>{
    const frame=material(0x466071,'metal'),pane=material(0xadd7ed,'glass')
    pane.emissive.setHex(0x325464)
    const n=Math.floor((length-.4)/2.8),w=(length-.52)/n
    for(let i=0;i<n;i++) {
      const x=(i-(n-1)/2)*w
      bar(x,6.42,.156,w-.04,1.18,.076,frame)
      for(const s of [-1,1]) {
        bar(x+w*.245*s,6.42,.204,w*.47,1.04,.024,pane)
        bar(x+w*.245*s,6.39,.222,w*.47,.026,.029,frame)
      }
      bar(x,6.42,.222,.036,1.06,.048,frame)
      bar(x,7.23,.235,.12,.21,.24,frame)
    }
    bar(0,5.806,.211,length-.35,.066,.204,frame)
    bar(0,7.23,.333,length-.36,.084,.065,0xb84729)
  })
}
