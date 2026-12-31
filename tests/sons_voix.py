"""Voix du cariste, du choix au vestiaire jusqu’aux sources Web Audio."""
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
    page.add_init_script("""window.requestAnimationFrame=()=>0
      Element.prototype.requestPointerLock=undefined
      localStorage.setItem('quai07.music','{"muted":true,"volume":45}')
      window.starts=[]
      window.AudioContext=class extends AudioContext {
        createDynamicsCompressor(){window.ctx=this;return super.createDynamicsCompressor()}
        createBufferSource(){
          const s=super.createBufferSource(),start=s.start.bind(s)
          s.start=(...args)=>{starts.push(s);start(...args)}
          return s
        }
      }
    """)
    page.goto(url)
    ev = page.evaluate
    page.locator('#start').click()
    page.wait_for_function("window.ctx && ctx.state==='running'", polling=50)
    ev("""()=>{
      launch(true)
      walking.restore({x:-24.4,z:12.7,yaw:-Math.PI/2,face:-Math.PI/2,pitch:-.13,first:true,view:0})
      walking.prepare(16/9)
      update()
    }""")

    def select(model, save):
        ev('fittingRoom.enter()')
        assert ev('fittingRoom.open')
        page.locator(f'#wardrobe [data-body="{model}"]').dispatch_event('click')
        page.locator('#wd-save' if save else '#wd-cancel').dispatch_event('click')
        assert not ev('fittingRoom.open')

    select(1, False)
    assert ev("walking.voice(false).effort==='jackEffort'")
    select(1, True)
    assert ev("walking.voice(false).effort==='jackEffortF'")
    select(0, False)
    assert ev("walking.voice(false).breath==='pantF'")
    page.reload()
    assert ev("walking.voice(false).puff==='jackPuffF'")
    print('Choix du modèle, annulation et persistance après relance OK')
    page.locator('#start').click()
    page.wait_for_function("window.ctx && ctx.state==='running'", polling=50)
    ev("""()=>{
      renderer.render=()=>{}
      const check=(ok,name)=>{if(!ok) throw Error(name)}
      const real=effects.play,sounds=[]
      effects.play=(name,volume,point)=>{
        if(name.startsWith('jack')) sounds.push(name)
      }
      function gesture(){
        sounds.length=0
        floorWork.input('e')
        for(let i=0;i<206;i++) simulate(physicsStep)
        return sounds.join()
      }
      for(const suffix of ['F','']){
        if(!suffix) uniforms.apply(uniforms.outfit(18,false,0))
        launch(false,null,driverView,null,{field:3})
        const gag='jackEffort'+suffix+',jackPuff'+suffix
        check(gesture()===gag+',jackLand' && jack.held(),'Sortie '+sounds)
        check(gesture()===gag && !jack.held(),'Rangement '+sounds)
      }
      const person=walking.state
      const tick=()=>{
        const channels=[]
        person.steps+=person.speed*.05/operatorStride(operatorRun(person.speed))
        walking.sound(channels,.05)
        return channels
      }
      person.speed=0
      tick()
      person.speed=3.1
      for(let i=0;i<200;i++) check(!tick().length,'Souffle prématuré')
      const male=tick()
      check(male.length===1 && male[0][1]==='pant','Souffle masculin')
      starts.length=0
      effects.mix(male)
      effects.mix(tick())
      check(starts.length===1 && starts[0].loop,'Continuité')
      window.stopped=false
      starts[0].addEventListener('ended',()=>window.stopped=true)
      uniforms.apply(uniforms.outfit(18,false,1))
      person.speed=0
      const female=tick()
      check(female.length===1 && female[0][1]==='pantF','Changement de modèle')
      effects.mix(female)
      check(starts.length===2 && starts[1].loop,'Remplacement de la boucle')
      for(let i=0;i<50;i++) tick()
      check(!tick().length,'Retour au calme')
      effects.mix()
      for(const name of ['jackEffort','jackPuff','jackEffortF','jackPuffF']) real(name,.2)
      const data=starts.map(s=>s.buffer)
      check(data.length===6 && data.every(b=>b.sampleRate===48000),'Six prises à 48 kHz')
      const pcm=data.map(b=>b.getChannelData(0))
      for(const [i,take] of pcm.entries()) {
        check(take.some(x=>Math.abs(x)>.1),'Prise muette')
        check(pcm.slice(0,i).every(other=>take.length!==other.length ||
          take.some((x,j)=>x!==other[j])),'Prises distinctes')
      }
    }""")
    page.wait_for_function('window.stopped', polling=50)
    print('Gag dans les deux sens, seuil de dix secondes et remplacement des boucles OK')
    ev("""()=>{
      const key='quai07.vestiaire.v1'
      localStorage.setItem(key,localStorage.getItem(key).slice(0,87))
    }""")
    page.reload()
    assert ev("walking.voice(false).breath==='pant'")
    assert not errors, errors
    print('Ancienne tenue sans modèle OK')
    browser.close()
