// Three little companies subcontracting the last few metres of the trip.
// All poses are functions of the transfer clock, including wheel spin and blinks.
;(()=>{
  const sides=[-1,1],pi=Math.PI
  const {sin,cos}=Math
  function eyes({group,ball,mat},parent,span,y,z,r,look) {
    const pair=group(parent,0,y,z)
    for(const s of sides) {
      const eye=group(pair,s*span,0,0)
      ball(eye,0,0,0,r,r*1.14,r*.74,0xfffef3)
      ball(eye,look*r-s*r*.13,0,.57*r,.64*r,.75*r,.37*r,0x243b53)
      ball(eye,look*r-s*r*.13,.02*r,.84*r,.46*r,.56*r,.17*r,0x081321)
      ball(eye,(look-.21)*r,.32*r,1.01*r,.18*r,.18*r,.08*r,mat(0xffffff,'glow'))
    }
    return pair
  }
  function blink(t,at) {
    return 1-.95*Math.max(0,1-Math.abs(t-at)*13)
  }

  tunnelActs.duck=(kit,root)=>{
    const {group,ball,box,cyl,ring,rod,tag,mat,ease}=kit
    const down=mat(0xffcc18,'fur'),wing=mat(0xffb000,'fur'),beak=mat(0xff7311)
    const vest=mat(0x079389,'fabric'),paint=mat(0xff9a0a),black=mat(0x182439,'rubber')
    const steel=mat(0xb9c9dc,'steel'),ink=mat(0x233d55),lamp=mat(0xfff3ae,'glow')
    // Wheelbase in the chassis space. Tilt around the front axle so that
    // the front contact patch stays exactly on the floor when overloaded.
    const axle=group(root),body=group(axle),wheels=[]
    box(body,-.56,.16,0,1.82,.77,1.14,paint,.18)
    box(body,-.66,-.08,0,1.62,.28,1.17,ink,.07)
    box(body,-1.23,.56,0,.56,.58,1.03,ink,.11)
    box(body,-.72,.565,0,1.15,.25,1.04,black,.11)
    tag(body,'07',-.53,.28,.581,.49,.28,'#172a40')
    for(let i=0;i<3;i++) box(body,-1.26,.45+.095*i,.522,.29,.041,.035,steel,.016)
    const mast=group(body,.305,0,0),fork=group(mast)
    for(const s of sides) {
      for(const x of [0,-1.06]) {
        const wheel=group(body,x,0,s*.585)
        wheels.push(wheel)
        const tire=cyl(wheel,0,0,0,.335,.335,.24,black)
        tire.rotation.x=pi/2
        ring(wheel,0,0,s*.114,.27,.055,black)
        cyl(wheel,0,0,s*.125,.221,.221,.051,steel).rotation.x=pi/2
        cyl(wheel,0,0,s*.16,.162,.162,.046,ink).rotation.x=pi/2
        rod(wheel,[0,.15,s*.19],[0,-.15,s*.19],.026,steel)
        cyl(wheel,0,0,s*.18,.091,.091,.065,paint,8).rotation.x=pi/2
      }
      box(mast,0,.706,s*.42,.16,1.951,.15,ink,.038)
      box(mast,.074,.706,s*.42,.032,1.837,.121,steel,.012)
      box(mast,0,1.735,s*.42,.24,.17,.22,paint,.047)
      box(mast,0,1.735,s*.533,.147,.089,.022,lamp,.021)
      box(fork,.157,.29,s*.37,.12,.58,.122,steel,.021)
      box(fork,.79,.087,s*.37,1.30,.073,.114,steel,.021)
    }
    box(mast,0,1.638,0,.14,.12,.84,ink,.036)
    box(fork,.107,.42,0,.15,.23,1.10,black,.025)
    cyl(mast,0,.16,0,.079,.079,.83,ink)
    cyl(fork,0,.11,0,.045,.045,.78,steel)
    rod(body,[-.27,.41,0],[-.37,1.01,0],.061,ink)
    ring(body,-.39,1.025,0,.35,.049,black).rotation.x=pi/2-.23
    // The operator leans with the load. Beak halves and eyelids stay
    // articulated independently of the oversize hard hat.
    const driver=group(body,-.723,.633,0)
    ball(driver,0,.462,0,.592,.637,.552,vest)
    for(const s of sides) {
      box(driver,s*.297,.56,.418,.14,.792,.14,mat(0xedffba,'fabric'),.065).rotation.z=s*.16
      const arm=group(driver,-.18,.68,s*.48)
      ball(arm,.29,-.153,0,.49,.244,.203,wing).rotation.z=-.37
      ball(arm,.598,-.29,0,.212,.16,.164,down)
    }
    const head=group(driver,0,1.335,0)
    ball(head,0,0,0,.88,.835,.76,down)
    const gaze=eyes(kit,head,.327,.16,.627,.226,.13)
    for(const s of sides) {
      ball(head,.58*s,-.203,.538,.168,.085,.064,0xff8840)
      ball(head,.334*s,.447,.586,.133,.035,.057,0x8e4a17).rotation.z=s*.23
    }
    const bill=group(head,0,-.18,.63),jaw=group(bill,0,-.05,0)
    ball(jaw,0,-.055,.33,.442,.106,.402,beak)
    ball(jaw,0,-.016,.303,.419,.101,.4,0x782236)
    ball(jaw,0,.039,.452,.26,.073,.207,0xff5663)
    ball(bill,0,.024,.319,.505,.127,.464,beak)
    for(const s of sides) ball(bill,s*.15,.134,.425,.046,.017,.052,0x96331c)
    const helmet=group(head,0,.569,0)
    const cap=mat(0xff5519)
    ball(helmet,0,.015,0,.879,.53,.794,cap)
    ball(helmet,0,0,.115,.979,.086,.937,cap)
    ball(helmet,0,.144,-.02,.135,.469,.724,0xff7720)
    box(helmet,0,.226,.764,.476,.32,.115,ink,.055)
    tag(helmet,'07',0,.228,.824,.384,.243,'#ffec92')
    return (t,p)=>{
      const enter=ease(.03,.94,t),lift=1.28*ease(.9,1.68,t)-.43*ease(2.51,2.9,t)
      const exit=ease(2.79,3.91,t),lurch=ease(1.46,1.88,t)-ease(2.31,2.64,t)
      const wobble=ease(2.62,2.71,t)-ease(2.71,2.9,t)
      const tilt=-.47*lurch-.073*wobble
      const nudge=.67*ease(.929,1.42,t)-5.035*exit
      const shift=-3.87*(1-enter)+nudge
      axle.position.set(shift-1.206,.335,0)
      body.rotation.z=tilt
      for(const wheel of wheels) wheel.rotation.z=-shift/.335-tilt
      fork.position.y=lift-.335
      driver.rotation.z=.137*lurch+.03*sin(14*t)-.19*wobble
      head.rotation.y=.4+.53*ease(1.01,1.51,t)-.88*ease(1.86,2.16,t)
      head.rotation.x=.07-.21*lurch+.14*wobble
      gaze.scale.y=blink(t,1.2)*blink(t,2.62)*(1+.12*lurch)
      helmet.position.y=.57+.16*sin(pi*ease(2.59,2.93,t))
      const quack=a=>sin(pi*ease(a,a+.26,t))
      jaw.rotation.x=.72*(quack(1.63)+quack(2.27))
      const arm=1.206,dy=lift-.335
      p.position.set(arm*cos(tilt)-arm-dy*sin(tilt)+nudge,.335+arm*sin(tilt)+dy*cos(tilt),0)
      p.rotation.z=tilt
      axle.visible=t>0 && t<3.93
      p.visible=t<3.93
    }
  }

  tunnelActs.curling=(kit,root)=>{
    const {group,ball,box,cyl,ring,rod,tag,mat,ease}=kit
    const navy=mat(0x102640,'fur'),white=mat(0xfffcee,'fur')
    const beak=mat(0xff841b),cherry=0xec2849,sky=0x10bcbc
    const gold=mat(0xffcd38,'gold'),ice=mat(0xc0faff,'glass')
    // Ice spreads under the belt and recedes. The scoring rings are
    // concentric in the xz plane, on the same axis as the departing load.
    const rink=group(root)
    box(rink,0,.018,0,4.82,.036,3.04,0x68bbda,.015)
    box(rink,0,.052,0,4.82,.032,3.04,ice,.015)
    for(const [i,r] of [.36,.71,1.016].entries()) {
      ring(rink,.94,.062,.28,r,.045,i===1?sky:cherry).rotation.x=pi/2
    }
    function bird(color,judge=false) {
      const sock=mat(color,'fabric')
      const skater=group(root),torso=group(skater,0,.244,0)
      const feet=[],wings=[]
      ball(torso,0,.477,0,.461,.596,.399,navy)
      ball(torso,0,.412,.12,.394,.477,.316,white)
      const face=group(torso,0,1.063,.045)
      ball(face,0,0,0,.504,.502,.45,navy)
      for(const s of sides) {
        ball(face,.159*s,-.033,.251,.285,.36,.225,white)
        const leg=group(skater,s*.203,.164,.081)
        feet.push(leg)
        ball(leg,0,.017,0,.158,.121,.254,beak)
        box(leg,0,-.095,0,.097,.128,.435,mat(0x7793a9,'steel'),.04)
        const wing=group(torso,s*.368,.731,0)
        ball(wing,0,-.232,0,.139,.362,.165,navy)
        wings.push(wing)
      }
      const gaze=eyes(kit,face,.183,.017,.441,.112,.13)
      ball(face,0,-.12,.501,.136,.091,.168,beak)
      // Knitted bobble hat and striped scarf with a free, fluttering tail.
      ball(face,0,.334,-.019,.468,.321,.418,sock)
      cyl(face,0,.271,-.012,.464,.486,.119,sock)
      cyl(face,0,.25,-.012,.486,.487,.043,white)
      ball(face,0,.69,-.038,.136,.137,.134,white)
      const scarf=group(torso,0,.731,-.042)
      ring(scarf,0,0,.018,.38,.087,sock).rotation.x=pi/2
      const tail=group(scarf,-.292,0,0)
      box(tail,-.255,0,0,.53,.129,.072,sock,.035)
      box(tail,-.399,0,0,.058,.132,.076,white,.014)
      if(judge) return {skater,torso,face,feet,wings,gaze,tail}
      // Broom pivots at the bristles. Sweep by yaw only, so the blade
      // does not float off the ice when moving side to side.
      const brush=group(skater,.113,0,.44)
      rod(brush,[.425,.102,0],[-.206,1.201,0],.034,mat(0xdee8de,'steel'))
      rod(brush,[.05,.756,0],[-.22,1.236,0],.054,sock)
      box(brush,.435,.127,0,.57,.093,.194,sock,.032)
      box(brush,.435,.051,0,.53,.098,.173,white,.013)
      for(let i=0;i<5;i++) box(brush,.231+i*.1,.05,.083,.05,.087,.013,sock)
      return {skater,torso,face,feet,wings,gaze,tail,brush}
    }
    const skaters=[bird(cherry),bird(sky)]
    const judge=bird(0xfdb123,true)
    const arms=group(judge.skater),hinge=group(arms,0,-.392,0)
    const board=group(hinge,0,.392,0)
    box(board,0,0,0,2.16,.906,.144,0x243b53,.067)
    box(board,0,0,.063,2.072,.829,.064,gold,.031)
    box(board,0,0,.091,1.987,.74,.032,0x092e44,.015)
    tag(board,'10/10',0,.01,.111,1.861,.667,'#fff484')
    const handles=group(arms,0,-.392,0)
    for(const s of sides) {
      rod(handles,[s*.636,0,0],[s*.549,-1.019,0],.039,mat(0xba8642,'wood'))
      ball(handles,s*.549,-.886,0,.117,.157,.128,navy)
      ball(board,s*.895,0,.115,.049,.049,.027,mat(0xfffcdb,'glow'))
    }
    const chips=[]
    for(let i=0;i<16;i++) chips.push(box(root,0,0,0,.072,.062,.082,i%2?white:ice,.02))
    return (t,p)=>{
      const bloom=ease(.03,.505,t)-ease(3.64,3.93,t)
      rink.visible=bloom>0
      rink.scale.set(bloom,bloom,bloom)
      const slide=ease(1.42,3.11,t)
      p.position.set(3.907*slide,.068*bloom,-.767*ease(.02,1.6,t))
      p.rotation.y=slide*pi*.6
      p.visible=t<3.11
      for(const [i,{skater,torso,face,feet,wings,gaze,tail,brush}] of skaters.entries()) {
        const s=sides[i],enter=ease(.289+i*.111,.965+i*.17,t)
        const exit=ease(1.89+i*.141,2.944-i*.203,t)
        const phase=t*16+i*pi,stroke=sin(phase)
        const lean=sin(phase*.5)
        skater.visible=enter>0 && exit<1
        skater.position.set(s*(1.535+2.72*(1-enter))+.133*lean+exit*5.61,.068,.681-.043*i)
        skater.rotation.y=-s*.364*(1-exit)+.47*exit
        skater.scale.x=-s
        torso.position.y=.211+.03*sin(phase*2)
        torso.rotation.z=-.143-.08*stroke
        face.rotation.y=.27*stroke
        face.rotation.x=.114+.071*lean
        gaze.scale.y=blink(t,1.365+i*.546)
        tail.rotation.z=.057+.154*lean
        brush.rotation.y=.29*stroke
        brush.position.x=.346*stroke+.179
        for(let j=0;j<2;j++) {
          const foot=feet[j]
          foot.position.z=.058+.095*lean*sides[j]
          foot.rotation.y=.15+.21*lean*sides[j]
          const wing=wings[j]
          wing.rotation.x=-1.05-.33*stroke
          wing.rotation.z=j?-.455:.763
        }
      }
      const up=ease(1.86,2.56,t),award=ease(2.42,2.85,t),down=ease(3.487,3.91,t)
      judge.skater.visible=up>0 && down<1
      judge.skater.position.set(-4.536+4.476*up+4.302*down,.073*bloom,-.721)
      judge.skater.scale.setScalar(1.138)
      judge.face.rotation.y=.491*sin(1.59*t+.7)
      judge.gaze.scale.y=blink(t,3.12)
      const pop=sin(pi*ease(2.68,3.03,t))
      // Unfold the scorecard face down, clear the beak and flip it overhead.
      arms.position.y=.877+2.107*award+.085*pop
      arms.position.z=.86-.389*ease(2.698,2.85,t)
      hinge.rotation.x=1.68*(1-ease(2.542,2.85,t))-.083*pop
      handles.scale.y=.21+.79*award
      arms.rotation.z=.074*sin(10*t)
      for(let i=0;i<2;i++) {
        const s=sides[i],arm=judge.wings[i],theta=arms.rotation.z
        const grip=.392+.886*handles.scale.y
        const dx=.549*s*cos(theta)+grip*sin(theta)-arm.position.x
        const dy=arms.position.y+.549*s*sin(theta)-grip*cos(theta)-.244-arm.position.y
        const dz=arms.position.z
        arm.rotation.set(-Math.atan2(dz,-dy),0,Math.atan2(dx,Math.hypot(dy,dz)))
        arm.scale.y=Math.hypot(dx,dy,dz)/.553
      }
      for(let i=0;i<chips.length;i++) {
        const chip=chips[i],b=skaters[i%2].skater,f=(t*2.9+i*.383)%1
        chip.visible=b.visible && t<2.61
        chip.position.set(b.position.x-(.14+f*.79)*sides[i%2],.109+.311*sin(pi*f),1.072+.102*cos(i*17))
        chip.rotation.z=i+f*10
        chip.scale.setScalar(1-f)
      }
    }
  }

  tunnelActs.snail=(kit,root)=>{
    const {group,ball,box,cyl,ring,rod,tag,mat,ease}=kit
    const lime=mat(0x9ceb40,'rubber'),belly=mat(0xf4ee74,'rubber')
    const navy=mat(0x103554),white=mat(0xfff8d4),orange=mat(0xff5716)
    const lamp=mat(0xffbe28,'glow'),flame=mat(0x7affff,'glow'),steel=mat(0xb1cbd2,'steel')
    const rig=group(root),slug=group(rig),neck=group(slug,1.344,.379,0)
    const bellyPad=ball(slug,.35,.191,0,1.91,.191,.561,belly)
    ball(slug,.327,.352,0,1.859,.274,.51,lime)
    ball(neck,0,.505,0,.396,.848,.384,lime)
    const shell=group(slug,0,1.227,0)
    ball(shell,0,0,0,.919,.89,.782,orange)
    const curl=[]
    for(let i=0;i<80;i++) {
      const t=i/79,theta=t*4.77*pi,r=.14+.692*t
      curl.push(new THREE.Vector3(r*cos(theta),r*sin(theta),.777*Math.sqrt(1-r*r)))
    }
    const spiral=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curl),88,.069,10,false),white)
    shell.add(spiral)
    // The saddle receives the parcel at the apex of a spring toss.
    box(shell,0,.784,0,1.437,.143,1.015,navy,.054)
    for(const s of sides) box(shell,.624*s,.787,0,.099,.149,1.016,lamp,.031)
    const head=group(neck,.101,1.188,0)
    ball(head,0,0,0,.625,.577,.53,lime)
    ball(head,0,-.063,.523,.188,.171,.089,0x54283a)
    ball(head,.035,-.135,.588,.105,.068,.036,0xfa6b70)
    ball(head,-.03,.144,.497,.279,.066,.059,lime)
    const stalks=[]
    for(const s of sides) {
      ball(head,.326*s,-.035,.436,.116,.061,.041,0xff8068)
      const stalk=group(head,s*.299,.31,0)
      cyl(stalk,0,.344,0,.077,.113,.753,lime)
      ball(stalk,0,.806,0,.296,.321,.299,lime)
      const eye=group(stalk,0,.814,.136)
      ball(eye,0,0,0,.271,.286,.24,white)
      const pupil=group(eye,.082,0,.192)
      ball(pupil,0,0,0,.161,.191,.109,navy)
      ball(pupil,-.045,.055,.107,.049,.051,.023,mat(0xffffff,'glow'))
      stalks.push({stalk,eye,pupil})
    }
    // A rotating yellow lens behind the two eye stalks.
    const helmet=group(head,0,.412,-.251)
    ball(helmet,0,0,0,.548,.349,.458,navy)
    cyl(helmet,0,.297,0,.182,.264,.141,steel)
    cyl(helmet,0,.51,0,.161,.181,.298,orange)
    ball(helmet,0,.66,0,.162,.064,.162,orange)
    const beacon=group(helmet,0,.515,0)
    box(beacon,0,0,.158,.146,.271,.054,lamp,.021)
    box(beacon,0,0,-.158,.146,.271,.054,lamp,.021)
    const placard=group(neck,.06,.265,.846)
    for(const s of sides) rod(placard,[s*.447,0,0],[s*.227,0,-.655],.037,steel)
    box(placard,0,0,0,1.635,.538,.11,navy,.046)
    box(placard,0,0,.046,1.571,.474,.048,0xffd442,.021)
    tag(placard,'EXPRESS',0,0,.073,1.47,.391,'#122d4e')
    // Twin turbines unfold out of the shell. Their casings, handles and
    // exhaust cones share the same hinge so they cannot drift apart.
    const pods=[]
    for(const s of sides) {
      const arm=group(shell,-.616,0,.1)
      const engine=group(arm,-.549,s*.411,.121)
      rod(arm,[0,0,0],[-.424,s*.41,.083],.089,steel)
      cyl(engine,0,0,0,.274,.274,.931,navy).rotation.z=pi/2
      ball(engine,.421,0,0,.277,.266,.268,steel)
      for(const x of [-.35,.067,.219])
        cyl(engine,x,0,0,.289,.289,x===.219?.094:.059,x===.219?steel:lamp).rotation.z=pi/2
      cyl(engine,-.542,0,0,.343,.193,.228,steel).rotation.z=pi/2
      cyl(engine,-.679,0,0,.32,.32,.086,orange).rotation.z=pi/2
      const jet=group(engine,-.69,0,0)
      cyl(jet,-.746,0,0,.012,.299,1.496,flame).rotation.z=pi/2
      cyl(jet,-.412,0,.07,.012,.289,.839,lamp).rotation.z=pi/2
      pods.push({arm,jet,s})
    }
    const jack=cyl(root,0,0,0,.218,.314,1,steel)
    const launcher=group(root)
    box(launcher,0,-.089,0,1.446,.176,1.23,navy,.068)
    for(let i=-2;i<=2;i++)
      box(launcher,i*.272,-.09,.616,.14,.15,.014,0xffc913).rotation.z=-.29
    const smoke=[]
    for(let i=0;i<10;i++) smoke.push(ball(root,0,0,0,.212,.212,.212,white))
    return (t,p)=>{
      const jump=ease(.071,.82,t),land=ease(1.027,1.348,t),spring=sin(pi*ease(1.349,1.64,t))
      const enter=ease(.495,1.095,t),launch=ease(3.174,3.837,t)
      const position=-.609-4.73*(1-enter)+.519*ease(1.355,3.109,t)+5.229*launch
      const base=1.227+.784+.143/2
      const up=1-ease(.337,.622,t)
      launcher.visible=t>.071 && up>0
      launcher.position.y=Math.min(3.19*jump,.921)*up
      jack.visible=launcher.position.y>.16
      jack.position.y=(launcher.position.y-.15)/2
      jack.scale.y=Math.max(.001,2*jack.position.y)
      const slither=sin(t*12)
      const kick=ease(2.958,3.17,t)
      rig.visible=enter>0 && launch<1
      rig.position.set(position,.66*launch,0)
      rig.rotation.z=.095*kick
      slug.scale.y=1-.065*spring
      bellyPad.scale.x=1.91+.067*slither
      neck.rotation.z=-.061-.031*slither+.084*kick
      head.rotation.y=.217+.2*sin(t*4.1)
      head.rotation.z=.031*slither+.118*spring
      beacon.rotation.y=t*14
      placard.rotation.z=-.071*slither
      for(const [i,{stalk,eye,pupil}] of stalks.entries()) {
        stalk.rotation.z=sides[i]*(-.194-.061*sin(t*7))+.107*kick
        eye.scale.y=blink(t,1.33)*blink(t,2.785)
        pupil.position.x=.032+.037*sin(t*5)+.055*kick
      }
      const boost=ease(2.233,2.752,t)
      for(const {arm,jet,s} of pods) {
        arm.visible=boost>0
        arm.rotation.z=1.154*s*(1-boost)
        arm.scale.setScalar(boost)
        jet.visible=t>2.868
        jet.scale.x=(.78+.19*sin(46*t+s))*(.29+1.38*kick)
      }
      const h=base*slug.scale.y
      p.position.set(-.609*ease(.826,1.202,t)+(position+.609)*land-h*sin(rig.rotation.z),
        3.19*jump+(h-3.19)*land+h*(cos(rig.rotation.z)-1)+rig.position.y,0)
      p.rotation.z=.16*sin(pi*jump)+rig.rotation.z
      p.visible=launch<1
      for(let i=0;i<smoke.length;i++) {
        const cloud=smoke[i],u=ease(3.06+i*.029,3.6+i*.03,t)
        cloud.visible=u>0 && u<1
        cloud.position.set(-1.61+i*.25-u,1.144+.465*sin(i*3.86)+u*.483,.017+.274*sin(i))
        const size=.337*sin(pi*u)
        cloud.scale.set(size,size*.767,size)
      }
    }
  }
})()
