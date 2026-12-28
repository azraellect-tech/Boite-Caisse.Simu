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
    # Keep the projection and CSS layout, rasterise the long manoeuvre at half
    # resolution so software WebGL can run every transition with HDR enabled.
    page = browser.new_page(viewport={'width': 1150, 'height': 810}, device_scale_factor=.5)
    page.on('console', lambda msg: print(msg.text) if msg.type == 'log' else None)
    page.evaluate('window.requestAnimationFrame = () => 0')
    page.set_content(html)
    page.evaluate("document.querySelector('#start').click()")
    page.evaluate("""() => {
      const check=(ok,name)=>{if(!ok) throw Error(name)}
      function run(n,k) {
        if(k) keys.add(k)
        for(let i=0;i<n;i++) simulate(1/120)
        keys.clear()
        update()
      }
      const bay=bays[8]
      const p=pallets[0], neighbour=pallets[1]
      function load(tier) {
        reset();wide=0;viewLabel();unload(5)
        x=bay.x-.85;z=bay.z+7;heading=-Math.PI/2
        Object.assign(p,{x,z:z-2,a:0})
        Object.assign(neighbour,{x:bay.x+.85,z:bay.z+.25,bay,tier,a:0})
        handle()
        for(let i=0;i<tier;i++) handle(1)
        run(450)
        draw()
        check(cargo===p && !placement.active,'no zoom at a distance')
      }
      function position(distance,angle=0) {
        heading=-Math.PI/2+angle
        x=bay.x-.85-2*Math.sin(angle)
        z=bay.z+distance+2*Math.cos(angle)
        check(move(0,0,0,1/120),'position')
      }
      function normal() {
        check(!placement.progress && !outline.parent && !cabDepth.visible,'view reset')
        check(cabSurfaces.every(m=>m.visible && m.opacity===1),'cab restored')
        check(p.surfaces.every(m=>m.opacity===1 && !m.transparent && m.depthWrite),'carton restored')
      }
      function rear() {
        check(placement.active && placement.progress===1 && placement.load===p,'rear view')
        check(outline.parent===p.box.children[0] && guide.hidden,'outline only on carried carton')
        check(cabDepth.visible && cabSurfaces.every(m=>m.visible && m.transparent &&
          m.opacity>.2 && m.opacity<.65),'truck translucent')
        check(forks.children.filter(m=>m.userData.blade).every(m=>m.material.opacity===1),'solid blades')
        check(p.surfaces.every(m=>m.opacity>0 && m.opacity<.5 && m.transparent),'see through carton')
        check(neighbour.box.children.every(m=>m.material.opacity===1),'neighbour stays opaque')
        check(p.model.children[0].material.opacity===1,'feet stay visible')
        for(const obj of [truck,p.model]) {
          const bounds=new THREE.Box3().setFromObject(obj)
          for(const corner of [bounds.min,bounds.max]) {
            corner.project(camera)
            check(Math.abs(corner.x)<1 && Math.abs(corner.y)<1,'truck and load in frame')
          }
        }
      }
      for(const tier of [0,1,2]) {
        load(tier)
        position(3.6)
        run(25);draw()
        check(placement.progress>0 && placement.progress<1,'smooth entry')
        run(60);draw()
        rear()
        const view=camera.getWorldDirection(new THREE.Vector3())
        check(Math.abs(view.x)<1e-6 && view.z<-.9,'behind load')
        position(3.9);run(70)
        check(placement.active,'no flicker at boundary')
        position(4.5);run(80);draw()
        normal()
        position(2,.25);run(80);draw()
        camera.getWorldDirection(view)
        check(Math.abs(view.x/view.z+Math.tan(.25))<1e-5,'tracks steering')
        position(.25);run(70);draw()
        const before=[p.x,p.z,p.a]
        handle();run(28);draw()
        check(!cargo && placement.progress>0 && placement.progress<1,'smooth exit')
        run(70);draw()
        normal()
        check(p.bay===bay && p.tier===tier && before.every((v,i)=>v===[p.x,p.z,p.a][i]),'exact deposit')
        handle();run(20);draw()
        check(cargo===p && cargo.withdrawing && placement.active,'view starts on pickup')
        run(65);draw()
        rear()
        run(60,'s');draw()
        check(velocity<0 && cargo===p && cargo.withdrawing,'reversing in rack')
        rear()
        run(220,'s');draw()
        check(cargo===p && !cargo.withdrawing,'clear of rack')
        normal()
        run(150)
        position(3.5);run(80);draw()
        rear()
      }
      load(1);position(2.6,Math.PI/2);run(80);draw()
      normal()
      position(2.5);run(80);draw()
      check(placement.active,'ready to switch view')
      window.tickCamera=()=>{run(80);draw()}
      window.testOverview=()=>{
        position(4.5);run(80);draw()
        check(!placement.manual,'leave manual override')
        normal()
        position(3);run(80);draw()
        rear()
        velocity=-.5
        resetPlacementView()
        run(1)
        check(velocity<0 && placement.active,'automatic entry while reversing')
      }
    }""")
    page.keyboard.press('v')
    page.evaluate('tickCamera()')
    assert page.evaluate('wide===1 && !placement.progress && cargo.surfaces.every(m=>m.opacity===1)')
    page.keyboard.press('v')
    page.evaluate('tickCamera()')
    assert page.evaluate('wide===driverView && !placement.progress && interior.visible')
    page.keyboard.press('v')
    page.evaluate('tickCamera()')
    assert page.evaluate('wide===0 && placement.active && !interior.visible')
    page.keyboard.press('v')
    assert page.evaluate('wide===1 && placement.manual')
    page.evaluate('tickCamera();testOverview()')
    page.evaluate('reset();draw()')
    assert page.evaluate('!placement.progress && !outline.parent && !cargo && cabSurfaces.every(m=>m.visible)')
    print('Camera, visibility, all three levels, extraction, manual view and reset OK')
    browser.close()
