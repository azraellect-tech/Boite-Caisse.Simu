"""F10 LAN hors réseau. Horloge simulée pour vérifier les calculs, pas la vitesse du GPU."""
import csv
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 1152, 'height': 720}, offline=True)
    url = 'http://quai.test/'
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(e.stack))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.goto(url)
    assert not errors, errors
    ev, press = page.evaluate, page.keyboard.press
    click = lambda name: ev(f"document.getElementById('bench-lan-{name}').click()")
    key = 'quai07.benchLan.v1'
    saved = lambda: ev(f"localStorage.getItem('{key}')")

    press('F10')
    click('report')
    assert ev('benchLan.open && document.querySelector("#bench-lan-run").hidden')
    press('Escape')
    assert ev('!benchLan.open && document.querySelector("#bench").open')
    press('Escape')
    ev("""()=>{
      launch(false)
      window.snapshot=()=>JSON.stringify([pallets.map(p=>[p.id,p.active,p.x,p.z]),x,z,wide,
        localStorage.getItem("quai07.career"),localStorage.getItem("quai07.lanCareer")])
      window.initial=snapshot()
      window.trial=(step,interrupt=false)=>{
        const clock=performance.now
        let now=clock.call(performance)
        performance.now=()=>now
        try {
          document.getElementById('bench-lan-start').click()
          benchLan.sample({simMs:999,steps:999,states:1})
          now+=3000
          dirty=false
          benchLan.frame()
          if(!dirty) throw Error('Le rendu ne se poursuit pas au repos')
          if(interrupt) lanLobby.players.push({ready:true},{ready:true})
          for(let t=0;t<15000;t+=step) {
            now+=step
            if((t+step)%100===0) benchLan.sample({simMs:step/10,steps:6,states:1})
            benchLan.frame()
          }
        } finally {
          if(interrupt) lanLobby.players.splice(-2)
          performance.now=clock
        }
      }
    }""")
    press('F10')
    assert not ev('benchLan.open')
    ev("lanRole='guest'")
    press('F10')
    assert ev('document.querySelector("#bench-lan-run").hidden')
    press('Escape')
    ev("lanRole='host'")
    press('F10')
    assert ev('benchLan.open && !driving()')
    click('start')
    press('F10')
    assert saved() is None
    press('F10')
    ev('trial(20)')
    assert saved() and ev('!benchLan.open && snapshot()===initial')
    ev("lanRole='guest';lanDedicated=true;localLanSlot=0")
    press('F10')
    ev('trial(10)')
    press('F10')
    assert ev('document.querySelector("#bench-lan-data .gain").textContent.includes("+100")')
    assert ev('snapshot()===initial')
    with page.expect_download() as save:
        click('export')
    with save.value.path().open(encoding='utf-8-sig') as file:
        rows = list(csv.DictReader(file,delimiter=';'))
    assert len(rows)==2
    for r,ms in zip(rows,[20,10]):
        assert float(r['FPS moyens']) == 1000/ms
        assert all(int(r[k])==ms for k in ['Médiane ms','P95 ms','P99 ms'])
        assert [int(r[k]) for k in ['États','États réseau/s','P95 entre états ms','Pas','Pas de simulation/s']]==[150,10,100,900,60]
        assert int(r['Simulation ms/s'])==ms
    assert rows[1]['Écart FPS moyens %']=='100'
    assert rows[1]['Écart P95 ms %']=='-50'
    original=saved()
    click('start')
    press('F10')
    assert saved()==original
    press('F10')
    ev("trial(10,true)")
    assert saved()==original
    press('F10')
    ev("if(walking.active) walking.state.first=!walking.state.first; else wide=wide===driverView?0:driverView;trial(10)")
    press('F10')
    assert ev('document.querySelector("#bench-lan-match").textContent.includes("Vue")')
    assert not ev('document.querySelector("#bench-lan-data .gain")')
    ev("""()=>{
        document.querySelector('#bench-lan-duration').value='60'
        const clock=performance.now
        let now=clock.call(performance)
        performance.now=()=>now
        try {
          document.getElementById('bench-lan-start').click()
          now+=3000
          benchLan.frame()
          for(let i=0;i<1000;i++){
            now+=i<940?50:i<980?100:450
            benchLan.frame()
          }
        } finally {performance.now=clock}
    }""")
    r=ev(f"JSON.parse(localStorage.getItem('{key}')).client")
    assert [r[k] for k in ['frames','median','p95','p99','step','gap']]==[1000,50,100,450,None,None]
    page.reload()
    press('F10')
    click('report')
    assert ev('document.querySelector("#bench-lan-match").textContent.includes("Vue")')
    assert not errors, errors
    browser.close()
    print('F10 LAN · 2 passages, cadence, pas serveur, écarts, CSV, annulation et historique local OK')
