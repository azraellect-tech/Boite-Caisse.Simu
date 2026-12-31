// Coordinates in mm, facing +X. The nose, cheeks, chin and eye sockets
// belong to a continuous surface. Its projection also anchors the details.
function drawOperatorFace(kit,look) {
  const {patch,shape,oval,pad,skin,ink,white,cloth,leather,dermis,plastic,tape}=kit
  const {PI,abs,sin,cos,sqrt,max,min,exp}=Math
  const woman=look.body===1,hat=look.head[0],hair=look.hairColor??uniforms.hair[look.face[1]],style=look.face[2]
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
  const locks=tint(hair,.76),brow=tint(hair,.72,.69,.66)
  const sides=[-1,1]
  // The head pivots and helmet sockets are fixed. Separate sections
  // (height, rear, front, lateral radius) give each face its own profile.
  const sections=woman?[
    [-12,59,61,1],[-10,29,76,15],[-7,12,84,21],[-2,-7,89,29],[6,-26,92,37],
    [16,-49,93,45],[25,-64,94,52],[33,-74,95,57],[40,-79,96,61.3],[52,-86,97,67.1],
    [60,-91,97.3,70.6,0,4.6],[64,-93.3,97.4,72.1,5,5.6],[67,-94.9,97.5,73.2,14,7.3],
    [70,-96.4,97.5,74.2,21,8.4],[74,-98.3,97.5,75.4,24.5,9.3],[78,-100,97.5,76.4,22.5,9.2],
    [85,-102.3,97.5,77.9,16,8.5],[95,-104.5,97.7,79.3,10,8.2],[104,-106,98.5,80,6,9.6],
    [112,-107,100,80.5,4,12],[121,-107,102,81,2,14],[139,-105,102,83],
    [158,-99,98,84],[184,-82,83,75],[203,-60,58,49],[217,-1,1,1]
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
    return profile(y,i)
  }
  function relief(y,z,depth,width) {
    const d=abs(z)
    if(woman) {
      // Lift the cheek beneath the outside corner of the eye and let
      // the facial plane turn softly into the angle of the lower jaw.
      const cheeks=5.7*bell(y-80+.44*(d-38),25)*bell(d-42,24)-1.3*bell(y-46,21)*bell(d-46,19)
      const eyes=3.1*bell(y-117,12)*bell(d-32,26)-6.4*bell(y-102,12)*bell(d-32,19)
      const chin=2.8*bell(y-8,12)*bell(d,18)-3.4*bell(y-24,8)*bell(d,17)
      const mouth=4.2*bell(y-41,15)*bell(d-9,19)-1.6*bell(y-39,7)*bell(d-27,6)
      const philtrum=1.1*bell(y-54,8)*(bell(d-4.4,2.7)-.9*bell(d,3.8))
      const nose=depth*.94*bell(d,width)+6.7*bell(y-69,5)*bell(d-10.9,4.4)
      return (cheeks+eyes+chin+mouth+philtrum+nose)*min(1,max(0,(y+12)/8))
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
  const levels=[
    -12,-10,-7,-3,0,4,8,12,16,20,23,26,30,34,37,40,44,48,52,
    56,58,60,62,64,66,68,70,72,74,78,82,86,89,92,95,98,101,104,107,110,113,116,119,122,127,132,137,144,158,180,203,217]
  const rings=levels.map(section)
  patch(levels.length-1,80,kit.complexion,(u,v,i,j)=>{
    const y=levels[j],d=abs(u*2-1),t=d/.76
    const a=(u<.5?-1:1)*(t<1?.49*t+.82*t*t:mix(1.31,PI,(d-.76)/.24))
    const [x,rx,rz,depth,width]=rings[j],z=rz*sin(a),c=cos(a)
    const red=c>0?(woman?.027:.045)*bell(y-80,14)*bell(abs(z)-50,19):0
    const tone=woman?
      1-.15*bell(y+6,12)-.11*bell(y-138,16)-min(1,max(0,c*1.9))*(
        .12*bell(y-101,12)*bell(abs(z)-32,19)+.066*bell(y-64,4.5)*bell(z,13)+.061*bell(y-27,6)*bell(z,14)):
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
    const mid=32,span=17.6
    const base=t=>100.5+2.55*t
    const top=t=>base(t)+(1-t*t)*(6.95-1.42*t)
    const bottom=t=>base(t)-(1-t*t)*(5.13+1.56*t)
    const globe=(y,z)=>surface(y,z)+1.2+4.4*max(0,1-((z-mid)/span)**2-((y-102)/13)**2)
    // The outer corners and the upper lid cast a soft shadow. The warm
    // ring around the pupil peeks through the darker edge of the iris.
    patch(6,18,leather,(u,v)=>{
      const t=2*u-1,z=mid+span*t,y=mix(bottom(t),top(t),v)
      return [globe(y,z),y,z*s,tint(0xfff9f3,.95-.24*v**3-.17*t*t)]
    },s<0)
    const iris=[0x10121a,0x10121a,0x10121a,0x15151b,0x673f27,0x9a6840,0x8c5c37,0x6a462f,0x413029,0x231e23]
    patch(9,28,plastic,(u,v,i,j)=>{
      const a=PI*2*u,z=mid-.55+7.78*v*cos(a),t=(z-mid)/span
      const y=max(bottom(t),min(top(t),102+7.78*v*sin(a)))
      const light=.94-.35*sin(a)+.11*cos(12*a+2*v)+.07*sin(8*a-v)
      return [globe(y,z)+.65,y,z*s,tint(iris[j],light)]
    },s>0)
    for(const [dy,dz,r] of [[2.3,-2.36,1.58],[-2.15,3.37,.68]]) {
      const y=101.8+dy,z=mid-.55+s*dz
      oval(0xfff9ee,plastic,globe(y,z)+1.44,y,z*s,.77,r,1.05*r,7)
    }
    const liner=makeup?0x211522:blend(locks,0x271a1e,.89)
    const crease=makeup?blend(skin,0x81374b,.61):tint(warm,.83)
    for(const high of [false,true]) patch(7,24,dermis,(u,v,i,j)=>{
      const t=2*u-1,z=mid+span*t,y=high?top(t):bottom(t)
      const f=.28+.72*(1-t*t)
      const line=high?liner:tint(shadow,1.21)
      const h=high?(makeup?2.45:1.55)*(1+.57*t):.58
      const Y=y+(high?1:-1)*[-.36,h,h+.6,3.92,5.3,6.1,7.4,10.2][j]*f
      const color=[line,line,high?crease:warm,skin,high?crease:skin,high?crease:skin,skin,skin][j]
      const x=mix(globe(y,z)+1.03,surface(Y,z)-.2,v*v*(3-2*v))
      return [x,Y,z*s,color]
    },(s<0)===high)
    // Fan the lashes from the upper lid. The outermost two continue
    // the eyeliner towards the temple without hiding the corner.
    for(let i=0;i<6;i++) patch(1,6,leather,(u,v)=>{
      const t=.32+.121*i,root=mid+span*t,z=root+(2+i+(makeup?.45:0))*u
      const y=top(t)+.7+(4.5+.2*i+(makeup?1.1:0))*u**1.53+(1-u)*1.5*v
      return [mix(globe(top(t),root)+1.94,surface(y,z)+3.6,u),y,z*s,liner]
    },s<0)
    patch(4,24,cloth,(u,v)=>{
      const z=13+45*u,y=116.8+6.6*sin(3.21*u**1.45)+.65*u
      const h=(5.4-2.8*u)*min(1,10*u,5*(1-u))
      const Y=y+h*(v-.5)+.2*cos(16*u+2*v)
      return [surface(Y,z)+.92+.62*sin(v*PI),Y,z*s,tint(blend(brow,0x52342a,.42),.94+.14*v+.15*sin(50*u-7*v))]
    },s<0)
  }
  for(const s of sides) {
    if(hat!==9 && !(hat===12 && s>0)) {
      if(woman) femaleEye(s)
      else maleEye(s)
    }
    // A small dark return under each nostril.
    patch(2,8,leather,(u,v)=>{
      const z=woman?4.8+8.1*u:5.7+10.2*u,y=woman?65.6+.6*u+1.2*sin(PI*u)+(v-.5)*2.4*sin(PI*u)**.66:
        61.6+.35*u+1.7*sin(PI*u)+(v-.5)*2.9*sin(PI*u)**.66
      return [surface(y,z)+1.22,y,z*s,tint(shadow,.72)]
    },s<0)
  }
  const seam=tint(skin,.5,.34,.36)
  if(woman) {
    const lip=makeup?blend(skin,0xb3354c,.83):blend(tint(skin,.98,.78,.81),0xaf4756,.32)
    const rose=tint(lip,1.15,1.19,1.14),arch=tint(lip,.86,.83,.88)
    // Curve from the philtrum to the corners, then roll the lower lip
    // back into the shadow above the chin.
    patch(9,36,leather,(u,v,i,j)=>{
      const t=2*u-1,z=t*25,m=(1-t*t)**.86,bow=bell(abs(z)-6,4.6)
      const y=39+1.06*t*t+(.61*bell(z,4)-.34*bow+
        [-7.4,-6.6,-5.1,-3.3,-1.7,-.59,.66,2.5,4.4+bow,5.7+1.8*bow][j])*m
      const x=surface(y,z)+.61+[0,2.4,4.1,4.5,3.9,2.7,3.2,4.5,3.6,.15][j]*m
      return [x,y,z,[warm,lip,lip,rose,lip,seam,seam,arch,lip,warm][j]]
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
      const r=.49+.46*(1+sin(i*7+side))*.5
      oval(tint(skin,.81,.68,.59),dermis,surface(y,z)+.28,y,z,.33,r,r,5)
    }
  }
  // Ear shells and two little curves of soft tissue inside each helix.
  for(const s of sides) {
    // The concha, antihelix and rolled outer helix are folded from a
    // continuous ear shell. The last ring tucks back inside the temple.
    const rolls=[0,.24,.42,.53,.62,.7,.79,.9,1,.96,.72,0]
    patch(rolls.length-1,24,dermis,(u,v,i,j)=>{
      const a=2*PI*u,t=sin(a),r=rolls[j],p=r*cos(a)
      const x=-6+(15.6+3*t)*p-7*t*r
      const y=85+30*t*r
      const z=88+[0,1.3,4.6,7.2,6.8,4.2,5.2,9,7.4,2,-6,-14][j]-3*p+2*t*r
      const shade=[.66,.74,.9,.99,.97,.79,.84,1,.94,.87,.74,.66][j]
      return [woman?x*.87:x,woman?85+27*t*r:y,(woman?z-3:z)*s,tint(skin,shade,shade**1.37,shade**1.44)]
    },s<0)
    if(woman) {
      oval(shadow,dermis,0,81,s*88,3.6,6.2,2.1,8)
      oval(tint(skin,.93,.87,.85),dermis,4.3,80,s*90,3.5,5.8,3,8)
      oval(skin,dermis,.9,65,s*87,6.3,7.5,6.1,10)
      continue
    }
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
    const long=look.longHair===true && uniforms.canWearLongHair(look)
    const covered=[1,2,13,16].includes(hat)
    const fibre=kit.hair
    // A tapered curl has a wide and a narrow axis that twist together.
    // The U direction crosses the hairs. V always travels root to tip.
    function curl(rows,cols,phase,width,depth,twist,path) {
      let centre,p,q
      patch(rows,cols,fibre,(u,v,i)=>{
        if(!i) {
          const turn=phase+twist*v+.24*sin(9*v+phase)
          p=cos(turn)
          q=sin(turn)
          centre=path(v)
        }
        const [x,y,z,r,shade]=centre,a=2*PI*u
        const ribbon=r*width*sin(a),relief=r*depth*cos(a)
        const light=shade*(.98+.09*sin(3*a+phase)+.055*sin(7*a-2*v))
        return [x+p*relief-q*ribbon,y,z+q*relief+p*ribbon,tint(hair,light)]
      },true)
    }
    // Hair hugs the skull and tucks in behind the ear, clear of the
    // helix, the headset cups and the back panel of the carton.
    const cap=[[158,112,97,-7],[143,114,97,-7],[125,115,93,-7],[107,115,89,-8],
      [89,109,88,-9],[72,104,86,-10],[54,95,81,-10],[40,84,78,-11],[29,72,65,-15],[18,57,51,-19]]
    patch(cap.length-1,74,fibre,(u,v,i,j)=>{
      const [h,rx,rz,x]=cap[j],a=PI+(u*2-1)*(2.39-.89*v)
      const wave=sin(21*a+6.6*v+sin(7*a))
      const lift=(44*abs(sin(a))**4+4*wave)*v**1.8
      const ripple=2*wave+1.3*cos(32*a-4*v)
      const back=x+(rx+ripple-(long?7:0))*cos(a)
      return [hat===16?max(-110,back):back,h+lift,(rz+ripple)*sin(a),
        tint(hair,.87+.13*wave+.15*cos(33*a-3*v)+.12*sin(PI*v))]
    },true)
    if(open && hat!==9) {
      // The centre part opens into two overlapping sweeps. The tips
      // turn in against the brow and clear the rim of the glasses.
      const fringe=[[-48,-64,108],[-46,-54,117],[-35,-43,121],[-26,-24,119],[-18,-13,110],
        [-9,-7,120],[3,12,126],[9,23,119],[21,38,115],[29,51,121],[41,62,107]]
      for(const [root,tip,h] of fringe) {
        const s=tip<0?-1:1,phase=root*.31
        curl(10,8,.08*s,s*.7+11.8,4,.34*s,v=>{
          const z=mix(root,tip,v)+s*8*sin(PI*v-.41+.12*phase)
          const y=mix(150,max(style===3?116:99,h),v)
          const r=(1-v)**.74*(1+.86*sin(3.9*v))
          const x=surface(y,z)-1+6*v+7*sin(PI*v)**.84
          return [x,y,z,r,.99+.12*v+.06*sin(phase)+.13*sin(PI*v)]
        })
      }
      for(let j=0;j<12;j++) {
        const f=j/11,s=j<6?-1:1,phase=j*1.6
        curl(8,4,.31*s,2.1,1.4,.15*s,v=>{
          const z=91*(f-.5)+s*18*v+6*sin(4*v+phase)
          const y=mix(150,(style===3?118:112)+4*sin(phase),v)
          return [surface(y,z)+3+9*sin(2.4*v),y,z,(1-v)**.62,1.14+.09*sin(phase)]
        })
      }
    }
    // Face-framing pieces follow the cheek; the flyaways curl out
    // independently and taper to a single vertex above the collar.
    for(const s of sides) {
      for(let j=0;j<6;j++) {
        const f=j/5,tip=covered?51+24*f:(long?-34:5)+17*f+18*sin(5*j+s)
        const phase=2*j+.52*s
        curl(13,j<3?7:4,-.84*s,j<3?10:3.6,j<3?5:1.9,.72*s,v=>{
          const r=(1-v)**.7*(1+sin(3.45*v))
          const x=42+10*sin(4.2*v+phase)+7*f+7*v
          const z=69+10*f+10*sin(PI*v)+5*cos(6*v+phase)-14*v**3-
            (style===3?11*bell(v-.29,.24):0)
          return [x,mix(155,tip,v),z*s,r,.93+.09*f+.19*v+.07*sin(phase)]
        })
      }
    }
    if(long) kit.longLocks(()=>{
      // Each pair starts in the nape, clears the collar, then opens
      // up along the shoulder blades. Keep the holsters and belt free.
      const bulk=look.top[0]===18?0:look.top[0]===16?44:17
      const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
      // Darker underlayer, beneath the individual ribbons. It keeps
      // the fabric from showing through between two diverging waves.
      patch(17,26,fibre,(u,v)=>{
        const a=2*PI*u,y=mix(125,-418,v),t=ease((85-y)/210)
        const r=(.45+.55*ease(6*v))*(1-ease((v-.51)/.49))**.45
        const wave=sin(9*a+10*v)+.57*sin(16*a-13*v)
        const z=sin(a)*r*(77+t*39+5*wave)
        const x=-82-t*(40+bulk)+r*(15*cos(a)+4*wave)+sin(a)**2*(36-28*t)
        return [x,y,z,tint(hair,.84+.08*wave-.09*cos(a))]
      },true)
      for(let j=0;j<28;j++) {
        const fine=j>=15,f=fine?(j-15)/12:j/14,side=f*2-1
        const edge=abs(side),phase=1.89*j+.7
        const length=451-87*edge**2+28*sin(phase)+10*cos(j*4.4)
        const root=145-7*edge
        const radius=fine?3.5:24-5*edge
        curl(fine?24:29,fine?3:7,.19*side,radius,fine?2.7:20,.8*sin(phase),v=>{
          const y=mix(root,-length,v),down=ease((70-y)/232)
          const wave=sin(v*15+side*2+.6*sin(phase))
          const lift=ease(v*4),drop=1-ease((v-.65)/.35)
          const r=(.17+.83*ease(9*v))*drop**.59
          const spread=74+down*(52+18*sin(v*4.8))+v*20
          const sway=14*sin(11*v+side*3)+9*cos(17*v+phase)+5*sin(26*v+.5*phase)
          const z=side*spread+lift*(sway+8*side)
          const x=-117+58*edge**2-down*(38+bulk+17*edge)+
            (fine?-21*lift:0)+lift*(10*wave+7*sin(21*v+phase)+12*edge*sin(6.7*v))
          return [x,y,z,r,1+.12*sin(phase)+.13*wave+.14*v+(fine?.09:0)]
        })
      }
      // Loose sections run from the temples to the back past the
      // ear, adding depth to the side view and covering the roots.
      for(const s of sides) for(let j=0;j<5;j++) {
        const f=j/4,phase=1.14*j+s
        curl(22,j<3?6:4,.82*s,j<3?18:6,j<3?10:4,-.78*s,v=>{
          const y=mix(153,-278-58*f+22*sin(phase),v)
          const t=ease((125-y)/307)
          const r=(1-ease((v-.58)/.42))**.64*ease(13*v)
          const x=-23-35*f-t*(103+bulk-13*f)+8*sin(12*v+phase)-6*sin(8*v)
          const z=80+63*t+6*f+5*cos(9*v+phase)+7*sin(11*v)
          return [x,y,s*z,r,.94+.15*v+.1*sin(phase)+.1*cos(9*v)]
        })
      }
    })
    else if(open) {
      // A low twisted bun sits below the brim and behind the hairline.
      patch(12,54,fibre,(u,v)=>{
        const t=PI*v,a=2*PI*u+1.77*v,wave=cos(9*a-2.8*t)+.38*cos(19*a-6*t)
        const r=sin(t)*(42+2.6*wave)
        return [-108+42*cos(t),56+r*sin(a),1.03*r*cos(a),tint(hair,.97+.13*wave-.13*cos(t))]
      },true)
    }
  }
  if(!woman && (style===1 || style===2) && hat!==7) {
    for(const s of sides) patch(3,14,cloth,(u,v)=>{
      const z=34*u,y=50-8.1*u*u+mix(-6.3,5.7,v)*sin(PI*(.12+u*.88))**.54
      return [surface(y,z)+1+3*sin(v*PI),y,z*s,tint(hair,.89+.17*v+.16*sin(47*u+5*v))]
    },s<0)
  }
  // Safety frames follow the arch of the brow and taper towards the ear.
  if(style!==3 || [9,11,12,16].includes(hat)) return
  if(woman) {
    // Rose acetate with a slight upsweep and a metal hinge at the
    // temple. The lower rim follows the cheek and clears the lashes.
    const frame=0x9b3d4d,hinge=0xffc7a2
    for(const s of sides) {
      const curve=t=>Math.sign(t)*abs(t)**.77
      patch(8,36,plastic,(u,v)=>{
        const a=2*PI*u,b=2*PI*v,t=curve(cos(a)),rise=curve(sin(a))
        const z=36+(27+2.25*cos(b))*t+2.6*rise
        const y=101.2+(17+2.05*cos(b))*rise+2.8*t+.75*t*t
        const c=blend(frame,0xf59a99,.39-.25*cos(a*3+2*b)+.13*sin(13*a))
        return [117-.00285*z*z+2.1*sin(b),y,z*s,c]
      },s<0)
      patch(10,8,plastic,(u,v)=>{
        const a=v*2*PI,z=64+33*(1-(1-u)**4)+2.5*sin(PI*u)
        return [106-118*u,109-10*u+2.6*cos(a),(z+2*sin(a))*s,u<.13?hinge:frame]
      },s>0)
      oval(hinge,plastic,107,110,65*s,2.7,1.75,2.16,8)
    }
    pad(frame,plastic,117,105.5,0,2.2,1.8,10)
  } else {
    for(const s of sides) {
      const contour=t=>Math.sign(t)*abs(t)**.67
      patch(6,28,plastic,(u,v)=>{
        const p=2*PI*u,q=2*PI*v,z=38+(28+2.8*cos(q))*contour(cos(p))
        const y=97+(18+2.5*cos(q))*contour(sin(p))
        return [120-.0032*z*z+2.4*sin(q),y,z*s,ink]
      },s<0)
      patch(8,10,plastic,(u,v)=>{
        const a=v*2*PI,z=66+31*(1-(1-u)**3)
        return [107-116*u,104-3*u+3.1*cos(a),(z+2.2*sin(a))*s,ink]
      },s>0)
      oval(white,tape,107,104,68*s,2.7,1.7,1.7,6)
    }
    pad(ink,plastic,119,103,0,3.3,2.3,11)
  }
}
