// Coordinates in mm, facing +X. The nose, cheeks, chin and eye sockets
// belong to a continuous surface. Its projection also anchors the details.
function drawOperatorFace(kit,look) {
  const {patch,shape,oval,pad,skin,ink,white,cloth,leather,dermis,plastic,tape}=kit
  const {PI,abs,sin,cos,sqrt,max,min,exp}=Math
  const woman=look.body===1,hat=look.head[0],hair=uniforms.hair[look.face[1]],style=look.face[2]
  const makeup=woman && style===2
  const sealed=hat===3 || hat===10
  // Sealed helmets conceal the face but leave the underside of the neck.
  if(sealed) {
    oval(skin,dermis,8,16,0,83,26,78,14)
    return
  }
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
    // The last two columns describe the bridge in profile, from
    // columella to glabella. Off-centre sections also shape the alae.
    [-12,59,61,1],[-10,25,81,27],[-7,1,93,36],[0,-23,99,47],[8,-42,101,58],
    [16,-56,99,66],[24,-66,98,71],[36,-79,101,75],[49,-89,102,77],
    [56,-94,101,78,0,5],[60,-97,101,79,6,6],[63,-98,101,80,17,7.3],
    [66,-100,101,81,25,9.3],[70,-101,101,82,28,10.4],[74,-102,101,83,27,10],
    [82,-104,101,84,21,9.4],[91,-106,101,84,14,9.7],[101,-107,102,83,8,11],
    [108,-108,104,82,6,13],[115,-108,106,82,4,15],[122,-108,106,83,2,15],
    [137,-106,103,84],[158,-99,96,84],[180,-87,82,76],[203,-61,56,51],[217,-1,1,1]
  ]
  // Continuous tangents avoid facets around the chin and the nose.
  function profile(y,i) {
    const a=sections[i-1],b=sections[i],prev=sections[max(0,i-2)],next=sections[min(i+1,sections.length-1)]
    const dy=b[0]-a[0],t=(y-a[0])/dy
    const axis=(k,base=0)=>{
      const p=a[k]??base,q=b[k]??base
      const u=(q-(prev[k]??base))*dy/(b[0]-prev[0])
      const v=((next[k]??base)-p)*dy/(next[0]-a[0])
      return mix(p,q,t*t*(3-2*t))+t*(1-t)*(u*(1-t)-v*t)
    }
    const front=axis(2),rear=axis(1)
    return [(front+rear)/2,(front-rear)/2,axis(3),max(0,axis(4)),axis(5,12)]
  }
  function section(y) {
    let i=1
    while(y>sections[i][0] && i<sections.length-1) i++
    if(!woman) return profile(y,i)
    const a=sections[i-1],b=sections[i],t=(y-a[0])/(b[0]-a[0])
    const front=mix(a[2],b[2],t),rear=mix(a[1],b[1],t)
    return [(front+rear)/2,(front-rear)/2,mix(a[3],b[3],t)]
  }
  function relief(y,z,depth,width) {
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
    // A broad lower jaw, hollow beneath the zygoma, and paired planes
    // on either side of the nose keep the profile legible in side light.
    const jaw=6.9*bell(y-20,20)*bell(d-47,20)
    const cheeks=6.9*bell(y-80+.47*(d-38),22)*bell(d-44,22)-1.9*bell(y-45+.39*(d-40),21)*bell(d-49,19)
    const arch=6.7*bell(y-113,10)*bell(d-33,24)
    const sockets=7.8*bell(y-97,12)*bell(d-33,20)
    const chin=2.7*bell(y-9,11)*bell(d-9,18)-2.1*bell(y-23,6)*bell(d,18)
    const muzzle=3.4*bell(y-40,16)*bell(d-17,14)-2.4*bell(y-39,7)*bell(d-30,5)
    const groove=1.26*bell(y-52,8)*(bell(d-5,3)-.74*bell(d,3))
    const bridge=depth*.9*bell(d,width)
    const wing=9.1*bell(y-65,6)*bell(d-13,5.6)
    return (jaw+cheeks+arch-sockets+chin+muzzle+groove+bridge+wing)*min(1,max(0,(y+12)/8))
  }
  function surface(y,z) {
    const [x,rx,rz,depth,width]=section(y)
    return x+rx*sqrt(max(0,1-z*z/(rz*rz)))+relief(y,z,depth,width)
  }
  // Denser samples at the bridge, the nostrils, the lids and the lips.
  const levels=woman?[-12,-9,-3,6,12,17,23,27,34,40,47,55,59,62,65,68,71,74,78,82,
    86,90,95,99,103,107,111,115,119,124,130,139,149,160,185,203,217]:[
    -12,-10,-7,-3,0,4,8,12,16,20,23,26,30,34,37,40,44,48,52,
    56,58,60,62,64,66,68,70,72,74,78,82,86,89,92,95,98,101,104,107,110,113,116,119,122,127,132,137,144,158,180,203,217]
  const rings=levels.map(section)
  const faceMaterial=woman?dermis:kit.complexion
  patch(levels.length-1,woman?52:80,faceMaterial,(u,v,i,j)=>{
    const y=levels[j],d=abs(u*2-1),t=d/.76
    const a=(u<.5?-1:1)*(t<1?.49*t+.82*t*t:mix(1.31,PI,(d-.76)/.24))
    const [x,rx,rz,depth,width]=rings[j],z=rz*sin(a),c=cos(a)
    const red=c>0?(woman?.064:.045)*bell(y-80,14)*bell(abs(z)-50,19):0
    const tone=woman?
      1-.12*bell(y-103,10)*bell(abs(z)-36,21)-.09*bell(y-61,4)*bell(z,16)-
        .16*bell(y+6,10)-.09*bell(y-142,14):
      1-.215*bell(y-98,12)*bell(abs(z)-33,23)-.13*bell(y-60,4)*bell(z,16)-
        .10*bell(y-27,24)*min(1,abs(z)/47)-.20*bell(y+6,10)-.10*bell(y-138,16)-
        .08*bell(y-22,4)*bell(z,18)
    let color=tint(skin,tone+red*.25,tone-red,tone-red*.73),beard=0
    if(!woman && style===2) {
      const edge=24+40*(abs(a)/1.2)**2.4
      beard=min(1,max(0,(edge-y)/7))*min(1,max(0,(1.59-abs(a))*4))
      color=blend(color,tint(hair,1+.12*cos(127*a+3*y)),beard*.96)
    }
    return [x+(rx+beard*3)*c+(c>0?relief(y,z,depth,width):0),y-beard*3,z,color]
  })
  function maleEye(s) {
    const mid=32,span=15.9
    const inner=t=>95.6+1.35*t
    const top=t=>inner(t)+(1-t*t)*(5.42-1.72*t)
    const bottom=t=>inner(t)-(1-t*t)*(3.84+.86*t)
    const globe=(y,z)=>surface(y,z)+1.25+3.7*max(0,1-((z-mid)/span)**2-((y-96)/12)**2)
    patch(5,18,leather,(u,v)=>{
      const t=u*2-1,z=mid+span*t,y=mix(bottom(t),top(t),v)
      return [globe(y,z),y,z*s,tint(0xfff6e8,.84-.24*v*v-.19*t*t)]
    },s<0)
    // The dark limbal ring and the upper lid's shadow sit on the same curving globe.
    patch(7,22,plastic,(u,v,i,j)=>{
      const a=2*PI*u,z=mid-.55+6.65*v*cos(a),t=(z-mid)/span
      const y=max(bottom(t),min(top(t),96.5+6.65*v*sin(a)))
      const color=[0x0d1015,0x0e1114,0x101419,0x101419,0x493427,0x564835,0x3d342d,0x1e1e21][j]
      return [globe(y,z)+.62,y,z*s,tint(color,1-.42*max(0,sin(a))+.05*cos(10*a))]
    },s>0)
    oval(0xfff6e6,plastic,globe(98.2,mid-.55-s*1.9)+1.38,98.2,(mid-.55)*s-1.9,.72,1.25,1.22,7)
    for(const high of [false,true]) patch(6,22,dermis,(u,v,i,j)=>{
      const t=u*2-1,z=mid+span*t,y=high?top(t):bottom(t)
      const f=.28+.72*(1-t*t)
      const Y=y+(high?1:-1)*[-.36,.96,2,3.7,5,6.2,9.6][j]*f
      const line=high?blend(locks,0x231716,.78):tint(warm,.81)
      const color=[line,line,tint(warm,.91),skin,high?shadow:warm,warm,skin][j]
      const x=mix(globe(y,z)+1.1,surface(Y,z)-.1,v*v*(3-2*v))
      return [x,Y,z*s,color]
    },(s<0)===high)
    patch(4,24,cloth,(u,v)=>{
      const z=11+48*u,y=109.5+4.3*sin(3.42*u**1.72)-.2*u
      const h=(7.6-2.6*u)*min(1,12*u,4.3*(1-u))
      const Y=y+h*(v-.5)+.31*cos(20*u+2*v)
      return [surface(Y,z)+.82+.64*sin(PI*v),Y,z*s,tint(brow,1.08+.18*sin(43*u-5*v)+.25*v)]
    },s<0)
  }
  function femaleEye(s) {
    // The white of the eye and the iris share a domed, almond-shaped lid.
    // The iris stops under both lids rather than extending beyond the eye.
    const w=19.9,H=9.5,mid=33
    const base=t=>100.8+3.5*t
    const top=t=>base(t)+H*(1-t*t)*(1+.2*t)
    const bottom=t=>base(t)-H*.72*(1-t*t)
    const globe=(y,z)=>surface(y,z)+1.2+4.9*max(0,1-((z-mid)/w)**2-((y-102)/15)**2)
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
    iris(9,.58,0x72482f,0x231e21)
    iris(5.7,1.08,0x12161a,0x12161a)
    oval(white,plastic,globe(106,mid-1-s*2)+1.8,106,(mid-1)*s-2,1.5,2.2,2.1,7)
    for(const high of [false,true]) patch(2,20,leather,(u,v)=>{
      const t=u*2-1,z=mid+w*t,y=high?top(t):bottom(t)
      const f=.24+.76*(1-t*t),a=(high?1:-1)*mix(-.5,high?(makeup?5.3:3.8):1.65,v)*f
      return [globe(y,z)+.57-.65*v*v,y+a,z*s,high?(makeup?0x231a29:tint(locks,.45)):shadow]
    },(s<0)===high)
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
    patch(3,14,leather,(u,v)=>{
      const z=12+48*u
      const y=119+9*sin(2.96*u**1.32)+1.5*u
      const h=5.6*(1-.55*u)*min(1,u*7,(1-u)*7)
      const Y=y+h*(v-.5)
      return [surface(Y,z)+1.6+sin(v*PI),Y,z*s,brow]
    },s<0)
  }
  for(const s of sides) {
    if(hat!==9 && !(hat===12 && s>0)) {
      if(woman) femaleEye(s)
      else maleEye(s)
    }
    // A small dark return under each nostril.
    patch(2,8,leather,(u,v)=>{
      const z=woman?5+8*u:5.7+10.2*u,y=woman?66+1.5*u+(v-.5)*2.5*sin(PI*u):
        61.6+.35*u+1.7*sin(PI*u)+(v-.5)*2.9*sin(PI*u)**.66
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
    const lip=tint(skin,.89,.76,.80),light=tint(skin,1,.83,.86)
    patch(8,32,leather,(u,v,i,j)=>{
      const t=2*u-1,z=t*28,m=(1-t*t)**.82
      const bow=bell(abs(z)-7,5)
      const y=36+1.1*t*t+(.64*bell(z,4)-.32*bow+[-6.7,-5.7,-3.8,-1.4,-.54,.56,2,3.8+bow,5.1+1.3*bow][j])*m
      const x=surface(y,z)+.5+[0,1.7,3.2,3,2.2,2.6,3.7,3.1,.2][j]*m
      return [x,y,z,[warm,lip,light,lip,seam,tint(lip,.77),tint(lip,.86),lip,warm][j]]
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
      shape(skin,dermis,[[56,0,0,0,81*s],[60,8,7,-1,82*s],[70,13,13,-4,83*s],
        [90,15,12,-9,84*s],[105,11,9,-11,84*s],[110,0,0,-12,84*s]],14)
      oval(warm,dermis,-10,86,93*s,10,17,5,12)
      oval(shadow,dermis,-6,80,97*s,5,6,3,8)
      oval(skin,dermis,0,77,95*s,4,5,4,8)
      continue
    }
    // The concha, antihelix and rolled outer helix are folded from a
    // continuous ear shell. The last ring tucks back inside the temple.
    const rolls=[0,.24,.42,.53,.62,.7,.79,.9,1,.96,.72,0]
    patch(rolls.length-1,24,dermis,(u,v,i,j)=>{
      const a=2*PI*u,t=sin(a),r=rolls[j],p=r*cos(a)
      const x=-6+(15.6+3*t)*p-7*t*r
      const y=85+30*t*r
      const z=88+[0,1.3,4.6,7.2,6.8,4.2,5.2,9,7.4,2,-6,-14][j]-3*p+2*t*r
      const shade=[.66,.74,.9,.99,.97,.79,.84,1,.94,.87,.74,.66][j]
      return [x,y,z*s,tint(skin,shade,shade**1.37,shade**1.44)]
    },s<0)
    oval(shadow,dermis,0,81,s*91,4,7,2.3,8)
    oval(tint(skin,.93,.87,.85),dermis,5,80,s*93,4.1,6.3,3.2,8)
    oval(skin,dermis,1,63,s*90,7.4,8.5,6.7,10)
  }
  // Hair is gathered at the nape under an open brim. The knot stays
  // inside the collision envelope and is tucked away under closed hoods.
  const open=![2,11,13,14,15,16].includes(hat)
  if(!woman) {
    // At the ears the lower edge rises behind the helix, exposing the
    // earlobe. Each wave tapers into the next and curls towards the nape.
    const nape=[[29,52,54,-22],[34,70,69,-18],[43,82,75,-14],[56,94,81,-11],
      [72,101,85,-10],[90,108,87,-8],[111,111,88,-6],[126,114,89,-6],[142,116,94,-6],[156,113,94,-6]]
    patch(nape.length-1,74,cloth,(u,v,i,j)=>{
      const a=PI+(u*2-1)*(1.30+.83*v)
      const [h,rx,rz,x]=nape[j],wave=sin(17*a+7*v+1.4*sin(5*a+3*v))
      const lift=32*(abs(sin(a))**4)+4*sin(14*a)-2*wave
      const y=h+lift*(1-v)**1.35
      const ripple=2.3*wave+1.8*cos(31*a-3*v)
      const rear=x+(rx+ripple)*cos(a)
      return [hat===16?max(-110,rear):rear,y,(rz+ripple)*sin(a),tint(hair,.87+.19*v+.23*wave+.19*sin(33*a+5*v))]
    })
    // Strands sweep across the forehead from an offset part under
    // open headwear. Their upper ends terminate inside the crown.
    if(open && hat!==6) {
      const fringe=[[-59,-56,121],[-50,-43,128],[-31,-35,136],[-14,-26,130],
        [9,-11,132],[17,1,135],[34,19,127],[51,31,125],[65,50,117]]
      for(const [tip,base,h] of fringe) patch(9,10,cloth,(u,v)=>{
        const a=2*PI*u,k=tip<-40?-1:1
        const wave=sin(1.7*PI*v-.18)
        const r=sin(PI*v)**.76
        const y=mix(h,155,v)+2.4*r*sin(a),z=mix(tip,base,v)+k*8*wave+12*r*sin(a)
        const x=surface(y,z)-1+r*(5.6+5*cos(a)+2.2*wave)
        return [x,y,z,tint(hair,1.08+.22*wave+.36*cos(5*a+2*v)+.26*cos(3*a-v))]
      })
    }
    for(const s of sides) {
      // Softly tapered sideburns and swept, slightly asymmetric locks.
      shape(locks,cloth,[[76,0,0,24,78*s],[84,9,4,23,80*s],[104,11,7,25,81*s],
        [120,21,9,30,80*s],[143,29,14,29,78*s],[158,21,12,23,77*s]],12)
      for(let j=0;j<7;j++) {
        const f=j/6,root=80+30*f
        patch(8,8,cloth,(u,v)=>{
          const a=u*2*PI,curve=sin(1.42*PI*v-.5*f)
          const lock=sin(PI*v)**.47
          const x=17+24*f+(6+6*f)*curve+6*sin(3.7*v+2*f+s*.4)+7*lock*cos(a)
          const z=83-7*f+5*v+(7-2*f)*lock*sin(a)
          return [x,mix(root,156+4*cos(j),v),s*z,tint(hair,.87+.15*f+.24*curve+.28*sin(3*a+9*v))]
        },s<0)
      }
    }
  } else {
    const hairline=[[25,59,47,-21],[38,76,69,-15],[56,93,80,-13],[81,105,86,-10],
      [110,113,89,-6],[142,114,100,-6],[156,99,94,-6]]
    patch(hairline.length-1,64,cloth,(u,v,i,j)=>{
      const a=PI+(u*2-1)*(1.76+.41*v),[h,rx,rz,x]=hairline[j]
      const lock=sin(21*a+5*v+cos(7*a))
      const y=h+(1-v)**3*(20*abs(sin(a))+2*lock)
      return [x+(rx+lock)*cos(a),y,(rz+lock)*sin(a),tint(hair,.84+.22*v+.17*lock)]
    })
    for(const s of sides) {
      // Swept temple sections taper into loose strands at either cheek.
      const short=[1,2,13,16].includes(hat),end=short?60:s<0?6:14
      shape(locks,cloth,[[end,0,0,50,(short?65:59)*s],[end+12,6,4,43,(short?74:69)*s],[max(end+15,55),13,9,38,77*s],
        [85,15,11,35,81*s],[111,19,12,39,80*s],[148,30,17,51,75*s]],14)
      for(let i=0;i<4;i++) {
        const k=i-1.5
        shape(i===1?shine:hair,cloth,[[end+5*i,0,0,47+k*3,(short?72:63)*s],[end+22,3,3,41+k*5,(short?82:74)*s],
          [max(end+24,77),5,4,36+k*7,89*s],[110,6,5,44+k*9,(88-4*k)*s],[150,7,5,51+k*12,(87-6*k)*s]],8)
      }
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
      const z=34*u,y=50-8.1*u*u+mix(-6.3,5.7,v)*sin(PI*(.12+u*.88))**.54
      return [surface(y,z)+1+3*sin(v*PI),y,z*s,tint(hair,.89+.17*v+.16*sin(47*u+5*v))]
    },s<0)
  }
  // Safety frames follow the arch of the brow and taper towards the ear.
  if(style===3 && ![9,11,12,16].includes(hat)) {
    for(const s of sides) {
      const contour=t=>Math.sign(t)*abs(t)**.67
      patch(6,28,plastic,(u,v)=>{
        const p=2*PI*u,q=2*PI*v,z=38+(28+2.8*cos(q))*contour(cos(p))
        const y=(woman?102:97)+(18+2.5*cos(q))*contour(sin(p))
        return [120-.0032*z*z+2.4*sin(q),y,z*s,ink]
      },s<0)
      patch(8,10,plastic,(u,v)=>{
        const a=v*2*PI,z=66+31*(1-(1-u)**3)
        return [107-116*u,(woman?109-9*u:104-3*u)+3.1*cos(a),(z+2.2*sin(a))*s,ink]
      },s>0)
      oval(white,tape,107,woman?109:104,68*s,2.7,1.7,1.7,6)
    }
    pad(ink,plastic,119,woman?108:103,0,3.3,2.3,11)
  }
}
