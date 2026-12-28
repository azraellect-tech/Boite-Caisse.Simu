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
      window.run=n=>{
        for(let i=0;i<n;i++) simulate(1/120)
        update()
      }
      window.startInAisle=loaded=>{
        reset();unload(5)
        x=0;z=-12;heading=0
        if(loaded) Object.assign(pallets[0],{x:2,z:-12,a:0})
        run(1)
      }
    }""")

    def check_forks(tier, carry, loaded):
        state = page.evaluate("""() => [fork.base, fork.carry, lift,
            document.querySelector('#mode').textContent,
            document.querySelector('#height').textContent,
            document.querySelector('#travel').textContent,
            document.querySelector('#level-meter').dataset.level,
            cargo?.id || 0]""")
        expected = 1.90 * tier + (.195 if carry else 0)
        assert abs(state[2]-expected)<1e-6, state
        assert state[:2] == [1.90*tier, carry], state
        assert state[3:] == ['Porter' if carry else 'Déposer',
                            ['Sol', '1er étage', '2e étage'][tier],
                            '', str(tier), int(loaded)], state

    def press(key, steps=210):
        page.keyboard.press(key)
        page.evaluate('n=>run(n)', steps)

    for loaded in (False, True):
        page.evaluate('startInAisle', loaded)
        check_forks(0,False,False)
        press('Space')
        check_forks(0,True,loaded)
        for tier in (1,2):
            press('ArrowUp')
            check_forks(tier,True,loaded)
            press('Space')
            check_forks(tier,False,loaded)
            press('Space')
            check_forks(tier,True,loaded)
        press('Space')
        press('ArrowDown')
        check_forks(1,False,loaded)
        press('ArrowDown')
        check_forks(0,False,False)
        if loaded:
            assert page.evaluate('pallets[0].model.position.y===ground && !broken')
    # Change modes in transit. Neither the destination nor the direction
    # should be lost. On arrival the arrow clears.
    page.evaluate('startInAisle(false)')
    press('ArrowUp',20)
    press('Space',10)
    assert page.evaluate("fork.base===tiers[1] && fork.carry && travelLabel.textContent==='↑'")
    page.evaluate('run(200)')
    check_forks(1,True,False)
    press('ArrowUp',20)
    press('Space')
    check_forks(2,False,False)
    press('ArrowDown',12)
    assert page.evaluate("travelLabel.textContent==='↓'")
    for w,h in [(1920,1080),(1280,720),(910,620),(721,640),(568,320),
                (426,750),(390,844),(320,568)]:
        page.set_viewport_size({'width':w,'height':h})
        assert page.evaluate("""() => {
          const fits=el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1
          return fits(document.documentElement) &&
            [...document.querySelectorAll('footer,.meter,.readout,.meter small')].every(fits) &&
            (innerWidth<=425 || document.querySelector('.ticks').clientWidth>=12)
        }"""), (w,h)
    page.evaluate('reset()')
    check_forks(0,False,False)
    print('Independent fork modes, six positions, suspended load and dashboard OK')
    browser.close()
