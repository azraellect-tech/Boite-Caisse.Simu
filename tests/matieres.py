"""Verify live material changes, GPU resource reuse and the per-device preference."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 960, 'height': 600})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.route(url + '**', lambda r: r.fulfill(path=root / (r.request.url[len(url):] or 'index.html')))
    # Render exactly the same scene in each preset, including both mirrors.
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.goto(url)
    page.click('#options')
    classic = page.get_by_role('radio', name='Classique')
    detailed = page.get_by_role('radio', name='Détaillé · PBR')
    assert detailed.is_checked()
    classic.check()
    page.reload()
    assert page.locator('input[value=classic]').is_checked()
    page.click('#start')
    page.wait_for_function('canvas.width===canvas.clientWidth', polling=50)
    page.evaluate("""() => {
      unload(5)
      window.first=pallets[0]
      x=z=heading=0
      Object.assign(first,{x:2,z:0,a:0})
      handle()
      for(let i=0;i<80;i++) simulate(physicsStep)
      update()
      if(cargo!==first) throw Error('Prise manquée')
      window.state=()=>[x,z,heading,wide,lift,first.x,first.z,first.mass,first.ticket.uuid,
        first.box.children[1].material.color.getHex(),...truckPaintSurfaces.map(m=>m.color.getHex())]
      renderer.info.autoReset=false
      window.measure=()=>{
        renderer.info.reset()
        draw()
        const gl=renderer.getContext()
        if(gl.getError()!==gl.NO_ERROR) throw Error('WebGL')
        return {...renderer.info.memory,triangles:renderer.info.render.triangles}
      }
    }""")
    before = page.evaluate('measure()')
    snapshot = page.evaluate('state()')
    page.keyboard.press('Escape')
    page.click('#pause-options')
    # Switch in the middle of a placement fade, with the beacon still lit.
    # The driver code holds references outside the Three.js scene tree.
    page.evaluate("""() => {
      fade(first.surfaces,.42)
      window.checkLive=()=>first.surfaces.includes(first.box.children[0].material) &&
        first.surfaces.every(m=>m.transparent && !m.depthWrite && m.opacity===.42) &&
        beaconLens.material.emissiveIntensity===1.8 && cabSurfaces.includes(beaconLens.material) &&
        truckPaintSurfaces.every(m=>cabSurfaces.includes(m))
    }""")
    for i in range(2):
        detailed.check()
        high = page.evaluate('measure()')
        assert page.evaluate('checkLive()')
        assert high['triangles'] > before['triangles'] and high['textures'] > before['textures']
        assert page.evaluate("""() => {
          const slabs=[]
          scene.traverse(m=>{if(m.userData.slab) slabs.push(m)})
          if(!graphics.enhanced || slabs.length!==3) throw Error('Sols manquants')
          for(const m of slabs) {
            const {position,uv}=m.geometry.attributes
            for(let j=0;j<uv.count;j++) {
              const z=m.position.z+position.getZ(j)*m.scale.z
              if(Math.abs(uv.getY(j)-(annexSouth-z)/(annexSouth-expandedNorth))>1e-6)
                throw Error('Projection du béton')
            }
          }
          const surfaces=new Map()
          scene.traverse(({material:m})=>{
            if(m?.userData.surface) surfaces.set(m.userData.surface,m)
          })
          const get=name=>surfaces.get(name)
          // A single linear ORM map uses separate channels for the three
          // properties. The base colour alone is stored in sRGB.
          for(const name of ['concrete','glass','resin','rubber','metal','chrome','blade','enamel','lacquer','wood0','woodBlock','carton']) {
            const m=get(name)
            if(!m?.isMeshStandardMaterial || m.map.colorSpace!==THREE.SRGBColorSpace ||
              m.normalMap?.colorSpace!==THREE.NoColorSpace || m.aoMap?.colorSpace!==THREE.NoColorSpace ||
              m.roughnessMap!==m.aoMap || m.metalnessMap!==m.aoMap ||
              m.envMap?.mapping!==THREE.CubeUVReflectionMapping) throw Error(name)
            const pixels=m.aoMap.image.getContext('2d').getImageData(0,0,64,64).data
            const metal=['metal','chrome','blade'].includes(name)
            if(m.metalness!==Number(metal || name==='enamel') || pixels[2]!==Number(metal)*255 ||
              !pixels.some((v,i)=>i%4===0 && v<255) ||
              !pixels.some((v,i)=>i%4===1 && v!==pixels[1])) throw Error('ORM '+name)
          }
          const box=first.box.children[0],plank=first.model.children[9]
          return graphics.detailed && graphics.original(get('concrete'))===paving &&
            get('lacquer').clearcoat>0 && get('chrome').roughness<get('metal').roughness &&
            truckPaintSurfaces.every(m=>m.isMeshPhysicalMaterial && m.metalness===0) &&
            get('glass').ior>1 && get('glass').roughness<get('metal').roughness &&
            get('metal').roughness<get('concrete').roughness && get('resin').roughness<get('carton').roughness &&
            first.surfaces.includes(box.material) && box.material.isMeshStandardMaterial &&
            plank.material.normalMap && plank.geometry!==cube && box.geometry!==cube &&
            tines.every(m=>m.geometry!==cube && m.material===get('blade')) &&
            first.model.children.some(m=>m.userData.detail && m.visible)
        }""")
        if i == 0:
            previous = high
        else:
            assert high == previous, (high, previous)
        classic.check()
        after = page.evaluate('measure()')
        assert page.evaluate('checkLive()')
        assert after == before, (after, before)
        assert page.evaluate("""() => {
          let hidden=true
          scene.traverse(m=>{if(m.material?.isMeshStandardMaterial || m.userData.detail && m.visible) hidden=false})
          return hidden && !graphics.detailed && paving.map===finish.slab && !paving.normalMap &&
            first.box.children[0].material.map===finish.carton && tines.every(m=>m.geometry===cube)
        }""")
        assert page.evaluate('state()') == snapshot
    page.evaluate('fade(first.surfaces,1)')
    detailed.check()
    assert page.evaluate("""() => {
      draw()
      const extra=addPallet()
      return first.box.children[0].material.opacity===1 && cargo===first && beaconLens.material.emissiveIntensity===1.8 &&
        extra.surfaces.includes(extra.box.children[0].material) &&
        extra.box.children[0].material.normalMap===first.box.children[0].material.normalMap &&
        extra.box.children[0].geometry===first.box.children[0].geometry &&
        extra.box.children[1].material!==first.box.children[1].material
    }""")
    print('Classique', before, 'Détaillé · PBR', high)
    assert not errors, errors
    browser.close()
