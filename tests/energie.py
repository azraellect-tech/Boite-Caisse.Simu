"""Lecture de l'autonomie sur la texture des sept combinés de cabine."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    p.goto(url)
    assert not errors, errors
    assert p.locator('#battery-meter').count() == 0
    p.evaluate("""()=>{
      renderer.render=()=>{}
      launch(true)
      const check=(ok,msg)=>{if(!ok) throw Error(yard.current()+' · '+msg)}
      const ctx=dial.getContext('2d'),text=ctx.fillText.bind(ctx),labels=[]
      ctx.fillText=(label,...args)=>{labels.push(label);text(label,...args)}
      const read=(energy,source,expected)=>{
        shift.energy=energy
        labels.length=0
        update()
        draw()
        check(lcd.visible && lcd.material.map.image===dial,'écran inactif')
        check(labels.includes(source) && labels.includes(expected),labels.join(' / '))
        check(labels.includes('km/h') && labels.includes(yard.current()==='tracteur'?'ATTELAGE':'MODE'),'instruments')
        const version=screen.version
        updateDial()
        check(screen.version===version,'texture recalculée sans changement')
      }
      const select=id=>{
        const state=yard.wire()
        state.active[0]=id
        yard.sync(state)
      }
      for(const {id} of yard.catalog) {
        select(id)
        const source=['diesel','tracteur'].includes(id)?'GAZOLE':'BATTERIE'
        read(100,source,'100 %')
        read(99.98,source,'99 %')
        read(62,source,'62 %')
        read(18,source,'18 %')
        const reserve=ctx.getImageData(29,240,1,1).data
        read(0,source,'0 %')
        const empty=ctx.getImageData(29,240,1,1).data
        check(reserve[0]>reserve[1] && empty[1]<reserve[1],'couleurs de réserve')
      }
      purchases.set('battery',equipment.find(item=>item.id==='battery'))
      select('base')
      read(75,'BATTERIE','50 %')
      select('elec')
      read(75,'BATTERIE','75 %')
      launch(false)
      read(100,'BATTERIE','∞')
      setTrialBattery(true)
      read(33.3,'BATTERIE','33,3 %')
      recharge.restore({guest:false,state:'connected',x,z,heading})
      read(33.3,'EN CHARGE','33,3 %')
      interventions.exercise('outage')
      read(33.3,'CHARGE SUSPENDUE','33,3 %')
      interventions.reset()
      read(100,'BRANCHÉ','100,0 %')
      recharge.restore({guest:false,state:'broken'})
      read(100,'FICHE COINCÉE','100,0 %')
      select('diesel')
      read(100,'GAZOLE','100,0 %')
    }""")
    assert not errors, errors
    browser.close()
    print('Sept écrans de cabine, réserve, haute capacité, illimité, branchement, coupure et fiche arrachée OK')
