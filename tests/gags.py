"""Tirage, simultanéité et reprise des départs sur les tapis E01 et E02."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 960, 'height': 540}, offline=True)
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.goto(url)
    assert not errors, errors
    ev = page.evaluate

    # Exact intervals, including their left boundary. No statistical tolerance.
    ids = ['glove', 'tube', 'punch', 'duck', 'ufo', 'courier', 'curling', 'magic', 'snail', 'duel']
    weights = [25, 20, 15, 12, 10, 8, 5, 4, 1, 0]
    assert ev('tunnelGags.list.map(([id,,weight])=>[id,weight])') == [
        [name, weight] for name, weight in zip(ids, weights)]
    assert ev('Array.from({length:100},(_,i)=>tunnelGags.pick(i))') == [
        i for i, count in enumerate(weights) for _ in range(count)]

    # Keep both installed walls and their textured panels in place across
    # previews, deliveries, saved games, camera changes and local opt-out.
    assert ev("""()=>{
      const walls=baseExits.map(d=>d.backdrop)
      const panels=walls.map(w=>w.children.find(m=>m.isInstancedMesh && m.count===13 && m.material.metalness>0))
      window.fixedWalls=()=>walls[0]!==walls[1] && walls.every((wall,i)=>{
        const d=baseExits[i],panel=panels[i]
        return wall===d.backdrop && wall.parent===d.tunnel && wall.visible && d.tunnel.visible &&
          panel?.parent===wall && panel.visible && panel.material.map && panel.material.normalMap &&
          !!panel.material.roughnessMap
      })
      return fixedWalls()
    }""")

    # Inspect actual preview meshes without submitting hundreds of frames
    # to the software GPU. Use a separate renderer, as on the home screen.
    ev("""()=>{
      const GL=THREE.WebGLRenderer
      THREE.WebGLRenderer=class {
        constructor({canvas}) {
          if(canvas.id!=='gag-view') throw Error('Mauvais écran')
          THREE.WebGLRenderer=GL
        }
        render(world){
          const room=world.getObjectByName('Tunnel actors')
          let count=0
          room.children.at(-1).traverseVisible(o=>{
            if(!o.isMesh) return
            const m=o.material
            // The UFO's additive light cone has no solid surface.
            if(m.transparent && m.blending===THREE.AdditiveBlending) return
            if(!m.isMeshStandardMaterial || !m.map || !m.roughnessMap || !m.normalMap)
              throw Error('Finition PBR manquante')
            count++
          })
          window.actors=count
        }
      }
    }""")
    page.keyboard.press('g')
    assert ev("document.querySelector('#gag-dialog').open")
    for i, t in enumerate([2.5, 1.8, 1.3, 2, 1.8, 1.8, 1.8, 2.5, 2.7, 2.8]):
        assert ev("""([i,t])=>{
          const b=document.querySelector('[data-gag="'+i+'"]')
          b.click()
          const bar=document.querySelector('#gag-seek')
          bar.value=t
          bar.dispatchEvent(new Event('input'))
          const play=document.querySelector('#gag-play')
          if(!actors || play.textContent!=='Lecture' || b.getAttribute('aria-pressed')!=='true') return false
          document.querySelector('#gag-restart').click()
          return play.textContent==='Pause' && bar.value==='0' && !actors
        }""", [i, t]), (i, errors)
    page.keyboard.press('Escape')
    assert ev("!front.hidden && !document.querySelector('#gag-dialog').open && fixedWalls()")

    ev("""()=>{
      launch(true)
      openOrders()
      document.querySelector('#show-shop').click()
      quantities[0].value=quantities[1].value=1
      renderBasket()
      checkout.click()
      closeOrders()
      advanceClock(transit)
      for(let i=0;i<600;i++) simulate(physicsStep)
      x=z=0
      const ready=JSON.stringify(captureCareer())
      window.startBelts=steps=>{
        launch(true,parseCareer(ready))
        for(const [i,d] of baseExits.entries()) {
          const p=pallets[i]
          Object.assign(p,{x:d.x,z:d.z,bay:null,tier:0})
          startShipment(d,p)
          if(!i) dispatch(steps*physicsStep)
        }
      }
      window.ordinary=()=>baseExits.every(d=>Number.isInteger(d.gag) && d.gag>=0 && d.gag<9)
      window.progress=()=>baseExits.map(d=>[d.id,d.gag,d.time,d.load?.shipped])
      window.accounts=()=>[delivered,outcomes.size,statement(shift.day).cash]
    }""")

    def resume():
        before = ev('[progress(),accounts()]')
        ev('window.saved=JSON.stringify(captureCareer())')
        assert ev('!!parseCareer(saved)')
        assert ev('JSON.parse(saved).exits.map(d=>d.gag)') == [d[1] for d in before[0]]
        ev('launch(true,parseCareer(saved))')
        assert ev('[progress(),accounts()]') == before

    for gap in (2, 1, 0):
        ev('gap=>{startBelts(gap); dispatch(8.29)}', gap)
        assert ev('ordinary()')
        ev('dispatch(.011)')
        assert ev('ordinary()' if gap > 1 else 'baseExits.every(d=>d.gag===9)')
        ev('dispatch(.199)')
        resume()
        if gap == 2:
            assert ev("""[-1,1.5,10].every(value=>{
              const s=JSON.parse(saved)
              s.exits[0].gag=value
              return !validCareer(s)
            })""")
            assert ev("""()=>{
              const s=JSON.parse(saved)
              for(const d of s.exits) delete d.gag
              return !!parseCareer(JSON.stringify(s))
            }""")
        ev('dispatch(.4)')
        assert ev('accounts().slice(0,2)') == [0, 0]
        ev('dispatch(.2)')
        assert ev('accounts().slice(0,2)') == [2, 2]
        paid = ev('accounts()')
        resume()
        ev('dispatch(3.3)')
        assert ev('baseExits.every(d=>!d.load && d.time===0)')
        assert ev('fixedWalls()')
        assert ev('accounts()') == paid

    # Inspect the main pass at the real driver's rest angle. The scene must
    # leave neither actors nor a transformed parcel in any following pass.
    assert ev("""()=>{
      const option=document.querySelector('#tunnel-option')
      const before=accounts()
      for (const [i,d] of baseExits.entries()) {
        startBelts(2)
        dispatch(10.3)
        const model=d.load.model
        const matrix=model.matrix.clone()
        const count=d.portal.children.length
        const view=new THREE.PerspectiveCamera(72,16/9,.035,100)
        view.position.set(d.x,1.67,d.z+4.71)
        view.rotation.x=-.365
        function attached(){
          const visible=tunnelGags.render(view,()=>{
            if(!fixedWalls()) throw Error('Fond absent pendant le rendu')
            return !model.matrixAutoUpdate && d.portal.children.length===count+1
          })
          if(!fixedWalls()) throw Error('Fond retiré après le rendu')
          if(!model.matrixAutoUpdate || !model.matrix.equals(matrix) || d.portal.children.length!==count)
            throw Error('Décor ou palette non restaurés')
          return visible
        }
        for(let id=0;id<9;id++){
          d.gag=id
          if(!attached()) throw Error(d.id+' · scène '+id)
        }
        option.click()
        if(attached()) return false
        option.click()
        view.rotation.y=Math.PI
        if(attached()) return false
        view.rotation.y=0
        view.position.x+=4
        if(attached()) return false
      }
      return JSON.stringify(accounts())===JSON.stringify(before)
    }""")
    assert not errors, errors
    browser.close()
    print('Fonds permanents E01/E02, tirages, duel, reprise, livraison unique et visibilité en cabine OK')
