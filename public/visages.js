// Coordinates in mm, facing +X. The nose, cheeks, chin and eye sockets
// belong to a continuous surface. Its projection also anchors the details.
function drawOperatorFace(kit,look) {
  const {patch,shape,oval,pad,skin,ink,white,cloth,leather,plastic,tape}=kit
  const {PI,abs,sin,cos,sqrt,max,min,exp}=Math
  const woman=look.body===1,hat=look.head[0],hair=uniforms.hair[look.face[1]],style=look.face[2]
  const makeup=woman && style===2
  const sealed=hat===3 || hat===10
  const mix=(a,b,t)=>a+(b-a)*t
  const bell=(a,b)=>exp(-(a*a)/(b*b))
  function tint(c,r,g=r,b=r) {
    return min(255,(c>>16)*r)<<16 | min(255,(c>>8&255)*g)<<8 | min(255,(c&255)*b)
  }
  function blend(c,d,t) {
    return mix(c>>16,d>>16,t)<<16 | mix(c>>8&255,d>>8&255,t)<<8 | mix(c&255,d&255,t)|0
  }
  const warm=tint(skin,.91,.77,.77),shadow=tint(skin,.67,.55,.57)
  const locks=tint(hair,.76),shine=tint(hair,1.26),brow=tint(hair,.72,.69,.66)
  const sides=[-1,1]
  // The head pivots and helmet sockets are fixed. Separate sections
  // (height, rear, front, lateral radius) give each face its own profile.
  const sections=woman?[
    [-12,60,61,1],[-9,31,76,15],[-3,5,86,24],[6,-19,91,36],[17,-43,91,46],
    [27,-65,90,54],[34,-75,94,59],[40,-79,96,63],[55,-89,96,70],[71,-98,97,77],
    [85,-103,99,81],[105,-106,99,82],[118,-108,100,83],[139,-105,102,85],
    [160,-99,98,86],[185,-82,83,76],[203,-60,58,49],[217,-1,1,1]
  ]:[
    [-12,53,54,1],[-9,24,85,33],[-3,0,96,44],[6,-30,101,58],[17,-57,101,71],
    [27,-70,100,78],[40,-84,102,83],[55,-94,102,88],[71,-100,103,91],[85,-106,105,93],
    [105,-109,105,94],[118,-109,106,94],[139,-105,105,94],[160,-99,98,90],[185,-82,83,77],
    [203,-60,58,50],[217,-1,1,1]
  ]
  function section(y) {
    let i=1
    while(y>sections[i][0] && i<sections.length-1) i++
    const a=sections[i-1],b=sections[i],t=(y-a[0])/(b[0]-a[0])
    const front=mix(a[2],b[2],t),rear=mix(a[1],b[1],t)
    return [(front+rear)/2,(front-rear)/2,mix(a[3],b[3],t)]
  }
  function relief(y,z) {
    const d=abs(z)
    if(woman) {
      // High cheekbones taper into a narrow jaw. The bridge is shallow
      // between the eyes and finishes with a small upturned tip.
      const cheeks=7.8*bell(y-81,17)*bell(d-45,19)-1.9*bell(y-49,19)*bell(d-50,16)
      const eyes=1.8*bell(y-122,10)*bell(d-32,26)-6*bell(y-104,14)*bell(d-33,19)
      const chin=2.7*bell(y-11,9)*bell(d,18)-1.4*bell(y-27,6)*bell(d,13)
      const mouth=3*bell(y-44,13)*bell(d,25)-1.5*bell(y-57,7)*bell(d,4)
      const nose=8*bell(y-90,22)*bell(d,8)+15.6*bell(y-75,8)*bell(d,9.5)
      const wings=6.9*bell(y-70,5)*bell(d-11,5)
      return cheeks+eyes+chin+mouth+nose+wings
    }
    const cheeks=5*bell(y-81,17)*bell(d-49,19)
    const arch=5*bell(y-119,8)*bell(d-33,26)
    const sockets=8*bell(y-103,12)*bell(d-35,20)
    const muzzle=4*bell(y-51,18)*bell(d-24,16)
    const bridge=14*bell(y-91,24)*bell(d,10)
    const tip=18*bell(y-72,10.5)*bell(d,11.8)
    const wing=10*bell(y-68,6)*bell(d-13,6)
    return cheeks+arch-sockets+muzzle+bridge+tip+wing
  }
  function surface(y,z) {
    const [x,rx,rz]=section(y)
    return x+rx*sqrt(max(0,1-z*z/(rz*rz)))+relief(y,z)
  }
  // Denser samples at the bridge, the nostrils, the lids and the lips.
  const levels=[-12,-9,-3,6,12,17,23,27,34,40,47,55,59,62,65,68,71,74,78,82,
    86,90,95,99,103,107,111,115,119,124,130,139,149,160,185,203,217]
  if(!sealed) patch(levels.length-1,52,leather,(u,v,i,j)=>{
    const y=levels[j],d=abs(u*2-1),t=d/.76
    const a=(u<.5?-1:1)*(t<1?.49*t+.82*t*t:mix(1.31,PI,(d-.76)/.24))
    const [x,rx,rz]=section(y),z=rz*sin(a),c=cos(a)
    const red=c>0?(woman?.064:.045)*bell(y-80,14)*bell(abs(z)-50,19):0
    const shade=1-.12*bell(y-103,10)*bell(abs(z)-36,21)-.09*bell(y-61,4)*bell(z,16)-
      .16*bell(y+6,10)-.09*bell(y-142,14)
    let color=tint(skin,shade+red*.25,shade-red,shade-red*.73),beard=0
    if(!woman && style===2) {
      const edge=24+40*(abs(a)/1.2)**2.4
      beard=min(1,max(0,(edge-y)/7))*min(1,max(0,(1.59-abs(a))*4))
      color=blend(color,tint(hair,1+.12*cos(127*a+3*y)),beard*.96)
    }
    return [x+(rx+beard*3)*c+(c>0?relief(y,z):0),y-beard*3,z,color]
  })
  // Sealed helmets conceal the face but leave the underside of the neck.
  if(sealed) {
    oval(skin,leather,8,16,0,83,26,78,14)
    return
  }
  for(const s of sides) {
    // The white of the eye and the iris share a domed, almond-shaped lid.
    // The iris stops under both lids rather than extending beyond the eye.
    const w=woman?19.9:17.2,H=woman?9.5:6.7,mid=woman?33:35
    const base=t=>(woman?100.8:102)+(woman?3.5:1.2)*t
    const top=t=>base(t)+H*(1-t*t)*(woman?1+.2*t:1)
    const bottom=t=>base(t)-H*.72*(1-t*t)
    const globe=(y,z)=>surface(y,z)+1.2+4.9*max(0,1-((z-mid)/w)**2-((y-102)/15)**2)
    if(hat!==9 && !(hat===12 && s>0)) {
      patch(4,16,leather,(u,v)=>{
        const t=u*2-1,z=mid+w*t,y=mix(bottom(t),top(t),v)
        return [globe(y,z),y,z*s,tint(0xfff6e8,.98-.21*v*v)]
      },s<0)
      function iris(r,offset,center,edge) {
        patch(4,18,plastic,(u,v)=>{
          const a=2*PI*u,z=mid-1+r*v*cos(a),t=(z-mid)/w
          const y=max(bottom(t),min(top(t),103.1+r*v*sin(a)))
          return [globe(y,z)+offset,y,z*s,v>.94?edge:center]
        },s>0)
      }
      iris(woman?9:7.25,.58,woman?0x72482f:0x68402c,0x231e21)
      iris(woman?5.7:4.7,1.08,0x12161a,0x12161a)
      oval(white,plastic,globe(106,mid-1-s*2)+1.8,106,(mid-1)*s-2,1.5,woman?2.2:1.85,woman?2.1:1.7,7)
      for(const high of [false,true]) patch(2,20,leather,(u,v)=>{
        const t=u*2-1,z=mid+w*t,y=high?top(t):bottom(t)
        const f=.24+.76*(1-t*t),a=(high?1:-1)*mix(-.5,high?(makeup?5.3:woman?3.8:2):1.65,v)*f
        return [globe(y,z)+.57-.65*v*v,y+a,z*s,high?(makeup?0x231a29:tint(locks,.45)):shadow]
      },(s<0)===high)
      if(woman) {
        const lash=makeup?0x241625:blend(locks,0x251a23,.68)
        // The lid folds back, and three gradually lengthening lashes
        // continue the outer corner along the curve of the temple.
        patch(1,14,leather,(u,v)=>{
          const t=1.75*u-.92,z=mid+w*t,y=top(t)+(5+v)*sin(PI*u)**.6+1
          return [surface(y,z)+1,y,z*s,blend(shadow,skin,.18)]
        },s<0)
        for(let l=0;l<3;l++) patch(1,6,leather,(u,v)=>{
          const t=.52+.19*l,z=mid+w*t+(6+l+(makeup?3:0))*u
          const y=top(t)+.9+(5-l*.3)*u*u+(1-u)*2.5*v
          return [mix(globe(top(t),mid+w*t)+1.7,surface(y,z)+3,u),y,z*s,lash]
        },s<0)
      }
      patch(3,14,leather,(u,v)=>{
        const z=woman?12+48*u:13+48*u
        const y=woman?119+9*sin(2.96*u**1.32)+1.5*u:116+6*sin(2.94*u)-2*u
        const h=(woman?5.6:7.7)*(1-.55*u)*min(1,u*7,(1-u)*7)
        const Y=y+h*(v-.5)
        return [surface(Y,z)+1.6+sin(v*PI),Y,z*s,brow]
      },s<0)
    }
    // A small dark return under each nostril.
    patch(2,8,leather,(u,v)=>{
      const z=woman?5+8*u:6+10*u,y=(woman?66:64)+1.5*u+(v-.5)*(woman?2.5:3.2)*sin(PI*u)
      return [surface(y,z)+1.22,y,z*s,tint(shadow,.72)]
    },s<0)
  }
  const seam=tint(skin,.5,.34,.36)
  if(woman) {
    const lip=makeup?blend(skin,0xb33e50,.87):blend(tint(skin,1,.69,.76),0xaf4756,.33)
    const rose=tint(lip,1.16,1.15,1.13),arch=tint(lip,.86,.83,.88)
    // Raised Cupid's bow, a softly rounded lower lip and a restrained smile.
    patch(8,28,leather,(u,v,i,j)=>{
      const t=2*u-1,z=t*29,m=1-t*t,cupid=bell(abs(z)-8,5)
      const y=41+4.9*t*t+.84*bell(z,5)+[-8.3,-6.8,-4.8,-2.5,-1.2,.9,3,5.3+cupid,6.1+3*cupid][j]*m
      const x=surface(y,z)+.6+[0,3.3,4.8,4.6,3.2,3.4,4.8,3.5,.3][j]*m
      return [x,y,z,[warm,lip,rose,lip,seam,seam,arch,lip,warm][j]]
    })
  } else {
    const lip=tint(skin,.93,.79,.76)
    patch(6,26,leather,(u,v,i,j)=>{
      const t=2*u-1,z=t*28,m=1-t*t
      const y=38+4.8*t*t+[-6,-4,-1.2,.7,1.6,4,5.5+1.4*bell(abs(z)-8,5)][j]*m*.8
      const x=surface(y,z)+.45+[.25,2.9,1.8,1.8,2.7,1.7,.15][j]*m
      return [x,y,z,j===2 || j===3?seam:j===0 || j===6?warm:lip]
    })
  }
  if(woman && style===1) for(const side of sides) {
    for(let i=0;i<15;i++) {
      const z=side*(21+39*((i*7+1)%15)/15),y=75+6*sin(12.7*i+side)+3*cos(5.1*i)
      oval(tint(skin,.72,.56,.47),leather,surface(y,z)+.25,y,z,1.3,1.3,1.3,5)
    }
  }
  // Ear shells and two little curves of soft tissue inside each helix.
  for(const s of sides) {
    if(woman) {
      shape(skin,leather,[[56,0,0,0,81*s],[60,8,7,-1,82*s],[70,13,13,-4,83*s],
        [90,15,12,-9,84*s],[105,11,9,-11,84*s],[110,0,0,-12,84*s]],14)
      oval(warm,leather,-10,86,93*s,10,17,5,12)
      oval(shadow,leather,-6,80,97*s,5,6,3,8)
      oval(skin,leather,0,77,95*s,4,5,4,8)
      continue
    }
    shape(skin,leather,[[51,0,0,0,93*s],[55,9,10,-1,93*s],[68,14,14,-4,94*s],
      [89,17,15,-9,95*s],[102,16,13,-12,94*s],[111,10,7,-13,94*s],[113,0,0,-13,94*s]],14)
    oval(warm,leather,-10,86,106*s,11,20,5,12)
    oval(shadow,leather,-6,80,108*s,6,8,4,8)
    shape(skin,leather,[[72,0,0,-12,110*s],[84,3,2,-13,111*s],[95,5,3,-12,110*s],[98,0,0,-9,107*s]],8)
    oval(skin,leather,0,77,107*s,4,6,5,8)
  }
  // Hair is gathered at the nape under an open brim. The knot stays
  // inside the collision envelope and is tucked away under closed hoods.
  const open=![2,11,13,14,15,16].includes(hat)
  const hairline=woman?[[25,59,47,-21],[38,76,69,-15],[56,93,80,-13],[81,105,86,-10],
    [110,113,89,-6],[142,114,100,-6],[156,99,94,-6]]:[[21,55,59,-18],[31,77,78,-14],[50,93,91,-12],[79,105,98,-10],
    [111,113,99,-6],[142,114,100,-6],[156,99,94,-6]]
  patch(hairline.length-1,64,cloth,(u,v,i,j)=>{
    const a=PI+(u*2-1)*(1.76+.41*v),[h,rx,rz,x]=hairline[j]
    const lock=sin(21*a+(woman?5:1.75)*v+cos(7*a))
    const y=h+(1-v)**3*(20*abs(sin(a))+2*lock)
    return [x+(rx+lock)*cos(a),y,(rz+lock)*sin(a),tint(hair,.84+.22*v+.17*lock)]
  })
  for(const s of sides) {
    if(woman) {
      // Swept temple sections taper into loose strands at either cheek.
      const short=[1,2,13,16].includes(hat),end=short?60:s<0?6:14
      shape(locks,cloth,[[end,0,0,50,(short?65:59)*s],[end+12,6,4,43,(short?74:69)*s],[max(end+15,55),13,9,38,77*s],
        [85,15,11,35,81*s],[111,19,12,39,80*s],[148,30,17,51,75*s]],14)
      for(let i=0;i<4;i++) {
        const k=i-1.5
        shape(i===1?shine:hair,cloth,[[end+5*i,0,0,47+k*3,(short?72:63)*s],[end+22,3,3,41+k*5,(short?82:74)*s],
          [max(end+24,77),5,4,36+k*7,89*s],[110,6,5,44+k*9,(88-4*k)*s],[150,7,5,51+k*12,(87-6*k)*s]],8)
      }
      continue
    }
    shape(locks,cloth,[[71,0,0,31,87*s],
      [87,11,7,30,89*s],[113,18,8,38,86*s],[151,26,12,49,81*s]],12)
    for(let i=0;i<3;i++) {
      const j=i-1
      shape(i===1?shine:hair,cloth,[[76+4*i,0,0,26+j*4,89*s],
        [84,3.8,3,31+j*6,95*s],[115,5,4,41+j*10,(93-4*j)*s],[150,6,4,51+j*13,(88-6*j)*s]],7)
    }
  }
  if(woman && open) {
    patch(10,48,cloth,(u,v)=>{
      const a=2*PI*u,t=v*PI
      const curl=cos(9*a+3*t),r=sin(t)*(43+2.4*curl)
      return [-109+44*cos(t),59+r*sin(a),1.08*r*cos(a),tint(hair,.98+.26*curl-.2*cos(t))]
    },true)
    oval(locks,cloth,-110,59,0,35,38,38,14)
  }
  if(!woman && (style===1 || style===2) && hat!==7) {
    for(const s of sides) patch(3,14,cloth,(u,v)=>{
      const z=35*u,y=52-7*u*u+mix(-6,5,v)*sin(PI*(.09+u*.91))**.54
      return [surface(y,z)+2+3*sin(v*PI),y,z*s,hair]
    },s<0)
  }
  // Safety frames follow the arch of the brow and taper towards the ear.
  if(style===3 && ![9,11,12,16].includes(hat)) {
    for(const s of sides) {
      const contour=t=>Math.sign(t)*abs(t)**.67
      patch(6,28,plastic,(u,v)=>{
        const p=2*PI*u,q=2*PI*v,z=38+(28+2.8*cos(q))*contour(cos(p))
        const y=102+(18+2.5*cos(q))*contour(sin(p))
        return [120-.0032*z*z+2.4*sin(q),y,z*s,ink]
      },s<0)
      patch(8,10,plastic,(u,v)=>{
        const a=v*2*PI,z=66+31*(1-(1-u)**3)
        return [107-116*u,109-9*u+3.1*cos(a),(z+2.2*sin(a))*s,ink]
      },s>0)
      oval(white,tape,107,109,68*s,2.7,1.7,1.7,6)
    }
    pad(ink,plastic,119,108,0,3.3,2.3,11)
  }
}
