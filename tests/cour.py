"""Cour 17.7 — essai hors ligne des dimensions et des traversées de la porte."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    p.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    p.goto(url)
    assert not errors, errors
    p.evaluate("""()=>{
      renderer.render=()=>{}
      launch(false)
      unload(5)
      const check=(ok,name)=>{if(!ok) throw Error(name)}
      const tick=n=>{for(let i=0;i<n;i++) cour.step(1/60)}
      const clear=(x,z)=>!outside(rect(x,z,0,.32,.32))
      const c=cour.state
      x=14;z=-12.6;heading=-Math.PI/2
      tick(105)
      check(!c.gate,'Trajet parallèle E02')
      lanPeer={...readLanTruck(),x:22,z:-12.6,heading:Math.PI}
      tick(105)
      check(!c.gate,'Priorité du passage vers E02')
      x=5
      tick(100)
      check(c.gate===4.5 && c.owner===1,'Attribution à l’invité')
      x=13;heading=0
      tick(40)
      check(c.owner===1 && !clear(17.1,-12.6),'Sens opposé réservé')
      lanPeer=null
      x=5
      tick(200)
      x=14
      fork.base=lift=tiers[2]
      tick(90)
      check(!c.gate,'Détection du mât levé')
      fork.base=lift=0
      tick(85)
      check(c.gate===4.5 && c.owner===0,'Ouverture à l’approche')
      check(!cour.high(shapes(rect(17,-12.6,0)),0) && cour.high(shapes(rect(17,-12.6,0)),tiers[2]),'Hauteur libre')
      for(let j=0;j<1390;j++){
        check(move(.05,0,0,1/60),'Seuil ou trajet bloqué à '+x)
        cour.step(1/60)
      }
      check(x>80 && c.gate===0,'Arrivée au hall et fermeture')
      check(!semi.enters(rect(30,-12.6,0,.5,.5)),'Confusion avec E03')
      check(!clear(50,-3.3) && !clear(78,-16.3) && clear(78,-12.6),'Glissière et jambage du hall')
      check(clear(28.7,-26) && clear(27.5,-26),'Emplacement de livraison libre')
      c.imports=importsYard.initial(true)
      tick(1)
      check(!clear(28.7,-26) && clear(27.5,-26),'Intérieur du conteneur')
      check(clear(25,-64) && !clear(48,-67),'Voie et îlot')
      check(passages.path({x:30,z:-10.25},{x:80,z:-10.25}),'Trajet piéton continu')
      check(!passages.path({x:35,z:-6},{x:35,z:0}),'Chute vers la voie basse')
      for(let j=0;j<1400;j++){
        check(move(-.05,0,0,1/60),'Retour bloqué à '+x)
        cour.step(1/60)
      }
      check(x<14,'Retour en marche arrière')
      heading=Math.PI/2
      tick(190)
      check(c.gate===0,'Fermeture automatique')
      x=10;z=-14
      c.fault=true
      walking.restore({x:16.05,z:-8.98,yaw:0,face:0,pitch:0,first:true,view:driverView})
      tick(90)
      check(!c.gate && cour.manual(),'Déverrouillage local')
      tick(240)
      check(c.gate===4.5,'Treuil de secours')
      check(passages.path({x:15.9,z:-10.25},{x:22,z:-10.25}),'Accès à pied après coupure')
      walking.reset()
      x=34;z=-13.6;heading=0
      function coast(wet){
        c.rain=wet
        x=34;velocity=4;omega=0
        for(let i=0;i<180;i++) drive(1/120,false)
        return x-34
      }
      const dry=coast(false),rain=coast(true)
      check(dry>0 && rain>dry*1.3,'Freinage sur sol humide')
      check(!cour.wet(80,-10) && !cour.wet(34.5,-26) && cour.wet(49,-15),'Abri, conteneur et cour')
      launch(true)
      check(passages.path({x:-10,z:18.75},{x:-26,z:18.75}),'Chemin du parking')
      check(!passages.path({x:-16,z:18.75},{x:-16,z:21}),'Garde-corps')
      check(!passages.free(-25,10) && !passages.free(-45.425,18.675),'Bureau et voitures')
      check(outside(rect(-12.2,18.75,0,.4,.4)),'Accès uniquement à pied')
      walking.restore({x:-24,z:18.75,yaw:0,face:0,pitch:0,first:false,view:0})
      check(parseCareer(JSON.stringify(captureCareer()))?.pedestrian.x===-24,'Reprise à pied au parking')
      walking.reset()
      x=84;z=-15
      const data=captureCareer()
      check(parseCareer(JSON.stringify(data))?.x===84,'Reprise dans le second hall')
      const old={...data,x:2,z:0}
      delete old.cour
      check(!!parseCareer(JSON.stringify(old)),'Carrière 17.6')
      for(const field of [{gate:9},{traffic:null},{owner:9},{rain:7}])
        check(!parseCareer(JSON.stringify({...data,cour:{...data.cour,...field}})),'Donnée invalide')
      const day=validation8.plan({test:'yard',sizes:[144],lights:[true]}).tasks
      check(day.length===2 && day[1].ref===0 && day[1].route==='siteRain','Paire F10')
    }""")
    assert not errors, errors
    browser.close()
    print('Cour · aller-retour, seuil, coupure, piéton, parking, gabarit, glissière, freinage, reprise et scénarios F10 OK')
