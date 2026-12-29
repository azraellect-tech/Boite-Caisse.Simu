// White cotton inspection gloves, colour-coded cuffs and a boxing machine.
// Coordinates are local to the sorting room. Every pose is seekable.
;(()=>{
  const half=Math.PI/2,turn=Math.PI*2
  const mint=0x12b69f,orange=0xff8427
  function props({group,ball,cyl,ring,mat,clamp},root) {
    const cotton=mat(0xfffaf0,'fabric'),blue=mat(0x356383,'fabric')
    const seam=mat(0xb8cdda,'fabric'),gold=mat(0xffc447,'gold')
    const hose=mat(0x163148,'rubber')
    // Round, continuous bends for the fingers and the seams on the knuckles.
    function arc(parent,points,r,m,steps=12) {
      const curve=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)))
      const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,steps,r,10,false),m)
      parent.add(mesh)
      return mesh
    }
    function cuff(parent,color) {
      const band=mat(color,'leather')
      cyl(parent,0,2.4,0,.255,.255,3.8,hose,16)
      cyl(parent,0,.64,0,.432,.367,.4,band)
      for(const [y,r,m] of [[.44,.36,cotton],[.53,.39,gold],[.82,.425,cotton]]) {
        ring(parent,0,y,0,r,.059,m).rotation.x=half
      }
      ball(parent,0,.674,.407,.072,.072,.036,gold)
    }
    // Rest origin at the base of the load. At full closure the soft pads
    // touch its side faces. Pivot around this origin to inspect the label.
    function pinch(color) {
      const tool=group(root)
      const palm=group(tool,0,1.86,0)
      cuff(palm,color)
      ball(palm,0,0,0,.668,.539,.45,cotton)
      const jaws=[]
      for(const side of [-1,1]) {
        const hinge=group(palm,.39*side,-.13,0)
        jaws.push(hinge)
        const finger=group(hinge)
        finger.scale.x=side
        arc(finger,[[0,0,0],[.28,-.175,.02],[.48,-.51,0],[.51,-.82,0],[.463,-1,.026]],.186,cotton)
        ball(finger,.463,-1,.026,.186,.19,.197,cotton)
        ball(finger,.324,-.987,.025,.071,.133,.137,seam)
        // The middle and ring fingers curl against the back of the hand.
        ball(palm,.165*side,-.21,.306,.192,.29,.19,cotton).rotation.z=side*.16
        arc(palm,[[side*.166,.029,.45],[side*.151,.15,.424],[side*.112,.28,.379]],.02,blue,6)
      }
      const close=angle=>{
        jaws[0].rotation.z=-angle
        jaws[1].rotation.z=angle
      }
      return {tool,close}
    }
    // A horizontal wrist with independently articulated fingers. Turn the
    // upper two over the knuckles, then fan them out to play scissors.
    function hand(parent,color,pose) {
      const hand=group(parent)
      const wrist=group(hand,-.03,0,0)
      wrist.rotation.z=half
      cuff(wrist,color)
      ball(hand,-.005,0,0,.566,.536,.413,cotton)
      const digits=[]
      for(let i=0;i<4;i++) {
        const y=.35-i*.23
        const base=group(hand,.31-Math.abs(y)*.29,y,.094)
        const knuckle=ball(base,.119,0,.04,.293,.154,.242,cotton)
        if(pose!=='scissors' || i>1) continue
        const reach=i===0?.79:.86,extended=group(base)
        arc(extended,[[0,0,0],[reach*.55,0,.035],[reach,.034,.024]],.142,cotton,7)
        ball(extended,reach,.034,.024,.142,.142,.142,cotton)
        digits.push({knuckle,extended})
      }
      if(pose==='thumb') {
        arc(hand,[[-.223,.012,.188],[-.21,.41,.207],[-.179,.712,.14],[-.286,.944,.04]],.208,cotton)
        ball(hand,-.286,.944,.04,.213,.221,.209,cotton)
      } else {
        ball(hand,.007,.176,.35,.209,.402,.175,cotton).rotation.z=-.50
      }
      function play(spread=0) {
        for(const [i,{knuckle,extended}] of digits.entries()) {
          knuckle.visible=spread<=0
          extended.visible=!knuckle.visible
          if(extended.visible) {
            extended.scale.x=.33+.73*spread
            extended.rotation.z=i===0?.285*spread:-.046-.224*spread
          }
        }
      }
      play()
      return {hand,play}
    }
    // Faceted celebration stars, with independent spin and a short overshoot.
    function stars(parent,positions) {
      const path=new THREE.Shape()
      for(let i=0;i<8;i++) {
        const r=i%2?.28:1,a=i*turn/8
        path[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)
      }
      path.closePath()
      const geo=new THREE.ExtrudeGeometry(path,{depth:.075,bevelSegments:1,bevelSize:.034,bevelThickness:.035})
      const meshes=positions.map(([x,y,z],i)=>{
        const mesh=new THREE.Mesh(geo,i%2?mat(0xffeca3,'glow'):gold)
        parent.add(mesh)
        mesh.position.set(x,y,z)
        return mesh
      })
      return phase=>{
        meshes.forEach((star,i)=>{
          const u=clamp(phase*1.35-i*.11)
          star.visible=u>0 && u<1
          star.rotation.z=(i%2?-1:1)*u*1.6
          star.scale.setScalar(positions[i][3]*Math.sin(u*Math.PI))
        })
      }
    }
    return {hand,pinch,stars,arc,gold}
  }

  tunnelActs.glove=(kit,root)=>{
    const {ease}=kit
    const {pinch,hand,stars}=props(kit,root)
    const {tool,close}=pinch(mint)
    const thumb=hand(root,orange,'thumb').hand
    const glint=stars(thumb,[[.25,1.05,0,.26],[-.69,1.18,0,.15],[.78,.53,0,.15]])
    return (t,p)=>{
      const step=(a,b)=>ease(a,b,t)
      const miss=step(.73,1.04),again=step(1.11,1.39)
      const up=step(1.57,2.02),out=step(3.13,3.86)
      const slip=miss*(1-step(1.04,1.22))
      const read=step(2.01,2.31)-step(2.89,3.12)
      const dip=step(3,3.13)-step(3.13,3.39)
      const angle=.145*read-.06*slip
      const x=.52*up+.079*read
      const y=.78*up-.145*dip+5.25*out
      p.position.set(x,y+.268*slip,0)
      p.rotation.z=angle
      p.visible=t<3.86
      tool.visible=t>0 && t<3.86
      tool.position.set(x,y+4.4*(1-step(.01,.5))+.268*(miss-again),0)
      tool.rotation.z=angle
      close(.34*(1-step(.46,.685)+step(.99,1.115)-step(1.32,1.54)))
      // Thumb springs in, hangs a beat, then retreats horizontally.
      const show=step(2.02,2.38)-step(2.93,3.28)
      thumb.visible=show>0
      thumb.position.set(-4.18+2.7*show,1.72+.19*show,.35)
      thumb.rotation.z=-.42*(1-show)+.19*Math.sin(16*(t-2.27))*show*Math.exp(-4*Math.max(0,t-2.36))
      glint((t-2.28)/.68)
    }
  }

  tunnelActs.duel=(kit,root)=>{
    const {group,cyl,ball,ring,mat,ease,tag,clamp}=kit
    const {hand,pinch,stars,arc,gold}=props(kit,root)
    const winner=hand(root,mint).hand
    const {hand:loser,play}=hand(root,orange,'scissors')
    const {tool,close}=pinch(orange)
    tool.scale.x=1.98
    const flash=stars(winner,[[.09,.98,0,.26],[-.39,.69,0,.136],[.58,.59,0,.151]])
    const mug=group(root)
    const pottery=mat(0x35dec6),coffee=mat(0x562910,'leather')
    ring(mug,-.393,.383,0,.228,.076,pottery)
    cyl(mug,0,.39,0,.42,.335,.78,pottery)
    ring(mug,0,.773,0,.405,.045,gold).rotation.x=half
    cyl(mug,0,.784,0,.375,.371,.021,coffee)
    ring(mug,0,.042,0,.316,.044,pottery).rotation.x=half
    ball(mug,0,.412,.376,.263,.236,.039,0xf5f2d2)
    tag(mug,'07',0,.402,.427,.37,.271,'#153e51')
    const steam=[-.18,.09].map(x=>{
      const plume=group(mug,x,.844,0)
      arc(plume,[[0,0,0],[.064,.214,.015],[-.036,.414,0],[.072,.66,0]],.031,mat(0xd2f9fa,'glow'))
      return plume
    })
    return (t,p,q)=>{
      const step=(a,b)=>ease(a,b,t)
      const enter=step(0,.35),reveal=step(1.32,1.56)
      const beat=Math.sin(Math.PI*3*clamp((t-.315)/1.11))
      const reach=step(1.895,2.25),leave=step(3.115,3.89)
      const bounce=.585*beat*beat
      const y=2.43+bounce
      winner.visible=t>0 && t<3.89
      winner.position.set(-3.85+2.58*enter+.2*reveal-3.15*reach+1.93*step(2.25,2.67)-2.15*leave,
        y+.107*reveal+.192*step(2.12,2.67)+.238*step(2.65,3.18),.9)
      winner.rotation.z=.38*bounce+.118*reveal
      flash((t-1.52)/.67)
      const hide=step(1.78,2.13)
      loser.visible=t>0 && t<2.13
      loser.position.set(3.985-2.643*enter-.025*reveal+2.84*hide,y-.115*reveal+.44*hide,.265)
      loser.scale.x=-1
      loser.rotation.z=-.38*bounce-.123*hide
      play(reveal)
      // Winner takes a coffee break. Keep the handle under the curled fingers.
      mug.visible=t>2.25 && t<3.89
      mug.position.set(winner.position.x+.934,winner.position.y-.422,.827)
      mug.rotation.x=.22
      mug.rotation.z=.08*Math.sin(7*t)
      steam.forEach((s,i)=>{
        s.scale.y=.74+.25*Math.sin(t*7+i*2.7)
        s.rotation.z=.21*Math.sin(t*6+i)
      })
      // The orange glove comes back through the ceiling to pick up both.
      const descend=step(2.045,2.592),grip=step(2.581,2.845)
      const lift=.197*step(2.857,3.115)+5.43*step(3.117,3.872)
      const x=.48*step(2.758,3.127)
      tool.visible=t>2.045 && t<3.872
      tool.position.set(x,lift+4.44*(1-descend),0)
      close(.245*(1-grip))
      p.visible=q.visible=t<3.872
      const spacing=.82-.115*grip
      p.position.set(x-spacing,lift,0)
      q.position.set(x+spacing,lift,0)
    }
  }

  tunnelActs.punch=(kit,root)=>{
    const {group,cyl,ball,ring,box,rod,mat,ease,tag,clamp}=kit
    const {stars,arc,gold}=props(kit,root)
    const cherry=mat(0xe9243e,'leather'),dark=mat(0x9c112f,'leather')
    const cream=mat(0xffefcf,'leather'),frame=mat(0x243b53,'paint')
    const steel=mat(0xd0e2e8,'steel'),amber=mat(0xffb016)
    const glove=group(root)
    // Raised welt, leather thumb, wrist binding and enamel snap.
    ball(glove,.052,.043,0,.718,.698,.649,cherry)
    ball(glove,-.429,-.04,0,.444,.512,.457,cherry)
    arc(glove,[[-.642,-.23,.31],[-.422,-.086,.461],[-.161,-.088,.593],[.143,-.334,.521]],.026,dark)
    ball(glove,-.234,-.265,.385,.477,.264,.217,cherry).rotation.z=.216
    arc(glove,[[-.495,-.401,.55],[-.356,-.397,.575],[-.213,-.36,.588],[-.06,-.31,.578]],.017,cream)
    const cuff=group(glove,-.88,0,0)
    cuff.rotation.z=half
    cyl(cuff,0,0,0,.397,.441,.438,dark)
    for(const s of [-1,1]) ring(cuff,0,.196*s,0,.414-s*.021,.056,cream).rotation.x=half
    ball(cuff,0,0,.411,.127,.123,.039,gold)
    const spring=group(root,-3.424,.767,0),helix=[]
    for(let i=0;i<=120;i++) {
      const angle=turn*6*i/120
      helix.push([i/120,.247*Math.cos(angle),.247*Math.sin(angle)])
    }
    arc(spring,helix,.044,steel,120)
    const receiver=group(root)
    for(const side of [-1,1]) {
      const gate=group(receiver,side*2.824,1.176,0)
      box(gate,0,0,-.8,.889,2.24,.143,frame,.06)
      box(gate,0,1.09,0,.99,.14,1.98,amber,.045)
      box(gate,0,0,.93,.668,2.266,.256,frame,.07)
      for(let i=0;i<7;i++)
        box(gate,0,.28*(i-3),1.066,.59,.131,.045,amber,.021).rotation.z=side*.29
    }
    const burst=stars(root,[[-.54,1.72,.44,.49],[.61,1.906,.153,.283],[1.44,.456,.537,.481],
      [1.341,1.48,.354,.386],[1.904,1.899,.226,.219]])
    const rays=group(root,-.55,.774,.744)
    for(const i of [-1,0,1,2]) {
      const a=i*.49
      rod(rays,[.32*Math.cos(a),.32*Math.sin(a),0],[1.04*Math.cos(a),1.04*Math.sin(a),0],
        .026,mat(0xffca40,'glow'))
    }
    // A very earnest inspection panel, on a pair of steel hangers.
    const panel=group(root)
    for(const side of [-1,1]) {
      box(panel,side*1.36,1.815,0,.122,2.786,.14,steel,.025)
      box(panel,side*1.36,.71,0,.323,.226,.196,amber,.04)
    }
    box(panel,0,0,0,4.38,1.442,.255,amber,.112)
    box(panel,0,0,.096,4.238,1.314,.163,frame,.075)
    for(const s of [-1,1]) for(const q of [-1,1])
      ball(panel,s*1.985,q*.52,.184,.042,.042,.021,steel)
    const lamp=group(panel,-1.56,0,.213)
    ring(lamp,0,0,0,.438,.064,steel)
    ball(lamp,0,0,0,.392,.392,.044,mat(0x27db8f,'glow'))
    rod(lamp,[-.233,0,.069],[-.053,-.156,.069],.061,frame)
    rod(lamp,[-.095,-.162,.069],[.219,.161,.069],.061,frame)
    tag(panel,'MANIPULATION',.45,.242,.183,2.754,.423,'#ffffff')
    tag(panel,'DÉLICATE EFFECTUÉE',.45,-.223,.183,2.888,.375,'#79ffbf')
    return (t,p)=>{
      const step=(a,b)=>ease(a,b,t)
      const wind=step(.49,1.075),punch=step(1.075,1.37),returning=step(1.412,1.765)
      const rattle=(step(.5,.91)-step(1.06,1.1))*Math.sin(75*t)
      const settle=Math.max(0,t-1.625)
      const x=-4.198+2.555*step(.08,.47)-.809*wind+2.989*punch-1.91*returning-
        2.82*step(1.894,2.483)+.312*Math.sin(24*settle)*Math.exp(-2.85*settle)
      glove.visible=t>0 && t<2.483
      glove.position.set(x,.767+.029*rattle,0)
      glove.rotation.z=.049*rattle+.154*(punch-returning)
      spring.visible=x>-2.343
      spring.scale.x=Math.max(.001,x+2.372)
      receiver.position.y=-2.6*(1-step(.021,.34)+step(1.735,2.125))
      receiver.visible=t>0 && t<2.125
      // The soft parcel buckles on impact before clearing the far hatch.
      const compress=step(1.184,1.234)-step(1.234,1.36)
      const u=clamp((t-1.189)/.379),fly=u*(1.41-.41*u)
      p.visible=t<1.568
      p.position.set(4.107*fly-.14*compress,.341*Math.sin(fly*Math.PI),0)
      p.scale.set(1-.243*compress,1+.176*compress,1+.081*compress)
      p.rotation.z=-.268*fly
      rays.visible=t>1.186 && t<1.417
      rays.scale.setScalar(.221+1.53*step(1.17,1.417))
      burst((t-1.164)/.604)
      panel.visible=t>1.49 && t<3.86
      panel.position.y=5.91-3.59*step(1.494,2.018)+.218*step(2.018,2.196)+3.46*step(3.432,3.862)
      lamp.visible=t>2.145
    }
  }
})()
