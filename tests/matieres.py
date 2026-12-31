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
    page.evaluate('launch(false)')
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
      // Some permanent props already use standard materials in Classic.
      // Check the actual references, including objects outside the main camera.
      const base=new Map()
      scene.traverse(m=>{if(m.isMesh) base.set(m,{material:m.material,geometry:m.geometry})})
      window.checkClassic=()=>{
        for(const [m,initial] of base) {
          if(m.material!==initial.material || m.geometry!==initial.geometry) return false
        }
        return true
      }
      window.checkLive=()=>first.surfaces.includes(first.box.children[0].material) &&
        first.surfaces.every(m=>m.transparent && !m.depthWrite && m.opacity===.42) &&
        beaconLens.material.emissiveIntensity===1.8 && cabSurfaces.includes(beaconLens.material) &&
        truckPaintSurfaces.every(m=>cabSurfaces.includes(m))
    }""")
    for i in range(3):
        detailed.check()
        high = page.evaluate('measure()')
        assert page.evaluate('checkLive()')
        assert high['triangles'] > before['triangles'] and high['textures'] > before['textures']
        assert page.evaluate("""() => {
          const slabs=[]
          scene.traverse(m=>{if(m.userData.slab) slabs.push(m)})
          if(!graphics.enhanced || slabs.length!==4) throw Error('Sols manquants')
          for(const m of slabs) {
            const {position,uv}=m.geometry.attributes
            for(let j=0;j<uv.count;j++) {
              const z=m.position.z+position.getZ(j)*m.scale.z
              if(Math.abs(uv.getY(j)-(depotPlan.bottom-z)/(depotPlan.bottom-annexNorth))>1e-6)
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
          for(const name of ['concrete','glass','resin','rubber','metal','chrome','blade','enamel','lacquer','ceiling','guard','wood0','woodBlock','carton']) {
            const m=get(name)
            if(!m?.isMeshStandardMaterial || m.map.colorSpace!==THREE.SRGBColorSpace ||
              m.normalMap?.colorSpace!==THREE.NoColorSpace || m.aoMap?.colorSpace!==THREE.NoColorSpace ||
              m.roughnessMap!==m.aoMap || m.metalnessMap!==m.aoMap ||
              m.envMap?.mapping!==THREE.CubeUVReflectionMapping) throw Error(name)
            const pixels=m.aoMap.image.getContext('2d').getImageData(0,0,64,64).data
            const metal=['metal','chrome','blade'].includes(name)
            if(m.metalness!==Number(metal || name==='guard') || pixels[2]!==Number(metal)*255 ||
              !pixels.some((v,i)=>i%4===0 && v<255) ||
              !pixels.some((v,i)=>i%4===1 && v!==pixels[1])) throw Error('ORM '+name)
          }
          // Exposed metal belongs on contact guards, never on a roof or the cab paint.
          for(const name of ['ceiling','enamel','lacquer','guard']) {
            const map=get(name).aoMap.image
            const data=map.getContext('2d').getImageData(0,0,map.width,map.height).data
            let exposed=0
            for(let i=2;i<data.length;i+=4) if(data[i]) exposed++
            if(name==='guard' ? !exposed || exposed>map.width*map.height*.02 : exposed)
              throw Error('Éclats hors zone de contact · '+name)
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
        # The first floor reflection uploads permanent geometry outside the
        # main frustum. Both subsequent round trips must reuse those buffers.
        if i == 0:
            assert after['textures'] == before['textures'] and after['triangles'] == before['triangles'], (after, before)
            warmed = after
        else:
            assert after == warmed, (after, warmed)
        assert page.evaluate('checkClassic()')
        assert page.evaluate("""() => {
          let hidden=true
          scene.traverse(m=>{if(graphics.original(m.material)!==m.material || m.userData.detail && m.visible) hidden=false})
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
    # A screenshot can miss coplanar faces. Check the actual sheets, not the
    # trims or windows, from different angles before and after unlocking E03.
    page.evaluate("""() => {
      const ray=new THREE.Raycaster()
      const siding=material(0x9caeb6)
      hall.updateMatrixWorld(true)
      for(const open of [false,true,false]) {
        careerMode=open
        if(open) shift.campaignDockDay=1
        else delete shift.campaignDockDay
        syncCampaignDock()
        if(reliefDock.portal.visible!==open) throw Error('État du quai E03')
        const sheets=[]
        hall.traverseVisible(m=>{
          if(m.isMesh && graphics.original(m.material)===siding) sheets.push(m)
        })
        for(const offset of [-3,0,2]) for(const dz of [-1.78,-1.76,-.8,.1,1.76,1.78])
          for(const y of [2,3.49,3.51,4.7,6.1,7.8]) {
            const z=sideDockZ+dz
            const eye=new THREE.Vector3(sideWall-5,1.67,z+offset)
            ray.set(eye,new THREE.Vector3(sideWall,y,z).sub(eye).normalize())
            // Exclude the end caps behind the inner wall when looking obliquely.
            const hits=ray.intersectObjects(sheets,false).filter(hit=>hit.face.normal.x<-.99)
            const opening=Math.abs(dz)<1.77 && y<3.5
            if(new Set(hits.map(h=>h.object)).size!==(opening?0:1))
              throw Error('Recouvrement ou trou au quai E03 · '+[open,y,z,offset])
            if(!opening && (Math.abs(hits[0].uv.x-(z-compactNorth)/32)>1e-6 ||
                             Math.abs(hits[0].uv.y-y/8)>1e-6))
              throw Error('Raccord de bardage · '+[open,y,z,offset])
          }
      }
    }""")
    print('Classique', before, 'Détaillé · PBR', high, 'Retour classique', after, 'Bardage et ouverture E03 OK')
    assert not errors, errors
    browser.close()
