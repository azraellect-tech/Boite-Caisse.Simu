"""Occlusion, reflet du béton et sélection du décor dans les passes de la cour."""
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
    counts=page.evaluate("""()=>{
      courVisuel.init()
      const root=courVisuel.root
      root.updateMatrixWorld(true)
      const eye=new THREE.PerspectiveCamera(72,16/9,.05,160)
      const sunView=new THREE.OrthographicCamera(-26,26,26,-26,1,65)
      const beamView=new THREE.PerspectiveCamera(43,1,.23,12)
      const frustum=new THREE.Frustum(),matrix=new THREE.Matrix4(),box=new THREE.Box3()
      // Chaque instance écartée, et pas seulement le centre de son lot, doit
      // être hors du champ. Les ombres ont leur propre caméra.
      function check(view,shadow=false) {
        view.updateMatrixWorld()
        frustum.setFromProjectionMatrix(matrix.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse))
        let total=0,kept=0
        root.traverse(o=>{
          if(!o.isInstancedMesh || shadow && !o.castShadow) return
          // Les vérins du Side Loader réservent de la place pour les deux
          // longueurs de remorque. Seules les instances actives sont rendues.
          const n=o.count,capacity=o.instanceMatrix.count,geo=o.geometry
          if(!Number.isInteger(n) || n<0 || n>capacity ||
             (o.instanceMatrix.usage===THREE.StaticDrawUsage && n!==capacity))
            throw Error('Taille initiale du lot '+o.name+' '+n+'/'+capacity)
          if(!geo.boundingBox) geo.computeBoundingBox()
          if(shadow) o.onBeforeShadow(renderer,o,eye,view)
          else o.onBeforeRender(renderer,scene,view)
          if(!Number.isInteger(o.count) || o.count<0 || o.count>n) throw Error('Sélection du lot '+o.name)
          total+=n
          kept+=o.count
          for(let i=o.count;i<n;i++) {
            o.getMatrixAt(i,matrix)
            box.copy(geo.boundingBox).applyMatrix4(matrix.premultiply(o.matrixWorld))
            if(frustum.intersectsBox(box)) throw Error('Décor manquant '+o.name+' '+i)
          }
          if(shadow) o.onAfterShadow(renderer,o,eye,view)
          else o.onAfterRender(renderer,scene,view)
          if(o.count!==n) throw Error('Lot non restauré '+o.name)
        })
        return {total,kept}
      }
      eye.position.set(13,1.67,-12.6)
      eye.lookAt(50,1.67,-12.6)
      check(eye)
      sunView.position.set(-21,19,3)
      sunView.lookAt(0,0,-12)
      const solar=check(sunView,true)
      beamView.position.set(13,2.4,-12.6)
      beamView.lookAt(9,.5,-12.6)
      const beam=check(beamView,true)
      courVisuel.rearDetail(true)
      eye.lookAt(-30,1.67,-12.6)
      const rear=check(eye)
      courVisuel.rearDetail(false)
      for(const [x,z] of [[-36,16],[34,-25],[61,-21],[85,-46]]) {
        eye.position.set(x,1.67,z)
        eye.lookAt(35,0,-13)
        check(eye)
      }
      return [solar,beam,rear]
    }""")
    assert all(0<=r['kept']<r['total'] for r in counts), counts
    assert not errors, errors
    print('Occlusion, contours, reflets et HDR OK · instances soleil, gyrophare et rétro',counts)
    browser.close()
