"""Recomposition de l'occlusion et visibilité du reflet du béton dans la cour."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 830, 'height': 512}, offline=True)
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:600]) if m.type == 'error' else None)
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.goto(url)
    page.evaluate("""()=>{
      // Même masque que le composite HDR. Sur un plan incliné d'occlusion
      // constante, l'alternance de profondeur ne doit pas créer de rayures.
      const target=()=>new THREE.WebGLRenderTarget(4,4)
      const ao=createScreenOcclusion(()=>new THREE.ShaderMaterial(),target,null)
      const field=new THREE.DataTexture(new Float32Array([
        .25,2,0,0, .25,2,0,0, .25,2.2,0,0, .25,2.2,0,0
      ]),2,2,THREE.RGBAFormat,THREE.FloatType)
      field.needsUpdate=true
      const eye=new THREE.OrthographicCamera(-1,1,1,-1,0,10)
      ao.uniforms.aoField.value=field
      ao.uniforms.aoStrength.value=1
      ao.uniforms.aoProjection.value.copy(eye.projectionMatrixInverse)
      const shader=new THREE.ShaderMaterial({
        uniforms:ao.uniforms,
        vertexShader:'varying vec2 uv0; void main(){ uv0=uv; gl_Position=vec4(position,1.); }',
        fragmentShader:'varying vec2 uv0;'+ao.blend+
          'void main(){ gl_FragColor=vec4(ambientMask(uv0.x<.5?.2+.02*uv0.y:.6)); }'
      })
      const output=target(),data=new Uint8Array(64),test=new THREE.Scene()
      test.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),shader))
      renderer.setRenderTarget(output)
      renderer.render(test,eye)
      renderer.readRenderTargetPixels(output,0,0,4,4,data)
      renderer.setRenderTarget(null)
      for(let i=0;i<16;i++){
        // À droite, aucune profondeur du champ ne correspond à la surface.
        const expected=i%4<2?191:255
        if(Math.abs(data[i*4]-expected)>1) throw Error('Masque incorrect au pixel '+i+' : '+data[i*4])
      }
      shader.dispose();field.dispose();output.dispose();ao.dispose()
    }""")
    page.evaluate("""()=>{
      // Isoler la sélection des passes sans exécuter le rendu complet du dépôt.
      renderer.setSize(64,36,false)
      const floorMaterial=new THREE.MeshStandardMaterial()
      const wall=new THREE.Vector2(compactNorth,south)
      const eye=new THREE.PerspectiveCamera(60,16/9,.05,160)
      const plan=new THREE.OrthographicCamera(-1,1,1,-1,.1,20)
      const old=renderer.render
      let mirrors=0
      renderer.render=world=>{if(world===scene && scene.overrideMaterial) mirrors++}
      function check(view,want){
        mirrors=0
        let preparations=0,drew=false
        lighting.render(view,sun,beam,null,north,depotPlan.bottom,sideWall,
          ()=>{preparations++},stockMirror,()=>{drew=true})
        if(!drew || preparations!==want || mirrors!==want || scene.overrideMaterial ||
           renderer.getRenderTarget()) throw Error('Reflet '+[mirrors,preparations]+' attendu '+want)
      }
      function above(px,pz,want){
        plan.position.set(px,8,pz)
        plan.lookAt(px,0,pz)
        check(plan,want)
      }
      lighting.enable(floorMaterial,wall)
      eye.position.set(34,1.67,-12.6)
      eye.lookAt(50,1.67,-12.6)
      lighting.prepareReflection(eye,()=>{},stockMirror)
      if(mirrors!==1 || scene.overrideMaterial || renderer.getRenderTarget()) throw Error('Préparation du reflet')
      check(eye,0)
      eye.lookAt(0,1.67,-12.6)
      check(eye,1)
      eye.position.set(66.965,1.67,-22.36)
      eye.lookAt(66.965,1.67,-50)
      check(eye,0)
      above(0,-6,1)
      above(depotPlan.axis,south+6,1)
      above(depotPlan.right+3,south+6,0)
      above(0,compactNorth-6,0)
      northExtension.visible=true
      above(0,compactNorth-6,1)
      above(0,expandedNorth-6,0)
      annex.visible=true
      above(0,expandedNorth-6,1)
      lighting.disable()
      lighting.enable(floorMaterial,wall)
      check(eye,0)
      above(0,expandedNorth-6,1)
      lighting.disable()
      renderer.render=old
      if(renderer.getContext().getError()) throw Error('WebGL')
    }""")
    assert not errors, errors
    print('Occlusion uniforme, contours, reflets en cabine, garage, C et D et réactivation HDR OK')
    browser.close()
