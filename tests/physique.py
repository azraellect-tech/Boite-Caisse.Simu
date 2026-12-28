"""Run from the checkout with Python, Playwright and Chromium."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
html = (root / 'index.html').read_text()
for script in ('three.min.js', 'cannon.min.js', 'matieres.js', 'impacts.js', 'effets.js', 'eclairage.js', 'mesures.js', 'sons.js', 'jeu.js'):
    html = html.replace(f'<script src="{script}"></script>',
                        f'<script>{(root / script).read_text()}</script>')

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1150, 'height': 810})
    page.on('console', lambda msg: print(msg.text) if msg.type == 'log' else None)
    page.evaluate('window.requestAnimationFrame = () => 0')
    page.set_content(html)
    page.evaluate("document.querySelector('#start').click()")
    page.evaluate("""() => {
      const check=(ok,name)=>{if(!ok) throw Error(name)}
      function run(n,k='') {
        keys.clear()
        if(k) keys.add(k)
        for(let i=0;i<n;i++) simulate(1/120)
        keys.clear()
        update()
      }
      unload(5)
      // All four sides of a pallet, including the approach behind the cab.
      for(let i=0;i<4;i++) {
        const p=pallets[0]
        p.x=p.z=0
        heading=i*Math.PI/2
        function approachAt(distance,side) {
          x=-distance*Math.cos(heading)-side*Math.sin(heading)
          z=-distance*Math.sin(heading)+side*Math.cos(heading)
          update()
          drawGuide()
          return guide.toDataURL()
        }
        approachAt(5,0)
        check(guide.hidden,'guide out of range')
        const offAxis=approachAt(3.3,.305)
        check(!guide.hidden,'off-axis view')
        const short=approachAt(2.65,0)
        const aligned=approachAt(2,0)
        check(!guide.hidden && short!==aligned && offAxis!==short,'guide tracks position')
        const cg=p.cg
        p.cg={...cg,x:.28,z:.28}
        check(approachAt(2,0)===aligned,'no centre of gravity marker')
        p.cg=cg
        handle()
        run(60)
        drawGuide()
        check(guide.hidden && cargo===p,'guide after pickup')
        reset();unload(5)
      }
      function raiseToTop() {
        handle()
        handle(1)
        handle(1)
      }
      function lowerToGround() {
        handle(-1)
        handle(-1)
        handle()
      }
      // Full travel to the second shelf at 120 simulation steps per second.
      raiseToTop()
      run(259)
      check(lift<raised,'empty lift ramp')
      run(1)
      check(lift===raised,'empty ascent')
      lowerToGround()
      run(298)
      check(lift>0,'descent ramp')
      run(1)
      check(lift===0,'descent')
      heading=0
      run(180,'z')
      check(Math.abs(velocity-5.025)<1e-6,'top speed')
      const brakeStart=x
      run(150)
      check(velocity===0 && x-brakeStart>2 && x-brakeStart<2.2,'braking distance')
      // Alternate steering every 300 ms with the truck stationary.
      // Measure lateral motion at 60 fps in local space, excluding yaw.
      function slalom(tier,mass) {
        reset();unload(5)
        x=inlets[0].x+2
        pallets[0].mass=mass
        handle()
        for(let i=0;i<tier;i++) handle(1)
        run(600)
        const lateral=()=>{
          const point=cargo.box.getWorldPosition(new THREE.Vector3())
          return (point.z-z)*Math.cos(heading)-(point.x-x)*Math.sin(heading)
        }
        const start=lateral()
        let previous=start,peak=0,jump=0
        for(const key of ['q','d','q','d','']) {
          const frames=key?18:60
          for(let i=0;i<frames;i++) {
            run(2,key)
            const current=lateral()
            peak=Math.max(peak,Math.abs(current-start))
            jump=Math.max(jump,Math.abs(current-previous))
            previous=current
          }
        }
        console.log('sway',tier,mass,'max step (cm)',jump*100)
        check(jump<.025 && peak<.15,'abrupt sway')
        check(Math.abs(previous-start)<.001 && !cargo.damage,'steering recovery')
        return peak
      }
      for(const mass of [740,1020]){
        const first=slalom(1,mass),second=slalom(2,mass)
        check(first>0 && second>first,'mast height effect')
      }
      pallets[0].mass=740
      function corner(slow) {
        reset();unload(5)
        x=inlets[0].x+2
        raiseToTop()
        run(338)
        check(cargo && lift===raised,'loaded ascent')
        heading=0
        x=-5
        move(0,0,0,1/120)
        keys.add('z')
        if(slow) keys.add('shift')
        for(let i=0;i<180;i++) simulate(1/120)
        check(slow ? velocity===.75 : velocity>3.9,'loaded speed')
        keys.add('d')
        for(let i=0;i<100;i++) simulate(1/120)
        return cargo.damage
      }
      check(corner(true)===0 && corner(false)>0,'cornering load')
      function impact(mass,speed) {
        reset();unload(5)
        const p=pallets[0]
        p.mass=mass
        z=.305
        x=inlets[0].x+3.091
        velocity=speed
        run(1,'z')
        const post=velocity
        check(post>0 && post<speed,'impact')
        run(60)
        const travel=inlets[0].x-p.x
        console.log('impact',mass,speed,post,travel)
        check(travel>0 && travel<.6 && !p.vx && !p.vz,'friction')
        return travel
      }
      const light=impact(650,3)
      check(light>impact(1020,3) && light>impact(650,1),'momentum')
      reset();unload(5)
      z=.305
      run(160,'z')
      const start=pallets[0].x
      run(120,'z')
      const creep=start-pallets[0].x
      check(creep>0 && creep<.3,'slow push')
      console.log('sustained push, m/s',creep)
      run(600,'z')
      check(pallets[0].x>=inlets[0].x-1.1 && velocity===0,'wall')
      function raise(mass) {
        reset();unload(5)
        x=inlets[0].x+2
        const p=pallets[0]
        p.mass=mass
        raiseToTop()
        let frames=0
        while(lift<raised && frames<400) {
          run(1)
          check(!pitch.q&&!roll.q,'flat contact')
          frames++
        }
        check(cargo===p && lift===raised,'lift')
        run(1)
        const angle=bend
        run(200)
        console.log('raise',mass,frames/120,angle, nose.q)
        check(bend===angle && bend<.01 && !p.damage,'stable')
        const onFork=new THREE.Vector3(p.u-1.04,0,p.v).applyMatrix4(forks.matrixWorld)
        p.model.updateMatrixWorld()
        const under=new THREE.Vector3(0,.24,0).applyMatrix4(p.model.matrixWorld)
        check(under.distanceTo(onFork)<.00001,'contact gap')
        return {angle,frames}
      }
      const a=raise(650), b=raise(1020)
      check(b.angle>a.angle && b.frames>a.frames,'load resistance')
      run(60,'s')
      run(100)
      run(20,'q')
      check(Math.abs(lean.q)>.005 && !cargo.lost,'turn')
      run(40,'q')
      run(200)
      check(!roll.q&&!pitch.q,'settled')
      lowerToGround()
      run(320)
      check(!cargo,'set down')
      pallets[0].mass=740
      const q=pallets[0].model.quaternion.clone()
      run(80,'s')
      run(90,'d')
      check(q.angleTo(pallets[0].model.quaternion)<1e-6,'ground rotation')
      reset();unload(5)
      x=inlets[0].x+2.8
      raiseToTop()
      run(185)
      check(pitch.q>.3 && cargo.damage>0,'overhang')
      lowerToGround()
      run(400)
      check(!cargo&&!broken,'recovery')
      reset();unload(5)
      x=inlets[0].x+2.8
      raiseToTop()
      run(600)
      check(broken===1 && cargo.fall.landed,'rupture')
      reset();unload(5)
      for(let i=1;i<=6;i++){
        x=inlets[0].x+2;z=inlets[(i-1)%2].z;heading=Math.PI
        handle();run(250)
        check(cargo,'pickup')
        const bay=bays[i-1]
        heading=-Math.PI/2;x=bay.x;z=bay.z+.2+cargo.u
        move(0,0,0,1/120)
        handle();run(250)
        check(!cargo && resting().some(p=>p.bay===bay),'placed in rack')
        handle();run(250)
        const exit=exits[i%2]
        x=exit.x;z=exit.z+cargo.u
        check(move(0,0,0,1/120),'enter exit')
        handle();run(80)
        check(delivered===i-1 && exit.load,'await pickup')
        run(105,'s');run(1400)
        check(delivered===i,'delivery')
        check(!exit.load && !exit.vehicle.visible,'dock reset')
      }
      console.log('OK')
    }""")
    page.evaluate('reset();unload(5);x=inlets[0].x+2;update()')
    for key, level in [('ArrowUp', 0), ('Space', 1), ('ArrowUp', 2),
                       ('ArrowUp', 3), ('ArrowUp', 3), ('ArrowDown', 2),
                       ('ArrowDown', 1), ('ArrowDown', 1), ('Space', 0)]:
        page.keyboard.down(key)
        page.keyboard.down(key)  # Auto-repeat should not skip a level.
        page.keyboard.up(key)
        page.evaluate("for(let i=0;i<260;i++) simulate(1/120)")
        assert page.evaluate("""index=>lift===levels[index] && !liftSpeed &&
            !!cargo===(index>0) && x===inlets[0].x+2 && z===0 && velocity===0""",level)
    print('Keyboard lift levels OK')
    browser.close()
