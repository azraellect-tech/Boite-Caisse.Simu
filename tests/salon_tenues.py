"""Salon avant lancement. Réutilisation du profil et du studio du vestiaire."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(e.stack))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.goto(url)
    ev = page.evaluate

    def click(selector):
        page.locator('#wardrobe '+selector).dispatch_event('click')

    assert not errors, errors
    assert ev("""()=>{
        screenId='salon'
        window.saved=[]
        window.openLook=()=>fittingRoom.openLobby(ok=>saved.push(ok),3)
        return !front.hidden && !lanRole && !walking.active && !fittingRoom.available() &&
          !uniforms.localCode() && openLook() && fittingRoom.open && !openLook()
    }""")
    click('[data-body="1"]')
    page.keyboard.press('Escape')
    assert ev("!fittingRoom.open && !uniforms.localCode() && saved.length===1 && !saved[0] && screenId==='salon'")
    assert ev('openLook()')
    click('[data-body="1"]')
    click('[data-slot="head"]')
    click('[data-mode="face"]')
    click('[data-cut="1"]')
    page.locator('#wd-hair-hex').fill('#D8248A')
    click('#wd-save')
    assert ev("""()=>{
        const s=window.suit=uniforms.localCode(),look=uniforms.unpack(s)
        return saved.length===2 && saved[1] && !fittingRoom.open && s===localStorage.getItem('quai07.vestiaire.v1') &&
          look.body===1 && look.head[1]===0x8e54bc && look.longHair && look.hairColor===0xd8248a &&
          !walking.active && !front.hidden && !lanRole
    }""")
    assert ev('openLook()')
    click('[data-body="0"]')
    ev("fittingRoom.closeLobby()")
    assert ev("!fittingRoom.open && saved.length===2 && uniforms.localCode()===suit")
    print("Salon · ouverture sans partie, annulation, validation du profil de J4 et fermeture réseau OK")

    assert ev("""()=>{
        const canvas=document.createElement('canvas'),images=[]
        const live=createOperator.uniform
        const render=(code,n)=>{
            fittingRoom.portrait(canvas,code,n)
            if(canvas.width!==168 || canvas.height!==192) throw Error('Taille de la fiche')
            const pixels=canvas.getContext('2d').getImageData(0,0,168,192).data
            const opaque=pixels.filter((v,i)=>i%4===3 && v>0)
            if(opaque.length<4000 || opaque.length>31000 || pixels.slice(0,168*4).some(v=>v))
              throw Error('Portrait vide, opaque ou tronqué')
            return canvas.toDataURL()
        }
        for(let i=0;i<4;i++) images.push(render('',i))
        images.push(render(suit,3),render(uniforms.pack(uniforms.outfit(7)),0))
        const before=createOperator
        // Une actualisation du statut ne doit pas reconstruire les personnages.
        try {
            createOperator=()=>{throw Error('Perte du cache')}
            return new Set(images).size===6 && images[4]===render(suit,3) &&
                images[2]===render('invalide',2) && before.uniform===live && uniforms.localCode()===suit
        } finally { createOperator=before }
    }""")
    print("Quatre portraits par défaut, profil sur mesure, coiffes hautes et cache partagé OK")
    assert not errors, errors
    browser.close()
