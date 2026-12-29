"""Cross-dock walking, trailer interlocks and recovery after an impact."""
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
    p.add_init_script("""window.requestAnimationFrame=()=>0
      window.check=(ok,label)=>{if(!ok) throw Error(label)}
    """)
    p.goto(url)
    ev = p.evaluate
    ev("""()=>{
      launch(false,null,driverView,null,{field:3})
      const {free,move}=passages
      // A person can cross each apron even when a conveyor has reserved
      // its footprint against forklifts. The jambs and walls remain solid.
      for(const d of inlets) {
        const at=move(d.x,d.z-1.6,0,3.2)
        check(free(d.x,d.z) && Math.abs(at.z-d.z-1.6)<1e-5,d.id+' traversée')
        check(!free(d.x-1.82,d.z+1.41) && !free(d.x-2.1,d.z),d.id+' montants et volet')
      }
      for(const d of baseExits) {
        d.area=rect(d.x,d.z,0,1.42,1.25)
        const at=move(d.x-2,d.z,4,0)
        check(free(d.x,d.z) && Math.abs(at.x-d.x-2)<1e-5,d.id+' traversée')
        check(!free(d.x,d.frame.z) && !free(d.x+1.86,d.frame.z+.13),d.id+' limites')
      }
      const q=pallets[0],d=inlets[0]
      Object.assign(q,{x:d.x,z:d.z,active:false,inbound:true})
      check(!free(q.x,q.z),'Arrivée en mouvement')
      Object.assign(q,{active:true,inbound:false})
      check(!free(q.x,q.z),'Caisse déposée')
      const blocked=move(q.x+2,q.z,-3,0)
      check(blocked.x>q.x+.95 && free(blocked.x,blocked.z),'Contour de la caisse')
    }""")
    ev("""()=>{
      const {free,move,onBridge}=passages
      for(const powered of [false,true]) for(const d of semi.docks) {
        const side=d.side,options={id:8,dock:d.id,drive:powered?semi.bit(d):0}
        launch(false,null,driverView,null,options)
        const job=handling.current(),start=d.x-side*3
        check(!free(d.x,d.z) && free(start,d.z),d.id+' porte fermée')
        job.ramp=1.99
        check(!free(d.x,d.z),d.id+' pont en cours')
        job.ramp=2
        const destination=d.x+side*9
        const at=move(start,d.z,12*side,0)
        check(free(d.x,d.z) && Math.abs(at.x-destination)<1e-5,d.id+' entrée')
        check(!free(at.x,d.z+1) && !free(d.x+side,d.z+2),d.id+' flancs')
        const end=move(at.x,d.z,10*side,0)
        check(free(end.x,d.z) && !free(end.x+side*.01,d.z),d.id+' fond')
        const outside=move(at.x,d.z,-12*side,0)
        check(Math.abs(outside.x-start)<1e-5,d.id+' sortie')
        const cargo=handling.unit(0)
        Object.assign(cargo,{x:d.x+side*4,z:d.z})
        const stop=move(at.x,d.z,-12*side,0)
        check(side*(stop.x-cargo.x)>.9,d.id+' palette en travers')
        const edge=move(at.x,d.z+.94,-12*side,0)
        check(Math.abs(edge.x-start)<1e-5,d.id+' dégagement du cariste derrière une palette')
        walking.restore({x:at.x,z:d.z,yaw:0,face:0,pitch:0,first:false,view:driverView})
        check(onBridge(d) && !semi.clear(d,job),d.id+' présence sur le plateau')
        walking.state.fall={t:0}
        check(onBridge(d) && !semi.clear(d,job),d.id+' chute sur le plateau')
        Object.assign(walking.state,{fall:null,x:start})
        check(!onBridge(d) && semi.clear(d,job),d.id+' quai dégagé')
      }
    }""")
    ev("""()=>{
      launch(false,null,driverView,null,{field:3})
      lanRole='host'
      x=-5; z=heading=0
      lanPeer=lanOther={...readLanTruck(),x:5,heading:Math.PI}
      const pose={x:0,z:.305,yaw:0,face:0,pitch:0,first:false,view:driverView}
      walking.restore(pose)
      walking.restore({...pose,z:-.305},true)
      const host=walking.state,guest=walking.remote
      const {hitTruck,hitPallet,blocks,blocksPallet,throwStep,recovery,free}=passages
      const box=rect(0,0,0,.7,.7),old=rect(-2,0,0,.7,.7)
      const a=shapes(rect(-3,0,0)),b=shapes(rect(-2.2,0,0))
      check(hitTruck(b,a).join()==='false,true' && !hitTruck(a,b).length,'Deux opérateurs, marche avant')
      check(blocks(b,a) && !blocks(b,a,null,null,true),'Simulation avant collision')
      check(hitPallet(box,old).length===2 && !hitPallet(box,old,1).length,'Dessous de charge')
      check(hitPallet({...box,x:2},old).length===2,'Traversée continue')
      check(blocksPallet(box,old) && !blocksPallet(box,old,0,true),'Palette en mouvement')
      host.seat=.2
      guest.board=true
      check(!hitTruck(b,a).length && blocks(b,a,null,null,true),'Montée et descente de cabine')
      host.seat=0
      guest.board=false
      host.fall={t:0}
      check(hitTruck(b,a).join()==='true' && hitPallet(box,old).join()==='true','Pas de second choc')
      // The fall ignores the striking vehicle, but stops before the wall.
      const thrown=throwStep(host,40,0)
      check(thrown.x>sideWall-.49 && free(thrown.x,thrown.z),'Trajectoire contre le mur')
      const back=recovery(thrown.x,thrown.z)
      check(back.x<sideWall-.60 && free(back.x,back.z),'Dégagement du mur')
      x=-1.38;lanPeer.x=1.38
      const stand=recovery(0,0,false,[box])
      check(stand && free(stand.x,stand.z) && Math.abs(stand.z)>.98,'Deux chariots et une caisse')
      lanRole=lanOther=lanPeer=null
    }""")
    assert not errors, errors
    browser.close()
    print('Quais D01 à E04, ponts des deux côtés, collisions et relevage vérifiés.')
