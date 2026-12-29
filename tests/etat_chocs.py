"""Impacts réels et état du contenu, indépendamment de la tenue des sangles."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1150, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("""window.requestAnimationFrame=()=>0
      window.check=(ok,what)=>{if(!ok) throw Error(what)}
      window.run=n=>{for(let i=0;i<n;++i) simulate(physicsStep)}
    """)
    page.goto(url)
    ev = page.evaluate
    ev("""()=>{
      window.setup=(load=true)=>{
        launch(false)
        unload(5)
        x=z=heading=0
        const [p,q]=pallets
        Object.assign(p,{x:1.84,z:0,a:0})
        if(load) {
          handle();run(150)
          check(cargo===p && !p.wear && !p.damage,'Prise sans dégâts')
        }
        return p
      }
      window.strike=(speed,type='wall')=>{
        const p=setup()
        if(type==='rear') {
          x=-sideWall+.2+1.25+.002;z=-3.6
        } else if(type==='rack') {
          const post=rows[0].posts[7]
          x=post.x;z=post.z+post.d+p.u+.702;heading=-Math.PI/2
        } else {
          x=sideWall-.2-p.u-.702;z=-2
        }
        const load=shapes(rect(x,z,heading)).load
        Object.assign(p,{x:load.x,z:load.z,a:load.a})
        velocity=speed
        run(1)
        check(!velocity && !p.damage && !p.lost,type+' arrêt contre obstacle')
        return p.wear
      }
      check(!strike(.75),'Contact au pas')
      check(!strike(-3,'rear'),'Contrepoids sans contact sur le carton')
      const soft=strike(1.7),hard=strike(4),steel=strike(4,'rack')
      check(soft>0 && soft<hard && hard===steel && hard<=30,'Mur, montant et vitesse '+[soft,hard,steel])
      keys.add('z');run(150);keys.clear()
      check(cargo.wear===steel && !cargo.damage,'Pression continue au lieu de nouveaux impacts')
    }""")
    ev("""()=>{
      for(const level of ['Standard','Élevée','Très élevée']) {
        const p=setup(false)
        p.bill.fragility=level
        p.mass=900
        strain(p,.28,5)
        check(!p.damage,'Seuil identique')
        strain(p,.5,1)
        check(Math.abs(p.damage-.275)<1e-8 && !p.wear,'Usure identique')
        strain(p,0,2)
        check(!p.damage,'Récupération des sangles')
        markImpact(p,3)
        const wear=p.wear
        check(wear===11 && !p.damage,'Choc indépendant des sangles')
        markImpact(p,3);markImpact(p,2)
        check(p.wear===wear,'Un seul choc')
        markImpact(p,4)
        check(p.wear===19,'Un seul choc au maximum de la série')
        run(60);markImpact(p,3)
        check(p.wear===30 && !parcelHealth.discount(p),'Marge de 30 %')
        run(60);markImpact(p,3)
        check((parcelHealth.discount(p)>0)===(level==='Très élevée'),'Décote selon solidité')
      }
      const p=setup(false),q=pallets[1]
      controlDesk.sync([[q.id,q.bill.number,2]])
      markImpact(p,4);markImpact(q,4)
      check(q.wear>0 && q.wear<p.wear,'Le film absorbe une partie du choc')
      run(90);check(q.wear===12 && !q.damage,'Aucune régénération du contenu')
      controlDesk.sync(null)
    }""")
    ev("""()=>{
      const p=setup(false)
      Object.assign(p,{x:3.091,z:.305})
      velocity=3;run(1)
      check(p.wear>0 && !p.damage && !broken,'Lame contre pied de palette')
      const first=p.wear
      run(100)
      check(p.wear===first,'Dégâts répétés après poussée')
      const load=setup(),other=pallets[1]
      Object.assign(other,{x:load.x+1.403,z:0,a:0})
      velocity=3;run(1)
      check(load.wear && other.wear===load.wear,'Deux colis touchés')
      setup(false)
      Object.assign(p,{x:4,z:0,vx:3})
      Object.assign(other,{x:5.404,z:0,a:0})
      run(1)
      check(p.wear>0 && p.wear===other.wear,'Colis glissant contre un autre')
      setup(false)
      p.wear=parcelHealth.max(p)-1
      Object.assign(p,{x:3.091,z:.305})
      velocity=3;run(1)
      check(p.loose?.broken && broken===1 && !parcelHealth.points(p),'Casse au sol')
      run(500)
      check(broken===1 && !p.wear,'Casse unique et recyclage du modèle')
    }""")
    ev("""()=>{
      const p=setup()
      lanRole='host'
      lanPeer=lanOther={...readLanTruck(),x:7,cargo:null,carry:false,lift:0}
      const at=p.x+.7+.28+.005
      walking.restore({x:at,z:0,yaw:0,face:0,pitch:0,first:false,view:driverView},true)
      check(walking.remote.x===at,'Piéton en face de la charge')
      velocity=3;run(1)
      check(walking.remote.fall && p.wear>0 && !p.damage,'Collision de la charge avec un piéton')
      lanRole=lanOther=lanPeer=null
      setup()
      lanRole='host'
      lanPeer=lanOther={...readLanTruck(),x:p.x+.7+1.255,cargo:null,carry:false,lift:0}
      velocity=3;run(1)
      check(p.wear>0 && !p.damage,'Charge contre le chariot du partenaire')
    }""")
    assert not errors, errors
    browser.close()
    print('Sangles communes, tolérance, film, cumul, chocs sur le décor, charges, piéton et chariot LAN OK')
