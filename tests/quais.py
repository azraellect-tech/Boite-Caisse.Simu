"""Run from the checkout with Python, Playwright and Chromium."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import standalone_html

html = standalone_html()

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1150, 'height': 810})
    page.on('console', lambda msg: print(msg.text) if msg.type == 'log' else None)
    page.evaluate('window.requestAnimationFrame = () => 0')
    page.set_content(html)
    page.evaluate("document.querySelector('#start').click()")
    page.evaluate("""() => {
      const check=(ok,name)=>{if(!ok) throw Error(name)}
      function run(n) {
        for(let i=0;i<n;i++) simulate(1/120)
        update()
      }
      check(inlets.length===2 && inlets[0].load!==inlets[1].load,'distinct shipments')
      run(60)
      check(inlets.every(i=>i.door.position.y>0 && !i.belt.visible),'opening')
      run(120)
      const positions=inlets.map(i=>i.load.x)
      run(90)
      check(inlets.every((d,i)=>d.load.x>positions[i] && d.belt.visible && d.door.position.y>2.7),'advancing')
      check(!support(0) && !move(-1,0,0,1/120),'moving belt protected')
      run(600)
      check(inlets.every((d,i)=>!d.moving && !d.belt.visible && !d.door.position.y &&
        pallets[i].x===d.x && pallets[i].z===d.z && pallets[i].active),'ready')
      for(let i=0;i<2;i++) {
        const d=inlets[i]
        x=d.x+2;z=d.z
        handle();run(90)
        check(cargo===pallets[i] && !d.moving,'pickup blocks refill')
        keys.add('s');run(150);keys.clear();run(80)
        check(d.moving && !inlets[1-i].moving,'only clear dock replenishes')
        handle();run(600)
        check(pallets[i+2].active && pallets[i+2].z===d.z,'refill')
      }
      reset();run(600)
      for(const side of [-1,1]) {
        x=side*aisleX;z=-3.25;heading=-Math.PI/2
        keys.add('z');run(580);keys.clear();run(130)
        check(z<north+3,'side aisle clear to the rear wall')
      }
      x=0;z=-13;wide=0;update();draw()
      check(!rows[0].frame.visible && rows[1].frame.visible,'foreground cutaway')
      syncWarehouse(3);z=-25;update();draw()
      check(!rows[1].frame.visible && rows[2].frame.visible,'second cutaway')
      x=-8;z=-3.25;heading=0
      keys.add('z');run(400);keys.clear()
      check(x>5,'central aisle unobstructed')
      console.log('Both docks, restocking, cutaways and aisle access OK')
      function drop(p,d,delta=0) {
        x=d.x+delta;z=d.z+2;heading=-Math.PI/2
        Object.assign(p,{x,z:z-2,a:0})
        handle();run(60)
        check(cargo===p && !p.stored,'direct pickup')
        handle();run(35)
        check(!cargo,'released')
      }
      reset();run(600)
      const [left,right]=exits,[a,b]=pallets
      const bank=d=>d.vehicle.getObjectByName('Plancher à rouleaux')
      check([...exits,reliefDock].every(d=>bank(d)?.count===35) &&
        !bank(manualDock) && !bank(westDock),'Rouleaux uniquement sur les navettes')
      check(left.x===-aisleX && right.x===aisleX && left.z===right.z &&
        left.z>north && left.z<north+3,'opposite ends of back wall')
      drop(a,{x:dockX,z:0})
      check(!a.shipped && !a.outbound && !delivered && !exits.some(d=>d.load),'old departure removed')
      for(const dock of exits) {
        reset();run(600)
        const side=Math.sign(dock.x)
        drop(a,dock,side*.44)
        check(!delivered && dock.load===a && dock.door.position.y>0 &&
          !dock.vehicle.visible && !dock.belt.visible,'hangar opens first')
        run(190)
        const start=dock.vehicle.position.z
        check(dock.door.position.y===3.15 && dock.vehicle.visible && start<-1,'truck arriving')
        run(350)
        check(dock.vehicle.position.z>start && dock.rear.position.y===2.68 &&
          !dock.belt.visible && a.z===dock.z && !support(0),'wait for forks')
        const wait=dock.time
        const stopped=bank(dock).instanceMatrix.version
        run(120)
        check(stopped===bank(dock).instanceMatrix.version,'Rouleaux immobiles pendant l’attente')
        check(wait===dock.time && message.textContent.includes('Reculez'),'standby until clear')
        keys.add('s');run(100);keys.clear();run(60)
        check(dock.belt.visible && dock.area && a.z===dock.z,'belt extends first')
        check(!move(0,-1.7,0,1/120),'moving belt protected')
        run(195)
        check(bank(dock).instanceMatrix.version>stopped,'Rouleaux entraînés par le convoyeur')
        check(dock.slats.some(s=>s.visible) && a.z<dock.z && a.z>north-1.6 &&
          a.x===dock.x && a.model.visible && !delivered,'pallet on conveyor')
        run(190)
        check(a.z<north && dock.belt.visible && dock.belt.scale.z<dock.length &&
          dock.rear.position.y===2.68,'inside trailer before belt retracts')
        run(110)
        check(!dock.belt.visible && dock.rear.position.y>0 && dock.rear.position.y<2.68 &&
          !delivered,'trailer shutter closes before departure')
        run(92)
        check(!dock.rear.position.y && dock.vehicle.position.z===-.08 && !delivered,'sealed and parked')
        const inside=a.z-dock.vehicle.position.z
        run(161)
        check(dock.vehicle.position.z<-1 && Math.abs(a.z-dock.vehicle.position.z-inside)<1e-6 &&
          dock.door.position.y===3.15 && delivered===1 && a.shipped,'truck carries direct shipment')
        run(173)
        check(!dock.vehicle.visible && dock.door.position.y>0 && dock.door.position.y<3.15,'hangar closes last')
        run(250)
        check(!dock.load && !a.active && !a.model.visible && !dock.door.position.y &&
          !dock.area && delivered===1,'ready for another load')
      }
      reset();run(600)
      drop(a,left);drop(b,right)
      run(480)
      check(left.belt.visible && !right.belt.visible && left.load===a && right.load===b,'independent docks')
      x=0;z=0;run(650)
      check(delivered===1 && left.vehicle.visible && !right.belt.visible,'staggered departures')
      run(650)
      check(delivered===2 && exits.every(d=>!d.load),'both departures counted once')
      reset();run(600)
      drop(a,right);z+=2;run(960)
      drop(b,right)
      check(b.destination===right && right.load===a,'second deposit during departure')
      z+=2;run(500)
      check(right.load===b && delivered===1,'reuse once the first cycle ends')
      run(1520)
      check(!right.load && delivered===2,'second truck on same dock')
      reset();run(600)
      drop(a,right);z+=2;run(600)
      check(right.belt.visible,'mid-load before reset')
      pauseGame()
      const paused=right.time
      frame(last+80)
      check(right.time===paused,'paused shipment')
      playGame()
      reset();run(600)
      check(!delivered && exits.every(d=>!d.load && !d.vehicle.visible && !d.door.position.y &&
        !d.belt.visible && !d.area && !d.slats.some(s=>s.visible)),'restart cancels shipment')
      drop(a,right);z+=2;run(600)
      const before={z:a.z,time:right.time}
      syncWarehouse(3)
      check(right.load===a && right.time===before.time && a.z===before.z-12 &&
        right.frame.z===north && right.area===right.path,'extension preserves active conveyor')
      run(1200)
      check(delivered===1 && !right.load,'relocated shipment counted once')
      console.log('Both exits, direct shipments, shutters, trucks, conveyors, pause and reset OK')
    }""")
    browser.close()
