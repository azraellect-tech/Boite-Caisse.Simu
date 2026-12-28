"""Vérifier le gyrophare en fonction de la charge et de la caméra."""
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
    page.keyboard.press('v')
    page.evaluate("""() => {
      const check=(ok,name)=>{if(!ok) throw Error(name)}
      const run=n=>{
        for(let i=0;i<n;i++) simulate(physicsStep)
        update()
        draw()
      }
      const dark=()=>!beam.intensity && !halo.visible && !beaconLens.material.emissiveIntensity
      unload(5)
      x=z=heading=0
      handle()
      run(80)
      check(fork.carry && !cargo && dark(),'empty raised forks')
      handle()
      run(80)
      Object.assign(pallets[0],{x:2,z:0,a:0})
      run(1)
      check(dark(),'forks under pallet')
      handle()
      run(80)
      check(cargo && halo.visible && beam.intensity>0 && beaconLens.material.emissiveIntensity>0,
            'loaded and stationary')
      const intensity=beam.intensity
      // Measure around the roof normal even while the suspension is settling.
      const local=obj=>truck.worldToLocal(obj.getWorldPosition(new THREE.Vector3()))
      const axis=()=>local(beam.target).sub(local(beam)).setY(0).normalize()
      const start=axis()
      run(36)
      check(Math.abs(start.dot(axis()))<1e-6,'quarter turn of the actual light')
      pauseGame()
      const angle=beacon.rotation.y
      frame(performance.now()+100)
      check(angle===beacon.rotation.y && beam.intensity===intensity,'frozen in pause')
      playGame()
      run(108)
      check(start.dot(axis())>.99999,'complete turn in 1.2 seconds')
      wide=driverView
      resetDriver()
      run(1)
      check(!halo.visible && beam.intensity>0 && beam.intensity<intensity,'cab without glare')
      wide=0
      handle(1)
      run(230)
      handle()
      run(80)
      check(!fork.carry && cargo && halo.visible && beam.intensity===intensity,'still suspended')
      handle(-1)
      run(230)
      check(!cargo && dark(),'deposited')
      handle()
      run(80)
      check(cargo && halo.visible,'picked up again')
      rupture(cargo)
      run(1)
      check(cargo.lost && dark(),'broken carton, pallet still on forks')
      reset()
      run(1)
      check(dark() && !beacon.rotation.y,'reset')
    }""")
    browser.close()
    print('Gyrophare, rotation, pause, cabine, dépose, reprise et perte du carton OK')
