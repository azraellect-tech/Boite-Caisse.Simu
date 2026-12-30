"""Menu Y · lancement, reprise, relance et sortie des exercices du parc."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    page.goto(url)
    assert not errors, errors
    page.set_default_timeout(8000)
    ev, press = page.evaluate, page.keyboard.press
    ev('renderer.render=()=>{}')
    dialog = page.locator('#cour-dialog')
    exercises = dialog.locator('[data-exercice]')

    def click(selector):
        dialog.locator(selector).click()
        assert not errors, errors

    def leave():
        press('y')
        click('#exercices-quitter')
        assert ev('exercices.active && contratsCour.opened')
        click('#exercices-confirmer')
        assert ev('!exercices.active && !contratsCour.opened && !careerMode && yard.current()==="base"')

    page.click('#start')
    press('y')
    assert dialog.locator('[data-task]:visible').count() == 3
    click('[data-setting="pluie"]')
    click('#cour-tab-exercices')
    assert exercises.evaluate_all('cards=>cards.map(c=>c.dataset.exercice)') == [
        'elec', 'gerbeur', 'base', 'retract', 'diesel', 'pince', 'tracteur', 'porte']
    assert '0 / 7' in dialog.locator('.ex-count').inner_text()
    for w, h in [(1280, 720), (800, 450)]:
        page.set_viewport_size({'width': w, 'height': h})
        # Le contenu peut défiler en hauteur, sans défilement horizontal.
        assert dialog.evaluate("""d=>{
            const r=d.getBoundingClientRect()
            return r.x>=0 && r.y>=0 && r.right<=innerWidth && r.bottom<=innerHeight &&
              d.scrollWidth<=d.clientWidth+1 && [...d.querySelectorAll('[data-exercice]')].every(b=>
                b.clientWidth>0 && b.scrollWidth<=b.clientWidth+1 && b.scrollHeight<=b.clientHeight+1)
        }"""), (w, h)

    # Annuler le lancement conserve le service libre et ses réglages.
    click('#exercices-serie')
    click('#exercices-annuler')
    assert ev('!exercices.active && cour.state.rain && contratsCour.opened')
    click('#exercices-serie')
    click('#exercices-confirmer')
    assert ev("""!contratsCour.opened && exercices.active && exercices.series &&
      exercices.id==='elec' && !exercices.done && yard.current()==='elec'""")
    start = ev('[x,z]')
    press('y')
    assert dialog.locator('#cour-tab-contrats').is_disabled()
    click('#exercices-reprendre')
    assert ev('!contratsCour.opened && !keys.size')
    page.keyboard.down('z')
    ev('for(let i=0;i<48;i++) simulate(physicsStep)')
    page.keyboard.up('z')
    assert ev('[x,z]') != start
    press('y')
    click('#exercices-recommencer')
    assert ev("exercices.series && exercices.id==='elec' && !contratsCour.opened && !keys.size")
    assert ev('[x,z]') == start
    leave()

    # Lancement direct du diesel, sans imposer les quatre précédents.
    press('y')
    click('#cour-tab-exercices')
    click('[data-exercice="diesel"]')
    click('#exercices-confirmer')
    assert ev("exercices.active && !exercices.series && exercices.id==='diesel' && !contratsCour.opened")
    ev("handle(0,false);for(let i=0;i<140;i++) simulate(physicsStep)")
    assert ev("exercices.guide().title.includes('refusée')")
    page.click('#restart')
    assert ev("exercices.id==='diesel' && !exercices.done && exercices.guide().title.includes('Bloc de fonte')")
    leave()
    press('y')
    click('[data-task="conteneur"]')
    assert ev("!contratsCour.opened && cour.state.job.kind==='conteneur' && !exercices.active")
    assert ev("cour.order('annuler').ok")

    # La carrière et le service partagé ne peuvent pas être remplacés par un exercice.
    for mode in ('host', 'career'):
        ev("lanRole='host'" if mode == 'host' else "lanRole=null;launch(true)")
        press('y')
        click('#cour-tab-exercices')
        assert dialog.locator('#exercices-serie').is_disabled(), mode
        assert dialog.locator('[data-exercice]:enabled').count() == 0, mode
        press('Escape')
        assert ev('!contratsCour.opened && !exercices.active')
    assert ev('careerMode') and not errors, errors
    browser.close()
    print('Y · deux résolutions, série, annulation, reprise, relance, exercice isolé, contrats et protections LAN/carrière OK')
