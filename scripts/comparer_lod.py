"""Captures 1080p par paire, sans avancer le temps de simulation."""
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright
import base64
import csv

root = Path(__file__).resolve().parents[1] / 'public'
out = Path(argv[1])
out.mkdir(parents=True, exist_ok=True)
url = 'http://quai.test/'
with sync_playwright() as pw, (out/'comparaison.csv').open('w', encoding='utf-8-sig', newline='') as report:
    writer = csv.writer(report, delimiter=';')
    writer.writerow(['Vue', 'Modèles', 'Appels', 'Triangles', 'Reflet appels', 'Reflet triangles',
                     'Proches', 'Intermédiaires', 'Lointaines','Appels ombres','Appels rétros','Travées couvertes','Travées D couvertes','Contacts pieds','Contacts pneus'])
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width':1280, 'height':720})
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):] or 'index.html')))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    errors=[]
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    page.goto(url)
    assert page.evaluate('workshop.ready'), 'Fichier GLB indisponible'
    page.click('#start')
    page.wait_for_function('canvas.width===canvas.clientWidth', polling=50)
    page.evaluate("""()=>{
      unload(5)
      syncWarehouse(4)
      while(pallets.length<144) recycle(addPallet())
      pallets.forEach((p,i)=>{
        const bay=bays[Math.floor(i/6)]
        Object.assign(p,{active:true,inbound:false,x:bay.x+(i%2?.84:-.84),z:bay.z,
          tier:Math.floor(i/2)%3,a:.02,bay,stored:true})
        assignShipment(p,shipment(p.id,p.mass,false))
      })
      const render=renderer.render.bind(renderer)
      renderer.render=(world,eye)=>{
        const {calls,triangles}=renderer.info.render
        render(world,eye)
        if(renderer.getRenderTarget()?.texture.generateMipmaps) {
          window.reflection=[renderer.info.render.calls-calls,renderer.info.render.triangles-triangles]
        }
      }
      renderer.info.autoReset=false
      window.captureStock=(view,mode)=>{
        renderer.setSize(1920,1080,false)
        careerMode=false
        const bay=bays[view==='rangee-D'?23:2]
        const ledTest=['rampes','coupure'].includes(view)
        for(const group of upgradedPart.lighting) group.visible=ledTest
        x=view==='generale'?0:bay.x
        z=view==='generale'?warehouseSouth()-3:bay.z+(view==='derriere'?-4:5)
        heading=-Math.PI/2
        lift=view==='hauteur'?tiers[2]:view==='fourches'?1.16:view==='glissieres'?raised:0
        resetDriver()
        wide=view==='generale'?1:view==='cabine'?driverView:0
        if(['commandes','fourches','glissieres'].includes(view)) {
          wide=driverView
          head.tilt=view==='commandes'?-.71:view==='fourches'?-.28:.61
        }
        if(ledTest || view==='allee') {
          x=-6
          z=-11
          heading=.12
          head.tilt=-.18
          wide=driverView
        }
        if(view==='plafond') {
          x=1
          z=-.25
          heading=Math.PI/2
          head.tilt=.72
          wide=driverView
        }
        if(view.endsWith('E03')) {
          x=11
          z=sideDockZ
          heading=0
          Object.assign(head,{tilt:-.065,side:.21})
          wide=driverView
          reliefDock.portal.visible=view==='depart-E03'
          reliefWall.visible=!reliefDock.portal.visible
        }
        update()
        if(view==='coupure') {
          careerMode=true
          Object.assign(shift,{stockDay:1,operationsDay:7,day:11,elapsed:280*minuteMs})
          if(!activeEvent('outage')) throw Error('Coupure non simulée')
        }
        if(film.models!==mode)
          window.dispatchEvent(new KeyboardEvent('keydown',{key:'F4',cancelable:true}))
        if(film.models!==mode) throw Error('Bascule des modèles')
        renderer.info.reset()
        window.reflection=null
        draw()
        if(film.name!=='AgX' || !graphics.enhanced || !indirect.enabled || workshop.active!==(mode==='6')) throw Error('Matériaux indisponibles')
        const {calls,triangles}=renderer.info.render
        return {stats:[calls,triangles,...window.reflection,...stockCounts,secondaryStats.shadows,secondaryStats.rear,...shadowCoverage(),...contactBatch.counts()],
          png:canvas.toDataURL().split(',')[1]}
      }
      wide=1
      update()
      draw()
      if(!lighting.enabled) throw Error('Éclairage immersif indisponible')
    }""")
    for view in ('generale','cabine','approche','hauteur','derriere','rangee-D',
                 'commandes','fourches','glissieres','allee','rampes','coupure','plafond','paroi-E03','depart-E03'):
        images=set()
        for mode in ('5','6'):
            result = page.evaluate('args=>captureStock(...args)',[view,mode])
            stats = result['stats']
            writer.writerow([view,mode,*stats])
            print(view,mode,*stats,flush=True)
            (out/f'{view}-{mode}.png').write_bytes(base64.b64decode(result['png']))
            images.add(result['png'])
            if mode=='5':
                baseline=stats
            else:
                assert stats[4:7]==baseline[4:7] and stats[9:]==baseline[9:], 'Stock ou contacts différents'
                assert stats[0:2]!=baseline[0:2], 'Aucune différence géométrique'
                assert stats[9:11]==[24,6] and stats[12]==4,stats
                assert stats[7]>0 and (stats[8]>0)==(view in ('cabine','commandes','fourches','glissieres','allee','rampes','coupure','plafond','paroi-E03','depart-E03'))
                if view in ('generale','cabine'):
                    assert stats[11]==144*9
        assert len(images)==2,view
    assert not errors,errors
    browser.close()
