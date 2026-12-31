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
  // Choose the fabric per piece, even on a mixed outfit. The shell
  // and the undershirt have different weaves on the safety vest.
  const {canvas,knit,mesh,satin,metal,stitch}=kit
  const fabrics=[canvas,cloth,canvas,satin,knit,satin,canvas,cloth,leather,cloth,
    canvas,satin,cloth,canvas,knit,knit,cloth,satin,kit.elastic]
  const coat=fabrics[look.top[0]],trousers=fabrics[look.legs[0]]
  const sleeveFabric=[0,6,8,17].includes(look.top[0])?cloth:coat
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
    const {metal,rubber,canvas,knit,stitch}=kit
    // Follow the actual circumference with U so the lockstitch keeps
    // a uniform pitch even on the back of a curved band.
    function seam(color,y,rx,rz,x=0,height=4,start=-PI,end=PI,n=32) {
      kit.patch(1,n,stitch,(u,v)=>{
        const a=start+u*(end-start)
        return [x+rx*cos(a),y+height*v,rz*sin(a),color]
      })
    }
    // A flush annular flange around a dark recess or a rivet head.
    // The local normal points out of the side of the crown.
    function stud(x,y,z,a,r,rim=alloy,core=ink) {
      kit.patch(3,8,metal,(u,v,i,j)=>{
        const t=u*2*PI,w=r*[1,.84,.61,0][j]
        const along=cos(t)*w,out=[-.8,1.9,1.4,.52][j]
        return [x+out*cos(a)-along*sin(a),y+w*sin(t),z+out*sin(a)+along*cos(a),j<2?rim:core]
      })
    }
    function cap(top,w=127,d=118) {
      const panels=[[143,w,d,-5],[181,w,d,-5],[top-38,w*.85,d*.86,-7],
        [top-11,w*.5,d*.52,-7],[top,0,0,-7]]
      shape(c,id===5?knit:canvas,panels,24)
      if(id===1 || id===5 || id===17) for(let j=0;j<6;j++) {
        const a=(j+.5)*PI/3
        kit.patch(1,4,stitch,(u,v,i)=>{
          const [y,rx,rz,x]=panels[i],t=a+.045*(.5-v)
          return [x+(rx+1.6)*cos(t),y,(rz+1.6)*sin(t),id===1?b:c]
        })
      }
    }
    function brim(color,w,d,x=0,base=149) {
      const material=id===0 || id===2?plastic:id===1?canvas:leather
      shape(color,material,[[base,0,0,x],[base,w-5,d-4,x],[base+4,w,d,x],[base+10,w,d,x],
        [base+14,w-4,d-4,x],[base+15,0,0,x]],32)
    }
    function lens(x,y,z,w,h) {
      oval(ink,leather,x,y,z,24,h+6,w+6)
      oval(glass,plastic,x+5,y,z,23,h,w)
      oval(ice,tape,x+27,y+h*.34,z-w*.18,2,h*.105,w*.44,8)
    }
    function pompom(x,y,z,r,color) {
      dot(color,knit,x,y,z,r)
      for(let j=0;j<7;j++) dot(color,knit,x+.78*r*cos(j*.898),y+3*cos(j*2.7),z+.78*r*sin(j*.898),.39*r)
    }
    switch(id) {
      case 0:
        band(ink,leather,141,18,121,112,-6,24)
        shape(c,plastic,[[152,92,99],[156,126,119],[172,133,122],[214,123,116],[246,102,94],
          [264,75,72],[273,42,49],[274,0,0]],24)
        brim(b,164,130,26,151)
        oval(c,plastic,0,235,0,114,44,22,18)
        for(const s of sides) oval(c,plastic,0,216,57*s,108,49,14,14)
        shape(c,plastic,[[175,6,36,128],[202,9,38,120],[229,9,36,111]],8)
        badge(131,202,72,1,.32)
        // Vent slots follow the changing radius of the shell. A
        // reflective tab marks the side attachment for ear protection.
        for(const s of sides) {
          for(let j=-1;j<=1;j++) kit.patch(2,5,rubber,(u,v)=>{
            const a=s*(PI/2+.24*j+.082*(2*u-1)),rise=v*(.5+.5*sin(PI*u))
            return [(128-2*rise)*cos(a),200+7*rise,(120-1.6*rise)*sin(a),ink]
          },s<0)
          shape(white,tape,[[172,134,123],[181,132,122]],4,s*1.14-.14,s*1.14+.14)
          stud(-23,179,120*s,1.78*s,8,ink,alloy)
        }
        band(b,plastic,169,4,134,123,0,24)
        break
      case 1:
        cap(247)
        brim(b,104,121,89,145)
        band(b,cloth,148,19,129,120,-5,24)
        dot(b,cloth,-6,245,0,14)
        shape(c,canvas,[[162,6,36,124],[195,9,38,110],[222,11,36,96]],8)
        badge(121,192,78,1,.39)
        seam(foam,151,131,122,-5)
        seam(foam,149,105,122,89,4,-1.24,1.24,16)
        for(const s of sides) {
          pad(ink,plastic,-16,137,123*s,18,61,9)
          oval(ink,rubber,-10,87,108*s,39,48,18,8)
          oval(b,leather,-10,87,129*s,43,54,22)
          oval(ink,plastic,-10,87,143*s,34,41,12)
          stud(-10,87,154*s,s*PI/2,13,alloy,b)
          stud(-7+109*cos(1.05),209,103*sin(1.05)*s,s*1.05,6,b)
        }
        break
      case 2:
        shape(ink,leather,[[31,135,131,-13],[92,139,133,-13],[167,134,131,-13]],16,1.25,2*PI-1.25)
        shape(c,plastic,[[143,139,131],[184,142,134],[243,116,112],[268,87,85],[278,0,0]],24)
        brim(c,182,156,-18,143)
        oval(b,plastic,-18,227,0,135,68,31,16)
        band(b,tape,161,13,144,135,0,24)
        shape(b,tape,[[164,8,0,153],[178,12,42,153],[230,12,42,139],[241,6,0,135]],10)
        badge(161.5,202,57,1,.27)
        for(const s of sides) {
          stud(0,187,133*s,s*PI/2,12,alloy,sole)
          stud(-21,187,131*s,1.71*s,5)
          shape(white,tape,[[190,141,133],[202,138,130]],6,1.89*s-.23,1.89*s+.23)
          seam(b,51,139,134,-13,6,2.28*s-.85,2.28*s+.85,10)
        }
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
        shape(ink,rubber,[[65,159,143],[70,163,146]],14,-1.34,1.34)
        shape(ink,rubber,[[170,153,148],[176,150,146]],14,-1.34,1.34)
        for(const s of sides) {
          stud(25,114,145*s,1.34*s,11,alloy,ink)
          stud(-27,66,133*s,1.77*s,8,ink,alloy)
          for(let i=0;i<3;i++) shape(alloy,metal,[[30+i*6,7,18,153,s*39],[32+i*6,7,18,153,s*39]],4,-1.3,1.3)
        }
        break
      case 4:
        shape(c,canvas,[[144,122,118],[182,132,128],[205,150,136],[221,143,131],[236,80,74],[241,0,0]],24)
        band(b,cloth,145,40,136,127,0,24)
        band(foam,cloth,150,5,137,128,0,24)
        badge(139,167,42,1)
        pompom(0,249,0,32,scarlet)
        seam(foam,177,137,128)
        seam(b,205,151,137)
        for(const s of sides) stud(-1,165,127*s,s*PI/2,9,gold,b)
        break
      case 5:
        cap(279,134,127)
        shape(b,knit,[[135,126,118,-4],[142,141,131,-4],[184,142,132,-4],[193,130,124,-4]],24)
        for(const y of [195,211]) band(b,knit,y,8,y===195?134:128,y===195?126:121,-6,24)
        for(let j=0;j<26;j++) oval(b,knit,139*cos(j*PI/13)-4,163,130*sin(j*PI/13),6,23,6,6)
        badge(146,165,55,1)
        pompom(-12,293,0,36,b)
        seam(c,143,143,134,-4)
        seam(c,181,144,135,-4)
        for(const s of sides) stud(142,164,s*35,s*.25,4.2,ink,alloy)
        break
      case 6:
        shape(c,kit.straw,[[150,134,118],[202,123,110],[242,102,100],[251,83,79],[253,0,0]],24)
        shape(c,kit.straw,[[126,181,173],[133,182,174],[153,151,134],[163,125,111]],32)
        shape(c,kit.straw,[[126,181,173],[126,0,0]],32)
        band(b,cloth,159,34,134,120,0,24)
        for(let j=0;j<7;j++) dot(foam,cloth,110,185+19*cos(j*.898),75+19*sin(j*.898),12)
        dot(gold,plastic,122,185,75,14)
        seam(foam,162,136,122)
        seam(foam,186,136,122)
        seam(b,127,183,175,0,5)
        break
      case 7:
        shape(c,canvas,[[141,119,114],[153,129,120],[232,123,119],[267,144,130],[308,139,125],
          [331,105,98],[339,0,0]],24)
        band(b,cloth,145,19,131,122,0,24)
        seam(c,149,132,123)
        for(let i=0;i<18;i++) {
          const a=i*PI/9
          shape(foam,canvas,[[165,130,121],[232,125,120],[252,136,126]],2,a-.023,a+.023)
        }
        for(const s of sides) stud(19,195,s*119,1.42*s,6,alloy)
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
        seam(c,167,134,124)
        seam(c,190,134,124)
        seam(b,154,western?180:172,western?159:149,4)
        for(const s of sides) {
          stud(0,181,123*s,s*PI/2,8,western?gold:alloy,b)
          stud(-54,181,112*s,s*1.99,7,western?gold:alloy,b)
        }
        if(western) {
          for(const s of sides) oval(c,leather,0,171,s*139,92,32,28,14)
          star(gold,metal,136,181,0,24)
        } else {
          for(const s of sides) {
            lens(97,106,46*s,39,26)
            shape(ink,plastic,[[105,54,8,49,89*s],[111,54,8,49,89*s]],8)
          }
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
        band(alloy,metal,10,8,145,136,0,28)
        band(ink,rubber,19,7,146,138,0,28)
        for(const s of sides) {
          oval(b,plastic,-12,104,151*s,53,60,21)
          oval(white,tape,-12,104,165*s,36,39,12)
          stud(-12,104,177*s,s*PI/2,22,ink,alloy)
          for(let j=-1;j<=1;j++) stud(-12+j*23,62,162*s,s*PI/2,5,alloy,b)
        }
        break
      case 11:
        oval(c,cloth,-28,200,0,154,122,176,18)
        for(let j=0;j<12;j++) dot(c,cloth,124*cos(j*PI/6)-24,186+15*cos(j*PI/2),134*sin(j*PI/6),58)
        for(let j=0;j<7;j++) dot(c,cloth,87*cos(j*.898)-21,261,94*sin(j*.898),60)
        for(const s of sides) {
          star(b,tape,119,103,s*46,48)
          shape(b,plastic,[[102,66,7,54,91*s],[108,66,7,54,91*s]],8)
          oval(glass,plastic,124,104,s*46,9,20,20)
          dot(ice,tape,132,110,s*46-6,5)
          for(let j=0;j<5;j++) {
            const a=2*PI*j/5
            stud(122,103+32*cos(a),s*46+32*sin(a),0,4,white,b)
          }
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
          seam(foam,219,152,152,0,4,a-1.03,a+1.03,12)
          for(const s of sides) {
            const t=a+.86*s
            stud(159*cos(t),196,159*sin(t),t,8,gold,ink)
          }
        }
        pad(foam,cloth,164,184,0,6,11,14)
        oval(foam,cloth,164,200,0,8,19,24)
        for(const s of sides) oval(ink,leather,172,202,9*s,3,6,5)
        oval(sole,leather,104,104,37,18,28,30)
        kit.patch(1,12,rubber,(u,v)=>{
          const a=.43+1.18*u
          return [111*cos(a),109+22*u+7*v,94*sin(a),ink]
        })
        break
      case 13:
        shape(c,cloth,[[1,101,97],[21,124,121],[66,133,126],[84,129,121]],24)
        shape(c,cloth,[[63,132,126],[152,131,121]],20,.73,2*PI-.73)
        cap(238,132,125)
        band(b,cloth,134,33,135,128,-3,24)
        dot(b,cloth,-131,147,0,24)
        seam(ink,137,136,129,-3)
        seam(ink,160,136,129,-3)
        for(const s of sides) stud(124,150,s*54,s*.44,6,alloy,ink)
        badge(134,151,40,1)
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
          if(frog) stud(155,164,s*40,0,4.6,ink)
          else stud(170,160,s*19,0,5,b,ink)
          kit.patch(1,18,stitch,(u,v)=>{
            const a=2*PI*u,r=1.5+3*v
            return [47+(36+r)*cos(a),63+(25+r)*sin(a),(133-1.6*v)*s,foam]
          },s<0)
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
          // Printed shipping label with alternating bar weights.
          kit.patch(1,1,canvas,(u,v)=>[-68+96*u,81+53*v,s*132.4,foam],s>0)
          for(let j=0;j<17;j++) kit.patch(1,1,cloth,(u,v)=>[
            -61+j*4.85+(j%3===0?3.7:1.75)*u,91+33*v,133.2*s,ink],s>0)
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
        for(const y of [148,187]) band(gold,metal,y,7,136,130,0,28)
        for(let j=0;j<10;j++) {
          const a=j*PI/5
          stud(133*cos(a+.31),169,128*sin(a+.31),a+.31,7,gold,alloy)
        }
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
          kit.patch(rows.length-1,72,kit.straw,(u,v,i,j)=>{
            const [r,h]=rows[j],a=2*PI*u
            const strand=(i+j)%2
            const fold=Math.max(0,(r-117)/81)
            const y=h+(j<16?fold*(11*sin(2*a+.73)-6*cos(3*a-.43)+5*sin(a)):0)
            const tint=j<4?straw[1]:straw[strand?2:j%2?1:0]
            return [-5+r*cos(a),y+.86*strand,r*.922*sin(a),tint]
          })
          shape(b,kit.satin,[[158,120,112,-5],[162,123,114,-5],[192,120,111,-5],[195,115,106,-5]],36)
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
          seam(foam,173,123,114,-5,4)
          kit.patch(1,72,stitch,(u,v)=>{
            const a=2*PI*u,r=188+4*v,f=(r-117)/81
            return [-5+r*cos(a),151.8-1.1*v+f*(11*sin(2*a+.73)-6*cos(3*a-.43)+5*sin(a)),r*.922*sin(a),b]
          },true)
        } else {
          // Six stitched gores and a visor with a curved edge and underside.
          const crown=[[141,124,111,-6],[164,125,112,-6],[188,120,109,-6],
            [211,108,100,-6],[229,88,84,-6],[242,59,57,-6],[250,25,24,-6],[252,0,0,-6]]
          shape(c,canvas,crown,36)
          const shade=new THREE.Color(c).multiplyScalar(.56).getHex()
          for(let j=0;j<6;j++) {
            const a=(j+.5)*PI/3
            trim(crown,shade,cloth,146,250,1.8,a,.032,36)
            const x=101*cos(a)-6,z=94*sin(a)
            stud(x,219,z,a,6,b,ink)
          }
          dot(b,cloth,-6,251,0,11)
          band(b,cloth,140,10,126,113,-6,36)
          seam(foam,143,127,114,-6,4)
          const lip=[[0,-8],[.9,-8],[1,-6],[1,-1],[.96,1],[.84,1],[.81,1],[0,1]]
          kit.patch(lip.length-1,32,canvas,(u,v,i,j)=>{
            const [f,h]=lip[j],a=(u-.5)*PI,t=cos(a)
            return [34+(76+91*f)*t,157-24*(1-t*t)-8*f*t+h,(102+9*f)*sin(a),
              j<=1?shade:j===5?foam:b]
          })
          kit.patch(1,32,stitch,(u,v)=>{
            const f=.66+.068*v,a=(u-.5)*PI,t=cos(a)
            return [34+(76+91*f)*t,159.1-24*(1-t*t)-8*f*t,(102+9*f)*sin(a),foam]
          },true)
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
    if((jacket && look.top[0]===18) || ((hips || thigh) && look.legs[0]===18)) return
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
        // The fly curves under the pelvis, inside the leading edge of
        // either thigh. Keep the rear allowance for a seated pose.
        const w=smoothstep(y,-.199,-.105)
        const a=Math.max(0,j-2)*Math.PI/12
        const sideZ=(.196*sin(a)-profile.leg)*side
        const front=.088+.048*smoothstep(y,-.146,-.02)
        const depth=j===0?0:j===1?.066:j===2?front:j===3?front*.95+.005:.135*cos(a)
        const back=j===1?.102:.135*cos(a)
        points[i]+=((around>8?-back:depth)-.004-points[i])*w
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
        if(look.legs[0]===18 && y===0) continue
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

  // At the shoulder the chest and arm overlap. Blend the two sets of
  // normals towards one shared tangent at rest, before rig deformation.
  const torsoSegments=72
  let torsoCount=0
  function smoothShoulders(part,g) {
    if(!torsoCount || (part!=='veste' && part!=='manche')) return
    const {position,normal}=g.attributes,arm=part==='manche'
    const {smoothstep}=THREE.MathUtils
    const n=new THREE.Vector3(),guide=new THREE.Vector3()
    // Both sides of the back seam have separate texture coordinates,
    // but their normals must agree when a light passes over the spine.
    if(!arm) for(let i=0;i<torsoCount;i+=torsoSegments+1) {
      n.fromBufferAttribute(normal,i).add(guide.fromBufferAttribute(normal,i+torsoSegments)).normalize()
      normal.setXYZ(i,n.x,n.y,n.z)
      normal.setXYZ(i+torsoSegments,n.x,n.y,n.z)
    }
    for(let i=0;i<(arm?position.count:torsoCount);i++) {
      const x=position.getX(i),y=position.getY(i)+(arm?.441:0)
      const z=Math.abs(position.getZ(i)),span=look.body?.78:1
      const d=(arm?z:profile.shoulders-z)/span
      const w=(1-smoothstep(d,.032,.066))*smoothstep(y,.341,.404)*
        (1-smoothstep(y,.485,.512))*Math.max(smoothstep(Math.abs(x)/span,.015,.05),smoothstep(y,.444,.47))
      if(w>0) {
        guide.set(x,Math.max(-.008,(y-.417)*.92),0).normalize()
        n.fromBufferAttribute(normal,i).lerp(guide,w*.86).normalize()
        normal.setXYZ(i,n.x,n.y,n.z)
      }
    }
  }

  // A continuous surface from the waistband to the head joint. The
  // swim top and the shoulder straps follow the same rings as the skin.
  function swimTop(c,b) {
    // Anatomical landmarks after fitting, in mm: height, back, front,
    // half-width. Keep the low abdomen tucked inside the swim waistband.
    const woman=look.body===1
    const rows=woman?[
      [15,-69,71,99],[44,-82,84,120],[67,-88,89,129],[84,-89,91,131],
      [100,-87,91,128],[116,-84,90,123],[131,-81,88,117],[145,-79,85,112],
      [153,-78,83,110],[161,-78,82,108],[174,-79,80,106],[189,-80,79,105],
      [203,-83,78,106],[220,-87,79,110],[237,-91,81,115],[254,-95,84,119],
      [269,-98,87,122],[282,-100,89,125],[296,-102,91,128],[310,-104,92,131],
      [326,-105,92,134],[338,-106,92,136],[353,-105,92,138],[370,-104,91,139],
      [389,-102,90,140],[408,-100,88,141],[427,-97,85,145],[441,-93,82,151],
      [453,-90,80,158],[463,-87,77,162],[474,-83,74,158],[484,-79,71,147],
      [492,-76,69,126],[500,-73,66,100],[512,-68,61,73],[525,-61,55,55],
      [539,-55,49,47],[559,-52,46,43],[582,-49,47,43],[604,-47,51,46],[628,-46,56,49]
    ]:[
      [-15,-81,85,113],[5,-98,99,137],[36,-104,107,142],[68,-102,107,141],
      [83,-100,106,139],[98,-98,105,136],[114,-97,104,134],[129,-97,103,133],
      [144,-98,102,133],[158,-99,102,135],[174,-102,103,138],[187,-105,104,141],
      [201,-108,105,144],[216,-111,106,148],[230,-114,108,153],[246,-117,110,159],
      [260,-120,112,166],[276,-123,114,173],[292,-125,115,180],[305,-126,116,184],
      [317,-127,116,187],[328,-128,115,189],[343,-128,114,191],[361,-127,113,193],
      [380,-126,112,195],[398,-124,111,197],[415,-121,109,200],[431,-118,107,204],
      [447,-114,105,214],[462,-109,102,220],[476,-104,98,216],[488,-99,93,203],
      [498,-94,88,170],[512,-87,81,126],[529,-79,74,89],[545,-72,65,72],
      [563,-65,60,62],[585,-61,58,59],[606,-58,60,59],[633,-58,63,59]
    ]
    const {smoothstep,lerp}=THREE.MathUtils
    function section(y) {
      let i=1
      while(i<rows.length-1 && y>rows[i][0]) i++
      const p=rows[i-1],q=rows[i],t=(y-p[0])/(q[0]-p[0])
      return [lerp(p[1],q[1],t),lerp(p[2],q[2],t),lerp(p[3],q[3],t)]
    }
    function surface(a,y,lift=0,color=skin) {
      const [rear,front,width]=section(y)
      const z=width*sin(a),d=Math.abs(z),f=cos(a)
      let x=(front+rear)/2+f*(front-rear)/2,shade=1
      // The torso is one smooth mesh. Its curved sections continue into
      // the neck. Use a gentle relief for the shoulder blades and sternum.
      if(f>0) {
        const collar=bell(y,446+d*.19,15)*bell(d,0,woman?97:141)
        const throat=bell(d,0,19)*bell(y,467,24)
        const navel=bell(y,woman?153:144,9)*bell(d,0,8)
        x+=f*(5*collar-6*throat-4*navel)
        shade-=f*(.22*navel+.028*throat+.017*bell(y,429+d*.19,14))
        if(woman) {
          // A single contour for skin, the lined panels and piping.
          // The ribcage narrows below the armhole, then softens into
          // the obliques. Keep the centre of the fabric under tension.
          const chest=bell(y,333+9*bell(d,106,38),y<333?59:78)
          const rib=bell(y,284,85)*bell(d,82,41)
          const core=bell(y,181,64)*bell(d,32,26)
          const flank=bell(y,168,57)*bell(d,80+(y-162)*.15,21)
          const neck=bell(y,463+1.79*d,17)*bell(y,515,46)
          x+=f*(chest*(35+23*bell(d,56,43))+7*rib+5*core+
            4*flank+3*neck-2*bell(y,189,62)*bell(d,0,8))
          shade-=f*(.027*bell(y,175,63)*bell(d,0,10)+.025*bell(d,59,12)*bell(y,192,60)+
            .04*bell(y,250,6)+.035*bell(y,436+d*.19,9)*bell(d,51,52))
        } else {
          // Pectorals fan out from the sternum to the deltoid. The
          // underfold rises towards the armpit, across the obliques.
          const fold=308+13*((d-89)/81)**2+20*smoothstep(d,112,165)
          const line=bell(d,0,12)*bell(y,256,162)
          const pec=bell(y,353+9*bell(d,140,43),y<350?44:75)*bell(d,85,79)
          const shelf=bell(y,fold,9)*bell(d,83,83)
          const ribs=bell(y,365,108)
          const abs=bell(d,40,37)*(6*bell(y,107,34)+10*bell(y,174,24)+
            12*bell(y,229,24)+13*bell(y,279,24))
          const flank=bell(d,96+(y-210)*.19,24)*bell(y,204,101)
          const hip=bell(y,62+.41*d,11)*bell(d,103,38)
          const neck=bell(y,460+1.52*d,19)*bell(y,528,55)
          const nipple=bell(y,337,9)*bell(d,107,9)
          x+=f*(23*(1-f*f)*ribs+37*pec-4*shelf-4*line+abs+8*flank-3*hip+4*neck+2*nipple)
          shade-=f*(.078*line+.092*shelf+.043*bell(d,79,11)*bell(y,211,97)+
            .046*hip+.028*bell(y,335,15)*bell(d,105,14))
        }
      } else {
        const shoulder=bell(y,395,93)*bell(d,woman?66:92,59)
        const spine=bell(d,0,24)*bell(y,307,166)
        x+=f*((woman?7:16)*shoulder-7*spine)
        if(woman) x+=f*(5*bell(y,387,61)*bell(d,68,31)+4*bell(y,176,77)*bell(d,29,25))
        if(!woman) x+=f*(9*bell(d,85+.45*(y-218),40)*bell(y,271,122)+
          6*bell(d,33,23)*bell(y,186,87))
        shade-=.03*spine
      }
      // Soft occlusion in the folds, without a separate decal or mesh.
      if(color===skin && lift===0) {
        shade-=.055*bell(y,580,59)
        color=(skin>>16)*shade<<16 | (skin>>8&255)*shade<<8 | (skin&255)*shade|0
      }
      const projection=lift?undefined:f>=0?z:Math.sign(a)*lerp(width,234,Math.abs(a)*2/PI-1)
      return [x+f*lift,y,z+sin(a)*lift,color,projection]
    }
    // More angular samples on the front, notably around the abdomen.
    const levels=rows.map(row=>row[0])
    if(!woman) {
      levels.push(137,151,195,209,221,238,254,268,285,298,311,322,333,338,349,354,371,388,423,454,469)
      levels.sort((a,b)=>a-b)
    }
    kit.patch(levels.length-1,torsoSegments,kit.trunk,(u,v,i,j)=>{
      const a=(u-.5)*2*PI
      return surface(a-.39*sin(a),levels[j])
    })
    torsoCount=kit.vertexCount()
    if(!woman) return
    // Follow the chest with a lined swim top. Use the same profile to
    // compute the trim and the straps, including over the shoulders.
    const hem=a=>246+4*cos(a*2)
    const neck=a=>292+81*smoothstep(cos(a),-.25,.93)+
      44*bell(Math.abs(a),.68,.37)
    function panel(tint,lift,low,high,n) {
      kit.patch(n,72,kit.swimwear,(u,v)=>{
        const a=(u-.5)*2*PI
        return surface(a,lerp(low(a),high(a),v),lift,tint)
      })
    }
    panel(c,4,hem,neck,20)
    panel(b,6,hem,a=>hem(a)+10,3)
    panel(b,6,a=>neck(a)-7,neck,3)
    for(const s of sides) {
      // Sew the outer edges of the strap into the shoulder, including
      // the turn at the top. Invert the width profile for each column.
      function strap(tint,width,lift,bind) {
        const cols=bind?7:4
        kit.patch(38,cols,kit.swimwear,(u,v,i)=>{
          const w=bind?Math.min(1,Math.max(0,(i-1)/5)):u
          const a=v*PI,z=84+6*sin(a)+(w-.5)*width
          let j=rows.length-1
          while(rows[j][3]<z) j--
          const p=rows[j],q=rows[j+1]
          const tip=lerp(p[0],q[0],(z-p[3])/(q[3]-p[3]))
          const y=tip-(tip-(a<PI/2?393:286))*cos(a)**2
          const angle=Math.asin(Math.min(1,z/section(y)[2]))
          const h=bind && (!i || i===cols)?-1:lift
          const point=surface(s*(a<PI/2?angle:PI-angle),y,h,tint)
          point[1]+=h*sin(a)**8
          return point
        },s<0)
      }
      strap(b,23,2.4,true)
      strap(c,14,3.8,false)
    }
    // Fit the two loops of the original bow to the curved neckline.
    for(const s of sides) {
      const loop=[[350,1,1,20],[360,4,10,15],[370,5,13,14],[379,3,7,20],[381,0,0,21]]
      shape(b,kit.swimwear,loop.map(([y,w,r,z])=>
        [y,w,r,surface(Math.asin(z/section(y)[2]),y,8)[0],s*z]),10)
    }
    oval(c,kit.swimwear,surface(0,366,10)[0],366,0,9,10,9,12)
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
    shape(base,sleeveFabric,body,24)
    const vestCut=[0,1,2,3,6,7,8,9,10,11,12,13,17].includes(id)
    const outer=vestCut?vest:body
    const strip=(...args)=>trim(outer,...args)
    if(vestCut) {
      shape(c,id===0?mesh:coat,vest,24)
      strip(ink,leather,25,39)
    }
    // A continuous sloped yoke lies under the sleeve heads.
    shape(base,sleeveFabric,[[377,76,176],[435,95,243],[464,91,236],[486,88,219],
      [504,82,179],[523,73,125],[538,64,74]],28)
    // The top seam sits inside the head pivot so no skin hole appears
    // when the cariste looks over a shoulder or bends down for the plug.
    shape(base,sleeveFabric,[[483,76,101],[531,91,103],[551,76,85],[552,53,64]],16)
    shape(skin,kit.dermis,[[538,76,70,-3],[555,64,63,-7],[579,57,58,-10],
      [605,62,63,-12],[639,61,57,-12],[660,42,45,-11]],20)
    // Reinforced side seams on the outside of both layers. Run the
    // stitch UV along the seam, not across the whole torso.
    const thread=new THREE.Color(c).lerp(new THREE.Color(white),.31).getHex()
    if(id!==5 && id!==16) {
      for(const s of sides) kit.patch(1,outer.length-1,stitch,(u,v,i)=>{
        const [y,x,z]=outer[outer.length-1-i],a=s*1.83+(v-.5)*.032
        return [(x+4)*cos(a),y,(z+4)*sin(a),thread]
      })
      strip(thread,stitch,42,46,4)
    }
    function zipper(color=ink) {
      // The teeth, slider and hinged tab follow the same fitted profile
      // as the fly. A flat badge at a fixed depth would float on a bend.
      const rail=y=>{
        const i=outer.findIndex(r=>r[0]>=y)
        const [h,x]=outer[i-1],[t,w]=outer[i]
        return x+(w-x)*(y-h)/(t-h)+10
      }
      strip(color,leather,35,521,8,0,.145)
      for(let y=50;y<443;y+=7) {
        const shift=y%2?2:-2
        kit.patch(1,2,metal,(u,v)=>{
          const h=y+4.5*v
          return [rail(h)+1.4*sin(u*PI),h,(u-.5)*10+shift,alloy]
        })
      }
      casing(alloy,metal,rail(453)+3,453,0,10,19,17,3)
      // Tapered open pull with a finger grip at the bottom.
      for(const s of sides) kit.patch(1,2,metal,(u,v)=>{
        const y=415+36*u
        return [rail(y)+13-5*u,y,6*(1-u)+s*(7-3*u)+(v-.5)*4,white]
      },true)
      casing(alloy,metal,rail(415)+13,415,6,6,9,18,2)
    }
    function pocket(s,color,flap) {
      const lift=look.body?12:0
      casing(color,coat,144+lift,363,s*79,22,93,97,10)
      casing(flap,coat,154+lift,395,s*79,17,28,101,7)
      for(const [x,y] of [[156,325],[164,385]])
        kit.patch(1,1,stitch,(u,v)=>[x+lift,y+4*v,s*79+(u-.5)*73,thread])
      dot(alloy,metal,163+lift,393,s*79,6)
    }
    function piping(color,offset,lift) {
      for(const s of sides) for(const centre of [s*offset,PI+s*offset])
        strip(color,cloth,47,507,lift,centre,.14)
    }
    function buttons(color,columns=1) {
      for(const y of [146,223,300,377]) for(const s of columns===2?sides:[0])
        oval(color,metal,y===223?135:143,y,46*s,10,12,12,8)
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
        for(const s of sides) for(const mid of [s*.62,PI+s*.62]) {
          strip(0xff9916,canvas,233,517,4,mid,.306)
          strip(white,tape,236,516,6,mid,.242)
        }
        zipper()
        pad(ink,plastic,145,398,62,13,35,41)
        pad(white,tape,155,398,62,6,24,31)
        pad(0xff7617,plastic,160,397,62,3,7,25)
        // Brushed retaining clip on the removable ID holder.
        casing(alloy,metal,157,431,62,10,16,24,3)
        casing(ink,kit.rubber,163,430,62,3,5,14,1)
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
        for(let j=0;j<8;j++) strip(b,knit,61+j*47,80+j*47)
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
          shape(j===5?b:c,satin,[[y,w-14,d-14],[y+13,w,d],[y+38,w+6,d+6],
            [y+65,w,d],[y+76,w-14,d-14]],24)
        }
        shape(b,satin,[[458,119,176],[482,142,184],[515,130,162],[542,101,137],[555,76,99]],24)
        for(let j=0;j<6;j++) pad(ink,leather,155-14*sin(j*.8),68+j*76,0,7,40,9)
        badge(158,397,58,1)
        break
      case 6:
        strip(b,cloth,376,515,5)
        piping(c,.68,10)
        for(const s of sides) dot(gold,metal,123,378,124*s,13)
        casing(c,canvas,142,286,0,28,126,175,16)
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
        star(gold,metal,163,393,-89,38)
        break
      case 9:
        strip(b,leather,102,152)
        casing(gold,metal,145,126,0,12,43,69,4)
        casing(ink,leather,152,126,0,6,29,55,3)
        lapels(b)
        for(const y of [211,285,359]) for(const s of sides) dot(ink,plastic,y===211?135:142,y,49*s,10)
        strip(b,cloth,440,503,6,PI,2.4)
        break
      case 10:
        shape(b,plastic,[[462,128,166],[482,169,184],[511,168,181],[524,141,163]],24)
        band(alloy,metal,492,11,170,186,0,24)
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
        shape(foam,knit,[[423,149,213],[444,158,236],[478,140,214],[510,112,175],[528,73,96]],24)
        for(let j=-4;j<=4;j++) oval(ink,cloth,153*cos(j*.31),455,229*sin(j*.31),7,13,7,6)
        oval(gold,metal,150,413,0,16,51,43)
        oval(0x2580b5,plastic,158,413,0,13,39,33)
        break
    }
  }

  function sleeve() {
    const [id,c,b]=look.top,base=[0,6,8,17].includes(id)?b:c
    if(id===18) {
      // The same sixteen-point elbow opens into the biceps and the
      // rounded deltoid. The deltoid rolls under the collar on a reach.
      const rows=look.body?[
        [-282,46,43],[-263,46,42],[-240,47,43],[-211,51,46,1],
        [-183,56,49,3],[-154,59,52,4],[-126,59,51,3],[-105,57,50,2],
        [-84,56,49],[-66,58,50,-1],[-45,64,54,-2],[-23,68,57,-2],
        [-6,68,57,-1],[11,63,53,-1],[25,54,45],[36,40,33],[43,23,19],[46,0,0]
      ]:[
        [-282,46,43],[-266,46,43],[-242,50,46],[-224,56,49,1],
        [-203,65,53,2],[-177,73,58,5],[-148,76,60,7],[-119,74,59,5],
        [-95,69,56,1],[-78,68,55,-2],[-57,75,60,-3],[-33,81,65,-3],
        [-10,82,66,-2],[11,77,64,-2],[27,67,55,-2],[40,51,43,-1],
        [49,34,29,-1],[53,20,16],[55,0,0]
      ]
      shape(skin,kit.limb,rows,16)
      return
    }
    const rows=[[-282,64,58],[-266,64,58],[-252,65,59],[-242,63,57],
      [-229,68,62],[-203,70,63],[-160,73,65],[-112,76,69],[-68,75,70,-1],
      [-32,80,74,-2],[-4,81,72,-2],[18,78,67,-1],[32,65,57],[43,51,43],
      [50,34,32],[56,0,0]]
    shape(base,sleeveFabric,rows,16)
    const cuff=(color,y,h,k=sleeveFabric,lift=3)=>trim(rows,color,k,y,y+h,lift,0,2*PI,16)
    cuff(base,-237,10,sleeveFabric,2)
    cuff(foam,-235,3,stitch,3)
    if(id!==5 && id!==10) cuff(base,-32,7,stitch,3)
    if(id===4) {
      for(let j=0;j<5;j++) cuff(b,-214+j*46,20)
    } else if(id===5 || id===10) {
      for(let j=0;j<3;j++) {
        const y=-266+85*j
        shape(j===2?b:c,coat,[[y,67,63],[y+19,82,74],[y+67,85,78],[y+85,75,70]],16)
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
      if(id===3 || id===11) cuff(white,-138,7,tape)
    }
  }

  // A low front and higher sides, shared by the briefs and the elastic.
  // Positions here are final millimetres in the pelvis frame.
  function waist(a,t) {
    const f=cos(a),z=sin(a),woman=look.body
    const y=(woman?81:33)+(woman?21:28)*z*z+(1-f)*7
    const tuck=1-t,r=(woman?98:117)+tuck*4,w=(woman?135:150)+tuck*9
    return [r*f-3-tuck*3,y-18*tuck,w*z]
  }

  function hips() {
    const [id,c,b]=look.legs
    if(id===18) {
      // The top turns in under the shirt. The legs share the entire
      // lower edge, with no solid filler between the thighs.
      for(const [low,high,tint] of [[0,.5,c],[.5,.83,b],[.83,1,c]]) {
        kit.patch(1,64,look.body?kit.swimwear:kit.elastic,(u,v)=>[...waist(u*2*PI,v?high:low),tint])
      }
      kit.patch(1,64,look.body?kit.swimwear:kit.elastic,(u,v)=>{
        const [x,y,z]=waist(2*PI*u,1)
        return [x*(1-.35*v),y-6*v,z*(1-.35*v),c]
      })
      return
    }
    shape(c,trousers,[[-104,63,45,-8],[-87,98,180,-14],[-53,114,188,-13],
      [-29,123,189,-10],[9,131,186,-7],[20,110,159],[22,0,0]],28)
  }
  function kneeRing() { return look.body?[56,50]:[65,60] }
  function swimLeg(s,c,b) {
    const woman=look.body,axis=profile.leg*1000
    const {lerp}=THREE.MathUtils
    // Coordinates of one leg opening, from the inseam round the front,
    // the outside of the hip and back under the seat. The left and right
    // pieces meet on a single curve, not two overlapping caps.
    const hem=woman?[
      [-8,-48,0],[35,-47,21],[67,-34,40],[86,-14,59],[94,3,83],
      [82,17,112],[60,22,139],[27,21,161],[-12,14,173],
      [-50,2,173],[-85,-18,162],[-115,-33,143],[-134,-46,114],
      [-136,-55,84],[-113,-59,55],[-67,-56,30],[-8,-48,0]
    ]:[
      [-6,-78,0],[37,-77,23],[71,-62,40],[94,-42,60],[104,-23,83],
      [98,-11,110],[77,-6,139],[41,-6,162],[-3,-12,174],
      [-45,-27,173],[-82,-44,163],[-111,-60,145],[-128,-73,118],
      [-128,-81,88],[-108,-87,58],[-64,-87,31],[-6,-78,0]
    ]
    // On the centreline the cloth turns under the pelvis. On the outside
    // it follows the natural taper from hip to waist.
    const middle=woman?[
      [69,-31,0],[75,-24,18],[84,-9,36],[91,10,56],[88,28,78],
      [75,41,99],[53,48,124],[24,52,146],[-12,51,161],
      [-49,45,161],[-82,34,151],[-109,22,131],[-127,11,102],
      [-133,-2,75],[-134,-19,48],[-124,-34,24],[-109,-38,0]
    ]:[
      [78,-58,0],[85,-49,20],[96,-31,41],[102,-14,63],[103,0,84],
      [91,10,109],[69,16,136],[36,19,157],[-6,17,168],
      [-48,10,166],[-80,1,155],[-108,-9,136],[-127,-19,110],
      [-136,-34,81],[-134,-50,51],[-122,-61,24],[-108,-67,0]
    ]
    const knee=woman?[
      [-415,...kneeRing()],[-399,57,51,2],[-380,60,52,4],[-362,62,54,4],
      [-340,65,58,3],[-316,69,62,3],[-291,74,66,4],[-263,78,70,4]
    ]:[
      [-415,...kneeRing()],[-392,66,61,1],[-366,71,65,2],[-333,78,71,4],
      [-299,87,79,5],[-263,94,85,5]
    ]
    const last=shape(skin,kit.thigh,knee.slice(0,-1),16)
    // The upper leg has twice as many samples as the knee.
    const [,radius,width,dx]=knee.at(-1)
    function sample(row,i) {
      const j=i>>1
      if(!(i%2)) return row[j]
      const prev=row[j-1]||row[0],next=row[j+2]||row[16]
      return row[j].map((p,k)=>(9*(p+row[j+1][k])-prev[k]-next[k])/16)
    }
    function surface(levels,tint,material,section) {
      kit.patch(levels.length-1,32,material,(u,v,i,j)=>{
        const [x,y,z]=section(i,levels[j])
        // The leg panel starts at the inner seam. Match the projection
        // to the ring below it even when the seam is mirrored.
        const projection=material===kit.thigh?.5-.5*s*cos(i*PI/16):u
        return [x,y,s*(z-axis),tint,projection]
      },s<0)
    }
    surface([0,.12,.25,.4,.55,.69,.8,.90,.96,1],skin,kit.thigh,(i,t)=>{
      const a=i*PI/16,front=sin(a),outside=-cos(a)
      const [x,y,z]=sample(hem,i)
      const bow=4*t*(1-t)
      const quad=bell(front,.96,.46)*bell(outside,-.23,.47)*(woman?4:8)
      const outer=woman?12:15
      return [lerp(dx+radius*front,x,t)+bow*(front*(woman?11:15)-3+quad),
        lerp(-263,y,t),lerp(axis+width*outside,z,t)+bow*(outside>0?outer*outside:2*outside)]
    })
    kit.expandRing(last,s)
    const binding=.075
    function fabric(i,t) {
      const a=sample(hem,i),mid=sample(middle,i),end=waist(i*PI/32,0)
      // Interpolating quadratic through the three fitted sections.
      const point=mid.map((m,k)=>lerp(a[k],end[k],t)+4*t*(1-t)*(m-(a[k]+end[k])/2))
      if(!woman && i<16 && t>binding) {
        // Ease the front of the briefs across both panels. Peak two
        // thirds up, with zero displacement and slope at both bindings.
        const u=(t-binding)/(1-binding)
        const ease=6.75*u*u*(1-u)
        point[0]+=17*ease*ease*(1-THREE.MathUtils.smoothstep(point[2],0,85))
      }
      return point
    }
    const knit=woman?kit.swimwear:kit.elastic
    surface([0,.04,binding],b,knit,fabric)
    surface([binding,.15,.23,.31,.4,.5,.61,.72,.84,.93,1],c,knit,fabric)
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
    trouserVertices=shape(c,trousers,rows,16)+16
    const panel=(color,y,end,w,k=cloth,lift=5)=>trim(rows,color,k,y,end,lift,s*PI/2,w,16)
    function pocket(color,flap) {
      casing(color,canvas,-2,-212,s*88,131,144,36,10)
      casing(flap,trousers,-2,-161,s*103,138,46,22,6)
      for(const [y,z] of [[-273,107],[-178,115]])
        kit.patch(1,1,stitch,(u,v)=>[110*u-57,y+4*v,s*z,foam],s>0)
      oval(ink,kit.rubber,-3,-160,s*115,10,10,4,8)
      oval(alloy,metal,-3,-160,s*119,6,6,2,6)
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
      [-327,43,37,-7],[-274,49,42,-8],[-214,62,54,-11],[-168,73,62,-14],
      [-132,76,65,-13],[-105,73,62,-9],[-71,67,58,-5],[-45,65,56,-2],
      [-26,look.body?72:64,look.body?63:60],[0,...kneeRing()]]
    if(!bare && look.shoes[0]===18) {
      // End regular trousers above the ankle, with a folded-under hem.
      rows[0]=[-378,38,32,-5]
      rows[1][0]=-376
      shape(skin,kit.dermis,calf.slice(0,6),16)
    }
    const edge=bare?shape(skin,kit.calf,calf,16):shape(id===17?foam:c,trousers,rows,16)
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
        // Curved ridges, recessed between the two bound edges.
        for(const y of [-37,-10,17])
          shape(ink,kit.rubber,[[y,90,83],[y+5,94,87],[y+11,90,83]],6,-.57,.57)
        shape(foam,stitch,[[-66,90,83],[-62,90,83]],8,-.64,.64)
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
      kit.patch(soleRows.length-1,corners.length-1,kit.rubber,(u,v,i,j)=>{
        const [x,width,z]=soleRows[j],[w,y]=corners[i]
        return [x-inset*(2*v-1),y,(z+w*Math.max(0,width-inset))*s,color]
      },s>0)
    }
    layer(sole,-84,-79,1)
    layer(c,-79,-71,0)
    layer(b,-71,-67,0)
    layer(c,-67,-62,1)
    for(const dir of sides) {
      // The contrasting stitch follows the pinched waist of the footbed.
      kit.patch(1,soleRows.length-3,kit.stitch,(u,v,i)=>{
        const [x,width,z]=soleRows[i+1]
        return [x,-76.5+3.5*v,(z+dir*(width+.65))*s,foam]
      },s*dir>0)
    }
    // Rounded heel, arch and individual toes. The strap peg sits in
    // the space after the hallux; left and right are separate meshes.
    const foot=[[-60,-39,0,0,0],[-54,-34,22,20,0],[-40,-24,38,32,0],
      [-22,-19,44,37,0],[2,-19,43,39,0],[28,-22,38,37,2],[57,-30,29,33,5],
      [88,-36,24,38,5],[120,-40,21,48,2],[144,-43,18,53,0],
      [158,-44,16,48,-2],[166,-45,10,37,-6],[169,-45,0,0,-9]]
    kit.patch(foot.length-1,16,kit.dermis,(u,v,i,j)=>{
      const [x,y,h,r,z]=foot[j],a=2*PI*u
      return [x,y+h*cos(a),(z+r*sin(a))*s,skin]
    },s>0)
    const nail=new THREE.Color(skin).lerp(new THREE.Color(0xffdbc9),.29).getHex()
    for(const [x,z,len,r] of [[177,-35,26,15],[177,-6,25,11],[173,15,22,10],
      [166,33,18,9],[157,48,14,8]]) {
      oval(skin,kit.dermis,x,-46,z*s,len,r,r,12)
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
      kit.patch(14,8,kit.rubber,(u,v,i,j)=>{
        const a=2*PI*u
        const p=path[j].clone().addScaledVector(frames.normals[j],8*cos(a))
          .addScaledVector(frames.binormals[j],8*sin(a))
        return [p.x,p.y,p.z,i===3 || i===7?c:b]
      },true)
    }
    dot(c,kit.rubber,160,-19,pin,10)
    dot(foam,kit.metal,160,-10,pin,5)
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
    const {rubber,metal,canvas,stitch}=kit
    // Keep the original sole envelope. The lower bevel is cut into
    // staggered lugs, leaving the contact ring level on the floor.
    const dress=[8,9,12,17].includes(id)
    const welt=dress?b:id===0?alloy:c
    const bottom=[[-84,radius-11,74],[-78,radius,79],[-72,radius,79],[soleTop,radius,79]]
    kit.patch(3,36,rubber,(u,v,i,j)=>{
      const [y,rx,rz]=bottom[j],a=2*PI*u
      const inset=i%2 || j!==1?0:dress?1.7:4.2
      return [front+(rx-inset)*cos(a),y,(rz-inset)*sin(a),inset?ink:tread]
    })
    shape(tread,rubber,[[-84,0,0,front],[-84,radius-11,74,front]],36)
    shape(tread,rubber,[[soleTop,radius,79,front],[soleTop+6,radius-8,76,front],[soleTop+6,0,0,front]],36)
    if(!webbed && ![3,6,7,10,16,17].includes(id)) kit.patch(1,36,stitch,(u,v)=>{
      const a=2*PI*u
      return [front+(radius+.88*sin(a)**2)*cos(a),soleTop-5+4*v,79.8*sin(a),welt]
    })
    const high=[2,5,6,8,10,12].includes(id)
    const vamp=[[soleTop-2,143,75,53],[-15,142,72,52],[1,137,70,49],[11,115,69,34],
      [46,95,70,7],[79,85,72,-4],[86,0,0]]
    if(webbed) shape(c,rubber,[[-56,126,74,29],[-23,126,77,29],[12,103,69,14],[57,84,78],[72,0,0]],18)
    else if(id!==16) {
      const material=[10,7].includes(id)?plastic:id===6?rubber:[1,3].includes(id)?kit.mesh:
        id===4?canvas:id===13?kit.knit:id===11?kit.satin:leather
      shape(c,material,vamp,18)
    }
    if(high) shape(c,leather,[[4,115,79,26],[28,106,82,17],[47,93,81],[52,77,70]],18)
    function laces(color) {
      // Project each eyelet and every crossover onto the sloping vamp,
      // including its curvature around the instep. Alternate over / under.
      function onVamp(y,z) {
        const f=(y-11)/35,rz=69+f
        return 34-27*f+(115-20*f)*Math.sqrt(1-(z/rz)**2)
      }
      const span=y=>32-.15*(y-14)
      for(let j=0;j<4;j++) for(const side of sides) {
        const h=14+10*j
        kit.patch(2,7,metal,(u,v,i,k)=>{
          const a=2*PI*u,r=5.1*(1-v)
          const y=h+2.9*(1-v)*sin(a),z=side*span(h)+r*cos(a)
          return [onVamp(y,z)+[.8,3.8,1.8][k],y,z,k===2?ink:alloy]
        })
        if(j===3) continue
        kit.patch(4,5,canvas,(u,v)=>{
          const a=u*2*PI,t=h+10*v,y=t+1.85*cos(a)
          const z=side*(1-2*v)*span(t)
          const layer=(j%2?side:-side)>0?6.7:1.75
          return [onVamp(y,z)+3+layer*sin(PI*v)+3.6*sin(a),y,z,color]
        },side>0)
      }
    }
    function buckle(x,y,z) {
      casing(b,metal,x,y,z,17,45,72,5)
      casing(sole,leather,x+10,y,z,9,28,55,4)
      pad(b,metal,x+17,y,z+17,5,4,19)
    }
    function toe(color) {
      shape(color,rubber,[[-55,64,66,134],[-9,62,64,134],[4,56,60,134],[10,36,41,138],[10,0,0,134]],14)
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
        if(id===3) band(b,rubber,-71,9,151,81,52,36)
        if(id===4) {
          for(const s of sides) oval(b,cloth,126,37,31*s,16,9,31,8)
          dot(b,cloth,127,36,0,13)
        }
        break
      case 2:
      case 5:
      case 10:
        toe(id===10?b:sole)
        // Moulded ridges flex with the instep below the tall cuff.
        for(const y of [10,20,30]) {
          const t=(y-4)/24,material=id===10?metal:rubber
          const color=id===10?alloy:id===5?b:ink
          shape(color,material,[[y,126-13*t,83,31-13*t],[y+5,123-13*t,83,28-13*t]],10,-.95,.95)
        }
        if(id===10) band(b,metal,-75,18,152,82,52,36)
        break
      case 6:
        toe(c)
        band(b,rubber,-82,20,150,81,52,36)
        break
      case 7:
        for(let j=0;j<3;j++) for(const s of sides) oval(ink,leather,146-16*j,10+j*11,23*s,7,6,5,6)
        band(b,rubber,-65,11,151,81,52,36)
        break
      case 8:
        shape(b,leather,[[3,137,79,49],[11,118,81,35],[21,113,83,26]],18)
        for(const s of sides) oval(gold,metal,35,12,81*s,12,10,2,6)
        break
      case 9:
        trim(vamp,b,leather,-49,-7,4,0,1.51,18)
        laces(ink)
        for(let i=-3;i<=3;i++) oval(b,leather,141-i*i*3,11,16*i,5,4,4,6)
        break
      case 11:
        band(b,tape,-71,27,151,82,52,36)
        // The embroidered star sits flush against the curved side panels.
        for(const side of sides) kit.patch(1,10,kit.satin,(u,v,i)=>{
          const a=2*PI*u,r=(i%2?9:19)*v
          const x=40+r*sin(a),y=4+r*cos(a)
          return [x,y,side*(73-.08*y-.002*(x-40)**2),foam]
        },side>0)
        break
      case 12:
        buckle(132,29,0)
        break
      case 13:
        for(const y of [14,44]) trim(vamp,b,kit.canvas,y,y+11,4,0,2*PI,18)
        pad(sole,rubber,175,-26,19,27,29,5)
        break
      case 14:
      case 15:
        for(let j=-1;j<=1;j++) {
          const x=j?131:148,z=j*55
          oval(c,rubber,x,-42,z,50,37,41)
          if(id===14) oval(b,rubber,x+26,-42,z,24,32,34)
        }
        for(const side of sides) kit.patch(1,9,stitch,(u,v)=>{
          const a=u*1.35+.19,t=(13+5*v)/35
          return [29-15*t+(128-23*t)*cos(a),-10+5*v,side*(79-8*t)*sin(a),b]
        },side<0)
        if(id===15) shape(b,rubber,[[28,100,77,9],[52,90,81,2]],18)
        break
      case 16:
        casing(c,cloth,51,-6,0,306,145,167,12)
        casing(b,leather,52,-6,0,309,149,42,6)
        casing(b,cloth,51,46,0,310,18,171,5)
        for(const s of sides) {
          kit.patch(1,1,canvas,(u,v)=>[-38+83*u,-36+48*v,s*84.2,foam],s>0)
          for(let j=0;j<14;j++) kit.patch(1,1,cloth,(u,v)=>[
            -32+j*5.2+(j%3===0?3.7:1.75)*u,-29+33*v,85*s,ink],s>0)
        }
        break
      case 17:
        buckle(127,26,0)
        band(b,metal,-74,15,151,81,52,36)
        break
    }
  }
  return {smoothShoulders,sockets,sleeveFabric,hat,jacket,sleeve,thigh,shin,boot,hips,fit}
}
