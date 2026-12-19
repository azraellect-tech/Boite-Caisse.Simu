"""Run from the checkout with Python, Playwright and Chromium."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
html = (root / 'index.html').read_text()
for script in ('three.min.js', 'jeu.js'):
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
        for(const tier of [0,1,2]) {
          x=bay.x;z=bay.z+5.4;heading=-Math.PI/2
          const p=pallets[tier]
          Object.assign(p,{x,z:bay.z+3.4,a:0,active:true})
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
        check(document.querySelector('output').textContent.includes('En stock 3'),'count')
        for(const tier of [1,2,0]) {
          for(let i=0;i<tier;i++) command(1)
          approachRack()
          command()
          check(cargo===pallets[tier],'retrieve '+tier)
          withdraw()
          while(target>levels[1]) command(-1)
          check(cargo===pallets[tier],'retained during descent')
          x=8;z=0;heading=0
          move(0,0,0,1/120)
          command()
          check(!cargo && pallets[tier].shipped,'delivery')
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
      console.log('54 storage and retrieval cycles OK')
    }""")
    browser.close()
