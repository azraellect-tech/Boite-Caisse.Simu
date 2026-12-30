"""Cour 17.7 · préparation hors écran, gyrophares et rattrapage des pas fixes."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 960, 'height': 540}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    p.goto(url)
    p.evaluate("""async()=>{
      const check=(test,msg)=>{if(!test) throw Error(msg)}
      await workshop.ready
      const seen=[]
      renderer.render=()=>{}
      renderer.compileAsync=async()=>{}
      renderer.initTexture=()=>{}
      launch(false)
      unload(5)
      x=13;z=-12.6;heading=0
      update()
      draw()
      const fog=scene.fog
      check(film.profile==='ultra' && beam.castShadow && !beam.shadow.autoUpdate,'Ultra')
      check(!courVisuel.visible && fog.near>camera.far,'brouillard intérieur')
      const state=()=>JSON.stringify([x,z,heading,wide,lift,cour.state,shift.elapsed,
        pallets.map(p=>[p.x,p.z,p.tier,p.active]),localStorage.getItem('quai07.career')])
      const before=state()
      renderer.render=()=>{
        check(renderer.getRenderTarget() && courVisuel.visible,'rendu de chauffe hors écran')
        seen.push(renderer.getRenderTarget().width)
      }
      await Promise.all([courPreparation.prepare(),courPreparation.prepare()])
      const count=seen.length
      await courPreparation.prepare()
      check(count>=4 && seen.length===count,'préparation unique')
      check(state()===before && !courVisuel.visible && !trafic.root.visible &&
        !renderer.getRenderTarget() && !scene.overrideMaterial,'état après préparation')
      courPreparation.invalidate()
      renderer.render=()=>{throw Error('interruption')}
      let failed=false
      try { await courPreparation.prepare() } catch(e) {failed=e.message==='interruption'}
      check(failed && !courVisuel.visible && !renderer.getRenderTarget() &&
        !scene.overrideMaterial && before===state(),'annulation propre')
      renderer.render=()=>{}
      cour.step(1/60)
      draw()
      check(scene.fog===fog && fog.near<100 && courVisuel.visible,'porte')
      cour.state.gate=0
      draw()
      check(scene.fog===fog && fog.near>camera.far,'retour')
      paintLanTruck({...readLanTruck(),x:7,z:-12,cargo:null},true)
      // Simuler les cartes existantes, sans solliciter le moteur logiciel.
      for(const b of [beam,lanModel.beam]) b.shadow.map=new THREE.WebGLRenderTarget(1,1)
      draw()
      for(const b of [beam,lanModel.beam]) check(b.castShadow && !b.shadow.needsUpdate,'repos')
      paintLanTruck({...readLanTruck(),x:7,z:-12,cargo:pallets[0]},true)
      draw()
      check(lanModel.beam.shadow.needsUpdate && !beam.shadow.needsUpdate,'gyrophares indépendants')
      film.fx.beacons=false
      draw()
      for(const b of [beam,lanModel.beam]) check(!b.castShadow && !b.shadow.map,'libération')
      removeLanTruck()
      launch(true)
      keys.add('z')
      let frames=0,steps=0
      const refresh=update,sim=simulate
      update=()=>{frames++;refresh()}
      simulate=dt=>{steps++;sim(dt)}
      const elapsed=shift.elapsed
      frame(last+250)
      check(frames===1 && steps===30 && shift.elapsed===elapsed+250,
        'rattrapage solo '+[frames,steps,shift.elapsed-elapsed])
      const prev=campaign.peakStock
      simulate=()=>{}
      for(const p of pallets.slice(0,2)) Object.assign(p,{active:true,bay:bays[0]})
      stepFrame(1000/60,true)
      for(const p of pallets.slice(0,2)) p.bay=null
      stepFrame(1000/60,true)
      update()
      check(campaign.peakStock>prev,'record entre deux images')
    }""")
    assert not errors, errors
    browser.close()
    print('Préparation unique et réversible, brouillard, deux gyrophares, profil et 30 pas physiques OK')
