"""Contrôler le remplacement temporaire, les exclusions et les raccourcis d'essai."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width':830,'height':512})
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):] or 'index.html')))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.goto(url)
    page.click('#start')
    page.wait_for_function('canvas.width===canvas.clientWidth',polling=50)
    ev=page.evaluate
    ev("""()=>{
      unload(5)
      const p=pallets[0],bay=bays[0]
      Object.assign(p,{active:true,inbound:false,x:bay.x,z:bay.z,tier:1,bay,a:.32})
      wide=1
      x=0;z=6
      update()
      draw()
      if(!lighting.enabled || !p.model.visible || stockMirror.parent) throw Error('Restauration')
      const pair=stockMirror.children[0]
      if(pair.children.length!==2 || !pair.matrix.equals(p.model.matrix) ||
         pair.children[1].material!==p.box.children[0].material) throw Error('Formes')
      function excluded() {
        const hidden=[]
        prepareStockMirror(hidden)
        if(hidden.includes(p.model)) throw Error('Détail perdu')
      }
      for(const field of ['pushed','fall','loose','lanBroken','lanLoose','lost','outbound','vx']) {
        const previous=p[field]
        p[field]=true
        excluded()
        p[field]=previous
      }
      cargo=p;excluded();cargo=null
      lanOther={cargo:p};excluded()
      lanOther={x:p.x,z:p.z};excluded();lanOther=null
      const oldX=x,oldZ=z
      x=p.x;z=p.z;excluded();x=oldX;z=oldZ
      const render=renderer.render
      renderer.render=()=>{throw Error('interruption')}
      try { draw();throw Error('interruption attendue') }
      catch(e) { if(e.message!=='interruption') throw e }
      finally {renderer.render=render;renderer.setRenderTarget(null)}
      if(!p.model.visible || stockMirror.parent || scene.overrideMaterial) throw Error('Nettoyage')
    }""")
    page.keyboard.press('F8')
    assert ev('!essaiReflets.simplified')
    page.keyboard.press('F8')
    assert ev('essaiReflets.simplified')
    page.keyboard.press('F9')
    # Horloge simulée uniquement pour vérifier le panneau et la remise à zéro.
    assert ev('essaiReflets.measure(100) && essaiReflets.measure(60100)')
    assert 'P99' in page.locator('output[data-result]').inner_text()
    page.keyboard.press('F9')
    assert ev('renderer.info.autoReset && !essaiReflets.measure(60200)')
    browser.close()
    print('Reflets, exclusions, restauration et commandes de mesure OK')
