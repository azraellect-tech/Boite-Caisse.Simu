// Enhanced PBR lighting. All targets are local to the main view. The mirror
// cameras, inspection feed and UI never pass through the HDR compositor.
function createWarehouseLighting(renderer,scene) {
  const supported=renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float')
  const gl=renderer.getContext()
  // Le tampon HDR et sa profondeur doivent accepter le même nombre de prises.
  const formats=supported?[gl.RGBA16F,gl.DEPTH_COMPONENT24].map(format=>
    gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES)):[]
  const levels=[0,...[2,4].filter(n=>supported && formats.every(a=>a?.includes(n)))]
  const autoSamples=levels[1]??0
  // Les dalles sont fixes. Les extensions C et D masquent leur groupe
  // parent et le garage sud occupe seulement une partie de la largeur.
  const slabs=[]
  let effects=null
  return {
    levels,autoSamples,supported,get enabled(){return !!effects},
    prepareReflection(view,prepareStock,stockMirror){
      if(!effects) return
      const target=renderer.getRenderTarget()
      try {
        view.updateWorldMatrix(true,false)
        effects.reflect(view,prepareStock,stockMirror)
      } finally {renderer.setRenderTarget(target)}
    },
    registerSlab(mesh){slabs.push({mesh,bounds:new THREE.Box3().setFromObject(mesh)})},
    enable(floor,westWall){if(supported && !effects) effects=warehouseEffects(renderer,scene,floor,westWall,slabs)},
    disable(){if(effects) {effects.dispose();effects=null}},
    configure(...args){effects.configure(...args)},
    render(...args){effects.render(...args)}
  }
}

// Même format de profondeur, de couleur et d'anticrénelage pour le seuil
// hors écran et pour la cabine. Les rétros conservent leurs cibles RGBA8.
function warehouseFrame(width,height,samples) {
  return new THREE.WebGLRenderTarget(width,height,{
    type:THREE.HalfFloatType,depthTexture:new THREE.DepthTexture(width,height),samples
  })
}

function warehouseEffects(renderer,scene,floor,westWall,slabs) {
  const frame=warehouseFrame(1,1,0)
  const reflected=new THREE.WebGLRenderTarget(1,1,{
    type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter
  })
  const buffer=()=>new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:false})
  const volume=buffer(),bloom=[buffer(),buffer(),buffer()]
  const size=new THREE.Vector2(),invVP=new THREE.Matrix4()
  const frustum=new THREE.Frustum(),vp=new THREE.Matrix4()
  function seesFloor(view){
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse))
    for(const {mesh,bounds} of slabs) {
      if(mesh.visible && mesh.parent?.visible && frustum.intersectsBox(bounds)) return true
    }
    return false
  }
  const mainPass={value:false}
  // Only the concrete shader sees this texture. Painted lines, pallet shadows
  // and rack labels remain in front. Use the existing PBR normal and ORM.
  const originalCompile=floor.onBeforeCompile
  floor.onBeforeCompile=shader=>{
    originalCompile.call(floor,shader)
    shader.uniforms.planar={value:reflected.texture}
    shader.uniforms.frameSize={value:size}
    shader.uniforms.onFloor=mainPass
    shader.fragmentShader=`
      uniform sampler2D planar;
      uniform vec2 frameSize;
      uniform bool onFloor;
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(onFloor){
        vec2 uv=gl_FragCoord.xy/frameSize;
        vec2 ripple=normal.xy-nonPerturbedNormal.xy;
        uv.y=1.-uv.y;
        uv+=vec2(ripple.x,-ripple.y)*.048;
        float grazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        float weight=(.13+.37*pow(grazing,3.))*(1.36-roughnessFactor);
        float blur=1.85*roughnessFactor+.52*grazing;
        vec3 reflection=textureLod(planar,uv,blur).rgb;
        outgoingLight=mix(outgoingLight,min(reflection,vec3(3.5)),weight);
      }
      #include <opaque_fragment>
    `)
  }
  floor.needsUpdate=true

  // Mirror the world-space camera about the upper face of the slab. The
  // second flip preserves winding, and is undone in the floor UV above.
  const mirrorY=new THREE.Matrix4().makeScale(1,-1,1)
  const plane=new THREE.Matrix4().copy(mirrorY).setPosition(0,2*.004,0)
  const perspective=new THREE.PerspectiveCamera(),ortho=new THREE.OrthographicCamera()
  perspective.layers.enable(outsideLayer)
  const tint=new THREE.Color(),emission=new THREE.Color()
  // Low-resolution silhouettes use the live paint and emission of each
  // object without shading the entire warehouse in PBR a second time.
  const mirrorMaterial=new THREE.ShaderMaterial({
    uniforms:{tint:{value:tint}},
    vertexShader:`
      uniform vec3 tint;
      varying float above;
      varying vec3 reflectedColor;
      void main(){
        vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
        #endif
        #ifdef USE_INSTANCING_COLOR
          reflectedColor=instanceColor*.7;
        #else
          reflectedColor=tint;
        #endif
        p=modelMatrix*p;
        above=p.y;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying float above;
      varying vec3 reflectedColor;
      void main(){
        if(above<.043) discard;
        gl_FragColor=vec4(reflectedColor,1.);
      }`
  })
  mirrorMaterial.onBeforeRender=(renderer,scene,view,geometry,object)=>{
    const m=object.material
    tint.copy(m.color).multiplyScalar(.7)
    if(m.emissive) tint.add(emission.copy(m.emissive).multiplyScalar(m.emissiveIntensity))
    mirrorMaterial.uniformsNeedUpdate=true
  }
  const hidden=[]
  function reflect(view,prepareStock,stockMirror) {
    const lens=view.isPerspectiveCamera?perspective:ortho
    lens.matrixAutoUpdate=false
    lens.matrix.multiplyMatrices(plane,view.matrixWorld).multiply(mirrorY)
    lens.matrixWorldNeedsUpdate=true
    lens.projectionMatrix.copy(view.projectionMatrix)
    lens.projectionMatrixInverse.copy(view.projectionMatrixInverse)
    const saved=scene.overrideMaterial,shadows=renderer.shadowMap.needsUpdate
    try {
      prepareStock(hidden)
      scene.traverseVisible(o=>{
        const m=o.material
        // Ignore overlays, silhouettes for depth only and the slab itself.
        if(m && (!o.isMesh || !m.color || !m.colorWrite || m.transparent || m===floor || m.userData.surface==='paint')) {
          hidden.push(o)
          o.visible=false
        }
      })
      renderer.shadowMap.needsUpdate=false
      scene.overrideMaterial=mirrorMaterial
      renderer.setRenderTarget(reflected)
      renderer.render(scene,lens)
    } finally {
      stockMirror.removeFromParent()
      scene.overrideMaterial=saved
      renderer.shadowMap.needsUpdate=shadows
      for(const o of hidden) o.visible=true
      hidden.length=0
    }
  }

  const triangle=new THREE.BufferGeometry()
  triangle.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const screen=new THREE.Scene(),lens=new THREE.Camera()
  function shader(uniforms,fragmentShader) {
    return new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,
      vertexShader:`
        varying vec2 uv0;
        void main(){
          gl_Position=vec4(position,1.);
          uv0=.5*position.xy+.5;
        }`,
      fragmentShader:'varying vec2 uv0;\n'+fragmentShader})
  }
  const tap={value:new THREE.Vector2()},input={value:frame.texture}
  // Extract light in linear HDR, before the screen transfer function. Paper,
  // painted markings and instruments within the display range cannot bloom.
  const glow=shader({source:input,tap,extract:{value:true}},`
    uniform sampler2D source;
    uniform vec2 tap;
    uniform bool extract;
    vec3 sampleLight(vec2 offset){
      vec3 c=texture2D(source,uv0+offset*tap).rgb;
      float peak=max(c.r,max(c.g,c.b));
      return extract ? min(c,vec3(6.))*smoothstep(1.16,2.1,peak) : c;
    }
    void main(){
      vec3 c=sampleLight(vec2(0.))*4.;
      c+=sampleLight(vec2(1.,1.))+sampleLight(vec2(-1.,1.));
      c+=sampleLight(vec2(1.,-1.))+sampleLight(vec2(-1.,-1.));
      gl_FragColor=vec4(c*.125,1.);
    }`)

  const occlusion=createScreenOcclusion(shader,buffer,{value:frame.depthTexture})
  const direction=new THREE.Vector3()
  const bounds=new THREE.Vector3()
  const lamps=[0,1].map(()=>({
    origin:new THREE.Vector3(),axis:new THREE.Vector3(),power:new THREE.Color()
  }))
  const depthUniforms={
    depthTex:{value:frame.depthTexture},invVP:{value:invVP},
    sunSlope:{value:direction},bounds:{value:bounds},westWall:{value:westWall},
    shadeTex:{value:null},lightVP:{value:new THREE.Matrix4()},shadowed:{value:false},
    exposure:{value:1},cab:{value:true}
  }
  // Back-project the depth buffer to the actual visible endpoint. The same
  // calculation works with a perspective lens and both orthographic views.
  const daylight=`
    #include <packing>
    uniform mat4 invVP,lightVP;
    uniform sampler2D depthTex,shadeTex;
    uniform vec3 bounds,sunSlope;
    uniform vec2 westWall;
    uniform bool shadowed,cab;
    uniform float exposure;
    const vec3 sunlight=vec3(1.,.794,.525);
    vec3 world(float z){
      vec4 p=invVP*vec4(uv0*2.-1.,z*2.-1.,1.);
      return p.xyz/p.w;
    }
    float visibility(vec3 p){
      if(!shadowed) return 1.;
      vec3 s=(lightVP*vec4(p,1.)).xyz;
      if(any(lessThan(s,vec3(0.))) || any(greaterThan(s,vec3(1.)))) return 1.;
      return step(s.z-.0008,unpackRGBAToDepth(texture2D(shadeTex,s.xy)));
    }
    // Project towards the sun until the ray hits the west or south glazing.
    // The dividers repeat once per half-bay, as in hallWindows().
    float windowLight(vec3 p){
      if(p.y<0. || p.y>7.1 || abs(p.x)>bounds.x || p.z<bounds.y || p.z>bounds.z) return 0.;
      const float split=${south.toFixed(2)},left=${depotPlan.left.toFixed(2)},right=${depotPlan.right.toFixed(2)};
      const float doorwayL=${depotPlan.entryL.toFixed(2)},doorwayR=${depotPlan.entryR.toFixed(2)};
      bool garage=p.z>split;
      if(garage && (p.x<left || p.x>right)) return 0.;
      vec2 corner=garage?vec2(left,bounds.z):vec2(-bounds.x,split);
      vec2 distanceToWall=(corner-p.xz)/sunSlope.xz;
      float rise=min(distanceToWall.x,distanceToWall.y);
      float h=p.y+rise;
      if(abs(h-6.42)>.63) return 0.;
      vec2 hit=p.xz+rise*sunSlope.xz;
      float start=-bounds.x,end=bounds.x,u=hit.x;
      if(distanceToWall.x<distanceToWall.y){
        u=hit.y;
        start=garage?split+.18:(u<westWall.x?bounds.y:westWall.x);
        end=garage?bounds.z:(u<westWall.x?westWall.x:split);
      } else if(garage) {
        start=left;
        end=right;
      } else if(u<doorwayL) end=doorwayL;
      else if(u>doorwayR) start=doorwayR;
      else return 0.;
      float span=end-start-.52;
      if(span<1. || u<start+.26 || u>end-.26) return 0.;
      float cell=2.*floor((end-start-.4)/2.8)*(u-start-.26)/span;
      float panel=abs(fract(cell)-.5);
      float mullion=1.-smoothstep(.392,.493,panel);
      float band=1.-smoothstep(.445,.605,abs(h-6.42));
      return band*mullion*(.62+.38*smoothstep(.002,.085,abs(h-6.39)))*visibility(p);
    }
  `
  const steps={value:20},ports={value:false},sideOpen={value:false}
  const beaconShadows=[0,1].map(()=>({
    matrix:{value:new THREE.Matrix4()},texture:{value:null},active:{value:false}
  }))
  const scatter=shader({...depthUniforms,lamps:{value:lamps},steps,ports,sideOpen,
    dockXY:{value:new THREE.Vector3(aisleX,inlets[0].x,sideDockZ)},
    lampVP0:beaconShadows[0].matrix,lampVP1:beaconShadows[1].matrix,
    lamp0:beaconShadows[0].texture,lamp1:beaconShadows[1].texture,
    cast0:beaconShadows[0].active,cast1:beaconShadows[1].active
  },daylight+`
    uniform int steps;
    uniform bool ports,sideOpen,cast0,cast1;
    uniform vec3 dockXY;
    uniform mat4 lampVP0,lampVP1;
    uniform sampler2D lamp0,lamp1;
    float occluder(vec3 p,mat4 transform,sampler2D depths){
      vec4 v=transform*vec4(p,1.);
      if(v.w<=0.) return 0.;
      vec3 u=v.xyz/v.w;
      if(any(lessThan(u,vec3(0.))) || any(greaterThan(u,vec3(1.)))) return 0.;
      float z=unpackRGBAToDepth(texture2D(depths,u.xy));
      return smoothstep(-.0015,.0002,z-u.z);
    }
    float port(vec3 p) {
      float d=distance(vec2(abs(p.x),p.z),vec2(dockXY.x,bounds.y));
      d=min(d,distance(vec2(p.x,abs(p.z-2.2)),vec2(dockXY.y,2.2)));
      if(sideOpen) d=min(d,distance(p.xz,vec2(bounds.x,dockXY.z)));
      return (1.-smoothstep(.75,5.25,d))*(1.-smoothstep(1.6,4.2,p.y));
    }
    struct Beacon{vec3 origin;vec3 axis;vec3 power;};
    uniform Beacon lamps[2];
    vec3 cone(Beacon light,vec3 p){
      vec3 d=p-light.origin;
      float range=length(d);
      float aim=dot(d,light.axis)/max(.01,range);
      float beam=smoothstep(.891,.995,aim)*(1.-smoothstep(.8,7.6,range));
      return light.power*beam/(.7+range*.63);
    }
    void main(){
      float z=texture2D(depthTex,uv0).r;
      if(z>=1.) {gl_FragColor=vec4(0.);return;}
      vec3 start=world(0.);
      vec3 ray=world(z)-start;
      float distanceToEye=length(ray);
      vec3 dir=ray/max(.001,distanceToEye);
      // Restrict the integration segment to the volume of the warehouse.
      // This excludes the empty space above the cutaway.
      vec2 limits=(vec2(.01,7.1)-start.y)/(abs(dir.y)<.00001?.00001:dir.y);
      float a=max(0.,min(limits.x,limits.y));
      float b=min(distanceToEye,max(limits.x,limits.y));
      float stride=max(0.,b-a)/float(steps);
      float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      float phase=max(0.,dot(dir,normalize(sunSlope)));
      float light=0.,mist=0.;
      vec3 flash=vec3(0.);
      if(stride>0.){
        for(int i=0;i<steps;i++){
          vec3 p=start+dir*(a+(float(i)+jitter)*stride);
          float dock=ports?port(p):0.;
          mist+=dock;
          light+=windowLight(p)*(1.+.45*dock);
          if(lamps[0].power.r>0.){
            vec3 c=cone(lamps[0],p);
            if(cast0 && c.r>0.) c*=occluder(p,lampVP0,lamp0);
            flash+=c;
          }
          if(lamps[1].power.r>0.){
            vec3 c=cone(lamps[1],p);
            if(cast1 && c.r>0.) c*=occluder(p,lampVP1,lamp1);
            flash+=c;
          }
        }
      }
      float density=cab?.063+.075*phase*phase:.021;
      vec3 dust=light*sunlight*density*exposure+flash*.17+mist*vec3(.008,.010,.012)*exposure;
      gl_FragColor=vec4(dust*stride,distanceToEye);
    }`)
  const curve={value:0},halo={value:1}
  const composite=shader({...depthUniforms,...occlusion.uniforms,curve,halo,toneMappingExposure:{value:1},sceneTex:{value:frame.texture},shafts:{value:volume.texture},
    nearGlow:{value:bloom[0].texture},midGlow:{value:bloom[1].texture},farGlow:{value:bloom[2].texture},
    pixel:{value:new THREE.Vector2()}},daylight+occlusion.blend+`
    #include <tonemapping_pars_fragment>
    uniform int curve;
    uniform float halo;
    uniform sampler2D sceneTex,shafts,nearGlow,midGlow,farGlow;
    uniform vec2 pixel;
    vec3 soft(sampler2D source){
      vec2 stepUV=.78/vec2(textureSize(source,0));
      vec2 flip=stepUV*vec2(-1.,1.);
      return (texture2D(source,uv0+stepUV).rgb+texture2D(source,uv0-stepUV).rgb+
        texture2D(source,uv0+flip).rgb+texture2D(source,uv0-flip).rgb)*.25;
    }
    // Weight the low-resolution volume by distance. The mast and dashboard
    // should stay sharp even directly in front of a bright shaft of light.
    vec3 integrate(float distanceToEye){
      vec4 sum=vec4(0.);
      for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){
        vec4 v=texture2D(shafts,uv0+vec2(float(i),float(j))*pixel);
        float w=1./(1.+abs(v.a-distanceToEye)*4.);
        sum+=vec4(v.rgb,1.)*w;
      }
      return sum.rgb/max(2.,sum.a);
    }
    void main(){
      vec3 base=texture2D(sceneTex,uv0).rgb;
      float z=texture2D(depthTex,uv0).r;
      vec3 p=world(z);
      float d=length(p-world(0.));
      vec3 col=base;
      if(z<1.){
        col*=mix(ambientMask(z),1.,smoothstep(.72,1.3,max(base.r,max(base.g,base.b))));
        float sun=windowLight(p)*exposure*(cab?1.:.64);
        col+=sun*sunlight*(base*.89+.025);
        if(cab) col=mix(col,vec3(.39,.53,.61),min(.18,max(0.,d-3.)*.006));
        col+=integrate(d)*smoothstep(.8,2.,d)*(1.-min(col,vec3(1.)));
      }
      if(halo>0.) col+=halo*(soft(nearGlow)*.103+soft(midGlow)*.115+soft(farGlow)*.105);
      // Une seule courbe sur la composition HDR linéaire, avant le transfert sRGB.
      int mode=curve==3?int(uv0.x*3.):curve;
      if(mode==1) col=ACESFilmicToneMapping(max(col,vec3(0.)));
      else if(mode==2) col=AgXToneMapping(max(col,vec3(0.)));
      if(curve==3 && abs(fract(uv0.x*3.+.5)-.5)<1.5/float(textureSize(sceneTex,0).x)) col=vec3(.8);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`)
  composite.toneMapped=false
  let options=phase7.base
  function configure(mode,samples,bloomStrength,fx=phase7.base) {
    options=fx
    steps.value=fx.steps
    ports.value=fx.docks
    sideOpen.value=reliefDock.portal.visible
    curve.value=mode
    halo.value=bloomStrength
    if(frame.samples!==samples) {
      frame.dispose()
      frame.samples=samples
    }
  }
  const screenMesh=new THREE.Mesh(triangle,composite)
  screenMesh.frustumCulled=false
  screen.add(screenMesh)
  function pass(material,target) {
    screenMesh.material=material
    renderer.setRenderTarget(target)
    renderer.render(screen,lens)
  }
  function resize(w,h) {
    size.set(w,h)
    frame.setSize(w,h)
    const scaled=(target,f)=>target.setSize(Math.ceil(w*f),Math.ceil(h*f))
    scaled(reflected,Math.min(.5,640/w,480/h))
    scaled(volume,1/3)
    composite.uniforms.pixel.value.set(1/volume.width,1/volume.height)
    bloom.forEach((target,i)=>scaled(target,1/(4<<i)))
  }
  function updateBeacon(lamp,beam) {
    const shadow=beaconShadows[lamps.indexOf(lamp)]
    shadow.active.value=!!(beam?.intensity && beam.castShadow && renderer.shadowMap.enabled && beam.shadow.map)
    shadow.texture.value=shadow.active.value?beam.shadow.map.texture:null
    if(shadow.active.value) shadow.matrix.value.copy(beam.shadow.matrix)
    if(!beam?.intensity) {lamp.power.setScalar(0);return}
    lamp.origin.setFromMatrixPosition(beam.matrixWorld)
    lamp.axis.setFromMatrixPosition(beam.target.matrixWorld).sub(lamp.origin).normalize()
    lamp.power.copy(beam.color).multiplyScalar(beam.intensity/10)
  }
  function render(view,sun,beam,remote,north,south,wall,prepareStock,stockMirror,drawMain) {
    const {width,height}=renderer.domElement
    if(width!==size.x || height!==size.y) resize(width,height)
    view.updateWorldMatrix(true,false)
    // Un demi-tour dans la cour peut ramener la dalle à l'écran dès
    // cette image. Seule la caméra principale échantillonne le reflet.
    const visible=seesFloor(view)
    if(visible) {
      if(renderProbe.active) renderProbe.enter('reflection')
      reflect(view,prepareStock,stockMirror)
      if(renderProbe.active) renderProbe.enter('main')
    }
    try {
      mainPass.value=visible
      renderer.setRenderTarget(frame)
      drawMain(visible)
    } finally {
      mainPass.value=false
      renderer.setRenderTarget(null)
    }
    if(renderProbe.active) renderProbe.enter('post')
    invVP.multiplyMatrices(view.matrixWorld,view.projectionMatrixInverse)
    direction.subVectors(sun.position,sun.target.position)
    direction.divideScalar(direction.y)
    bounds.set(wall,north,south)
    depthUniforms.cab.value=!!view.isPerspectiveCamera
    depthUniforms.exposure.value=sun.intensity/1.95
    depthUniforms.shadowed.value=!!(renderer.shadowMap.enabled && sun.shadow.map)
    depthUniforms.shadeTex.value=sun.shadow.map?.texture || null
    depthUniforms.lightVP.value=sun.shadow.matrix
    updateBeacon(lamps[0],beam)
    updateBeacon(lamps[1],remote)
    occlusion.render(view,options.ao,placement.progress,width,height,pass)
    pass(scatter,volume)
    let source=frame
    if(halo.value>0) for(const target of bloom) {
      input.value=source.texture
      glow.uniforms.extract.value=source===frame
      tap.value.set(1.14/source.width,1.14/source.height)
      pass(glow,target)
      source=target
    }
    pass(composite,null)
    if(renderProbe.active) renderProbe.enter('main')
  }
  function dispose() {
    occlusion.dispose()
    floor.onBeforeCompile=originalCompile
    // Drop cached programs bound to the old planar target before another
    // immersive session creates a new one. The floor material is shared.
    floor.dispose()
    indirect.bind(floor)
    for(const resource of [frame,reflected,volume,...bloom,triangle,mirrorMaterial,glow,scatter,composite]) resource.dispose()
  }
  return {render,configure,dispose,reflect}
}

// Phase 5. The static lighting atlas spans both extensions, hall and garage
// in world metres. Keep skylight, ceiling lamps, optional LEDs and rack
// shelter in separate linear channels so a power cut costs no rebake.
function bakeWarehouseLight(width,height,count) {
  const north=northFor(count)
  const end=depotPlan.bottom
  const racks=storageRows.slice(0,count)
  const data=new Uint8Array(width*height*4)
  const smooth=THREE.MathUtils.smoothstep
  const worldX=i=>((i+.5)/width*2-1)*sideWall
  const worldZ=j=>annexNorth+(j+.5)/height*(depotPlan.bottom-annexNorth)
  // Separable footprint of each linear luminaire, including the first
  // diffuse bounce. Use the same positions as the visible fixtures.
  const ceiling=new Float32Array(width*height),upgrade=new Float32Array(width*height)
  function spill(mesh,target,reach) {
    const {x,z}=mesh.position
    if(z<north || z>end) return
    const radius=mesh.scale.x*.42
    const stripe=Float32Array.from({length:width},(_,i)=>{
      const dx=Math.max(0,Math.abs(worldX(i)-x)-radius)
      return Math.exp(-(dx*dx)/(reach*reach*1.35))
    })
    for(let j=0;j<height;j++) {
      const dz=(worldZ(j)-z)/reach
      if(Math.abs(dz)>3) continue
      const power=Math.exp(-dz*dz)
      for(let i=0;i<width;i++) target[j*width+i]+=stripe[i]*power
    }
  }
  for(const light of hallLamps) spill(light,ceiling,2.1)
  for(const group of upgradedPart.lighting)
    for(const light of group.children) if(light.isMesh) spill(light,upgrade,1.66)
  for(let j=0;j<height;j++) {
    const z=worldZ(j)
    const back=Math.min(...racks.map(row=>Math.abs(row.z-z)))-halfDepth
    for(let i=0;i<width;i++) {
      const x=Math.abs(worldX(i)),k=j*width+i
      const window=z>south?Math.min(end-z,worldX(i)-depotPlan.left,depotPlan.right-worldX(i)):
        Math.min(z-north,south-z,sideWall-x)
      const shelter=(1-smooth(back,-.26,1.23))*(1-smooth(x-rowHalfWidth,-.18,.88))
      data[k*4]=Math.round(255*(1-smooth(window,0,9)))
      data[k*4+1]=Math.round(255*Math.min(1,ceiling[k]))
      data[k*4+2]=Math.round(255*Math.min(1,upgrade[k]))
      data[k*4+3]=Math.round(255*shelter)
    }
  }
  return data
}

// scripts/sonder_hangar.py renders the empty building and filters it with
// Three r160 PMREM. One PNG transports six RGB16F maps without tone mapping.
function createIndirectLighting() {
  const source=new Image()
  let ready=false,enabled=false,layout=0,probes,atlas
  const fields=new Map(),materials=new Set()
  const uniforms={
    quaiField:{value:null},quaiAisle:{value:null},quaiDock:{value:null},quaiAnnex:{value:null},
    quaiBounds:{value:new THREE.Vector4()},quaiSupply:{value:new THREE.Vector4()},
    quaiZones:{value:new THREE.Vector4()}
  }
  if(location.protocol!=='about:' && location.search!=='?sondes') {
    source.onload=()=>{
      ready=source.naturalWidth===768 && source.naturalHeight===3072
      dirty=true
    }
    source.src='pbr/hangar-pmrem.png'
  }
  function load() {
    const c=document.createElement('canvas')
    c.width=768
    c.height=512
    const ctx=c.getContext('2d',{willReadFrequently:true})
    probes=Array.from({length:6},(_,index)=>{
      ctx.drawImage(source,0,512*index,768,512,0,0,768,512)
      const p=ctx.getImageData(0,0,768,512).data
      const raw=new Uint16Array(384*512*4)
      for(let i=0;i<384*512;i++) {
        const j=4*(i+Math.floor(i/384)*384)
        for(let k=0;k<3;k++) raw[4*i+k]=p[j+k] | (p[j+1536+k]<<8)
        raw[i*4+3]=0x3c00
      }
      const t=new THREE.DataTexture(raw,384,512,THREE.RGBAFormat,THREE.HalfFloatType)
      t.mapping=THREE.CubeUVReflectionMapping
      t.magFilter=t.minFilter=THREE.LinearFilter
      t.needsUpdate=true
      return t
    })
    atlas=new THREE.DataTexture(null,256,416)
    atlas.magFilter=atlas.minFilter=THREE.LinearFilter
    uniforms.quaiField.value=atlas
    uniforms.quaiBounds.value.set(-sideWall,annexNorth,2*sideWall,depotPlan.bottom-annexNorth)
  }

  // The legacy environment and the local probes have the same PMREM
  // dimensions. Blend reflected radiance per fragment, including instances.
  const environment=THREE.ShaderChunk.envmap_physical_pars_fragment
    .replace('textureCubeUV( envMap, worldNormal, 1.0 )','textureCubeUV( quaiAisle, worldNormal, 1.0 )')
    .replace('textureCubeUV( envMap, reflectVec, roughness )','quaiReflection( reflectVec, roughness )')
  function patch(shader) {
    // Three r160 caches multiple programs per material, but keeps only the
    // last uniform set. The uniform program ignores these extra bindings.
    Object.assign(shader.uniforms,uniforms)
    if(this.userData.surface==='guard') patchGuards(shader)
    if(!enabled) return
    shader.vertexShader=`
      varying vec3 vQuai;
      uniform vec4 quaiBounds;
      #ifdef QUAI_SLAB
        attribute vec2 quaiLightUv;
      #endif
    `+shader.vertexShader.replace('#include <worldpos_vertex>',`
      #include <worldpos_vertex>
      #ifdef QUAI_SLAB
        vQuai=vec3(quaiLightUv,worldPosition.y);
      #else
        vQuai=vec3((worldPosition.xz-quaiBounds.xy)/quaiBounds.zw,worldPosition.y);
      #endif
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <envmap_physical_pars_fragment>',`
      varying vec3 vQuai;
      uniform sampler2D quaiField,quaiAisle,quaiDock,quaiAnnex;
      uniform vec4 quaiBounds,quaiSupply,quaiZones;
      vec4 quaiReflection(vec3 dir,float rough) {
        vec4 sampleA=textureCubeUV(quaiAisle,dir,rough);
        #ifdef QUAI_REFLECTIVE
          vec2 p=quaiBounds.xy+vQuai.xy*quaiBounds.zw;
          float shipping=(1.-smoothstep(3.,10.,p.y-quaiZones.x))*smoothstep(7.,13.,abs(p.x));
          float receiving=smoothstep(8.,14.,-p.x)*(1.-smoothstep(3.,9.,abs(p.y-2.2)));
          float extra=quaiZones.z*smoothstep(9.,15.,p.x)*(1.-smoothstep(2.,6.,abs(p.y-quaiZones.w)));
          float dock=max(shipping,max(receiving,extra));
          float annex=quaiSupply.w*(1.-smoothstep(quaiZones.y-4.,quaiZones.y+2.,p.y));
          if(dock>0.) sampleA=mix(sampleA,textureCubeUV(quaiDock,dir,rough),dock);
          if(annex>0.) sampleA=mix(sampleA,textureCubeUV(quaiAnnex,dir,rough),annex);
        #endif
        return sampleA;
      }
    `+environment).replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      vec4 baked=texture2D(quaiField,vQuai.xy);
      float shelter=baked.a*(1.-smoothstep(3.8,5.85,vQuai.z));
      float up=inverseTransformDirection(normal,viewMatrix).y;
      float reach=1.-smoothstep(5.5,7.45,vQuai.z);
      float exposure=(.55+.45*up)*reach*(1.-.84*shelter);
      vec3 electric=baked.g*quaiSupply.x*vec3(.21,.194,.16)
                   +baked.b*quaiSupply.y*vec3(.33,.43,.52);
      vec3 windowLight=vec3(.085,.132,.18)*baked.r*quaiSupply.z;
      vec3 bounce=vec3(.098,.071,.044)*(.5-.5*up)*quaiSupply.z;
      reflectedLight.indirectDiffuse*=mix(.85,1.04,baked.r)*(1.-.51*shelter);
      reflectedLight.indirectDiffuse+=material.diffuseColor*
        (electric*exposure+(windowLight+bounce)*reach*(1.-.42*shelter));
    `)
  }
  function variant(m) {
    if(m.userData.surface==='guard') m.defines.QUAI_GUARD=1
    if(enabled) {
      m.defines.QUAI_BOUNCE=1
      if(m.userData.surface==='concrete') m.defines.QUAI_SLAB=1
      if(['chrome','metal','blade','lacquer','enamel','glass','guard','lens'].includes(m.userData.surface))
        m.defines.QUAI_REFLECTIVE=1
    } else {
      delete m.defines.QUAI_BOUNCE
      delete m.defines.QUAI_SLAB
      delete m.defines.QUAI_REFLECTIVE
    }
    m.needsUpdate=true
  }
  function release(e) {
    materials.delete(e.target)
    e.target.removeEventListener('dispose',release)
  }
  function bind(m) {
    if(!m.isMeshStandardMaterial) return
    if(!materials.has(m)) {
      materials.add(m)
      m.addEventListener('dispose',release)
      m.onBeforeCompile=patch
    }
    variant(m)
  }
  function configure(requested,outage) {
    const use=requested && ready
    if(use!==enabled) {
      enabled=use
      for(const m of materials) variant(m)
      if(!enabled) {
        atlas.dispose()
        for(const t of probes) t.dispose()
      } else if(probes) {
        // Three keeps the CPU data after dispose(). F5 must upload it
        // again even when the warehouse layout has not changed.
        atlas.needsUpdate=true
        for(const t of probes) t.needsUpdate=true
      }
    }
    if(!enabled) return
    if(!probes) load()
    if(layout!==rows.length) {
      layout=rows.length
      if(!fields.has(layout)) fields.set(layout,bakeWarehouseLight(atlas.image.width,atlas.image.height,layout))
      atlas.image.data=fields.get(layout)
      atlas.needsUpdate=true
    }
    const offset=outage?3:0
    uniforms.quaiAisle.value=probes[offset]
    uniforms.quaiDock.value=probes[offset+1]
    uniforms.quaiAnnex.value=probes[offset+2]
    uniforms.quaiSupply.value.set(outage?0:1,led.visible&&!outage?1:0,outage?.55:1,annex.visible?1:0)
    uniforms.quaiZones.value.set(north,expandedNorth,reliefDock.portal.visible?1:0,sideDockZ)
  }
  return {bind,configure,get enabled(){return enabled},get ready(){return ready}}
}
