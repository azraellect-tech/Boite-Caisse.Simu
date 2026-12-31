// Rest-pose landmarks in metres. Only the body shape changes.
function operatorBuild(look) {
  return look.body===1
    ? {rise:.044, shoulders:.155, armRest:.191, leg:.086, beltX:.866, beltZ:.871}
    : {rise:0, shoulders:.211, armRest:.175, leg:.101, beltX:1, beltZ:1}
}
// Fabric patterns fitted directly to the cariste rig, in millimetres. Each
// cut goes into its parent joint's indexed mesh, including trims and patches.
// Items from different sets share the same neckline, belt, knees and ankles.
function makeOutfitCut(kit,look) {
  const profile=operatorBuild(look)
  const {shape,oval,pad,casing,badge,cloth,leather,plastic,tape,ink,sole,white,skin,alloy}=kit
  const {sin,cos,PI}=Math,sides=[-1,1]
  const gold=0xffbf39,scarlet=0xe53e39,foam=0xfff4de,glass=0x143348,ice=0x8ddcef
  const dot=(c,k,x,y,z,r)=>oval(c,k,x,y,z,r,r,r,8)
  const band=(c,k,y,h,w,d,x=0,n=16)=>shape(c,k,[[y,w,d,x],[y+h,w,d,x]],n)
  // Trace a strip directly on the contour, including any turns at the knee,
  // waist or shoulder. An arc can wrap from the back to the front.
  function trim(rows,c,k,low,high,lift=3,angle=0,width=2*PI,n=24) {
    const path=[]
    for(let i=1;i<rows.length;i++) {
      const [a,u,v,x=0]=rows[i-1],[b,w,d,z=0]=rows[i]
      if(a>=high || b<=low) continue
      function section(y) {
        const t=(y-a)/(b-a)
        path.push([y,u+(w-u)*t+lift,v+(d-v)*t+lift,x+(z-x)*t])
      }
      if(!path.length) section(Math.max(a,low))
      section(Math.min(b,high))
    }
    const full=width===2*PI
    shape(c,k,path,full?n:Math.max(2,Math.ceil(width*n/(2*PI))),full?0:angle-width/2,full?2*PI:angle+width/2)
  }
  // An embroidered or enamel five-point star. The point and both lower
  // tails are separate tapered sections to keep their edges crisp.
  function star(c,k,x,y,z,r) {
    function ray(a,b,w,q) {
      shape(c,k,[[y+a*r,3,w*r,x,z],[y+b*r,3,q*r,x,z]],8)
    }
    ray(-.44,.28,.49,1)
    ray(.28,1,.28,0)
    for(const s of sides) shape(c,k,[[y-.84*r,3,0,x,z+.63*r*s],[y-.4*r,3,.25*r,x,z+.31*r*s],
      [y+.12*r,3,.21*r,x,z+.26*r*s]],8)
  }

  function hat() {
    const [id,c,b]=look.head
    function cap(top,w=127,d=118) {
      shape(c,cloth,[[143,w,d,-5],[181,w,d,-5],[top-38,w*.85,d*.86,-7],
        [top-11,w*.5,d*.52,-7],[top,0,0,-7]],24)
    }
    function brim(color,w,d,x=0,base=149) {
      shape(color,leather,[[base,0,0,x],[base,w-5,d-4,x],[base+4,w,d,x],[base+10,w,d,x],
        [base+14,w-4,d-4,x],[base+15,0,0,x]],32)
    }
    function lens(x,y,z,w,h) {
      oval(ink,leather,x,y,z,24,h+6,w+6)
      oval(glass,plastic,x+5,y,z,23,h,w)
      oval(ice,tape,x+27,y+h*.34,z-w*.18,2,h*.105,w*.44,8)
    }
    function pompom(x,y,z,r,color) {
      dot(color,cloth,x,y,z,r)
      for(let j=0;j<7;j++) dot(color,cloth,x+.78*r*cos(j*.898),y+3*cos(j*2.7),z+.78*r*sin(j*.898),.39*r)
    }
    switch(id) {
      case 0:
        band(ink,leather,141,18,121,112,-6,24)
        shape(c,plastic,[[152,92,99],[156,126,119],[172,133,122],[214,123,116],[246,102,94],
          [264,75,72],[273,42,49],[274,0,0]],24)
        brim(b,164,130,26,151)
        oval(c,plastic,0,235,0,114,44,22,18)
        for(const s of sides) oval(c,plastic,0,216,57*s,108,49,14,14)
        badge(129,202,72,1,.265)
        break
      case 1:
        cap(247)
        brim(b,104,121,89,145)
        band(b,cloth,148,19,129,120,-5,24)
        dot(b,cloth,-6,245,0,14)
        badge(128,192,78,1,.36)
        for(const s of sides) {
          pad(ink,plastic,-16,137,123*s,18,61,9)
          oval(b,leather,-10,87,129*s,43,54,22)
          oval(ink,plastic,-10,87,143*s,34,41,12)
        }
        break
      case 2:
        shape(ink,leather,[[31,135,131,-13],[92,139,133,-13],[167,134,131,-13]],16,1.25,2*PI-1.25)
        shape(c,plastic,[[143,139,131],[184,142,134],[243,116,112],[268,87,85],[278,0,0]],24)
        brim(c,182,156,-18,143)
        oval(b,plastic,-18,227,0,135,68,31,16)
        band(b,tape,161,13,144,135,0,24)
        shape(b,tape,[[150,9,0,153],[178,13,42,148],[230,10,42,139],[241,6,0,135]],10)
        badge(161,202,57,1,.195)
        break
      case 3:
        shape(c,plastic,[[-1,92,99,4],[12,137,128,4],[95,151,134],[168,146,139],[236,113,109],[264,70,72],[272,0,0]],24)
        shape(glass,plastic,[[67,160,143],[121,168,152],[173,150,145]],14,-1.34,1.34)
        shape(ice,tape,[[151,160,151],[158,158,150]],5,-.88,.18)
        for(const s of sides) {
          oval(b,tape,26,114,139*s,19,21,7)
          pad(ink,plastic,142,36,s*39,11,8,24)
          shape(b,plastic,[[173,153,146],[237,117,112],[268,73,75],[275,0,0]],5,2.77*s-.092,2.77*s+.092)
        }
        band(b,leather,8,13,144,130,5,24)
        break
      case 4:
        shape(c,cloth,[[144,122,118],[182,132,128],[205,150,136],[221,143,131],[236,80,74],[241,0,0]],24)
        band(b,cloth,145,40,136,127,0,24)
        band(foam,cloth,150,5,137,128,0,24)
        badge(139,167,42,1)
        pompom(0,249,0,32,scarlet)
        break
      case 5:
        cap(279,134,127)
        shape(b,cloth,[[135,126,118,-4],[142,141,131,-4],[184,142,132,-4],[193,130,124,-4]],24)
        for(const y of [195,211]) band(b,cloth,y,8,y===195?134:128,y===195?126:121,-6,24)
        for(let j=0;j<26;j++) oval(b,cloth,139*cos(j*PI/13)-4,163,130*sin(j*PI/13),6,23,6,6)
        badge(146,165,55,1)
        pompom(-12,293,0,36,b)
        break
      case 6:
        shape(c,cloth,[[150,134,118],[202,123,110],[242,102,100],[251,83,79],[253,0,0]],24)
        shape(c,cloth,[[126,181,173],[133,182,174],[153,151,134],[163,125,111]],32)
        shape(c,cloth,[[126,181,173],[126,0,0]],32)
        band(b,cloth,159,34,134,120,0,24)
        for(let j=0;j<7;j++) dot(foam,cloth,110,185+19*cos(j*.898),75+19*sin(j*.898),12)
        dot(gold,plastic,122,185,75,14)
        break
      case 7:
        shape(c,cloth,[[141,119,114],[153,129,120],[232,123,119],[267,144,130],[308,139,125],
          [331,105,98],[339,0,0]],24)
        band(b,cloth,145,19,131,122,0,24)
        for(let j=0;j<9;j++) oval(c,cloth,102*cos(j*2*PI/9),283,95*sin(j*2*PI/9),68,66,59,12)
        if(look.body!==1) for(const s of sides) oval(0x513629,cloth,112,59,s*22,12,10,28)
        break
      case 8:
      case 9: {
        const western=id===8
        shape(c,leather,[[148,131,124],[202,123,115],[western?268:236,113,106,-8],[western?278:243,94,83,-8],
          [western?255:224,0,0,-8]],24)
        brim(c,western?179:171,western?158:148,4)
        band(b,leather,164,33,133,123,0,24)
        if(western) {
          for(const s of sides) oval(c,leather,0,171,s*139,92,32,28,14)
          star(gold,tape,136,181,0,24)
        } else {
          for(const s of sides) lens(97,106,46*s,39,26)
          pad(ink,plastic,117,112,0,5,4,20)
        }
        break
      }
      case 10:
        shape(c,plastic,[[-9,101,96],[7,138,131],[67,163,154],[168,160,152],[229,133,125],[276,82,86],[291,0,0]],28)
        shape(b,plastic,[[30,168,153],[107,179,161],[218,143,142]],18,-1.44,1.44)
        shape(glass,plastic,[[43,180,165],[110,187,172],[206,156,151]],18,-1.30,1.30)
        shape(ice,tape,[[153,179,167],[173,172,164]],7,-1.05,-.27)
        oval(white,tape,176,139,-65,5,7,9)
        for(const s of sides) {
          oval(b,plastic,-12,104,151*s,53,60,21)
          oval(white,tape,-12,104,165*s,36,39,12)
        }
        break
      case 11:
        oval(c,cloth,-28,200,0,154,122,176,18)
        for(let j=0;j<12;j++) dot(c,cloth,124*cos(j*PI/6)-24,186+15*cos(j*PI/2),134*sin(j*PI/6),58)
        for(let j=0;j<7;j++) dot(c,cloth,87*cos(j*.898)-21,261,94*sin(j*.898),60)
        for(const s of sides) {
          star(b,tape,119,103,s*46,48)
          oval(glass,plastic,124,104,s*46,9,20,20)
          dot(ice,tape,132,110,s*46-6,5)
        }
        pad(b,tape,118,108,0,4,4,15)
        break
      case 12:
        cap(249)
        brim(c,177,177,0,145)
        for(let j=0;j<3;j++) {
          const a=j*2*PI/3
          shape(c,leather,[[147,179,179],[213,151,151],[234,143,143]],12,a-1.03,a+1.03)
          shape(b,tape,[[225,151,151],[236,145,145]],12,a-1.03,a+1.03)
        }
        pad(foam,cloth,164,184,0,6,11,14)
        oval(foam,cloth,164,200,0,8,19,24)
        for(const s of sides) oval(ink,leather,172,202,9*s,3,6,5)
        oval(sole,leather,104,104,37,18,28,30)
        break
      case 13:
        shape(c,cloth,[[1,101,97],[21,124,121],[66,133,126],[84,129,121]],24)
        shape(c,cloth,[[63,132,126],[152,131,121]],20,.73,2*PI-.73)
        cap(238,132,125)
        band(b,cloth,134,33,135,128,-3,24)
        dot(b,cloth,-131,147,0,24)
        for(const s of sides) shape(b,cloth,[[49,8,17,-156,44*s],[67,10,19,-166,32*s],[145,14,16,-134,0]],8)
        break
      case 14:
      case 15: {
        const frog=id===14
        cap(243,143,136)
        shape(c,cloth,[[10,129,122,-11],[115,143,138,-6],[163,143,136,-5]],20,.96,2*PI-.96)
        if(frog) oval(b,cloth,65,161,0,100,17,118,18)
        else {
          oval(b,leather,123,147,0,91,16,96,16)
          oval(c,cloth,-9,243,0,26,38,19)
        }
        for(const s of sides) {
          const y=frog?234:195,z=(frog?74:55)*s
          if(frog) dot(c,cloth,64,y,z,54)
          dot(foam,plastic,109,y,z,frog?34:27)
          dot(ink,plastic,130,y,z,frog?22:17)
          dot(white,tape,146,y+7,z-5,6)
          oval(frog?0xf9a39a:c,cloth,47,63,117*s,43,33,24)
        }
        break
      }
      case 16:
        // Open carton, with the original face visible in the cut-out.
        for(const s of sides) casing(c,cloth,-9,126,125*s,212,238,13,5)
        casing(c,cloth,-112,126,0,16,238,248,5)
        casing(c,cloth,-8,246,0,236,18,259,20)
        casing(c,cloth,103,196,0,16,92,241,5)
        casing(b,leather,-5,255,0,236,3,43,1)
        casing(b,leather,114,218,0,4,71,43,1)
        for(const s of sides) {
          casing(c,cloth,103,81,101*s,16,149,43,5)
          pad(ink,cloth,114,197,65*s,3,16,6)
          shape(ink,cloth,[[209,4,16,114,s*65],[226,4,0,114,s*65]],8)
        }
        badge(-134,140,111,-1)
        break
      case 17:
        cap(250,123,118)
        band(b,tape,146,52,134,128,0,28)
        for(let j=0;j<10;j++) {
          const a=j*PI/5,x=117*cos(a),z=111*sin(a)
          shape(b,tape,[[188,41,38,x,z],[252,8,8,1.1*x,1.1*z]],8)
          dot(b,tape,x*1.1,262,z*1.1,13)
          dot(j%2?ice:scarlet,plastic,x*1.13,177,z*1.13,13)
        }
        dot(gold,tape,0,255,0,21)
        break
      case 18: {
        if(look.body===1) {
          // A rolled, rippling brim. Both the underside and the raised
          // plaits share the same edge, even where it dips behind the bun.
          const straw=[.64,.85,1.22].map(w=>new THREE.Color(c).multiplyScalar(w).getHex())
          const rows=[[93,152],[155,146],[194,140],[198,142],[198,146]]
          for(let j=0;j<=10;j++) rows.push([194-j*7.5,148+j*1.1])
          rows.push([119,179],[115,197],[113,205],[111,213],[108,221],
            [103,228],[96,234],[87,238],[76,239],[53,237],[31,234],[0,233])
          kit.patch(rows.length-1,72,cloth,(u,v,i,j)=>{
            const [r,h]=rows[j],a=2*PI*u
            const strand=(i+j)%2
            const fold=Math.max(0,(r-117)/81)
            const y=h+(j<16?fold*(11*sin(2*a+.73)-6*cos(3*a-.43)+5*sin(a)):0)
            const tint=j<4?straw[1]:straw[strand?2:j%2?1:0]
            return [-5+r*cos(a),y+.86*strand,r*.922*sin(a),tint]
          })
          shape(b,cloth,[[158,120,112,-5],[162,123,114,-5],[192,120,111,-5],[195,115,106,-5]],36)
          for(const y of [165,188]) band(foam,cloth,y,2,y===165?124:122,y===165?115:113,-5,36)
          // Five overlapping plumeria petals, bent outwards from the ribbon.
          for(let i=0;i<5;i++) {
            const a=2*PI*i/5+.28
            kit.patch(6,10,cloth,(u,v)=>{
              const t=PI*v,phi=2*PI*u
              const along=16-16*cos(t),across=12*sin(t)*cos(phi)+5*v
              const lift=6*sin(t)*sin(phi)+6*v
              const lateral=along*sin(a)+across*cos(a)
              return [82+.66*lateral+.75*lift,191+along*cos(a)-across*sin(a),
                86-.75*lateral+.66*lift,v<.34?gold:foam]
            })
          }
          dot(gold,cloth,90,191,93,9)
        } else {
          // Six stitched gores and a visor with a curved edge and underside.
          const crown=[[141,124,111,-6],[164,125,112,-6],[188,120,109,-6],
            [211,108,100,-6],[229,88,84,-6],[242,59,57,-6],[250,25,24,-6],[252,0,0,-6]]
          shape(c,cloth,crown,36)
          const seam=new THREE.Color(c).multiplyScalar(.56).getHex()
          for(let j=0;j<6;j++) {
            const a=(j+.5)*PI/3
            trim(crown,seam,cloth,146,250,1.8,a,.032,36)
            const x=101*cos(a)-6,z=94*sin(a)
            dot(b,leather,x,220,z,6)
            dot(ink,cloth,x+3*cos(a),223,z+3*sin(a),3.7)
          }
          dot(b,cloth,-6,251,0,11)
          band(b,cloth,140,10,126,113,-6,36)
          const lip=[[0,-8],[.9,-8],[1,-6],[1,-1],[.96,1],[.84,1],[.81,1],[0,1]]
          kit.patch(lip.length-1,32,cloth,(u,v,i,j)=>{
            const [f,h]=lip[j],a=(u-.5)*PI,t=cos(a)
            return [34+(76+91*f)*t,157-24*(1-t*t)-8*f*t+h,(102+9*f)*sin(a),
              j<=1?seam:j===5?foam:b]
          })
          // Sunrise above a pair of rolling waves, on the front panel.
          const front=(y,a,lift,tint)=>{
            const k=crown.findIndex(row=>row[0]>=y)
            const [low,r,d]=crown[k-1],[high,r2,d2]=crown[k]
            const f=(y-low)/(high-low)
            return [-6+(r+(r2-r)*f+lift)*cos(a),y,(d+(d2-d)*f+lift)*sin(a),tint]
          }
          kit.patch(8,16,cloth,(u,v)=>front(198-21*cos(PI*v),.208*(2*u-1)*sin(PI*v),2,b))
          for(const y of [172,182]) kit.patch(1,20,cloth,(u,v)=>{
            const a=(u-.5)*.82
            return front(y+3*sin(16*a)+v*5,a,4,foam)
          })
        }
        break
      }
    }
  }

  // Fit all layers together, including embroidery, piping and pockets.
  // Axes, ankle openings and glove cuffs stay at the same grip coordinates.
  // The cut is baked only when the outfit is constructed, never per frame.
  const bell=(y,centre,radius)=>Math.exp(-(((y-centre)/radius)**2))
  let trouserVertices=0,rigidStart=Infinity,socketStart=Infinity
  const sockets=()=>{socketStart=kit.vertexCount()}
  function fit(part,points) {
    const jacket=part==='veste',arm=part==='manche',sleeve=part.startsWith('gant')
    const thigh=part.startsWith('cuisse'),leg=part==='pantalon'
    const hips=part==='bassin'
    const belt=part==='ceinture',shoe=part.startsWith('chaussure')
    if(!jacket && !arm && !sleeve && !thigh && !leg && !hips && !(look.body && (belt || shoe))) return
    const side=thigh?(part==='cuisse1'?1:-1):0
    const {smoothstep}=THREE.MathUtils
    for(let i=0;i<points.length;i+=3) {
      const x=points[i],y=points[i+1]
      if(thigh && y>-.199 && i/3<trouserVertices) {
        // Ease the round thigh into half the waistband. Both halves
        // meet at the front and back centreline under the belt.
        const around=(4+(i/3%16)*side+16)%16
        const j=Math.min(around,16-around)
        const w=smoothstep(y,-.199,-.082)
        const a=Math.max(0,j-2)*Math.PI/12
        const sideZ=(.196*Math.sin(a)-profile.leg)*side
        const depth=j===0?0:j===1?.101:.135*Math.cos(a)
        points[i]+=(depth*(around>8?-1:1)-.004-points[i])*w
        points[i+2]+=(sideZ-points[i+2])*w
      }
      if(!look.body) continue
      if(jacket) {
        // Raise the waist while leaving the collar and shoulders in place.
        points[i+1]+=profile.rise*(1-smoothstep(y,.028,.372))
        if(i/3>=rigidStart) {
          points[i+1]=y+profile.rise*.4
          if(look.top[0]===10 && x>0) points[i]+=.036
          continue
        }
        // Keep a soft tangent from chest to waist, without a second
        // bulge above the belt. The back is flatter than the front.
        const neck=smoothstep(y,.438,.552)
        const waist=bell(y,.132,.107)
        const shoulder=smoothstep(y,.32,.475)
        const bust=bell(y,.325,y<.325?.100:.118)
        const side=bell(Math.abs(points[i+2]),.064,.065)
        const depth=.866-.109*waist-.042*shoulder-.034*neck
        const width=.826-.121*waist-.104*shoulder+.026*neck
        points[i]*=depth
        points[i+2]*=width
        if(look.top[0]!==16)
          points[i]+=smoothstep(x,.001,.109)*bust*(.032+.017*side)
      } else if(hips || thigh) {
        // Shift the crotch and the side seams up together. The side
        // profile rounds out below the belt and tapers into the knee.
        const offset=side*profile.leg
        const seat=bell(y,-.105,.096)
        const full=smoothstep(y,-.334,-.15)
        const waist=smoothstep(y,-.126,-.007)
        const px=points[i],pz=points[i+2]
        points[i+1]+=profile.rise*smoothstep(y,-.37,-.148)
        points[i]=px*(.737+.190*full+.058*seat-.048*waist)-.016*seat
        const width=.757+.225*full-.144*waist
        // Tuck the inner seam inwards continuously rather than folding
        // the two legs into each other where they meet at the waist.
        const paired=smoothstep(y,-.185,-.103)
        points[i+2]=pz*width+(width-1)*offset*paired
      } else if(belt) {
        // Preserve the inner radius of each rigid holster.
        const socket=i/3>=socketStart
        const z=points[i+2]
        points[i]+=(profile.beltX-1)*(socket?(z>0?-.172:-.167):x)
        points[i+2]+=(profile.beltZ-1)*(socket?(z>0?.183:-.179):z)
      } else if(leg) {
        const calf=bell(y,-.136,.068)
        const opening=smoothstep(y,-.29,-.168)
        points[i]*=.785-.048*opening+.064*calf*(1-smoothstep(y,-.11,-.04))
        points[i+2]*=.777-.020*opening+.049*calf*(1-smoothstep(y,-.11,-.04))
      } else if(shoe) {
        // The soft webbed tips already sit behind the normal toe cap.
        // Leave their full reach for the toe support when getting up.
        if(![14,15].includes(look.shoes[0])) points[i]*=.915
        points[i+2]*=.853
      } else {
        const scale=arm?.705+.063*smoothstep(y,-.208,-.02):
          1-.295*smoothstep(y,-.249,-.134)+.050*bell(y,-.095,.043)*(1-smoothstep(y,-.09,-.02))
        points[i]*=scale
        points[i+2]*=scale
      }
    }
  }

  // A continuous surface from the waistband to the head joint. The
  // swim top and the shoulder straps follow the same rings as the skin.
  function swimTop(c,b) {
    const rows=[[-42,0,0],[-34,96,132],[15,110,147],[44,115,157],[76,114,157],
      [123,109,153],[161,111,151],[205,116,157],[232,118,161],[251,120,164],
      [270,121,168],[288,122,172],[307,123,176],[328,124,179],[350,123,182],
      [376,119,187],[402,114,192],[429,109,199],[448,103,206],[465,96,218],
      [481,90,204],[493,84,159],[504,77,122],[515,67,89],[527,60,67],
      [545,57,59],[580,55,57],[622,54,57],[628,0,0]]
    shape(skin,leather,rows,40)
    if(!look.body) return
    function radii(y) {
      const i=rows.findIndex(r=>r[0]>=y)
      const [h,x,z]=rows[i-1],[h2,x2,z2]=rows[i]
      const f=(y-h)/(h2-h)
      return [x+f*(x2-x),z+f*(z2-z)]
    }
    function onBody(a,y,lift,color) {
      const [x,z]=radii(y)
      return [(x+lift)*cos(a),y,(z+lift)*sin(a),color]
    }
    // Scoop neck at the front, lower straight band at the back.
    const {smoothstep}=THREE.MathUtils
    const neck=a=>282+85*smoothstep(cos(a),-.25,.93)+
      52*Math.exp(-(((Math.abs(a)-.68)/.41)**2))
    function panel(tint,lift,low,high,n) {
      kit.patch(n,64,cloth,(u,v)=>{
        const a=(u-.5)*2*PI,y=neck(a)
        return onBody(a,(1-v)*low(y)+v*high(y),lift,tint)
      })
    }
    panel(c,5,()=>232,y=>y,16)
    panel(b,7,()=>232,()=>243,2)
    panel(b,7,y=>y-8,y=>y,2)
    for(const s of sides) {
      // Continue each strap around the shoulder, from front to back.
      // Winding follows the direction of travel over the shoulder.
      function strap(tint,center,width,lift) {
        kit.patch(34,5,cloth,(u,v)=>{
          const a=v*PI,z=center+(u-.5)*width
          const tip=z>=122?504-(z-122)*11/37:504+(122-z)*11/33
          const y=tip-(tip-(a<PI/2?401:274))*cos(a)**2
          const [rx,rz]=radii(y)
          const x=(rx+lift)*Math.sign(cos(a))*Math.sqrt(Math.max(0,1-(z/rz)**2))
          return [x,y+lift*sin(a)**8,s*z,tint]
        },s<0)
      }
      strap(b,110,28,4)
      strap(c,110,16,6)
    }
    // Small contrasting tie, stitched centre and two short tails.
    for(const s of sides) {
      shape(b,cloth,[[341,1,1,127,s*23],[352,5,12,128,s*18],
        [363,6,14,127,s*15],[372,4,8,126,s*22],[374,0,0,125,s*24]],10)
    }
    oval(c,cloth,131,358,0,10,12,11,12)
  }


  function jacket() {
    const [id,c,b]=look.top
    if(id===18) return swimTop(c,b)
    const base=[0,6,8,17].includes(id)?b:c
    // More sections at the waist, darts and upper chest keep curved
    // seams smooth. Trims and zipper use exactly these same profiles.
    const body=[[-34,0,0],[-26,130,174],[19,140,183],[49,139,185],[78,134,176],
      [143,124,170],[181,125,166],
      ...(look.body?[[209,125,166],[230,125,168],[253,126,171],[273,128,175],
        [297,131,178],[318,132,180],[340,132,183],[361,131,186],[382,130,189],[405,127,192],[429,123,194]]
        :[[230,125,168],[326,132,181],[398,128,191]]),
      [458,116,194],[478,107,187],[504,90,153],[524,78,112],[536,62,70]]
    const vest=[[16,144,191],[41,148,193],[84,143,188],[146,138,183],[185,134,178],
      ...(look.body?[[210,134,179],[237,135,182],[259,137,186],[279,140,190],
        [298,143,195],[316,145,199],[338,148,202],[356,149,204],[378,149,206],
        [398,149,208],[415,149,209],[432,147,210],[452,140,208]]
        :[[237,135,182],[316,145,199],[364,149,205],[432,147,210]]),
      [472,129,201],[496,113,179],[513,94,142],[522,74,111],[524,56,64]]
    shape(base,cloth,body,24)
    const vestCut=[0,1,2,3,6,7,8,9,10,11,12,13,17].includes(id)
    const outer=vestCut?vest:body
    const strip=(...args)=>trim(outer,...args)
    if(vestCut) {
      shape(c,id===8?leather:cloth,vest,24)
      strip(ink,leather,25,39)
    }
    // A continuous sloped yoke lies under the sleeve heads.
    shape(base,cloth,[[377,76,176],[435,95,243],[464,91,236],[486,88,219],
      [504,82,179],[523,73,125],[538,64,74]],28)
    // The top seam sits inside the head pivot so no skin hole appears
    // when the cariste looks over a shoulder or bends down for the plug.
    shape(base,cloth,[[483,76,101],[531,91,103],[551,76,85],[552,53,64]],16)
    shape(skin,leather,[[538,76,70,-3],[555,64,63,-7],[579,57,58,-10],
      [605,62,63,-12],[639,61,57,-12],[660,42,45,-11]],20)
    function zipper(color=ink) {
      strip(color,leather,35,521,8,0,.088)
      pad(alloy,tape,151,453,0,7,15,7)
    }
    function pocket(s,color,flap) {
      const lift=look.body?12:0
      casing(color,cloth,144+lift,363,s*79,22,93,97,10)
      casing(flap,cloth,154+lift,395,s*79,17,28,101,7)
      dot(alloy,tape,163+lift,391,s*79,6)
    }
    function piping(color,offset,lift) {
      for(const s of sides) for(const centre of [s*offset,PI+s*offset])
        strip(color,cloth,47,507,lift,centre,.14)
    }
    function buttons(color,columns=1) {
      for(const y of [146,223,300,377]) for(const s of columns===2?sides:[0])
        oval(color,tape,y===223?135:143,y,46*s,10,12,12,8)
    }
    // Keep diagonal sashes just outside the fitted chest profile. Use
    // the inboard edge of the ribbon to clear the rounded chest.
    function sash(color,rows,lift=3) {
      shape(color,leather,rows.map(([y,z,w])=>{
        const i=outer.findIndex(r=>r[0]>=y)
        const [h,x,r]=outer[i-1],[t,u,v]=outer[i],f=(y-h)/(t-h)
        const d=Math.max(0,Math.abs(z)-w)/(r+f*(v-r))
        const front=(x+f*(u-x))*Math.sqrt(Math.max(0,1-d*d))
        return [y,8,w,front+lift,z]
      }),12)
    }
    // Sew the oval bib to the jumpsuit so its edges stay above the fabric.
    function bib(color,centre,height,width) {
      kit.patch(24,18,cloth,(u,v)=>{
        const y=centre-height*cos(PI*v)
        const i=body.findIndex(r=>r[0]>=y)
        const [h,x,r]=body[i-1],[t,a,b]=body[i],f=(y-h)/(t-h)
        const angle=(2*u-1)*width*sin(PI*v)
        return [(x+f*(a-x)+5)*cos(angle),y,(r+f*(b-r)+5)*sin(angle),color]
      })
    }
    function lapels(color) {
      for(const s of sides) sash(color,[[236,0,0],[347,36*s,18],[409,68*s,38],
        [428,52*s,17],[453,77*s,41],[479,77*s,34],[506,60*s,16]])
    }
    switch(id) {
      case 0:
        for(const y of [85,182]) {
          strip(0xff7617,cloth,y-6,y+43)
          strip(white,tape,y,y+37,5)
        }
        for(const s of sides) for(const mid of [s*.62,PI+s*.62]) strip(white,tape,236,516,5,mid,.242)
        zipper()
        pad(ink,plastic,145,398,62,13,35,41)
        pad(white,tape,155,398,62,6,24,31)
        pad(0xff7617,plastic,160,397,62,3,7,25)
        badge(-155,366,142,-1)
        break
      case 1:
        strip(b,cloth,401,505)
        strip(white,tape,393,401)
        zipper()
        for(const s of sides) pocket(s,c,b)
        for(let i=0;i<3;i++) pad([scarlet,gold,ice][i],plastic,139,424,65+13*i,6,26,5)
        badge(-155,348,149,-1)
        break
      case 2:
        for(const y of [85,321]) {
          strip(b,cloth,y,y+53)
          strip(white,tape,y+15,y+38,5)
        }
        shape(c,leather,[[455,131,157],[521,119,145],[573,99,120],[577,78,91]],24)
        zipper()
        for(const y of [162,230,298,389]) casing(ink,leather,y===230?141:151,y,0,14,22,67,6)
        for(const s of sides) pocket(s,c,ink)
        badge(-156,410,83,-1)
        break
      case 3:
        strip(b,cloth,75,503,5,.64,.32)
        strip(b,cloth,75,503,5,.32,.11)
        strip(b,cloth,75,503,5,PI,.55)
        // Stagger the checkers instead of repeating a decal on the seams.
        for(let j=0;j<2;j++) for(let i=-5;i<5;i++)
          strip((i+j)%2?white:ink,cloth,268+j*30,298+j*30,9,i*.166+.083,.166)
        zipper()
        badge(156,393,79,1)
        badge(-161,369,141,-1)
        break
      case 4:
        for(let j=0;j<8;j++) strip(b,cloth,61+j*47,80+j*47)
        strip(b,cloth,427,501)
        if(look.body) {
          for(const s of sides) sash(b,[[314,0,9],[355,21*s,16],[403,46*s,24],
            [437,60*s,29],[471,71*s,33],[497,80*s,36],[516,81*s,38]],9)
        } else for(const s of sides) shape(b,cloth,[[291,8,8,136,18*s],[415,15,24,128,59*s],[516,10,38,72,81*s]],10)
        dot(scarlet,cloth,149,340,0,21)
        shape(scarlet,cloth,[[234,8,22,140,12],[329,14,14,149]],8)
        break
      case 5:
        for(let j=0;j<6;j++) {
          const y=30+j*76,w=150-14*sin(j*.8),d=194-17*sin(j*.8)
          shape(j===5?b:c,cloth,[[y,w-14,d-14],[y+13,w,d],[y+38,w+6,d+6],
            [y+65,w,d],[y+76,w-14,d-14]],24)
        }
        shape(b,cloth,[[458,119,176],[482,142,184],[515,130,162],[542,101,137],[555,76,99]],24)
        for(let j=0;j<6;j++) pad(ink,leather,155-14*sin(j*.8),68+j*76,0,7,40,9)
        badge(158,397,58,1)
        break
      case 6:
        strip(b,cloth,376,515,5)
        piping(c,.68,10)
        for(const s of sides) dot(gold,tape,123,378,124*s,13)
        casing(c,cloth,142,286,0,28,126,175,16)
        casing(b,cloth,155,329,0,8,14,174,3)
        oval(0x82be47,cloth,160,291,-10,5,29,17)
        oval(0x53883c,cloth,160,281,15,5,19,15)
        break
      case 7:
        strip(b,cloth,45,457,5,.5,.053)
        strip(b,cloth,48,96)
        buttons(b,2)
        band(b,cloth,525,28,92,112)
        for(const s of sides) oval(b,cloth,113,480,s*33,27,24,39)
        dot(ink,cloth,139,477,0,17)
        break
      case 8:
        strip(b,cloth,47,502,5,0,.58)
        strip(b,cloth,375,503,5,0,.68)
        for(const s of sides) {
          sash(c,[[298,61*s,18],[378,76*s,36],[450,94*s,53],[474,91*s,38],[500,87*s,20]],7)
          for(let i=0;i<5;i++) pad(c,leather,143-i*8,236,s*(51+19*i),7,36-i*4,7)
        }
        shape(scarlet,cloth,[[375,12,0,163],[465,17,81,133],[499,14,75,101]],10)
        star(gold,tape,163,393,-89,38)
        break
      case 9:
        strip(b,leather,102,152)
        casing(gold,tape,145,126,0,12,43,69,4)
        casing(ink,leather,152,126,0,6,29,55,3)
        lapels(b)
        for(const y of [211,285,359]) for(const s of sides) dot(ink,plastic,y===211?135:142,y,49*s,10)
        strip(b,cloth,440,503,6,PI,2.4)
        break
      case 10:
        shape(b,plastic,[[462,128,166],[482,169,184],[511,168,181],[524,141,163]],24)
        band(alloy,tape,492,11,170,186,0,24)
        strip(b,leather,73,137)
        rigidStart=kit.vertexCount()
        casing(b,plastic,136,333,0,45,163,189,13)
        casing(ink,plastic,161,357,0,10,72,158,9)
        badge(172,360,62,1)
        for(let j=0;j<4;j++) dot([ice,gold,scarlet,foam][j],tape,161,290,-54+36*j,10)
        casing(b,plastic,-152,299,0,82,261,218,23)
        for(const s of sides) pad(c,plastic,-190,288,69*s,39,110,34)
        break
      case 11:
        strip(ink,cloth,37,492,5,0,.6)
        lapels(b)
        for(let j=0;j<4;j++) for(const s of sides) {
          const a=s*(.76+.064*(j%2))
          oval(b,tape,99,143+57*j,137*sin(a)+s*43,9,12,9,6)
          star(b,tape,-143,182+j*63,52*s,24)
        }
        star(b,tape,162,352,0,47)
        strip(b,tape,53,89)
        break
      case 12:
        strip(foam,cloth,55,523,6,0,.74)
        strip(b,leather,69,156)
        for(const s of sides) {
          oval(b,tape,0,485,s*187,90,25,79)
          for(let j=0;j<3;j++) dot(b,tape,130,208+j*67,s*77,11)
        }
        for(let j=0;j<4;j++) oval(white,cloth,147-j*6,315+j*41,0,23,31,53-j*6,10)
        break
      case 13:
        sash(ink,[[114,105,24],[184,69,32],[257,31,34],[346,-13,36],[422,-65,39],[462,-93,39],[492,-119,34]],7)
        sash(b,[[155,-99,12],[220,-59,18],[287,-22,19],[358,23,20],[431,76,23],[473,108,24],[489,119,22]])
        strip(b,cloth,54,130,7)
        dot(b,cloth,144,103,63,24)
        band(ink,cloth,500,49,94,113)
        break
      case 14:
        if(look.body) bib(b,243,182,.805)
        else oval(b,cloth,85,243,0,77,220,147,18)
        for(const s of sides) {
          oval(b,cloth,-103,328,107*s,22,39,27,9)
          oval(b,cloth,-131,227,37*s,15,25,20,9)
          oval(b,cloth,-90,134,144*s,17,32,28,9)
        }
        break
      case 15:
        if(look.body) bib(foam,234,174,.85)
        else oval(foam,cloth,70,234,0,91,208,157,18)
        for(const s of sides) {
          oval(b,cloth,122,442,41*s,27,34,53)
          oval(c,cloth,-106,201,57*s,52,115,74)
        }
        dot(c,plastic,147,443,0,25)
        oval(c,cloth,-145,175,0,63,62,67)
        break
      case 16:
        rigidStart=kit.vertexCount()
        casing(c,cloth,0,268,0,311,438,389,14)
        casing(b,leather,0,488,0,303,7,72,3)
        for(const s of sides) {
          casing(b,leather,157*s,268,0,6,434,71,2)
          casing(foam,cloth,161*s,299,0,6,157,169,2)
          badge(169*s,327,76,s)
          for(let i=0;i<14;i++) pad(ink,cloth,166*s,254,(i*10-65)*s,4,19,i%3?2:4)
        }
        break
      case 17:
        strip(b,cloth,66,489,6,0,.52)
        strip(b,tape,70,100)
        buttons(gold)
        shape(foam,cloth,[[423,149,213],[444,158,236],[478,140,214],[510,112,175],[528,73,96]],24)
        for(let j=-4;j<=4;j++) oval(ink,cloth,153*cos(j*.31),455,229*sin(j*.31),7,13,7,6)
        oval(gold,tape,150,413,0,16,51,43)
        oval(0x2580b5,plastic,158,413,0,13,39,33)
        break
    }
  }

  function sleeve() {
    const [id,c,b]=look.top,base=[0,6,8,17].includes(id)?b:c
    if(id===18) {
      shape(skin,leather,[[-282,46,43],[-262,46,43],[-230,48,44],[-177,56,50,2],
        [-129,59,54,3],[-84,57,51,1],[-45,65,58,-1],[-16,72,65,-2],[6,70,62,-2],
        [19,62,54,-2],[31,51,43,-2],[40,32,28,-2],[45,0,0]],16)
      return
    }
    const rows=[[-282,64,58],[-266,64,58],[-252,65,59],[-242,63,57],
      [-229,68,62],[-203,70,63],[-160,73,65],[-112,76,69],[-68,75,70,-1],
      [-32,80,74,-2],[-4,81,72,-2],[18,78,67,-1],[32,65,57],[43,51,43],
      [50,34,32],[56,0,0]]
    shape(base,cloth,rows,16)
    const cuff=(color,y,h,k=cloth,lift=3)=>trim(rows,color,k,y,y+h,lift,0,2*PI,16)
    cuff(base,-237,10,cloth,2)
    if(id===4) {
      for(let j=0;j<5;j++) cuff(b,-214+j*46,20)
    } else if(id===5 || id===10) {
      for(let j=0;j<3;j++) {
        const y=-266+85*j
        shape(j===2?b:c,cloth,[[y,67,63],[y+19,82,74],[y+67,85,78],[y+85,75,70]],16)
      }
      band(b,leather,-269,23,80,74)
    } else if(id===2) {
      cuff(b,-203,65)
      cuff(white,-186,31,tape,5)
    } else if(id===12 || id===17) {
      cuff(id===12?b:foam,-67,58,cloth,6)
      cuff(gold,-80,14,tape)
    } else if(id===14 || id===15) {
      for(let j=0;j<3;j++) cuff(b,-208+j*46,14)
    } else {
      cuff(id===0?white:b,-176,30,id===0?tape:cloth)
      cuff(base,-236,4,cloth,2)
      if(id===3 || id===11) cuff(white,-138,7,tape)
    }
  }

  function hips() {
    const [id,c,b]=look.legs
    if(id===18) {
      // The centre bridge stays on the pelvis, even when the legs part on
      // the way into the cab. The outer panels move with the thighs.
      shape(c,cloth,[[-148,0,0,-6],[-137,72,37,-9],[-118,106,58,-11],
        [-86,117,78,-9],[-38,117,108,-6],[-8,89,85,-4],[2,0,0,-4]],24)
      const waist=[[-9,123,176,-4],[-4,131,185,-4],[4,131,186,-4],
        [25,128,180,-3],[42,126,177,-3],[45,119,163,-3],[45,0,0,-3]]
      shape(c,cloth,waist,32)
      trim(waist,b,cloth,28,40,2,0,PI*2,32)
      trim(waist,foam,cloth,21,24,2,0,PI*2,32)
      return
    }
    shape(c,cloth,[[-101,90,66,-4],[-87,129,184,-4],[-53,131,189,-4],
      [-29,135,192,-4],[9,138,186,-3],[20,110,159],[22,0,0]],28)
    const thread=new THREE.Color(c).multiplyScalar(.69).getHex()
    shape(thread,cloth,[[-129,1,1,88],[-89,3,3,131],[-34,3,3,132]],8)
  }
  function swimLeg(s,c,b) {
    // At the knee, keep the same 16-point ring as the animated calf.
    shape(skin,leather,[[-415,64,58],[-393,63,59],[-370,67,61,-1],
      [-338,71,65,-2],[-301,76,71,-2],[-262,83,77,-2],[-236,87,80,-3],[-222,88,81,-3]],16)
    // An angled opening is part of the continuous body surface. No
    // overlapping skin beneath the fabric, even when the hips flex.
    const {smoothstep,lerp}=THREE.MathUtils
    function panel(levels,tint,material) {
      kit.patch(levels.length-1,16,material,(u,v,i,j)=>{
        const a=2*PI*u-s*PI/2,front=cos(a),outside=s*sin(a)
        const edge=(look.body?-104:-123)+(look.body?48:32)*outside+7*front
        const [y,lift=0]=levels[j](edge)
        const t=smoothstep(y,-222,-115),blend=smoothstep(y,-198,look.body?-135:-147)
        // Each leg becomes half an ellipse at the waistband. The inner
        // third of each ring is the hidden seam on the centre plane.
        const arc=Math.max(0,Math.acos(-outside)-PI*.25)*2/3
        const half=profile.leg*1000
        const x=lerp(-3-5*t+front*(88+14*t),-4+Math.sign(front)*(128+lift)*
          Math.min(cos(arc),Math.abs(front)*1.8),blend)
        const z=lerp(outside*(81+9*t),(186+lift)*sin(arc)-half-3,blend)
        return [x,y,z*s,tint]
      })
    }
    panel([()=>[-222],e=>[lerp(-222,e,.22)],e=>[lerp(-222,e,.45)],
      e=>[lerp(-222,e,.68)],e=>[lerp(-222,e,.88)],e=>[e]],skin,leather)
    panel([e=>[e],e=>[e+2,2],e=>[e+8,2]],b,cloth)
    panel([e=>[e+8,2],e=>[e+10,1],e=>[lerp(e+10,1,.24),1],
      e=>[lerp(e+10,1,.52),1],e=>[lerp(e+10,1,.76),1],()=>[1,1]],c,cloth)
  }
  // Patterns terminate at the common loop on each knee.
  function weave(id,rows,color,low,high) {
    if(id===7) {
      // A tiny broken check. Each tooth has one diagonal corner and a
      // staggered tail, wider at the thigh than it is at the cuff.
      const unit=PI/6
      for(let y=low,i=0;y<high-14;y+=36,i++) for(let j=0;j<6;j++) {
        const a=j*2*unit+(i%2)*unit
        trim(rows,color,cloth,y,y+21,4,a,unit,16)
        trim(rows,color,cloth,y+21,y+30,4,a+unit/4,unit/2,16)
      }
    } else {
      for(let j=0;j<6;j++) trim(rows,color,cloth,low,high,4,j*PI/3,.056,16)
      for(let y=low;y<high-16;y+=77) {
        trim(rows,color,cloth,y,y+4,3,0,2*PI,16)
        trim(rows,color,cloth,y+11,y+14,3,0,2*PI,16)
      }
    }
  }
  function thigh(s) {
    const [id,c,b]=look.legs
    if(id===18) return swimLeg(s,c,b)
    const rows=[[-415,83,76],[-399,83,76],[-382,84,76,-1],[-363,82,75,-2],
      [-350,87,79,-3],[-337,87,79,-3],[-313,88,79,-4],[-281,93,82,-4],
      [-205,101,88,-7],[-176,109,91,-8],[-144,111,93,-8],[-116,114,96,-10],
      [-96,118,97,-10],...(look.body?[[-81,119,98,-10],[-69,120,99,-10]]:[]),[-53,122,100,-10],[-24,117,96,-10],[4,98,83,-8]]
    trouserVertices=shape(c,cloth,rows,16)+16
    const panel=(color,y,end,w,k=cloth,lift=5)=>trim(rows,color,k,y,end,lift,s*PI/2,w,16)
    function pocket(color,flap) {
      casing(color,cloth,-2,-212,s*88,131,144,36,10)
      casing(flap,cloth,-2,-161,s*103,138,46,22,6)
      oval(ink,plastic,-3,-160,s*115,9,9,5,8)
    }
    switch(id) {
      case 0:
      case 1:
      case 6:
        pocket(id===0?b:c,id===0?c:b)
        if(id===1) {
          panel(b,-119,-29,.24)
          panel(b,-383,-286,.24)
          trim(rows,b,cloth,-360,-331,4,0,2*PI,16)
        }
        if(id===6) {
          trim(rows,b,cloth,-392,-301,4,0,1.53,16)
          for(const j of [-36,0,36]) pad(b,leather,j,-230,s*108,7,48,5)
        }
        break
      case 2:
        panel(b,-404,-54,.26)
        pocket(c,ink)
        trim(rows,b,cloth,-343,-302,5,0,2*PI,16)
        trim(rows,white,tape,-333,-312,7,0,2*PI,16)
        break
      case 3:
      case 5:
      case 11:
        panel(b,-420,-49,id===5?.29:.48,id===11?tape:cloth)
        if(id!==5) panel(c,-416,-48,.11,cloth,8)
        if(id===3) {
          casing(white,plastic,92,-196,0,16,92,112,12)
          badge(113,-196,89,1)
        } else if(id===5) oval(b,leather,66,-280,s*29,35,101,61)
        else star(b,tape,101,-163,0,45)
        break
      case 4:
        casing(c,cloth,95,-139,s*27,18,128,81,12)
        for(let j=0;j<3;j++) dot(b,plastic,105,-99-33*j,41*s,7)
        trim(rows,b,cloth,-386,-367,4,0,2*PI,16)
        break
      case 7:
      case 9:
        weave(id,rows,b,-395,-75)
        break
      case 8:
        panel(b,-398,-61,2.52,leather)
        for(let j=0;j<5;j++) {
          const y=-111-53*j
          pad(b,leather,-72,y,75*s,32,14,9)
          dot(gold,tape,7,y,94*s,7)
        }
        break
      case 10:
        for(let j=0;j<3;j++) {
          const y=-378+j*98
          shape(c,cloth,[[y,87,81],[y+18,108,97,-7],[y+77,112,98,-8],[y+98,96,88,-6]],16)
        }
        trim(rows,b,plastic,-223,-158,14,0,2*PI,16)
        casing(b,plastic,91,-181,s*19,31,104,97,11)
        casing(ink,leather,109,-183,s*19,12,56,71,7)
        break
      case 12:
        for(let j=0;j<6;j++) trim(rows,b,cloth,-405,-63,4,j*PI/3,.34,16)
        trim(rows,b,leather,-304,-263,7,0,2*PI,16)
        break
      case 13:
        shape(c,cloth,[[-419,71,66],[-367,109,91],[-289,124,99],[-93,116,94,-10]],16)
        for(const z of [-49,0,49]) shape(b,cloth,[[-362,9,4,88,z*.71],[-287,12,11,115-Math.abs(z)*.3,z],
          [-127,8,7,100-Math.abs(z)*.3,z]],6)
        break
      case 14:
        for(let j=0;j<4;j++) oval(b,cloth,77,-124-60*j,s*(j%2?46:-38),21,j%2?21:31,26)
        break
      case 15:
        shape(b,cloth,[[-304,85,80],[-287,111,92],[-153,127,99,-12],[-52,119,96,-11]],16)
        for(let j=-1;j<=1;j++) oval(b,cloth,66,-266+14*j,49*j,43,72,41)
        break
      case 16:
        casing(c,cloth,-4,-223,0,221,338,184,9)
        casing(b,leather,-3,-149,0,226,41,188,6)
        casing(foam,cloth,109,-239,0,8,94,129,3)
        for(let j=0;j<10;j++) pad(ink,plastic,114,-240,11*j-51,3,31,j%3?2:4)
        break
      case 17:
        for(let j=0;j<6;j++) trim(rows,b,cloth,-401,-60,5,j*PI/3,.15,16)
        trim(rows,b,tape,-389,-343,8,0,2*PI,16)
        for(let j=0;j<4;j++) dot(gold,tape,7,-131-48*j,s*93,10)
        break
    }
  }
  function shin() {
    const [id,c,b]=look.legs
    const flare=id===11
    const rows=[[-415,70,69],[-380,flare?119:78,flare?97:76],[-349,flare?121:74,flare?96:71],
      [-316,flare?114:80,flare?92:76,3],[-273,flare?103:74,flare?87:71,0],
      [-239,flare?94:76,flare?84:72,-2],[-166,83,77,-5],[-118,86,79,-5],
      [-94,83,77,-4],[-71,82,76,-2],[-59,84,77,-1],[-47,81,74],[-29,83,76],[-15,83,76],[0,83,76]]
    const bare=id===18
    const calf=(bare || look.shoes[0]===18) && [[-455,0,0,-6],[-442,35,32,-6],[-423,41,37,-5],
      [-409,42,37,-4],[-389,40,33,-5],[-366,40,33,-6],
      [-327,43,37,-7],[-274,49,42,-8],[-214,59,49,-11],[-168,68,56,-12],
      [-132,71,60,-11],[-105,68,58,-8],[-71,61,54,-3],[-45,59,54,-1],
      [-26,62,57],[0,64,58]]
    if(!bare && look.shoes[0]===18) {
      // End regular trousers above the ankle, with a folded-under hem.
      rows[0]=[-378,38,32,-5]
      rows[1][0]=-376
      shape(skin,leather,calf.slice(0,6),16)
    }
    const edge=bare?shape(skin,leather,calf,16):shape(id===17?foam:c,cloth,rows,16)
    // Keep the high boot shaft on the shin instead of rotating a rigid
    // pipe into the leg when the heel lifts. Wide cuffs cover its top.
    const [shoe,upper,piping]=look.shoes
    if([2,5,6,8,10,12].includes(shoe)) {
      const high=[6,8,12].includes(shoe),y=high?-221:-279
      shape(upper,leather,[[-409,98,83,19],[-375,101,87,6],[y-36,92,87],[y,97,91],
        [y+6,95,90],[y+6,73,68]],18)
      // The usual trouser cuff no longer fills the boot opening.
      if(bare) shape(sole,leather,[[y+6,73,68],[y-16,56,52],[y-19,32,28,-7]],18)
      band(piping,leather,y-23,24,99,92,0,18)
      if(!high) {
        for(const h of [-370,-330]) {
          band(shoe===2?ink:piping,leather,h,24,105,90,4,18)
          casing(shoe===2?piping:ink,plastic,106,h+12,0,14,24,54,4)
        }
        if(shoe===5) for(const s of sides) pad(foam,cloth,3,-281,80*s,47,19,17)
      }
      if(shoe===8) star(piping,tape,100,-301,0,29)
      if(shoe===12) band(sole,leather,-299,42,99,92,0,18)
    }
    if(bare) return edge
    const ring=(color,y,h,k=cloth,lift=4)=>trim(rows,color,k,y,y+h,lift,0,2*PI,16)
    switch(id) {
      case 0:
      case 1:
      case 2:
      case 6:
        // A stitched abrasion panel wraps the front of the knee.
        for(const [lift,material] of [[3,cloth],[6,leather]]) {
          const color=lift===3?b:id===6?b:new THREE.Color(c).lerp(new THREE.Color(ink),.59).getHex()
          const cut=lift===3?0:6
          shape(color,material,[[-79+cut,82+lift,75+lift],[-51,83+lift,76+lift],[-25,83+lift,76+lift],
            [0,83+lift,76+lift],[22,84+lift,76+lift],[49,84+lift,76+lift,-2],[72-cut,87+lift,79+lift,-3]],
            8,-.81+cut*.01,.81-cut*.01)
        }
        if(id===0) ring(white,-298,32,tape)
        if(id===1) for(const y of [-277,-260]) ring(b,y,10)
        if(id===2) {
          ring(b,-308,63)
          ring(white,-291,28,tape,6)
        }
        if(id===6) ring(b,-332,71,leather)
        break
      case 3:
      case 5:
      case 11:
        for(const s of sides) trim(rows,b,cloth,-374,-4,5,s*PI/2,id===5?.29:.48,16)
        if(id===3) ring(b,-282,25)
        if(id===5) oval(b,plastic,69,-97,0,37,138,64)
        if(id===11) ring(b,-374,26,tape,8)
        break
      case 4:
        for(let j=0;j<3;j++) ring(b,-336+40*j,20)
        break
      case 7:
      case 9:
        weave(id,rows,b,-350,-17)
        break
      case 8:
        for(const s of sides) trim(rows,b,leather,-343,-12,4,s*PI/2,1.75,16)
        ring(b,-263,48,leather,6)
        break
      case 10:
        for(const y of [-240,-145]) ring(b,y,28,plastic,7)
        oval(ink,leather,67,0,0,35,91,69)
        oval(c,plastic,78,0,0,29,64,53)
        break
      case 12:
        ring(b,-202,74)
        for(const y of [-159,-172]) ring(foam,y,6,cloth,7)
        break
      case 13:
        for(let j=0;j<7;j++) ring(b,-347+38*j,31)
        break
      case 14:
        for(const s of sides) oval(b,cloth,67,-53,s*34,32,57,38)
        oval(b,cloth,77,-233,-24,14,33,23)
        break
      case 15:
        for(let j=0;j<5;j++) ring(b,-287+45*j,16,leather)
        break
      case 16:
        casing(c,cloth,0,-203,0,189,308,169,9)
        for(const y of [-310,-82]) casing(b,leather,0,y,0,194,44,174,5)
        break
      case 17:
        ring(c,-119,117)
        ring(b,-133,33,tape,7)
        break
    }
    return edge
  }

  function flipFlop(s,c,b) {
    // Mirrored sole. Sections run from heel to toes, with a pinched
    // instep, a wider forefoot and a rolled tread against the floor.
    const soleRows=[[-75,0,0],[-71,22,0],[-60,37,0],[-42,45,0],
      [-21,48,1],[9,46,3],[40,43,7],[71,46,6],[103,53,4],[131,60,1],
      [156,63,0],[176,60,-3],[195,50,-10],[209,35,-19],[216,21,-24],[218,0,-24]]
    function layer(color,low,high,inset) {
      const corners=[[0,high],[.88,high],[1,high-1],[1,low+1],[.88,low],[0,low],
        [-.88,low],[-1,low+1],[-1,high-1],[-.88,high],[0,high]]
      kit.patch(soleRows.length-1,corners.length-1,leather,(u,v,i,j)=>{
        const [x,width,z]=soleRows[j],[w,y]=corners[i]
        return [x-inset*(2*v-1),y,(z+w*Math.max(0,width-inset))*s,color]
      },s>0)
    }
    layer(sole,-84,-79,1)
    layer(c,-79,-71,0)
    layer(b,-71,-67,0)
    layer(c,-67,-62,1)
    // Rounded heel, arch and individual toes. The strap peg sits in
    // the space after the hallux; left and right are separate meshes.
    const foot=[[-60,-39,0,0,0],[-54,-34,22,20,0],[-40,-24,38,32,0],
      [-22,-19,44,37,0],[2,-19,43,39,0],[28,-22,38,37,2],[57,-30,29,33,5],
      [88,-36,24,38,5],[120,-40,21,48,2],[144,-43,18,53,0],
      [158,-44,16,48,-2],[166,-45,10,37,-6],[169,-45,0,0,-9]]
    kit.patch(foot.length-1,16,leather,(u,v,i,j)=>{
      const [x,y,h,r,z]=foot[j],a=2*PI*u
      return [x,y+h*cos(a),(z+r*sin(a))*s,skin]
    },s>0)
    const nail=new THREE.Color(skin).lerp(new THREE.Color(0xffdbc9),.29).getHex()
    for(const [x,z,len,r] of [[177,-35,26,15],[177,-6,25,11],[173,15,22,10],
      [166,33,18,9],[157,48,14,8]]) {
      oval(skin,leather,x,-46,z*s,len,r,r,12)
      oval(nail,plastic,x+len*.34,-46+r*.94,z*s,len*.28,1.3,r*.56,8)
    }
    // A soft Y-shaped strap runs over the instep and into the sole.
    const pin=-19*s
    shape(b,plastic,[[-62,5,4,162,pin],[-19,6,5,161,pin]],10)
    for(const dir of sides) {
      const curve=new THREE.CatmullRomCurve3([[161,-20,-19],[136,-13,-13+dir*13],
        [112,-11,-6+dir*29],[96,-20,dir*43],[77,-40,dir*45],[67,-64,dir*41]]
        .map(([x,y,z])=>new THREE.Vector3(x,y,z*s)))
      const frames=curve.computeFrenetFrames(14,false),path=curve.getSpacedPoints(14)
      kit.patch(14,8,plastic,(u,v,i,j)=>{
        const a=2*PI*u
        const p=path[j].clone().addScaledVector(frames.normals[j],8*cos(a))
          .addScaledVector(frames.binormals[j],8*sin(a))
        return [p.x,p.y,p.z,b]
      },true)
    }
    dot(c,plastic,160,-19,pin,10)
    dot(foam,plastic,160,-10,pin,5)
  }
  function boot(s=1) {
    const [id,c,b]=look.shoes
    if(id===18) return flipFlop(s,c,b)
    // Keep the sole at -84 mm for every style, including the platforms.
    // The ankle rotates around the same point during a step and a fall.
    const soleTop=id===11?-29:-54
    const tread=id===4 || id===1?b:sole
    const webbed=id===14 || id===15
    const front=webbed?29:52,radius=webbed?126:149
    shape(tread,leather,[[-84,0,0,front],[-84,radius-11,74,front],[-78,radius,79,front],
      [soleTop,radius,79,front],[soleTop+6,radius-8,76,front],[soleTop+6,0,0,front]],18)
    const high=[2,5,6,8,10,12].includes(id)
    const vamp=[[soleTop-2,143,75,53],[-15,142,72,52],[1,137,70,49],[11,115,69,34],
      [46,95,70,7],[79,85,72,-4],[86,0,0]]
    if(webbed) shape(c,leather,[[-56,126,74,29],[-23,126,77,29],[12,103,69,14],[57,84,78],[72,0,0]],18)
    else if(id!==16) shape(c,[10,6,7].includes(id)?plastic:leather,vamp,18)
    if(high) shape(c,leather,[[4,115,79,26],[28,106,82,17],[47,93,81],[52,77,70]],18)
    function laces(color) {
      for(let j=0;j<4;j++) oval(color,cloth,144-j*15,14+j*11,0,9,5,45,8)
    }
    function buckle(x,y,z) {
      casing(b,tape,x,y,z,17,45,72,5)
      casing(sole,leather,x+10,y,z,9,28,55,4)
      pad(b,tape,x+17,y,z+17,5,4,19)
    }
    function toe(color) {
      shape(color,leather,[[-55,64,66,134],[-9,62,64,134],[4,56,60,134],[10,36,41,138],[10,0,0,134]],14)
    }
    switch(id) {
      case 0:
        toe(sole)
        shape(b,leather,[[42,98,81],[75,96,85],[83,91,85],[85,65,58]],14)
        laces(alloy)
        break
      case 1:
      case 3:
      case 4:
        laces(b)
        for(const s of sides) {
          const count=id===4?1:3
          for(let j=0;j<count;j++) {
            const x=id===4?37:16+j*35
            shape(b,leather,[[-52,12,7,x+27,s*70],[id===4?-4:7,11,8,x,s*68]],8)
          }
        }
        if(id===3) band(b,leather,-71,9,151,81,52,18)
        if(id===4) {
          for(const s of sides) oval(b,cloth,126,37,31*s,16,9,31,8)
          dot(b,cloth,127,36,0,13)
        }
        break
      case 2:
      case 5:
      case 10:
        toe(id===10?b:sole)
        if(id===10) band(b,plastic,-75,18,152,82,52,18)
        break
      case 6:
        toe(c)
        band(b,leather,-82,20,150,81,52,18)
        break
      case 7:
        for(let j=0;j<3;j++) for(const s of sides) oval(ink,leather,146-16*j,10+j*11,23*s,7,6,5,6)
        band(b,plastic,-65,11,151,81,52,18)
        break
      case 8:
        band(b,leather,2,19,116,82,16,18)
        break
      case 9:
        trim(vamp,b,leather,-49,-7,4,0,1.51,18)
        laces(ink)
        for(let i=-3;i<=3;i++) oval(b,leather,141-i*i*3,11,16*i,5,4,4,6)
        break
      case 11:
        band(b,tape,-71,27,151,82,52,18)
        star(foam,tape,136,18,0,31)
        break
      case 12:
        buckle(132,29,0)
        break
      case 13:
        for(const y of [14,44]) band(b,cloth,y,11,y===14?118:99,76,y===14?32:10,18)
        pad(sole,leather,175,-26,19,27,29,5)
        break
      case 14:
      case 15:
        for(let j=-1;j<=1;j++) {
          const x=j?131:148,z=j*55
          oval(c,leather,x,-42,z,50,37,41)
          if(id===14) oval(b,leather,x+26,-42,z,25,30,31)
        }
        if(id===15) band(b,leather,28,24,102,81,13,16)
        break
      case 16:
        casing(c,cloth,51,-6,0,306,145,167,12)
        casing(b,leather,52,-6,0,309,149,42,6)
        casing(b,cloth,51,46,0,310,18,171,5)
        break
      case 17:
        buckle(127,26,0)
        band(b,tape,-74,15,151,81,52,18)
        break
    }
  }
  return {sockets,hat,jacket,sleeve,thigh,shin,boot,hips,fit}
}
