"""Tester les six paires, les carrières à quatre et les flux à des rythmes différents."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 960, 'height': 540}, offline=True)
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(e.stack))
    p.add_init_script("""window.requestAnimationFrame=()=>0
      window.wire=[]
      window.quaiLan={receive(fn){window.eventLAN=fn},sendState({to,toPlayerId,...state}){wire[to]=structuredClone(state)},
        sendInput(){},sendReceipt(){}}""")
    p.goto(url)
    assert not errors, errors
    p.evaluate("""()=>{
      window.check=(ok,text)=>{if(!ok) throw Error(text)}
      window.ids=[0,1,2,3].map(n=>'8861b3f1-e234-4063-bbb4-d383ad01301'+n)
      window.join=(slot,id=slot)=>eventLAN({kind:'connected',slot,playerId:ids[id]})
      window.leave=slot=>eventLAN({kind:'peer-left',slot,playerId:lanProfile(slot)})
      window.ack=slot=>eventLAN({kind:'input',slot,playerId:lanProfile(slot),view:wire[slot].sequence,
        marketView:marketRevision,keys:[],actions:[]})
      lanRole='host'
      lanHostId=ids[0]
      launch(true,null,'accueil')
      for(const slot of [1,2,3]) join(slot)
      for(const {slot,truck} of lanTrucks()) truck.energy=70+slot
      const saved=captureCareer()
      check(validCareer(saved),'Reprise à quatre')
      const bad=structuredClone(saved)
      bad.fleet.extra[1].guestId=bad.fleet.guestId
      check(!validCareer(bad),'Profil en double')
      const phantom=structuredClone(saved)
      phantom.fleet.extra[1].guest.x=999
      check(!validCareer(phantom),'Position J4')
      for(const i of [1,2,3]) leave(i)
      check(!lanConnected && validCareer(captureCareer()),'Sauvegarde hôte seul')
      launch(true,structuredClone(saved),'accueil')
      check(!lanConnected && validCareer(captureCareer()),'Reprise hôte seul')
      for(const slot of [1,2,3]) join(slot,4-slot)
      for(const {slot,truck} of lanTrucks()) check(truck.energy===74-slot && lanProfile(slot)===ids[4-slot],
        'Énergie du profil J'+(slot+1)+' · '+truck.energy)
      check(validCareer(captureCareer()),'Inversion des profils')
      check(!JSON.stringify(wire).includes(ids[1]),'Identités privées')
      for(const i of [1,2,3]) ack(i)
      const normally=wire[2].sequence
      for(let i=0;i<60;i++) {
        x+=.001
        sendLanState(true,performance.now()+i*33)
        ack(1);ack(3)
      }
      check(wire[2].sequence===normally+3 && wire[1].sequence===wire[3].sequence &&
        wire[1].sequence===normally+60,'Un invité a bloqué le groupe')
      const skipped=wire[2].sequence
      ack(2)
      sendLanState()
      check(wire[2].base===skipped && wire[2].loads.length===0 && wire[2].host.x===x,
        'Reprise sans duplication de stock')
      check(wire[1].base===wire[1].sequence-1 && wire[3].base===wire[1].base,'Réinitialisation collective')
    }""")
    print("Sauvegarde, reprise inversée des profils et isolation d’un invité lent OK")
    p.evaluate("""()=>{
      launch(false)
      walking.reset()
      for(const t of pallets) recycle(t)
      window.resetDrivers=()=>{
        lanPhysics.reset()
        x=-9;z=-3;heading=velocity=lift=liftSpeed=omega=steeringInput=0
        fork.base=0;fork.carry=false;keys.clear()
        forGuestSlots(slot=>{
          lanPeer=lanOther={...readLanTruck(),x:-9,z:-3+slot*2.7}
          lanActions.length=0;lanHeld=[];paintLanTruck(lanPeer)
        })
      }
      const drive=(n,v)=>n?Object.assign(lanTruckAt(n),v):setLanTruck({...readLanTruck(),...v})
      const read=n=>n?lanTruckAt(n):readLanTruck()
      for(let a=0;a<3;a++) for(let b=a+1;b<4;b++) {
        resetDrivers()
        drive(a,{x:0,z:0,heading:0,velocity:3})
        drive(b,{x:4.8,z:0,heading:Math.PI})
        simulate(physicsStep)
        check(read(a).velocity>0 && read(a).velocity<3 && read(b).velocity<0,'Contact '+a+' / '+b)
        for(let i=0;i<4;i++) if(i!==a && i!==b) check(!read(i).velocity,'Impulsion parasite')
      }
      resetDrivers()
      for(const i of [0,2]) {
        drive(i,{x:0,z:i*2.15,heading:0})
        drive(i+1,{x:2,z:i*2.15+.05,heading:Math.PI/2})
      }
      handle(0,false);handle(1,false)
      lanWithPeer(2,()=>lanActions.push(0,1))
      for(let n=0;n<205;n++) simulate(physicsStep)
      for(const i of [1,3]) check(read(i).truckPose?.y>1.8,'Double portage J'+(i+1))
      leave(1)
      check(!carryingTruck && read(2).carryingTruck && read(3).truckPose,'Rupture du mauvais portage')
      leave(3)
      check(!read(2).carryingTruck && !lanPhysics.busy(),'Fin des deux portages')
    }""")
    print("Six paires de chariots, deux levages simultanés et déconnexions indépendantes OK")
    assert not errors, errors
    browser.close()
