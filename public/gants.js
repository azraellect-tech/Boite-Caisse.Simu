// One pair of patterns for the two operators, in both cameras. The cuff
// belongs to the sleeve. The palm pivots about the actual grip, in metres.
const workGloves=(()=>{
  const {PI,sin,cos,abs,min,max}=Math
  const patterns=new Map()
  let material
  function knit() {
    // UV islands, from bottom to top: back/palm, four fingers, thumb.
    // The seams, dipped coating and ribbing affect the relief as well as
    // the colour. Work in texels so all three maps have identical borders.
    const n=512,albedo=new Uint8Array(n*n*4),surface=new Uint8Array(n*n*4)
    const heights=new Float32Array(n*n),normals=new Uint8Array(n*n*4)
    const navy=[37,58,77],blue=[61,94,119],edge=[19,30,44],rubber=[37,43,51]
    const ochre=[255,153,22],tape=[213,224,220],thread=[151,171,174]
    let seed=1718
    for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
      const k=j*n+i,hand=j<256,thumb=j>=384
      const x=(i+.5)*(hand?1: .5)-(hand?256:128),d=abs(x)
      const y=hand?j:(j%128)*2
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const grain=(seed/4294967296-.5)
      const rib=sin(PI*(x*.5+abs((y%8)-4)*.26))
      const jacquard=sin(PI*y*.5+2*cos(x*PI*.5))
      let color=navy,light=1+.095*rib+.062*jacquard+.09*grain
      let h=.24*rib+.13*jacquard+.13*grain,rough=209
      // Curved latex dip around the palm, thumb web and fingertip pads.
      const dip=hand?100+15*cos(y*.027):min(thumb?87:56, (216-y)*.74+9)
      if(d>dip || !hand && y>218) {
        color=rubber
        const tread=(sin(.79*(x+y))+cos(.79*(x-y))>1.21)
        light=1+.22*grain-(tread?.19:0)
        h=.6+.42*grain-(tread?.37:0)
        rough=152+grain*35
      } else if(hand) {
        const panel=d-(60+17*sin((y-86)*.025))
        if(panel<0) color=blue
        if(abs(panel)<4 || abs(y-55)<4) color=edge,h=-.42
        if(abs(panel+8)<1.5 && (y%11)<7 || abs(y-63)<1.4 && abs(x)%12<8)
          color=thread,h=.58
        // Reinforced knuckles and a woven three-bar Quai 07 tab.
        if(y>174+.004*x*x) {
          color=edge
          if(y>181+.004*x*x) color=navy
          if(d<69 && y<210 && y>186+.003*x*x && ((x+72)%36)>4)
            color=rubber,h+=1,rough=144
        }
        const patch=max(d-46,abs(y-132)-29,(d+abs(y-132)-68)*.707)
        if(patch<4) {
          color=patch<0?edge:navy
          h+=patch<0?.65:-.3
          if(abs(y-132)<18 && abs(x-.32*(y-132))<26 && (x-.32*(y-132)+81)%18<12)
            color=ochre,h+=.56,rough=158
        }
        if(d>74 && d<89 && y>70 && y<162) {
          color=y<125?ochre:y<134?edge:tape
          h+=.43
          rough=147
        }
      } else {
        const joint=min(abs(y-101),abs(y-161))
        if(joint<4) color=edge,h-=.45
        else if(d<32 && y<185) color=blue
        if(d<28 && y>61 && y<87) color=ochre,h+=.28
        if(abs(d-42)<2 && y%16<10) color=thread,h+=.22
      }
      heights[k]=h
      for(let c=0;c<3;c++) albedo[4*k+c]=min(255,color[c]*light)
      albedo[4*k+3]=surface[4*k+3]=255
      surface[4*k+1]=rough
    }
    for(let k=0;k<n*n;k++) {
      const x=(heights[k-1]??0)-(heights[k+1]??0)
      const y=(heights[k-n]??0)-(heights[k+n]??0)
      const length=127/Math.sqrt(x*x+y*y+1)
      normals[4*k]=128+x*length
      normals[4*k+1]=128+y*length
      normals[4*k+2]=128+length
      normals[4*k+3]=255
    }
    function map(bytes,name) {
      const tex=new THREE.DataTexture(bytes,n,n)
      tex.name='Gants 07 · '+name
      tex.magFilter=THREE.LinearFilter
      tex.minFilter=THREE.LinearMipmapLinearFilter
      tex.anisotropy=4
      tex.generateMipmaps=tex.needsUpdate=true
      return tex
    }
    const dye=map(albedo,'maille et renforts')
    dye.colorSpace=THREE.SRGBColorSpace
    return new THREE.MeshStandardMaterial({name:'Gants de manutention 07',map:dye,
      normalMap:map(normals,'relief'),normalScale:new THREE.Vector2(.65,.65),
      roughness:1,roughnessMap:map(surface,'rugosité'),metalness:0})
  }

  // Local +X follows the metacarpals, +Y points to the index finger
  // and +Z to the back of the right hand. Mirror the whole last, including
  // its winding. The paths in mm describe joints, not separate capsules.
  function pattern(side,style) {
    const key=style+side
    if(patterns.has(key)) return patterns.get(key)
    const xyz=[],uv=[],faces=[],joins=[]
    function loft(path,type,count) {
      const start=xyz.length/3,step=count+1
      // The thumb opposes the other fingers. The rubber belongs on
      // its inside face, even when it is folded across the handle.
      const turn=type===2?(open?-PI/2:PI):0
      const shape=f=>type?f:Math.sign(f)*abs(f)**.8
      const lengths=[0]
      for(let i=1;i<path.length;i++) {
        const p=path[i],a=path[i-1]
        lengths.push(lengths[i-1]+Math.hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2]))
      }
      for(let r=0;r<path.length;r++) {
        const [x,y,z,w,h=w]=path[r]
        const a=path[max(0,r-1)],b=path[min(path.length-1,r+1)]
        // A parallel frame keeps the knuckle seam on the outside as
        // each finger curls through more than 180 degrees.
        const tilt=type?Math.atan2(b[2]-a[2],b[0]-a[0]):0
        const v=lengths[r]/lengths.at(-1),base=start+r*step
        joins.push([base,base+count])
        for(let i=0;i<=count;i++) {
          const t=i/count,angle=t*2*PI+turn
          const u=w*shape(sin(angle)),depth=-h*shape(cos(angle))
          xyz.push((x-sin(tilt)*depth)*.001,(y+u)*.001,side*(z+cos(tilt)*depth)*.001)
          uv.push(.012+.976*t,type?(type===1?.51:.76)+.23*v:.015+.47*v)
          if(!i || !r) continue
          const q=base+i,p=q-step
          if(side<0) faces.push(p-1,q-1,p,p,q-1,q)
          else faces.push(p-1,p,q-1,p,q,q-1)
        }
      }
    }
    const open=style==='free',pinch=style==='pinch',bar=style==='bar'
    const lift=open?0:pinch?14:bar?33:style==='plug'?55:39
    loft([[-87,0,lift*.30,0,0],[-81,0,lift*.33,23,17],[-65,1,lift*.59,37,23],
      [-43,3,lift*.92,45,24],[-20,2,lift,49,21],[-2,1,lift,50,19],
      [10,1,lift,48,17],[16,3,lift-1,43,12],[18,4,lift-3,0,0]],0,24)
    for(let i=0;i<4;i++) {
      const y=36-24*i,w=[12.3,12.6,11.8,10.6][i]
      const x=[1,4,0,-8][i],len=[.97,1.04,.96,.8][i],fan=[5,1,-2,-7][i]
      const trigger=style==='scan' && i===0
      const arc=open || pinch && i<2
      let path
      if(arc) {
        const curl=pinch?.46:.47+.19*i
        path=[[-10,1,1.16],[7,2,1.1],[23,0,1],[36,-4*curl,1.03],[41,-6*curl,.95],
          [57,-16*curl,.88],[62,-20*curl,.92],[70,-29*curl,.84],[74,-35*curl,.64],[76,-38*curl,.36],[77,-40*curl,0]]
        path=path.map(([dx,dz,r],k)=>[x+dx*len,y+fan*k/10,lift+dz*len,w*r,w*r*1.07])
      } else {
        const m=bar?.82:pinch?.72:style==='plug'?1.34:1
        path=[[-11,39,1.2],[11,39,1.14],[24,35,1.05],[32,26,1],[35,18,1.03],
          [35,7,.96],[34,-9,.93],[31,-19,.97],[25,-26,.91],[17,-31,.87],
          [9,-32,.75],[4,-32,.52],[1,-32,0]]
        path=path.map(([dx,dz,r],k)=>[dx*m+(trigger?6:0)-max(0,k-8)*(len-1)*11-(i===3?4:0),
          y+(trigger?3:-k*.23),dz*m,w*r,w*r])
      }
      loft(path,1,12)
    }
    // Broad thenar pad tapering to an opposable thumb. It crosses the
    // near side of a handle or meets the index to feed the webbing.
    const thumb=open?[[-76,6,0,0],[-61,16,-11,22],[-47,25,-20,22],[-33,34,-32,18],
      [-22,42,-38,15],[-6,47,-44,14],[6,47,-47,13],[14,46,-48,10],[18,44,-48,5],[19,43,-48,0]]:
      pinch?[[-74,6,5,0],[-57,14,-4,21],[-42,20,-21,20],[-23,27,-29,16],[-6,34,-29,14],
        [15,39,-24,14],[33,40,-18,13],[46,39,-13,11],[51,38,-11,6],[54,37,-10,0]]:
      [[-65,12,24,0],[-56,18,17,20],[-44,24,7,21],[-38,30,-9,17],[-34,36,-23,15],
        [-26,40,-32,14],[-14,41,-38,14],[-2,36,-42,13],[6,33,-43,11],[12,31,-43,7],[15,30,-43,0]]
    if(style==='plug') for(const p of thumb) {p[0]*=1.1;p[1]-=10;p[2]*=1.22}
    loft(thumb,2,16)
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3))
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
    g.setIndex(faces)
    g.computeVertexNormals()
    const normal=g.attributes.normal,v=new THREE.Vector3(),w=new THREE.Vector3()
    for(const [a,b] of joins) {
      v.fromBufferAttribute(normal,a).add(w.fromBufferAttribute(normal,b)).normalize()
      for(const i of [a,b]) normal.setXYZ(i,v.x,v.y,v.z)
    }
    g.name='Gant '+key
    patterns.set(key,g)
    return g
  }
  function sew(sleeve,side) {
    material??=knit()
    const hand=new THREE.Mesh(pattern(side,'free'),material)
    hand.name='Main '+(side>0?'droite':'gauche')
    hand.layers.mask=sleeve.layers.mask
    hand.castShadow=sleeve.castShadow
    hand.receiveShadow=sleeve.receiveShadow
    hand.position.y=-.331
    sleeve.add(hand)
    const rotation=new THREE.Quaternion(),frame=new THREE.Matrix4()
    const offset=new THREE.Vector3(),limit=new THREE.Quaternion(),rest=new THREE.Quaternion()
    const x=new THREE.Vector3(),y=new THREE.Vector3(),z=new THREE.Vector3()
    function fit(style,chest,arm,tool) {
      hand.geometry=pattern(side,style)
      if(style==='free') {
        hand.rotation.set(0,0,-PI/2)
        return
      }
      rotation.copy(sleeve.quaternion)
      if(arm) rotation.premultiply(arm.quaternion).premultiply(chest.quaternion)
      x.set(0,-1,0).applyQuaternion(rotation)
      // Rotate the fingers around the shaft, never with the spinning reel.
      if(style==='bar') y.set(0,0,-side)
      else {
        if(style==='plug') y.set(.53,.848,0).normalize()
        else y.set(0,1,0)
        if(tool) y.applyQuaternion(tool.quaternion)
      }
      z.crossVectors(x,y)
      if(z.lengthSq()<.001) z.crossVectors(x.set(1,0,0),y)
      z.normalize()
      x.crossVectors(y,z)
      frame.makeBasis(x,y,z)
      hand.quaternion.setFromRotationMatrix(frame).premultiply(rotation.invert())
      hand.rotateY(-side*.24)
      // During a long reach the forearm can become almost parallel to
      // the tool. Limit wrist flexion so the heel stays inside the cuff.
      offset.set(-.067,0,side*(style==='pinch'?.009:.022)).normalize().applyQuaternion(hand.quaternion)
      const flex=Math.acos(THREE.MathUtils.clamp(offset.y,-1,1))
      if(flex>.34) {
        limit.setFromUnitVectors(offset,THREE.Object3D.DEFAULT_UP)
        limit.rotateTowards(rest,.34)
        hand.quaternion.premultiply(limit)
      }
    }
    // The free span leaves the nip between thumb and index. Return
    // this point in sleeve space to either camera's arm solver.
    fit.webbing=out=>out.set(.049,.036,.003).applyQuaternion(hand.quaternion).add(hand.position)
    return fit
  }
  return {sew}
})()
