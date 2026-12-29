// The same little lacquered eyes tie the alien, courier and bunny together.
// Blink and gaze depend only on the shot clock, even while scrubbing backwards.
;(()=>{
  const pi=Math.PI,tau=2*pi,sides=[-1,1]
  function eyes({group,ball,mat},parent,spacing,y,z,r){
    const pupils=[]
    for(const s of sides){
      const eye=group(parent,s*spacing,y,z)
      ball(eye,0,0,0,r,r*1.28,r*.62,mat(0x101833,'paint'))
      ball(eye,-r*.25,r*.4,r*.51,r*.26,r*.26,r*.14,mat(0xfffbda,'glow'))
      ball(eye,r*.38,-r*.33,r*.5,r*.11,r*.11,r*.09,mat(0xc5faff,'glow'))
      pupils.push(eye)
    }
    return (t,at)=>{for(const eye of pupils) eye.scale.y=.06+.94*Math.min(1,Math.abs(t-at)*13)}
  }

  // Sparkles taper to four points, like a glint on a polished wand.
  function glints({group,mat},root,n){
    const geometry=new THREE.OctahedronGeometry(1)
    const stars=[]
    for(let i=0;i<n;i++){
      const g=group(root),m=mat(i%2?0xffba39:0xfff5ac,'glow')
      for(const size of [[.33,1,.28],[.82,.24,.25]]){
        const point=new THREE.Mesh(geometry,m)
        point.scale.set(...size)
        g.add(point)
      }
      stars.push(g)
    }
    return (fraction,x,y,z,reach)=>{
      for(let i=0;i<n;i++){
        const f=fraction*1.32-.32*(i%3)/2,a=2.4*i,d=reach*Math.sqrt(Math.max(f,0))
        const g=stars[i]
        g.visible=f>0 && f<1
        if(!g.visible) continue
        g.position.set(x+Math.cos(a)*d,y+Math.sin(a)*d+.45*f,z-.12*Math.sin(i))
        g.rotation.z=a+f*2
        g.scale.setScalar((.13+.055*(i%3))*Math.sin(pi*f))
      }
    }
  }

  tunnelActs.ufo=(kit,root)=>{
    const {group,ball,cyl,ring,rod,mat,ease,clamp}=kit
    const blue=mat(0x1471af),rim=mat(0x234477,'steel'),tangerine=mat(0xff8a21)
    const silver=mat(0xcde3e5,'steel'),mint=mat(0x7affdd,'glow'),amber=mat(0xff9a27,'glow')
    const ship=group(root),rotor=group(ship)
    const hoop=(g,y,r,t,m)=>{ring(g,0,y,0,r,t,m).rotation.x=pi/2}
    // Contrarotating saucer belt and a recessed, concentric tractor-beam lens.
    cyl(ship,0,.24,0,.83,1.66,.35,blue,48)
    cyl(ship,0,-.12,0,1.65,.71,.36,silver,48)
    hoop(ship,.09,1.59,.094,tangerine)
    hoop(ship,-.055,1.55,.045,rim)
    cyl(ship,0,-.305,0,.76,.66,.125,rim)
    hoop(ship,-.38,.58,.066,mint)
    ball(ship,0,-.365,0,.51,.12,.51,mint)
    for(let i=0;i<16;i++){
      const a=i*tau/16
      const light=group(rotor,1.638*Math.sin(a),.018,1.638*Math.cos(a))
      light.rotation.y=a
      ball(light,0,0,.012,.171,.098,.077,rim)
      ball(light,0,0,.061,.125,.061,.046,i%2?mint:amber)
    }
    hoop(ship,.41,.83,.068,silver)
    hoop(ship,.45,.785,.033,mint)
    const alien=group(ship,0,.45,.15),skin=mat(0x94e749),tips=[]
    ball(alien,0,.37,0,.46,.39,.362,skin)
    const blink=eyes(kit,alien,.176,.397,.318,.106)
    ball(alien,0,.223,.326,.075,.05,.024,0x211c38)
    for(const s of sides){
      ball(alien,s*.29,.276,.258,.066,.034,.02,0xff867d)
      const stalk=group(alien,s*.235,.65,0)
      rod(stalk,[0,0,0],[0,.238,0],.024,skin)
      ball(stalk,0,.247,0,.086,.086,.086,amber)
      tips.push(stalk)
      ball(alien,s*.315,.042,.391,.108,.072,.077,skin)
    }
    // A clear bubble and two elongated glints read at the end of the belt.
    ball(ship,0,.397,0,.82,.962,.82,mat(0x92e5ff,'glass'))
    ball(ship,-.503,.98,.446,.048,.172,.037,mat(0xc3f3ff,'glow')).rotation.z=-.66
    ball(ship,-.63,.786,.447,.034,.046,.026,mint)
    const beam=group(root),waves=[]
    const haze=new THREE.MeshBasicMaterial({color:0x50ffab,transparent:true,opacity:.22,
      blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})
    const cone=new THREE.Mesh(new THREE.CylinderGeometry(.36,1.1,1,40,1,true),haze)
    beam.add(cone)
    for(let i=0;i<4;i++){
      const wave=group(beam)
      hoop(wave,0,1,.033,mint)
      waves.push(wave)
    }
    const burst=glints(kit,root,10)
    return (t,p)=>{
      const enter=ease(.05,.81,t),leave=ease(3.21,3.91,t),hover=enter*(1-leave)
      ship.visible=t>0 && t<3.92
      const sway=hover*(1-ease(.73,1.18,t)+ease(2.83,3.23,t))
      ship.position.set(-4.68*(1-enter)+.25*sway*Math.sin(6*t)+4.67*leave,
        3+.073*Math.sin(5.1*t)+1.55*(1-enter+leave),-.07)
      ship.rotation.z=.34*(1-enter)-.29*leave+.076*sway*Math.cos(8*t)
      ship.rotation.x=-.082+.032*Math.sin(3*t)
      rotor.rotation.y=t*1.83
      alien.rotation.y=.56*Math.sin(4.6*t)*(1-ease(.98,1.4,t)+ease(2.49,2.95,t))
      alien.rotation.x=.22*ease(.62,1.32,t)*(1-ease(2.27,2.9,t))
      blink(t,2.73)
      tips.forEach((g,i)=>g.rotation.z=(i?-.39:.39)+.148*Math.sin(9*t+i))
      const pull=ease(1.13,2.56,t),power=ease(.8,1.15,t)*(1-ease(2.55,2.78,t))
      const h=ship.position.y-.36
      beam.visible=power>.003
      beam.position.set(0,h,0)
      beam.scale.set(power,h*power,power)
      cone.position.y=-.5
      for(let i=0;i<waves.length;i++){
        const f=(t*1.11+i/4)%1,w=waves[i]
        w.position.y=f-1
        w.scale.set(1.08-.71*f,.14*Math.sin(pi*f),1.08-.71*f)
      }
      const shrink=ease(1.44,2.57,t)
      p.visible=shrink<.998
      p.position.set(.13*Math.sin(10*t)*Math.sin(pi*pull),pull*(h-.015),0)
      p.scale.setScalar(Math.max(.001,1-shrink))
      p.rotation.set(.15*Math.sin(t*7)*Math.sin(pi*pull),tau*pull,-.19*Math.sin(4*t)*Math.sin(pi*pull))
      burst(clamp((t-2.42)/.73),0,h,.64,1.16)
    }
  }

  tunnelActs.magic=(kit,root)=>{
    const {group,ball,cyl,ring,rod,mat,ease,clamp}=kit
    const velvet=mat(0x30205c,'fabric'),ink=mat(0x120e2d,'rubber')
    const satin=mat(0xd41b54,'fabric'),gold=mat(0xffbf4f,'gold'),white=mat(0xfffaeb,'fur')
    const rose=mat(0xff8d9d,'fur'),ivory=mat(0xffedc4),sapphire=mat(0x533fa1,'fabric')
    const hat=group(root)
    // The local pivot is the upper lip so a paw can lift it by the brim.
    cyl(hat,0,-.565,0,.7,.62,1.08,velvet,48)
    cyl(hat,0,-.206,0,.715,.696,.255,satin,48)
    cyl(hat,0,-.35,0,.7,.695,.036,gold)
    cyl(hat,0,-.045,0,1.03,.96,.092,sapphire,48)
    ring(hat,0,-.015,0,.996,.044,velvet).rotation.x=pi/2
    cyl(hat,0,.01,0,.625,.625,.015,ink,48)
    ring(hat,0,.013,0,.648,.028,gold).rotation.x=pi/2
    ring(hat,0,-.215,.705,.113,.028,gold)
    ball(hat,0,-.215,.728,.078,.078,.035,0x32d4d0)
    const wand=group(root)
    cyl(wand,0,.94,0,.074,.071,1.87,ink)
    for(const y of [.13,1.76]){
      cyl(wand,0,y,0,.086,.086,.26,ivory)
      cyl(wand,0,y<.5?.295:1.591,0,.08,.08,.059,gold)
    }
    const sparks=glints(kit,root,14),confetti=glints(kit,root,12)
    const bunny=group(root),head=group(bunny,0,1.58,.04),ears=[],paws=[],feet=[]
    ball(bunny,0,.751,0,.491,.716,.427,white)
    ball(bunny,0,.62,.282,.33,.41,.162,mat(0xffd5c2,'fur'))
    ball(bunny,-.449,.514,-.24,.236,.234,.236,white)
    ball(head,0,0,0,.697,.614,.573,white)
    const blink=eyes(kit,head,.264,.039,.505,.099)
    for(const s of sides){
      const ear=group(head,s*.266,.397,-.07)
      ball(ear,0,.544,0,.195,.658,.157,white)
      ball(ear,0,.558,.113,.112,.505,.066,rose)
      ears.push(ear)
      ball(head,.451*s,-.133,.409,.106,.067,.028,rose)
      ball(head,.136*s,-.204,.522,.182,.145,.096,white)
      for(const j of [-1,1]) rod(head,[s*.23,-.196,.561],[s*.749,-.195+j*.081,.526],.011,0x71495e)
      ball(bunny,.163*s,1.152,.407,.174,.13,.076,satin).rotation.z=s*.31
      const paw=group(bunny,.321*s,.958,.007)
      ball(paw,0,-.255,0,.143,.342,.148,white)
      ball(paw,0,-.556,0,.162,.178,.161,white)
      paws.push(paw)
      const foot=group(bunny,s*.242,.161,.064)
      ball(foot,0,0,.087,.241,.163,.354,white)
      feet.push(foot)
    }
    ball(head,0,-.123,.628,.096,.071,.051,0xeb5084)
    ball(bunny,0,1.153,.468,.096,.093,.076,gold)
    const pawTip=new THREE.Vector3(),rimOffset=new THREE.Vector3()
    return (t,p)=>{
      const tap=ease(.03,.58,t),withdraw=ease(.58,1.28,t)
      wand.visible=t>.03 && t<1.28
      wand.position.set(-2.2*(1-tap)+.03+2.7*withdraw,4.76-3.353*tap+3.4*withdraw,.18)
      wand.rotation.z=.84-.36*tap-1.42*withdraw
      const leap=ease(.59,1.27,t),fall=ease(1.25,1.76,t)
      sparks(clamp((t-.58)/.72),0,1.4,.74,1.27)
      p.visible=t<1.75
      p.position.set(-.68*leap,1.956*leap-.974*fall,.002)
      p.scale.setScalar(Math.max(.002,1-ease(.81,1.76,t)))
      p.rotation.set(0,pi*leap,.319*Math.sin(pi*leap))
      const arrive=ease(.75,1.33,t),pop=ease(1.786,2.14,t)
      const jump=ease(2.64,3.13,t),arc=Math.sin(pi*jump)
      const grab=ease(3.08,3.34,t),go=clamp((t-3.27)/.64)
      const run=5.44*go*go,hop=Math.abs(Math.sin(2*pi*go))
      hat.visible=t>.75 && t<3.92
      hat.position.set(-.68-3.33*(1-arrive)+run,1.108,0)
      hat.rotation.z=-.48*grab+.136*hop
      hat.scale.y=1-.111*Math.sin(pi*ease(1.6,1.966,t))
      bunny.visible=t>1.786 && t<3.92
      bunny.position.set(-.68+1.72*jump+run,.86*(1-jump)+.441*arc+.236*hop,.18*jump)
      const bounce=Math.sin(pi*ease(2.04,2.3,t))-.84*Math.sin(pi*ease(3.01,3.27,t))
      bunny.scale.set(pop,pop*(1+.085*bounce),pop)
      bunny.rotation.y=-.12*jump+.75*ease(3.23,3.59,t)
      bunny.rotation.z=-.19*arc-.197*hop
      head.rotation.y=-.686*ease(2.08,2.31,t)+1.407*ease(2.31,2.638,t)-.653*jump
      head.rotation.z=-.12*Math.sin(pi*pop)+.132*Math.sin(pi*jump)
      blink(t,2.355)
      confetti(clamp((t-1.782)/.83),-.68,2.03,.807,1.698)
      for(let i=0;i<2;i++){
        const s=sides[i]
        ears[i].rotation.z=-s*(.244+.195*arc+.186*Math.sin(pi*pop))+.131*Math.sin(16*t+i)+.37*hop
        ears[i].rotation.x=-.19*hop
        paws[i].rotation.z=s*(.521+.532*arc+(i ? .167*hop : 1.432*ease(2.94,3.126,t)))
        feet[i].rotation.z=s*.54*(arc+hop)
      }
      // Attach the right edge of the brim to the glove once it is grabbed.
      // Remain in the stage frame, even when the rabbit turns mid-leap.
      if(grab>0){
        const paw=paws[0]
        pawTip.set(0,-.556,0).applyQuaternion(paw.quaternion).add(paw.position)
        pawTip.multiply(bunny.scale).applyQuaternion(bunny.quaternion).add(bunny.position)
        rimOffset.set(.984,0,0).applyQuaternion(hat.quaternion)
        hat.position.lerp(pawTip.sub(rimOffset),grab)
      }
    }
  }

  tunnelActs.courier=(kit,root)=>{
    const {group,ball,box,cyl,ring,rod,tag,mat,ease,clamp}=kit
    const navy=mat(0x152546,'fabric'),blue=mat(0x165bd0,'fabric'),sole=mat(0x14182b,'rubber')
    const vest=mat(0xff7926,'fabric'),stripe=mat(0xfffaad),steel=mat(0xb4c9d7,'steel')
    const red=mat(0xe84033),kraft=mat(0xe3a462,'paper'),edge=mat(0x884620,'paper'),tape=mat(0xf4c475,'paper')
    const leather=mat(0x5c3327,'leather'),glove=mat(0xffefca,'fabric')
    const cart=group(root),dolly=group(cart,-.84,.25,0),wheels=[]
    const blade=box(dolly,.587,-.228,0,1.195,.044,1.176,steel,.016)
    for(const s of sides){
      const wheel=group(dolly,0,0,s*.581)
      ring(wheel,0,0,0,.177,.073,sole)
      const hub=cyl(wheel,0,0,0,.131,.131,.135,red)
      hub.rotation.x=pi/2
      ball(wheel,0,0,.072*s,.074,.074,.022,steel)
      box(wheel,0,.117,.072*s,.036,.047,.012,stripe)
      wheels.push(wheel)
      rod(dolly,[0,-.196,s*.45],[0,1.227,s*.45],.048,red)
      rod(dolly,[0,1.227,s*.45],[-.231,1.227,s*.45],.068,sole)
      ball(dolly,0,1.227,s*.45,.072,.072,.072,red)
    }
    for(const y of [.196,.72,1.227]) rod(dolly,[0,y,-.45],[0,y,.45],.043,red)
    const driver=group(cart,-1.784,0,-.055),body=group(driver,0,1.653,0)
    // An actual paper parcel under the work clothes, with folded flaps,
    // a packing-tape seam, tracking label and a blue peaked cap.
    box(body,0,0,0,1.308,1.765,1.134,kraft,.069)
    for(const s of sides){
      box(body,s*.317,.866,0,.621,.058,1.086,kraft,.019)
      box(body,s*.625,.835,0,.024,.022,1.08,edge)
      box(body,s*.358,-.529,.562,.558,.634,.093,vest,.032)
      box(body,s*.36,-.567,.616,.538,.121,.023,stripe)
      box(body,s*.103,-.529,.617,.041,.59,.025,navy)
      box(body,s*.641,-.527,0,.071,.63,1.103,vest,.028)
      box(body,s*.682,-.567,0,.014,.121,1.07,stripe)
      box(body,s*.66,.323,0,.031,.13,1.104,tape)
    }
    box(body,0,.899,0,.25,.016,1.11,tape)
    box(body,0,.709,.572,.251,.335,.021,tape)
    box(body,-.662,.431,-.128,.021,.386,.524,0xfffcf0)
    for(let i=0;i<8;i++) box(body,-.675,.48,-.335+i*.057,.011,.197,i%3?.018:.039,sole)
    const blink=eyes(kit,body,.284,.278,.577,.122)
    const mouth=group(body,0,.012,.581)
    ball(mouth,0,0,0,.121,.048,.037,sole)
    const peak=group(body,-.019,.865,0)
    ball(peak,0,.047,-.044,.728,.538,.647,blue)
    cyl(peak,0,.043,0,.708,.735,.111,navy)
    ball(peak,.094,.035,.639,.699,.079,.399,blue)
    ball(peak,0,.579,-.044,.098,.064,.098,vest)
    ball(peak,0,.311,.517,.246,.197,.095,navy)
    tag(peak,'07',0,.313,.617,.339,.237,'#ffec92')
    const feet=[]
    for(const s of sides){
      const leg=group(driver,s*.266,.854,0)
      rod(leg,[0,0,0],[0,-.662,.052],.109,navy)
      ball(leg,0,-.561,.077,.139,.11,.14,blue)
      const boot=group(leg,0,-.692,.068)
      box(boot,.076,-.11,.104,.475,.097,.526,sole,.041)
      ball(boot,.064,.012,.084,.257,.16,.29,leather)
      box(boot,.046,.128,.236,.234,.037,.036,stripe,.012)
      feet.push(leg)
    }
    // A mobile, clearly visible wristwatch, tilted up for its owner.
    const wrist=group(cart),forearm=group(cart)
    const upper=rod(forearm,[0,0,0],[0,1,0],.111,blue)
    const lower=rod(forearm,[0,0,0],[0,1,0],.103,navy)
    const right=rod(forearm,[0,0,0],[0,1,0],.139,blue)
    const elbow=ball(cart,0,0,0,.126,.126,.126,blue)
    const grip=group(cart)
    for(const hand of [wrist,grip]){
      ball(hand,.118,.089,.009,.184,.174,.149,glove)
      ball(hand,.009,.198,.064,.088,.112,.092,glove)
    }
    box(wrist,-.088,-.036,0,.244,.347,.273,leather,.05)
    const clock=group(wrist,-.085,-.037,.156)
    ring(clock,0,0,0,.189,.04,mat(0xf7ba4f,'gold'))
    cyl(clock,0,0,0,.167,.167,.035,0xfff8d7).rotation.x=pi/2
    box(clock,0,.055,.034,.027,.134,.02,navy)
    box(clock,.047,-.02,.051,.115,.029,.02,red).rotation.z=-.42
    const tick=group(cart)
    cyl(tick,0,.145,0,.126,.058,.504,mat(0xff442a,'glow'))
    ball(tick,0,-.271,0,.102,.102,.102,mat(0xffad31,'glow'))
    const a=new THREE.Vector3(),b=new THREE.Vector3(),up=new THREE.Vector3(0,1,0)
    function join(mesh,from,to){
      mesh.position.lerpVectors(from,to,.5)
      b.subVectors(to,from)
      mesh.scale.y=b.length()
      mesh.quaternion.setFromUnitVectors(up,b.normalize())
    }
    return (t,p)=>{
      const approach=ease(.03,.85,t),lift=ease(.85,1.07,t),tilt=.27*ease(.976,1.39,t)
      const watch=ease(1.47,1.956,t)*(1-ease(2.243,2.629,t))
      const alarm=Math.sin(pi*ease(2.12,2.652,t)),run=clamp((t-2.67)/1.21)
      const leave=5.012*run*run
      const step=18*t+run*9,pace=Math.sin(pi*approach)+Math.min(1,run*6)
      cart.visible=t>.03 && t<3.91
      cart.position.x=-3.74*(1-approach)-leave
      dolly.rotation.z=tilt
      blade.position.y=-.228+.098*lift
      for(const wheel of wheels) wheel.rotation.z=-cart.position.x/.25-tilt
      // Rotate the load around the dolly axle, rather than its own centre.
      const rise=-.25+.142*lift
      p.position.set(.84*(Math.cos(tilt)-1)-rise*Math.sin(tilt)-leave,
        .25+.84*Math.sin(tilt)+rise*Math.cos(tilt),0)
      p.rotation.z=tilt
      p.visible=t<3.91
      const bounce=.112*pace*Math.abs(Math.sin(step))+.286*alarm
      driver.position.set(-1.784-.068*lift-.318*run,bounce,-.055)
      body.rotation.set(.31*watch-.087*alarm,.268-.524*watch,-.06-.165*run+.082*watch)
      peak.rotation.z=.122+.172*alarm
      mouth.scale.y=.64+1.43*ease(2.135,2.31,t)
      blink(t,1.769)
      for(let i=0;i<feet.length;i++) feet[i].rotation.z=sides[i]*.706*pace*Math.sin(step)
      tick.visible=t>2.112 && t<2.8
      tick.position.set(-1.72,3.8+.219*alarm,0)
      tick.scale.setScalar(1.047*Math.sin(pi*ease(2.112,2.8,t)))
      tick.rotation.z=-.192
      const x=driver.position.x,y=driver.position.y
      grip.position.set(-.84-1.227*Math.sin(tilt)-.115,.25+1.227*Math.cos(tilt)-.067,.451)
      join(right,a.set(x+.475,y+1.353,.27),grip.position)
      elbow.position.set(x-.624,y+1.018+.182*watch,.524)
      wrist.position.set(x-.438+.43*watch+.171*pace*Math.cos(step),y+.86+.57*watch,.886+.174*watch)
      wrist.rotation.set(.38*watch,0,.214*watch)
      join(upper,a.set(x-.551,y+1.359,.156),elbow.position)
      join(lower,elbow.position,wrist.position)
    }
  }
})()
