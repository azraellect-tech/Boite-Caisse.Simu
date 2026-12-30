// Essai 7.1. Ces profils décrivent uniquement le rendu local.
// Une variante isolée conserve tous les autres réglages de la phase 6.
const phase7=(()=>{
  const base={ao:'off',steps:20,dust:false,impacts:false,docks:false,beacons:false,wear:false}
  const all={ao:'gtao',steps:20,dust:true,impacts:true,docks:true,beacons:true,wear:true}
  const labels={base:'Phase 6',ssao:'SSAO',gtao:'GTAO',dust:'Poussières',impacts:'Impacts',
    steps:'Volume 12 pas',docks:'Brume aux quais',beacons:'Ombres gyrophares',wear:'Usure',all:'Tout · GTAO'}
  function preset(id) {
    if(id==='all') return {...all}
    const fx={...base}
    if(id==='ssao' || id==='gtao') fx.ao=id
    else if(id==='steps') fx.steps=12
    else if(id!=='base' && Object.hasOwn(fx,id)) fx[id]=true
    return fx
  }
  return {base,labels,preset}
})()

// Une seule définition pour les options, la conduite et les mesures F10.
// Chaque appel produit un réglage indépendant, y compris pour les effets.
const qualityProfiles=(()=>{
  const labels={ultra:'Ultra',balanced:'Équilibré',eco:'Économique',custom:'Personnalisé'}
  const fixed=['ultra','balanced','eco']
  function preset(id) {
    const eco=id==='eco',ultra=id==='ultra'
    const fx=phase7.preset('all')
    fx.ao=ultra?'gtao':eco?'off':'ssao'
    fx.dust=fx.docks=!eco
    fx.beacons=ultra
    return {detailed:true,immersive:true,models:'6',materials:eco?'3':'4',light:eco?'4':'5',
      tone:'AgX',aa:ultra?'4':eco?'0':'2',glow:'1',contact:true,shadows:true,fx}
  }
  // Limiter les données locales aux champs connus. Une sauvegarde antérieure
  // à la 7.2 utilisait le MSAA automatique et la phase 6 en l'absence de fx.
  function read(value) {
    const p={...preset('ultra'),aa:'auto',fx:phase7.preset('base')}
    for(const [key,allowed] of Object.entries({tone:['Actuel','ACES','AgX'],aa:['auto','0','2','4'],
        models:['5','6'],materials:['3','4'],light:['4','5'],glow:['1','0.5','0']}))
      if(allowed.includes(value?.[key])) p[key]=value[key]
    for(const key of ['detailed','immersive','shadows','contact'])
      if(typeof value?.[key]==='boolean') p[key]=value[key]
    const fx=value?.fx
    if(['off','ssao','gtao'].includes(fx?.ao)) p.fx.ao=fx.ao
    if([12,20].includes(fx?.steps)) p.fx.steps=fx.steps
    for(const key of ['dust','impacts','docks','beacons','wear'])
      if(typeof fx?.[key]==='boolean') p.fx[key]=fx[key]
    return p
  }
  function samples(aa,lighting) {
    if(aa==='auto') return lighting.autoSamples
    // Ne jamais dépasser le budget demandé, notamment sur un GPU limité à ×4.
    return Math.max(0,...lighting.levels.filter(n=>n<=Number(aa)))
  }
  return {labels,fixed,preset,read,samples}
})()

// Occlusion à demi-résolution. Le tampon de profondeur résolu avec le
// MSAA suffit aux deux méthodes, sans rejouer les milliers de maillages.
function createScreenOcclusion(shader,buffer,depth) {
  const projection={value:new THREE.Matrix4()},inverse={value:new THREE.Matrix4()}
  const strength={value:0},kind={value:0},raw=buffer(),filtered=buffer()
  const gather=shader({depthTex:depth,invProjection:inverse,projection,kind},`
    uniform sampler2D depthTex;
    uniform mat4 invProjection,projection;
    uniform int kind;
    vec3 positionAt(vec2 uv) {
      vec4 v=invProjection*vec4(uv*2.-1.,texture2D(depthTex,uv).r*2.-1.,1.);
      return v.xyz/v.w;
    }
    // À un bord de silhouette, choisir le voisin du même plan.
    vec3 tangentAt(vec3 p,vec2 uv,vec2 stepUV){
      vec3 a=p-positionAt(uv-stepUV),b=positionAt(uv+stepUV)-p;
      return dot(a,a)<dot(b,b)?a:b;
    }
    vec3 delta(vec2 uv,vec3 p){
      if(any(lessThan(uv,vec2(0.))) || any(greaterThan(uv,vec2(1.)))) return vec3(0.);
      return positionAt(uv)-p;
    }
    float ssao(vec3 p,vec3 n,vec2 uv,vec2 radius,float turn){
      vec2 dir=vec2(cos(turn),sin(turn));
      float sum=0.;
      for(int i=0;i<12;i++){
        float f=(float(i)+1.)/12.;
        vec3 d=delta(uv+dir*radius*(.045+.955*f*f),p);
        float len=max(.001,length(d));
        sum+=max(0.,dot(n,d)/len-.068-.002/len)*(1.-smoothstep(.06,.48,len));
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
      return min(.48,sum*(1.85/12.));
    }
    // Intégrale du cosinus projeté entre les deux horizons de chaque
    // tranche. La décroissance locale évite les ombres d'objets éloignés.
    float arc(float h,float a,float cosA){
      return .25*(cosA+2.*h*sin(a)-cos(2.*h-a));
    }
    float gtao(vec3 p,vec3 n,vec2 uv,vec2 radius,float turn,bool perspective){
      vec3 eye=perspective?normalize(-p):vec3(0.,0.,1.);
      float visible=0.;
      for(int i=0;i<3;i++){
        float theta=turn+float(i)*1.04719755;
        vec2 dir=vec2(cos(theta),sin(theta));
        vec3 across=normalize(cross(eye,vec3(dir,0.)));
        vec3 slice=cross(across,eye);
        float u=dot(n,slice),v=max(.001,dot(n,eye));
        float a=atan(u,v),m=length(vec2(u,v));
        float left=a-1.57079633,right=a+1.57079633;
        for(int j=1;j<=4;j++){
          vec2 off=dir*radius*(float(j*j)/16.);
          vec3 l=delta(uv-off,p),r=delta(uv+off,p);
          float dl=length(l),dr=length(r);
          float hl=dot(l,eye)/max(.001,dl)-.04;
          float hr=dot(r,eye)/max(.001,dr)-.04;
          float wl=smoothstep(.002,.012,dl)*(1.-smoothstep(.08,.5,dl));
          float wr=smoothstep(.002,.012,dr)*(1.-smoothstep(.08,.5,dr));
          left=max(left,mix(a-1.57079633,-acos(clamp(hl,-1.,1.)),wl));
          right=min(right,mix(a+1.57079633,acos(clamp(hr,-1.,1.)),wr));
        }
        visible+=m*(arc(left,a,v/m)+arc(right,a,v/m));
      }
      return clamp((1.-visible/3.-.026)*.84,0.,.48);
    }
    void main(){
      vec2 px=1./vec2(textureSize(depthTex,0));
      vec2 uv=(floor(uv0/px)+.5)*px;
      vec3 p=positionAt(uv);
      if(texture2D(depthTex,uv).r>=1. || -p.z<.18){
        gl_FragColor=vec4(0.,-p.z,0.,0.);return;
      }
      vec3 c=cross(tangentAt(p,uv,vec2(px.x,0.)),tangentAt(p,uv,vec2(0.,px.y)));
      vec3 n=dot(c,c)>1.e-18?normalize(c):vec3(0.,0.,1.);
      bool perspective=projection[3][3]<.5;
      vec2 radius=.18*vec2(projection[0][0],projection[1][1])/(perspective?-p.z:1.);
      radius=min(radius,px*92.);
      float angle=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      float occ=kind==1?ssao(p,n,uv,radius,angle):gtao(p,n,uv,radius,angle,perspective);
      gl_FragColor=vec4(occ,-p.z,n.xy);
    }`)
  const filter=shader({field:{value:raw.texture}},`
    uniform sampler2D field;
    void main(){
      ivec2 xy=ivec2(gl_FragCoord.xy),limit=textureSize(field,0)-1;
      vec4 c=texelFetch(field,xy,0);
      float sum=0.,weight=0.;
      for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
        vec4 v=texelFetch(field,clamp(xy+ivec2(x,y),ivec2(0),limit),0);
        vec2 dn=v.ba-c.ba;
        float w=1./(1.+abs(v.g-c.g)*30.+dot(dn,dn)*5.+.55*float(x*x+y*y));
        sum+=w*v.r;
        weight+=w;
      }
      gl_FragColor=vec4(sum/weight,c.g,0.,1.);
    }`)
  // Recomposition bilatérale. Ne pas assombrir le fond au travers du
  // chariot transparent, ni les parties émissives de l'afficheur.
  const blend=`
    uniform sampler2D aoField;
    uniform float aoStrength;
    uniform mat4 aoProjection;
    float ambientMask(float z) {
      if(aoStrength<=0.) return 1.;
      vec4 q=aoProjection*vec4(uv0*2.-1.,z*2.-1.,1.);
      float depth=-q.z/q.w;
      ivec2 dim=textureSize(aoField,0);
      vec2 p=uv0*vec2(dim)-.5,f=fract(p);
      // Taille verticale d'un pixel à cette profondeur. La vue générale
      // couvre 98 m, un seuil fixe confondrait pente et contour.
      float pixel=abs(aoProjection[1][1]/q.w)/float(dim.y);
      float limit=clamp(3.*pixel,.055,.34);
      float sum=0.,weight=0.;
      for(int i=0;i<2;i++) for(int j=0;j<2;j++){
        ivec2 at=clamp(ivec2(floor(p))+ivec2(i,j),ivec2(0),dim-1);
        vec2 s=texelFetch(aoField,at,0).rg;
        vec2 b=mix(1.-f,f,vec2(float(i),float(j)));
        float dz=abs(depth-s.y);
        float w=b.x*b.y*(1.-smoothstep(limit,1.5*limit,dz))/(1.+1764.*dz*dz);
        sum+=s.x*w;
        weight+=w;
      }
      // Normaliser sans poids de fond, sinon une rangée sur deux pâlit.
      // En l'absence de voisin compatible, ne pas reporter son ombre.
      return 1.-aoStrength*sum/max(weight,.000001);
    }
  `
  const uniforms={aoStrength:strength,aoField:{value:null},aoProjection:inverse}
  function render(view,option,fade,width,height,pass) {
    kind.value=option==='gtao'?2:option==='ssao'?1:0
    strength.value=kind.value ? .85*(1-THREE.MathUtils.smoothstep(fade,0,.32)):0
    if(!strength.value) {
      // Un fondu de dépose est temporaire, garder les cibles pour le retour.
      if(!kind.value && uniforms.aoField.value) {raw.dispose();filtered.dispose();uniforms.aoField.value=null}
      return
    }
    for(const target of [raw,filtered]) target.setSize(Math.ceil(width/2),Math.ceil(height/2))
    projection.value.copy(view.projectionMatrix)
    inverse.value.copy(view.projectionMatrixInverse)
    pass(gather,raw)
    pass(filter,filtered)
    uniforms.aoField.value=filtered.texture
  }
  return {render,uniforms,blend,dispose(){for(const r of [gather,filter,raw,filtered]) r.dispose()}}
}

// Les sabots restent des instances du même matériau. La position de
// fixation donne une graine stable, même lorsque le groupe est reconstruit.
const guardWear={value:false}
function patchGuards(shader) {
  shader.uniforms.quaiWear=guardWear
  shader.vertexShader='varying vec4 vGuard;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    mat4 guardModel=modelMatrix;
    #ifdef USE_INSTANCING
      guardModel=guardModel*instanceMatrix;
    #endif
    vec3 mounting=guardModel[3].xyz;
    vec3 guardOffset=mat3(guardModel)*transformed;
    vGuard=vec4(guardOffset.x,mounting.y+guardOffset.y,guardOffset.z,
      fract(dot(floor(mounting.xz*100.+.5),vec2(.1327,.3713))));
  `)
  shader.fragmentShader='varying vec4 vGuard;\nuniform bool quaiWear;\n'+shader.fragmentShader.replace(
    '#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    if(quaiWear && vGuard.y<.395){
      float a=vGuard.w;
      float u=vGuard.x+vGuard.z;
      float nick=.134+.151*a+.006*sin(150.*u+53.*a)+.022*u;
      float edge=smoothstep(.03,.065,min(abs(vGuard.x),abs(vGuard.z)));
      float fleck=sin(425.*u+32.*a)*sin(274.*vGuard.y+64.*a);
      float aa=max(.001,fwidth(vGuard.y));
      float scrape=1.-smoothstep(.004,.013+aa,abs(vGuard.y-nick));
      float mask=smoothstep(.17,.95,(scrape+.7*edge)*(.82+.34*fleck));
      mask*=smoothstep(.065,.11,vGuard.y)*(1.-smoothstep(.29,.385,vGuard.y));
      mask*=(.34+.42*a)*(1.-smoothstep(.006,.026,aa));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.25,.19),mask);
      roughnessFactor=mix(roughnessFactor,.65,mask);
    }
  `)
}

// Un seul lot par famille, dans la vue principale uniquement. Pas de corps
// physiques, de nombres aléatoires de simulation ou de dépendance à l'audio.
function createAirEffects(scene) {
  let time=0,liveUntil=0,cursor=0,pool,air,seed=35,lastBurst=-1
  const group=new THREE.Group(),lastHit=new Map()
  group.visible=false
  scene.add(group)
  const clock={value:0},power={value:1},limits={value:new THREE.Vector2()}
  const scale={value:1},opacity={value:1}
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  function batch(count,motes) {
    const geometry=new THREE.BufferGeometry()
    const pos=new THREE.BufferAttribute(new Float32Array(count*3),3)
    const anim=new THREE.BufferAttribute(new Float32Array(count*4),4)
    geometry.setAttribute('position',pos)
    geometry.setAttribute('motion',anim)
    let flake
    if(motes) {
      // Grains éclairés sous les luminaires ou le long des rayons issus
      // des baies hautes ouest et sud, suivant la direction du soleil.
      const slope=new THREE.Vector3(-21,19,15).normalize()
      for(let i=0;i<count;i++){
        const day=i%3===0,phase=random()*6.28
        const lamp=hallLamps[Math.floor(random()*hallLamps.length)].position
        if(day){
          const west=i%2===0,h=5.96+random()*.92
          const drop=.05+random()*(h-.26)
          const px=west?-sideWall:sideWall*(random()*2-1)
          const pz=west?annexNorth+random()*(south-annexNorth):0
          pos.setXYZ(i,px-drop*slope.x/slope.y,h-drop,pz-drop*slope.z/slope.y)
          anim.setXYZW(i,phase,west?1:2,.5+random()*.5,random())
        } else {
          pos.setXYZ(i,lamp.x+(random()-.5)*5,.35+random()*6.5,lamp.z+(random()-.5)*4.5)
          anim.setXYZW(i,phase,0,.4+random()*.6,random())
        }
      }
    } else {
      flake=new THREE.BufferAttribute(new Float32Array(count*4),4).setUsage(THREE.DynamicDrawUsage)
      geometry.setAttribute('flake',flake)
      pos.setUsage(THREE.DynamicDrawUsage)
      anim.setUsage(THREE.DynamicDrawUsage)
      for(let i=0;i<count;i++) anim.setW(i,-10)
    }
    const mat=new THREE.ShaderMaterial({
      uniforms:{clock,power,limits,pixelScale:scale,opacity,atlas:{value:motes?null:impactAtlas()}},
      defines:motes?{}:{IMPACT:1},
      transparent:true,depthWrite:false,depthTest:true,
      blending:motes?THREE.AdditiveBlending:THREE.NormalBlending,
      vertexShader:`
        uniform float clock,power,pixelScale,opacity;
        uniform vec2 limits;
        attribute vec4 motion;
        #ifdef IMPACT
          attribute vec4 flake;
          varying vec2 axis;
          varying vec3 tint;
          varying float tile;
        #endif
        varying float alpha;
        void main(){
          vec3 p=position;
          float width;
          `+(motes?`
          float t=clock*(.32+.25*motion.z)+motion.x;
          if(motion.y>1.5) p.z+=limits.y;
          p+=vec3(.11*sin(t),.15*sin(t*.71),.12*cos(t*.85));
          width=.009+.007*motion.w;
          float light=motion.y>.5?.40:.22*power;
          alpha=light*motion.z*(.7+.3*sin(t*.9));
          if(p.z<limits.x || p.z>limits.y || abs(p.x)>17.1) alpha=0.;
          `:`
          float age=clock-motion.w;
          float kind=flake.x,phase=flake.y;
          float progress=age/max(.001,flake.w);
          bool powder=kind>2.5;
          float gravity=powder?1.4:9.81;
          vec3 fall=vec3(0.,gravity*age,0.);
          p+=(motion.xyz-.5*fall)*age;
          width=flake.z*(powder?.44+progress:1.);
          alpha=age<0. || p.y<.032?0.:1.-smoothstep(.30,1.,progress);
          tile=min(3.,kind);
          if(kind<.5){
            vec2 dir=(modelViewMatrix*vec4(motion.xyz-fall,0.)).xy;
            axis=length(dir)>.01?normalize(dir):vec2(1.,0.);
            width*=clamp(length(dir)*.46,.38,1.);
            tint=vec3(7.5,5.,2.8)*(1.-.6*clamp(progress,0.,1.));
          } else {
            float angle=phase*6.28+age*(phase-.5)*36.;
            axis=vec2(cos(angle),sin(angle));
            tint=vec3(.74+.46*phase);
            if(powder){
              alpha*=.33;
              tint=kind>3.5?vec3(.54,.55,.56):vec3(.94,.69,.38);
            } else {
              tint*=.68+.46*abs(sin(angle*1.6));
            }
          }
          `)+`
          vec4 eye=modelViewMatrix*vec4(p,1.);
          bool perspective=projectionMatrix[3][3]<.5;
          float d=perspective?max(.01,-eye.z):1.;
          if(perspective) alpha*=smoothstep(.42,1.3,d)*(1.-smoothstep(8.,16.,d));
          float diameter=width*pixelScale*projectionMatrix[1][1]/d;
          alpha*=opacity*min(1.,diameter);
          gl_Position=projectionMatrix*eye;
          if(alpha<.001) gl_Position=vec4(2.,2.,2.,1.);
          gl_PointSize=clamp(diameter,1.4,`+(motes?'4.':'96.')+`);
        }`,
      fragmentShader:`
        varying float alpha;
        #ifdef IMPACT
          uniform sampler2D atlas;
          varying vec2 axis;
          varying vec3 tint;
          varying float tile;
        #endif
        void main(){
          vec2 uv=gl_PointCoord*2.-1.;
          #ifdef IMPACT
            uv.y=-uv.y;
            vec2 local=vec2(dot(uv,axis),dot(uv,vec2(-axis.y,axis.x)));
            local=clamp(.5+.5*local,.01,.99);
            vec4 texel=texture2D(atlas,vec2((tile+local.x)*.25,local.y));
            gl_FragColor=vec4(texel.rgb*tint,alpha*texel.a);
          #else
            float w=1.-smoothstep(.03,1.,dot(uv,uv));
            gl_FragColor=vec4(1.,.88,.69,alpha*w);
          #endif
        }`
    })
    const points=new THREE.Points(geometry,mat)
    points.frustumCulled=false
    points.renderOrder=5
    group.add(points)
    return {points,pos,anim,flake}
  }
  function burst({x,y,z,nx,ny,nz,surface},speed) {
    pool??=batch(128,false)
    const count=Math.min(24,Math.round(7+speed*5))
    const normal=new THREE.Vector3(nx,ny,nz).normalize()
    const strength=Math.min(1.3,.55+.2*speed)
    for(let i=0;i<count;i++) {
      const index=cursor++%pool.pos.count
      const spark=surface==='metal',wood=surface==='wood'
      const powder=surface==='mineral' || wood && i%3===0
      const kind=powder?(wood?3:4):spark?0:wood?1:2
      const spread=powder?.48:spark?2.45:1.28
      const velocity=new THREE.Vector3(random()*2-1,random()*1.7-.18,random()*2-1)
      // Émettre vers l'extérieur, y compris sous une tablette.
      const outward=velocity.dot(normal)
      velocity.addScaledVector(normal,.18+random()*.45-outward).multiplyScalar(spread*strength)
      const width=powder?.12+random()*.12:spark?.055+random()*.075:.032+random()*.036
      const life=powder?.48+random()*.16:spark?.14+random()*.14:.32+random()*.22
      pool.pos.setXYZ(index,x+normal.x*.004,y+normal.y*.004,z+normal.z*.004)
      pool.anim.setXYZW(index,velocity.x,velocity.y,velocity.z,time)
      pool.flake.setXYZW(index,kind,random(),width,life)
    }
    pool.pos.needsUpdate=pool.anim.needsUpdate=pool.flake.needsUpdate=true
    liveUntil=time+.65
    dirty=true
  }
  function hit(key,speed,point) {
    if(!lighting.enabled || !film.fx.impacts || !point || !Number.isFinite(speed) || speed<=.62) return
    const {x,y,z,nx,ny,nz,surface,part}=point
    if(![x,y,z,nx,ny,nz].every(Number.isFinite) || Math.abs(x)>30 || Math.abs(z)>80 || y<-.1 || y>10 ||
      Math.abs(Math.hypot(nx,ny,nz)-1)>.01 || ![0,1,2,3].includes(part) ||
      !['wood','cardboard','metal','mineral'].includes(surface)) return
    const id=[key,part,surface,Math.round(3*x),Math.round(3*y),Math.round(3*z)].join('/')
    if(time-(lastHit.get(id)??-1)<.22) return
    if(lastHit.size>=128) lastHit.delete(lastHit.keys().next().value)
    lastHit.set(id,time)
    burst(point,speed)
  }
  function reset() {
    lastHit.clear()
    if(pool) {
      for(let i=0;i<pool.anim.count;i++) pool.anim.setW(i,-10)
      pool.anim.needsUpdate=true
    }
    cursor=time=liveUntil=0
    lastBurst=-1
    seed=35
  }
  function demo(seconds,fx) {
    time=seconds
    const n=Math.floor(time/1.5)
    if(fx.impacts && n!==lastBurst) {
      lastBurst=n
      seed=35+n
      const surface=['wood','cardboard','metal'][n%3]
      const blade=shapes(rect(x,z,heading)).blades[n%2]
      const tip=offset(blade,blade.w,0)
      burst({x:tip.x,y:pivotY+lift-.04,z:tip.z,nx:-blade.c,ny:0,nz:-blade.s,surface},3)
    }
  }
  function advance(dt) {
    if(!dt) return
    const refresh=lighting.enabled && (film.fx.dust || time<liveUntil)
    time+=dt
    if(refresh) dirty=true
  }
  function release({points}) {
    group.remove(points)
    points.geometry.dispose()
    points.material.uniforms.atlas.value?.dispose()
    points.material.dispose()
  }
  function releaseUnused(fx) {
    if(air && !fx.dust) {
      release(air)
      air=null
    }
    if(pool && !fx.impacts) {
      release(pool)
      pool=null
      liveUntil=cursor=0
      lastHit.clear()
      lastBurst=-1
    }
  }
  function begin(fx,outage) {
    clock.value=time
    power.value=outage?0:1
    scale.value=canvas.height*.5
    opacity.value=1-placement.progress
    limits.value.set(north,warehouseSouth())
    if(fx.dust && !air) {
      const saved=seed
      seed=145
      air=batch(4608,true)
      seed=saved
    }
    if(air) air.points.visible=fx.dust
    if(pool) pool.points.visible=fx.impacts && time<liveUntil
    group.visible=!!(air?.points.visible || pool?.points.visible) && opacity.value>0
  }
  return {hit,reset,advance,begin,demo,releaseUnused,end(){group.visible=false}}
}
