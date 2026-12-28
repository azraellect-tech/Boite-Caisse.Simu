"""Run from the checkout with Python, Playwright and Chromium."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
html = (root / 'index.html').read_text()
for script in ('three.min.js', 'cannon.min.js', 'matieres.js', 'impacts.js', 'effets.js', 'eclairage.js', 'mesures.js', 'sons.js', 'jeu.js'):
    html = html.replace(f'<script src="{script}"></script>',
                        f'<script>{(root / script).read_text()}</script>')

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1150, 'height': 810})
    page.on('console', lambda msg: print(msg.text) if msg.type == 'log' else None)
    page.evaluate('window.requestAnimationFrame = () => 0')
    page.set_content(html)
    page.evaluate("document.querySelector('#start').click()")
    page.evaluate("""() => {
      const check=(ok,name)=>{if(!ok) throw Error(name)}
      function run(n,k) {
        if(k) keys.add(k)
        for(let i=0;i<n;i++) simulate(1/120)
        keys.clear()
        update()
      }
      function command(step) {
        handle(step)
        run(460)
        check(lift===fork.target,'lift stopped short')
      }
      function approachRack() {
        run(250,'z')
        run(40)
        check(inserted(shapes(rect(x,z,heading))),'insertion')
        const before=fork.target
        command(1)
        check(fork.target===before,'shelf interlock')
      }
      function withdraw() {
        run(135,'s')
        run(120)
        check(!inserted(shapes(rect(x,z,heading))),'withdraw')
      }
      for(const [index,row] of storageRows.slice(0,3).entries()) for(const bay of row.bays) {
        reset()
        wide=0
        viewLabel()
        if(index===2) syncWarehouse(3)
        run(600)
        // Stage six pallets away from the docks, then fill the whole bay.
        // Vary the approach by 10 cm either side of the painted marks.
        const positions=pallets.map((p,i)=>{
          Object.assign(p,{x:i*2-5,z:5,a:0,active:true})
          const tier=Math.floor(i/2),side=i%2 ? 1 : -1
          return {p,tier,px:bay.x+side*(.85+(tier-1)*.10)}
        })
        for(const {p,tier,px} of positions) {
          x=px;z=bay.z+5.4;heading=-Math.PI/2
          Object.assign(p,{x,z:bay.z+3.4})
          command()
          check(cargo===p,'ground pickup')
          for(let i=0;i<tier;i++) command(1)
          approachRack()
          check(baysFor(footprint(cargo))[0]===bay,'alignment '+[bay.id,tier,z,cargo.z])
          const location=[p.x,p.z,p.a]
          command()
          check(!cargo && p.bay===bay && p.stored && p.tier===tier,'storage')
          check(p.model.position.y===ground+tiers[tier],'deck height')
          check(location.every((n,i)=>n===[p.x,p.z,p.a][i]),'no snapping')
          withdraw()
          while(fork.target>0) command(-1)
        }
        check(document.querySelector('output').textContent.includes('En stock 6'),'count')
        for(const index of [3,4,0,2,5,1]) {
          const {p,tier,px}=positions[index]
          const neighbour=pallets[index^1]
          const before=[neighbour.x,neighbour.z,neighbour.a]
          x=px
          for(let i=0;i<tier;i++) command(1)
          approachRack()
          command()
          check(cargo===p,'retrieve '+bay.id+' '+index)
          check(placement.active && placement.load===p,'rear view on pickup '+bay.id+' '+index)
          check(message.textContent.includes('Reculez avec S'),'withdrawal prompt')
          // Requesting a lower level too soon must never release the pallet.
          if(tier>0) {
            handle(-1)
            run(60)
            check(cargo===p && lift===levels[tier+1],'premature descent')
          }
          withdraw()
          check(cargo===p && !cargo.withdrawing,'reverse with load')
          while(fork.target>levels[1]) command(-1)
          check(cargo===p,'retained during descent')
          check(before.every((v,i)=>v===[neighbour.x,neighbour.z,neighbour.a][i]),'neighbour moved')
          const exit=exits[index%2]
          x=exit.x;z=exit.z+2;heading=-Math.PI/2
          move(0,0,0,1/120)
          command()
          check(!cargo && exit.load===p,'delivery booked')
          x=bay.x;z=bay.z+5.4;heading=-Math.PI/2
          run(1200)
          check(p.shipped && !p.active && !exit.load,'truck left')
        }
      }
      reset();run(600)
      x=bays[0].x;z=-1;heading=-Math.PI/2
      const load=pallets[0]
      Object.assign(load,{x,z:-2.771,a:0})
      command()
      approachRack()
      check(baysFor(footprint(cargo))[0]===bays[0],'fully seated '+cargo.z)
      command()
      withdraw()
      const other=pallets[1]
      Object.assign(other,{x,z:z-2,a:0,active:true})
      command()
      run(250,'z')
      check(cargo===other && !overlaps(footprint(load),footprint(other)),'occupied')
      check(load.bay===bays[0],'original pallet still stored')
      command()
      check(!cargo && !overlaps(footprint(load),footprint(other)),'set down beside occupied bay')
      console.log('108 storage and retrieval cycles OK')

      // A skewed pallet can snag on the side of a post during extraction.
      // Test both sides without moving the pallet relative to the forks.
      for(const side of [-1,1]) {
        reset();unload(5)
        const bay=bays[8],p=pallets[0]
        x=bay.x+side*1.12;z=bay.z+5.4;heading=-Math.PI/2
        Object.assign(p,{x,z:z-2,a:side*.1})
        handle();handle(1);run(270)
        z=bay.z+2.3
        check(move(0,0,0,1/120),'position skewed load')
        handle();run(120)
        check(!cargo && p.bay===bay,'skewed deposit')
        handle();run(80)
        check(cargo===p,'skewed pickup')
        const before=[p.u,p.v,p.angle]
        for(let i=0;i<160;i++) {
          run(1,'s')
          check(!posts.some(post=>overlaps(footprint(p),post)),'no clipping through post')
        }
        check(cargo===p && !inserted(shapes(rect(x,z,heading))),'slide past upright')
        check(before.every((v,i)=>v===[p.u,p.v,p.angle][i]),'no correction of pickup')
      }
      // A post squarely in the path must still stop reversal.
      reset();unload(5)
      const row=bays[8],p=pallets[0]
      const front=posts.find(post=>Math.abs(post.x-row.x+spacing/2)<.01 &&
        post.z>row.z && post.z<row.z+halfDepth)
      x=front.x+.55;z=front.z+2.17;heading=-Math.PI/2
      Object.assign(p,{x,z:front.z-.78,a:0,tier:1,bay:row,stored:true})
      lift=fork.base=tiers[1]
      handle();run(40)
      check(cargo===p && !overlaps(footprint(p),front),'behind upright')
      run(35,'s')
      check(cargo===p && !velocity && !overlaps(footprint(p),front),'direct collision')
      check(message.textContent.includes('montants'),'explain obstruction')
      console.log('Skewed extraction and direct collision OK')

      // Contact includes a single point even with the centre outside.
      for(const bay of bays) {
        for(const a of [0,.28,-.43,Math.PI/4]) {
          const reach=palletWidth/2*(Math.abs(Math.cos(a))+Math.abs(Math.sin(a)))
          const touch=footprint({x:bay.x,z:bay.z+halfDepth+reach,a})
          check(baysFor(touch)[0]===bay,'edge contact '+bay.id)
          check(!baysFor({...touch,z:touch.z+.0001}).length,'gap')
          check(baysFor({...touch,z:touch.z-.0001})[0]===bay,'slight overlap')
        }
        const corner=footprint({x:bay.x+bayHalfWidth+.7,z:bay.z+halfDepth+.7,a:0})
        check(baysFor(corner).includes(bay),'corner contact')
        const diagonal=footprint({x:bay.x-bayHalfWidth-.6,z:bay.z+halfDepth+.6,a:Math.PI/4})
        if(bay.id.endsWith('01')) check(!baysFor(diagonal).length,'bounding box alone cannot store')
        const at45=palletWidth*(Math.SQRT1_2-Math.sqrt(.2))
        const b=footprint({x:bay.x,z:bay.z+halfDepth-at45,a:Math.PI/4})
        check(Math.abs(coverage(b,bay)-.8)<1e-10,'clipped triangle area')
      }
      // Stage a straddling load without removing uprights from the game.
      for(const tier of [0,1,2]) for(const a of [0,.23,Math.PI/4]) {
        const [left,right]=bays
        const shared={x:(left.x+right.x)/2,z:left.z,a,tier}
        locateStock(shared)
        check(shared.bay===left && shared.tiedBay===right && bayLabel(shared)==='A01 / A02','exact tie')
        shared.x+=.000001
        locateStock(shared)
        check(shared.bay===right && !shared.tiedBay,'tiny difference wins')
        shared.x-=.000002
        locateStock(shared)
        check(shared.bay===left && !shared.tiedBay,'other side wins')
        shared.z+=3
        locateStock(shared)
        check(!shared.bay && !shared.tiedBay && shared.stored,'clear both zones, retain history')
      }
      const border=footprint({x:bays[0].x+spacing/2,z:bays[0].z+halfDepth+.7,a:0})
      check(baysFor(border).length===2,'two zero-area contacts')
      // The reference point is the lip, not the centre of the bay.
      function edge(tier,distance,angle=0) {
        reset();unload(5)
        const bay=bays[2]
        x=bay.x;z=-1;heading=-Math.PI/2
        const p=pallets[0]
        Object.assign(p,{x,z:-3,a:angle})
        handle()
        for(let i=0;i<tier;i++) handle(1)
        run(470)
        z=bay.z+halfDepth+distance+2
        check(move(0,0,0,1/120),'enter partly')
        handle()
        run(45)
        check(!cargo,'partial release')
        return p
      }
      const atEdge=edge(0,palletWidth/2)
      check(atEdge.bay===bays[2] && atEdge.stored,'stored on first contact')
      check(Math.abs(atEdge.z-bays[2].z-halfDepth-palletWidth/2)<1e-9,'no snapping on floor')
      check(document.querySelector('output').textContent.includes('En stock 1'),'floor counter')
      handle();run(90)
      check(cargo===atEdge && !atEdge.bay,'picked up at edge')
      check(document.querySelector('output').textContent.includes('En stock 0'),'carried over zone')
      const outside=edge(0,palletWidth/2+.001)
      check(!outside.bay && !outside.stored,'gap after deposit')
      for(const tier of [1,2]) {
        const lip=edge(tier,palletWidth/2)
        check(lip.stored && lip.loose,'first contact at shelf lip without locking the load')
        const partial=edge(tier,-.25)
        check(partial.bay===bays[2] && partial.stored,'immediate stock below former threshold')
        check(document.querySelector('output').textContent.includes('En stock 1'),'shelf counter')
        run(130)
        check(partial.bay===bays[2] && !partial.loose,'settled on shelf')
        check(Math.abs(partial.z-bays[2].z-.8)<.003,'no snapping')
        handle();run(90)
        check(cargo===partial && !partial.bay && !partial.tiedBay,'retrieve overhang')
        check(document.querySelector('output').textContent.includes('En stock 0'),'excluded from counter')
      }
      const floorLoad=pallets[0]
      reset();unload(5)
      Object.assign(floorLoad,{x:bays[2].x,z:bays[2].z+halfDepth+palletWidth/2+.001,a:0})
      reassessSupport(floorLoad)
      check(!floorLoad.bay,'short of zone')
      floorLoad.z-=.001
      reassessSupport(floorLoad)
      check(floorLoad.bay===bays[2],'pushed into stock')
      floorLoad.z+=.001
      reassessSupport(floorLoad)
      check(!floorLoad.bay && floorLoad.stored,'pushed out, history kept')
      // A moving upper load can slide back out before it settles.
      Object.assign(floorLoad,{z:bays[2].z+.6,tier:2,vz:1.6})
      reassessSupport(floorLoad)
      check(floorLoad.loose && floorLoad.bay===bays[2] && floorLoad.loose.body.velocity.z===1.6,'momentum at 82%')
      console.log('Contact on all three levels, rotated corners, ties and moving pallets OK')
      for(const tier of [1,2]) {
        const stable=edge(tier,-.4,.05)
        run(130)
        check(stable.bay===bays[2] && stable.stored && !stable.loose,'balanced overhang in stock')
        check(Math.abs(stable.z-(bays[2].z+halfDepth-.4))<.003 &&
          Math.abs(stable.a-.05)<.003,'no recentring or straightening')
        handle();run(90)
        check(cargo===stable,'recover stable load')

        const tipping=edge(tier,.59)
        run(75)
        check(tipping.loose && tipping.model.position.y>tiers[tier]-.1,'forks catch load')
        run(144,'s')
        check(Math.abs(tipping.model.quaternion.x)>.1,'rotating after withdrawal')
        // Tilting by itself is not a departure if a foot still touches the shelf.
        const body=tipping.loose.body, shelf=bays[2].row.decks[tier]
        const touches=world.contacts.some(c=>(c.bi===body && c.bj===shelf) ||
          (c.bj===body && c.bi===shelf))
        check(!!tipping.bay===(touches && baysFor(footprint(tipping)).length>0),'stock follows contact during tipping')
        run(220)
        check(tipping.loose?.broken && broken===1 && !tipping.bay,'floor impact')
        run(460)
        check(!tipping.loose && broken===1,'recycled once')
      }
      // Same nine contacts, different mass distribution across the edge.
      const centre=pallets[0].cg
      pallets[0].cg={...centre,z:-.05}
      const balanced=edge(2,0)
      run(120)
      check(!balanced.loose && balanced.bay===bays[2] && balanced.tier===2,'balanced at 50%, in stock')
      pallets[0].cg={...centre,z:.05}
      const unstable=edge(2,0)
      run(51);run(144,'s');run(240)
      check(unstable.loose?.broken,'centre of gravity outside')
      pallets[0].cg=centre

      const caught=edge(2,.35)
      run(51)
      run(144,'s')
      run(320)
      check(caught.loose?.broken && broken===1,'straps give way on sustained tilt')
      reset()
      check(!pallets.some(p=>p.loose) && !broken,'reset mid-fall')

      // Lower onto another carton and retrieve directly from that height.
      unload(5)
      const upper=pallets[0]
      x=inlets[0].x+2;handle();handle(1);run(270)
      z=inlets[1].z;move(0,0,0,1/120)
      handle(-1);run(270)
      check(cargo===upper && fork.carry && fork.base===palletHeight,'held above stack')
      handle();run(70)
      check(!cargo && Math.abs(upper.model.position.y-ground-palletHeight)<.005,'stacked')
      handle();run(240)
      check(cargo===upper,'stack retrieval')
      console.log('Overhang, falls, recovery and stacking OK')
    }""")
    browser.close()
