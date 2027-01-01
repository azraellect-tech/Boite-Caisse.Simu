"""Quatre postes · parc commun, transfert de véhicule, migration des E25 et borne de recharge."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width':1280,'height':720},offline=True)
    url = 'http://quai.test/'
    p.route(url+'**',lambda r:r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror',lambda e: errors.append(e.stack))
    p.add_init_script('window.requestAnimationFrame=()=>0;Element.prototype.requestPointerLock=undefined')
    p.goto(url)
    assert not errors,errors
    ev = p.evaluate
    # Les essais Electron vérifient le transport. Ici, utiliser directement
    # les commandes reçues par l'hôte et le contrôle de montée du jeu.
    ev("""()=>{
        renderer.render=()=>{}
        sendLanState=()=>{}
        const real=statement
        statement=day=>{const s=real(day);return {...s,cash:s.cash+20000}}
        window.check=(ok,name,d='')=>{if(!ok) throw Error(name+' '+JSON.stringify(d))}
        window.ids=[0,1,2,3].map(i=>'00000000-0000-4000-8000-00000000000'+i)
        window.start=career=>{
            lanRole='host'
            lanHostId=ids[0]
            ids.forEach((id,i)=>{
                lanLobby.ids[i]=id
                lanLobby.players[i]={name:'J'+(i+1),ready:true,outfit:''}
            })
            forGuestSlots(slot=>{lanConnectionId=ids[slot]})
            launch(career,null,'accueil')
            const S=yard.starter()
            check(yard.wire().active.length===4,'active',yard.wire())
            check(lanTrucks().length===3,'réseau',lanTrucks().length)
            const places=[]
            for(let i=0;i<4;i++) {
               const q=yard.position(S,i),s=yard.home(S,i)
               check(q && q.x===s.x && q.z===s.z && q.heading===s.heading,'départ J'+(i+1),{q,s})
               check(!!walking.remoteAt(i),'à pied '+i)
               places.push(yard.place(S,i))
            }
            check(new Set(places).size===4,'places',places)
            if(career) {
                for(let i=0;i<4;i++) {
                    const p=walking.remoteAt(i),{x,z}=p
                    Object.assign(p,{x:depotPlan.left-1.10,z:depotPlan.staffZ})
                    check(registerClock(i).ok,'Pointage J'+(i+1))
                    Object.assign(p,{x,z})
                }
                check(shift.onDuty && clockedMask()===15,'Quatre pointages')
                for(const v of yard.catalog.slice(1)) {
                    const result=lanWithPeer(3,()=>yard.action(v.id,'buy',true))
                    check(result.ok && !yard.action(v.id,'buy',2).ok,'achat '+v.id,result)
                }
            }
            check(yard.wire().parked.length===6 && yard.valid(yard.wire()),'parc',yard.wire())
            check(yard.wire().parked.every(p=>p.id!==S),'Véhicules de départ non dupliqués')
            if(career) {
                const damage=[8,17,22,47]
                yard.syncMotion({...yard.motion(),damage})
                check(damage.every((v,n)=>v===yard.position(S,n).wear),'Usure indépendante')
                check(yard.validMotion(yard.motion()) && !yard.validMotion({...yard.motion(),damage:[1,2,3]}),'Usure réseau')
            }
            const all=[...yard.wire().parked,...places.map((_,i)=>yard.position(S,i))]
            const models=all.map(t=>shapes(rect(t.x,t.z,t.heading),null,0,0,0,t.id).all)
            for(const [i,boxes] of models.entries()) {
                check(!boxes.some(b=>outside(b) || overlaps(b,depotPlan.approach)),'Hors garage',all[i])
                for(let j=0;j<i;j++) check(!boxes.some(a=>models[j].some(b=>overlaps(a,b))),'chevauchement',[all[i],all[j]])
            }
            if(career) check(validCareer(captureCareer()),'sauvegarde initiale',{fleet:captureLanFleet(),park:yard.wire()})
            yard.draw(false)
            const wheeled=[0,1,2,3].map(n=>fleetVisuals.activeWheels(n))
            check(wheeled.every(arr=>arr.length===4)&&new Set(wheeled).size===4,'roues')
            if(career) {
                const T=scene.getObjectByName('Parc de véhicules').children.filter(o=>o.visible&&o.name==='Parc · T18')
                check(T.length===4 && new Set(T.map(o=>o.position.x+' '+o.position.z)).size===4,'4 T18 distincts',T.map(o=>o.position))
            }
            fleetVisuals.end()
            // La trappe de chaque véhicule suit son propre châssis.
            charger.visible=true
            update()
            chargeVisual.draw()
            const ports=scene.children.filter(g=>g.visible && g.name==='Trappe arrière gauche')
            check(ports.length===4 && all.slice(-4).every(t=>ports.some(g=>Math.hypot(g.position.x-t.x,g.position.z-t.z)<.02)),
                'Trappes des quatre véhicules',ports.map(g=>g.position))
            const door=scene.getObjectByName('Porte du personnel')
            const away=walking.remoteAt(3),before={x:away.x,z:away.z}
            for(let i=0;i<3;i++) Object.assign(walking.remoteAt(i),{x:-3,z:2*i})
            Object.assign(away,{x:depotPlan.left,z:depotPlan.staffZ})
            garageVisuals.opening(cour.state,1)
            check(door.position.z>depotPlan.staffZ+1.4,'J4 ouvre la porte du personnel')
            Object.assign(away,before)
            garageVisuals.opening(cour.state,1)
            check(door.position.z===depotPlan.staffZ,'Porte personnel refermée')
            return places
        }
        window.face=(n,id,target=n,side=-1)=>{
            const q=yard.position(id,target),pt=offset(rect(q.x,q.z,q.heading),-.055,side*1.2)
            Object.assign(walking.remoteAt(n),{x:pt.x,z:pt.z,board:false,seat:0})
        }
        window.board=n=>lanWithPeer(n||1,()=>{
            if(n) walking.receive({request:'board',view:0})
            else walking.toggle()
        })
        window.leave=n=>{walking.remoteAt(n).board=false}
    }""")
    print("Libre",ev('start(false)'))
    print("Carrière",ev('start(true)'))
    print("Réservation",ev("""()=>{
        face(2,'base')
        face(3,'base',3,1)
        board(2)
        board(3)
        check(yard.current(2)==='base'&&walking.remoteAt(2).board,'J3 au volant',[yard.wire(),walking.remoteAt(2),lanWithPeer(2,()=>walking.reply)])
        check(yard.current(3)==='elec'&&!walking.remoteAt(3).board,'Concurrence J4')
        check(!!yard.reason('base','select',3),'Verrou E25')
        face(1,'elec',2)
        board(1)
        check(!walking.remoteAt(1).board && yard.current(1)==='elec','J2 ne prend pas le T18 de J3')
        leave(2)
        recharge.restore({state:'connected',guest:2,x:0,z:0,heading:0})
        board(3)
        check(!walking.remoteAt(3).board && yard.current(3)==='elec','Charge verrouillée')
        recharge.reset()
        lanTruckAt(2).energy=135
        check(!yard.reason('base','select',3),'libre après descente')
        board(3)
        check(yard.current(3)==='base'&&yard.current(2)==='elec'&&walking.remoteAt(3).board,'Transmission à J4',[yard.wire(),lanWithPeer(3,()=>walking.reply)])
        check(lanTruckAt(3).energy===100&&lanTruckAt(2).vehicle==='elec','Batterie de J4 / T18 J3',lanTruckAt(2))
        check(yard.valid(yard.wire()) && validCareer(captureCareer()),'validité transmission',{fleet:captureLanFleet(),park:yard.wire()})
        leave(3)
        Object.assign(walking.remoteAt(2),{x:-3,z:11})
        face(0,'base',0,-1)
        board(0)
        check(yard.current(0)==='base'&&yard.current(3)==='elec','Hôte reprend E25',[yard.wire(),walking.state,document.querySelector('#walk-notice').textContent])
        leave(0)
        face(3,'base',3,1)
        board(3)
        check(yard.current(3)==='base'&&yard.current(0)==='elec','J4 reprend E25 hôte')
        lanTruckAt(3).energy=27
        lanWithPeer(3,dropDisconnectedLoad)
        check(yard.current(3)==='elec'&&yard.position('base')?.energy===27,'déconnexion J4',yard.wire())
        check(yard.action('base','select',0).ok && yard.position('base',0).energy===27,'retour au garage',yard.wire())
        check(yard.valid(yard.wire()) && validCareer(captureCareer()),'validité sauvegarde',{fleet:captureLanFleet(),park:yard.wire()})
        return yard.wire().active
    }"""))
    print("Migration",ev("""()=>{
        const s=captureCareer()
        s.yard.active.length=2
        s.yard.parked.forEach(q=>q.guest=false)
        delete s.yard.wear.guestElec2
        delete s.yard.wear.guestElec3
        delete s.fleet.extra
        s.yard.parked.push({...depotPlan.slot('base',true),id:'base',guest:true,energy:97})
        migrateDepot(s)
        check(s.yard.parked.filter(p=>p.id==='base').length===1 && validCareer(s),'migration E25 stationnés',s.yard)
        s.yard.active=['base','base']
        s.yard.parked=s.yard.parked.filter(p=>p.id!=='base')
        for(const n of [0,1]) s.yard.parked.push({...yard.home('elec',n),id:'elec',guest:!!n,energy:83})
        s.fleet.guest.vehicle='base'
        migrateDepot(s)
        check(s.yard.active.join(',')==='base,elec,elec,elec' && s.fleet.guest.energy===83 && validCareer(s),'migration E25 conduits',s.yard)
        const park=structuredClone(s.yard)
        park.parked.push({...yard.home('base'),id:'base',guest:false,energy:100})
        check(!yard.valid(park),'double E25 refusé')
        park.parked.pop()
        park.parked[park.parked.findIndex(v=>v.id==='elec')].guest=2
        check(!yard.valid(park),'mauvais propriétaire refusé')
        return s.yard.active
    }"""))
    print("Borne",ev("""()=>{
        recharge.restore({state:'connected',guest:2,x:0,z:0,heading:0})
        check(lanWithPeer(1,()=>recharge.phase(true)==='free') && lanWithPeer(2,()=>recharge.phase(true)==='connected'),'attribution recharge')
        recharge.step()
        check(recharge.phase(2)==='broken'&&recharge.phase(1)==='free','fiche coincée')
        lanWithPeer(2,()=>{lanGuestId=ids[3]})
        check(recharge.wire().missing,'fiche non héritée')
        lanWithPeer(2,()=>{lanGuestId=ids[2]})
        check(!recharge.wire().missing&&recharge.phase(2)==='broken','fiche retrouvée')
        check(recharge.valid({state:'held',guest:3,nozzle:2})&&!recharge.valid({state:'held',guest:4})&&!recharge.valid({state:'held',guest:2,nozzle:2}),'bornes du protocole')
        check(validCareer(captureCareer()),'Sauvegarde après rupture')
        const status=recharge.wire()
        recharge.reset()
        return status
    }"""))
    print("Réserve",ev("""()=>{
        // Une place bloquée doit rester libre du véhicule rendu et le
        // rendre à nouveau disponible dès que la voie est dégagée.
        face(2,'gerbeur')
        board(2)
        check(yard.current(2)==='gerbeur','prise du G16')
        const home=yard.home('gerbeur')
        Object.assign(lanTruckAt(2),{x:0,z:0,energy:63})
        Object.assign(walking.state,{x:home.x,z:home.z})
        lanWithPeer(2,dropDisconnectedLoad)
        check(yard.wire().reserve.gerbeur===63 && !yard.position('gerbeur'),'place occupée')
        check(!yard.action('gerbeur','select').ok,'livraison refusée')
        face(0,'elec',0,1)
        check(yard.action('gerbeur','select').ok && yard.position('gerbeur').energy===63,'relivraison')
        check(yard.valid(yard.wire()) && validCareer(captureCareer()),'sauvegarde après relivraison')
        return yard.position('gerbeur').energy
    }"""))
    assert not errors, errors
    browser.close()
