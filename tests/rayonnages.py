"""Run from the checkout with Python, Playwright and Chromium."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
html = (root / 'index.html').read_text()
for script in ('three.min.js', 'cannon.min.js', 'jeu.js'):
    html = html.replace(f'<script src="{script}"></script>',
                        f'<script>{(root / script).read_text()}</script>')

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1150, 'height': 810})
    page.on('console', lambda msg: print(msg.text) if msg.type == 'log' else None)
    page.evaluate('window.requestAnimationFrame = () => 0')
    page.set_content(html)
    page.evaluate("""() => {
      const check=(ok,name)=>{if(!ok) throw Error(name)}
      function run(n,k) {
        if(k) keys.add(k)
        for(let i=0;i<n;i++) simulate(1/120)
        keys.clear()
        update()
      }
      function command(step) {
        handle(step)
        run(460)
        check(lift===target,'lift stopped short')
      }
      function approachRack() {
        run(250,'z')
        run(40)
        check(inserted(shapes(rect(x,z,heading))),'insertion')
        const before=target
        command(1)
        check(target===before,'shelf interlock')
      }
      function withdraw() {
        run(135,'s')
        run(120)
        check(!inserted(shapes(rect(x,z,heading))),'withdraw')
      }
      for(const bay of bays) {
        reset();run(600)
        // Stage six pallets away from the docks, then fill the whole bay.
        // Vary the approach by 10 cm either side of the painted marks.
        const positions=pallets.map((p,i)=>{
          Object.assign(p,{x:i*2-5,z:5,a:0,active:true})
          const tier=Math.floor(i/2),side=i%2 ? 1 : -1
          return {p,tier,px:bay.x+side*(.85+(tier-1)*.10)}
        })
        for(const {p,tier,px} of positions) {
          x=px;z=bay.z+5.4;heading=-Math.PI/2
          Object.assign(p,{x,z:bay.z+3.4})
          command()
          check(cargo===p,'ground pickup')
          for(let i=0;i<tier;i++) command(1)
          approachRack()
          check(bayFor(footprint(cargo))===bay,'alignment '+[bay.id,tier,z,cargo.z])
          const location=[p.x,p.z,p.a]
          command()
          check(!cargo && p.bay===bay && p.stored && p.tier===tier,'storage')
          check(p.model.position.y===ground+tiers[tier],'deck height')
          check(location.every((n,i)=>n===[p.x,p.z,p.a][i]),'no snapping')
          withdraw()
          while(target>0) command(-1)
        }
        check(document.querySelector('output').textContent.includes('En stock 6'),'count')
        for(const index of [3,4,0,2,5,1]) {
          const {p,tier,px}=positions[index]
          const neighbour=pallets[index^1]
          const before=[neighbour.x,neighbour.z,neighbour.a]
          x=px
          for(let i=0;i<tier;i++) command(1)
          approachRack()
          command()
          check(cargo===p,'retrieve '+bay.id+' '+index)
          withdraw()
          while(target>levels[1]) command(-1)
          check(cargo===p,'retained during descent')
          check(before.every((v,i)=>v===[neighbour.x,neighbour.z,neighbour.a][i]),'neighbour moved')
          x=dock.x-2;z=dock.z;heading=0
          move(0,0,0,1/120)
          command()
          check(!cargo && p.shipped,'delivery')
          x=bay.x;z=bay.z+5.4;heading=-Math.PI/2
          update()
        }
      }
      reset();run(600)
      x=bays[0].x;z=-1;heading=-Math.PI/2
      const load=pallets[0]
      Object.assign(load,{x,z:-2.771,a:0})
      command()
      approachRack()
      check(bayFor(footprint(cargo))===bays[0],'fully seated '+cargo.z)
      command()
      withdraw()
      const other=pallets[1]
      Object.assign(other,{x,z:z-2,a:0,active:true})
      command()
      run(250,'z')
      check(cargo===other && !overlaps(footprint(load),footprint(other)),'occupied')
      check(load.bay===bays[0],'original pallet still stored')
      command()
      check(!cargo && !overlaps(footprint(load),footprint(other)),'set down beside occupied bay')
      console.log('108 storage and retrieval cycles OK')

      // The reference point is the lip, not the centre of the bay.
      function edge(tier,distance,angle=0) {
        reset();unload(5)
        const bay=bays[2]
        x=bay.x;z=-1;heading=-Math.PI/2
        const p=pallets[0]
        Object.assign(p,{x,z:-3,a:angle})
        handle()
        for(let i=0;i<tier;i++) handle(1)
        run(470)
        z=bay.z+halfDepth+distance+2
        check(move(0,0,0,1/120),'enter partly')
        check(!bayFor(footprint(p)),'outside full footprint')
        handle()
        run(45)
        check(!cargo && p.loose && !p.bay,'partial release')
        return p
      }
      for(const tier of [1,2]) {
        const stable=edge(tier,-.4,.05)
        run(130)
        check(stable.bay===bays[2] && stable.stored,'balanced overhang')
        check(Math.abs(stable.z-(bays[2].z+halfDepth-.4))<.003 &&
          Math.abs(stable.a-.05)<.003,'no recentring or straightening')
        handle();run(90)
        check(cargo===stable,'recover stable load')

        const tipping=edge(tier,.59)
        run(75)
        check(tipping.loose && tipping.model.position.y>tiers[tier]-.1,'forks catch load')
        run(144,'s')
        check(Math.abs(tipping.model.quaternion.x)>.1,'rotating after withdrawal')
        run(220)
        check(tipping.loose?.broken && broken===1 && !tipping.bay,'floor impact')
        run(460)
        check(!tipping.loose && broken===1,'recycled once')
      }
      // Same nine contacts, different mass distribution across the edge.
      const centre=pallets[0].cg
      pallets[0].cg={...centre,z:-.05}
      const balanced=edge(2,0)
      run(120)
      check(balanced.bay===bays[2],'centre of gravity inside')
      pallets[0].cg={...centre,z:.05}
      const unstable=edge(2,0)
      run(51);run(144,'s');run(240)
      check(unstable.loose?.broken,'centre of gravity outside')
      pallets[0].cg=centre

      const caught=edge(2,.35)
      run(51)
      run(144,'s')
      run(320)
      check(caught.loose?.broken && broken===1,'straps give way on sustained tilt')
      reset()
      check(!pallets.some(p=>p.loose) && !broken,'reset mid-fall')

      // Lower onto another carton and retrieve directly from that height.
      unload(5)
      const upper=pallets[0]
      x=inlets[0].x+2;handle();handle(1);run(270)
      z=inlets[1].z;move(0,0,0,1/120)
      handle();run(270)
      check(!cargo && Math.abs(upper.model.position.y-ground-palletHeight)<.005,'stacked')
      handle();run(240)
      check(cargo===upper,'stack retrieval')
      console.log('Overhang, falls, recovery and stacking OK')
    }""")
    browser.close()
