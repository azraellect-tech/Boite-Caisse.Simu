// Local axes in the depot: +X forward, +Z right. The root always stays at
// floor level. Only the skeleton moves, never the player's collision volume.
const operatorStride=fast=>1.30+.54*fast
const operatorRun=speed=>THREE.MathUtils.smoothstep(speed,1.66,3.04)
// Le siège, les poignées et le volant sont définis dans le repère du
// châssis. Garder les prises au même endroit sur les deux postes LAN.
const cabFit={
  seat:-.325, floor:.520,
  wheel:{x:.330,y:1.206,z:-.180,angle:-.73,radius:.164,
    // Boule de direction commune au volant classique et au GLB.
    spinner:{x:-.132,y:.097,z:.060}},
  tiller:{
    x:.245,y:1.155,z:-.154,height:.092,grip:.147,
    // Les deux roues arrière braquent à l'opposé du virage et à des
    // angles différents. À 25° les deux poignées restent à portée
    // même lorsque le cariste se retourne en butée.
    angle(remote,input=remote?lanOther.steeringInput:steeringInput) {
      return -input*THREE.MathUtils.degToRad(25)
    }
  }
}
const outsideLayer=2
function heldTool(action) {
  if(!action || action.hands) return ''
  const task=action.id.split('-')[0]
  if(task==='strap' || task==='service' || task==='wrap' || task==='scan') return task
  if(action.tool==='scanner') return 'scan'
  if(action.tool==='film') return 'wrap'
  return task==='inspect'?'inspect':''
}
// Quick backward stroke of the tensioner, followed by its spring return.
const ratchetPull=u=>Math.sin(4*Math.PI*u)**2
// One reversible gesture in the operator's frame. Both hands reach back,
// the right pulls the folded jack around the hip, and the left catches it
// before the forks spring open. The actual grips come from the tool rig.
function pocketJack(action) {
  if(action?.id!=='jack-grab' && action?.id!=='jack-release') return null
  const t=action.id==='jack-grab'?action.progress:1-action.progress
  const {smoothstep,lerp}=THREE.MathUtils
  const ease=(a,b)=>smoothstep(t,a,b)
  const rear=ease(.01,.20)*(1-ease(.39,.63))
  const tug=ease(.14,.34)*(1-ease(.345,.418))
  const pop=ease(.34,.422)*(1-ease(.423,.565))
  const catchBar=ease(.56,.78)*(1-ease(.79,.85))
  const ready=ease(.56,.71)
  const bounce=ease(.856,.887)*(1-ease(.887,.929))
  const crouch=.041*rear+.12*tug+.151*catchBar+.04*bounce
  const roll=.033*rear-.079*pop
  const tilt=.235*rear+.084*tug-.249*pop+.12*ready+.168*catchBar
  const twist=.25*rear+.29*pop
  const {left,right}=jack.gesture(action.id,action.progress)
  const palm=(s,grip)=>{
    const reach=ease(.012,.153),behind=ease(.121,.24)
    const spring=s<0?ease(.33,.51):0
    const close=s<0?ease(.515,.695):ease(.29,.352)
    const x=lerp(-.016,-.317,reach)+(s<0?.399*ease(.376,.51):0)
    const y=.753+.109*behind-.119*tug+.49*spring
    const z=s*(.307+.094*Math.sin(Math.PI*reach)-.236*behind+.505*spring)
    grip.x=lerp(x,grip.x,close)
    grip.y=lerp(y,grip.y,close)
    grip.z=lerp(z,grip.z,close)
  }
  palm(-1,left)
  palm(1,right)
  return {left,right,rear,pop,crouch,roll,tilt,twist,t,
    take:ease(0,.086),grabbing:ease(.035,.22)*(1-ease(.42,.64))}
}
// Une seule carte rigide pour les deux caméras et les observateurs LAN.
// Départ vertical dans la poche, lecture en main, puis approche du capteur.
function operatorBadge(model,profile) {
  const {smoothstep,lerp}=THREE.MathUtils
  const {x,y,z,yaw}=badgeArt.anchor
  const anchor=new THREE.Vector3(),wrist=new THREE.Vector3(),offset=new THREE.Vector3()
  const rotation=new THREE.Quaternion(),hand=new THREE.Quaternion(),angles=new THREE.Euler()
  let card
  function pose(action) {
    if(card) card.visible=false
    if(!action) return null
    card=badgeArt.card(action.identity)
    if(card.parent!==model) model.add(card)
    const t=Math.min(action.progress,1-action.progress)
    const take=smoothstep(t,0,.116),lift=smoothstep(t,.106,.217)
    const raise=smoothstep(t,.157,.338),tap=smoothstep(t,.326,.466)
    const turn=smoothstep(t,.14,.342)
    // La carte coulisse dans l'étui avant que le poignet ne la retourne.
    const pocketY=.907+profile.rise
    card.visible=t>.103
    card.position.set(.181*profile.beltX+.074*lift+.134*raise,
      lerp(pocketY-.048+.155*lift,1.31,raise),.124*profile.beltZ+.039*lift-.112*raise)
    const arc=.96*Math.sin(Math.PI*smoothstep(t,.125,.325))
    card.rotation.set(-.756*raise,-Math.PI/2-.155*raise-arc,.078*raise,'YXZ')
    if(tap) {
      model.worldToLocal(anchor.set(x,y,z))
      model.getWorldQuaternion(rotation).invert()
      rotation.multiply(hand.setFromAxisAngle(THREE.Object3D.DEFAULT_UP,yaw))
      card.position.lerp(anchor,tap)
      card.position.y+=.015*Math.sin(tap*Math.PI)
      card.quaternion.slerp(rotation,tap)
    }
    // Pincer le bord droit entre le pouce et l'index. Remonter du
    // point de contact au poignet pour résoudre le coude et l'épaule.
    hand.setFromEuler(angles.set(0,Math.PI,lerp(-1.025,.61,turn),'YXZ'))
      .premultiply(card.quaternion)
    wrist.set(.066,.022,0).applyQuaternion(card.quaternion).add(card.position)
      .sub(offset.set(.116,.036,-.009).applyQuaternion(hand))
    return {hand,wrist,card,take,tap}
  }
  return {pose,dispose(){card?.removeFromParent()}}
}
// The cable follows the visible grip, including through a camera switch.
// When neither rig has the plug, it belongs to its stationary socket.
function operatorKey(slot) { return slot>1?'visitor'+slot:slot?'visitor':'uniform' }
function operatorPlug(guest=false,fuel=false) {
  const owner=uniforms.slot(guest)
  const view=operatorHands.view
  const rig=view?.root.visible && uniforms.slot(view.guest)===owner?view.plug:operatorPlug.models?.[owner]
  return rig?.grip.visible && rig.grip.parent.visible && rig.grip.userData.fuel===fuel?rig.grip:null
}
function plugRig(parent,eyes=false) {
  const grip=chargeVisual.plug(parent)
  if(eyes) grip.traverse(node=>node.layers.set(1))
  const {smoothstep,clamp}=THREE.MathUtils
  const socket=new THREE.Vector3(),axis=new THREE.Vector3()
  const insert=new THREE.Quaternion(),inverse=new THREE.Quaternion()
  const right=grip.position,left=new THREE.Vector3(),handle=new THREE.Vector3()
  // A single reversible path. Withdraw straight along the pins before
  // bringing the plug across the body and cradling it in the left hand.
  function pose(action,swing) {
    chargeVisual.setGrip(grip,!!action.fuel)
    const take=action.id==='plug-take' || action.id==='plug-disconnect'
    // Hold the trigger during filling. A charging plug stays in the socket instead.
    const filling=action.fuel && action.id==='plug-connect'
    const t=!action.socket?1:take?action.progress:1-action.progress*(filling?.6:1)
    const grasp=smoothstep(t,0,.32)
    const work=smoothstep(t,.04,.35)*(1-smoothstep(t,.52,.94))
    grip.visible=t>=.4
    if(eyes) right.set(.405,-.159-.36*(1-grasp)+swing,.208)
    else right.set(.344+.018*swing,1.218-.032*swing*swing,.115)
    grip.rotation.set(.015,.39,eyes?-.10:-.14,'YXZ')
    if(work) {
      const {x,y,z,yaw}=action.socket
      insert.setFromAxisAngle(THREE.Object3D.DEFAULT_UP,-yaw)
      const pull=.117*smoothstep(t,.426,.61)
      axis.set(.205+pull,.046,0).applyQuaternion(insert)
      parent.worldToLocal(socket.set(x,y,z).sub(axis))
      insert.premultiply(parent.getWorldQuaternion(inverse).invert())
      right.lerp(socket,work)
      grip.quaternion.slerp(insert,work)
    }
    left.set(.108,-.038,-.038).applyQuaternion(grip.quaternion).add(right)
    // Let the shoulders follow the hands at the edge of the usable range.
    // Keep the rear boot planted; the other foot steps into the lunge.
    const lean=clamp((Math.max(left.x,right.x)-.36)*1.25,0,1.14)*Math.sqrt(work)
    handle.set(-.036,-.042,0).applyQuaternion(grip.quaternion).add(right)
    return {left,right:handle,grasp,work,lean}
  }
  return {grip,pose}
}
// The upper left 256 × 512 texels of each body atlas contain all the
// fabrics and fittings. Inset UVs leave a gutter for filtered mip levels.
// The indices 5–11 belong to skin, hair and the women's swim panels.
const uniformTiles={
  cloth:0,leather:1,plastic:2,tape:3,dermis:4,metal:12,rubber:13,straw:14,
  knit:15,canvas:16,stitch:17,mesh:18,satin:19,elastic:20
}
const uniformRects=[]
function operatorFabric() {
  const size=256,height=512,albedo=new Uint8ClampedArray(size*height*4).fill(255)
  const surface=new Uint8ClampedArray(albedo.length)
  const {sin,cos,abs,min,max,PI}=Math
  let seed=7141
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
  // Red is height, green roughness, blue metallic. Keep highlights out of
  // the pigment. Even polished steel retains a little diffuse response in
  // the fitting room, which has lights but no environment map.
  function tile(id,x0,y0,w,h,paint) {
    uniformRects[id]=[x0+6,y0+6,w-12,h-12]
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      const i=4*((y+y0)*size+x+x0)
      const [dye,bump,rough,metal=0]=paint(x,y,noise())
      albedo[i]=albedo[i+1]=albedo[i+2]=dye
      surface[i]=bump
      surface[i+1]=rough
      surface[i+2]=metal
      surface[i+3]=255
    }
  }
  const m=uniformTiles
  // Diagonal twill, double-thread basket weave, vertical ribs and an
  // open, staggered safety mesh. Patterns are derived in rest space.
  tile(m.cloth,0,0,128,128,(x,y,n)=>{
    const twill=cos((x-2*y)*PI/3),slub=sin(.63*x+.11*sin(y*.41))+sin(.35*y)
    return [224+23*twill+6*slub+29*n,128+49*twill+28*n,207-18*twill+18*n]
  })
  tile(m.canvas,128,0,128,128,(x,y,n)=>{
    const warp=cos(x*PI*.5),weft=cos(y*PI*.5)
    const thread=warp*weft+.4*cos((x+y)*PI*.25)
    const check=x%20<2 || y%20<2
    return [222+28*thread+32*n-(check?20:0),124+44*thread+27*n+(check?37:0),202+17*thread+24*n]
  })
  tile(m.knit,0,128,128,128,(x,y,n)=>{
    const rib=cos(x*PI/4),stitch=cos(y*1.52-2.2*abs(sin(x*PI/8)))
    return [217+22*rib+16*stitch+24*n,126+42*rib+31*stitch+18*n,224-16*rib+21*n]
  })
  tile(m.mesh,128,128,128,128,(x,y,n)=>{
    // Narrow staggered apertures in a fine yellow safety mesh.
    const dx=(x+2*(y>>2))%4-2,dy=y%4-2
    const hole=max(0,1-(dx*dx+.59*dy*dy)/1.14)
    return [239-84*hole+26*n,155-93*hole+41*n,187+45*hole+29*n]
  })
  tile(m.leather,0,256,128,64,(x,y,n)=>{
    const crease=abs(sin(.44*x+.92*sin(y*.43))+cos(.65*y+.21*x))
    const grain=min(1,crease*2.7)+n*.45
    return [190+53*grain,81+65*grain,181-46*grain+24*n]
  })
  tile(m.straw,128,256,128,64,(x,y,n)=>{
    const band=(y>>2)%2,twist=cos((x+(band?y:-y))*PI*.32)
    const braid=twist-(y%4===0?.95:0)
    return [225+28*braid+32*n,139+51*braid+21*n,193-15*braid+12*n]
  })
  tile(m.tape,0,320,128,64,(x,y,n)=>{
    const facets=cos((x+y)*PI/3)*cos((x-y)*PI/3)
    return [243+13*facets,127+16*facets+10*n,92+26*facets+17*n,55]
  })
  tile(m.satin,128,320,128,64,(x,y,n)=>{
    const yarn=sin(x*PI*.67+.5*cos(.3*y))
    return [235+14*yarn+17*n,126+26*yarn+16*n,127+24*yarn+17*n]
  })
  tile(m.stitch,0,384,128,64,(x,y,n)=>{
    const dy=(y-32)/16,dx=((x+1)%10-5)/4
    const thread=max(0,1-dy*dy-dx**4)
    return [123+131*min(1,thread*3)+n*16,85+130*thread+9*n,205-48*thread+10*n]
  })
  // Elastic on the men's swimsuit keeps a neutral white dye multiplier.
  tile(m.elastic,128,384,128,64,(x,y,n)=>[255,128+38*sin((x+y)*PI*.5)+n*24,146+n*36])
  tile(m.metal,0,448,64,64,(x,y,n)=>{
    const brush=cos(y*8.6+.1*sin(.16*x))
    return [239+9*brush+9*n,128+8*brush+9*n,80+16*brush+17*n,196]
  })
  tile(m.rubber,64,448,64,64,(x,y,n)=>{
    const tread=cos((x+y)*.79)+cos((x-y)*.79)>1
    return [224+n*29-(tread?41:0),129+n*53-(tread?63:0),186+36*n+(tread?27:0)]
  })
  tile(m.dermis,128,448,64,64,(x,y,n)=>[255,128+11*n,186+15*n])
  tile(m.plastic,192,448,64,64,(x,y,n)=>[250+n*10,128+24*n,105+29*n])
  return {albedo,surface}
}

function operatorSkin(base,woman=false) {
  const size=1024,albedo=new Uint8ClampedArray(size*size*4).fill(255)
  const surface=new Uint8ClampedArray(albedo.length)
  const {max,abs,sin,floor}=Math
  const {smoothstep}=THREE.MathUtils
  let seed=71439
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  // Low-frequency complexion and high-frequency pores are independent.
  // Leave the raised pores slightly more matte than their surroundings.
  const cells=Float32Array.from({length:128*128},()=>random()-.5)
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const k=4*(y*size+x),cell=(y>>3)*128+(x>>3)
    const u=(x%8)/8,v=(y%8)/8
    const a=cell%16384,b=(cell+128)%16384
    const clouds=(1-v)*((1-u)*cells[a]+u*cells[(a+1)%16384])+v*((1-u)*cells[b]+u*cells[(b+1)%16384])
    const grain=random()-.5,pore=random()>.957?1:0
    const warmth=clouds*11+grain*12-pore*16
    albedo[k]=247+warmth*.58
    albedo[k+1]=246+warmth
    albedo[k+2]=245+warmth*.92
    surface[k]=128+grain*28-31*pore
    surface[k+1]=159+clouds*19+grain*29+19*pore
    surface[k+3]=255
  }
  for(let y=0;y<512;y++) {
    const offset=y*size*4
    surface.set(base.surface.subarray(y*1024,y*1024+1024),offset)
    albedo.set(base.albedo.subarray(y*1024,y*1024+1024),offset)
  }
  function mark(x,y,alpha) {
    const k=4*(y*size+x)
    albedo[k]*=1-.86*alpha
    albedo[k+1]*=1-.91*alpha
    albedo[k+2]*=1-.81*alpha
    surface[k]+=alpha*54
    surface[k+1]+=alpha*38
  }
  // A fine, tapering stroke with sub-texel coverage. Follow local growth
  // direction rather than distributing dark points across the skin.
  function strand(x,y,dx,dy,bow,strength) {
    const count=Math.ceil(Math.hypot(dx,dy)*1.14)
    for(let i=0;i<count;i++) {
      const t=i/count,p=x+dx*t+4*t*(1-t)*bow,q=y+dy*t
      const l=floor(p),j=floor(q),u=p-l,v=q-j,f=strength*(1-.83*t)
      mark(l,j,(1-u)*(1-v)*f)
      mark(l+1,j,u*(1-v)*f)
      mark(l,j+1,(1-u)*v*f)
      mark(l+1,j+1,u*v*f)
    }
  }
  // Face landmarks use the same local coordinates as the sculpt, with
  // a narrow bridge, a softer T-zone and warmer cheeks below the eyes.
  function femaleSkin() {
    for(let y=628;y<947;y++) for(let x=320;x<705;x++) {
      const t=abs(x-512)/176
      const d=81*sin(.49*t+.82*t*t),h=(y-660)/1.62,k=4*(y*size+x)
      const fade=1-smoothstep(t,.82,1)
      const spot=(z,level,w,r)=>max(0,1-((d-z)/w)**2-((h-level)/r)**2)**2*fade
      const cheek=spot(47,76,34,24)
      const nose=spot(0,68,17,15)
      const arch=spot(33,107,21,12)
      const warm=cheek+.7*nose+.55*arch
      const freckles=cheek*max(0,random()-.94)*2
      albedo[k]*=1-.015*warm-freckles
      albedo[k+1]*=1-.16*warm-freckles
      albedo[k+2]*=1-.09*warm-freckles
      surface[k+1]+=13*arch-26*spot(0,89,21,55)-18*spot(37,84,24,18)-11*spot(0,135,56,39)
    }
    // A soft change of gloss over the collarbones and a warm, shallow
    // navel. The contours and actual shading come from the mesh.
    for(let y=108;y<502;y++) for(let x=342;x<683;x++) {
      const k=4*(y*size+x),d=abs(x-512),h=(y-26)/.93
      const navel=max(0,1-(d/5)**2-((h-153)/8)**2)
      const clavicle=max(0,1-((h-446-.19*d)/16)**2)*(1-smoothstep(d,66,136))
      albedo[k]*=1-.12*navel
      albedo[k+1]*=1-.22*navel
      albedo[k+2]*=1-.21*navel
      surface[k+1]+=12*navel-13*clavicle
      surface[k]-=28*navel
    }
    // Thin irregular fibres run along each lock. A narrow, polished
    // ridge catches the moving light without baking a highlight into it.
    const threads=Float32Array.from({length:256},()=>random())
    for(let y=535;y<1024;y++) for(let x=0;x<256;x++) {
      const k=4*(y*size+x),s=x+1.6*sin(.03*x+.017*y)+.45*sin(.25*x+.023*y)
      const i=floor(s),t=s-i
      const grain=threads[i&255]*(1-t)+threads[(i+1)&255]*t
      const wave=sin(s*.42)+.45*sin(s*1.03)
      const value=172+63*grain+22*wave
      albedo[k]=value+14
      albedo[k+1]=value-5
      albedo[k+2]=value-2
      surface[k]=93+grain*68+12*wave
      surface[k+1]=148-42*grain-8*wave
    }
    // The stretch weave keeps the player's two dyes, with a tighter
    // stitch and a softer sheen than the heavier work jacket.
    for(let y=0;y<512;y++) for(let x=780;x<1024;x++) {
      const k=4*(y*size+x),stitch=sin((x+y)*1.57)+.46*sin((x-y)*2.09)
      albedo[k]=albedo[k+1]=albedo[k+2]=255
      surface[k]=128+31*stitch
      surface[k+1]=146+16*stitch+random()*11
    }
  }
  function maleSkin() {
    // The chest fans away from the sternum. A narrower trail descends
    // from the navel. The colour of the garment remains independent.
    for(let i=0;i<2350;i++) {
      const s=random()<.5?1:-1
      const d=137*random()**1.5,h=306+136*random()+d*.16
      if(h>439-d*.07 || (h<334 && d>70) || (d-107)**2+(h-337)**2<170) continue
      const length=4+random()*11
      const density=smoothstep(h,303,351)*(1-smoothstep(h,405,451))*(1-smoothstep(d,100,137))
      strand(512+s*d,26+.93*h,s*length*(.23+random()*.72),
        length*((h-359)/90-.4-random()*.47),s*(random()-.28)*3,(.13+random()*.33)*density)
    }
    for(let i=0;i<1030;i++) {
      const h=32+random()*277,d=(random()-.5)*(h<149?88:40)
      if(random()>1-abs(d)/47 || (h>152 && random()>.28)) continue
      strand(512+d,26+.93*h,d*.14+(random()-.5)*3,-3-random()*9,random()*2-1,.12+.25*random())
    }
    // Subtle colour and roughness changes at the areolae.
    for(const s of [-1,1]) for(let y=-13;y<=13;y++) for(let x=-13;x<=13;x++) {
      const k=4*((339+y)*size+512+s*107+x)
      const r=Math.hypot(x,y*1.12)+random()-.5
      const disk=1-smoothstep(r,6,11),centre=1-smoothstep(r,1,4)
      albedo[k]*=1-.24*disk-.13*centre
      albedo[k+1]*=1-.44*disk-.12*centre
      albedo[k+2]*=1-.36*disk-.1*centre
      surface[k]+=17*disk+62*centre
      surface[k+1]-=27*disk
    }
    // The beard fades into the temples and leaves the lips clear. Short
    // stubble, cheek colour and the T-zone use separate roughness values.
    for(let y=628;y<947;y++) for(let x=320;x<705;x++) {
      const z=abs(x-512)*.5,h=(y-660)/1.62,k=4*(y*size+x)
      const cheek=max(0,1-((z-48)/30)**2-((h-76)/24)**2)
      const tzone=max(0,1-(z/24)**2-((h-92)/68)**2)
      const edge=18+26*(z/81)**2+21*smoothstep(z,65,84)
      const jaw=1-smoothstep(h,edge-5,edge+8)
      const lip=smoothstep(h,42,49)*(1-smoothstep(h,51,59))*(1-smoothstep(z,20,30))
      const beard=max(jaw,lip*.65)*(1-smoothstep(z,76,92))
      albedo[k]*=1-.18*beard
      albedo[k+1]*=1-.105*beard-.09*cheek
      albedo[k+2]*=1-.046*beard-.065*cheek
      surface[k+1]+=beard*22-24*tzone
      if(random()<beard*.18) strand(x,y,(x-512)*.005+random()-.5,-.7-1.5*random(),0,.15+random()*.42)
    }
    // Arms, shins and thighs have independent flow fields. Keep the
    // density low around the elbows, the knees and the leg openings.
    for(const [cx,bottom,top,n] of [[896,51,433,1660],[896,603,964,2650],[128,580,912,1980]]) {
      for(let j=0;j<n;j++) {
        const h=random(),x=random()*202-101
        if(random()>.75*(1-smoothstep(abs(x),77,101))*sin(h*Math.PI)**.45) continue
        const bend=x*.014+random()*1.7-.85
        strand(cx+x,bottom+(top-bottom)*h,bend*2,-6-12*random(),bend*.54,.1+random()*.21)
      }
    }
  }
  if(woman) femaleSkin()
  else maleSkin()
  function texture(bytes,name) {
    const map=new THREE.DataTexture(new Uint8Array(bytes.buffer),size,size)
    map.name=name
    map.anisotropy=4
    map.magFilter=THREE.LinearFilter
    map.minFilter=THREE.LinearMipmapLinearFilter
    map.generateMipmaps=map.needsUpdate=true
    return map
  }
  const packed=texture(surface,'Cariste · relief, rugosité, métal')
  return new THREE.MeshStandardMaterial({vertexColors:true,map:texture(albedo,'Cariste · pigmentation'),
    bumpMap:packed,bumpScale:.00075,roughness:1,roughnessMap:packed,metalness:1,metalnessMap:packed})
}

// Two garment panels share a loop of vertices on the joint. Interpolate
// their rotations about that joint, in the local frame of each panel.
// This keeps the fabric continuous even with a twisting forearm, without
// moving the bones, the shoe soles or the tool sockets.
function drapeJoint(parent,child,width,shoulder=false) {
  const a=parent.geometry,b=child.geometry,edge=b.userData.edge
  const p=new THREE.Vector3(),n=new THREE.Vector3(),other=new THREE.Vector3()
  const blend=new THREE.Quaternion(),last=new THREE.Quaternion(0,0,0,0)
  const proximal=new THREE.Quaternion(0,0,0,0)
  const offset=child.position.y
  function panel(mesh,upper) {
    const rest=mesh.geometry.attributes
    // Each side needs independent working buffers. Keep the original
    // lower sleeve for the camera-local hands in first person.
    const g=mesh.geometry=mesh.geometry.clone()
    // WebGL caches the sphere calculated at first use. Enclose the bend
    // through its range of motion, even if the first pose was seated.
    g.computeBoundingSphere()
    g.boundingSphere.radius+=upper?.14:.08
    const {position,normal}=g.attributes
    position.setUsage(THREE.DynamicDrawUsage)
    normal.setUsage(THREE.DynamicDrawUsage)
    const pivot=upper?offset:0
    const bands=new Map(),socket=new Map(),start=upper?0:edge
    const add=(band,w,i)=>{
      if(!band.has(w)) band.set(w,[])
      band.get(w).push(i)
    }
    for(let i=0;i<position.count;i++) {
      const y=position.getY(i)-pivot
      const t=THREE.MathUtils.smoothstep(y,-width,width)
      const w=upper?1-t:t
      if(w>0) add(bands,w,i)
      else if(upper) {
        // Fix the trouser waistband to the pelvis. A more gradual mix
        // across the shoulder lets the sleeve roll under the jacket.
        const h=position.getY(i)
        let weight=shoulder?.76*THREE.MathUtils.smoothstep(h,-.105,.056):
          THREE.MathUtils.smoothstep(h,-.233,-.082)
        const z=Math.abs(parent.position.z+position.getZ(i))
        if(!shoulder && z<1e-6) weight=1
        else if(!shoulder && a.userData.swim) {
          // Pin the centre seam and feather into the free leg. The same
          // weights apply on both sides of the binding, even when seated.
          const hip=THREE.MathUtils.smoothstep(h,-.227,.012)
          const seam=THREE.MathUtils.smoothstep(h,-.16,-.091)*(1-THREE.MathUtils.smoothstep(z,0,.087))
          weight=Math.round(64*Math.max(hip,seam))/64
        }
        if(weight>0) add(socket,weight,i)
      }
    }
    const rows=[...bands],top=[...socket]
    function deform(q,groups,pivot,signed) {
      // Spherical interpolation on each cross section keeps the outer
      // circumference of an elbow from collapsing under a tight bend.
      const k=q.w<0?-signed:signed
      target.set(k*q.x,k*q.y,k*q.z,Math.abs(q.w))
      for(const [w,indices] of groups) {
        blend.identity().slerp(target,w)
        for(const i of indices) {
          p.fromBufferAttribute(rest.position,i)
          p.y-=pivot
          p.applyQuaternion(blend)
          position.setXYZ(i,p.x,p.y+pivot,p.z)
          if(i>=start && i<start+16) n.copy(stitch[i-start])
          else n.fromBufferAttribute(rest.normal,i)
          n.applyQuaternion(blend)
          normal.setXYZ(i,n.x,n.y,n.z)
        }
      }
    }
    return function pose(bend,roll) {
      if(bend) deform(child.quaternion,rows,pivot,upper?1:-1)
      if(upper && roll) deform(parent.quaternion,top,0,-1)
      if(bend || upper && roll) position.needsUpdate=normal.needsUpdate=true
    }
  }
  // Match normals at the stitch as well as coordinates, otherwise
  // a directional light reveals a dark ring even with a closed seam.
  const stitch=[]
  for(let i=0;i<16;i++) {
    n.fromBufferAttribute(a.attributes.normal,i)
    n.add(other.fromBufferAttribute(b.attributes.normal,edge+i)).normalize()
    stitch.push(n.clone())
  }
  const target=new THREE.Quaternion()
  const upper=panel(parent,true),lower=panel(child,false)
  return {
    pose() {
      // Even at the end of a fall, keep the half-angle dot threshold
      // tight enough for the normals on both sides to agree to 1e-5.
      const bend=Math.abs(last.dot(child.quaternion))<1-1e-12
      const roll=Math.abs(proximal.dot(parent.quaternion))<1-1e-12
      if(!bend && !roll) return
      upper(bend,roll)
      if(bend) {
        lower(true,false)
        last.copy(child.quaternion)
      }
      if(roll) proximal.copy(parent.quaternion)
    },
    dispose() {
      parent.geometry.dispose()
      child.geometry.dispose()
    }
  }
}


// The root of the trunk shares the waist with the pelvis. Blend out
// that constraint over the abdomen so a lean cannot push the skin
// through the waistband. Only the rows below the ribcage need updates.
function drapeWaist(chest,woman) {
  const rest=chest.geometry.attributes
  const g=chest.geometry=chest.geometry.clone()
  g.computeBoundingSphere()
  g.boundingSphere.radius+=.1
  const {position,normal}=g.attributes
  position.setUsage(THREE.DynamicDrawUsage)
  normal.setUsage(THREE.DynamicDrawUsage)
  const rows=new Map(),start=woman?.104:.066
  for(let i=0;i<position.count;i++) {
    const t=1-THREE.MathUtils.smoothstep(position.getY(i),start,.245)
    if(!t) continue
    if(!rows.has(t)) rows.set(t,[])
    rows.get(t).push(i)
  }
  const weights=[...rows],vector=new THREE.Vector3()
  const turn=new THREE.Quaternion(),inverse=new THREE.Quaternion()
  const last=new THREE.Quaternion()
  let lastY
  return {
    pose() {
      if(lastY===chest.position.y && last.equals(chest.quaternion)) return
      lastY=chest.position.y
      last.copy(chest.quaternion)
      inverse.copy(chest.quaternion).invert()
      for(const [w,indices] of weights) {
        turn.identity().slerp(inverse,w)
        for(const i of indices) {
          vector.fromBufferAttribute(rest.position,i)
          vector.y-=w*chest.position.y
          vector.applyQuaternion(turn)
          position.setXYZ(i,vector.x,vector.y,vector.z)
          vector.fromBufferAttribute(rest.normal,i).applyQuaternion(turn)
          normal.setXYZ(i,vector.x,vector.y,vector.z)
        }
      }
      position.needsUpdate=normal.needsUpdate=true
    },
    dispose(){g.dispose()}
  }
}


// The roots turn with the head, the lengths follow the shoulder blades.
// Use a private geometry per rig and absolute rest positions so a fall,
// a remote pose and a change of camera do not leave residual rotations.
function drapeHair(head) {
  const {start,end}=head.geometry.userData.hair
  const rest=head.geometry.attributes
  const g=head.geometry=head.geometry.clone()
  const {position,normal}=g.attributes
  const bands=new Map()
  for(let i=start;i<end;i++) {
    const w=Math.round(32*(1-THREE.MathUtils.smoothstep(position.getY(i),-.044,.078)))
    if(!w) continue
    if(!bands.has(w)) bands.set(w,[])
    bands.get(w).push(i)
  }
  g.computeBoundingSphere()
  g.boundingSphere.radius+=.42
  position.setUsage(THREE.DynamicDrawUsage)
  normal.setUsage(THREE.DynamicDrawUsage)
  const p=new THREE.Vector3(),spin=new THREE.Quaternion(),inverse=new THREE.Quaternion()
  const last=new THREE.Quaternion(0,0,0,0)
  return {
    pose() {
      if(last.equals(head.quaternion)) return
      last.copy(head.quaternion)
      inverse.copy(last).invert()
      for(const [w,indices] of bands) {
        spin.identity().slerp(inverse,w/32)
        for(const i of indices) {
          p.fromBufferAttribute(rest.position,i).applyQuaternion(spin)
          position.setXYZ(i,p.x,p.y,p.z)
          p.fromBufferAttribute(rest.normal,i).applyQuaternion(spin)
          normal.setXYZ(i,p.x,p.y,p.z)
        }
      }
      for(const attr of [position,normal]) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(start*3,(end-start)*3)
        attr.needsUpdate=true
      }
    },
    dispose(){g.dispose()}
  }
}

function createOperator(guest=false,preview=null) {
  const {sin,cos,PI}=Math
  const link=.415,ankle=.084,hip=.907
  const owner=uniforms.slot(guest),key=operatorKey(owner),look=preview || uniforms.current(guest)
  const profile=operatorBuild(look)
  // The studio never overwrites either live operator's suit. A change of
  // clothing replaces one cached set, including the first person sleeves.
  if(!preview && createOperator[key]?.look!==look) {
    createOperator[key]?.dispose()
    createOperator[key]=tailor()
  }
  const {parts,material,mitts,dispose}=preview?tailor():createOperator[key]
  const model=new THREE.Group(),pelvis=new THREE.Group()
  model.name='Cariste 07'
  model.userData.guest=owner>1?owner:!!owner
  model.userData.slot=owner
  model.add(pelvis)
  function joint(parent,key,x,y,z) {
    const mesh=new THREE.Mesh(parts[key],material)
    mesh.position.set(x,y,z)
    mesh.name=key
    mesh.castShadow=mesh.receiveShadow=true
    parent.add(mesh)
    return mesh
  }
  // The waistline and the trouser cut can move independently of the
  // steering, seat and ankle sockets. The same offsets fit the holsters.
  const chest=joint(pelvis,'veste',0,0,0)
  joint(pelvis,'bassin',0,0,0)
  const head=joint(chest,'casque',0,.586,0)
  const belt=joint(pelvis,'ceinture',0,profile.rise,0)
  const scanner=joint(belt,'scan',-.173*profile.beltX,-.025,.183*profile.beltZ)
  scanner.rotation.set(-.04,-.26,.105,'YXZ')
  const reel=joint(belt,'wrap',-.167*profile.beltX,-.013,-.179*profile.beltZ)
  const shoulderWidth=profile.shoulders
  // Leave room for the tool belt when the hands swing past the hips.
  const swim=look.top[0]===18
  const armRest=swim?(look.body?.254:.22):profile.armRest
  const drapes=swim?[drapeWaist(chest,look.body)]:[]
  if(head.geometry.userData.hair) drapes.push(drapeHair(head))
  const sides=[-1,1].map(s=>{
    const thigh=joint(pelvis,'cuisse'+s,0,0,s*profile.leg)
    const shin=joint(thigh,'pantalon',0,-link,0)
    const boot=joint(shin,look.shoes[0]===18?'chaussure'+s:'chaussure',0,-link,0)
    const arm=joint(chest,'manche',0,.441,s*shoulderWidth)
    const glove=joint(arm,'gant'+s,0,-.282,0)
    drapes.push(drapeJoint(arm,glove,.112,true),drapeJoint(thigh,shin,.152))
    const fit=workGloves.sew(glove,s)
    glove.children[0].material=mitts.material
    return {s,thigh,shin,boot,arm,glove,fit}
  })
  const {smoothstep,clamp,lerp}=THREE.MathUtils
  const axis=new THREE.Vector3(),twist=new THREE.Quaternion()
  const target=new THREE.Vector3(),inverse=new THREE.Quaternion()
  const down=new THREE.Vector3(0,-1,0),guide=new THREE.Vector3()
  const upper=new THREE.Quaternion(),lower=new THREE.Quaternion()
  const tool=new THREE.Mesh(parts.scan,material)
  tool.castShadow=tool.receiveShadow=true
  model.add(tool)
  const left=new THREE.Vector3(),gripAxis=new THREE.Vector3()
  // Only the local eye omits the helmet. On foot the close-up grips take
  // over from the world arms, which still belong in shadows and mirrors.
  let closeHands=false
  function viewpoint(eyes,handRig) {
    head.layers.set(eyes?outsideLayer:0)
    if(closeHands===handRig) return
    closeHands=handRig
    const set=node=>node.layers.set(handRig?outsideLayer:0)
    for(const {arm} of sides) arm.traverse(set)
    set(tool)
    if(feed) set(feed.mesh)
    if(plug) plug.grip.traverse(set)
  }
  let time=0,walk=0,fast=0,gaze=0,nod=0,bank=0,feed,rag,plug,badgeRig
  function pose(steps,speed,dt,look=0,pitch=0,turn=0,seat=0,side=1,action=null,fall=null,tiller=null,descent=null,steering=0,command=null) {
    time+=dt
    if(plug) plug.grip.visible=false
    const showing=action?.id==='badge' && !seat && !fall
    if(showing && !badgeRig) badgeRig=operatorBadge(model,profile)
    const badge=badgeRig?.pose(showing?action:null)
    if(fall && fall.t<4.2) {
      if(!rag || fall.t<rag.t || fall.force!==rag.force || fall.side!==rag.side)
        rag=knockdown(fall.force,fall.side)
      tool.visible=false
      if(feed) feed.mesh.visible=false
      belt.visible=scanner.visible=reel.visible=true
      walk=fast=gaze=nod=bank=0
      for(const limb of sides) limb.fit('free')
      rag.play(fall.t)
      for(const fabric of drapes) fabric.pose()
      rag.settle(fall.t)
      return
    }
    if(rag) {
      rag=null
      pelvis.quaternion.identity()
      pelvis.position.set(0,hip,0)
    }
    const hands=action?.hands
    const job=action && !seat && !hands? action.id.split('-')[0]:''
    const progress=action?.progress || 0
    const pocket=!seat && pocketJack(action)
    const active=job && job!=='idle' && job!=='plug' && !pocket && !badge
    const implement=!seat && heldTool(action)
    if(!closeHands) showScannerScreen(tool,action,0)
    const use=active?smoothstep(progress,0,.16)*(1-smoothstep(progress,.86,1)):0
    const stroke=sin(PI*progress*4),pull=ratchetPull(progress)
    const placing=job==='wrap',binding=job==='strap'
    const tension=(binding || placing) && use>.36
    const carry=implement==='scan' || implement==='wrap'
    const edge=(placing || binding)?controlDesk.reach(action.id,model):.51
    const low=job==='strap' || job==='wrap' || job==='inspect' || job==='service'
    tool.visible=false
    if(feed) feed.mesh.visible=false
    const response=1-Math.exp(-dt*16)
    const seated=smoothstep(seat,.62,1)
    const climb=smoothstep(seat,.03,.38)*(1-smoothstep(seat,.64,1))
    // Le premier appui amortit la descente. Le second pied arrive
    // ensuite, pendant que le cariste se redresse.
    const elapsed=1-seat
    const landing=descent?smoothstep(elapsed,.625,.74)*(1-smoothstep(elapsed,.74,.96)):0
    const checkStep=descent?smoothstep(elapsed,0,.24)*(1-smoothstep(elapsed,.46,.91)):0
    const free=1-smoothstep(seat,0,.24)
    walk+=response*(Math.min(1,speed/1.16)-walk)
    fast+=response*(operatorRun(speed)-fast)
    gaze+=response*(clamp(look,-1.69,1.69)-gaze)
    nod+=response*(clamp(pitch,-1.03,.86)-nod)
    bank+=response*(clamp(turn/4,-1,1)-bank)
    // Both views sample the same gait, including an interpolated LAN step.
    const stride=operatorStride(fast),cycle=steps%1
    const moving=walk*free
    const swing=cos(2*PI*(cycle+.07*fast))*moving
    if(job==='plug' && !plug) {
      plug=plugRig(model)
      if(closeHands) plug.grip.traverse(node=>node.layers.set(outsideLayer))
      ;(operatorPlug.models??=[])[owner]=plug
    }
    const cable=job==='plug'?plug.pose(action,swing):null
    const bendToSocket=cable?.work || 0
    // Garder le cou en arrière de la caméra. Ne se pencher davantage
    // que si l'accès au lecteur est encombré.
    const lean=cable?.lean || (badge?badge.tap*(.078+.18*smoothstep(badge.wrist.x,.54,.67)):0)
    const breath=.5-.5*cos((2.94+.34*fast)*time)
    const shift=.018*sin(2*PI*cycle)*moving-.028*side*climb+(pocket?.roll || 0)+
      (cable?clamp(.19*(cable.right.z+cable.left.z),-.085,.085)*bendToSocket:0)
    const rise=smoothstep(seat,.35,.64)
    const crouch=.064*climb*(1-rise)+.061*landing+.14*bendToSocket+.065*lean+
      (pocket?pocket.crouch:(placing?.238*(1-progress):low?.154+.038*stroke:.015)*use)
    // Au passage de la hanche, se soulever au-dessus de l'accoudoir.
    // Sur les deux engins découverts, le garde-corps est plus haut.
    const stand=descent?(descent.gear.compact?.206:.069)*smoothstep(elapsed,.09,.32)*
      (1-smoothstep(elapsed,.46,.68)):0
    const hipHeight=hip-(.070+.022*fast)*swing*swing+.113*rise+stand-crouch
    pelvis.position.set(.325*lean+.119*lean*lean,hipHeight,shift)
    // Both holsters belong to the hips, independent of the jacket twist.
    // A held tool always leaves an empty loop on the belt.
    // Au sortir du siège, dégager progressivement les étuis au lieu
    // de faire apparaître la ceinture entière en pleine descente.
    const beltOut=descent?smoothstep(elapsed,.32,.56):1
    belt.visible=descent?beltOut>0:seat<.5
    belt.scale.setScalar(beltOut)
    scanner.visible=implement!=='scan'
    reel.visible=implement!=='wrap'
    reel.rotation.set(PI+.129+.034*swing,0,-.077+.095*swing-.16*(pocket?.pop || 0),'ZXY')
    // Avancer les épaules pour atteindre le haut du cercle ou la seconde
    // sans allonger les avant-bras ni faire glisser les pieds.
    const operating=command?.reach || 0
    const driving=tiller===null?.405+.055*smoothstep(Math.abs(steering),0,1.4):.29+.12*operating
    const tilt=(.05+.14*fast)*moving+driving*seated+.184*climb+.09*landing+(low?.282:.091)*use+.17*bendToSocket+.52*lean+
      (pocket?pocket.tilt:hands?.12:0)
    const glance=pocket?pocket.rear:0,jerk=pocket?pocket.pop:0
    const checkCard=badge?badge.take*(1-badge.tap):0
    const twistBody=.273*gaze*(1-.83*seated)*(1-glance)*(1-bendToSocket)+(low?.14*stroke*use:0)+(pocket?.twist || 0)
    chest.position.y=-.004*breath
    chest.rotation.set(-.6*shift+.107*bank*moving-.23*side*climb,
      -.112*swing-twistBody+.46*side*climb,-tilt+.157*nod*free,'YXZ')
    head.rotation.set(.013*sin(time*1.6)+.07*side*climb+.23*glance-.347*jerk,
      .07*swing+.03*sin(time*.8)-clamp(gaze-twistBody,-1.19,1.19)*(1-glance)-1.12*glance+.32*side*climb-1.08*side*checkStep,
      .88*tilt-.014*breath+.76*nod*(1-glance)-.427*climb-(low?.49:.27)*use-.334*glance+.593*jerk-.36*bendToSocket-.29*checkCard,'YXZ')
    inverse.copy(chest.quaternion).invert()
    for(const {s,thigh,shin,boot,arm,glove,fit} of sides) {
      const t=(cycle+(s<0?.5:0))%1
      const stance=.5-.14*fast
      const u=Math.max(0,(t-stance)/(1-stance))
      const half=stride*stance*.5
      const step=t<=stance?half-stride*t:half*(2*u*u*(3-2*u)-1)
      const lift=moving*sin(PI*u)
      const sole=lift*(-.53-.67*fast+.89*u)
      // The inside boot steps up first. Once the second one is clear
      // both ankles slide beneath the column as the driver sits down.
      const inside=s===-side
      const phase=inside?smoothstep(seat,.14,.475):smoothstep(seat,.39,.66)
      const over=sin(PI*phase)
      let raise=phase*cabFit.floor+.122*over
      let reach=moving*step+phase*(.128+.237*smoothstep(seat,.4,.95))-pelvis.position.x+(s<0?.29*lean*lean:0)
      let across=shift+side*(inside?.24:-.088)*over
      let toe=side*.52*over
      if(descent) {
        // Dans le repère du véhicule, franchir le seuil avant de
        // descendre. Une semelle posée ne glisse plus avec le bassin.
        const {gear,root,x,z}=descent
        const t=elapsed-(inside?.11:0)
        const up=smoothstep(t,.055,.253),out=smoothstep(t,.13,.674)
        const down=inside?smoothstep(elapsed,.644,.866):smoothstep(elapsed,.49,.695)
        const sill=gear.compact?.607:.636
        raise=lerp(lerp(cabFit.floor,sill,up),ground,down)-root.y
        const through=gear.compact?.154:x
        reach=lerp(lerp(cabFit.seat+.365,through,up),x,down)-root.x
        across=shift+root.z-z*out
        toe=-side*(gear.compact?1.5:1.04)*up*(1-down)
      }
      const vertical=hipHeight-ankle-raise-(.086+.088*fast)*lift+Math.min(0,.15*sole)
      const height=Math.hypot(vertical,across)
      const bend=Math.acos(Math.min(1,Math.hypot(reach,height)/(2*link)))
      const angle=Math.atan2(reach,height)+bend
      thigh.rotation.set(Math.atan2(across,vertical),0,angle,'XYZ')
      if(seat>0 || pocket) {
        // Turn the knee out around the hip-ankle axis without moving the boot.
        axis.set(reach,-vertical,-across).normalize()
        const knee=s*(.25*phase+.16*over+2.72*(pocket?.crouch || 0))
        twist.setFromAxisAngle(axis,descent?lerp(knee,side*.94,checkStep):knee)
        thigh.quaternion.premultiply(twist)
      }
      shin.rotation.z=-2*bend
      boot.quaternion.multiplyQuaternions(thigh.quaternion,shin.quaternion).invert()
      boot.rotateZ(sole)
      boot.rotateY(-s*.065+toe)

      arm.rotation.set(-s*(armRest+.014*breath+.108*Math.max(0,s*swing)),0,-.121-.341*s*swing-.28*fast*moving-.24*s*swing*fast,'XYZ')
      glove.rotation.set(0,0,.208+(.117+.67*fast)*moving-.053*s*swing)
      let grasp=0,style='wheel'
      if(seat>0) {
        // Reach for the two door posts, then the steering rim. Solve in
        // chest space so breathing or looking aside never drags the hands.
        // La main côté sortie lâche la première. L'autre reste
        // en appui devant jusqu'à ce que le premier pied soit posé.
        grasp=descent?(inside?smoothstep(seat,.12,.362):smoothstep(seat,.39,.66)):smoothstep(seat,.02,.4)
        const wheel=smoothstep(seat,inside?.423:.51,.91)
        const doorX=descent?descent.root.x:-.055-.27*smoothstep(seat,.38,.95)
        const doorZ=descent?descent.root.z:1.202*side*(1-smoothstep(seat,.22,.9))
        const rim=cabFit.wheel,bar=cabFit.tiller
        if(tiller!==null) {
          target.set(bar.x+s*bar.grip*sin(tiller),bar.y+bar.height,bar.z+s*bar.grip*cos(tiller))
          gripAxis.set(-s*sin(tiller),0,-s*cos(tiller))
          style='bar'
        } else {
          // X du volant vers la droite, Y vers le haut de la colonne.
          const c=cos(rim.angle),d=sin(rim.angle)
          let u,v,h=0
          if(s<0) {
            // La boule tourne librement sur son axe. La paume suit son
            // centre tout au long des 145° sans tordre le poignet.
            const spin=rim.spinner
            u=spin.x*cos(steering)-spin.y*sin(steering)
            v=spin.x*sin(steering)+spin.y*cos(steering)
            h=spin.z
            gripAxis.set(-d,c,0)
            style='knob'
          } else {
            // Relayer la prise en laissant filer la jante à grand angle.
            // Les mains restent séparées, même lors d'un contre-braquage.
            const travel=Math.abs(steering)
            const arc=travel<.4?travel:.4+.28*Math.tanh((travel-.4)/.28)
            const a=-.32+Math.sign(steering)*arc
            u=rim.radius*cos(a)
            v=rim.radius*sin(a)
            gripAxis.set(-d*cos(a),c*cos(a),-sin(a))
          }
          target.set(rim.x-d*v-c*h,rim.y+c*v-d*h,rim.z+u)
        }
        if(s>0 && operating) {
          // Dégager les doigts au-dessus du pupitre pendant le trajet.
          const arc=Math.sin(operating*PI)
          target.lerp(command.point,operating)
          target.x-=.066*arc
          target.y+=.112*arc
          gripAxis.lerp(command.axis,operating).normalize()
          if(operating>.55) style=command.axis.z<-.9?'press':'knob'
        }
        const rail=descent?.gear.compact
        const rear=descent?!inside:inside
        const handleX=rail?(rear?-.10:.35):(rear?-.643:.525)
        const handleY=rail?(rear?1.115:.966):(rear?1.179:1.381)
        const handleZ=rail?descent.gear.half-.047:.51
        target.set(lerp(handleX-doorX,target.x-cabFit.seat,wheel),
          lerp(handleY,target.y,wheel)-hipHeight-(descent?.root.y || 0),
          lerp(handleZ*side-doorZ,target.z,wheel))
      } else if(badge && s>0) {
        grasp=badge.take
        target.copy(badge.wrist).sub(pelvis.position)
        target.z+=shift
      } else if(pocket) {
        const palm=s<0?pocket.left:pocket.right
        grasp=pocket.take
        target.set(palm.x,palm.y-hipHeight,palm.z)
      } else if(cable) {
        const palm=s<0?cable.left:cable.right
        grasp=cable.grasp
        target.set(palm.x-pelvis.position.x,palm.y-hipHeight,palm.z)
      } else if(hands) {
        grasp=1
        target.set(hands.x,hands.y-hipHeight,s*hands.z)
      } else if((use || carry) && (s===1 || placing || binding)) {
        grasp=s===1 && carry?1:use
        const brace=s<0
        const resting=implement==='scan'?1.254:1.027
        let x=.46,y=job==='scan'?1.25:low?.944+.084*stroke:1.28+.07*stroke,z=s*.149
        if(placing) {
          x=edge-(brace?.05:.13)
          y=(brace?.871:.617)+.415*smoothstep(progress,.25,.74)
          z=s*.146
        } else if(binding) {
          x=edge-(brace?.032:.132+.114*pull)
          y=brace?.978:.874+.072*pull
          z=brace?-.123:.116+.076*pull
        }
        target.set(lerp(.279+.028*swing,x,use),lerp(resting+.024*swing,y,use)-hipHeight,lerp(s*.412,z,use))
      }
      if(grasp) {
        target.z-=shift
        target.sub(chest.position).applyQuaternion(inverse).sub(arm.position)
        const a=.282,b=badge && s>0?.258:.331,r=clamp(target.length(),Math.abs(b-a)+.001,a+b-.001)
        if(badge && s>0 && target.length()>r) {
          // Si un autre cariste coupe l'approche, garder le badge en main
          // à la limite du champ sans jamais étirer le bras.
          axis.copy(target).setLength(r).sub(target).applyQuaternion(chest.quaternion)
          badge.card.position.add(axis)
        }
        const shoulder=Math.acos(clamp((r*r+a*a-b*b)/(2*r*a),-1,1))
        // Keep the elbows below and outside the wrists, even as the
        // driver changes grip and the hands cross shoulder height.
        axis.copy(target).normalize()
        const back=pocket?.grabbing || 0
        guide.set(-.31*back,-1+.42*back,s*((tiller===null?.6:1.55)+.64*back))
        guide.addScaledVector(axis,-guide.dot(axis)).normalize()
        guide.multiplyScalar(sin(shoulder)).addScaledVector(axis,cos(shoulder))
        upper.setFromUnitVectors(down,guide)
        axis.multiplyScalar(r).addScaledVector(guide,-a).normalize()
        lower.setFromUnitVectors(down,axis).premultiply(twist.copy(upper).invert())
        arm.quaternion.slerp(upper,grasp)
        glove.quaternion.slerp(lower,grasp)
        if(s<0 && tension) fit('pinch',chest,arm)
        if(tension || s===1 && implement) {
          // Read the solved palms, including the limits on arm reach.
          const grip=s===1?tool.position:left
          if(s<0) fit.webbing(grip)
          else grip.set(0,-.331,0)
          grip.applyQuaternion(glove.quaternion).add(glove.position)
            .applyQuaternion(arm.quaternion).add(arm.position)
            .applyQuaternion(chest.quaternion).add(chest.position).add(pelvis.position)
        }
        if(s===1 && implement) {
          tool.visible=true
          tool.geometry=parts[implement]
          tool.scale.setScalar(Math.min(1,grasp*4))
          const angle=implement==='wrap'?-.055:binding?-.28+.53*pull:lerp(.104,-.18+.09*stroke,use)
          tool.rotation.set(0,implement==='wrap'?progress*PI*32:chest.rotation.y+.18,angle,'ZXY')
          if(tension) {
            feed??=controlDesk.ribbon(model,closeHands?outsideLayer:0)
            feed.stretch(left,tool,placing,pull)
          }
        }
      }
      const onBar=hands || pocket && pocket.t>=(s>0?.36:.70)
      if(badge && s>0) fit('badge',chest,arm,badge)
      else if(seated>.5) fit(style,chest,arm,null,gripAxis)
      else if(onBar) fit('bar',chest,arm)
      else if(cable?.grasp>.5) fit(s>0?'plug':'free',chest,arm,plug.grip)
      else if(s>0 && implement && grasp) fit(implement==='scan'?'scan':'grip',chest,arm,tool)
      else if(!(s<0 && tension)) fit('free')
    }
    for(const fabric of drapes) fabric.pose()
  }
  pose(0,0,0)
  return {model,pose,look,viewpoint,boots:sides.map(side=>side.boot),dispose() {
    badgeRig?.dispose()
    for(const fabric of drapes) fabric.dispose()
    feed?.mesh.geometry.dispose()
    if(plug && operatorPlug.models?.[owner]===plug) operatorPlug.models[owner]=null
    // Live garments are shared with the first-person view and released
    // when the slot is replaced. A studio rig owns its own garments.
    if(preview) dispose()
  }}

  // Articulated fall in the actor frame. The game moves the frame along
  // the ground. Only vertical and angular impulses act on this skeleton.
  // Fixed steps make the same hit reproducible after a delayed LAN packet.
  function knockdown(force,side) {
    const dt=1/120,dofs=[],limbs=[],edges=[-.118,.118]
    function coordinate(x,v,moment) {
      const state={x,v,inv:1/moment}
      dofs.push(state)
      return state
    }
    const centre=.22
    const height=coordinate(hip+centre,.67+1.02*force,44)
    const pitch=coordinate(0,-2.83-1.08*force,3.8)
    const roll=coordinate(0,side*(.56+.51*force),1.25)
    for(const limb of sides) {
      const k=limb.s*side
      limbs.push({limb,leg:true,z:profile.leg*limb.s,y:-centre,l:link,m:link,
        a:coordinate(.13,-2.78-.41*force+.88*k,1.34),
        b:coordinate(-.13,-4.29-.82*force-.83*k,.52)})
      limbs.push({limb,leg:false,z:shoulderWidth*limb.s,y:.441-centre,l:.282,m:.331,
        a:coordinate(-.111,3.4+.68*force+1.71*k,.47),
        b:coordinate(.112,4.21+1.15*force+.81*k,.23)})
    }
    let ticks=0,landed=false
    function limit(angle,parent,lo,hi) {
      const d=angle.x-parent.x
      if(d<lo || d>hi) {
        angle.x=parent.x+clamp(d,lo,hi)
        if((angle.v-parent.v)*(d<lo?-1:1)>0) angle.v=parent.v-.16*(angle.v-parent.v)
      }
    }
    // The contact Jacobian distributes a ground reaction up the chain
    // from a glove, knee or boot to the trunk. Angles are absolute, so a
    // stopped elbow can still leave the forearm swinging past it.
    function contact(y,z,r,chain,distal) {
      const cp=cos(pitch.x),sp=sin(pitch.x),cr=cos(roll.x),sr=sin(roll.x)
      let gap=height.x+y*cp*cr-z*sr-r
      const dp=-y*sp*cr,dr=-y*cp*sr-z*cr
      let speed=height.v+dp*pitch.v+dr*roll.v
      let weight=height.inv+dp*dp*pitch.inv+dr*dr*roll.inv
      let da=0,db=0
      if(chain) {
        const {a,b,l,m}=chain
        gap-=l*cos(a.x)
        da=l*sin(a.x)
        speed+=da*a.v
        weight+=da*da*a.inv
        if(distal) {
          gap-=m*cos(b.x)
          db=m*sin(b.x)
          speed+=db*b.v
          weight+=db*db*b.inv
        }
      }
      if(gap>=0) return
      if(!chain) landed=true
      const push=-gap*.87/weight,hit=speed<0?-speed*(speed<-.81?1.235:1)/weight:0
      height.x+=push*height.inv
      height.v+=hit*height.inv
      pitch.x+=push*dp*pitch.inv
      pitch.v+=hit*dp*pitch.inv
      roll.x+=push*dr*roll.inv
      roll.v+=hit*dr*roll.inv
      if(chain) {
        const {a,b}=chain
        a.x+=push*da*a.inv
        a.v+=hit*da*a.inv
        b.x+=push*db*b.inv
        b.v+=hit*db*b.inv
      }
    }
    // The toe becomes the support point as the sole turns towards the rear.
    const shoe=(angle,t)=>clamp(.65*angle,-1.31,0)*smoothstep(t,0,.235)
    const sole=a=>Math.max(.084*cos(a)-.19*sin(a),.078*cos(a)-.201*sin(a))
    // Ease the last few degrees of extension. A straight joint otherwise
    // has unbounded angular speed when the supporting limb leaves the floor.
    const flex=d=>Math.acos(clamp((1+d-Math.hypot(1-d,.12))*.5,0,1))
    function step() {
      height.v-=9.81*dt
      roll.v-=roll.x*dt*14
      for(const {a,b,leg} of limbs) {
        if(landed) {
          a.v-=sin(a.x)*dt*18
          b.v-=(sin(b.x)*24+(b.x-a.x)*(leg?8:4))*dt
        }
      }
      for(const dof of dofs) {
        dof.x+=dof.v*dt
        if(dof!==height) dof.v*=landed?.958:.9988
      }
      for(let pass=0;pass<4;pass++) {
        for(const z of edges) {
          contact(-centre,z,.172)
          contact(.214,1.35*z,.158)
        }
        contact(.53,0,.17)
        for(const chain of limbs) {
          const {a,b,leg,y,z}=chain
          limit(a,pitch,leg?-.4:-.87,leg?1.82:3.26)
          limit(b,a,leg?-2.4:.035,leg?-.035:2.38)
          if(leg && b.x < -2.985) {
            b.x=-2.985
            b.v=Math.abs(b.v)*.24
          }
          contact(y,z,leg?.114:.072,chain,false)
          contact(y,z,leg?sole(shoe(b.x,(ticks+1)*dt)):.071,chain,true)
        }
      }
    }
    function play(t) {
      this.t=t
      while(ticks<Math.floor(Math.min(2.65,t)/dt)) {step();ticks++}
      const ramp=(a,b)=>smoothstep(t,a,b)
      // Bring the hands under the chest, push off, put one knee under
      // the hips, plant the other foot, then follow with the trailing leg.
      const brace=ramp(2.65,3.025),push=ramp(2.96,3.31)
      const plant=ramp(3.27,3.575),stand=ramp(3.55,4.147),rest=ramp(3.98,4.2)
      const fallAngle=lerp(pitch.x,-1.175,brace)+.249*push+.322*plant+.604*stand
      const bank=roll.x*(1-brace)
      const yaw=side*(.084+.11*force)*ramp(0,.64)*(1-push)
      const start=height.x-centre*cos(pitch.x)*cos(roll.x)
      const h=lerp(start,.224,brace)+.296*push+.058*plant+(hip-.578)*stand
      const rear=.18*push*(1-stand)
      pelvis.position.set(-rear,h,0)
      pelvis.rotation.set(bank,yaw,fallAngle,'YXZ')
      inverse.copy(pelvis.quaternion).invert()
      chest.position.y=0
      chest.quaternion.identity()
      head.rotation.set(0,side*.93*ramp(.19,.62)*(1-brace),.107*ramp(.26,.64)+.37*brace-.477*stand)
      reel.rotation.set(PI+.129,0,-.077-.22*sin(t*12)*Math.exp(-2*t)*(1-brace),'ZXY')
      for(const {leg,limb,a,b,z} of limbs) {
        const {s,thigh,shin,boot,arm,glove}=limb
        let u=a.x,v=b.x
        const lead=s===side
        const spread=ramp(0,.52)
        if(leg) {
          const knee=-flex((h-.114)/link)
          const load=lead?plant:ramp(3.6,4.028)
          const lift=sin(PI*load)*(lead?.033:.11)
          const reach=lead?rear:-.38*(1-load)
          const dy=h-ankle-lift
          const bend=Math.acos(Math.min(1,Math.hypot(reach,dy)/(2*link)))
          const aim=Math.atan2(reach,dy)
          u=lerp(lerp(u,knee,brace),aim+bend,load)
          v=lerp(lerp(v,-1.84,brace),aim-bend,load)
          const opening=(lead?.306:.159)*spread*(1-stand)+.32*sin(load*PI)
          thigh.rotation.set(0,yaw+s*opening,u,'YXZ')
          thigh.quaternion.premultiply(inverse)
          const foot=shoe(v,t)*(1-load)
          if(brace) {
            const room=(h-link*cos(u)-sole(foot))/link
            const groundAngle=-Math.acos(clamp(room,-1,1))
            v=lerp(groundAngle,Math.min(v,groundAngle),smoothstep(load,0,.35))
          }
          shin.rotation.z=v-u
          boot.rotation.set(0,0,foot-v)
          boot.rotateY(-s*.065*rest)
        } else {
          const shoulder=h+.441*cos(fallAngle)*cos(bank)-z*sin(bank)
          const elbow=flex((shoulder-.083)/.282)
          const wrist=flex((shoulder-.282*cos(elbow)-.069)/.331)
          const release=ramp(3.14,3.56)
          u=lerp(lerp(u,elbow,brace),lead?.45:-.36,release)
          v=lerp(lerp(v,wrist,brace),lead?1.02:.432,release)
          const opening=(lead?.89-.31*force:.846+.32*force)*spread*(1-brace)+.255*brace*(1-stand)
          arm.rotation.set(0,yaw-s*opening,lerp(u,-.121,stand),'YXZ')
          arm.quaternion.premultiply(inverse)
          arm.rotateX(-s*.182*(1-spread+stand))
          glove.rotation.set(0,0,lerp(v-u,.208,stand))
        }
      }
    }
    // Collision impulses use a common skeleton. Once posed, account for
    // the actual soles, elbow padding and headwear touching the ground.
    // Only the visual pelvis moves, never the player or the simulation.
    const local=new THREE.Matrix4(),relative=new THREE.Matrix4()
    function settle(t) {
      model.updateMatrixWorld(true)
      local.copy(model.matrixWorld).invert()
      let gap=Infinity
      pelvis.traverseVisible(node=>{
        if(!node.isMesh) return
        const m=relative.multiplyMatrices(local,node.matrixWorld).elements
        const g=node.geometry
        if(!g.boundingSphere) g.computeBoundingSphere()
        const {center:c,radius}=g.boundingSphere
        if(m[13]+m[1]*c.x+m[5]*c.y+m[9]*c.z-radius>=gap) return
        const v=g.attributes.position.array
        for(let i=0;i<v.length;i+=3) gap=Math.min(gap,m[13]+m[1]*v[i]+m[5]*v[i+1]+m[9]*v[i+2])
      })
      // Preserve air time, then transfer support from torso to knees
      // and toes as the operator stands back up.
      pelvis.position.y-=gap<0?gap:Math.min(gap,.023)*smoothstep(t,1.08,1.48)
    }
    return {play,settle,t:0,side,force}
  }

  // Cut the rest pose once per outfit. Every joint is a single
  // indexed mesh with vertex colours. Units here are millimetres.
  function tailor() {
    const parts={}
    const {cloth,leather,plastic,tape,dermis,metal,rubber,canvas,stitch}=uniformTiles
    const navy=0x20384f,seam=0x345570,ink=0x102030,sole=0x141820
    const orange=0xff7617,white=0xe6f5f1,alloy=0xb6c8cf
    const skin=uniforms.skin[look.face[0]]
    const fabric=createOperator.fabric??=operatorFabric()
    const male=look.body!==1
    const material=male?(createOperator.skin??=operatorSkin(fabric)):
      (createOperator.femaleSkin??=operatorSkin(fabric,true))
    const complexion=5,trunk=6,limb=7,thigh=8,calf=9,hair=10,swimwear=11
    let locks
    const kit={...uniformTiles,patch,expandRing,shape,oval,pad,badge,casing,ink,sole,white,skin,alloy,
      complexion,trunk,limb,thigh,calf,hair,swimwear,
      longLocks(draw) {
        const start=vertices.length/3
        draw()
        if(vertices.length>3*start) locks={start,end:vertices.length/3}
      },
      vertexCount:()=>vertices.length/3}
    const cut=makeOutfitCut(kit,look)
    const color=new THREE.Color()
    const vertices=[],uv=[],colors=[],faces=[]
    function point(x,y,z,k,u,v) {
      vertices.push(x*.001,y*.001,z*.001)
      colors.push(color.r,color.g,color.b)
      // Project once in the undeformed pose. Fold the back into the
      // margins of each island, away from the front and its landmarks.
      if(k===trunk) {
        uv.push((512+u)/1024,(26+.93*y)/1024)
      } else if(k===complexion) {
        uv.push((512+464*(u-.5))/1024,(660+1.62*y)/1024)
      } else if(k===hair) {
        uv.push((8+240*u)/1024,(549+462*v)/1024)
      } else if(k===swimwear) {
        uv.push((788+226*u)/1024,(8+493*v)/1024)
      } else if(k===limb) {
        uv.push((896+216*(u-.5))/1024,((male?20:548)+456*v)/1024)
      } else if(k===thigh || k===calf) {
        const cx=male && k===thigh?128:896
        uv.push((cx+204*(u-.5))/1024,(996+1.01*y)/1024)
      } else {
        const tile=uniformRects[k]
        uv.push((tile[0]+u*tile[2])/1024,(tile[1]+v*tile[3])/1024)
      }
    }
    function finish(key,edge) {
      cut.fit(key,vertices)
      const g=new THREE.BufferGeometry()
      if(edge!==undefined) g.userData.edge=edge
      if(key==='casque' && locks) g.userData.hair=locks
      g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
      g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
      g.setIndex(faces)
      g.computeVertexNormals()
      cut.smoothShoulders(key,g)
      if(key.startsWith('cuisse')) {
        g.userData.swim=look.legs[0]===18
        const n=g.attributes.normal,p=g.attributes.position
        const axis=profile.leg*(key==='cuisse1'?1:-1)
        const v=new THREE.Vector3()
        for(let i=0;i<p.count;i++) {
          if(Math.abs(p.getZ(i)+axis)>1e-6) continue
          // The folded seam inside work trousers has hidden vertices.
          // Only smooth the outside, where the fabric turns the corner.
          if(!g.userData.swim && Math.abs(p.getX(i))<.07) continue
          v.fromBufferAttribute(n,i)
          v.z=0
          v.normalize()
          n.setXYZ(i,v.x,v.y,0)
        }
      }
      parts[key]=g
      vertices.length=colors.length=uv.length=faces.length=0
    }
    // A smooth sheet for the face and its details. Winding is reversed
    // on mirrored features. These still share the hat's single draw call.
    function patch(rows,cols,k,sample,flip=false) {
      for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
        const u=i/cols,v=j/rows
        const [x,y,z,tint,projection=u]=sample(u,v,i,j)
        color.setHex(tint)
        const a=vertices.length/3,b=a-cols-1
        point(x,y,z,k,projection,v)
        if(i && j) {
          if(flip) faces.push(b-1,b,a-1,b,a,a-1)
          else faces.push(b-1,a-1,b,b,a-1,a)
        }
      }
    }
    // Join the sixteen knee edges to the denser upper-leg panel.
    // Shared vertices keep the lighting continuous through a bend.
    function expandRing(start,side) {
      for(let i=0;i<16;i++) {
        const a=start+((side*(i-4)+16)%16),b=start+((side*(i-3)+16)%16)
        const u=start+16+2*i
        if(side>0) faces.push(a,u,u+1, a,u+1,b, b,u+1,u+2)
        else faces.push(a,u+1,u, a,b,u+1, b,u+2,u+1)
      }
    }
    // A cross section is [height, fore-aft radius, lateral radius, x, z].
    // Partial arcs let shoulder strips follow the actual cut of the vest.
    function shape(c,k,rows,n=12,start=0,end=2*PI) {
      if(!rows.length) return vertices.length/3
      const ring=end-start===2*PI,step=ring?n:n+1
      color.setHex(c)
      const textile=uniformRects[k] && k!==dermis
      const bottom=rows[0][0],height=rows[rows.length-1][0]-bottom
      for(let j=0;j<rows.length;j++) {
        const [y,rx,rz,x=0,z=0]=rows[j],base=vertices.length/3
        for(let i=0;i<step;i++) {
          const a=start+(end-start)*i/n
          const skinPanel=k===limb || k===thigh || k===calf
          // Both halves of a limb fold at the margins of the map.
          const u=skinPanel?.5+.5*sin(a):textile?
            (ring?.5+Math.asin(sin(a))/PI:i/n):.5+.49*sin(a+.5)
          // Short bands use a slice of the fabric. Compressing a whole
          // map to a few mm would bleed adjacent tiles through the mips.
          const v=k===limb?THREE.MathUtils.clamp((y+282)/337,0,1):
            textile && height>0 && k!==stitch?
              .5+THREE.MathUtils.clamp((y-bottom-height/2)/Math.max(height,160),-.5,.5):
              j/Math.max(1,rows.length-1)
          point(x+rx*cos(a),y,z+rz*sin(a),k,u,v)
          if(j && i<n) {
            const b=base+i,d=base+(i+1)%step
            faces.push(b-step,b,d-step,d-step,b,d)
          }
        }
      }
      return vertices.length/3-step
    }
    function oval(c,k,x,y,z,rx,ry,rz,n=10) {
      const rows=[]
      for(let i=0;i<=6;i++) {
        const a=PI*(i/6-.5)
        rows.push([y+ry*sin(a),rx*cos(a),rz*cos(a),x,z])
      }
      shape(c,k,rows,n)
    }
    function pad(c,k,x,y,z,rx,ry,rz) {
      shape(c,k,[[y-ry,0,0,x,z],[y-ry,rx*.83,rz*.83,x,z],[y-ry*.84,rx,rz,x,z],
        [y+ry*.84,rx,rz,x,z],[y+ry,rx*.83,rz*.83,x,z],[y+ry,0,0,x,z]],10)
    }
    // The two digits are raised panels on the curved fabric, with no
    // external font or transparent decals.
    function badge(x,y,w,sign,slope=0) {
      const surface=(a,b)=>point(x-sign*a*a*w*.34-b*w*slope,y+b*w,-sign*a*w,plastic,a+.5,b+.5)
      function quad(a,b,c,d,e=0) {
        const i=vertices.length/3
        surface(a,b);surface(c,b);surface(c+e,d);surface(a+e,d)
        faces.push(i,i+1,i+2,i,i+2,i+3)
      }
      color.setHex(ink)
      for(let i=-4;i<4;i++) quad(i/8,-.35,(i+1)/8,.35)
      x+=sign*2
      color.setHex(white)
      quad(-.379,-.216,-.289,.216)
      quad(-.157,-.216,-.067,.216)
      quad(-.289,-.216,-.157,-.129)
      quad(-.289,.129,-.157,.216)
      quad(.03,.129,.367,.216)
      quad(.082,-.216,.19,.129,.177)
    }

    cut.jacket()
    finish('veste')

    drawOperatorFace(kit,look)
    cut.hat()
    finish('casque')
    cut.hips()
    finish('bassin')
    finish('pantalon',cut.shin())
    if(look.shoes[0]===18) {
      for(const s of [-1,1]) {
        cut.boot(s)
        finish('chaussure'+s)
      }
    } else {
      cut.boot()
      finish('chaussure')
    }
    cut.sleeve()
    finish('manche')
    function forearm(name,extended=false) {
      const lower=look.top[[0,6,8,17].includes(look.top[0])?2:1]
      const bare=look.top[0]===18
      const rows=bare?[look.gloves[0]===18?[-263,27,21]:[-263,31,29],[-225,33,30],[-180,38,34],
        ...(look.body?[[-145,44,39,1],[-110,50,45,2],[-84,53,47,2],[-60,53,47],[-32,50,44,-1]]:
          [[-151,44,39,2],[-115,52,45,2],[-88,56,48,1],[-64,58,50,0],[-45,56,48,-1],[-29,51,45,-1]]),[-15,47,43],[0,46,43]]:
        [...(look.gloves[0]===18?
          // Fold the cloth inward so the wrist can turn inside a finished cuff.
          [[-256,19,18],[-268,24,23],[-271,37,36],[-269,41,39],[-265,42,40],[-251,42,40]]:
          [[-263,31,31]]),[-217,47,44],[-199,52,47],
        [-189,51,46],[-169,57,51,-1],[-105,65,57,-3],[-76,67,59,-3],[-49,66,59,-2],
        [-33,65,59,-1],[-21,63,57],[-13,64,58],[0,64,58]]
      // Only the camera rig can reach a world socket without an upper
      // arm. Continue the fabric out of frame even at full extension.
      if(extended) rows.push(...(bare?[[102,55,49],[1400,62,55]]:[[36,67,61],[100,72,65],[1400,83,76]]))
      const edge=shape(bare?skin:lower,bare?limb:cut.sleeveFabric,rows,16)
      workGloves.cuff(kit,look.gloves)
      finish(name,edge)
      parts[name].userData.slim=look.body===1
    }
    for(const s of [-1,1]) {
      cut.thigh(s)
      finish('cuisse'+s)
      forearm('gant'+s)
    }
    if(!preview) forearm('gantBranchement',true)
    // Rounded casings have flat faces for the screen, scan window and ribs.
    function casing(c,k,x,y,z,w,h,d,r) {
      color.setHex(c)
      const b=Math.min(r,h*.28),n=16
      let ring=0
      for(const [dy,width,depth] of [[-h/2,0,0],[-h/2,w/2-b,d/2-b],[-h/2+b,w/2,d/2],
        [h/2-b,w/2,d/2],[h/2,w/2-b,d/2-b],[h/2,0,0]]) {
        const l=Math.min(r,width,depth),start=vertices.length/3
        for(let i=0;i<n;i++) {
          const q=i>>2,a=(q+i%4/3)*PI/2
          const u=(q===0 || q===3?1:-1)*(width-l)+l*cos(a)
          const v=(q<2?1:-1)*(depth-l)+l*sin(a)
          point(x+u,y+dy,z+v,k,.5+(w>d?u/w:v/d),.5+dy/h)
          if(ring) {
            const j=start+i,m=start+(i+1)%n
            faces.push(j-n,j,m-n,m-n,j,m)
          }
        }
        ring++
      }
    }
    // Load-bearing nylon belt, stitched borders and two small lanyard
    // rings. Both empty sockets stay visible when the tools are in use.
    if(look.top[0]===18 && look.legs[0]===18) {
      // The swim waistband carries the holsters on a short rear strap.
      shape(ink,canvas,[[-10,153,190],[-6,166,205],[13,166,205],[17,153,190]],20,.64*PI,1.36*PI)
    } else {
      shape(ink,canvas,[[-42,143,194],[-36,154,203],[22,154,203],[27,148,197]],32)
      for(const y of [-32,15]) shape(alloy,stitch,[[y,155,204],[y+5,155,204]],32)
      casing(alloy,metal,156,-8,0,17,51,86,6)
      casing(sole,plastic,165,-8,0,8,36,65,4)
      casing(orange,plastic,169,-8,0,6,16,42,3)
      for(const z of [-10,0,10]) patch(1,1,rubber,(u,v)=>[173,-13+10*v,z+3*u-4*v,ink])
      for(const s of [-1,1]) {
        for(const mid of [s*.61,PI+s*.396,PI+s*1.12])
          shape(navy,leather,[[-46,145,192],[-34,161,211],[23,161,211],[32,148,193]],3,mid-.095,mid+.095)
        const z=s*62
        casing(seam,leather,-155,-12,z,19,64,28,5)
        oval(alloy,metal,-166,3,z,3,5,5,8)
        const ring=new THREE.TorusGeometry(18,3.8,5,14)
        const pos=ring.attributes.position,start=vertices.length/3
        color.setHex(alloy)
        for(let i=0;i<pos.count;i++) point(-165+pos.getZ(i),-43+pos.getY(i),z-pos.getX(i),metal,ring.attributes.uv.getX(i),ring.attributes.uv.getY(i))
        for(const i of ring.index.array) faces.push(start+i)
        ring.dispose()
      }
    }
    // Poche du badge cousue sous le passant droit. Les deux lèvres
    // laissent coulisser la carte de 2 mm sans la masquer artificiellement.
    const pocketWidth=157/profile.beltZ
    casing(ink,leather,142,-50,124,64,108,pocketWidth,7)
    casing(sole,canvas,181,-101,124,12,8,pocketWidth,3)
    casing(navy,leather,190,-51,124,9,108,pocketWidth,4)
    casing(seam,canvas,194,-4,124,8,12,pocketWidth,3)
    for(const s of [-1,1])
      oval(alloy,metal,198,-6,124+s*(pocketWidth/2-9),2,3,3,8)
    casing(orange,tape,195,-26,124,2,7,44,1)
    for(const s of [-1,1]) {
      // Reinforced loops link the two tool carriers to the side webbing.
      casing(ink,leather,-107,-15,s*160,108,66,59,12)
      casing(seam,canvas,-112,7,s*161,96,11,63,5)
      casing(look.top[1],tape,-122,-1,s*192,39,9,4,1)
      oval(alloy,metal,-96,-24,s*190,6,6,4,8)
    }
    function socket(x,z,r,rows) {
      for(const [color,k,y,h,extra] of rows) {
        const outer=r+extra
        shape(color,k,[[y,r,r,x,z],[y,outer-2,outer-2,x,z],[y+2,outer,outer,x,z],
          [y+h-2,outer,outer,x,z],[y+h,outer-2,outer-2,x,z],[y+h,r,r,x,z],[y,r,r,x,z]],16)
      }
    }
    // The pistol grip slips into a leather cup. The inverted film
    // dispenser hangs from a steel ring and swings freely below it.
    cut.sockets()
    socket(-172,183,33,[[ink,leather,-127,133,12],[seam,canvas,-100,32,14],
      [alloy,metal,-5,13,16],[orange,cloth,-93,9,15]])
    casing(sole,leather,-170,-133,183,89,21,89,15)
    socket(-167,-179,34,[[alloy,metal,-38,27,10],[ink,leather,-31,13,12],
      [alloy,metal,8,17,10]])
    casing(navy,leather,-129,-7,-179,34,79,56,8)
    casing(orange,plastic,-209,-25,-179,16,17,23,4)
    finish('ceinture')
    // Each handheld tool is a single coloured mesh. Millimetre zero
    // coincides with the grip, so switching hands never changes its pivot.
    for(const key of ['scan','inspect','strap','wrap','service']) {
      pad(ink,rubber,0,0,0,24,93,24)
      if(key==='wrap') {
        const disc=(y,r,h,c,k=plastic)=>shape(c,k,[[y,0,0],[y,r,r],[y+h,r,r],[y+h,0,0]],32)
        disc(-98,29,10,orange)
        disc(78,57,14,orange)
        disc(92,43,9,0x9ea9b7,metal)
        disc(101,65,278,0x141923)
        // The narrow film edges share the solid core. Only the curved
        // strips need faces, not 32 full overlapping discs.
        for(let i=0;i<16;i++) {
          const y=105+i*17
          shape(i%4?0x1b2029:0x282f38,tape,[[y,65.6,65.6],[y+(i%4?2:4),65.6,65.6]],32)
        }
        disc(379,63,3,0x282e36)
        disc(382,34,6,0xc79962,cloth)
        disc(388,26,2,ink)
        disc(390,20,17,0x455b67,metal)
        disc(407,23,8,orange)
      } else if(key==='scan') {
        makeScanner(kit,look.scanner)
      } else if(key==='service') {
        pad(white,metal,0,114,0,15,53,11)
        for(const s of [-1,1]) oval(white,metal,s*22,163,0,14,35,12)
      } else if(key==='strap') {
        casing(orange,plastic,49,71,0,158,36,55,7)
        for(const s of [-1,1]) {
          casing(0x94a2af,metal,115,31,s*26,53,110,11,4)
          oval(0x354858,metal,115,51,s*34,14,14,7)
        }
        casing(ink,leather,121,-13,0,53,49,64,5)
        casing(0xff671d,cloth,152,-18,0,14,27,58,5)
      } else {
        pad(orange,plastic,8,90,0,79,43,53)
        pad(navy,leather,43,94,0,64,33,49)
        pad(0xfff0a3,tape,105,95,0,9,29,37)
        pad(0x54f5d6,tape,-61,95,0,13,21,31)
      }
      finish(key)
    }
    const mitts=workGloves.dress(look.gloves,look)
    return {parts,material,mitts,look,dispose() {
      for(const g of Object.values(parts)) g.dispose()
      mitts.dispose()
    }}
  }
}

// The first-person pair uses the very same gloves, tools and materials as
// the external model. Only the walking camera renders layer 1. Keeping the
// assembly within the walking radius clears walls at very short distances.
function operatorHands(camera,eyes,guest,action) {
  let view=operatorHands.view
  if(!eyes || !action) {
    if(view) view.root.visible=false
    return
  }
  const owner=uniforms.slot(guest),key=operatorKey(owner)
  if(createOperator[key]?.look!==uniforms.current(guest)) createOperator(guest)
  const {parts,material,mitts}=createOperator[key]
  if(!view) {
    const root=new THREE.Group()
    root.name='Outils en main'
    function piece(name) {
      const m=new THREE.Mesh(parts[name],material)
      m.layers.set(1)
      root.add(m)
      return m
    }
    const hands=[piece('gant-1'),piece('gant1')],tool=piece('scan')
    const fits=hands.map((hand,i)=>workGloves.sew(hand,i?1:-1))
    scene.add(root)
    view=operatorHands.view={root,hands,tool,fits,down:new THREE.Vector3(0,-1,0),aim:new THREE.Vector3(),left:new THREE.Vector3()}
  }
  const {root,hands,tool,fits,down,aim}=view
  showScannerScreen(tool,action,1)
  root.visible=true
  view.guest=guest
  if(view.plug) view.plug.grip.visible=false
  if(view.feed) view.feed.mesh.visible=false
  for(let i=0;i<2;i++) {
    hands[i].geometry=parts[i?'gant1':'gant-1']
    hands[i].material=material
    hands[i].children[0].material=mitts.material
  }
  const pocket=pocketJack(action)
  if(action.hands || pocket && pocket.t>=.14) {
    // Both grips belong to the moving tiller in world space. Looking
    // around or pumping the handle must not detach the gloves.
    const p=walking.state
    root.position.set(p.x,ground,p.z)
    root.rotation.set(0,-p.face,0)
    root.scale.setScalar(1)
    tool.visible=false
    for(let i=0;i<2;i++) {
      const hand=hands[i],s=i?1:-1
      const grip=pocket?(i?pocket.right:pocket.left):action.hands
      hand.visible=!pocket || grip.x>.02
      aim.set(.852,-.424,-s*.287).normalize()
      hand.quaternion.setFromUnitVectors(down,aim)
      fits[i](!pocket || pocket.t>=(i?.36:.70)?'bar':'free')
      hand.position.set(grip.x,grip.y,pocket?grip.z:s*grip.z).addScaledVector(aim,-.331)
    }
    return
  }
  root.position.copy(camera.position)
  root.quaternion.copy(camera.quaternion)
  root.rotateY(Math.PI/2)
  if(action.id.startsWith('plug-')) {
    root.scale.setScalar(1)
    tool.visible=false
    view.plug??=plugRig(root,true)
    const cable=view.plug.pose(action,.004*Math.sin(performance.now()*.003))
    for(let i=0;i<2;i++) {
      const hand=hands[i]
      hand.visible=cable.grasp>0
      hand.geometry=parts.gantBranchement
      aim.set(.86,(i?.259:.457)+.6*cable.work,i?-.29:.47).normalize()
      hand.quaternion.setFromUnitVectors(down,aim)
      fits[i](i?'plug':'free',null,null,view.plug.grip)
      hand.position.copy(i?cable.right:cable.left).addScaledVector(aim,-.331)
    }
    return
  }
  root.scale.setScalar(.36)
  const {sin,PI}=Math,{smoothstep,lerp}=THREE.MathUtils
  const name=heldTool(action),job=action.id.split('-')[0],u=action.progress || 0
  const work=pocket?smoothstep(pocket.t,0,.14):job==='idle'?0:smoothstep(u,0,.12)*(1-smoothstep(u,.91,1))
  const spread=Math.min(.325,.206*camera.aspect)
  // Keep the display clear of the right-hand report and lower tool belt.
  // The field of view is fixed at 68° in first person.
  const reader=name==='scan'
  const margin=reader ? .485-Math.min(.46,350/(innerWidth*.96)) : .485
  const offset=Math.min(.22,.098*camera.aspect,.575*margin*camera.aspect-.058)
  const restHeight=reader ? -.196-.049*smoothstep(innerHeight,460,740) : -.229
  const swing=.004*sin(performance.now()*.003)
  const stride=walking.state?.steps || 0
  const sway=.022*sin(2*PI*stride)*Math.min(1,(walking.state?.speed || 0)/1.6)
  const pull=ratchetPull(u)
  tool.visible=!!name
  for(let i=0;i<2;i++) {
    const hand=hands[i],s=i?1:-1
    hand.visible=i===1 || !name || job==='strap' || job==='wrap'
    if(!hand.visible) continue
    const film=name==='wrap',binding=job==='strap'
    const reach=film ? .566 : reader ? .427 : .481
    let height=-.248,forward=.569,side=.14
    if(pocket) {
      forward=.207
      height=-.421
      side=.493
    } else if(binding) {
      forward=i?.547-.141*pull:.645
      height=i?-.179+.04*pull:-.123
      side=i?.108+.07*pull:.135
    } else if(film) {
      forward=i?.531:.593
      height=(i?-.299:-.158)+.049*(u-.5)+.01*sin(4*PI*u)
      side=i?.235:.153
    } else if(reader) {
      forward=.508
      height=-.207
      side=.128
    }
    const x=lerp(name?reach:(i?.487:.519)+s*sway,forward,work)
    const y=lerp(name?(film?-.297:restHeight):(i?-.226:-.252)+.5*s*sway,height,work)+swing
    const z=s*lerp(reader?offset:spread,side,work)
    aim.set(.85,name?(i?.081:.31):.13,name?-s*.397:-s*.34).normalize()
    hand.quaternion.setFromUnitVectors(down,aim)
    if(!name || !i) hand.rotateY(s*(i?2.36:2.24)*(1-smoothstep(work,0,.36)))
    hand.position.set(x,y,z).addScaledVector(aim,-.331)
    if(i && name) {
      tool.material=material
      tool.geometry=parts[name]
      tool.position.set(x,y,z)
      tool.rotation.set(film?-.09:0,film?u*32*PI:.24,
        film?-.04:binding?-.29+.51*pull:-.215+.086*work,'ZXY')
      if(reader) tool.rotation.set(0,-Math.atan2(z,x),-.30+.139*work,'YXZ')
      fits[i](name==='scan'?'scan':'grip',null,null,tool)
      if((binding || job==='wrap') && work>.36) {
        view.feed??=controlDesk.ribbon(root,1)
        view.feed.stretch(view.left,tool,film,pull)
      }
    } else if((binding || job==='wrap') && work>.36) {
      fits[i]('pinch')
      fits[i].webbing(view.left).applyQuaternion(hand.quaternion).add(hand.position)
    } else fits[i]('free')
  }
}
