"""Contrôler la phase 5 dans les trois configurations et pendant une coupure réelle du jeu."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 960, 'height': 600})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text[:500]) if m.type == 'error' else None)
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):] or 'index.html')))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    p.goto(url)
    assert p.evaluate("indirect.ready && film.light==='5' && film.materials==='4' && film.name==='AgX'")
    p.evaluate('launch(false)')
    p.wait_for_function('canvas.width===canvas.clientWidth', polling=50)
    p.evaluate("""()=>{
      renderer.setSize(400,224,false)
      // Keep the driver's breathing and animated controls in the same pose for every comparison.
      const instant=performance.now()
      performance.now=()=>instant
      wide=driverView
      x=-6
      z=-11
      heading=.12
      update()
      head.tilt=-.18
      const gl=renderer.getContext()
      window.photo=()=>{
        draw()
        const frame=new Uint8Array(canvas.width*canvas.height*4)
        gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,frame)
        if(gl.getError()!==gl.NO_ERROR) throw Error('WebGL')
        return frame
      }
      window.delta=(a,b)=>a.reduce((n,x,i)=>n+(Math.abs(x-b[i])>2),0)
      window.first=photo()
      if(!indirect.enabled) throw Error('Sondes manquantes')
      // Read the same uniforms as the floor, including its planar reflection.
      window.room=()=>{
        const s={vertexShader:THREE.ShaderLib.standard.vertexShader,
          fragmentShader:THREE.ShaderLib.standard.fragmentShader,uniforms:{}}
        graphics.active(paving).onBeforeCompile(s)
        if(!s.uniforms.planar || !s.uniforms.quaiField) throw Error('Passes incompatibles')
        return s.uniforms
      }
      const lamps=room()
      const maps=[lamps.quaiAisle.value,lamps.quaiDock.value,lamps.quaiAnnex.value]
      if(new Set(maps).size!==3 || !maps.every(t=>t.type===THREE.HalfFloatType &&
        t.image.data.some(v=>v>0x3c00))) throw Error('Cartes HDR')
      scene.traverse(m=>{
        if(!m.userData.slab) return
        const {position,quaiLightUv}=m.geometry.attributes
        if(!quaiLightUv || quaiLightUv===m.geometry.attributes.uv) throw Error('UV dédiées')
        for(let i=0;i<position.count;i++){
          const z=m.position.z+position.getZ(i)*m.scale.z
          if(Math.abs(quaiLightUv.getY(i)-(z-annexNorth)/(depotPlan.bottom-annexNorth))>1e-6)
            throw Error('Raccord de lumière')
        }
      })
      const field=lamps.quaiField.value.image
      const read=(x,z,c)=>field.data[4*(Math.floor((z-annexNorth)/(depotPlan.bottom-annexNorth)*field.height)*
        field.width+Math.floor((.5+x/(2*sideWall))*field.width))+c]
      // At the midpoint the two nearby strips overlap slightly.
      const strip=read(-5,rows[0].z+3,2)
      if(strip<240 || read(0,rows[0].z+3,2)>.15*strip ||
        read(0,rows[0].z,3)<230 || read(0,-12,3)>5) throw Error('Implantation des LED et des racks')
      for(const count of [2,3,4,2]) {
        syncWarehouse(count)
        photo()
        for(let j=2;j<4;j++) if((read(-5,storageRows[j].z+3,2)>240)!==(j<count))
          throw Error('LED de module absent')
        if(lamps.quaiSupply.value.w!==Number(count===4)) throw Error('Sonde annexe')
      }
      for(const g of upgradedPart.lighting) g.visible=true
      const on=photo()
      if(!lamps.quaiSupply.value.y || ledFill.intensity || delta(first,on)<1000)
        throw Error('Éclairage LED absent')
      careerMode=true
      Object.assign(shift,{stockDay:1,operationsDay:7,day:11,elapsed:280*minuteMs})
      const dark=photo()
      if(!activeEvent('outage') || lamps.quaiSupply.value.x || lamps.quaiSupply.value.y ||
         lamps.quaiAisle.value===maps[0] || delta(on,dark)<1000) throw Error('Coupure')
      shift.elapsed=316*minuteMs
      const restored=photo()
      if(delta(on,restored)>5 || lamps.quaiAisle.value!==maps[0]) throw Error('Rétablissement')
      careerMode=false
      for(const g of upgradedPart.lighting) g.visible=false
    }""")
    p.keyboard.press('F5')
    assert p.evaluate("delta(first,photo())>1000 && !indirect.enabled && film.light==='4'")
    p.keyboard.press('F5')
    assert p.evaluate("delta(first,photo())<6 && indirect.enabled && film.light==='5'")
    p.evaluate("""()=>{
      lightingOption.checked=false
      photo()
      if(indirect.enabled || lighting.enabled) throw Error('Éclairage encore actif')
      lightingOption.checked=true
      if(delta(first,photo())>5) throw Error('Reflet du sol après réactivation')
    }""")
    p.keyboard.press('F5')
    p.reload()
    assert p.evaluate("film.light==='4' && film.name==='AgX' && film.materials==='4'")
    assert not errors, errors
    browser.close()
    print('Éclairage local, sondes HDR, LED, coupure, extensions et bascule F5 OK')
