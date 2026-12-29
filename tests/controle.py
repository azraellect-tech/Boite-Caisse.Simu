"""Lecture, protections de transport et réemploi des supports en 17.5."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    p.goto(url)
    assert not errors, errors
    ev = p.evaluate
    ev("""()=>{
      launch(false,null,driverView,null,{field:2})
      window.pickTask=(kind,actor=walking.state)=>controlDesk.actions(actor).find(a=>a.id.startsWith(kind+'-'))
      window.actTask=kind=>{
        floorWork.equip(false,['scan','inspect'].includes(kind)?'scanner':'hands')
        const option=pickTask(kind)
        if(!option || option.disabled) throw Error(kind+' · '+option?.disabled)
        floorWork.start(false,option.id)
        floorWork.step(option.seconds+.05)
        floorWork.draw()
      }
      window.beside=(p,offset=1.27)=>({x:p.x+offset,z:p.z,yaw:Math.PI,face:Math.PI,pitch:0})
    }""")
    assert ev('controlDesk.actions(walking.state).length===4')
    assert ev("!controlDesk.perform('scan-1-2',walking.state)")
    assert ev("!controlDesk.actions({...walking.state,x:0}).length")
    ev("actTask('scan')")
    assert 'L001' in p.locator('#field-report').text_content()
    assert 'E01' in p.locator('#field-report').text_content()
    ev("actTask('inspect')")
    assert 'Usure' in p.locator('#field-report').text_content()
    assert ev("!controlDesk.save()")
    ev("""()=>{
      const a=pickTask('strap')
      floorWork.equip(false,'hands')
      floorWork.start(false,a.id)
      walking.state.x+=.22
      floorWork.step(3)
      walking.state.x-=.22
    }""")
    assert ev('!controlDesk.save()')
    ev("actTask('strap')")
    assert ev("!controlDesk.perform(pickTask('wrap').id,walking.state)")
    ev("controlDesk.seal(pallets[0],pickTask('wrap').id);floorWork.draw()")
    assert ev('controlDesk.save()') == [[1, 1, 3]]
    assert ev("!!pickTask('strap').disabled && !!pickTask('wrap').disabled")
    assert ev("""()=>{
      const q=pallets[0],root=q.model.getObjectByName('box')
      const data=floorWork.wire(true)
      if(!root || !root.getObjectByName('web')?.visible || !root.getObjectByName('film')?.visible ||
         !floorWork.acceptable(data)) return false
      controlDesk.sync(null);controlDesk.draw()
      if(root.parent || controlDesk.impact(q)!==1) return false
      floorWork.sync(data,true)
      return controlDesk.impact(q)===.65 && controlDesk.strain(q,1,0)===.54 &&
        controlDesk.strain(q,-.23,0)===-.23 && controlDesk.strain(q,0,1)===.65
    }""")
    ev('recycle(pallets[0])')
    assert ev("!controlDesk.save() && !pallets[0].model.getObjectByName('box')")

    # A restraint reduces actual movement of a reel, sacks or drums, but
    # cannot suppress sloshing inside a sealed tank. Check all eight rigs.
    for sku in ('TU', 'BO', 'FU', 'CI', 'VI', 'MA', 'PD', 'SA'):
        assert ev("""sku=>{
          launch(false,null,driverView,sku)
          unload(5)
          const q=pallets[0],actor=beside(q)
          const move=()=>{
            if(!q.motion) return 0
            freight.restore(q,[0,0,0,0])
            freight.react(q,physicsStep,4,0)
            return q.motion[0]
          }
          const baseline=move()
          const strap=pickTask('strap',actor),film=pickTask('wrap',actor)
          if(!strap || !film || !controlDesk.perform(strap.id,actor)) return false
          const wrapped=!!controlDesk.seal(q,film.id)
          if(wrapped!==['SA','PD','FU'].includes(sku)) return false
          const final=move()
          controlDesk.draw()
          const web=q.model.getObjectByName('web')
          if(!web || !web.material.isMeshStandardMaterial) return false
          if(!baseline || sku==='CI') return final===baseline
          return final<baseline && web.morphTargetInfluences[0]===final
        }""",sku), sku

    # The hand reader and in-cab inventory count use the same mission bits.
    ev('launch(false,null,driverView,null,5)')
    for slot in range(3):
        assert ev("""i=>{
          const q=handling.unit(i),actor={x:q.x,z:q.z+1.48,yaw:-Math.PI/2,pitch:q.tier?.59:0}
          const a=pickTask('scan',actor)
          return !!a && !!controlDesk.perform(a.id,actor) && controlDesk.report(a.id).title.includes(handling.ref(i))
        }""", slot), slot
    assert ev('!!shift.exercise.done && shift.exercise.scans===7')

    # A rescue lot keeps its initial damage floor, even when reinforced.
    assert ev("""()=>{
      launch(false,null,driverView,null,2)
      const q=handling.unit(0),actor=beside(q)
      const a=pickTask('strap',actor)
      if(!a || !controlDesk.perform(a.id,actor)) return false
      strain(q,0,2)
      return q.damage===.52
    }""")
    # Real purchase, resume, and rejected stale or malformed protection records.
    ev("""()=>{
      launch(true)
      openOrders()
      document.querySelector('#show-shop').click()
      quantities[0].value=2
      renderBasket()
      checkout.click()
      closeOrders()
      document.querySelector('#skip').click()
      for(let i=0;i<600;i++) simulate(physicsStep)
      const q=pallets[0],actor=beside(q)
      for(const kind of ['strap','wrap']) {
        const a=pickTask(kind,actor)
        if(!a || !(kind==='wrap'?controlDesk.seal(q,a.id):controlDesk.perform(a.id,actor))) throw Error(kind)
      }
      window.stored=captureCareer()
    }""")
    assert ev('validCareer(stored)')
    assert ev("""()=>{
      const [id,n,m]=stored.field.loads[0]
      return [[[id,n+1,m]],[[id,n,4]],[[id,n,m],[id,n,m]],[[id,n,1.5]]].every(loads=>
        !validCareer({...stored,field:{...stored.field,loads}}))
    }""")
    assert ev("""()=>{
      launch(true,parseCareer(JSON.stringify(stored)))
      return JSON.stringify(controlDesk.save())===JSON.stringify(stored.field.loads)
    }""")
    assert not errors, errors
    browser.close()
    print('Fiches de proximité, protection, inventaire, transfert, réemploi des supports et reprise vérifiés.')
