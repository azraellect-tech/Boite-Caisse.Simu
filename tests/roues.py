"""Vérifier le roulement et la direction du chariot sur la simulation réelle."""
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
      function run(steps,...held) {
        keys.clear()
        for(const k of held) keys.add(k)
        for(let i=0;i<steps;i++) simulate(physicsStep)
        update()
      }
      const close=(a,b)=>Math.abs(a-b)<1e-8
      const rear=tyres.filter(t=>t.rear)
      const front=tyres.filter(t=>!t.rear)
      const centered=()=>!wheel.rotation.z && tyres.every(t=>!t.knuckle.rotation.y)
      const spin=t=>t.rim.rotation.z
      const steer=t=>t.knuckle.rotation.y
      check(front.length===2 && rear.length===2 && centered(),'two straight axles')
      unload(5)
      x=z=heading=0
      run(65,'z')
      check(x>.5 && tyres.every(t=>close(-spin(t)*tyreRadius,x)),'forward rolling')
      run(75)
      const stop=spin(front[0])
      run(12)
      check(tyres.every(t=>spin(t)===stop),'no creep at rest')
      run(55,'s')
      check(velocity<0 && tyres.every(t=>spin(t)>stop && close(-spin(t)*tyreRadius,x)),'reverse')
      run(70)
      for(const key of ['d','q']) {
        const sign=key==='d'?1:-1
        const start=heading
        const angles=tyres.map(spin)
        run(10,key)
        const partial=Math.abs(wheel.rotation.z)
        run(25,key)
        check(partial>0 && partial<-sign*wheel.rotation.z,'progressive steering wheel')
        check(front.every(t=>!steer(t)) && rear.every(t=>sign*steer(t)>0),'rear steer only')
        check(Math.abs(steer(rear.find(t=>t.side===sign)))>
              Math.abs(steer(rear.find(t=>t.side!==sign))),'inner wheel steers more')
        check(tyres.every((t,i)=>close(spin(t)-angles[i],
              t.side*halfTrack*(heading-start)/tyreRadius)),'opposite roll during pivot')
        run(36)
        check(centered(),'self-centering in external view')
      }
      for(const key of ['q','d']) {
        const sign=key==='d'?1:-1
        for(const gear of ['z','s']) {
          reset()
          unload(5)
          x=z=heading=0
          run(40,gear,key)
          const direction=gear==='s'?-1:1
          check(heading*sign*direction>0 && velocity*direction>0,'turn with '+gear+' + '+key)
          check(rear.every(t=>sign*steer(t)>0) && sign*wheel.rotation.z<0,'same steering in both gears')
          const angle=heading
          run(5,key)
          check((heading-angle)*sign*direction>0,'follow rolling direction while braking')
        }
        run(80,'z',key)
        check(velocity>0 && omega*sign>0,'return to forward steering')
        for(const speed of [2,3.5,5]) {
          reset();unload(5)
          x=z=heading=0
          velocity=-speed;omega=sign*1.75;steeringInput=-sign
          keys.add(key);keys.add('z')
          let crossing,minimum=Infinity
          for(let i=0;i<320;i++) {
            drive(physicsStep)
            if(velocity<0) continue
            crossing??=sign*heading
            minimum=Math.min(minimum,sign*heading)
          }
          const drift=(crossing-minimum)*180/Math.PI
          check(drift>.1 && drift<3 && omega*sign>0,'controlled residual yaw '+key+' '+speed)
        }
      }
      reset()
      unload(5)
      x=z=heading=0
      run(26,'z','d')
      check(spin(front[0])<spin(front[1]),'longer outside arc')
      reset()
      check(centered() && tyres.every(t=>!spin(t)),'restart')
      x=sideWall-3
      z=heading=0
      run(140,'z')
      const blockedAt=x, mark=spin(front[0])
      run(24,'z')
      check(!velocity && x===blockedAt && tyres.every(t=>spin(t)===mark),'stopped at wall')
      check(renderer.shadowMap.enabled && paving.map && pallets[0].box.children[0].material.map,
            'lighting and textures')
    }""")
    browser.close()
    print('Roulement, braquage arrière, virages, recul, butée et remise à zéro OK')
