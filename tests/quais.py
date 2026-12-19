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
      function run(n) {
        for(let i=0;i<n;i++) simulate(1/120)
        update()
      }
      check(inlets.length===2 && inlets[0].load!==inlets[1].load,'distinct shipments')
      run(60)
      check(inlets.every(i=>i.door.position.y>0 && !i.belt.visible),'opening')
      run(120)
      const positions=inlets.map(i=>i.load.x)
      run(90)
      check(inlets.every((d,i)=>d.load.x>positions[i] && d.belt.visible && d.door.position.y>2.7),'advancing')
      check(!support(0) && !move(-1,0,0,1/120),'moving belt protected')
      run(600)
      check(inlets.every((d,i)=>!d.moving && !d.belt.visible && !d.door.position.y &&
        pallets[i].x===d.x && pallets[i].z===d.z && pallets[i].active),'ready')
      for(let i=0;i<2;i++) {
        const d=inlets[i]
        x=d.x+2;z=d.z
        handle();run(90)
        check(cargo===pallets[i] && !d.moving,'pickup blocks refill')
        keys.add('s');run(150);keys.clear();run(80)
        check(d.moving && !inlets[1-i].moving,'only clear dock replenishes')
        handle();run(600)
        check(pallets[i+2].active && pallets[i+2].z===d.z,'refill')
      }
      reset();run(600)
      for(const side of [-1,1]) {
        x=side*aisleX;z=-3.25;heading=-Math.PI/2
        keys.add('z');run(580);keys.clear();run(130)
        check(z<-24,'side aisle clear')
      }
      x=0;z=-13;wide=0;update();draw()
      check(!rows[0].frame.visible && rows[1].frame.visible,'foreground cutaway')
      z=-25;update();draw()
      check(!rows[1].frame.visible && rows[2].frame.visible,'second cutaway')
      x=-8;z=-3.25;heading=0
      keys.add('z');run(400);keys.clear()
      check(x>5,'central aisle unobstructed')
      console.log('Both docks, restocking, cutaways and aisle access OK')
    }""")
    browser.close()
