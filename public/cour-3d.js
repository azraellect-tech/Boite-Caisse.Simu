// 17.7 · Le site est dessiné dans le repère du dépôt, en mètres. Les feux,
// les camions et les colis mobiles sont pilotés par la simulation.
const courVisuel=(()=>{
  const lights=[[20,-19.5],[22.1,-34],[46.1,-34.85],[75.58,-34],[101.05,-29.4],
    [75,-6.2],[31,-5.7],[61,-5.7],[83,-61.1],[37,-61],[21,-73],[101,-73]]
  const parkingLights=[[-48.36,9.5],[-31,2.64],[-36,26.36],[-19.42,26.36]]
  const pi=Math.PI,q=pi/2
  const navy=0x203e52,edge=0x38596b,metal=0xa7bbc2,ivory=0xeaf0e9,amber=0xffb522,teal=0x07977d
  const ink='#193447',mint='#0a7567',gold='#ffc23c',white='#ffffed',lilac='#77559b'
  const lamps={value:0},wet={value:0},time={value:0},pools={value:null}
  const nightSky=new THREE.Color(0x233d61),daySky=new THREE.Color(0xbddbe6),rainSky=new THREE.Color(0x90a7ba)
  // Le type de brouillard fait partie de la clé de programme de Three.js.
  // À l'intérieur, placer la brume au-delà du plan lointain de toutes les vues.
  const haze=new THREE.Fog(0xbadce9,300,410)
  let root,high,lids,horizon,rain,originalSky,changedSun=false,glow,panel,street
  let seed=17707
  function random() {return (seed=(1664525*seed+1013904223)>>>0)/4294967296}
  function texture(w,h,paint,raw=false) {
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    paint(canvas.getContext('2d'),w,h)
    const map=new THREE.CanvasTexture(canvas)
    if(!raw) map.colorSpace=THREE.SRGBColorSpace
    map.anisotropy=Math.min(6,renderer.capabilities.getMaxAnisotropy())
    return map
  }
  function noise(n) {
    const t=texture(n,n,(c,w,h)=>{
      const image=c.createImageData(w,h)
      for(let i=0;i<image.data.length;i+=4) {
        const g=142+109*random()
        image.data[i]=image.data[i+1]=image.data[i+2]=g
        image.data[i+3]=255
      }
      c.putImageData(image,0,0)
      for(let i=0;i<n*4;i++) {
        c.fillStyle=i%2?'#40453638':'#ffffff21'
        c.fillRect(random()*n,random()*n,random()*2,random()*2)
      }
    },true)
    t.wrapS=t.wrapT=THREE.RepeatWrapping
    return t
  }
  // Une carte d'éclairement fixe évite de calculer seize sources dynamiques
  // pour chaque fragment. Le canal vert décrit les volumes couverts.
  function illumination() {
    return texture(1024,1024,c=>{
      c.fillStyle='black';c.fillRect(0,0,1024,1024)
      c.scale(6,6);c.translate(55,120)
      c.globalCompositeOperation='lighter'
      function light(x,z,r,intensity) {
        const g=c.createRadialGradient(x,z,0,x,z,r)
        for(const [k,s] of [[0,1],[.35,.76],[.71,.23],[1,0]]) g.addColorStop(k,'rgba(255,0,0,'+s*intensity+')')
        c.fillStyle=g;c.fillRect(x-r,z-r,r*2,r*2)
      }
      for(const [x,z] of [...lights,...parkingLights]) light(x,z,12.2,.96)
      for(const [x,z] of [[17.4,-12.6],[77.6,-12.6],[60.5,-39],[60.5,-28],[34.5,-23.9],
        [-24.3,15.7],[-12.4,18.75]]) light(x,z,9.5,.9)
      c.fillStyle='#00ff00'
      c.fillRect(78,-28,24,22)
      for(const x of [27.5,34.5,41.5]) c.fillRect(x-1.22,-23.61-(x>40?6.06:12.19),2.44,x>40?6.06:12.19)
      for(const x of [82,90,98]) for(const z of [-10,-17,-24]) light(x,z,9,.78)
    },true)
  }
  // L'éclat des candélabres se déplace avec l'observateur. Les zones abritées
  // gardent une rugosité sèche, sauf les premiers centimètres du seuil.
  function coated(options,ground=false) {
    const mat=new THREE.MeshStandardMaterial(options)
    mat.customProgramCacheKey=()=>ground?'cour-sol-177':'cour-177'
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{courLamps:lamps,courWet:wet,courLight:pools,courTime:time})
      shader.vertexShader='varying vec3 courPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 sitePoint=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          sitePoint=instanceMatrix*sitePoint;
        #endif
        courPos=(modelMatrix*sitePoint).xyz;
      `)
      shader.fragmentShader=`
        uniform float courLamps,courWet,courTime;
        uniform sampler2D courLight;
        varying vec3 courPos;
        vec2 siteUV(vec2 p){return vec2(0.,1.)+(p+vec2(55.,120.))*vec2(6.,-6.)/1024.;}
      `+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        vec2 pool=texture2D(courLight,siteUV(courPos.xz)).rg;
        float water=courWet*(1.-pool.g);
        ${ground?'roughnessFactor=mix(roughnessFactor,0.22,water);':''}
      `).replace('#include <opaque_fragment>',`
        outgoingLight+=diffuseColor.rgb*(courLamps*pool.r*vec3(1.05,.86,.54)+pool.g*.24);
        ${ground?`
          vec3 ray=normalize(courPos-cameraPosition);
          vec2 ripple=vec2(sin(courPos.x*17.+courTime*3.),sin(courPos.z*41.-courTime*6.));
          vec2 lampPos=courPos.xz+ray.xz*6.4/max(.12,-ray.y)+ripple*.30;
          float reflection=texture2D(courLight,siteUV(lampPos)).r;
          float rim=pow(1.-clamp(-ray.y,0.,1.),2.);
          outgoingLight*=1.-water*.32;
          outgoingLight+=water*rim*(.075*vec3(.68,.87,1.)+courLamps*pow(reflection,5.)*vec3(.28,.22,.115));
        `:''}
        #include <opaque_fragment>
      `)
    }
    return mat
  }

  // Les éléments d'une même finition partagent une géométrie et un appel.
  // Les groupes en hauteur peuvent être coupés sans masquer les seuils.
  let grain,shell,hard,wood,leaf,glass,wire,lit,shade,tube,treeShape,quad,canopy
  const batches=new Map(),tmp=new THREE.Object3D()
  // Les deux rétros de 240 × 156 px réemploient les mêmes matrices et
  // finitions. Réduire les facettes sans découper les lots du site.
  const rearShapes=[]
  function rearDetail(simple) {
    for(const shape of rearShapes) shape.mesh.geometry=simple?shape.low:shape.full
  }
  function batch(parent,model,m,c,x,y,z,w,h,d,yaw=0,pitch=0,roll=0) {
    const key=parent.id+'-'+model.id+'-'+m.id
    if(!batches.has(key)) batches.set(key,{parent,model,m,parts:[]})
    tmp.position.set(x,y,z)
    tmp.scale.set(w,h,d)
    tmp.rotation.set(pitch,yaw,roll,'YXZ')
    tmp.updateMatrix()
    batches.get(key).parts.push([tmp.matrix.clone(),new THREE.Color(c)])
  }
  function block(g,x,y,z,w,h,d,c,m=shell,yaw=0,roll=0) {
    batch(g,cube,m,c,x,y,z,w,h,d,yaw,0,roll)
  }
  function post(g,x,y,z,r,h,c,m=hard) {
    batch(g,tube,m,c,x,y,z,r,h,r)
  }
  function lower(g,x,z,w,d,opacity=.55,y=.021) {
    batch(g,quad,shade,new THREE.Color().setScalar(opacity),x,y,z,w,d,1,0,-q)
  }
  // Les grands lots couvrent tout le site. Une sphère commune intersecte
  // même un gyrophare tourné vers un mur, sans aucune instance dans sa vue.
  // Grouper les instances opaques une fois au chargement, en commençant
  // par le dépôt. Chaque passe peut alors raccourcir la fin du lot sans
  // changer les tampons, ni multiplier les appels ou les géométries.
  const clip=new THREE.Matrix4(),frustum=new THREE.Frustum()
  function spatialBatch(mesh,parts,low) {
    const shape=mesh.geometry
    if(mesh.material.transparent || parts.length<48) return
    if(!shape.boundingBox) shape.computeBoundingBox()
    const box=shape.boundingBox.clone(),temp=new THREE.Box3()
    if(low) {
      if(!low.boundingBox) low.computeBoundingBox()
      box.union(low.boundingBox)
    }
    const cells=new Map()
    for(const part of parts) {
      const e=part[0].elements
      const i=Math.floor(e[12]/16),j=Math.floor(e[14]/16)
      const id=i+'/'+j
      if(!cells.has(id)) cells.set(id,{bounds:new THREE.Box3(),items:[],rank:(i+.5)**2+(j+1.25)**2})
      const cell=cells.get(id)
      cell.bounds.union(temp.copy(box).applyMatrix4(part[0]))
      cell.items.push(part)
    }
    const regions=[]
    let end=0
    for(const cell of [...cells.values()].sort((a,b)=>a.rank-b.rank)) {
      for(const part of cell.items) parts[end++]=part
      regions.push({bounds:cell.bounds.expandByScalar(.02),end})
    }
    function select(view) {
      clip.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse).multiply(mesh.matrixWorld)
      frustum.setFromProjectionMatrix(clip)
      for(let i=regions.length-1;i>=0;i--) {
        const region=regions[i]
        if(frustum.intersectsBox(region.bounds)) {
          mesh.count=region.end
          return
        }
      }
      mesh.count=0
    }
    mesh.onBeforeRender=(renderer,scene,view)=>select(view)
    mesh.onBeforeShadow=(renderer,object,view,shadowView)=>select(shadowView)
    mesh.onAfterRender=mesh.onAfterShadow=()=>{mesh.count=end}
  }
  function finishBatches() {
    const crown=new THREE.IcosahedronGeometry(1,0)
    const pole=new THREE.CylinderGeometry(1,1,1,5)
    const trunk=new THREE.CylinderGeometry(1,1,1,5,1,true)
    for(const {parent,model,m,parts} of batches.values()) {
      const obj=new THREE.InstancedMesh(model,m,parts.length)
      const low=model===treeShape?crown:model===tube?(m===wood?trunk:pole):null
      spatialBatch(obj,parts,low)
      for(let i=0;i<parts.length;i++) {
        obj.setMatrixAt(i,parts[i][0])
        obj.setColorAt(i,parts[i][1])
      }
      obj.castShadow=parent!==horizon && [hard,shell,wood,leaf].includes(m)
      obj.receiveShadow=!m.transparent
      obj.name='Cour · '+parent.name+' / '+parts.length
      if(low) {
        obj.computeBoundingSphere()
        rearShapes.push({mesh:obj,full:model,low})
      }
      if(m===glow) street=obj
      parent.add(obj)
    }
    batches.clear()
  }
  // Atlas unique de panneaux. Les plaques se lisent depuis les ouvertures.
  let atlas,brush,index=0
  const signs=new Map()
  function signAt(g,text,x,y,z,w,h,yaw=0,color=white,bg=ink) {
    if(!signs.has(g)) signs.set(g,{pos:[],uv:[]})
    const {pos,uv}=signs.get(g)
    const a=384*(index%4),b=112*Math.floor(index/4)
    index++
    brush.fillStyle=bg;brush.fillRect(a,b,384,112)
    brush.fillStyle=color;brush.fillRect(a+5,b+6,10,100)
    brush.fillRect(a+369,b+6,10,100)
    letter(brush,text,a+192,b+58,74,color,330)
    const cx=Math.cos(yaw)*w/2,sz=Math.sin(yaw)*w/2
    for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]) {
      pos.push(x+s*cx,y+t*h/2,z-s*sz)
      uv.push((a+192+s*190)/1536,1-(b+56-t*54)/1536)
    }
  }
  function finishSigns() {
    const m=new THREE.MeshStandardMaterial({map:atlas,roughness:.65,emissiveMap:atlas,emissive:0x9ca39c})
    for(const [g,{pos,uv}] of signs) {
      const geo=new THREE.BufferGeometry()
      geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
      geo.computeVertexNormals()
      g.add(new THREE.Mesh(geo,m))
    }
    signs.clear()
  }
  function letter(c,text,x,z,size,color,width,yaw=0) {
    c.save();c.translate(x,z);c.rotate(yaw)
    c.font='900 '+size+'px sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle=color;c.fillText(text,0,0,width);c.restore()
  }
  function plane(x,z,w,d,y,m,g=root) {
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,d),m)
    mesh.position.set(x,y,z)
    mesh.rotation.x=-q
    mesh.receiveShadow=true
    g.add(mesh)
    return mesh
  }
  function groundSheet(x,z,w,d,y,draw,px=2048,py=1024,g=root) {
    const mark=texture(px,py,(c,a,b)=>{
      c.scale(a/w,b/d)
      c.translate(-x,-z)
      draw(c)
    })
    const relief=grain.clone()
    relief.repeat.set(w/5,d/5)
    relief.needsUpdate=true
    plane(x+w/2,z+d/2,w,d,y,coated({map:mark,bumpMap:relief,bumpScale:.011,
      roughnessMap:relief,roughness:.96,metalness:.035},true),g)
  }
  function line(c,x,z,u,v,width,color,dash=[]) {
    c.beginPath();c.moveTo(x,z);c.lineTo(u,v)
    c.lineWidth=width;c.strokeStyle=color;c.setLineDash(dash);c.stroke();c.setLineDash([])
  }
  function border(c,x,z,w,d,color,dash=[]) {
    c.strokeStyle=color;c.lineWidth=.084;c.setLineDash(dash)
    c.strokeRect(x,z,w,d);c.setLineDash([])
  }
  function arrow(c,x,z,a,color,size=1) {
    c.save();c.translate(x,z);c.rotate(a);c.scale(size,size)
    c.beginPath();c.moveTo(.83,0);c.lineTo(.11,-.44);c.lineTo(.11,-.127)
    c.lineTo(-.85,-.127);c.lineTo(-.85,.127);c.lineTo(.11,.127);c.lineTo(.11,.44)
    c.closePath();c.fillStyle=color;c.fill();c.restore()
  }
  function paved(c,x,z,w,d,step=5) {
    c.save();c.beginPath();c.rect(x,z,w,d);c.clip()
    c.fillStyle='#a5adb0';c.fillRect(x,z,w,d)
    for(let i=x;i<x+w;i+=step) for(let j=z;j<z+d;j+=step) {
      c.fillStyle=random()>.5?'#ffffff0d':'#2833390b'
      c.fillRect(i,j,step,step)
      c.strokeStyle='#47576278';c.lineWidth=.036;c.strokeRect(i,j,step,step)
    }
    // Grain local du béton et des granulats.
    for(let i=0;i<19000;i++) {
      c.fillStyle=i%2?'#343b4233':'#ffffff36'
      c.fillRect(x+random()*w,z+random()*d,.036,.034)
    }
    c.restore()
  }

  function paintCourt(c) {
    paved(c,17.15,-37,84.85,33.7)
    // Voies des engins et passage protégé des caristes, de seuil à seuil.
    c.fillStyle='#129b8580';c.fillRect(17.15,-15.8,60.85,4.7)
    c.fillStyle='#7f5daeab';c.fillRect(17.15,-11.1,60.85,1.7)
    for(const z of [-15.8,-11.1,-9.4]) line(c,17.15,z,78,z,.10,white)
    line(c,17.15,-13.45,78,-13.45,.107,white,[1.15,.61])
    for(const x of [22.9,37,55,71.5]) {
      arrow(c,x,-14.57,0,white)
      arrow(c,x,-12.3,pi,white)
    }
    for(const x of [17.6,77.46]) for(let i=0;i<6;i++) line(c,x-.28,-10.9+.25*i,x+.28,-10.9+.25*i,.111,white)
    for(const x of [23,45,68]) {
      c.fillStyle=white;c.beginPath();c.arc(x+.43,-10.27,.13,0,pi*2);c.fill()
      for(const [a,b,u,v] of [[.23,0,-.08,0],[.2,0,0,.26],[.2,0,0,-.26],[-.06,0,-.47,.16],[-.06,0,-.47,-.16]])
        line(c,x+a,-10.27+b,x+u,-10.27+v,.113,white)
    }
    // Drain grillagé, posé avant la glissière.
    line(c,17.15,-4.24,102,-4.24,.25,'#4e6066')
    line(c,17.15,-4.24,102,-4.24,.168,'#9dacb1',[.047,.07])
    line(c,17.15,-3.73,102,-3.73,.11,gold)
    letter(c,'E03   •   DÉNIVELÉ',46,-5.7,.67,ink,9)
    for(const [i,x] of [27.5,34.5,41.5].entries()) {
      c.fillStyle='#31485636';c.fillRect(x-2.7,-36,5.4,12.75)
      border(c,x-2.7,-36,5.4,12.75,white,[.42,.25])
      c.fillStyle=ink;c.fillRect(x-1.17,-22.72,2.34,1.06)
      letter(c,'C0'+(i+1),x,-22.15,.82,white,2)
      line(c,x-1.1,-23.42,x+1.1,-23.42,.16,gold)
    }
    letter(c,'CONTENEURS',34.5,-19.35,1.07,ink,10)
    // L1 peut recevoir des chargements actifs. Ces cases restent vides.
    c.fillStyle='#f0ab3977';c.fillRect(48,-37,25,14.45)
    border(c,48,-36.92,25,14.37,gold,[.7,.24])
    for(let i=48;i<71;i+=.92) line(c,i,-34.8,i+1.86,-36.95,.38,'#faca595e')
    c.fillStyle=ink;c.fillRect(56.2,-32.58,8.6,1.8)
    letter(c,'L1  /  RIDEAU',60.5,-31.63,1.14,gold,7.8)
    letter(c,'CHARGEMENT LATÉRAL',60.5,-29.4,.74,ink,11)
    for(let i=0;i<4;i++) border(c,66.2+1.58*i,-25.13,1.53,1.54,white)
    c.fillStyle='#667f9180';c.fillRect(76.5,-36.2,24,6.8)
    border(c,76.5,-36.2,24,6.8,white)
    letter(c,'STOCK',89.92,-32.8,.87,white,5.44)
    arrow(c,60.5,-19.3,-q,ink,1.25)
    letter(c,'L1',60.5,-17.9,.68,ink,1.3)
    // Halle de transfert. Les portées sont matérialisées à l'échelle.
    paved(c,78,-28,24,22,4)
    for(let i=0;i<5;i++) {
      const x=80.5+i*3.82
      c.fillStyle='#2c6286';c.fillRect(x,-27.1,3.72,2.28)
      border(c,x,-27.1,3.72,2.28,white)
      letter(c,'T0'+(i+1),x+1.86,-26,.71,white,2.85)
    }
    for(let i=0;i<4;i++) {
      c.fillStyle='#ffae3c57';c.fillRect(98.8,-22.95+i*2.65,2.43,2.55)
      border(c,98.8,-22.95+i*2.65,2.43,2.55,gold)
    }
    c.beginPath();c.arc(89,-15.8,8,0,pi*2);c.lineWidth=.117
    c.strokeStyle=white;c.setLineDash([.54,.34]);c.stroke();c.setLineDash([])
    letter(c,'HALL  02',89,-19.8,1.45,ink,9.3)
    letter(c,'TRANSFERTS',89,-18.48,.78,ink,8)
    letter(c,'Ø 16 m',89,-9.3,.77,mint,4.5)
    for(const z of [-12.3,-14.57]) arrow(c,81,z,z<-13?0:pi,mint,1.38)
  }
  function paintRoad(c) {
    c.fillStyle='#81956a';c.fillRect(17.15,-86,84.85,49)
    const lane=(z,w,color)=>{
      c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(95,-86)
      c.lineTo(95,z-15);c.arc(80,z-15,15,0,q);c.lineTo(42,z)
      c.arc(42,z-15,15,q,pi);c.lineTo(27,-86);c.stroke()
    }
    for(const z of [-42,-53]) lane(z,10.3,ink)
    for(const z of [-42,-53]) lane(z,10,'#495d67')
    for(let i=0;i<55000;i++) {
      c.fillStyle=i%2?'#ffffff17':'#0000001f'
      c.fillRect(17+random()*85,-86+random()*49,.043,.039)
    }
    for(const z of [-42,-53]) {
      line(c,42,z-4.45,80,z-4.45,.11,white)
      c.setLineDash([1.1,.65]);lane(z,.165,gold);c.setLineDash([])
      for(const x of [44.8,76.1]) arrow(c,x,z,pi,gold,1.46)
      for(const s of [-1,1]) arrow(c,(s>0?80:42)+s*15/Math.SQRT2,z-15+15/Math.SQRT2,q+s*pi/4,gold,1.52)
    }
    line(c,42,-48.55,80,-48.55,.105,white)
    for(const x of [27,95]) {
      for(const s of [-1,1]) line(c,x+4.6*s,-86,x+4.6*s,-69,.112,white)
      for(const z of [-82,-73,-59.6]) arrow(c,x,z,x===27?-q:q,gold,1.74)
    }
    for(const x of [49.3,70.7]) {
      line(c,x,-43.82,x,-40.04,.21,gold)
      line(c,x,-40.04,x+(x>60?-.78:.78),-40.04,.21,gold)
    }
    letter(c,'CONTOURNEMENT',60.7,-55.53,1.16,white,14)
    letter(c,'ARRÊT L1',60.7,-45.14,1.16,white,9)
    line(c,91,-70.55,99,-70.55,.32,white)
    letter(c,'STOP',95,-72,1.3,white,5,pi)
  }
  function booth(x,z,w,d,name) {
    block(root,x,1.6,z,w,3.2,d,ivory)
    block(root,x,.39,z,w+.02,.78,d+.02,edge)
    block(root,x,1.92,z,w+.084,1.31,d+.084,0x446478,glass)
    block(root,x,3.23,z,w+.4,.29,d+.4,navy)
    block(root,x,3.08,z,w+.42,.052,d+.42,amber)
    for(const s of [-1,1]) {
      for(let j=0;j<=4;j++) block(root,x-w/2+w*j/4,1.9,z+s*d/2,.095,1.4,.12,navy)
      for(let j=0;j<=3;j++) block(root,x+s*w/2,1.9,z-d/2+d*j/3,.12,1.4,.1,navy)
    }
    block(root,x,.97,z+d/2+.065,1.42,1.94,.09,navy)
    block(root,x,1.43,z+d/2+.116,1.23,.89,.02,0x94c9d6,glass)
    block(root,x,.12,z+d/2+.116,1.26,.165,.02,edge,hard)
    block(root,x+.49,.915,z+d/2+.15,.036,.35,.064,metal,hard)
    block(root,x,2.44,z+d/2+.32,3.2,.09,.65,navy)
    block(root,x,2.38,z+d/2+.42,1.47,.04,.16,ivory,lit)
    for(const a of [-1,1]) {
      block(root,x+a*(w/2-.07),1.54,z+d/2+.04,.126,3.08,.085,edge)
      block(root,x+a*w/2,1.2,z,.2,.08,d,metal,hard)
    }
    block(root,x-1.11,1.37,z+d/2+.093,.52,.73,.027,ivory)
    for(let i=0;i<4;i++) block(root,x-1.11,1.58-i*.12,z+d/2+.117,.37,i?.023:.076,.015,i?navy:teal)
    signAt(root,name,x,2.80,z+d/2+.065,2.8,.48)
  }
  function roads() {
    groundSheet(17.15,-86,84.85,49,.004,paintRoad)
    groundSheet(17.15,-37,84.85,33.7,.004,paintCourt)
    booth(84.025,-71.825,7.85,5.75,'CONTRÔLE')
    for(const x of [27,95]) {
      block(root,x,-.094,-96,10,.19,20,0x475964)
      for(const side of [-1,1]) {
        block(root,x+side*5,1.18,-85,.64,2.36,1.42,navy)
        block(root,x+side*5,1.96,-85,.67,.28,1.46,amber)
        block(root,x+side*5.25,2.85,-96,.5,5.7,20.15,0x69808a)
      }
      block(high,x,5.88,-96,11,.54,20.1,navy)
      block(high,x,6.42,-86,11,.93,.6,edge)
      signAt(high,x===95?'ENTRÉE':'SORTIE',x,6.42,-85.688,4.2,.88)
    }
    // Docks E03/E04 : conserver la géométrie des 34 premiers mètres.
    for(const s of [-1,1]) {
      const start=s*(sideWall+34),end=s<0?-54:106,z=s<0?-12.6:0
      block(root,(start+end)/2,-1.03,z,Math.abs(end-start),.18,6.6,0x354854)
      const len=Math.abs(end)-sideWall
      for(const side of [-1,1]) {
        block(root,s*(sideWall+len/2),-.48,z+3.38*side,len,.96,.16,edge)
        for(let i=0;i<len-1.2;i+=1.67) block(root,s*(sideWall+i+.6),-.93,z+side*2,1.2,.01,.095,amber)
      }
    }
    const span=102-sideWall
    block(root,sideWall+span/2,.18,-3.3,span,.36,.38,navy)
    block(root,sideWall+span/2,.72,-3.3,span,.31,.16,metal,hard)
    for(let i=0;i<42;i++) {
      const x=17.88+i*2
      block(root,x,.58,-3.3,.114,.92,.123,edge,hard)
      block(root,x,.71,-3.392,1,.25,.03,i%2?navy:amber)
      if(i%4===0) block(root,x,.912,-3.37,.19,.09,.11,0xf7b064,lit)
    }
    for(const x of [27,50,73]) signAt(root,'E03  ·  VOIE BASSE',x,.69,-3.43,2.51,.45,pi,gold)
    for(const [x,z] of [...lights,...parkingLights]) {
      post(root,x,.21,z,.28,.42,0x8d9599)
      post(root,x,3.73,z,.087,7.4,navy)
      post(root,x,.82,z,.142,1.02,amber)
      for(let i=0;i<3;i++) post(root,x,.5+i*.32,z,.145,.16,navy)
      block(root,x,7.34,z,2.4,.12,.17,edge,hard)
      for(const s of [-1,1]) {
        block(root,x+s*1.03,7.35,z,.76,.19,.55,navy)
        block(root,x+s*1.03,7.24,z,.68,.05,.51,0xfff1cb,lit)
        for(const a of [0,q]) batch(root,quad,glow,0xffdc93,x+s*1.03,7.22,z,3.9,3.9,1,a)
      }
    }
  }

  function hallTwo() {
    // Coupes basses fixes et bardage haut indépendant de la caméra générale.
    function wall(x,z,w,d) {
      block(root,x,.25,z,w,.5,d,edge)
      block(root,x,.53,z,w+.012,.066,d+.012,amber)
      block(high,x,2.875,z,w,4.62,d,0xb7c9cc)
      block(high,x,5.92,z,w,1.47,d,0x6da6bd,glass)
      block(high,x,6.99,z,w,.68,d,edge)
      for(const h of [5.18,6.65]) block(high,x,h,z,w+.038,.082,d+.038,navy)
      const span=Math.max(w,d)
      for(let i=0;i<span-.1;i+=.42) {
        const offset=i+.05-span/2
        block(high,x+(w>d?offset:0),2.85,z+(w<d?offset:0),w>d?.036:.23,4.5,w>d?.23:.036,0x94a9b0)
      }
      const posts=Math.ceil(span/4.2)
      for(let i=0;i<=posts;i++) {
        const offset=(i/posts-.5)*(span-.16)
        block(high,x+(w>d?offset:0),3.7,z+(w<d?offset:0),.19,7.19,.25,navy)
      }
    }
    wall(90,-28,24,.20)
    wall(90,-6,24,.20)
    wall(102,-17,.2,22)
    wall(78,-21.9,.2,12.2)
    wall(78,-7.7,.2,3.4)
    block(high,90,7.43,-17,24.55,.22,22.58,0xb5c4c6)
    block(high,78,5.91,-12.6,.24,2.82,6.4,edge)
    block(high,78,4.67,-12.6,.49,.34,6.4,navy)
    for(const s of [-1,1]) {
      const z=-12.6+3.33*s
      block(high,78,2.49,z,.41,4.98,.26,navy)
      block(root,78,.75,z,.5,1.50,.26,amber)
      for(let i=0;i<5;i++) block(root,78,.07+i*.285,z,.51,.144,.27,navy)
      block(high,78+s*.2,5.67,-12.6,.15,1.17,6.75,navy)
      signAt(high,'HALL  02',78+s*.284,5.68,-12.6,5.87,1.02,s*q,'#7bfff0')
      block(high,78+.26*s,4.89,-12.6,.23,.115,3.96,ivory,lit)
      for(const offset of [-2.64,2.64]) block(high,78+.26*s,4.88,-12.6+offset,.23,.13,.43,0x53ffbc,lit)
    }
    signAt(high,'TRANSFERTS',101.837,4.11,-16,6.34,1.06,-q)
    for(let i=0;i<5;i++) {
      const x=82.36+i*3.82
      block(high,x,2.52,-27.85,3.2,.92,.16,navy)
      signAt(high,'T0'+(i+1),x,2.55,-27.76,2.91,.73,0,'#83f5da')
    }
    for(const z of [-26,-20,-14,-8]) {
      block(high,90,7.01,z,23.8,.4,.19,navy)
      for(const x of [82,90,98]) {
        block(high,x,6.71,z,3.92,.17,.48,0x6d8294,hard)
        block(high,x,6.59,z,3.72,.09,.43,0xfff8e5,lit)
      }
    }
    for(const x of [80,87,94,100]) block(high,x,6.82,-17,.14,.15,21.8,0xbd5040)
  }
  function container(i,x) {
    const color=[0x2878a0,0xbb5530,0x338572][i]
    const rib=[0x256688,0x9e4727,0x286a5c][i]
    const length=i===2?6.06:12.19,z=-23.61-length/2,rear=-23.61-length
    const id='C0'+(i+1)
    // Plancher affleurant et seuil biseauté figuré par la tôle d'entrée.
    const n=i===2?4:8,step=length/n
    for(let row=0;row<n;row++) for(let j=0;j<6;j++) {
      block(root,x+(j-2.5)*.405,.012,rear+(row+.5)*step,.405,.012,step,
        (row+j)%3===0?0xab855d:0xa27b55,wood)
    }
    block(root,x,.019,-23.68,2.33,.012,.17,metal,hard)
    block(lids,x,2.821,z,2.44,.102,length,color)
    block(root,x,1.414,rear+.04,2.44,2.79,.08,color)
    block(lids,x,2.747,-23.65,2.44,.154,.096,rib)
    signAt(root,id+'   /   '+(i===2?'20′':'40′'),x,1.75,rear+.093,1.73,.41)
    signAt(lids,id,x,2.743,-23.59,.66,.142)
    for(const s of [-1,1]) {
      const a=x+s*1.18,wall=s<0?root:high
      block(root,a,.146,z,.08,.28,length,rib)
      block(wall,a,1.51,z,.06,2.6,length,color)
      block(wall,a,2.78,z,.087,.16,length,rib)
      for(let j=.24;j<length-.1;j+=.31) block(wall,a,1.45,-23.61-j,.084,2.47,.102,rib)
      for(const p of [rear+.053,-23.649]) {
        block(wall,a,1.49,p,.08,2.72,.101,rib)
        for(const y of [.114,2.785]) block(wall,a,y,p,.098,.159,.112,metal,hard)
      }
      signAt(wall,'QUAI  07',a+s*.05,1.65,z,3.71,.89,s*q,white,
        ['#256688','#9e4727','#286a5c'][i])
      // Les vantaux sont retournés le long de la façade. Les axes et
      // tringles suivent la même rotation que le rectangle de collision.
      const yaw=-s*Math.atan2(.34,1.16)
      const door=(dx,y,dz,w,h,d,c,g=root,m=shell)=>{
        block(g,x+s*1.80+dx*Math.cos(yaw)+dz*Math.sin(yaw),y,
          -23.44-dx*Math.sin(yaw)+dz*Math.cos(yaw),w,h,d,c,m,yaw)
      }
      door(0,.15,0,1.21,.27,.09,rib,root)
      door(0,1.51,0,1.21,2.45,.065,color)
      for(let j=0;j<4;j++) door(0,.46+.565*j,.036,1.02,.105,.021,rib)
      for(const dx of [-.38,.38]) {
        door(dx,1.403,.085,.034,2.57,.034,metal,root,hard)
        for(const y of [.36,1.30,2.43]) door(dx,y,.079,.095,.105,.058,edge)
        door(dx+s*.107,.9,.13,.25,.041,.045,metal,root,hard)
      }
      for(const y of [.5,1.28,2.1]) post(root,x+s*1.216,y,-23.586,.039,.266,metal)
      signAt(root,id,x+s*1.80,1.905,-23.381,.67,.242,yaw,white)
      door(0,2.52,.04,.32,.11,.015,amber)
      lower(root,a,z,.75,length*1.1)
    }
    lower(root,x,rear,3.6,1.34)
  }
  function outdoorStock() {
    // Le stock fixe est indépendant des cases de mission du poste L1.
    for(let j=0;j<6;j++) for(const x of [78.86,82.06,85.26]) {
      const z=-35.295+j*.88
      lower(root,x,z,3.49,1.21)
      for(const u of [-.87,.87]) block(root,x+u,.08,z,.19,.16,.61,0xaf8655,wood)
      for(let k=0;k<4;k++) {
        const y=.29+k*.27
        for(const dy of [-.104,.104]) block(root,x,y+dy,z,2.52,.047,.61,metal,hard)
        block(root,x,y,z,2.52,.184,.078,0x617788,hard)
      }
      for(const s of [-1,1]) block(root,x+s*.73,.694,z,.084,1.088,.635,navy)
    }
    for(let i=0;i<4;i++) for(let j=0;j<2;j++) {
      const x=94.19+1.55*i,z=-34.305+1.8*j
      lower(root,x,z,2.15,2.16)
      block(root,x,.812,z,1.32,1.34,1.43,0xd1a370,wood)
      for(const s of [-1,1]) {
        block(root,x+s*.53,.09,z,.21,.18,1.49,0x8c5e40,wood)
        for(const y of [.235,1.38]) block(root,x,y,z+s*.726,1.38,.154,.04,0x976541,wood)
        block(root,x+s*.433,.845,z,.043,1.416,1.5,edge)
        block(root,x,.802,z+s*.733,.388,.246,.017,ivory)
        for(let l=0;l<3;l++) block(root,x,.86-.043*l,z+s*.746,.275-.033*l,.018,.009,navy)
      }
    }
  }

  function fence(x,z,u,v) {
    const length=Math.hypot(u-x,v-z)
    const n=Math.ceil(length/3.6),a=Math.atan2(z-v,u-x)
    for(let i=0;i<=n;i++) block(root,x+(u-x)*i/n,1.23,z+(v-z)*i/n,.091,2.46,.091,navy)
    for(const y of [.145,2.30]) block(root,(x+u)/2,y,(z+v)/2,length,.063,.078,edge,shell,a)
    for(let i=0;i<n;i++) batch(root,quad,wire,0x668279,x+(u-x)*(i+.5)/n,1.22,
      z+(v-z)*(i+.5)/n,length/n,2.14,1,a)
  }
  function tree(x,z,r,g=root) {
    const h=(2.7+random()*.9)*r
    const tone=[0x3e7444,0x668e43,0x3b755d,0x619956,0x437a66][Math.floor(random()*5)]
    post(g,x,.4*h,z,.112*r,.8*h,0x6c513f,wood)
    for(let i=0;i<3;i++) {
      const a=i*2.08+random()
      const t=new THREE.Color(tone).multiplyScalar(1-.12*i)
      batch(g,treeShape,leaf,t,x+.4*r*Math.cos(a),h*(1-.12*i),z+.34*r*Math.sin(a),
        .86*r,(1.06+.34*random())*r,.76*r,a,.2*i)
    }
    if(g===root) lower(g,x,z,4*r,3.1*r,.5,-.026)
  }
  function landscape() {
    // La pelouse s'arrête aux rives des voies basses pour ne pas recouvrir
    // le train roulant des semi-remorques existantes.
    const lawn=coated({map:grain,color:0x84a36a,roughness:.96})
    const turf=(x,z,w,d)=>plane(x+w/2,z+d/2,w,d,-.035,lawn)
    turf(-54,-86,71.15,70.1)
    turf(-54,-9.3,71.15,43.3)
    turf(17.15,3.3,88.85,30.7)
    turf(102,-86,4,82.7)
    // Deux réserves bornées, sans empiéter sur les voies de livraison.
    for(const [x,z,w,d,label] of [[-47,-75.5,26,40,'RÉSERVE  ·  1 040 m²'],[15,8.5,37,18,'RÉSERVE SUD']]) {
      block(root,x+w/2,-.048,z+d/2,w,.04,d,0x83a368)
      for(const s of [-1,1]) {
        for(let i=0;i<w;i+=3) block(root,x+i+.74,-.023,z+(1+s)*d/2,1.48,.027,.122,0xb7c996)
        for(let i=0;i<d;i+=3) block(root,x+(1+s)*w/2,-.023,z+i+.74,.122,.027,1.48,0xb7c996)
        post(root,x+w/2+s*1.52,.865,z+d,.067,1.86,edge)
      }
      block(root,x+w/2,1.398,z+d,3.58,.85,.07,navy)
      signAt(root,label,x+w/2,1.398,z+d+.05,3.5,.75)
    }
    block(root,59.5,.117,-67.67,33,.25,12.66,0x4e8962)
    for(const x of [43.12,75.88]) block(root,x,.128,-67.67,.24,.31,12.66,0xb0b9a5)
    for(const z of [-73.88,-61.46]) block(root,59.5,.128,z,33,.31,.24,0xb0b9a5)
    for(let i=0;i<7;i++) tree(46+i*4.46,-71.41,1.25)
    for(let i=0;i<19;i++) batch(root,treeShape,leaf,i%2?0x648f45:0x507e47,44+i*1.72,.57,-62.37,1.12,.64,.77,i)
    for(const z of [-82,30.3]) for(let x=-50;x<105;x+=4) {
      if(z<0 && (x>19&&x<35 || x>87&&x<103)) continue
      tree(x,z+random()-.5,1+random()*.8)
    }
    for(const x of [-50.8,103.6]) for(let z=-77;z<30;z+=4) {
      if(x<0 && (z>-19&&z<-6 || z>8&&z<24) || x>0 && z>-32&&z<6) continue
      tree(x+random()-.5,z,1+random()*.68)
    }
    for(let i=0;i<10;i++) {
      tree(-46+i*2.67,-30.6+random(),1.18)
      tree(-46+i*2.67,-6.3+random(),.95+random()*.46)
      tree(56.7+i*4.38,7.88+random()-.5,1.05+random()*.41)
    }
    for(let i=0;i<5;i++) tree(7+1.8*i,14.4+random()-.5,1.04)
    // L'écran de verdure et les toits lointains se trouvent hors du terrain.
    plane(25,-18,470,410,-1.34,lawn,horizon)
    for(let i=0;i<17;i++) {
      const x=-62+i*11
      if(x<22 || x>33 && x<90 || x>101) tree(x,-96,2.56,horizon)
      tree(x,45+random()*5,2.48,horizon)
      tree(114,-94+i*8,2.7,horizon)
      tree(-68,-94+i*8,2.43,horizon)
    }
    for(let i=0;i<7;i++) {
      const z=-105+i*24,h=6+random()*12
      block(horizon,133,h/2-1,z,24,h,21,0x91a3ae)
      block(horizon,121,h*.69,z,.1,1.1,21,edge)
      block(horizon,133,h-1,z,25,.58,22,navy)
    }
    for(const [a,b] of [[-54,22],[32,90],[100,106]]) fence(a,-86,b,-86)
    for(const [a,b] of [[-86,-15.9],[-9.3,9.7],[15.7,34]]) fence(-54,a,-54,b)
    for(const [a,b] of [[-86,-3.3],[3.3,34]]) fence(106,a,106,b)
    fence(-54,34,106,34)
    fence(102.09,-86,102.09,-28)
    fence(102.09,-6,102.09,-3.3)
    fence(17.15,-86,17.15,-44)
    const water=coated({color:0x418f9c,roughness:.22,metalness:.27,bumpMap:grain,bumpScale:.036})
    for(const [w,d,y,m] of [[41,14.8,-.028,lawn],[37.5,12,-.019,water]]) {
      const shape=new THREE.Shape(),a=w/2,b=d/2,r=b*.84
      shape.moveTo(-a+r,-b);shape.lineTo(a-r,-b);shape.quadraticCurveTo(a,-b,a,-b+r)
      shape.lineTo(a,b-r);shape.quadraticCurveTo(a,b,a-r,b);shape.lineTo(-a+r,b)
      shape.quadraticCurveTo(-a,b,-a,b-r);shape.lineTo(-a,-b+r);shape.quadraticCurveTo(-a,-b,-a+r,-b)
      const surface=new THREE.Mesh(new THREE.ShapeGeometry(shape),m)
      surface.rotation.x=-q;surface.position.set(79.5,y,18.8)
      root.add(surface)
    }
    for(let i=0;i<40;i++) {
      const x=63+random()*33,z=i%2?12.75:24.77
      batch(root,treeShape,leaf,0x6c874b,x,.094,z,.34,.23+random()*.42,.4,i)
    }
  }

  function rail(x,z,u,v) {
    const d=Math.hypot(u-x,v-z),n=Math.ceil(d/2),a=Math.atan2(z-v,u-x)
    for(let i=0;i<=n;i++) {
      const px=x+(u-x)*i/n,pz=z+(v-z)*i/n
      block(root,px,.535,pz,.064,1.07,.064,navy)
      block(root,px,.121,pz,.121,.242,.121,edge,hard)
      block(root,px,.927,pz,.066,.094,.066,ivory)
    }
    for(const y of [.137,.572,1.068])
      block(root,(x+u)/2,y,(z+v)/2,d,y<.5?.14:.064,.065,y>1?amber:edge,shell,a)
  }
  function car(x,z,c) {
    lower(root,x,z,2.68,5.46,.86)
    block(root,x,.56,z,1.844,.666,4.32,c)
    block(root,x,.25,z,1.86,.14,4.275,navy)
    block(root,x,.91,z,1.791,.137,4.12,c)
    batch(root,canopy,glass,0x335064,x,1.19,z-.2,1.674,.503,1)
    block(root,x,1.451,z-.2,1.675,.11,1.91,c)
    for(const s of [-1,1]) {
      // Pare-brise et lunette arrière inclinés, montants alignés sur le verre.
      const a=s*.83
      for(const b of [-1,1]) batch(root,cube,shell,c,x+b*.812,1.18,z-.2+s*1.178,.072,.75,.085,0,-a)
      block(root,x,.333,z+2.166*s,1.765,.204,.041,edge)
      block(root,x,.413,z+2.196*s,.491,.126,.024,ivory)
      block(root,x,.714,z+2.166*s,.705,.214,.018,navy)
      for(let j=0;j<3;j++) block(root,x,.637+j*.076,z+2.18*s,.679,.02,.018,metal,hard)
      block(root,x+s*.84,1.196,z-.087,.055,.535,.099,c)
      for(const dz of [-1.122,-.04,.91]) block(root,x+s*.926,.609,z+dz,.01,.552,.018,edge)
      block(root,x+s*.893,1.04,z+.697,.16,.12,.167,c)
      block(root,x+s*.898,1.04,z+.611,.149,.106,.022,metal,hard)
      for(const v of [-1,1]) {
        block(root,x+.603*s,.715,z+v*2.166,.404,.18,.048,v>0?ivory:0xcf3930,glass)
        block(root,x+.835*s,.713,z+v*2.166,.065,.185,.049,amber)
        block(root,x+s*.939,.823,z-.40+v*.49,.032,.048,.215,metal,hard)
        for(const [w,r,h,tone,m] of [[.827,.342,.223,0x202935,shell],[.939,.22,.025,metal,hard],[.953,.119,.024,edge,hard]])
          batch(root,tube,m,tone,x+s*w,.343,z+v*1.402,r,h,r,0,0,q)
      }
    }
  }
  function parking() {
    groundSheet(-48,3,29,23,.004,c=>{
      paved(c,-48,3,29,23)
      for(const z of [4.1,16]) for(let i=0;i<6;i++) border(c,-46.85+i*2.85,z,2.85,5.35,white)
      arrow(c,-44,12.7,0,white,1.56)
      letter(c,'PERSONNEL',-38,23.1,.96,ink,12)
      line(c,-24.4,15.7,-24.4,19.455,1.41,lilac)
      line(c,-24.4,18.75,-19,18.75,1.41,lilac)
      arrow(c,-24.4,16.9,-q,white,.66)
      arrow(c,-20.3,18.75,0,white,.72)
      letter(c,'GARAGE',-22.11,18.75,.41,white,2.32)
    },1024,1024)
    block(root,-51,-.07,12.7,6,.12,6,0x89969a)
    groundSheet(-19,18.045,6.8,1.41,.006,c=>{
      c.fillStyle=lilac;c.fillRect(-19,18.045,6.8,1.41)
      for(const z of [18.12,19.38]) line(c,-19,z,-12.2,z,.074,white)
      line(c,-18.8,18.75,-12.3,18.75,.076,white,[.42,.56])
    },256,64)
    for(const z of [3,26]) rail(-48,z,-19,z)
    rail(-19,3,-19,18.045);rail(-19,19.455,-19,26)
    for(const z of [18.045,19.455]) rail(-19,z,-12.2,z)
    rail(-48,3,-48,9.7);rail(-48,15.7,-48,26)
    for(const z of [9.7,15.7]) block(root,-48,.593,z,.33,1.186,.321,navy)
    block(root,-48,.91,12.7,.062,.157,6,ivory)
    for(let j=0;j<8;j++) block(root,-48,.91,10.03+.74*j,.067,.16,.37,0xbd352b)
    booth(-24.325,9.99,8.35,11.38,'ACCUEIL')
    for(let i=0;i<6;i++) for(const j of [0,1]) {
      if((i+j)%3===0) continue
      const x=-45.425+i*2.85,z=6.775+j*11.9
      const c=[0x287293,navy,0xb6705b,0x9bacb4][i%4]
      car(x,z,c)
    }
  }

  // L'averse vit en coordonnées du site. Quand le cariste se déplace,
  // les gouttes ne glissent pas avec lui. Les toits découpent les filets.
  const windCentre={value:new THREE.Vector2()},opening={value:0}
  function shower() {
    const n=4600,pts=new Float32Array(6*n),end=new Float32Array(2*n)
    for(let i=0;i<n;i++) {
      const px=46*random(),pz=46*random(),py=15*random()
      for(const j of [0,1]) pts.set([px,py,pz],6*i+3*j)
      end[2*i+1]=1
    }
    const geometry=new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.BufferAttribute(pts,3))
    geometry.setAttribute('tail',new THREE.BufferAttribute(end,1))
    const material=new THREE.ShaderMaterial({
      uniforms:{tick:time,centre:windCentre,door:opening,night:lamps},
      transparent:true,depthWrite:false,
      vertexShader:`
        attribute float tail;
        uniform float tick,door;
        uniform vec2 centre;
        varying float opacity;
        void main(){
          float t=mod(position.y-tick*14.,15.);
          vec3 p=vec3(position.x,t,position.z);
          p.xz=mod(p.xz+tick*vec2(-2.2,1.1)-centre+vec2(23.),46.)-vec2(23.)+centre;
          // Rejeter le segment entier si les deux extrémités sont abritées
          // par le dépôt ou hors de portée, avant de calculer sa projection.
          vec2 offset=p.xz-centre;
          if((p.x> -17.16 && p.x<15.75 && p.z<=8.) || dot(offset,offset)>23.06*23.06) {
            opacity=0.;
            gl_Position=vec4(0.,0.,2.,1.);
            return;
          }
          p+=vec3(.049,.31,-.027)*tail;
          bool room=p.x>78. && p.z>-28. && p.z< -6.;
          bool gate=p.x>15.8 && abs(p.z+12.6)<3.2 && t<door;
          bool box=((abs(p.x-27.5)<1.22||abs(p.x-34.5)<1.22)&&p.z>-35.8 ||
                    abs(p.x-41.5)<1.22 && p.z>-29.67) && p.z< -23.61;
          bool west=p.z>8. && p.x< -12.20 || p.x< -17.16;
          bool shelter=p.x<17.16 && !gate && !west || room && t<7.4 || box && t<2.86;
          float d=distance(p.xz,centre);
          opacity=shelter?0.:(.28-.18*tail)*(1.-smoothstep(11.,23.,d));
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        varying float opacity;
        uniform float night;
        void main(){
          gl_FragColor=vec4(vec3(.58,.78,1.)*(1.-night*.35),opacity);
          #include <colorspace_fragment>
        }`
    })
    rain=new THREE.LineSegments(geometry,material)
    rain.frustumCulled=false
    rain.renderOrder=3
    root.add(rain)
    const damp=texture(128,256,(c,w,h)=>{
      const fade=c.createLinearGradient(0,0,w,0)
      fade.addColorStop(0,'#00000000');fade.addColorStop(1,'#23476588')
      c.fillStyle=fade;c.fillRect(0,0,w,h)
      for(let i=0;i<560;i++) {
        c.fillStyle='#badff461';c.fillRect(w*Math.sqrt(random()),random()*h,1.5,1.5)
      }
    })
    const mat=new THREE.MeshBasicMaterial({map:damp,transparent:true,depthWrite:false})
    panel=plane(16.475,-12.6,1.35,6.32,.031,mat)
  }
  function atmosphere() {
    const skyMat=new THREE.ShaderMaterial({
      uniforms:{night:lamps,rain:wet},depthWrite:false,side:THREE.BackSide,
      vertexShader:`
        varying vec3 ray;
        void main() {
          ray=position;
          vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
          gl_Position=p.xyww;
        }`,
      fragmentShader:`
        varying vec3 ray;
        uniform float night,rain;
        void main() {
          vec3 d=normalize(ray);
          float t=smoothstep(-.05,.74,d.y);
          vec3 day=mix(vec3(.75,.91,1.),vec3(.10,.34,.69),t);
          day=mix(day,vec3(.34,.45,.56)*(1.-.56*t),rain);
          vec3 dark=mix(vec3(.039,.075,.148),vec3(.006,.011,.036),t);
          float star=pow(max(0.,dot(d,normalize(vec3(-21.,19.,15.)))),48.);
          vec3 sky=mix(day,dark,night)+star*(1.-rain*.91)*(1.-night*.9)*vec3(1.,.88,.53);
          gl_FragColor=vec4(sky,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    const dome=new THREE.Mesh(new THREE.SphereGeometry(1,28,12),skyMat)
    // Au fond du tampon de profondeur, après les surfaces opaques. Le ciel
    // n'est calculé que là où on le voit, avant le verre et les gouttes.
    dome.frustumCulled=false;dome.renderOrder=10
    horizon.add(dome)
  }

  let fences
  function init() {
    if(root) return
    root=new THREE.Group();high=new THREE.Group();horizon=new THREE.Group()
    lids=new THREE.Group();lids.name='Toits des conteneurs';high.add(lids)
    root.name='Cour extérieure';high.name='Superstructures';horizon.name='Horizon'
    root.add(high,horizon)
    scene.add(root)
    root.visible=false
    originalSky=scene.background.clone()
    scene.fog=haze
    grain=noise(512)
    pools.value=illumination()
    tube=new THREE.CylinderGeometry(1,1,1,9)
    canopy=new THREE.BoxGeometry(1,1,1)
    const points=canopy.attributes.position
    for(let i=0;i<points.count;i++) points.setZ(i,points.getZ(i)*(points.getY(i)>0?1.84:2.94))
    canopy.computeVertexNormals()
    quad=new THREE.PlaneGeometry(1,1)
    treeShape=new THREE.DodecahedronGeometry(1,0)
    shell=coated({map:finish.steelGrain,roughness:.58,metalness:.18})
    hard=coated({map:finish.steelGrain,roughness:.48,metalness:.46})
    wood=coated({map:finish.timber,roughness:.82})
    leaf=coated({roughness:.91,flatShading:true})
    glass=coated({metalness:.23,roughness:.32,emissive:0x182b3b})
    lit=new THREE.MeshStandardMaterial({emissive:0xffe6bc,emissiveIntensity:1.55,roughness:.32})
    glow=new THREE.MeshBasicMaterial({map:finish.bloom,transparent:true,depthWrite:false,
      side:THREE.DoubleSide,blending:THREE.AdditiveBlending})
    shade=new THREE.MeshBasicMaterial({map:finish.contact,transparent:true,opacity:.65,depthWrite:false})
    const fenceMap=texture(256,128,c=>{
      for(let i=0;i<270;i+=11) line(c,i,0,i,128,1.4,white)
      for(let j=0;j<130;j+=14) line(c,0,j,256,j,1.4,white)
    })
    wire=new THREE.MeshStandardMaterial({map:fenceMap,roughness:.64,side:THREE.DoubleSide,
      transparent:true,depthWrite:false})
    atlas=texture(1536,1536,c=>{brush=c})
    roads()
    hallTwo()
    ;[27.5,34.5,41.5].forEach((value,i)=>container(i,value))
    outdoorStock()
    landscape()
    parking()
    finishSigns()
    finishBatches()
    // La clôture longe la réserve d'agrandissement et suit le bâtiment.
    fences=new THREE.Group()
    root.add(fences)
    for(const z of [-38,-26]) {
      const fencePart=new THREE.Group()
      fences.add(fencePart)
      for(let j=0;j<4;j++) batch(fencePart,quad,wire,0x668279,17.15,1.22,z-4.5+j*3,3,2.14,1,q)
      for(let j=0;j<=4;j++) block(fencePart,17.15,1.23,z-6+j*3,.091,2.46,.091,navy)
      for(const y of [.145,2.30]) block(fencePart,17.15,y,z,.082,.063,12,edge)
    }
    finishBatches()
    shower()
    atmosphere()
  }
  function sunlight(p,outside,wideView) {
    if(!outside) {
      if(changedSun) {
        changedSun=false
        solarKey=''
        fitSun(lighting.enabled,film.contacts)
      }
      return
    }
    const camera=sun.shadow.camera
    // Ne jamais agrandir la carte d'ombres du dépôt à 160 m en cabine.
    // Le cadre extérieur est centré sur l'engin et calé au texel.
    const radius=wideView?101:32,step=2*radius/sun.shadow.mapSize.x
    const px=wideView?26:Math.round(p.x/step)*step
    const pz=wideView?-26:Math.round(p.z/step)*step
    sun.target.position.set(px,1.6,pz)
    sun.position.set(-21,19,15).normalize()
      .multiplyScalar(2.2*radius).add(sun.target.position)
    Object.assign(camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:1,far:4*radius})
    camera.updateProjectionMatrix()
    sun.shadow.normalBias=.76*step
    sun.shadow.bias=-.24*step/(camera.far-camera.near)
    changedSun=true
  }
  function draw(c,dt=0) {
    if(!root) return
    const p=walking.state || {x,z}
    const perspective=walking.active || wide===driverView
    const wideView=!perspective && wide===1
    const park=walking.active && (p.x< -17.16 || p.x< -8.5 && p.z>15)
    const beyond=p.x>=sideWall-.48 && p.z<=-3.1 || park
    // Le suivi au milieu des rayons cadre uniquement l’intérieur. Éviter
    // d’y dessiner les lots de l’ensemble du site et leurs ombres.
    const edgeView=!perspective && (wideView || Math.abs(p.x)>4 || p.z>south-6 || p.z<north+9)
    const see=!!c && (beyond || c.gate>.01 || !benchmarkScene && (edgeView ||
      p.x>sideWall-1 || manualDock.vehicle.visible || westDock.vehicle.visible))
    const was=root.visible
    root.visible=see
    sunlight(p,see && (beyond || wideView),wideView)
    if(!see && !was) return
    sky.intensity=graphics.detailed?1.33:1.66
    sky.color.setHex(0xe4efff)
    fill.intensity=.88
    sun.color.setHex(0xfff0d8)
    if(!see) {
      haze.near=300
      haze.far=410
      scene.background.copy(originalSky)
      return
    }
    high.visible=perspective
    // Quand le suivi passe au-dessus du conteneur, sa toiture ne doit
    // pas se placer entre la caméra et le cariste.
    lids.visible=!(walking.active && !p.first && walking.camera.position.y>2.58 &&
      p.z< -22 && p.z> -36 && [27.5,34.5,41.5].some(cx=>Math.abs(p.x-cx)<1.32))
    horizon.visible=perspective
    fences.children[0].visible=north>-44
    fences.children[1].visible=north>-32
    const night=c.night?1:0,damp=c.rain?1:0
    const out=wideView?1:park?THREE.MathUtils.smoothstep(-p.x,9,15):THREE.MathUtils.smoothstep(p.x,12,20)
    lamps.value=night
    wet.value=damp
    opening.value=c.gate
    windCentre.value.set(p.x,p.z)
    rain.visible=!!damp && !wideView
    panel.visible=!!damp && c.gate>.15
    time.value+=dt
    lit.emissiveIntensity=night?3.9:.7
    street.visible=!!night
    glow.opacity=.85
    const factor=night*out
    sky.intensity*=1-out*(night?.56:damp?.11:0)
    sky.color.lerp(nightSky,.39*factor)
    fill.intensity*=1-.62*factor
    sun.intensity*=1-out*(night?.79:damp?.6:0)
    sun.color.lerp(nightSky,.55*factor)
    haze.color.copy(daySky).lerp(rainSky,damp).lerp(nightSky,night)
    haze.near=wideView?250:68-34*damp
    haze.far=wideView?410:147-37*damp
    scene.background.copy(perspective?haze.color:originalSky)
    scene.fog=haze
  }
  // Utilisé uniquement le temps d'un rendu hors écran. Les vitesses, la météo,
  // les vues du joueur et la position physique du rideau restent intactes.
  function preview(render) {
    const nodes=[root,high,horizon,lids,street,rain,panel]
    const before=nodes.map(o=>o.visible)
    try {
      for(const o of nodes) o.visible=true
      return render()
    } finally {
      nodes.forEach((o,i)=>o.visible=before[i])
    }
  }
  return {lights,init,draw,preview,rearDetail,get root(){return root},get poolMap(){return pools.value},get gate(){return opening.value},get visible(){return !!root?.visible}}
})()
