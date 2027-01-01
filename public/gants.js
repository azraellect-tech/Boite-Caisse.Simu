// One pair of patterns per build and gesture, shared by both cameras. The cuff
// belongs to the sleeve. The palm pivots about the actual grip, in metres.
const workGloves=(()=>{
  const {PI,sin,cos,abs,min,max}=Math
  const patterns=new Map()
  let material,threads,shade
  function knit() {
    // UV islands, from bottom to top: back/palm, four fingers, thumb.
    // The seams, dipped coating and ribbing affect the relief as well as
    // the colour. Work in texels so all three maps have identical borders.
    const n=512,albedo=new Uint8Array(n*n*4),surface=new Uint8Array(n*n*4)
    const heights=new Float32Array(n*n),normals=new Uint8Array(n*n*4)
    const navy=[37,58,77],blue=[61,94,119],edge=[19,30,44],rubber=[37,43,51]
    const ochre=[255,153,22],tape=[213,224,220],thread=[151,171,174]
    threads=new Uint8Array(n*n)
    shade=new Uint8Array(n*n)
    let seed=1718
    for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
      const k=j*n+i,hand=j<256,thumb=j>=384
      const x=(i+.5)*(hand?1: .5)-(hand?256:128),d=abs(x)
      const y=hand?j:(j%128)*2
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const grain=(seed/4294967296-.5)
      const rib=sin(PI*(x*.5+abs((y%8)-4)*.26))
      const jacquard=sin(PI*y*.5+2*cos(x*PI*.5))
      let color=navy,light=1+.128*rib+.086*jacquard+.12*grain
      let h=.24*rib+.13*jacquard+.13*grain,rough=211+14*jacquard-10*rib
      // Curved latex dip around the palm, thumb web and fingertip pads.
      const dip=hand?100+15*cos(y*.027):min(thumb?87:56, (216-y)*.74+9)
      if(d>dip || !hand && y>218) {
        color=rubber
        const tread=(sin(.79*(x+y))+cos(.79*(x-y))>1.21)
        light=1+.25*grain-(tread?.23:0)
        h=.6+.42*grain-(tread?.37:0)
        rough=143+grain*39+(tread?33:0)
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
          if(abs(y-132)<18 && abs(x-.32*(y-132))<26 && (x-.32*(y-132)+81)%18<12)
            color=ochre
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
      threads[k]=color===blue?1:color===ochre?2:color===navy?3:0
      shade[k]=min(255,light*160)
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
      normalMap:map(normals,'relief'),normalScale:new THREE.Vector2(.79,.79),
      roughness:1,roughnessMap:map(surface,'rugosité'),metalness:0})
  }

  // Indexed jacquard. One byte identifies the dyed thread, a second its
  // lighting variation. The physical maps and the 3D hand stay shared.
  // The accent stripe and the design on the knuckles are a single weave.
  // 0 keeps the original rubber, 1/2 are dyes, 3/4 their shadows,
  // 5/6 fixed thread and lining, 7 brass thread.
  function motif(id,x,y) {
    const d=abs(x),v=y-128,a=abs(v),r=x*x+v*v
    const stripe=(Math.floor((x+y)/13)&1)===1
    switch(id) {
      case 1: { // Mechanic's open end spanner
        const dx=x-21,dy=v-18
        if(abs(v-x*.82)<6 && d<24) return 7
        if((x+22)**2+(v+18)**2<134) return (x+22)**2+(v+18)**2<27?6:7
        if(dx*dx+dy*dy<275 && (abs(dx-dy)>10 || dx+dy<0)) return 7
        return d+a<57?6:stripe?2:4
      }
      case 2: { // Flame on a reflective bib
        const h=v+30
        if(x*x+(v+9)**2<527 || h>17 && h<65 && abs(x-5*sin(h*.135))<.46*(65-h))
          return x*x+(v+15)**2<100 || a<15 && d<7-v*.46?5:2
        return a>33?7:d>52?2:3
      }
      case 3: // Race chequers and a lightning bolt
        if(d<14 && abs(x-.28*v+(v>3?5:-5))<7) return 2
        return d<19?6:((Math.floor((x+v*.16)/17)+Math.floor(y/15))&1)?5:3
      case 4: // Flukes, ring and crosspiece of a ship's anchor
        if(d>45) return a%24<12?5:1
        if(abs(x*x+(v-27)**2-72)<52 || d<4 && v<21 && v>-32 ||
          d<21 && abs(v-13)<3 || v<-5 && abs(r-950)<212 ||
          v>-15 && v<-1 && abs(d-28)<(1-v*.57)) return 2
        return r<1610?3:1
      case 5: { // Six-armed snow crystal
        if(d>38) return abs((a+d)%28-14)<6?2:3
        const dx=abs(.866*d-.5*a),dy=.5*d+.866*a
        if(r<1380 && (min(a,dx)<3 || min(abs(d-a-20)+a*.28,abs(dy-dx-20)+dx*.28)<4)) return 5
        return r<1460?1:3
      }
      case 6: // Leaves on a silkscreened stem
        if(d<3 && a<30 || (d-15)**2*.38+(v-d*.65+4)**2<84 ||
          (d-12)**2*.44+(v-d*.65+24)**2<60) return 2
        return d<31?3:((d%17)-8)**2+((y%17)-8)**2<10?5:1
      case 7: { // Gingham weave, crossed light and dark thread
        const row=Math.floor(y/14)&1,col=Math.floor(x/16)&1
        return row===col?(row?3:2):1
      }
      case 8: { // Five brass points on a stitched suede patch
        const angle=Math.atan2(d,v)
        if(r<1350 && Math.sqrt(r)<19+7*cos(5*angle)+6*cos(5*angle)**2) return r<95?2:7
        return abs(r-1610)<137?2:d>50 && a%11<6?5:3
      }
      case 9: { // Loupe and houndstooth
        if(abs((x+9)**2+(v-10)**2-351)<144 || abs(x+v)<6 && x>3 && x<35) return 7
        if((x+9)**2+(v-10)**2<220) return 6
        const u=(x+1024)%32,w=y%32
        return u<16 && w<16 || u>16 && w>16 || (x+y+1024)%16<7?3:2
      }
      case 10: // Ringed planet
        if(abs((x+.4*v)**2*.055+(v-.41*x)**2-108)<56 && (r>544 || v<.4*x)) return 5
        if(r<570) return v+.35*x<0?4:2
        return (d-48)**2+(a-19)**2<15 || (d-34)**2+(a-32)**2<10?5:3
      case 11: // Disco tiles with directional glints
        if(r<1350) return (x+960)%12<2 || y%10<2?6:[5,1,7,2,4][(Math.floor((x+60)/12)+3*Math.floor(y/10))%5]
        return abs(v-(d-40)*1.3)<4?5:d>57?2:3
      case 12: // Skull and crossbones
        if(x*x+(v-11)**2<389) return (d-8)**2+(v-10)**2<27 || d<4 && abs(v-2)<5?6:5
        if(d<13 && v>-16 && v<0) return d%7>4?6:5
        return abs(d*.46-abs(v+24))<3 && d<29 || (d-29)**2+(abs(v+24)-13)**2<22?5:6
      case 13: { // Four curved blades
        const blade=max(d,a),cross=min(d,a)
        if(r<45) return 6
        if(blade<37 && (r<230 || cross<12-.31*blade && x*v*(d-a)>0)) return 7
        return abs(a+d-46)<5?2:3
      }
      case 14: // Frog peering over a lily pad
        if((d-16)**2+(v-13)**2<225) return (d-16)**2+(v-16)**2<42?6:5
        if(x*x*.48+(v+3)**2<475) return d<17 && abs(v+13-d*.26)<2.7?6:2
        return (a-20)**2+(d-48)**2<40?5:3
      case 15: // Three webbed toes and contrasting heel
        if(v>-21 && v<32 && d<21+.47*v && v<32-1.42*min(d,abs(d-33))) return 2
        return (v+28)**2+x*x<78?2:a<29?3:5
      case 16: // Printed upright arrows on the parcel label
        if(a>31 || d>35) return a<8?2:1
        if(abs(d-15)<5 && a<17 || v>6 && v<23 && abs(d-15)<23-v || abs(v+20)<3 && d<29) return 6
        return 5
      case 17: // Scalloped coronet with three jewels
        if(abs(a-26)<6 && (d<6 || abs(d-32)<6) && v>0) return 5
        if(v>-18 && d<31+v*.16 && v<22-1.42*min(d,abs(d-32))) return abs(d-15)+abs(v+7)<6?5:2
        return abs(v+26)<4 && d<32?7:3
    }
    return 0
  }

  function jacquard(id) {
    const out=threads.slice()
    if(id) {
      for(let y=78;y<175;y++) for(let x=-70;x<70;x++) {
        const k=y*512+x+256
        if(abs(x)<61+13*sin((y-86)*.025)) out[k]=motif(id,x,y)
      }
      // Finger gussets use the same print family on a smaller scale.
      const bands=[1,3,2,4,3,4,1,2,2,4,2,4,1,3,1,2,2,3][id]
      for(let j=26;j<=84;j++) for(let x=-88;x<88;x++) {
        if(j%30<2) continue
        const k=512*(256+j)+256+x
        if(!out[k]) continue
        const stripe=((j+Math.floor(abs(x)/6)*(id%2))%32)<bands*3
        const check=(Math.floor(x/24)+Math.floor(j/13))&1
        out[k]=out[k+512*128]=id===3 || id===7 || id===11?(check?2:5):stripe?2:1
      }
    }
    return out
  }

  // Bare skin, finger joints and nails share one material and one draw.
  // Reserve the top quarter of the UV atlas for the curved nail plates.
  let skinMaps
  const skinSize=128
  function skinMap(data,name) {
    const tex=new THREE.DataTexture(data,skinSize,skinSize)
    tex.name='Mains · '+name
    tex.magFilter=THREE.LinearFilter
    tex.minFilter=THREE.LinearMipmapLinearFilter
    tex.generateMipmaps=tex.needsUpdate=true
    return tex
  }
  function skinFinish() {
    const n=skinSize,normal=new Uint8Array(4*n*n),surface=new Uint8Array(4*n*n)
    const warmth=new Float32Array(n*n)
    for(let i=0;i<n*n;i++) {
      const v=(Math.floor(i/n)+.5)/n
      const nail=v>=.75,palm=v<.36,t=palm?v/.36:(v/.18)%1
      const joint=palm?0:Math.exp(-((t-.43)**2)/.002)+Math.exp(-((t-.73)**2)/.001)
      const grain=nail?0:Math.sin(i*37.64+Math.sin(i*31.7))
      warmth[i]=palm?.12*max(0,t-.65):.09*joint+.11*t*t
      normal.set([128+grain*5,128+grain*4+joint*8,254,255],4*i)
      surface.set([0,nail?74:184+grain*10,0,255],4*i)
    }
    return {normalMap:skinMap(normal,'relief'),roughnessMap:skinMap(surface,'rugosité'),warmth}
  }
  function bareHands(look,polish,enabled) {
    skinMaps??=skinFinish()
    const {normalMap,roughnessMap,warmth}=skinMaps
    const tone=uniforms.skin[look.face[0]],painted=look.body===1 && enabled===1
    const n=skinSize,bytes=new Uint8ClampedArray(4*n*n)
    const skin=[tone>>16,tone>>8&255,tone&255]
    for(let i=0;i<n*n;i++) {
      const v=(Math.floor(i/n)+.5)/n,u=(i%n+.5)/n
      const nail=v>=.75
      const tip=v>.94-.055*((u-.5)**2)
      const tint=tip?0xffefe0:0xf9b2ad
      for(let c=0;c<3;c++) {
        const channel=16-8*c
        bytes[i*4+c]=nail?painted?(polish>>channel)&255:
          skin[c]*.41+((tint>>channel)&255)*.59:
          skin[c]*(1+warmth[i]*(c===0?.34:-.56))
      }
      bytes[4*i+3]=255
    }
    const map=skinMap(new Uint8Array(bytes.buffer),painted?'vernis':'ongles naturels')
    map.colorSpace=THREE.SRGBColorSpace
    const bare=new THREE.MeshStandardMaterial({name:'Mains nues',map,roughnessMap,normalMap,
      normalScale:new THREE.Vector2(.45,.45),roughness:1,metalness:0})
    bare.userData.hand=look.body===1?'fine':'bare'
    return {material:bare,dispose(){map.dispose();bare.dispose()}}
  }

  // Each edition computes its thread indices at most once. Re-dyeing it
  // only converts those indices via a tiny lookup table, with no shader
  // variant and no further calculation of normals or grain.
  const editions=new Map(),dyes=new Map()
  function dress([id,main,accent]=[0,0x3d5e77,0xff9916],look) {
    if(id===18) return bareHands(look,main,accent)
    material??=knit()
    if(!id && main===0x3d5e77 && accent===0xff9916) return {material,dispose(){}}
    const key=[id,main,accent].join('/')
    let item=dyes.get(key)
    if(!item) {
      if(!editions.has(id)) editions.set(id,jacquard(id))
      const code=editions.get(id)
      const palette=[0,main,accent,main,accent,0xeaf0df,0x142232,0xd3c088]
      const bytes=new Uint8Array(4*palette.length*256)
      for(let i=1;i<palette.length;i++) for(let j=0;j<256;j++) {
        const k=(i*256+j)*4,c=palette[i],t=j*(i===3 || i===4?.66:1)/160
        bytes[k]=min(255,(c>>16)*t)
        bytes[k+1]=min(255,((c>>8)&255)*t)
        bytes[k+2]=min(255,(c&255)*t)
        bytes[k+3]=255
      }
      const table=new Uint32Array(bytes.buffer),cloth=material.map.image.data.slice()
      const pixels=new Uint32Array(cloth.buffer)
      for(let k=0;k<code.length;k++) if(code[k]) pixels[k]=table[(code[k]<<8)+shade[k]]
      const dyed=material.clone()
      dyed.map=new THREE.DataTexture(cloth,512,512)
      dyed.map.name='Broderie '+id
      dyed.map.magFilter=material.map.magFilter
      dyed.map.minFilter=material.map.minFilter
      dyed.map.anisotropy=material.map.anisotropy
      dyed.map.colorSpace=material.map.colorSpace
      dyed.map.generateMipmaps=dyed.map.needsUpdate=true
      item={material:dyed,count:0}
      dyes.set(key,item)
    }
    item.count++
    let released=false
    return {material:item.material,dispose() {
      if(released) return
      released=true
      if(--item.count===0) {
        dyes.delete(key)
        item.material.map.dispose()
        item.material.dispose()
      }
    }}
  }

  // Rings continue under the sleeve and over the pivot, never across the
  // hand itself. Snowsuits and spacesuits have thicker insulated gauntlets.
  function cuff({shape,skin,dermis,ink,cloth,tape,leather,white},[id,main,accent]) {
    if(id===18) {
      // The wrist bridges both a short sleeve and the end of a work coat.
      shape(skin,dermis,[[-283,0,0],[-276,18,14],[-269,25,19],
        [-262,27,20],[-253,29,24],[-245,28,23]],20)
      return
    }
    const wide=id===2 || id===5 || id===10
    const under=id===0?ink:main
    shape(under,id===8 || id===12?leather:cloth,[
      [-282,0,0],[-279,34,32],[-276,42,38],[-272,47,42],[-248,49,46],[-224,55,50],
      [-208,57,54],[-206,52,47],[-206,44,40]],20)
    const ring=(y,h,c,m=cloth,p=1)=>{
      const x=48+(y+270)*.17+p,d=44+(y+270)*.17+p
      shape(c,m,[[y,x-3,d-3],[y+.6,x,d],[y+h,x+.17*h,d+.17*h],[y+h+.6,x-3,d-3]],20)
    }
    ring(-225,8,accent)
    if(wide) {
      ring(-266,12,accent,leather,4)
      ring(-249,15,id===2?white:main,tape,4)
      ring(-217,7,ink,leather,3)
    } else if(id===8 || id===12 || id===17) {
      ring(-261,19,accent,leather,2)
      for(let j=0;j<10;j++) {
        const a=.2*Math.PI*j
        shape(white,tape,[[-256,54,50],[-249,55,51]],3,a-.058,a+.058)
      }
    } else {
      const count=id===0?4:2+id%4
      for(let j=0;j<count;j++) ring(-269+6*j,2.4,id===0?main:j%2?white:accent)
    }
  }

  // Local +X follows the metacarpals, +Y points to the index finger
  // and +Z to the back of the right hand. Mirror the whole last, including
  // its winding. The paths in mm describe joints, not separate capsules.
  function pattern(side,style,hand='',fitted=false) {
    const key=(hand || (fitted?'fitted':''))+style+side
    if(patterns.has(key)) return patterns.get(key)
    const xyz=[],uv=[],faces=[],joins=[],roots=[]
    const slim=hand==='fine' || (!hand && fitted),squeeze=slim?.83:.91
    // Keep the joint paths under the fabric. Allow for the thickness of
    // the knit on both sides of the grip, tapering to a rounded tip.
    const lining=hand?0:1,stitches=new Map()
    const padded=r=>r*squeeze+lining*min(1,r/8)
    const card=style==='badge'
    const open=style==='free',pinch=style==='pinch'||card,bar=style==='bar',knob=style==='knob',press=style==='press'
    const lift=open?0:card?15:pinch?14:bar?33:press?19:knob?49:style==='plug'?55:39
    function quad(a,b,c,d) {
      if(side<0) faces.push(a,c,b,b,c,d)
      else faces.push(a,b,c,b,d,c)
    }
    // Sample the same cross sections as the skin, including the roll of
    // the thumb. Keep a little skin past the rounded tip of each nail.
    function nail(rings,lengths,centre,thumb=false) {
      const start=xyz.length/3,cols=6,rows=5
      const end=lengths.at(-1),count=rings[0].length
      const pos=i=>new THREE.Vector3().fromArray(xyz,i*3)
      function sample(r,t) {
        const a=Math.floor(t),b=(a+count)%count
        return pos(rings[r][b]).lerp(pos(rings[r][(b+1)%count]),t-a)
      }
      for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
        const u=i/cols,v=j/rows,b=2*u-1
        const reach=(thumb?14.5:12.4)*(slim?1:.86)
        const distance=end-(3.5+1.6*b*b+(1-v)*(reach-3.8*b*b))
        const k=max(1,lengths.findIndex(d=>d>=distance))
        const f=(distance-lengths[k-1])/(lengths[k]-lengths[k-1])
        const t=centre+b*(thumb?1.5:1.04)*(1+.12*v-(thumb?.10:0)*(2*v-1)**2)
        const along=t=>sample(k-1,t).lerp(sample(k,t),f)
        const point=along(t),normal=point.clone().sub(along(t+count/2)).normalize()
        point.addScaledVector(normal,.00054+.00029*(1-b*b))
        xyz.push(point.x,point.y,point.z)
        uv.push(.1+.8*u,.79+.17*v)
        if(!i || !j) continue
        const q=start+j*(cols+1)+i,p=q-cols-1
        quad(p-1,p,q-1,q)
      }
    }
    // The opening spans three rows on the radial side of the palm.
    // Its sixteen boundary vertices are also the first ring of the thumb.
    const palmRings=[]
    function thumb() {
      const thumbStart=faces.length,rim=[]
      for(let i=1;i<=6;i++) rim.push(palmRings[2][i])
      for(let r=3;r<=5;r++) rim.push(palmRings[r][6])
      for(let i=5;i>=1;i--) rim.push(palmRings[5][i])
      for(let r=4;r>=3;r--) rim.push(palmRings[r][1])

      // Centre, two radii (mm). The web opens towards the index, then the
      // thumb pad turns inwards to face the other four fingertips.
      const relaxed=open || press
      const large=knob || style==='plug'
      const path=relaxed?[
        [-41,38,-12,24,17],[-33,46,-17,20,15],[-25,52,-21,16,13],
        [-17,57,-25,13,12],[-11,60,-27,12,11],[-3,63,-29,11,10],
        [4,65,-30,11.6,10.5],[9,66,-30,10.7,10],[16,68,-30,10,9.8],
        [21,69,-30,9,9],[24,69,-30,7,7],[26,69,-30,4,4],[27,69,-30,0,0]]:
        pinch?[
        [-42,30,-9,24,17],[-34,33,-17,20,16],[-24,36,-23,16,14],
        [-15,38,-26,14,13],[-4,39,-26,13,12],[8,40,-23,12,11],
        [19,41,-18,12.5,11.5],[26,41,-15,11,11],[35,41,-11,11,10],
        [42,41,-9,10,9],[47,41,-8,8,7.5],[50,41,-8,5,4.5],[52,41,-8,0,0]]:
        [[-41,27,15,24,18],[-40,29,5,20,16],[-38,32,-5,16,14],
        [-34,34,-15,14,13],[-29,36,-23,13,12],[-22,36,-30,12,11],
        [-16,36,-34,12.5,11.5],[-11,35,-36,11,10.8],[-4,34,-39,11,10],
        [2,32,-41,10,9.5],[6,31,-42,8,8],[9,30,-42,5,5],[10,30,-42,0,0]]
      const centres=path.map(([x,y,z],i)=>{
        if(press) z+=lift*(1-.38*i/12)
        else if(!relaxed && !pinch) {
          const scale=large?1.24:bar?.82:style==='wheel'?.87:1
          x*=scale
          z*=scale
          y+=10*(i/12)**1.6
          if(large) y-=2
          z-=2*(i/12)**2
          x-=((style==='scan'?4:12)+2*lining)*(i/12)**1.45
        }
        if(pinch) z-=(2.2+2*lining)*(i/12)**2
        return new THREE.Vector3(x,y*squeeze,z)
      })
      const rings=[],lengths=[0],axis=new THREE.Vector3(),width=new THREE.Vector3(-1,0,0),depth=new THREE.Vector3()
      for(let r=0;r<path.length;r++) {
        const p=centres[r]
        if(r) lengths.push(lengths[r-1]+p.distanceTo(centres[r-1]))
        axis.subVectors(centres[min(r+1,path.length-1)],centres[max(0,r-1)]).normalize()
        // Parallel transport keeps the nail on the back of the last joint.
        depth.crossVectors(axis,width).normalize()
        width.crossVectors(depth,axis).normalize()
        const ring=[],prev=r?rings[r-1]:rim
        // Ease the oblong opening into the oval of the first phalanx.
        const section=max(2,r)
        for(let i=0;i<16;i++) {
          const angle=(i-2.5)*PI/8
          const v=centres[section].clone().addScaledVector(width,cos(angle)*padded(path[section][3]))
            .addScaledVector(depth,sin(angle)*padded(path[section][4]))
          if(r<2) {
            const base=new THREE.Vector3().fromArray(xyz,3*rim[i]).multiplyScalar(1000)
            base.z*=side
            v.lerp(base,(2-r)/3)
          }
          ring.push(xyz.length/3)
          xyz.push(v.x*.001,v.y*.001,side*v.z*.001)
          uv.push(.5+.47*sin(angle),.144+.2*r/(path.length-1))
        }
        // The gloved cut needs only the first four rings for smoothing.
        // Its final triangles are built below with a separate UV seam.
        if(hand || r<4) for(let i=0;i<16;i++) {
          const j=(i+1)%16
          quad(prev[i],prev[j],ring[i],ring[j])
        }
        rings.push(ring)
      }
      // Round the web and the thenar pad in the rest pose. Do not smooth
      // the fingertips or the points that hold the tool.
      const nodes=[...rim,...rings[0],...rings[1],...rings[2]]
      const adjacent=new Map(nodes.map(i=>[i,new Set()]))
      for(const [start,end] of [[0,palmEnd],[thumbStart,thumbStart+4*16*6]]) {
        for(let f=start;f<end;f+=3) for(let j=0;j<3;j++) {
          const a=faces[f+j],b=faces[f+(j+1)%3]
          adjacent.get(a)?.add(b)
          adjacent.get(b)?.add(a)
        }
      }
      for(let pass=0;pass<4;pass++) {
        const rest=xyz.slice()
        for(const [i,near] of adjacent) for(let d=0;d<3;d++) {
          let sum=0
          for(const j of near) sum+=rest[3*j+d]
          xyz[3*i+d]+=.51*(sum/near.size-rest[3*i+d])
        }
      }
      if(hand) {
        nail(rings,lengths,relaxed?6:4.3,true)
        return
      }
      // Unroll the thumb into its own strip of the textile atlas. Start
      // the seam on the pad so that the reinforcement follows the nail.
      // Split only UVs along the palm opening and the inside of the thumb.
      faces.length=thumbStart
      let previous
      const rows=[rim,...rings],seam=relaxed?14:12
      for(let r=0;r<rows.length;r++) {
        const row=[]
        for(let i=0;i<=16;i++) {
          const src=rows[r][(seam+i)%16]
          let k=src
          if(!r || i===16) {
            k=xyz.length/3
            stitches.set(k,src)
            xyz.push(xyz[3*src],xyz[3*src+1],xyz[3*src+2])
          }
          uv[2*k]=.012+.976*i/16
          uv[2*k+1]=.76+.23*r/rings.length
          row.push(k)
          if(r && i) quad(previous[i-1],previous[i],row[i-1],row[i])
        }
        previous=row
      }
    }
    function loft(path,type) {
      const count=type?10:20
      path=path.map(([x,y,z,w,h=w],i)=>{
        if(type) {
          // Tuck the finger bases under the palm, relaxing the
          // fingertips only when no tool needs a precise grip.
          if(!i) y*=.79
          if(open && z<0) z*=.67
          if(style==='plug' && i===0) x+=15
          if(pinch && z>25 && i<3) z-=14-i*5
          return [x,y*squeeze,z,padded(w),padded(h)]
        }
        // Match the wrist inside the cuff before widening into the palm.
        if(i===1) return [x,0,lift*.52,27+4*lining,22+4*lining]
        if(open && i===2) return [x,0,0,31+3*lining,24+3*lining]
        if(open && i===3) return [x,1,0,34+2*lining,23+2*lining]
        const thickness=i<3?.93:squeeze,cloth=w?2*lining:0
        return [x,y*squeeze,z,w*thickness+cloth,h*thickness+cloth]
      })
      const start=xyz.length/3,step=count+1
      const shape=f=>type?f:Math.sign(f)*abs(f)**.8
      const lengths=[0],rings=type?[]:palmRings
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
        if(!type || hand) rings.push(Array.from({length:count},(_,i)=>base+i))
        joins.push([base,base+count])
        if(type?r<3:r>=6) roots.push([base,count,type,r])
        for(let i=0;i<=count;i++) {
          const t=i/count,angle=t*2*PI
          const u=w*shape(sin(angle)),depth=-h*shape(cos(angle))
          xyz.push((x-sin(tilt)*depth)*.001,(y+u)*.001,side*(z+cos(tilt)*depth)*.001)
          uv.push(.012+.976*t,(hand?.72:1)*(type?.51+.23*v:.015+.47*v))
          if(!i || !r) continue
          if(!type && r>2 && r<=5 && i>1 && i<=6) continue
          const q=base+i,p=q-step
          quad(p-1,p,q-1,q)
        }
      }
      if(type && hand) nail(rings,lengths,count/2)
    }
    loft([[-87,0,lift*.30,0,0],[-81,0,lift*.33,23,17],[-65,1,lift*.59,37,23],
      [-43,3,lift*.92,45,24],[-20,2,lift,49,21],[-2,1,lift,50,19],
      [10,1,lift,48,17],[16,3,lift-1,43,12],[18,4,lift-3,0,0]],0)
    const palmEnd=faces.length
    for(let i=0;i<4;i++) {
      const y=36-24*i,w=[12.3,12.6,11.8,10.6][i]
      const x=[1,4,0,-8][i],len=[.97,1.04,.96,.8][i],fan=[5,1,-2,-7][i]
      const trigger=style==='scan' && i===0
      const arc=open || press || card || pinch && i<2
      let path
      if(arc) {
        // Quatre doigts presque à plat au dos de la carte, le pouce devant.
        const curl=card?.055:pinch?.46:.47+.19*i
        path=[[-10,1,1.16],[7,2,1.1],[23,0,1],[36,-4*curl,1.03],[41,-6*curl,.95],
          [57,-16*curl,.88],[62,-20*curl,.92],[70,-29*curl,.84],[74,-35*curl,.64],[76,-38*curl,.36],[77,-40*curl,0]]
        path=path.map(([dx,dz,r],k)=>[x+dx*len,y+fan*k/10,lift+dz*len,w*r,w*r*1.07])
      } else {
        const m=bar?.82:pinch?.72:knob?1.26:style==='plug'?1.34:1
        path=[[-11,39,1.2],[11,39,1.14],[24,35,1.05],[32,26,1],[35,18,1.03],
          [35,7,.96],[34,-9,.93],[31,-19,.97],[25,-26,.91],[17,-31,.87],
          [9,-32,.75],[4,-32,.52],[1,-32,0]]
        path=path.map(([dx,dz,r],k)=>[dx*m+(trigger?6:0)-max(0,k-8)*(len-1)*11-(i===3?4:0),
          y+(trigger?3:-k*.23),dz*m,w*r,w*r])
      }
      loft(path,1)
    }
    thumb()
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3))
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
    // Use welded indices for lighting, split indices for the fabric.
    g.setIndex(stitches.size?faces.map(i=>stitches.get(i)??i):faces)
    g.computeVertexNormals()
    const normal=g.attributes.normal,v=new THREE.Vector3(),w=new THREE.Vector3()
    // Give each knuckle the palm's broader curvature where the
    // finger emerges. The thumb uses the shared normals of the palm.
    for(const [base,count,type,r] of roots) {
      const blend=type?[.86,.75,.22][r]:.82
      for(let i=base;i<=base+count;i++) {
        v.fromBufferAttribute(normal,i)
        const y=xyz[3*i+1],sign=Math.sign(v.z)*min(1,max(0,(.042-abs(y))/.011))
        w.set(.31,.76*(y/.038)**3,sign).normalize()
        v.lerp(w,blend).normalize()
        normal.setXYZ(i,v.x,v.y,v.z)
      }
    }
    for(const [a,b] of joins) {
      v.fromBufferAttribute(normal,a).add(w.fromBufferAttribute(normal,b)).normalize()
      for(const i of [a,b]) normal.setXYZ(i,v.x,v.y,v.z)
    }
    if(stitches.size) {
      g.setIndex(faces)
      for(const [copy,src] of stitches) normal.copyAt(copy,normal,src)
    }
    g.name=(hand?'Main ':'Gant ')+key
    patterns.set(key,g)
    return g
  }
  function sew(sleeve,side) {
    material??=knit()
    const hand=new THREE.Mesh(pattern(side,'free','',sleeve.geometry?.userData.slim),material)
    hand.name='Main '+(side>0?'droite':'gauche')
    hand.layers.mask=sleeve.layers.mask
    hand.castShadow=sleeve.castShadow
    hand.receiveShadow=sleeve.receiveShadow
    hand.position.y=-.331
    sleeve.add(hand)
    const rotation=new THREE.Quaternion(),frame=new THREE.Matrix4()
    const offset=new THREE.Vector3(),limit=new THREE.Quaternion(),rest=new THREE.Quaternion()
    const x=new THREE.Vector3(),y=new THREE.Vector3(),z=new THREE.Vector3()
    function fit(style,chest,arm,tool,gripAxis) {
      // The FPS hand is reused across outfit and player changes.
      hand.geometry=pattern(side,style,hand.material.userData.hand,sleeve.geometry?.userData.slim)
      hand.position.set(0,-.331,0)
      if(style==='free') {
        hand.rotation.set(0,0,-PI/2)
        return
      }
      rotation.copy(sleeve.quaternion)
      if(arm) rotation.premultiply(arm.quaternion).premultiply(chest.quaternion)
      if(style==='badge') {
        // Le poignet, et non le centre de la paume, est la cible du bras.
        // Garder le talon dans la manche lorsque la carte pivote.
        hand.quaternion.setFromAxisAngle(z.set(0,0,1),-PI/2)
          .slerp(rotation.invert().multiply(tool.hand),tool.take)
        offset.set(.067,0,-.009).applyQuaternion(hand.quaternion)
        offset.y-=.258
        hand.position.lerp(offset,tool.take)
        return
      }
      x.set(0,-1,0).applyQuaternion(rotation)
      // Rotate the fingers around the shaft, never with the spinning reel.
      if(gripAxis) y.copy(gripAxis)
      else if(style==='bar') y.set(0,0,-side)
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
      const large=style==='knob' || style==='plug'
      const heel=style==='pinch'?.009:large?.030:.021
      offset.set(-.067,0,side*heel).normalize().applyQuaternion(hand.quaternion)
      const flex=Math.acos(THREE.MathUtils.clamp(offset.y,-1,1))
      const bend=.05
      if(flex>bend) {
        limit.setFromUnitVectors(offset,THREE.Object3D.DEFAULT_UP)
        limit.rotateTowards(rest,bend)
        hand.quaternion.premultiply(limit)
      }
    }
    // The free span leaves the nip between thumb and index. Return
    // this point in sleeve space to either camera's arm solver.
    fit.webbing=out=>out.set(.049,.036,.003).applyQuaternion(hand.quaternion).add(hand.position)
    return fit
  }
  return {sew,dress,cuff}
})()
