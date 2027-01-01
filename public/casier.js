// Pavillon du personnel. Origine horizontale commune au chemin du parking,
// à la porte ouverte et au casier. Les meubles sont en mètres, depuis le sol.
const staffHall=(()=>{
  const axis=-24.4,l=-4.1,r=4.25,n=4.30,s=15.68,gate=1.19
  const cabinet=[0,10.85,3,.8],bench=[0,10.195,2.52,.51],counter=[2.92,10.82,1.97,.86]
  const seats=[[-3.61,12.12,.66,2.18],[-3.61,7.36,.66,2.18],[3.77,7.36,.66,2.18]]
  const plants=[[-3.47,14.73],[3.62,14.73],[-3.48,5.08],[3.62,5.08]]
  const lockers=[.08,4.76,4.08,.56]
  // The host chooses a clear arrival point for each operator. A late
  // guest can still use the locker if the host stepped into their spot.
  function arrival(guest) {
    const offsets=[-.62,.62,-1.42,1.42],first=lanRole?offsets[lanSlot(guest)]:0
    for(const z of [13.22,14.12]) for(const dx of [first,...offsets]) {
      const x=axis+dx
      if(passages.free(x,z,guest)) {
        const yaw=Math.atan2(cabinet[1]-z,-dx*.48)
        return {x,z,yaw,face:yaw,pitch:-.145,first:true,view:driverView}
      }
    }
  }
  // The line from the locker to the garage runs through two walls.
  // Aim first at the entrance, then down the marked path to Personnel.
  function guide(p) {
    if(!depotPlan.staff(p.x,p.z)) return null
    if(p.z<s+.33 && p.x>=axis+l && p.x<=axis+r) return {x:axis,z:s+.53}
    if(p.x< -19.2 && Math.abs(p.z-18.75)>.39) return {x:Math.max(p.x,axis),z:18.75}
    return {x:depotPlan.left+.6,z:18.75}
  }
  function near(p) {
    return !!p && Math.abs(p.x-axis)<=cabinet[2]/2+.05 && p.z>=11.25 && p.z<=13.35
  }
  function walls(wall) {
    const box=(a,b,c,d)=>wall(axis+a,axis+b,c,d)
    return [box(l,l+.16,n,s),box(r-.16,r,n,s),box(l,r,n,n+.16),
      box(l,-gate,s-.16,s),box(gate,r,s-.16,s),
      ...[cabinet,bench,counter,lockers,...seats,...plants.map(([x,z])=>[x,z,.56,.56])]
        .map(([x,z,w,d])=>box(x-w/2,x+w/2,z-d/2,z+d/2))]
  }
  // Le bras de caméra peut passer dans la baie, mais ni dans la traverse
  // au-dessus de la porte, ni dans l'éclairage quand on regarde vers le sol.
  function clearance(x,z,maxDistance,pitch=0) {
    if(pitch>=0 || x<axis+l-maxDistance || x>axis+r+maxDistance ||
       z<n-maxDistance || z>s+maxDistance) return maxDistance
    const limit=Math.abs(z-s)<=maxDistance+.45?2.36:2.86
    return Math.min(maxDistance,(limit-1.18)/-Math.sin(Math.max(-.95,pitch)))
  }

  function build({root,batch,block,lower,hard,wood,shell,lit,tube,treeShape,texture,coated,groundSheet,letter,line,arrow}) {
    const room=new THREE.Group()
    room.name='Accueil · Vestiaire'
    root.add(room)
    const navy=0x20384a,ink=0x132937,steel=0x48677b,teal=0x10776c,mint=0x4ab498
    const amber=0xffac20,light=0xe6eee9,cream=0xfff3d9,oak=0xd0985c,alloy=0xc4d1cd
    const q=Math.PI/2
    const box=(x,y,z,w,h,d,c,m=shell,yaw=0,roll=0)=>block(room,axis+x,y,z,w,h,d,c,m,yaw,roll)
    const bar=(x,y,z,r,h,c,m=hard,yaw=0,roll=0)=>batch(room,tube,m,c,axis+x,y,z,r,h,r,yaw,0,roll)
    const shadow=(x,z,w,d,a=.9)=>lower(room,axis+x,z,w,d,a,.038)
    function rod(x,y,u,v,z,r,c,m=hard) {
      bar((x+u)/2,(y+v)/2,z,r,Math.hypot(u-x,v-y)+.002,c,m,0,Math.atan2(x-u,v-y))
    }

    // Plaques regroupées sur une seule texture. Les pictogrammes restent
    // visibles de nuit, même lorsque le soleil ne pénètre pas dans le hall.
    const positions=[],uv=[]
    const labels=texture(1024,512,c=>{
      function plaque(x,y,z,w,h,top,height,paint,angle=0) {
        c.save();c.translate(0,top);c.beginPath();c.rect(0,0,1024,height);c.clip();paint();c.restore()
        const dx=w*.5*Math.cos(angle),dz=-w*.5*Math.sin(angle)
        for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]) {
          positions.push(axis+x+a*dx,y+b*h/2,z+a*dz)
          uv.push(.5+.498*a,1-(top+height/2-b*(height/2-2))/512)
        }
      }
      const dark='#142d3e',white='#fffcf0',gold='#ffb220',green='#136f65'
      function hook(x,y,size,tone) {
        c.save();c.translate(x,y);c.scale(size,size)
        c.lineWidth=7;c.strokeStyle=tone;c.lineJoin=c.lineCap='round'
        c.beginPath();c.arc(0,-24,12,Math.PI,2.5*Math.PI)
        c.lineTo(0,-4);c.lineTo(58,26);c.lineTo(-58,26);c.lineTo(0,-4);c.stroke()
        c.restore()
      }
      plaque(0,2.87,15.731,4.26,.55,0,128,()=>{
        c.fillStyle=dark;c.fillRect(0,0,1024,128)
        c.fillStyle=green;c.fillRect(495,0,529,128)
        c.fillStyle=gold;c.fillRect(0,0,13,128)
        letter(c,'ACCUEIL',253,67,81,white,399)
        hook(580,67,1,gold)
        letter(c,'VESTIAIRE',823,67,62,white,331)
      })
      plaque(0,2.402,11.277,2.94,.377,128,128,()=>{
        c.fillStyle=dark;c.fillRect(0,0,1024,128)
        c.fillStyle=gold;c.fillRect(0,0,178,128)
        hook(90,69,1.14,dark)
        letter(c,'VESTIAIRE',510,67,96,white,556)
        c.fillStyle='#618083';c.fillRect(832,25,3,78)
        letter(c,'07',926,67,80,gold,116)
      })
      plaque(2.92,.563,11.258,1.52,.286,256,192,()=>{
        c.fillStyle=green;c.fillRect(0,0,1024,192)
        letter(c,'ACCUEIL',514,103,127,white,870)
      })
      plaque(0,2.83,15.487,1.76,.295,448,64,()=>{
        c.fillStyle=dark;c.fillRect(0,0,1024,64)
        c.scale(1024/384,1)
        letter(c,'GARAGE',223,34,45,white,254)
        arrow(c,54,32,Math.PI,gold,45)
      },Math.PI)
    })
    const signs=new THREE.BufferGeometry()
    signs.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
    signs.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
    signs.computeVertexNormals()
    const plate=new THREE.MeshStandardMaterial({map:labels,roughness:.48,emissiveMap:labels,emissive:0xc2cec9})
    room.add(new THREE.Mesh(signs,plate))

    // Façades vitrées et baie libre de 2,38 m. La coque partage les lots de
    // la cour. La menuiserie intérieure reste groupée dans ce seul pavillon.
    const pane=new THREE.MeshStandardMaterial({color:0x9bd6db,metalness:.1,roughness:.25,transparent:true,
      opacity:.22,depthWrite:false,emissive:0x325263})
    const mid=(l+r)/2,depth=(n+s)/2,jamb=gate+.056
    const west=l+.08,east=r-.08,north=n+.08,south=s-.08
    const sill=.8795,glassBase=.9805,glassTop=2.4275,lintel=2.5125
    // Les cotes vont d'axe à axe. À chaque hauteur, les côtés couvrent le
    // coin entier et les traverses s'arrêtent au nu du profil correspondant.
    function facade(start,end,fixed,count,side=false) {
      function beam(bottom,top,d,color,m=shell) {
        const half=d/2
        const a=side?start-half:start===west?start+half:start
        const b=side?end+half:end===east?end-half:end
        const center=(a+b)/2
        block(root,axis+(side?fixed:center),(bottom+top)/2,side?center:fixed,
          b-a,top-bottom,d,color,m,side?q:0)
      }
      // Les chants du mur clair ne doivent jamais affleurer sous la plinthe
      // ou dans les bandeaux. Chaque finition occupe sa propre hauteur.
      beam(0,.37,.175,navy)
      beam(.37,sill,.16,light)
      beam(sill,glassBase,.184,steel)
      beam(glassBase,glassTop,.035,0xaccada,pane)
      beam(1.199,1.241,.041,cream)
      beam(glassTop,lintel,.184,navy)
      beam(lintel,3.13,.16,light)
      for(let j=1;j<count;j++) {
        const p=start+(end-start)*j/count
        block(root,axis+(side?fixed:p),1.71,side?p:fixed,.067,1.55,.105,navy,shell,side?q:0)
      }
    }
    for(const x of [west,east]) {
      facade(north,south,x,6,true)
      // Un seul montant carré ferme les deux vitrages perpendiculaires.
      for(const z of [north,south]) block(root,axis+x,1.71,z,.105,1.55,.105,navy)
    }
    facade(west,east,north,5)
    facade(west,-jamb,south,2)
    facade(jamb,east,south,2)
    for(const x of [-jamb,jamb]) {
      block(root,axis+x,1.28,s-.08,.112,2.56,.235,navy)
      block(root,axis+x,.56,s+.049,.084,.995,.018,amber)
    }
    block(root,axis,2.83,s-.08,jamb*2,.61,.16,navy)
    block(root,axis,2.51,s+.113,2.86,.11,.67,navy)
    block(root,axis,2.449,s+.24,1.74,.026,.148,light,lit)
    block(root,axis,2.87,15.70,4.36,.61,.05,navy)
    block(root,axis+mid,3.246,depth,r-l+.39,.26,s-n+.39,navy)
    block(root,axis+mid,3.111,depth,r-l+.4,.05,s-n+.4,amber)
    box(mid,3.08,depth,8.05,.05,11.1,cream)
    for(const z of [6.82,9.86,13.43]) {
      box(mid,2.993,z,8.08,.145,.116,navy)
      for(const x of [-2.17,2.17]) box(x,2.902,z,2.92,.048,.155,light,lit)
    }
    groundSheet(axis+l,n,r-l,s-n,.026,c=>{
      c.fillStyle='#a7aaa3';c.fillRect(axis+l,n,r-l,s-n)
      for(let i=0;i<11;i++) for(let j=0;j<14;j++) {
        c.fillStyle=(i+j)%2?'#b8bdb8':'#c3c6bd'
        c.fillRect(axis-.42+i*.84-4.2,n+j*.84,.825,.825)
      }
      c.fillStyle='#273e46';c.fillRect(axis-1.14,14.26,2.28,1.28)
      for(let k=0;k<23;k++) line(c,axis-1.06,14.35+.05*k,axis+1.06,14.35+.05*k,.019,'#60716f')
      for(const i of [-1,1]) {
        line(c,axis+i*1.14,11.4,axis+i*1.14,14.12,.062,'#0e8178')
        for(let j=0;j<3;j++) arrow(c,axis+i*.91,12.55+j*.53,-q,'#0c6c60',.2)
      }
    },512,768,room)
    box(0,.026,s-.073,2*gate,.035,.23,alloy,hard)

    // Deux colonnes fermées et une penderie double ouverte. Les joints,
    // étiquettes, ouïes et loquets sont en volume, sans calques superposés.
    shadow(0,10.66,4.49,2.47)
    box(0,1.31,10.49,3,2.562,.08,navy)
    for(const sign of [-1,1]) {
      box(sign*1.479,1.216,10.85,.042,2.362,.79,teal)
      box(sign*.895,1.181,10.856,.038,2.047,.768,navy)
      box(sign*1.194,1.181,10.861,.55,2.047,.682,ink)
    }
    for(let i=0;i<11;i++) box((i-5)*.159,1.181,10.542,.155,2.047,.034,i%2?oak:0xa27246,wood)
    for(const y of [.205,.674,2.183]) box(0,y,10.862,1.777,.064,.766,oak,wood)
    box(0,2.144,10.963,1.577,.021,.129,cream,lit)
    bar(0,2.032,10.884,.019,1.769,alloy,hard,0,q)
    box(0,.107,10.86,2.94,.16,.783,ink)
    box(0,2.397,10.856,2.976,.39,.721,navy)
    box(0,2.397,11.228,3,.403,.084,navy)
    box(0,2.602,10.85,3.04,.046,.83,amber)
    for(const sign of [-1,1]) {
      const x=sign*1.198
      box(x,1.179,11.223,.555,1.992,.053,teal)
      for(const h of [.31,.378,.446,1.784,1.852,1.92])
        box(x,h,11.256,.349,.029,.016,ink)
      for(const h of [.51,1.82]) box(x+.275*sign,h,11.237,.035,.167,.033,alloy,hard)
      box(x-.173*sign,1.175,11.26,.082,.281,.038,ink)
      box(x-.173*sign,1.18,11.292,.036,.189,.044,amber,hard)
      box(x,2.058,11.256,.197,.09,.024,cream)
      for(let j=0;j<(sign<0?1:2);j++) box(x-.018+j*.036,2.058,11.271,.023,.058,.009,navy)
    }
    // Trame tissée et enduction des bandes réfléchissantes. La géométrie
    // des manches, des corps, des cols et des bandes partage un seul appel.
    const woven=texture(128,128,c=>{
      const image=c.createImageData(128,128)
      for(let y=0;y<128;y++) for(let x=0;x<128;x++) {
        const k=4*(128*y+x),thread=Math.sin((x+y)*Math.PI/2)*.5+Math.cos(y*Math.PI)*.5
        const stripe=x>=64
        image.data[k]=128+(stripe?8:65)*thread
        image.data[k+1]=(stripe?76:199)+29*thread
        image.data[k+2]=stripe?43:0
        image.data[k+3]=255
      }
      c.putImageData(image,0,0)
    },true)
    woven.wrapT=THREE.RepeatWrapping
    const fabric=coated({vertexColors:true,bumpMap:woven,bumpScale:.00085,
      roughness:1,roughnessMap:woven,metalness:1,metalnessMap:woven})
    const vertices=[],colors=[],texels=[],triangles=[]
    // Profils de bas en haut. Les plis suivent les coutures et se resserrent au col.
    function cut(x,z,rows,color,tape=false,fold=.004) {
      const c=new THREE.Color(color),steps=28
      for(const [j,[y,rx,rz,dx=0]] of rows.entries()) {
        const offset=vertices.length/3
        for(let i=0;i<steps;i++) {
          const a=i/steps*Math.PI*2,f=Math.sin(6*a+.3)+.53*Math.cos(9*a)
          const b=.93+f*.045
          vertices.push(axis+x+dx+Math.cos(a)*rx,y,z+Math.sin(a)*(rz+fold*f))
          colors.push(c.r*b,c.g*b,c.b*b)
          texels.push((tape?.75:.25)+Math.cos(a)*.23,y*2.83)
          if(!j) continue
          const k=offset+i,t=offset+(i+1)%steps
          triangles.push(k-steps,k,t-steps,t-steps,k,t)
        }
      }
    }
    function hanger(x,z,spare=false) {
      // Crochet en fil d'acier enroulé sur la tringle.
      const tone=spare?navy:oak,span=spare?.16:.202
      let u=x-.038,v=2.025
      for(let i=1;i<=9;i++) {
        const a=Math.PI-i*Math.PI/6
        const next=x+.038*Math.cos(a),top=2.032+.038*Math.sin(a)
        rod(u,v,next,top,z,.009,steel)
        u=next;v=top
      }
      rod(x,1.997,x,1.926,z,.009,steel)
      for(const sign of [-1,1]) rod(x,1.919,x+span*sign,1.834,z,.014,tone,wood)
      rod(x-span,1.835,x+span,1.835,z,.009,tone,wood)
    }
    function jacket(x,z,i,base,trim) {
      hanger(x,10.884)
      const vest=i===1,zip=vest?ink:light
      cut(x,z,[[.824,.184,.078],[.907,.185,.092],[1.23,.155,.077],[1.495,.177,.09],
        [1.764,.213,.077],[1.817,.202,.069],[1.882,.085,.043],[1.89,.062,.04]],base)
      cut(x,z,[[.826,.185,.079],[.88,.188,.09]],trim)
      for(const sign of [-1,1]) {
        if(!vest) {
          cut(x,z,[[1.04,.044,.048,sign*.205],[1.14,.051,.056,sign*.214],[1.49,.062,.078,sign*.197],
            [1.719,.059,.067,sign*.184],[1.796,.04,.05,sign*.177],[1.82,.017,.03,sign*.168]],base)
          cut(x,z,[[1.043,.045,.051,sign*.205],[1.129,.052,.059,sign*.213]],trim)
          cut(x,z,[[1.287,.061,.071,sign*.206],[1.34,.062,.074,sign*.205]],cream,true)
        }
        rod(x+.059*sign,1.877,x+.097*sign,1.722,z+.094,.015,trim)
        box(x+.085*sign,1.403,z+.093,.104,.108,.019,trim)
        box(x+.085*sign,1.451,z+.106,.107,.023,.011,zip)
        box(x+.086*sign,1.442,z+.115,.011,.011,.008,alloy,hard)
        if(vest) {
          box(x+.12*sign,1.653,z+.086,.042,.334,.015,cream)
          box(x+.119*sign,1.481,z+.096,.049,.015,.013,ink)
        }
      }
      cut(x,z,[[1.783,.085,.068],[1.857,.092,.057],[1.924,.08,.054]],trim)
      cut(x,z,[[1.924,.08,.054],[1.925,.003,.003]],ink,false,0)
      for(const y of (vest?[1.045,1.191]:[1.192]))
        cut(x,z,[[y,.183,.098],[y+.062,.178,.097]],cream,true)
      box(x,1.318,z+.105,.015,.981,.014,zip)
      box(x,1.751,z+.12,.021,.053,.011,alloy,hard)
      box(x,1.823,z+.071,.012,.124,.014,zip)
      box(x-.084,1.592,z+.105,.081,.039,.013,cream)
      for(let j=0;j<3;j++) box(x-.103+j*.021,1.592,z+.114,.013,.024,.009,ink,shell,0,-.24)
    }
    hanger(-.276,10.879,true);hanger(.276,10.879,true)
    jacket(-.552,10.88,0,0x23588c,ink)
    jacket(0,10.934,1,0xe3ed36,navy)
    jacket(.552,10.88,2,0xe05a24,0x83311a)
    for(const sign of [-1,1]) {
      const x=.117*sign
      // Bottines sur l'étagère, semelles épaisses, languettes et laçage.
      box(x,.264,10.91,.191,.056,.345,ink)
      cut(x,10.931,[[.289,.092,.155],[.343,.087,.148],[.397,.081,.132],[.455,.072,.077],
        [.534,.079,.081],[.551,.077,.079],[.555,.003,.003]],0x684934,false,.001)
      cut(x,10.931,[[.509,.083,.086],[.548,.081,.083]],navy,false,.001)
      for(let j=0;j<3;j++) rod(x-.045,.445+j*.023,x+.045,.445+j*.023,11.02,.005,amber)
      for(let j=0;j<3;j++) box(sign*.546,.302+.128*j,10.91,.422-j*.037,.113,.336,[steel,light,teal][j])
    }
    const clothing=new THREE.BufferGeometry()
    for(const [key,data,size] of [['position',vertices,3],['uv',texels,2],['color',colors,3]])
      clothing.setAttribute(key,new THREE.Float32BufferAttribute(data,size))
    clothing.setIndex(triangles);clothing.computeVertexNormals()
    const clothes=new THREE.Mesh(clothing,fabric)
    clothes.name='Vestiaire · vestes, gilet et chaussures'
    clothes.receiveShadow=clothes.castShadow=true
    room.add(clothes)

    // Accueil à droite, banc de change derrière l'îlot, places d'attente.
    const [cx,cz,w,d]=counter
    shadow(cx,cz,2.72,1.47)
    box(cx,.523,cz,w-.06,.956,d-.08,teal)
    for(let i=-9;i<=9;i++) box(cx+.10*i,.524,cz+.404,.048,.96,.029,oak,wood)
    box(cx,.57,cz+.423,1.578,.335,.017,teal)
    box(cx,1.026,cz,w,.074,d,oak,wood)
    box(cx-.27,1.078,cz,.336,.035,.194,steel)
    box(cx-.27,1.176,cz,.08,.225,.043,steel)
    box(cx-.27,1.41,cz,.645,.364,.069,ink)
    box(cx-.27,1.406,cz+.034,.318,.183,.038,navy)
    box(cx-.27,1.41,cz+.056,.078,.037,.008,alloy)
    box(cx-.23,1.079,cz-.24,.458,.026,.153,ink)
    for(let i=0;i<3;i++) box(cx+.55,1.091+i*.049,cz,.374,.043,.272,i===1?cream:steel,shell,i*.128)
    box(0,.468,bench[1],bench[2],.062,bench[3],oak,wood)
    for(const x of [-1,0,1]) box(x,.24,bench[1],.102,.421,.38,navy)
    for(const [x,z] of seats) {
      const sign=Math.sign(x)
      shadow(x,z,1.32,2.78)
      box(x,.41,z,.53,.115,2.156,navy)
      box(x+sign*.25,.744,z,.082,.64,2.156,navy)
      for(const k of [-1,0,1]) {
        box(x-sign*.036,.49,z+k*.715,.573,.117,.686,teal)
        box(x+sign*.181,.802,z+k*.715,.119,.496,.686,mint)
      }
      for(const k of [-1,1]) box(x,.227,z+k*.894,.486,.397,.077,steel)
    }
    for(const [x,z] of plants) {
      shadow(x,z,.92,.92)
      bar(x,.339,z,.244,.608,cream,shell)
      bar(x,.644,z,.26,.103,oak,wood)
      bar(x,.694,z,.222,.021,ink)
      for(let j=0;j<11;j++) {
        const a=j*2.4
        batch(room,treeShape,shell,j%2?0x41865a:0x1e6357,axis+x+.139*Math.sin(a),
          .919+j*.024,z+.139*Math.cos(a),.105,.34,.06,a,.85-.067*j)
      }
    }
    box(lockers[0],1.144,lockers[1],lockers[2],2.198,lockers[3],navy)
    for(let j=0;j<8;j++) {
      const x=.08+.51*(j-3.5)
      box(x,1.147,5.056,.486,2.108,.039,j===3?teal:steel)
      box(x+.157,1.125,5.092,.039,.213,.066,alloy,hard)
      box(x,1.94,5.081,.167,.064,.014,cream)
      for(let k=0;k<4;k++) box(x,1.826-.057*k,5.082,.302,.026,.013,navy)
    }
    return room
  }
  return {arrival,guide,near,walls,clearance,build}
})()
