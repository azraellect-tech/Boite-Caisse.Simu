// Local axes in the depot: +X forward, +Z right. The root always stays at
// floor level. Only the skeleton moves, never the player's collision volume.
const operatorStride=fast=>1.30+.54*fast
const operatorRun=speed=>THREE.MathUtils.smoothstep(speed,1.66,3.04)
function createOperator(guest=false) {
  const {sin,cos,PI}=Math
  const link=.415,ankle=.084,hip=.907
  const {parts,material}=createOperator[guest?'visitor':'uniform'] ??= tailor()
  const model=new THREE.Group(),pelvis=new THREE.Group()
  model.name='Cariste 07'
  model.add(pelvis)
  function joint(parent,key,x,y,z) {
    const mesh=new THREE.Mesh(parts[key],material)
    mesh.position.set(x,y,z)
    mesh.name=key
    mesh.castShadow=mesh.receiveShadow=true
    parent.add(mesh)
    return mesh
  }
  const chest=joint(pelvis,'veste',0,0,0)
  const head=joint(chest,'casque',0,.604,0)
  const sides=[-1,1].map(s=>{
    const thigh=joint(pelvis,'cuisse'+s,0,0,s*.101)
    const shin=joint(thigh,'pantalon',0,-link,0)
    const boot=joint(shin,'chaussure',0,-link,0)
    const arm=joint(chest,'manche',0,.441,s*.216)
    const glove=joint(arm,'gant'+s,0,-.282,0)
    return {s,thigh,shin,boot,arm,glove}
  })
  const {smoothstep,clamp,lerp}=THREE.MathUtils
  const axis=new THREE.Vector3(),twist=new THREE.Quaternion()
  const target=new THREE.Vector3(),inverse=new THREE.Quaternion()
  const down=new THREE.Vector3(0,-1,0),guide=new THREE.Vector3()
  const upper=new THREE.Quaternion(),lower=new THREE.Quaternion()
  const tool=new THREE.Mesh(parts.scan,material)
  tool.castShadow=tool.receiveShadow=true
  model.add(tool)
  let time=0,walk=0,fast=0,gaze=0,nod=0,bank=0
  function pose(steps,speed,dt,look=0,pitch=0,turn=0,seat=0,side=1,action=null) {
    time+=dt
    const hands=action?.hands
    const job=action && !seat && !hands? action.id.split('-')[0]:''
    const u=action?.progress || 0
    const use=job?smoothstep(u,0,.19)*(1-smoothstep(u,.82,1)):0
    const stroke=sin(PI*u*4)
    const low=job==='strap' || job==='wrap' || job==='inspect' || job==='service'
    tool.visible=false
    const response=1-Math.exp(-dt*16)
    const seated=smoothstep(seat,.62,1)
    const climb=smoothstep(seat,.03,.38)*(1-smoothstep(seat,.64,1))
    const free=1-smoothstep(seat,0,.24)
    walk+=response*(Math.min(1,speed/1.16)-walk)
    fast+=response*(operatorRun(speed)-fast)
    gaze+=response*(clamp(look,-1.69,1.69)-gaze)
    nod+=response*(clamp(pitch,-1.03,.86)-nod)
    bank+=response*(clamp(turn/4,-1,1)-bank)
    // Sample the host's gait even when this body was hidden in first person.
    const stride=operatorStride(fast),cycle=steps%1
    const moving=walk*free
    const swing=cos(2*PI*(cycle+.07*fast))*moving
    const breath=.5-.5*cos((2.94+.34*fast)*time)
    const shift=.018*sin(2*PI*cycle)*moving-.028*side*climb
    const rise=smoothstep(seat,.35,.64)
    const crouch=.064*climb*(1-rise)+(low?.154+.038*stroke:.015)*use
    const hipHeight=hip-(.070+.022*fast)*swing*swing+.113*rise-crouch
    pelvis.position.set(0,hipHeight,shift)
    const tilt=(.05+.14*fast)*moving+.2*seated+.184*climb+(low?.282:.091)*use+(hands?.12:0)
    const twistBody=.273*gaze*(1-.83*seated)+(low?.14*stroke*use:0)
    chest.position.y=-.004*breath
    chest.rotation.set(-.6*shift+.107*bank*moving-.23*side*climb,
      -.112*swing-twistBody+.46*side*climb,-tilt+.157*nod*free,'YXZ')
    head.rotation.set(.013*sin(time*1.6)+.07*side*climb,
      .07*swing+.03*sin(time*.8)-clamp(gaze-twistBody,-1.19,1.19)+.32*side*climb,
      .88*tilt-.014*breath+.76*nod-.427*climb-(low?.49:.27)*use,'YXZ')
    inverse.copy(chest.quaternion).invert()
    for(const {s,thigh,shin,boot,arm,glove} of sides) {
      const t=(cycle+(s<0?.5:0))%1
      const stance=.5-.14*fast
      const u=Math.max(0,(t-stance)/(1-stance))
      const half=stride*stance*.5
      const step=t<=stance?half-stride*t:half*(2*u*u*(3-2*u)-1)
      const lift=moving*sin(PI*u)
      const sole=lift*(-.53-.67*fast+.89*u)
      // The inside boot steps up first. Once the second one is clear
      // both ankles slide beneath the column as the driver sits down.
      const inside=s===-side
      const phase=inside?smoothstep(seat,.14,.475):smoothstep(seat,.39,.66)
      const over=sin(PI*phase)
      const raise=phase*.741+.122*over
      const reach=moving*step+phase*(.128+.187*smoothstep(seat,.4,.95))
      const vertical=hipHeight-ankle-raise-(.086+.088*fast)*lift+Math.min(0,.15*sole)
      const across=shift+side*(inside?.24:-.088)*sin(PI*phase)
      const height=Math.hypot(vertical,across)
      const bend=Math.acos(Math.min(1,Math.hypot(reach,height)/(2*link)))
      const angle=Math.atan2(reach,height)+bend
      thigh.rotation.set(Math.atan2(across,vertical),0,angle)
      if(seat>0) {
        // Turn the knee out around the hip-ankle axis without moving the boot.
        axis.set(reach,-vertical,-across).normalize()
        twist.setFromAxisAngle(axis,s*(.415*phase+.16*over))
        thigh.quaternion.premultiply(twist)
      }
      shin.rotation.z=-2*bend
      boot.quaternion.multiplyQuaternions(thigh.quaternion,shin.quaternion).invert()
      boot.rotateZ(sole)
      boot.rotateY(-s*.065+side*.52*over)

      arm.rotation.set(-s*(.126+.014*breath),0,-.121-.341*s*swing-.28*fast*moving-.24*s*swing*fast)
      glove.rotation.set(0,0,.208+(.117+.67*fast)*moving-.053*s*swing)
      let grasp=0
      if(seat>0) {
        // Reach for the two door posts, then the steering rim. Solve in
        // chest space so breathing or looking aside never drags the hands.
        grasp=smoothstep(seat,.02,.4)
        const wheel=smoothstep(seat,inside?.423:.51,.91)
        const doorX=-.055-.27*smoothstep(seat,.38,.95)
        const doorZ=1.202*side*(1-smoothstep(seat,.22,.9))
        target.set(lerp((inside?-.643:.525)-doorX,.511,wheel),
          lerp(inside?1.179:1.381,1.086,wheel)-hipHeight,
          lerp(.51*side-doorZ,-.205+s*.14,wheel))
      } else if(hands) {
        grasp=1
        target.set(hands.x,hands.y-hipHeight,s*hands.z)
      } else if(use && (s===1 || job==='wrap' || job==='strap')) {
        grasp=use
        const brace=s<0
        const y=brace?1.14:job==='scan'?1.26:job==='wrap'?.84+.22*stroke:
          job==='strap'?.806+.076*sin(PI*u*8):low?.944+.084*stroke:1.28+.07*stroke
        target.set(brace?.524:.475+.037*stroke,y-hipHeight,
          s*.149+(job==='wrap'?.139*cos(4*PI*u):0))
      }
      if(grasp) {
        target.z-=shift
        target.sub(chest.position).applyQuaternion(inverse).sub(arm.position)
        const a=.282,b=.331,r=clamp(target.length(),b-a+.001,a+b-.001)
        const shoulder=Math.acos(clamp((r*r+a*a-b*b)/(2*r*a),-1,1))
        // Keep the elbows below and outside the wrists, even as the
        // driver changes grip and the hands cross shoulder height.
        axis.copy(target).normalize()
        guide.set(0,-1,s*.6)
        guide.addScaledVector(axis,-guide.dot(axis)).normalize()
        guide.multiplyScalar(sin(shoulder)).addScaledVector(axis,cos(shoulder))
        upper.setFromUnitVectors(down,guide)
        axis.multiplyScalar(r).addScaledVector(guide,-a).normalize()
        lower.setFromUnitVectors(down,axis).premultiply(twist.copy(upper).invert())
        arm.quaternion.slerp(upper,grasp)
        glove.quaternion.slerp(lower,grasp)
        if(s===1 && ['scan','inspect','strap','wrap','service'].includes(job)) {
          // Place the implement at the solved palm, even if a gesture
          // approaches the limit of reach and the elbow straightens.
          tool.visible=true
          tool.geometry=parts[job]
          tool.scale.setScalar(Math.min(1,grasp*4))
          tool.position.set(0,-.331,0).applyQuaternion(glove.quaternion).add(glove.position)
            .applyQuaternion(arm.quaternion).add(arm.position)
            .applyQuaternion(chest.quaternion).add(chest.position).add(pelvis.position)
          const angle=job==='wrap'?-.055:job==='strap'?-.26+.37*sin(8*PI*u):-.13+.096*stroke
          tool.rotation.set(0,chest.rotation.y,angle,'YXZ')
        }
      }
    }
  }
  pose(0,0,0)
  return {model,pose,boots:sides.map(side=>side.boot)}

  // Sew the rigid pieces once for all players. Every joint is a single
  // indexed mesh with vertex colours. Units here are millimetres.
  function tailor() {
    const parts={}
    const cloth=0,leather=1,plastic=2,tape=3
    const navy=0x20384f,seam=0x345570,ink=0x102030,sole=0x141820
    const lime=guest?0x19d6f1:0xd4ed29,yellow=guest?0x188cef:0xffbb10,orange=0xff7617,white=0xe6f5f1
    const skin=0xd48b63,cheek=0xc57454,hair=0x382629
    // Packed 64 KiB atlas: red microrelief, green roughness, blue metallic.
    // Successive rows represent woven fabric, leather, ABS and safety tape.
    const texels=new Uint8Array(128*128*4)
    const roughness=[211,164,85,69]
    for(let i=0;i<128*128;i++) {
      const x=i%128,y=i>>7,k=y>>5
      const thread=k===cloth ? (x+y)%4<2 ? 48 : -48 : 0
      const grain=19*sin(i*31.7+sin(i*2.35)*37)
      texels[i*4]=128+thread+grain
      texels[i*4+1]=roughness[k]+grain+thread*.24
      texels[i*4+2]=k===tape?37:0
      texels[i*4+3]=255
    }
    const textile=new THREE.DataTexture(texels,128,128)
    textile.magFilter=THREE.LinearFilter
    textile.minFilter=THREE.LinearMipmapLinearFilter
    textile.generateMipmaps=textile.needsUpdate=true
    const material=new THREE.MeshStandardMaterial({vertexColors:true,bumpMap:textile,bumpScale:.0006,
      roughness:1,roughnessMap:textile,metalness:1,metalnessMap:textile})
    const color=new THREE.Color()
    const vertices=[],uv=[],colors=[],faces=[]
    function point(x,y,z,k,u,v) {
      vertices.push(x*.001,y*.001,z*.001)
      colors.push(color.r,color.g,color.b)
      uv.push(u,(k+.08+.84*v)/4)
    }
    function finish(key) {
      const g=new THREE.BufferGeometry()
      g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
      g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
      g.setIndex(faces)
      g.computeVertexNormals()
      parts[key]=g
      vertices.length=colors.length=uv.length=faces.length=0
    }
    // A cross section is [height, fore-aft radius, lateral radius, x, z].
    // Partial arcs let shoulder strips follow the actual cut of the vest.
    function shape(c,k,rows,n=12,start=0,end=2*PI) {
      const ring=end-start===2*PI,step=ring?n:n+1
      color.setHex(c)
      for(let j=0;j<rows.length;j++) {
        const [y,rx,rz,x=0,z=0]=rows[j],base=vertices.length/3
        for(let i=0;i<step;i++) {
          const a=start+(end-start)*i/n
          point(x+rx*cos(a),y,z+rz*sin(a),k,.5+.49*sin(a+.5),j/(rows.length-1))
          if(j && i<n) {
            const b=base+i,d=base+(i+1)%step
            faces.push(b-step,b,d-step,d-step,b,d)
          }
        }
      }
    }
    function oval(c,k,x,y,z,rx,ry,rz,n=10) {
      const rows=[]
      for(let i=0;i<=6;i++) {
        const a=PI*(i/6-.5)
        rows.push([y+ry*sin(a),rx*cos(a),rz*cos(a),x,z])
      }
      shape(c,k,rows,n)
    }
    function pad(c,k,x,y,z,rx,ry,rz) {
      shape(c,k,[[y-ry,0,0,x,z],[y-ry,rx*.83,rz*.83,x,z],[y-ry*.84,rx,rz,x,z],
        [y+ry*.84,rx,rz,x,z],[y+ry,rx*.83,rz*.83,x,z],[y+ry,0,0,x,z]],10)
    }
    // The two digits are raised panels on the curved fabric, with no
    // external font or transparent decals.
    function badge(x,y,w,sign,slope=0) {
      const surface=(a,b)=>point(x-sign*a*a*w*.34-b*w*slope,y+b*w,-sign*a*w,plastic,a+.5,b+.5)
      function quad(a,b,c,d,e=0) {
        const i=vertices.length/3
        surface(a,b);surface(c,b);surface(c+e,d);surface(a+e,d)
        faces.push(i,i+1,i+2,i,i+2,i+3)
      }
      color.setHex(ink)
      for(let i=-4;i<4;i++) quad(i/8,-.35,(i+1)/8,.35)
      x+=sign*2
      color.setHex(white)
      quad(-.379,-.216,-.289,.216)
      quad(-.157,-.216,-.067,.216)
      quad(-.289,-.216,-.157,-.129)
      quad(-.289,.129,-.157,.216)
      quad(.03,.129,.367,.216)
      quad(.082,-.216,.19,.129,.177)
    }

    // Work jacket, high visibility vest, zip, shoulder braces and collar.
    shape(navy,cloth,[[-93,0,0],[-81,112,162],[-20,143,194],[78,132,180],
      [228,125,166],[398,128,191],[474,108,203],[515,78,134],[536,62,70]],20)
    const vest=[[23,145,194],[41,148,193],[146,138,186],[237,135,182],[364,149,207],
      [432,147,212],[477,126,207],[506,99,167],[522,74,111],[524,56,64]]
    shape(lime,cloth,vest,24)
    shape(ink,cloth,[[18,142,191],[22,149,196],[33,149,196]],24)
    for(const [h,a,b,d,e] of [[85,147,193,142,189],[182,139,186,138,184]]) {
      shape(orange,cloth,[[h-6,a,b],[h+43,d,e]],24)
      shape(white,tape,[[h,a+1,b+1],[h+37,d+1,e+1]],24)
    }
    const braces=vest.slice(3).map(([h,x,z])=>[h,x+4,z+4])
    for(const s of [-1,1]) {
      for(const mid of [s*.62,PI+s*.62]) shape(white,tape,braces,4,mid-.121,mid+.121)
      oval(navy,cloth,0,440,s*184,87,68,67)
    }
    shape(ink,cloth,vest.map(([h,x,z])=>[h,x+7,z]),2,-.048,.048)
    shape(seam,cloth,[[487,74,92],[551,81,98],[564,72,86],[565,49,65]],16)
    shape(skin,leather,[[535,63,68],[627,58,65],[660,46,54]],16)
    pad(ink,plastic,145,398,62,13,35,41)
    pad(white,tape,155,398,62,6,24,31)
    pad(orange,plastic,160,397,62,3,7,25)
    badge(-155,366,142,-1)
    finish('veste')

    // Face, cropped hair, ears, brow line and the moulded hard hat.
    shape(skin,leather,[[-11,14,32,55],[-3,54,59,39],[16,80,81,18],[49,100,95,5],
      [92,106,102,3],[125,104,101,2],[169,101,97],[199,74,76],[207,0,0]],24)
    shape(hair,leather,[[32,79,79,-8],[48,100,98,-6],[96,114,106,-7],[142,117,107,-7],
      [179,104,104],[205,79,71]],18,1.21,2*PI-1.21)
    for(const s of [-1,1]) {
      oval(skin,leather,-2,79,s*100,23,34,16)
      oval(cheek,leather,1,80,s*112,13,19,6)
      oval(hair,leather,35,103,s*93,13,27,9)
      oval(0xfff4e3,leather,100,104,s*37,10,15,17)
      oval(ink,plastic,107,104,s*36,6,12,10)
      oval(white,plastic,112,108,s*35,3,3,3,6)
      oval(hair,leather,98,129,s*40,8,6,23)
      oval(0x753e33,leather,104,43,s*18,3,3,10)
    }
    oval(skin,leather,108,80,0,14,24,13)
    oval(cheek,leather,115,72,0,11,11,14)
    oval(0x753e33,leather,106,41,0,4,4,17)
    shape(ink,leather,[[141,119,108,-6],[159,121,111,-6]],24)
    shape(yellow,plastic,[[152,92,99],[156,126,119],[172,133,122],[214,123,116],
      [246,102,94],[264,75,72],[273,42,49],[274,0,0]],24)
    shape(0xffa014,plastic,[[151,120,110,1],[153,164,133,26],[159,169,135,25],
      [164,163,132,25],[168,129,120,3]],24)
    oval(yellow,plastic,0,235,0,114,44,22,18)
    for(const s of [-1,1]) oval(yellow,plastic,0,216,57*s,108,49,14,14)
    badge(129,202,72,1,.265)
    finish('casque')

    // Padded knees, ankle tapes, reinforced toe and layered tread.
    shape(navy,cloth,[[-415,70,69],[-380,78,76],[-349,74,71],[-316,80,76,3],
      [-239,82,79],[-103,89,82],[-15,80,79],[34,29,25]],14)
    oval(ink,leather,66,2,0,32,87,64)
    shape(white,tape,[[-298,83,81],[-266,84,82]],14)
    finish('pantalon')
    shape(sole,leather,[[-84,0,0,52],[-84,138,74,52],[-78,149,79,52],
      [-53,149,79,52],[-47,141,76,52],[-47,0,0,52]],18)
    shape(ink,leather,[[-55,143,75,53],[-15,142,72,52],[1,137,70,49],[11,115,69,34],
      [46,95,70,7],[79,85,72,-4],[86,0,0]],18)
    shape(sole,leather,[[-55,64,66,134],[-9,62,64,134],[4,56,60,134],[10,36,41,138],
      [10,0,0,134]],14)
    shape(seam,leather,[[42,98,81],[75,96,85],[83,91,85],[85,65,58]],14)
    for(let i=0;i<3;i++) oval(0x738999,cloth,142-i*13,18+i*10,0,8,5,44,8)
    finish('chaussure')
    shape(navy,cloth,[[-313,17,21],[-290,65,57],[-220,70,60],[-98,78,72],[0,84,76],
      [27,76,67,-2],[51,57,51],[61,32,28],[64,0,0]],14)
    shape(white,tape,[[-176,78,69],[-146,81,71]],14)
    shape(seam,cloth,[[-246,72,61],[-231,73,62]],14)
    finish('manche')
    for(const s of [-1,1]) {
      shape(navy,cloth,[[-460,36,46],[-413,79,80],[-356,91,81],[-205,101,88,-7],
        [-93,113,93,-10],[-33,122,98,-10],[14,105,84,-8],[32,55,49],[42,0,0]],16)
      pad(seam,cloth,0,-203,s*77,77,80,25)
      pad(navy,cloth,0,-157,s*95,84,26,17)
      oval(ink,plastic,0,-160,s*109,9,9,5,8)
      finish('cuisse'+s)
      shape(navy,cloth,[[-263,35,35],[-245,51,48],[-117,66,56],[-48,69,60],
        [8,63,56],[45,37,35],[49,0,0]],14)
      shape(ink,leather,[[-259,52,48],[-245,58,52],[-208,56,53]],12)
      shape(orange,cloth,[[-226,58,54],[-217,58,54]],12)
      oval(ink,leather,2,-304,0,53,70,39,12)
      oval(seam,leather,2,-298,s*23,47,45,22,12)
      oval(ink,leather,41,-303,-s*20,24,48,21)
      for(let i=0;i<4;i++) oval(sole,leather,32-i*22,-355+3*i,0,13,36-2*i,24,8)
      finish('gant'+s)
    }
    // Each handheld tool is a single coloured mesh. Millimetre zero
    // coincides with the grip, so switching hands never changes its pivot.
    for(const key of ['scan','inspect','strap','wrap','service']) {
      pad(ink,leather,0,0,0,24,93,24)
      if(key==='wrap') {
        pad(orange,plastic,0,115,0,59,13,59)
        pad(0xc9eef4,plastic,0,209,0,54,93,54)
        for(let i=0;i<5;i++) pad(white,tape,0,133+i*38,0,55,4,55)
        pad(0x1e8fa7,plastic,0,304,0,48,8,48)
        pad(navy,plastic,0,318,0,24,13,24)
      } else if(key==='service') {
        pad(white,tape,0,114,0,15,53,11)
        for(const s of [-1,1]) oval(white,tape,s*22,163,0,14,35,12)
      } else if(key==='strap') {
        pad(orange,plastic,49,71,0,79,18,23)
        for(const s of [-1,1]) pad(white,tape,120,31,s*20,24,58,8)
        pad(ink,leather,121,-13,0,26,23,31)
      } else {
        pad(orange,plastic,8,90,0,79,43,53)
        pad(navy,leather,43,94,0,64,33,49)
        pad(key==='scan'?0xee3441:0xfff0a3,tape,105,95,0,9,key==='scan'?10:29,37)
        pad(0x54f5d6,tape,-61,95,0,13,21,31)
      }
      finish(key)
    }
    return {parts,material}
  }
}
