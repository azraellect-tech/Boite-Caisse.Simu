"""Entrée et extraction à pleine profondeur dans C02 et C03 en mode libre."""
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
    p.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    p.goto(url)
    assert not errors, errors
    for bay, engine, skus in [(1, 'pince', ['EL','VI','VE','VI','EL']), (2, 'diesel', ['BL']*3)]:
        result = p.evaluate("""([i,id,skus])=>{
          renderer.render=()=>{}
          launch(false)
          unload(5)
          const c=cour.state,b=importsYard.bays[i]
          const check=(v,msg)=>{
            if(!v) throw Error(b.code+' '+msg+' '+JSON.stringify([yard.current(),instruction,x,z,lift,cargo?.id]))
          }
          const run=n=>{for(let k=0;k<n;k++) simulate(physicsStep)}
          const drive=target=>{
            const sign=target<z?-1:1
            keys.add(sign<0?'z':'s')
            keys.add('shift')
            for(let k=0;k<2300 && sign*(target-z)>.06;k++) run(1)
            keys.clear()
            run(90)
            check(Math.abs(z-target)<.09,'trajet vers '+target)
          }
          const result=importsYard.control(c,{type:'order',i,skus})
          check(result.ok,result.text)
          const slot=c.imports.slots[i]
          for(let k=0;k<7200 && (slot.status!=='yard'||c.imports.trip);k++) cour.step(1/30)
          check(slot.status==='yard' && !c.imports.trip,'livraison')
          for(const side of [-1,1]) {
            walking.restore({x:b.x+.6*side,z:-21.65,yaw:0,face:0,pitch:0,first:true,view:driverView})
            check(cour.manual(),'commande porte')
            for(let k=0;k<60;k++) cour.step(1/30)
          }
          walking.reset()
          check(slot.doors.every(v=>v===1),'portes')
          const first=importStock.get(slot.id).first
          const units=skus.map((sku,k)=>pallets.find(q=>q.active && q.bill?.number===first+k))
          const take=q=>{
            // On saute le trajet du garage à l’allée. Le franchissement des
            // portes et l’entrée des lames sous la charge se font en conduite.
            x=b.x;z=-18.7;heading=-Math.PI/2
            drive(q.z+2)
            check(support(0)?.p===q,'engagement '+q.bill.ref)
            handle(0,false)
            run(150)
          }
          take(units[0])
          check(!cargo && !fork.carry && instruction.includes(i===1?'P24':'lourde'),'refus du classique')
          drive(-18.7)
          x=1;z=0;heading=0
          const vehicle=yard.position(id)
          const step=offset(rect(vehicle.x,vehicle.z,vehicle.heading),-.055,-1.2)
          check(!yard.switchSeat(step,readLanTruck(),false) && yard.current()===id,'prise en main')
          const positions=units.map(q=>q.z)
          for(const [k,q] of units.entries()) {
            check(productFor(q.bill)?.sku===skus[k] && q.z===positions[k],'ordre du lot')
            take(q)
            check(cargo===q && lift===clearance && (i===1?yard.pressure===1:q.mass===1850),'prise '+skus[k])
            drive(-18.7)
            check(cargo===q && !importsYard.at(q) && !q.wear,'sortie '+skus[k])
            // Raccourcir la route vers la zone de pose, hors de l’allée.
            x=49+3*k;z=-20.5;heading=0
            check(move(0,0,0,physicsStep),'approche dépose')
            run(10);handle(0,false);run(150)
            check(!cargo && !q.loose && !q.wear && q.active && !yard.pressure,'dépose '+skus[k])
          }
          return units.map(q=>productFor(q.bill).sku)
        }""", [bay, engine, skus])
        assert result == skus, result
        print(f'C0{bay+1} · refus E25 puis extraction, recul et dépose avec {engine} ·', result)
        assert not errors, errors
    browser.close()
