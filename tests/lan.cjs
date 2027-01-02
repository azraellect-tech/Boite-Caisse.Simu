const assert = require('node:assert/strict')
const { mkdtemp, readFile, rm } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const { createConnection } = require('node:net')
const { _electron } = require('playwright')
const { windowed } = require('./fenetre.cjs')

async function testLan() {
  const root = resolve(__dirname, '..')
  const cadence = process.argv.includes('--cadence')
  const onFoot = process.argv.includes('--walk')
  const parcelState = process.argv.includes('--etat')
  const chargingStation = process.argv.includes('--recharge')
  const vehiclePool = process.argv.includes('--parc')
  const outsideYard = process.argv.includes('--cour')
  const careerSteps = process.argv.includes('--paliers')
  const path = process.argv.slice(2).find(arg => !['--cadence','--walk','--etat','--recharge','--parc','--cour','--paliers'].includes(arg))
  const target = path && resolve(path)
  const executablePath = target?.endsWith('.exe') ? target : undefined
  const headless = process.platform === 'linux' && !process.env.DISPLAY
  const profiles = new Set()
  const apps = new Set()
  const sessions = new Map()
  const errors = []
  const wait = (page, condition, argument, timeout = 20000) =>
    page.waitForFunction(condition, argument, { polling: 100, timeout })
  async function open(profile = null) {
    profile ??= await mkdtemp(join(tmpdir(), 'quai07-lan-'))
    profiles.add(profile)
    const args = executablePath ? [] : [target || root]
    args.push(`--user-data-dir=${profile}`)
    if (headless) args.push('--ozone-platform=headless', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader')
    if (headless && !cadence) args.push('--disable-gpu-compositing')
    const app = await _electron.launch({ executablePath, args, chromiumSandbox: process.platform === 'win32' })
    apps.add(app)
    const page = await app.firstWindow()
    sessions.set(page,{app,profile})
    page.on('pageerror', error => { errors.push(error.message); if (errors.length===1) console.error(error.stack) })
    await windowed(app, 680, 460)
    await page.waitForURL('quai07://jeu/', { waitUntil: 'domcontentloaded' })
    await page.locator('#lan-menu').click()
    // The test observes the simulation and scene objects directly. Avoid
    // saturating the software GPU while two windows exchange LAN updates.
    await page.evaluate(() => { renderer.render=()=>{};renderStockView=()=>{} })
    if(cadence) await page.evaluate(()=>{draw=()=>{dirty=false}})
    return page
  }
  async function shutdown(page) {
    const {app}=sessions.get(page)
    await app.close()
    apps.delete(app)
  }
  async function localIdentity(profile) {
    return (await readFile(join(profile,'lan-player-id'),'utf8')).trim()
  }
  // A new session starts only once both operators are ready. When joining
  // an ongoing shift, a returning profile can resume directly while a new
  // guest first confirms their appearance in the lobby.
  async function joinGame(page, host = null) {
    const timeout=headless?90000:30000
    if(host) await host.locator('#salon').waitFor({state:'visible',timeout})
    await page.locator('#lan-ip').fill('127.0.0.1')
    // On a shared CPU the first frame from two cold SwiftShader contexts
    // may also block completion of the click itself. Keep gameplay timeouts.
    await page.locator('#lan-join').click({timeout})
    if(host) {
      await page.locator('#salon-ready').click({timeout})
      await host.locator('#salon-ready').click({timeout})
      await host.locator('#salon-start').click({timeout})
      await wait(host,()=>lanRole==='host' && front.hidden,undefined,timeout)
    } else {
      // Automatic resume can hide the lobby between the Playwright
      // visibility check and a click. Check and act in one renderer task.
      await wait(page,()=>{
        if(lanRole==='guest') return true
        const ready=document.querySelector('#salon-ready')
        if(!ready || ready.disabled || !ready.getClientRects().length) return false
        ready.click()
        return true
      },undefined,timeout)
    }
    await wait(page, () => lanRole === 'guest' && lanOther && front.hidden, undefined, timeout)
    if(host) await clockTeam(host,page)
  }
  async function clockTeam(host,guest) {
    await host.evaluate(()=>{
      if(!careerMode) return
      for(const i of [0,1]) {
        if(mayWork(i) || clockedMask() & (1<<i)) continue
        const person=walking.remoteAt(i)
        const {x,z}=person
        Object.assign(person,{x:depotPlan.left-.6-i*.9,z:depotPlan.staffZ})
        if(!registerClock(i).ok) throw Error('Pointage impossible pour J'+(i+1))
        Object.assign(person,{x,z})
      }
      sendLanState()
    })
    await wait(guest,()=>mayWork())
  }
  async function confirmClosing(host,guest) {
    // Aucun des deux conducteurs n'a badgé en sortie. Chacun doit pouvoir
    // lire le message même après la validation de son collègue.
    for(const page of [host,guest]) {
      await wait(page,()=>screenId==='complete' && !front.hidden && shift.elapsed===closing)
      const call=page.locator('#boss-call')
      assert.ok(await call.isVisible())
      if(page===host) await page.locator('#boss-confirm').click()
      else await page.keyboard.press('Enter')
      assert.ok(await call.isHidden())
      assert.ok(await page.evaluate(()=>screenId==='complete' && !front.hidden && shift.elapsed===closing))
    }
  }
  // Only driving scenarios skip the walk from reception to the garage.
  // Leave saved drivers and operators already on the floor in place.
  async function boardOperators(host,guest) {
    const arriving=await host.evaluate(()=>{
      if(typeof staffHall==='undefined') return []
      const newcomers=[walking.state,walking.remote].map((p,i)=>{
        if(!staffHall.near(p)) return false
        const door=passages.exit(!!i)
        if(!door) throw Error('Accès au véhicule '+i)
        Object.assign(p,door)
        return true
      })
      update();sendLanState()
      return newcomers
    })
    for(const [i,page] of [host,guest].entries()) if(arriving[i]) {
      await wait(page,()=>walking.active && passages.canBoard(walking.state.x,walking.state.z,lanRole==='guest'))
      await page.keyboard.press('x')
      await wait(host,i=>!(i?walking.remote:walking.active),i)
      await wait(page,()=>!walking.active)
    }
    if(!arriving.some(Boolean)) return
    await host.evaluate(([first,second])=>{
      if(first) {x=inlets[0].x+4;z=0;heading=Math.PI}
      if(second) Object.assign(lanPeer,{x:dockX-3,z:3,heading:0})
      update();sendLanState()
    },arriving)
    if(arriving[1]) await wait(guest,()=>x===dockX-3 && z===3)
  }
  async function classicCalendar(page) {
    await page.evaluate(()=>{
      const option=document.querySelector('#progressive')
      if(option.checked) option.click()
    })
  }
  // These legacy careers exercise E25 tyre purchases, collisions and lifting
  // to three levels. Only seed a new company, never overwrite a resumed one.
  async function seedClassicFleet(host) {
    await host.evaluate(()=>{
      // Seed the park before the lobby starts both operators together.
      const reset=yard.reset
      yard.reset=()=>{
        yard.reset=reset
        reset()
        yard.restore()
      }
    })
  }
  async function joinClassicFleet(host,guest) {
    await seedClassicFleet(host)
    await joinGame(guest,host)
    await boardOperators(host,guest)
    await wait(guest,()=>careerMode && shift.day===1)
    for(const page of [host,guest]) assert.equal(await page.evaluate(()=>yard.current()),'base')
  }
  async function checkCareerSteps(host,guest) {
    const snapshot=()=>({
      calendar:shift.paliers, today:paliers.day(shift.day),
      orders:dispatchList(shift.day).map(o=>[o.day,o.code,o.sku,o.size,o.dock,o.arrival,o.due]),
      cash:statement(shift.day).cash
    })
    async function join(day) {
      await host.locator('#lan-host-career').click()
      await joinGame(guest,host)
      await wait(host,d=>careerMode && shift.day===d && front.hidden && lanRole==='host',day)
      await wait(guest,d=>careerMode && shift.day===d,day)
    }
    async function compare() {
      const expected=await host.evaluate(snapshot)
      assert.equal(expected.calendar.seconds,60)
      assert.deepEqual(await guest.evaluate(snapshot),expected)
      return expected
    }
    assert.ok(await host.locator('#lan #progressive').isChecked())
    const tempo=host.locator('#lan #trip-seconds')
    assert.equal(await tempo.inputValue(),'45')
    await tempo.selectOption('60')
    // The guest's local preference must never override the host's calendar.
    await classicCalendar(guest)
    await join(1)
    const first=await compare()
    assert.equal(first.today.step,1)
    assert.equal(first.today.level,1)
    assert.equal(first.today.carry,0)
    assert.ok(await guest.evaluate(()=>{
      const market=structuredClone(businessSnapshot())
      market.revision=marketView+1
      if(!planning.valid(market.calendar)) return false
      market.calendar.paliers.seconds=0
      return !applyLanBusiness(market,shift.elapsed) && shift.paliers.seconds===60
    }))
    console.log('Rythme de l’hôte partagé et calendrier invalide rejeté par l’invité OK')

    // Ship the first order, leaving a non-zero backlog for the next shift.
    await host.evaluate(()=>{
      if(!buySupplies([1,0,0,0,0,0,0])) throw Error('Achat initial')
      advanceClock(transit)
      unload(5)
      if(!ordersOn(1).every(o=>!o.arrival)) throw Error("Ouverture tardive")
      const p=stockItems()[0],d=exits.find(d=>d.id===p.bill.dock)
      Object.assign(p,{x:d.x,z:d.z})
      startShipment(d,p)
      dispatch(12.4)
      advanceClock(closing-shift.elapsed)
    })
    await wait(guest,()=>screenId==='complete' && outcomes.has(1))
    await confirmClosing(host,guest)
    await host.locator('#next-day').click()
    await clockTeam(host,guest)
    await wait(guest,()=>front.hidden && shift.day===2)
    const second=await compare()
    assert.equal(second.today.carry,first.today.count-1)
    assert.ok(second.today.carry>0)
    assert.equal(second.today.count,second.today.carry+second.today.fresh)
    assert.equal(second.today.total,second.today.count*60)
    assert.ok(second.today.total<=540)
    console.log('Livraison, reports et programme partagé du lendemain OK')

    const hostProfile=sessions.get(host).profile,guestProfile=sessions.get(guest).profile
    await host.evaluate(()=>closeLanGame())
    await wait(guest,()=>!lanRole)
    await Promise.all([shutdown(host),shutdown(guest)])
    host=await open(hostProfile)
    guest=await open(guestProfile)
    await classicCalendar(host)
    await join(2)
    assert.deepEqual(await compare(),second)
    assert.ok(await guest.evaluate(()=>!localStorage.getItem(lanSaveKey)))
    console.log('Carrière par paliers et rythme retrouvés après redémarrage des deux postes OK')
  }
  // Optional comparison against a second checkout or an extracted app.asar.
  // Keep the real clocks, inputs, TCP, simulation and autosaves. Only measure
  // the poses supplied to draw(), independently of the test machine's GPU.
  async function measureDriving(host,guest) {
    await host.locator('#lan-host-career').click()
    await joinGame(guest,host)
    await wait(host,()=>careerMode && front.hidden && lanRole==='host')
    await boardOperators(host,guest)
    await wait(guest,()=>careerMode && shift.day===1)
    async function park() {
      await host.evaluate(()=>{
        x=-5;z=0;heading=velocity=0
        Object.assign(lanPeer,{x:-5,z:3,heading:0,velocity:0})
        paintLanTruck(lanPeer)
        update()
        sendLanState()
      })
      await wait(guest,()=>x===-5 && z===3 && velocity===0)
    }
    await park()
    await guest.waitForTimeout(2200)
    for(const page of [guest,host]) await page.evaluate(()=>{document.body.style.visibility='hidden'})
    await guest.evaluate(()=>{
      const receive=applyLanWorld
      window.driveLog={frames:[],packets:[],inputs:[]}
      applyLanWorld=s=>{driveLog.packets.push([performance.now(),s.guest.x]);receive(s)}
      draw=()=>{dirty=false;driveLog.frames.push([performance.now(),x])}
    })
    const throttle=type=>Promise.all([guest,host].map(page=>page.evaluate(type=>{
      if(type==='keydown') window.driveLog?.inputs.push([performance.now(),x])
      window.dispatchEvent(new KeyboardEvent(type,{key:'z',code:'KeyW'}))
    },type)))
    for(let i=0;i<5;i++) {
      await throttle('keydown')
      await guest.waitForTimeout(1550)
      await throttle('keyup')
      await guest.waitForTimeout(1300)
      await park()
      await guest.waitForTimeout(295)
    }
    const log=await guest.evaluate(()=>driveLog)
    const stats=values=>{
      values.sort((a,b)=>a-b)
      const quantile=q=>+values[Math.ceil(values.length*q)-1].toFixed(1)
      return {n:values.length,mediane:quantile(.5),p95:quantile(.95),p99:quantile(.99),max:quantile(1)}
    }
    for(const [name,rows] of [['Paquets',log.packets],['Positions',log.frames]]) {
      const delays=[],starts=[]
      for(const [stamp,x] of log.inputs) {
        const points=rows.filter(([t,p])=>t>stamp && t-stamp<1500 && p>x)
        assert.ok(points.length>=2,'Pas assez de déplacements pendant une accélération')
        starts.push(points[0][0]-stamp)
        let last=points[0]
        for(const entry of points) if(entry[1]!==last[1]) {
          delays.push(entry[0]-last[0])
          last=entry
        }
      }
      console.log(name,'· intervalles en ms',stats(delays),'· premier mouvement en ms',stats(starts))
    }
    assert.ok(await host.evaluate(()=>!storageIssue && parseCareer(savedText).shift.elapsed>10000))
  }
  const hostPaint=['#9d283c','#274331','#d8cc99','#7463e3','#63dfe3']
  const guestPaint=['#186f55','#9232c4','#dca228','#2ca0d5','#d7488b']
  async function openPaint(page) {
    await page.keyboard.press('Escape')
    await page.locator('#pause-paint').click()
  }
  async function choosePaint(page,paint) {
    await openPaint(page)
    const inputs=page.locator('#truck-paint input')
    for(let i=0;i<paint.length;i++) await inputs.nth(i).fill(paint[i])
    await page.locator('#truck-paint-back').click()
    await page.locator('#resume').click()
  }
  async function verifyPaint(page,own,other) {
    await wait(page,palettes=>{
      const read=(surfaces,lens,spot,sprite)=>[
        ...surfaces.map(material=>material.color),lens.material.color,
        spot.color,sprite.material.color,lens.material.emissive
      ].map(color=>'#'+color.getHexString())
      const matches=(colors,paint)=>[...paint,paint[4],paint[4]].every((color,i)=>color===colors[i])
      return lanModel && matches(read(truckPaintSurfaces,beaconLens,beam,halo),palettes.own) &&
        matches(read(lanModel.paintSurfaces,lanModel.lens,lanModel.beam,lanModel.halo),palettes.other)
    },{own,other})
  }

  async function checkExtensions(host,guest) {
    assert.ok(await guest.evaluate(()=>bays.length===12 && north===-20 && exits[0].frame.z===north))
    for (const [id,count,rear] of [['rackc',18,-32],['annex',24,-44]]) {
      await host.evaluate(id=>{
        // The solo progression test exercises purchase and pricing. Start
        // from the resulting host state to verify the shared building.
        const item=equipment.find(item=>item.id===id)
        purchases.set(id,{...item,day:1})
        syncEquipment()
        Object.assign(lanPeer,{x:aisleX,z:north+3,heading:-Math.PI/2,velocity:0,omega:0})
        notifyLanBusiness()
        sendLanState()
        if(lastWorld.base || !validLanWorld(lastWorld) ||
           validLanWorld({...lastWorld,guest:{...lastWorld.guest,x:10,z:16}}))
          throw Error('Limites du dépôt dans la trame '+id)
      },id)
      await wait(guest,({id,count,rear})=>purchases.has(id) && bays.length===count &&
        north===rear && warehouseSouth()===8 && z===rear+3 && Math.abs(rows.at(-1).z-rear-1.4)<1e-6 &&
        baseExits.every(d=>d.frame.z===rear && d.portal.position.z===rear && Math.abs(d.z-rear-1.96)<1e-6) &&
        world.bodies.includes(northConcrete) && world.bodies.includes(annexConcrete)===(id==='annex'),
      {id,count,rear})
    }
    console.log('Deux agrandissements au nord, limites et quais E01 et E02 synchronisés OK')
  }
  async function checkOutsideYard(host,guest) {
    const both=(test,arg)=>Promise.all([host,guest].map(page=>wait(page,test,arg)))
    async function join(career,resume=false) {
      await host.locator(career?'#lan-host-career':'#lan-host').click()
      // Retest the original L1 route with an existing E25 career. The
      // --parc scenario tests both T18s and the unlocks on a new company.
      if(career && !resume) await seedClassicFleet(host)
      await joinGame(guest,host)
      await boardOperators(host,guest)
      await both(mode=>front.hidden && careerMode===mode && !!cour.state,career)
    }
    async function openCourt() {
      if(await guest.evaluate(()=>contratsCour.opened)) return
      await guest.keyboard.press('y')
      if(await guest.evaluate(()=>careerMode)) {
        assert.ok(await guest.evaluate(()=>!contratsCour.opened && document.getElementById('cour-hud').hidden))
        await guest.keyboard.press('Tab')
        await guest.locator('#show-contracts').click()
        await guest.locator('[data-contract-cour]').click()
      }
      await wait(guest,()=>contratsCour.opened && !driving() && !document.pointerLockElement)
    }
    async function send(selector) {
      await openCourt()
      await guest.locator('#cour-dialog '+selector).click()
      await wait(guest,()=>!lanPendingOrder)
      const reply=await host.evaluate(()=>lastReceipt)
      assert.ok(reply?.ok,reply?.text)
    }
    async function deliver(i) {
      // Accélérer seulement le temps du trajet, avec la route, les appuis et le
      // déchargement réels de l’hôte. Ne jamais fabriquer le colis sur l’invité.
      await host.evaluate(i=>{
        const d=cour.state.imports
        const ready=()=>d.slots[i]?.status==='yard' && !d.trip
        for(let k=0;k<12000 && !ready();k++) cour.step(1/30)
        if(!ready()) throw Error('Dépose inachevée · '+JSON.stringify(d))
        update();sendLanState()
      },i)
      await both(i=>cour.state.imports.slots[i]?.status==='yard' && !cour.state.imports.trip,i)
    }
    async function order(i) {
      await openCourt()
      await guest.locator('#cour-tab-imports').click()
      await guest.locator('#cour-imports [data-select="'+i+'"]').click()
      await guest.locator('#cour-imports [data-cmd="order"]').click()
      await guest.locator('#cour-imports [data-cmd="commit"]').click()
      await wait(guest,()=>!lanPendingOrder)
      const reply=await host.evaluate(()=>lastReceipt)
      assert.ok(reply?.ok,reply?.text)
      await both(i=>shift.imports?.length===1 && shift.imports[0].bay===i && shift.imports[0].first===null,i)
      await deliver(i)
      await wait(guest,()=>document.getElementById('cour-imports').innerText.includes('encore dedans'))
      await guest.keyboard.press('Escape')
      await wait(guest,()=>!contratsCour.opened)
      if(await guest.evaluate(()=>tablet.open)) await guest.keyboard.press('Tab')
    }
    // Hors contrat, la palette doit rester sur le plateau à sa position réelle.
    // Seules la mise à quai et la position de départ sont préparées par l'hôte.
    await join(false)
    await wait(host,()=>pallets.some(q=>q.active && q.bill?.number===1))
    await host.evaluate(()=>{
      for(let i=0;i<2400 && !trafic.ready(cour.state);i++) cour.step(1/60)
      if(!trafic.ready(cour.state)) throw Error('Semi absente de L1')
      const p=pallets.find(q=>q.active && q.bill?.number===1)
      Object.assign(p,{x:62,z:-38.4,a:-Math.PI/2})
      locateStock(p)
      pose(p)
      Object.assign(lanPeer,{x:62,z:-36.4,heading:-Math.PI/2,velocity:0,omega:0})
      update();sendLanState()
    })
    await both(()=>trafic.ready(cour.state) && cour.state.job.phase==='libre' &&
      pallets.some(p=>p.active && p.bill?.number===1 && p.z< -38))
    const lifted=()=>both(()=>{
      const t=lanRole==='host'?lanPeer:readLanTruck()
      return t.cargo?.bill?.number===1 && t.lift===tiers[1]+clearance
    })
    async function approach(advance) {
      const key=advance?'z':'s'
      await guest.keyboard.down('Shift')
      await guest.keyboard.down(key)
      try { await wait(guest,forward=>forward?z< -39.6:z> -37.9,advance) }
      finally {
        await guest.keyboard.up(key)
        await guest.keyboard.up('Shift')
      }
      await both(forward=>{
        const t=lanRole==='host'?lanPeer:readLanTruck()
        return t.velocity===0 && (forward?t.z< -39.6:t.z> -37.9)
      },advance)
    }
    await guest.keyboard.press('Space')
    await wait(guest,()=>cargo?.bill.number===1 && lift===clearance)
    await guest.keyboard.press('ArrowUp')
    await lifted()
    await approach(true)
    await guest.keyboard.press('Space')
    await both(()=>{
      const t=lanRole==='host'?lanPeer:readLanTruck()
      return t.cargo===null && t.lift===tiers[1] &&
        pallets.some(p=>p.active && p.bill?.number===1 && p.tier===1 && p.z< -41)
    })
    const parked=await host.evaluate(()=>{
      const {id,x,z,a}=pallets.find(p=>p.active && p.bill?.number===1)
      return {id,x,z,a}
    })
    await approach(false)
    await both(pose=>{
      const p=byId(pallets,pose.id),t=lanRole==='host'?lanPeer:readLanTruck()
      return t.cargo===null && p?.active && p.bill?.number===1 && p.tier===1 &&
        p.x===pose.x && p.z===pose.z && p.a===pose.a && !p.loose && !p.lanLoose &&
        cour.state.job.phase==='libre' && !cour.state.job.loaded
    },parked)
    await approach(true)
    await guest.keyboard.press('Space')
    await lifted()
    await approach(false)
    await both(id=>(lanRole==='host'?lanPeer.cargo:cargo)?.id===id &&
      byId(pallets,id).z> -40.5,parked.id)
    console.log('Cour LAN · palette libre posée en L1, retrait, reprise et recul par l’invité OK')
    await host.evaluate(()=>closeLanGame())
    await wait(guest,()=>!lanRole && !front.hidden)
    await join(false)
    await send('[data-setting=pluie]')
    await both(()=>cour.state.rain && cour.wet(25,-12.6) && !cour.wet(85,-12.6))
    await send('[data-setting=nuit]')
    await both(()=>cour.state.night && cour.state.rain)
    await send('[data-task=conteneur]')
    await both(()=>cour.state.job.phase==='attente' && !pallets.some(p=>p.active && p.bill?.number===-101))
    await deliver(0)
    await both(()=>cour.state.job.kind==='conteneur' && pallets.some(p=>p.active && p.bill?.number===-101))
    await wait(guest,()=>!contratsCour.opened)
    console.log('Cour LAN · météo, contrat demandé par l’invité et dépose physique de BC1 OK')
    await order(1)
    await both(()=>shift.imports[0].cost===0 && importStock.origin(7)?.bay===1 &&
      pallets.some(p=>p.active && p.bill?.number===7 && importsYard.clampOnly(p)) &&
      pallets.some(p=>p.active && p.bill?.number===9 && p.special?.sku==='VI'))
    console.log('Cour LAN · commande gratuite C02, manifeste et marchandises sur les deux postes OK')
    await host.evaluate(()=>{
      Object.assign(lanPeer,{x:13,z:-12.6,heading:0,velocity:0,omega:0})
      update();sendLanState()
    })
    await both(()=>cour.state.gate===4.5 && cour.state.owner===1)
    await guest.keyboard.down('z')
    try { await both(()=>yard.position('base',true).x>24.5) }
    finally { await guest.keyboard.up('z') }
    await both(()=>cour.state.gate===0 && cour.state.owner===-1 && yard.position('base',true).x>24.5)
    console.log('Cour LAN · attribution et passage de la porte est par l’invité OK')
    await guest.keyboard.press('x')
    await both(()=>lanRole==='host'?walking.remote && !walking.remote.seat:walking.active && !walking.state.seat)
    await host.evaluate(()=>{
      Object.assign(walking.remote,{x:26.8,z:-21.5,yaw:-Math.PI/2,face:-Math.PI/2})
      sendLanState()
    })
    await wait(guest,()=>walking.state?.x===26.8)
    await guest.keyboard.press('e')
    await both(()=>cour.state.imports.slots[0].doors[0]===1)
    console.log('Cour LAN · déverrouillage physique du battant gauche de C01 par l’invité OK')
    await host.evaluate(()=>closeLanGame())
    await wait(guest,()=>!lanRole && !front.hidden)
    await join(true)
    const cash=await host.evaluate(()=>statement(shift.day).cash)
    await send('[data-task=lateral]')
    await both(()=>cour.state.job.kind==='lateral' && pallets.some(p=>p.active && p.bill?.number===-102))
    await wait(guest,()=>!contratsCour.opened)
    // Skip the road wait and long straight drives. The host still advances
    // both articulated trucks, operates the gates and owns every collision.
    await host.evaluate(()=>{
      for(let i=0;i<2400 && !trafic.ready(cour.state);i++) cour.step(1/60)
      if(!trafic.ready(cour.state)) throw Error('Semi absente de L1')
      const p=pallets.find(p=>p.active && p.bill?.number===-102)
      Object.assign(lanPeer,{x:p.x,z:p.z+2,heading:-Math.PI/2,velocity:0,omega:0})
      update();sendLanState()
    })
    await both(()=>cour.state.job.phase==='quai' && trafic.ready(cour.state))
    await guest.keyboard.press('Space')
    await wait(guest,()=>cargo?.bill.number===-102 && lift===clearance)
    await guest.keyboard.press('ArrowUp')
    await both(()=>lanRole==='host'?lanPeer.lift===tiers[1]+clearance:lift===tiers[1]+clearance)
    console.log('Cour LAN · arrivée articulée de L1, ouverture et prise des tuyaux OK')
    await host.evaluate(()=>{
      const p=lanPeer.cargo
      Object.assign(lanPeer,{x:62-p.v,z:-41.62+p.u,heading:-Math.PI/2,velocity:0,omega:0})
      Object.assign(p,{x:62,z:lanPeer.z-p.u,a:lanPeer.heading+p.angle})
      update();sendLanState()
    })
    await wait(guest,()=>cargo?.z<-41 && x>61)
    await guest.keyboard.press('Space')
    await both(money=>cour.state.job.phase==='livre' && cour.state.job.loaded && cour.state.job.ledger.length===1 &&
      statement(shift.day).cash===money+155 && trafic.ready(cour.state) && cour.state.traffic.l1.brake,cash)
    await guest.keyboard.down('s')
    try { await both(()=>yard.position('base',true).z>-31.85) }
    finally { await guest.keyboard.up('s') }
    await both(money=>cour.state.traffic.l1.curtain===0 && trafic.slot(cour.state)?.x<61 &&
      statement(shift.day).cash===money+155,cash)
    assert.ok(await host.evaluate(()=>{
      saveCareer()
      const save=parseCareer(savedText)
      return save?.cour.job.ledger.length===1 && save.cour.job.loaded && save.fleet.guest.z>-32
    }))
    console.log('Cour LAN · semi en L1, levée et chargement par l’invité, dégagement, départ et prime unique OK')
    await order(0)
    const total=cash+155-64
    const received=total=>careerMode && statement(shift.day).cash===total && shift.imports?.length===1 &&
      importStock.received()===4 && cour.state.imports.slots[0]?.status==='yard' && stockItems().length===4
    await both(received,total)
    await guest.evaluate(()=>requestLanOrder({action:'import',type:'order',i:0,skus:['FO','FO','PA','IM']}))
    await wait(guest,()=>!lanPendingOrder)
    assert.ok(await host.evaluate(()=>!lastReceipt.ok))
    await both(received,total)
    await host.evaluate(()=>{saveCareer();closeLanGame()})
    await wait(guest,()=>!lanRole && !front.hidden)
    await join(true,true)
    await both(received,total)
    console.log('Cour LAN · achat C01 en carrière, doublon refusé et reprise hôte/invité sans second débit OK')
  }
  async function checkVehiclePool(host,guest) {
    const both=(condition,arg)=>Promise.all([host,guest].map(page=>wait(page,condition,arg)))
    const inBay=id=>{
      const {x,z,heading}=yard.home(id,true)
      const p=yard.position(id,true)
      return p && !p.active && p.x===x && p.z===z && p.heading===heading
    }
    async function join(career=false) {
      await host.locator(career?'#lan-host-career':'#lan-host').click()
      await host.locator('#salon').waitFor({state:'visible'})
      if(!career) {
        // A v35 client cannot participate in a lobby. Refuse it before play.
        const response=await new Promise((resolve,reject)=>{
          const socket=createConnection({host:'127.0.0.1',port:47007})
          socket.setTimeout(3000,()=>socket.destroy(Error('Ancien protocole sans réponse')))
          socket.on('error',reject)
          socket.on('connect',()=>socket.write(JSON.stringify({
            kind:'hello',revision:35,playerId:'a356ab90-be23-4321-8000-772d951a0111'
          })+'\n'))
          let line=''
          socket.on('data',data=>{line+=data})
          socket.on('close',()=>resolve(line))
        })
        assert.equal(JSON.parse(response).kind,'version')
      }
      await joinGame(guest,host)
      await boardOperators(host,guest)
      await both(c=>careerMode===c && front.hidden,career)
    }
    async function leave() {
      await host.evaluate(()=>closeLanGame())
      await wait(guest,()=>!lanRole && !front.hidden)
    }
    async function order(item,type) {
      const seq=await guest.evaluate(([id,type])=>{
        const reply=yard.action(id,type)
        if(!reply.ok || !lanPendingOrder) throw Error(id+' / '+type+' · '+reply.text)
        return lanPendingOrder.id
      },[item,type])
      await wait(guest,()=>!lanPendingOrder)
      const reply=await host.evaluate(()=>lastReceipt)
      assert.equal(reply.id,seq)
      assert.ok(reply.ok,reply.text)
    }
    // Both exits and entries use X and the actual host's boarding rules.
    // Skip only the walk across the warehouse, to a checked free doorway.
    async function board(id,second=true,resumeOnFoot=false) {
      const page=second?guest:host
      await page.keyboard.press('x')
      await wait(page,()=>walking.active && !walking.state.seat)
      const door=await host.evaluate(([id,second])=>{
        const v=yard.position(id,second)
        if(!v || v.active) throw Error('Stationnement attendu pour '+id)
        const frame=rect(v.x,v.z,v.heading)
        const point=[-1.2,1.2].map(z=>offset(frame,-.055,z)).find(t=>passages.free(t.x,t.z,second))
        if(!point) throw Error('Accès à la cabine de '+id)
        const {x,z}=point
        Object.assign(second?walking.remote:walking.state,{x,z})
        update();sendLanState()
        return {x,z}
      },[id,second])
      await wait(page,t=>walking.state?.x===t.x && walking.state.z===t.z,door)
      if(resumeOnFoot) {
        await page.evaluate(()=>closeLanGame())
        await wait(host,()=>!lanPeer && !!lanParked?.pedestrian)
        assert.ok(await host.evaluate(t=>{
          const p=parseCareer(savedText)?.fleet.guest?.pedestrian
          return p?.x===t.x && p.z===t.z && t.z>south
        },door))
        await joinGame(page)
        await wait(page,t=>walking.state?.x===t.x && walking.state.z===t.z,door)
      }
      await page.keyboard.press('x')
      await both(([id,second])=>yard.current(second)===id && !walking.active && !walking.remote,[id,second])
      assert.equal(await page.evaluate(()=>readLanTruck().vehicle),id)
    }
    await join()
    await both(()=>yard.wire().parked.length===6 && !yard.motion().trailer?.attached)
    for(const id of ['elec','gerbeur','retract','diesel','pince','tracteur']) await both(inBay,id)
    await both(()=>{
      const {trailer}=depotPlan.slot('tracteur'),p=yard.motion().trailer
      return p?.x===trailer.x && p.z===trailer.z && p.heading===trailer.heading
    })
    assert.ok(await host.evaluate(()=>x===inlets[0].x+4 && !z && lanPeer.x===dockX-3 && lanPeer.z===3))
    // Block bay 02 and check that the spare space in the garage stays
    // accessible without replacing an existing operator or machine.
    await guest.evaluate(()=>closeLanGame())
    await wait(host,()=>!lanPeer)
    await host.evaluate(()=>{({x,z,heading}=depotPlan.slot('base',true));update()})
    await joinGame(guest)
    await both(()=>{
      const p=yard.position('base',true),b=depotPlan.slot('base',true)
      return p?.active && p.x===b.x && p.z===24.75 && p.heading===b.heading
    })
    await boardOperators(host,guest)
    // Let the guest accelerate on a clear approach to the garage. Both
    // machines should see second gear even before the truck starts moving.
    await host.evaluate(()=>{
      x=inlets[0].x+4;z=0;heading=Math.PI
      Object.assign(lanPeer,{x:-4.8,z:1,heading:Math.PI/2})
      update();sendLanState()
    })
    await wait(guest,()=>x===-4.8 && z===1 && driveGear===1)
    const selectGear=async(deltaY,value)=>{
      await guest.evaluate(deltaY=>viewport.dispatchEvent(new WheelEvent('wheel',{deltaY,bubbles:true,cancelable:true})),deltaY)
      await both(g=>lanRole==='host'?driveGear===1 && lanPeer.driveGear===g:driveGear===g && lanOther.driveGear===1,value)
    }
    await selectGear(-100,2)
    await guest.keyboard.down('z')
    try {
      await both(()=>{
        const t=lanRole==='host'?lanPeer:readLanTruck()
        return t.z>south+.5 && t.driveGear===2 && Math.abs(t.velocity*3.6-yard.spec('base').secondSpeed)<.01
      })
    }
    finally { await guest.keyboard.up('z') }
    await both(()=>lanRole==='host'?!lanPeer.velocity && !lanHeld.length:!velocity && z>south)
    await guest.keyboard.down('s')
    try {
      await wait(guest,()=>velocity<-.25 && leverGear()===-1 && driveGear===2)
      await wait(host,()=>lanPeer.velocity<-.25 && lanPeer.driveGear===2 && driveGear===1)
    } finally { await guest.keyboard.up('s') }
    await both(()=>lanRole==='host'?!lanPeer.velocity && !lanHeld.length:!velocity && leverGear()===2)
    await selectGear(100,1)
    console.log('Rapport invité indépendant, vitesse de pointe en 2 et recul avec S sur les deux postes OK')
    await host.evaluate(()=>{
      const {x,z,heading}=depotPlan.slot('base',true)
      Object.assign(lanPeer,{x,z,heading})
      update();sendLanState()
    })
    await wait(guest,()=>z===depotPlan.slot('base',true).z)
    console.log('Garage sud partagé, six places équipées, arrivée de secours et passage du seuil OK')
    await selectGear(-100,2)
    await order('retract','select')
    await board('retract')
    await both(()=>driveGear===1 && lanOther.driveGear===1)
    assert.ok(await host.evaluate(()=>!yard.action('retract','select').ok && lanPeer.vehicle==='retract'))
    await guest.evaluate(()=>{
      window.mastPackets=[]
      const apply=applyLanWorld
      applyLanWorld=s=>{
        if(s.yardMotion) mastPackets.push([s.yardMotion.reach,!!s.yard])
        apply(s)
      }
    })
    await guest.keyboard.press('m')
    await both(()=>yard.motion().reach===1)
    await guest.keyboard.press('m')
    await both(()=>yard.motion().reach===0)
    assert.ok(await guest.evaluate(()=>mastPackets.some(([v,full])=>v>0 && v<1 && !full)))
    assert.ok(await host.evaluate(()=>{
      sendLanState()
      return !!lastWorld.base && !lastWorld.yard && !lastWorld.yardMotion
    }))
    await order('tracteur','select')
    await board('tracteur')
    await guest.keyboard.press('Space')
    await both(()=>yard.motion().trailer?.attached)
    const at=await host.evaluate(()=>yard.motion().trailer)
    await guest.keyboard.down('z')
    try {
      await both(t=>{
        const p=yard.motion().trailer
        return p?.attached && Math.hypot(p.x-t.x,p.z-t.z)>.15
      },at)
    } finally { await guest.keyboard.up('z') }
    await wait(host,()=>!lanPeer.velocity && !lanHeld.length)
    await guest.keyboard.press('Space')
    await both(()=>yard.motion().trailer?.attached===false)
    assert.deepEqual(await guest.evaluate(()=>yard.motion().trailer),await host.evaluate(()=>yard.motion().trailer))
    console.log('Parc libre partagé, attribution exclusive, mât rétractable et remorque synchronisés OK')
    await order('gerbeur','select')
    await board('gerbeur')
    await guest.keyboard.press('ArrowUp')
    await wait(host,()=>lanPeer.base===tiers[1])
    await guest.keyboard.press('ArrowUp')
    await wait(guest,()=>fork.base===tiers[1] && lift===tiers[1])
    await guest.keyboard.press('ArrowDown')
    await wait(guest,()=>!lift && !liftSpeed)
    await order('pince','select')
    await board('pince')
    await guest.keyboard.press('Space')
    await both(()=>yard.motion().clamp===1)
    await guest.keyboard.press('Space')
    await both(()=>yard.motion().clamp===0)
    await wait(guest,()=>!lift && !liftSpeed)
    await order('diesel','select')
    await board('diesel')
    await host.evaluate(()=>{lanPeer.energy=34;sendLanState()})
    await wait(guest,()=>shift.energy===34)
    await order('diesel','service')
    await wait(guest,()=>shift.energy===100 && yard.cost('diesel')===0)
    console.log('Gerbeur limité au premier étage, pinces et plein du diesel par l’invité OK')
    // L'invité fait lui-même le plein. Les clics suivent le canal normal
    // et l'hôte vérifie la portée, la durée et le véhicule destinataire.
    await host.evaluate(()=>{
      trialBattery=charger.visible=true
      shift.energy=67
      Object.assign(lanPeer,{x:chargeX-.55,z:chargeZ,heading:Math.PI/2,velocity:0,omega:0,energy:32})
      paintLanTruck(lanPeer)
      update();sendLanState()
    })
    await wait(guest,()=>trialBattery && shift.energy===32 && yard.current()==='diesel')
    await guest.keyboard.press('x')
    await wait(host,()=>walking.remote && !walking.remote.seat)
    async function usePump(tank) {
      const point=await host.evaluate(tank=>{
        const p=tank?{x:lanPeer.x+1.5,z:lanPeer.z+recharge.port(true).x}:{x:sideWall-1.42,z:fuelZ-.55}
        if(!passages.free(p.x,p.z,true)) throw Error('Accès à la pompe')
        Object.assign(walking.remote,p,{tool:'hands'})
        update();sendLanState()
        return p
      },tank)
      await wait(guest,p=>walking.state?.x===p.x && walking.state.z===p.z && !walking.state.seat,point)
      await guest.evaluate(()=>
        viewport.dispatchEvent(new MouseEvent('mousedown',{button:2,bubbles:true,cancelable:true})))
    }
    await usePump(false)
    await both(()=>recharge.fueling(true) && !recharge.held(false))
    await usePump(true)
    await both(()=>recharge.fuelStatus().state==='filling')
    await both(()=>yard.position('diesel',true).energy===100 && recharge.fuelStatus().state==='held')
    await usePump(false)
    await both(()=>!recharge.held(true))
    assert.ok(await host.evaluate(()=>lanPeer.energy===100 && shift.energy===67))
    console.log('Pistolet, débit, plein du seul D50 et raccrochage synchronisés OK')
    await leave()
    await classicCalendar(host)
    await join(true)
    await host.evaluate(()=>{
      shift.energy=67
      lanPeer.energy=48
      sendLanState()
    })
    await both(()=>yard.current(false)==='elec' && yard.current(true)==='elec' &&
      !yard.owned('base') && statement(shift.day).cash===200 &&
      yard.position('elec',false).energy===67 && yard.position('elec',true).energy===48)
    // An out-of-order purchase request must also be rejected by the host.
    await guest.evaluate(()=>requestLanOrder({action:'vehicle',item:'diesel',type:'buy'}))
    await wait(guest,()=>!lanPendingOrder)
    assert.ok(await host.evaluate(()=>!lastReceipt.ok && statement(shift.day).cash===200))
    // Supply and ship two days of real orders to pay for the first four upgrades.
    // The test only skips travel to avoid depending on rendering speed.
    async function serve(day) {
      await host.evaluate(()=>{
        const needs=Array(products.length).fill(0)
        for(const [,index,qty] of calls[shift.day-1]) needs[index]+=qty
        if(!buySupplies(needs)) throw Error('Achat du lot de J'+shift.day)
        advanceClock(transit)
        for(let i=0;i<20 && inlets.some(d=>d.load);i++) {
          unload(5)
          for(const [index,p] of stockItems().entries()) {
            const bay=bays[index]
            Object.assign(p,{bay,x:bay.x,z:bay.z})
          }
          replenish()
        }
        for(const [minute] of calls[shift.day-1]) {
          advanceClock(minute*minuteMs-shift.elapsed)
          for(const p of stockItems().filter(p=>p.bill.dock)) {
            const dock=exits.find(d=>d.id===p.bill.dock)
            Object.assign(p,{x:dock.x,z:dock.z,tier:0,bay:null})
            startShipment(dock,p)
            dispatch(12.4)
          }
        }
        notifyLanBusiness()
        sendLanState()
      })
      await both(day=>delivered===(day===1?5:11),day)
    }
    await serve(1)
    const budget=await host.evaluate(()=>statement(shift.day).cash-yard.spec('gerbeur').price)
    await guest.keyboard.press('p')
    await guest.locator('#fleet-list [data-vehicle="gerbeur"]').click()
    await guest.locator('#fleet-main').click()
    await guest.locator('#fleet-main').click()
    await wait(guest,()=>!lanPendingOrder && document.querySelector('#fleet-notice').dataset.state==='ok')
    await guest.keyboard.press('Escape')
    await both(b=>statement(shift.day).cash===b && yard.wire().purchases.length===1,budget)
    await both(inBay,'gerbeur')
    await guest.evaluate(()=>requestLanOrder({action:'vehicle',item:'gerbeur',type:'buy'}))
    await wait(guest,()=>!lanPendingOrder)
    assert.ok(await host.evaluate(b=>!lastReceipt.ok && statement(shift.day).cash===b,budget))
    await order('gerbeur','mission')
    await board('gerbeur',true,true)
    await both(()=>yard.wire().job?.id==='gerbeur' && yard.current(false)==='elec')
    assert.ok(await host.evaluate(()=>{
      saveCareer()
      const copy=parseCareer(savedText)
      if(!copy || copy.fleet.guest.vehicle!=='gerbeur' || copy.yard.active[1]!=='gerbeur' ||
         copy.fleet.guest.z!==depotPlan.slot('gerbeur').z) return false
      if(copy.fleet.guest.driveGear!==1 || [-1,0,3].some(g=>validLanTruck({...copy.fleet.guest,driveGear:g},pallets.length))) return false
      delete copy.fleet.guest.driveGear
      if(!validCareer(copy) || decodeLanTruck(copy.fleet.guest).driveGear!==1) return false
      if(validCareer({...copy,fleet:{...copy.fleet,guest:{...copy.fleet.guest,x:10,z:16}}})) return false
      copy.fleet.guest.vehicle='diesel'
      return !validCareer(copy)
    }))
    await guest.evaluate(()=>closeLanGame())
    await wait(host,()=>!lanPeer && yard.current(true)==='elec' && lanParked?.energy===48)
    assert.ok(await host.evaluate(()=>shift.energy===67 && !lanParked.pedestrian &&
      !!parseCareer(savedText) && yard.action('gerbeur','select').ok))
    await joinGame(guest)
    await wait(guest,()=>careerMode && !walking.active && shift.energy===48 && yard.current()==='elec')
    await board('gerbeur',false)
    await leave()
    await join(true)
    await both(b=>yard.current(false)==='gerbeur' && yard.current(true)==='elec' &&
      yard.wire().job?.id==='gerbeur' && statement(shift.day).cash===b,budget)
    await board('elec',false)
    assert.equal(await guest.evaluate(()=>shift.energy),48)
    console.log('Duo T18, gerbeur acheté par l’invité, reprise à pied, retour des batteries et transfert du défi OK')
    await host.evaluate(()=>advanceClock(closing-shift.elapsed))
    await confirmClosing(host,guest)
    await host.locator('#next-day').click()
    await clockTeam(host,guest)
    await both(()=>front.hidden && shift.day===2 && yard.current(true)==='elec')
    await serve(2)
    await order('base','buy')
    await both(inBay,'base')
    await both(()=>yard.position('base',false).z===depotPlan.slot('base',false).z)
    await board('base')
    await board('elec')
    await order('retract','buy')
    await order('diesel','buy')
    await order('diesel','select')
    await board('diesel')
    await host.evaluate(()=>{
      shift.energy=22
      lanPeer.energy=37
      advanceClock(closing-shift.elapsed)
    })
    await confirmClosing(host,guest)
    await host.locator('#next-day').click()
    await clockTeam(host,guest)
    await both(()=>front.hidden && shift.day===3 && yard.current(true)==='diesel' &&
      yard.position('elec').energy===100 && yard.position('base',true).energy===100)
    assert.equal(await guest.evaluate(()=>shift.energy),37)
    const original=sessions.get(guest).profile
    await leave()
    await shutdown(guest)
    guest=await open()
    await join(true)
    await both(()=>yard.current(true)==='elec' && (yard.wire().reserve.diesel??yard.position('diesel')?.energy)===37)
    await order('diesel','select')
    await board('diesel')
    assert.equal(await guest.evaluate(()=>shift.energy),37)
    await guest.evaluate(()=>closeLanGame())
    await wait(host,()=>!lanPeer && yard.current(true)==='elec')
    await shutdown(guest)
    guest=await open(original)
    await joinGame(guest)
    await boardOperators(host,guest)
    await both(()=>yard.current(false)==='elec' && yard.current(true)==='elec' && (yard.wire().reserve.diesel??yard.position('diesel')?.energy)===37)
    assert.equal(await guest.evaluate(()=>shift.energy),100)
    console.log('Nouvelle journée LAN, recharge électrique, gazole conservé, départ de l’hôte et nouveau partenaire OK')
    await checkExtensions(host,guest)
  }

  async function checkChargingStation(host,guest) {
    const profile=sessions.get(guest).profile
    const both=(condition,arg)=>Promise.all([host,guest].map(page=>wait(page,condition,arg)))
    const closeService=async()=>{
      await host.evaluate(()=>closeLanGame())
      await wait(guest,()=>!lanRole && !front.hidden)
    }
    const enterCareer=async()=>{
      await host.locator('#lan-host-career').click()
      await joinGame(guest,host)
      await wait(host,()=>careerMode && front.hidden && lanRole==='host')
      await boardOperators(host,guest)
      await both(()=>careerMode && shift.day===1)
    }
    await host.locator('#lan-host').click()
    await joinGame(guest,host)
    await host.keyboard.press('F2')
    await host.locator('#field-tab').click()
    await host.locator('[data-field="8"]').click()
    await host.locator('#job-start').click()
    await both(()=>floorWork.training?.n===8 && trialBattery && charger.visible &&
      !document.querySelector('#battery-meter') && dialEnergy().value.endsWith('%'))
    await closeService()
    await enterCareer()
    await host.evaluate(()=>{
      shift.energy=67
      Object.assign(lanPeer,{x:chargeX-.45,z:chargeZ-.5,heading:Math.PI/2,velocity:0,omega:0,energy:40})
      paintLanTruck(lanPeer)
      update();sendLanState()
    })
    await wait(guest,()=>!trialBattery && onCharger(x,z) && shift.energy===40 && !charging())
    await guest.keyboard.press('x')
    await wait(guest,()=>walking.active && !walking.state.seat)
    assert.equal(await host.evaluate(()=>lanPeer.energy),40,'Le stationnement seul ne recharge plus')
    // Let the host place the operator next to each socket. The guest still
    // requests every gesture through the usual right click and host checks.
    async function gesture(id,phase) {
      const position=await host.evaluate(id=>{
        const t=recharge.target(id,true)
        const point={x:t.x-.55*Math.cos(t.yaw),z:t.z-.55*Math.sin(t.yaw)}
        if(!passages.free(point.x,point.z,true)) throw Error('Accès à la prise : '+id)
        Object.assign(walking.remote,point)
        update();sendLanState()
        return point
      },id)
      await wait(guest,p=>walking.state?.x===p.x && walking.state.z===p.z,position)
      await guest.evaluate(()=>
        viewport.dispatchEvent(new MouseEvent('mousedown',{button:2,bubbles:true,cancelable:true})))
      await both(phase=>recharge.phase(true)===phase,phase)
    }
    await gesture('plug-take','held')
    await gesture('plug-connect','connected')
    await wait(guest,()=>charging() && shift.energy>42 && lanOther.energy===67)
    assert.ok(await host.evaluate(()=>!charging() && lanPeer.energy>42 && shift.energy===67))
    await gesture('plug-disconnect','held')
    await gesture('plug-return','free')
    await gesture('plug-take','held')
    await gesture('plug-connect','connected')
    await guest.evaluate(()=>closeLanGame())
    await wait(host,()=>!lanPeer && recharge.wire().state==='free' && !!lanParked?.pedestrian)
    const reserve=await host.evaluate(()=>lanParked.energy)
    await joinGame(guest)
    await wait(guest,n=>walking.active && shift.energy===n && recharge.wire().state==='free',reserve)
    console.log('Exercice F2, branchement manuel, batterie du second véhicule et libération à la déconnexion OK')
    await gesture('plug-take','held')
    await gesture('plug-connect','connected')
    await Promise.all([host,guest].map(page=>page.evaluate(()=>{
      window.arcs=0
      const play=effects.play
      effects.play=(kind,...args)=>{
        if(kind==='arc') window.arcs++
        return play(kind,...args)
      }
    })))
    await host.evaluate(()=>{
      Object.assign(walking.remote,passages.exit(true))
      update();sendLanState()
    })
    await wait(guest,()=>passages.canBoard(walking.state.x,walking.state.z,true))
    await guest.keyboard.press('x')
    await both(()=>!walking.active && !walking.remote)
    await guest.keyboard.down('z')
    try { await both(()=>recharge.phase(true)==='broken') }
    finally { await guest.keyboard.up('z') }
    await wait(host,()=>!lanPeer.velocity && !lanHeld.length)
    await both(()=>window.arcs===1)
    const remaining=await host.evaluate(()=>{
      fullFrame=0
      saveCareer();sendLanState()
      if(storageIssue || !parseCareer(savedText)) throw Error('Sauvegarde du câble arraché')
      if(JSON.stringify(lastWorld).includes(lanGuestId)) throw Error('Identifiant de profil transmis')
      if(!validLanWorld(lastWorld) || validLanWorld({...lastWorld,station:{state:'broken',guest:false,missing:true}}))
        throw Error('État incohérent de la fiche accepté')
      return lanPeer.energy
    })
    await closeService()
    await enterCareer()
    await wait(guest,n=>shift.energy===n && !charging() && recharge.phase(true)==='broken',remaining)
    await both(()=>window.arcs===1)
    await shutdown(guest)
    await wait(host,()=>!lanPeer)
    const visitor=await open()
    await joinGame(visitor)
    await wait(visitor,()=>recharge.wire().state==='broken' && recharge.wire().missing && !charging())
    await shutdown(visitor)
    await wait(host,()=>!lanPeer)
    guest=await open(profile)
    await joinGame(guest)
    await both(()=>recharge.wire().state==='broken' && !recharge.wire().missing)
    assert.equal(await guest.evaluate(()=>shift.energy),remaining)
    await host.evaluate(()=>advanceClock(closing-shift.elapsed))
    await both(()=>!front.hidden && shift.elapsed===closing && recharge.wire().state==='broken')
    await confirmClosing(host,guest)
    await host.locator('#next-day').click()
    await clockTeam(host,guest)
    await both(()=>front.hidden && shift.day===2 && recharge.wire().state==='free' && shift.energy===batteryCapacity())
    console.log('Câble arraché, reprise des profils, borne en panne jusqu’au lendemain et batteries à plein OK')
  }

  async function checkParcelState(host,guest) {
    await host.locator('#lan-host-career').click()
    await joinGame(guest,host)
    await wait(host,()=>careerMode && front.hidden && lanRole==='host')
    await wait(guest,()=>careerMode && shift.day===1,undefined,headless?60000:20000)
    await host.evaluate(()=>{
      advanceClock(95*minuteMs)
      if(!buySupplies([1,0,0,0,0,0,0])) throw Error('Achat Q001')
      advanceClock(transit);unload(5)
      update();sendLanState()
    })
    await wait(guest,()=>stockItems()[0]?.bill.dock==='E01')
    await guest.evaluate(()=>{openOrders();selectOrderTab('stock')})
    const meter=guest.locator('.stock-line .parcel-vitals')
    assert.equal(await meter.getAttribute('data-points'),'180')
    // Nothing moves. Only wear changes. This must send one stock row
    // without re-sending the order ledger or waiting for the next minute.
    const delta=await host.evaluate(()=>{
      const p=stockItems()[0]
      p.wear=parcelHealth.max(p)/2
      sendLanState()
      return [lastWorld.base>0,lastWorld.loads.length,lastWorld.loads[0]?.wear,!!lastWorld.market]
    })
    assert.deepEqual(delta,[true,1,90,false])
    await wait(guest,()=>document.querySelector('.stock-line .parcel-vitals')?.dataset.points==='90')
    assert.ok(await guest.evaluate(()=>parcelHealth.percent(stockItems()[0])===50))
    await guest.evaluate(()=>{closeOrders();closeLanGame()})
    await wait(host,()=>!lanPeer && parseCareer(savedText)?.pallets.some(p=>p.wear===90))
    await joinGame(guest)
    await wait(guest,()=>careerMode && stockItems()[0]?.wear===90)
    await host.evaluate(()=>{
      const p=stockItems()[0],d=exits[0]
      Object.assign(p,{x:d.x,z:d.z,a:0})
      startShipment(d,p)
      dispatch(closedAt+1)
      saveCareer();sendLanState()
    })
    await wait(guest,()=>outcomes.get(1)?.condition===50)
    const payment=()=>{
      const {cash,entries}=statement(1)
      const entry=entries.find(e=>e.category==='delivery')
      return [cash,entry.amount,entry.cut]
    }
    const result=await host.evaluate(payment)
    assert.ok(result[2]>0)
    assert.deepEqual(await guest.evaluate(payment),result)
    assert.ok(await host.evaluate(()=>parseCareer(savedText)?.outcomes[0]?.condition===50))
    console.log('État des colis en LAN, variation à l’arrêt, tablette, reconnexion et décote commune OK')
  }
  async function walkTogether(host,guest) {
    const both=[host,guest]
    for(const page of both) {
      const revision=await page.evaluate(()=>window.quaiLan.revision)
      if(process.env.Q_REV) assert.equal(revision,process.env.Q_REV)
    }
    const together=condition=>Promise.all(both.map(page=>wait(page,condition)))
    const atReception=()=>{
      const second=lanRole==='guest',id=careerMode?'elec':'base',bay=depotPlan.slot(id,second)
      return staffHall.near(walking.state) && staffHall.near(walking.remote) &&
        walking.state.first && Math.abs(walking.state.x-walking.remote.x)>.7 &&
        yard.current()===id && x===bay.x && z===bay.z && heading===bay.heading &&
        !yard.wire().parked.some(p=>p.id===id) && fittingRoom.available()
    }
    const arriving=()=>walking.active && !walking.state.seat && walking.remote && !walking.remote.seat
    const leave=async()=>{
      await host.evaluate(()=>closeLanGame())
      await wait(guest,()=>!lanRole && !front.hidden)
    }
    const join=async career=>{
      await host.locator(career?'#lan-host-career':'#lan-host').click()
      await joinGame(guest,host)
      // The first shared frame can still be compiling on a software GPU.
      await wait(guest,v=>careerMode===v,career,headless?60000:20000)
    }
    await join(false)
    await together(atReception)
    await boardOperators(host,guest)
    await guest.keyboard.down('z')
    await wait(host,()=>lanPeer.velocity>0)
    await guest.keyboard.press('x')
    await guest.keyboard.up('z')
    await wait(guest,()=>!walking.active && document.querySelector('#walk-notice').textContent.includes('Immobilisez'))
    await wait(host,()=>!lanPeer.velocity)
    // Sample actual display poses on both clients. Polling for a particular
    // value of seat can miss the whole gesture on a slow software renderer.
    await Promise.all(both.map(page=>page.evaluate(()=>{
      const prepare=walking.prepare,guest=lanRole==='guest',samples=[[],[]]
      walking.prepare=(aspect,body=walking.state)=>{
        prepare(aspect,body)
        const remote=guest?lanOther?.pedestrian:walking.remote
        const eye=walking.active?walking.camera:driver
        for(const [role,p] of [[guest,body],[!guest,remote]]) {
          if(!p || p.board || !(p.seat>0 && p.seat<1)) continue
          const actor=scene.children.find(m=>m.name==='Cariste 07' && m.userData.guest===role)
          const visible=new Set()
          actor?.traverseVisible(m=>{
            if(m.isMesh && eye.layers.test(m.layers) && m.material.visible) visible.add(m.name)
          })
          const whole=['casque','veste','bassin','cuisse-1','cuisse1','Main gauche','Main droite']
            .every(name=>visible.has(name))
          const local=role===guest
          samples[+role].push({seat:p.seat,side:p.side,whole,first:p.first && p.view===driverView,
            tools:local && !!operatorHands.view?.root.visible,
            distance:local?Math.hypot(eye.position.x-p.x,eye.position.z-p.z):null})
        }
      }
      window.endExitProbe=()=>{walking.prepare=prepare;return samples}
    })))
    await host.keyboard.press('x')
    await wait(guest,()=>walking.remote && !walking.active && !walking.remote.seat)
    await guest.keyboard.press('ArrowUp')
    await wait(host,()=>lanPeer.lift>.12 && !lift)
    await guest.keyboard.press('ArrowDown')
    await wait(host,()=>!lanPeer.lift)
    await guest.keyboard.press('x')
    await together(arriving)
    await together(()=>walking.state.first && walking.remote.first)
    const exits=await Promise.all(both.map(page=>page.evaluate(()=>{
      const samples=window.endExitProbe()
      delete window.endExitProbe
      walking.prepare(1.7)
      return {samples,fps:walking.camera.fov===68 && operatorHands.view.root.visible}
    })))
    for(const [i,{samples,fps}] of exits.entries()) {
      assert.ok(fps,'Retour en vue subjective au sol')
      for(const [role,poses] of samples.entries()) {
        const label='Descente du cariste '+role+' sur le poste '+i
        assert.ok(poses.length,label+' · aucune pose intermédiaire')
        assert.ok(poses.every(p=>p.whole && p.first && !p.tools && p.side===exits[0].samples[role][0].side),label)
        if(role===i) assert.ok(poses.some(p=>p.distance>.5),label+' · caméra de suivi')
      }
    }
    console.log('Descente des deux caristes en suivi, corps entiers et retour en vue subjective sur chaque poste OK')
    // Only the owning player confirms a local look. Let the usual LAN
    // heartbeat carry each change, including custom colours and the face.
    const hostLook=await host.evaluate(()=>{
      const look=uniforms.outfit(17)
      look.gloves=[8,0x054bb1,0xcca302]
      return uniforms.apply(look) && uniforms.pack(look)
    })
    assert.equal(hostLook.length,88)
    await wait(guest,code=>uniforms.pack(uniforms.current(false))===code,hostLook)
    assert.ok(await guest.evaluate(()=>uniforms.pack(uniforms.current(true))===uniforms.pack(uniforms.outfit(0,true))))
    const guestLook=await guest.evaluate(()=>{
      const look=uniforms.outfit(18,false,1)
      look.gloves=[18,0x704be5,1]
      look.scanner=[18,0x020304,0xfea117]
      look.face=[4,5,3]
      look.longHair=true
      look.hairColor=0x065fa4
      return uniforms.apply(look) && uniforms.pack(look)
    })
    assert.equal(guestLook.slice(88),'w#065fa4')
    const checkOutfits=()=>Promise.all(both.map(page=>wait(page,([a,b])=>
      uniforms.current(false).body===0 && uniforms.current(true).body===1 &&
      uniforms.current(true).longHair && uniforms.current(true).hairColor===0x065fa4 &&
      uniforms.pack(uniforms.current(false))===a && uniforms.pack(uniforms.current(true))===b &&
      localStorage.getItem('quai07.vestiaire.v1')===(lanRole==='guest'?b:a),[hostLook,guestLook])))
    await checkOutfits()
    for(const page of both) assert.ok(await page.evaluate(()=>{
      walking.prepare(1.7)
      const guest=lanRole==='guest',own=guest?createOperator.visitor:createOperator.uniform
      // Both players chose first person. Only the local head and world
      // hands leave that camera, and both avatars stay whole in mirrors.
      const actors=scene.children.filter(m=>m.name==='Cariste 07')
      if(actors.length!==2) throw Error(lanRole+' · Deux caristes attendus')
      for(const role of [false,true]) {
        const actor=actors.find(m=>m.userData.guest===role)
        const seen=new Set(),reflected=new Set()
        actor?.traverseVisible(m=>{
          if(!m.isMesh) return
          if(walking.camera.layers.test(m.layers)) seen.add(m.name)
          if(mirrors.every(({lens})=>lens.layers.test(m.layers))) reflected.add(m.name)
        })
        for(const part of ['veste','bassin','cuisse-1','cuisse1','casque','Main gauche','Main droite']) {
          const hidden=guest===role && (part==='casque' || part.startsWith('Main '))
          if(seen.has(part)===hidden || !reflected.has(part))
            throw Error(lanRole+' · Visibilité FPS et rétros du cariste '+(role?'invité':'hôte')+' · '+part)
        }
      }
      return createOperator.uniform.look===uniforms.current(false) &&
        createOperator.visitor.look===uniforms.current(true) &&
        createOperator.visitor.mitts.material.userData.hand==='fine' &&
        !createOperator.uniform.mitts.material.userData.hand &&
        operatorHands.view.root.visible && operatorHands.view.guest===guest &&
        operatorHands.view.root.getObjectByName('Main droite').material===own.mitts.material
    }))
    console.log('FPS LAN, corps local sans la tête, partenaire complet et masques des deux rétros OK')
    console.log('Vestiaire LAN, tenues indépendantes, cheveux longs sur mesure, seau, gants et mains nues vernies dans les deux vues OK')
    const poses=()=>[walking.state.x,walking.state.z,walking.remote.x,walking.remote.z]
    const parked=await host.evaluate(()=>[x,z,lanPeer.x,lanPeer.z])
    // Release locally, so the distance to the step does not depend on
    // Playwright's round trip to both software-rendered windows.
    await Promise.all(both.map(page=>page.evaluate(()=>{
      window.dispatchEvent(new KeyboardEvent('keydown',{key:'q'}))
      setTimeout(()=>window.dispatchEvent(new KeyboardEvent('keyup',{key:'q'})),235)
    })))
    await together(()=>walking.state.steps>.06 && walking.remote.steps>.06)
    await together(()=>!walking.state.speed && !walking.remote.speed)
    const local=await host.evaluate(poses)
    assert.deepEqual(await guest.evaluate(poses),[...local.slice(2),...local.slice(0,2)])
    const strides=()=>[walking.state.steps,walking.remote.steps]
    assert.deepEqual(await guest.evaluate(strides),(await host.evaluate(strides)).reverse())
    assert.deepEqual(await host.evaluate(()=>[x,z,lanPeer.x,lanPeer.z]),parked)
    // Sample the two synced outfits with a sustained run. Restore the gait
    // before the next frame, without moving either player or sending a pose.
    for(const page of both) {
      const heard=await page.evaluate(()=>{
        const pair=[walking.state,walking.remote],play=effects.play
        const saved=pair.map(({steps,speed})=>({steps,speed}))
        const channels=[]
        try {
          effects.play=()=>{}
          for(let i=0;i<120;i++) {
            for(const p of pair) {
              p.speed=3.1
              p.steps+=p.speed*.1/operatorStride(operatorRun(p.speed))
            }
            channels.length=0
            walking.sound(channels,.1)
          }
          return channels.filter(([,name,level])=>name.startsWith('pant') && level>0)
            .map(([key,name,,,point])=>[key,name,point===null?'local':point===walking.remote?'remote':'?'])
        } finally {
          effects.play=play
          pair.forEach((p,i)=>Object.assign(p,saved[i]))
          walking.sound([],0)
        }
      })
      const [own,peer]=page===host?['pant','pantF']:['pantF','pant']
      assert.deepEqual(heard,[[own+'0',own,'local'],[peer+'1',peer,'remote']])
    }
    console.log('Souffles homme et femme, voix locale et partenaire à distance sur chaque poste OK')
    await guest.keyboard.press('v')
    await guest.evaluate(()=>walking.look(.4,.1))
    const yaw=await guest.evaluate(()=>walking.state.yaw)
    await wait(host,a=>!walking.remote.first && walking.remote.yaw===a,yaw)
    await host.keyboard.press('x')
    await together(()=>lanRole==='host'?!walking.active && !!walking.remote:walking.active && !walking.remote)
    await guest.keyboard.press('x')
    await together(()=>!walking.active && !walking.remote)
    console.log('Marche simultanée, commandes séparées, regard et retour au volant OK')
    await Promise.all(both.map(page=>page.evaluate(()=>{
      window.cues=[]
      window.jackRolls=new Set()
      window.toolSounds=[]
      window.cries=[]
      const play=effects.play
      effects.play=(kind,...args)=>{
        if(kind.startsWith('jack')) cues.push([kind,args[0],args[1]?.x,args[1]?.z])
        if(kind==='scanOK' || kind==='filmSnap' || kind.startsWith('ratchet')) toolSounds.push(kind)
        if(kind==='pain') cries.push([args[0],args[1]?.x,args[1]?.z])
        return play(kind,...args)
      }
      // Remember the active loops, not the exact frame on which a packet arrives.
      const mix=effects.mix
      effects.mix=(channels=[])=>{
        for(const [key,name,level,rate] of channels)
          if(name==='jackRoll' && level>.001 && rate>0) jackRolls.add(key)
        return mix(channels)
      }
    })))
    // The left step of the parked forklift puts the player in the path of
    // the other truck's right tine. Neither client injects an impact event.
    for(const guestWalks of [true,false]) {
      const [pedestrian,driver]=guestWalks?[guest,host]:[host,guest]
      await host.evaluate(guestWalks=>{
        const parked={x:0,z:1.507,heading:0},approach={x:-5,z:0,heading:0}
        setLanTruck({...readLanTruck(),...(guestWalks?approach:parked)})
        Object.assign(lanPeer,guestWalks?parked:approach)
        paintLanTruck(lanPeer)
        update();sendLanState()
      },guestWalks)
      await wait(pedestrian,()=>x===0 && z===1.507)
      await pedestrian.keyboard.press('x')
      await wait(pedestrian,()=>walking.active && !walking.state.seat)
      if(!guestWalks) await pedestrian.keyboard.press('v')
      await pedestrian.evaluate(()=>walking.look(Math.PI/2-walking.state.yaw,0))
      await wait(driver,first=>walking.remote?.first===first && Math.sin(walking.remote.yaw)>.99,guestWalks)
      assert.ok(await pedestrian.evaluate(()=>!walking.state.fall && Math.abs(walking.state.z-.305)<.001))
      await driver.keyboard.down('z')
      try {
        await wait(host,()=>(walking.state || walking.remote)?.fall)
      } finally {
        await driver.keyboard.up('z')
      }
      await together(()=>(walking.state || walking.remote)?.fall?.t>.2)
      const fall=()=>{
        const {force,side}=(walking.state || walking.remote).fall
        return [force,side]
      }
      assert.deepEqual(await driver.evaluate(fall),await pedestrian.evaluate(fall))
      assert.ok(await pedestrian.evaluate(first=>{
        walking.prepare(1.7)
        return walking.state.first===first && walking.camera.fov===65
      },guestWalks))
      await together(()=>(walking.state || walking.remote)?.fall?.t>3)
      await together(()=>!!(walking.state || walking.remote) && !(walking.state || walking.remote).fall)
      await wait(driver,()=>!velocity && !!walking.remote)
      const sounds=await host.evaluate(()=>cries)
      assert.equal(sounds.length,guestWalks?1:2)
      assert.ok(sounds.at(-1).every(Number.isFinite) && sounds.at(-1)[0]>0)
      assert.deepEqual(await guest.evaluate(()=>cries),sounds)
      assert.ok(await pedestrian.evaluate(first=>{
        walking.prepare(1.7)
        return walking.state.first===first && walking.camera.fov===(first?68:58)
      },guestWalks))
      const steps=await pedestrian.evaluate(()=>walking.state.steps)
      await pedestrian.keyboard.down('s')
      await wait(driver,n=>walking.remote.steps>n,steps)
      await pedestrian.keyboard.up('s')
      await together(()=>!(walking.state || walking.remote).speed)
      // Put the recovered pedestrian at their own step for the return trip.
      await host.evaluate(guestWalks=>{
        Object.assign(guestWalks?walking.remote:walking.state,passages.exit(guestWalks))
        update();sendLanState()
      },guestWalks)
      await wait(pedestrian,()=>passages.canBoard(walking.state.x,walking.state.z,lanRole==='guest'))
      await pedestrian.keyboard.press('x')
      await together(()=>!walking.active && !walking.remote)
    }
    console.log('Chocs réciproques sur piéton, cri unique, relevage, caméras et reprise de la marche OK')
    await host.keyboard.press('F2')
    await host.locator('#field-tab').click()
    await host.locator('[data-field="0"]').click()
    await host.locator('#job-start').click()
    await together(()=>floorWork.training?.n===0 && activeEvent('outage'))
    // Resetting the exercise respawns the peer without a new connection.
    await checkOutfits()
    await guest.keyboard.press('x')
    await together(arriving)
    // Both clients use real keyboard commands. Bring the guest to the
    // opposite side of the training pallet without driving across the hall.
    await host.evaluate(()=>{
      Object.assign(walking.remote,{x:-1.7,z:6.1,yaw:Math.PI,face:Math.PI})
      update();sendLanState()
    })
    await wait(guest,()=>walking.state.x===-1.7)
    const scroll=(page,deltaY)=>page.evaluate(deltaY=>
      window.dispatchEvent(new WheelEvent('wheel',{deltaY,cancelable:true})),deltaY)
    const use=page=>page.evaluate(()=>
      viewport.dispatchEvent(new MouseEvent('mousedown',{button:2,bubbles:true,cancelable:true})))
    await scroll(guest,100)
    await together(()=>floorWork.pose(true)?.tool==='scanner')
    await use(guest)
    await together(()=>floorWork.training.done.includes('scan'))
    await wait(guest,()=>!document.querySelector('#field-report').hidden)
    await together(()=>toolSounds.join()==='scanOK')
    assert.equal(await guest.evaluate(()=>floorWork.pose(true).reader.result.ref),'L001')
    assert.equal(await host.evaluate(()=>floorWork.pose(true).reader),undefined)
    assert.ok(await host.locator('#field-report').isHidden())
    await use(host)
    await together(()=>floorWork.training.done.includes('inspect'))
    await scroll(guest,-100)
    await together(()=>!floorWork.pose(true))
    await use(guest)
    await together(()=>controlDesk.save()?.[0][2]===1)
    await host.evaluate(()=>{
      Object.assign(walking.remote,{x:-6,z:5})
      update();sendLanState()
    })
    await scroll(host,100)
    await together(()=>floorWork.pose(false)?.tool==='film')
    await use(host)
    await together(()=>floorWork.motion(false)?.progress===0)
    const lap=()=>host.evaluate(()=>{
      const p=walking.state,q=pallets[0]
      for(const [u,v] of [[-1.92,-1.15],[-1.92,1.15],[1.14,1.15],[1.14,-1.15],[-.03,-1.15]]) {
        keys.add('walk:z')
        for(let i=0;i<380;i++) {
          const dx=q.x+u-p.x,dz=q.z+v-p.z
          if(Math.hypot(dx,dz)<.016) break
          p.yaw=Math.atan2(dz,dx)
          simulate(physicsStep)
        }
        keys.clear()
      }
      update();sendLanState()
    })
    await lap()
    await together(()=>Math.abs(floorWork.motion(false)?.progress-.5)<.01 && controlDesk.save()?.[0][2]===1)
    await lap()
    await together(()=>controlDesk.save()?.[0][2]===3)
    await together(()=>toolSounds.join()==='scanOK,scanOK,ratchet0,ratchet1,ratchet2,ratchet3,filmSnap')
    await host.evaluate(()=>{
      Object.assign(walking.remote,{x:-5,z:6.1,yaw:0,face:0})
      update();sendLanState()
    })
    await wait(guest,()=>walking.state.x===-5)
    await guest.evaluate(()=>{walking.state.yaw=0})
    await scroll(guest,-100)
    await together(()=>floorWork.pose(true)?.tool==='jack')
    const hostGag=['jackEffort','jackPuff'],guestGag=['jackEffortF','jackPuffF'],expected=[]
    async function checkJackSounds(...names) {
      expected.push(...names)
      const [local,remote]=await Promise.all(both.map(page=>page.evaluate(()=>cues)))
      assert.deepEqual(local.map(([name])=>name),expected)
      assert.ok(local.every(([,level,x,z])=>level>0 && level<=1 && Number.isFinite(x) && Number.isFinite(z)))
      assert.deepEqual(remote,local)
    }
    await guest.keyboard.press('e')
    await together(()=>jack.held(true))
    await checkJackSounds(...guestGag,'jackLand')
    // The host can deploy a second unit without taking the guest's.
    await host.evaluate(()=>Object.assign(walking.state,{x:2,z:5,yaw:0,face:0}))
    await scroll(host,100)
    await host.keyboard.press('e')
    await together(()=>jack.held(false) && jack.held(true))
    await checkJackSounds(...hostGag,'jackLand')
    await guest.keyboard.press('Space')
    await together(()=>jack.carries(pallets[0]))
    await checkJackSounds('jackPump0','jackPump1','jackPump2')
    await guest.keyboard.down('z')
    try { await together(()=>pallets[0].x>-1.5) }
    finally { await guest.keyboard.up('z') }
    await together(()=>!jack.actions(lanRole==='host'?walking.remote:walking.state,true)[0].disabled)
    await together(()=>jackRolls.has('jackRoll1') && !jackRolls.has('jackRoll0'))
    await guest.keyboard.press('Space')
    await together(()=>floorWork.training.done.includes('jack-drop') && !jack.carries(pallets[0]))
    await checkJackSounds('jackValve')
    await guest.keyboard.press('e')
    await together(()=>!jack.held(true) && jack.held(false))
    await checkJackSounds(...guestGag)
    await host.keyboard.down('z')
    try { await together(()=>jack.state(false).x>2.65) }
    finally { await host.keyboard.up('z') }
    await together(()=>jackRolls.has('jackRoll0') && !jack.actions(lanRole==='host'?walking.state:walking.remote,false)[1].disabled)
    await host.keyboard.press('e')
    await together(()=>!jack.save())
    await checkJackSounds(...hostGag)
    console.log('F2, outils au clic droit, relevé privé et deux tours de film OK')
    console.log('Deux transpalettes, gags homme et femme à la sortie et au rangement, pose au sol, pompes, soupape et roulements synchronisés OK')
    await leave()
    await join(true)
    await together(atReception)
    await together(arriving)
    await guest.keyboard.press('Tab')
    await wait(guest,()=>tablet.open && !keys.size)
    await guest.keyboard.press('Tab')
    const saved=await host.evaluate(poses)
    await guest.evaluate(()=>closeLanGame())
    await wait(host,()=>!lanPeer && !walking.remote && walking.active && !!lanParked?.pedestrian)
    await joinGame(guest)
    await together(arriving)
    await checkOutfits()
    assert.deepEqual(await host.evaluate(poses),saved)
    await leave()
    await join(true)
    await together(arriving)
    await checkOutfits()
    assert.deepEqual(await host.evaluate(poses),saved)
    assert.ok(await host.evaluate(()=>!storageIssue && !!parseCareer(savedText)?.fleet?.guest?.pedestrian))
    console.log('Carrière LAN à pied, tablette, déconnexion, reconnexion et réouverture de la sauvegarde OK')
  }
  try {
    let host = await open()
    let guest = await open()
    if(careerSteps) {
      await checkCareerSteps(host,guest)
      assert.deepEqual(errors,[])
      return
    }
    if(outsideYard) {
      await checkOutsideYard(host,guest)
      assert.deepEqual(errors,[])
      return
    }
    if(vehiclePool) {
      await checkVehiclePool(host,guest)
      assert.deepEqual(errors,[])
      return
    }
    if(chargingStation) {
      await checkChargingStation(host,guest)
      assert.deepEqual(errors,[])
      return
    }
    if(parcelState) {
      await checkParcelState(host,guest)
      assert.deepEqual(errors,[])
      return
    }
    if(onFoot) {
      await walkTogether(host,guest)
      assert.deepEqual(errors,[])
      return
    }
    if(cadence) {
      await measureDriving(host,guest)
      assert.deepEqual(errors,[])
      return
    }
    await guest.locator('#lan-ip').fill('8.8.8.8')
    await guest.locator('#lan-join').click()
    await wait(guest,()=>lanFeedback.textContent.includes('Saisissez l’adresse IPv4 locale'))
    await host.locator('#lan-host').click()
    await host.locator('#salon').waitFor({state:'visible'})
    assert.ok(await host.locator('#salon-start').isDisabled())
    assert.ok(await host.evaluate(()=>!lanRole && !lanPeer))
    await joinGame(guest,host)
    await boardOperators(host,guest)
    assert.ok(await host.evaluate(() => !!lanPeer && !!lanModel && front.hidden))
    for(const page of [host,guest]) assert.ok(await page.evaluate(()=>wide===driverView && driving()))
    await guest.keyboard.press('v')
    await guest.keyboard.press('v')
    assert.equal(await guest.evaluate(()=>wide),1)
    assert.ok(await host.evaluate(()=>wide===driverView && driving()))
    await guest.keyboard.press('v')
    assert.ok(await guest.evaluate(()=>wide===driverView && driving()))
    console.log('Connexion des deux instances OK')
    await choosePaint(host,hostPaint)
    await choosePaint(guest,guestPaint)
    await host.locator('#graphics-profile').selectOption('eco',{force:true})
    assert.ok(await host.evaluate(()=>film.profile==='eco' && !film.fx.dust && film.samples===0))
    assert.ok(await guest.evaluate(()=>film.profile==='ultra' && film.fx.dust && film.fx.ao==='gtao'))
    await host.locator('#graphics-profile').selectOption('ultra',{force:true})
    // Both cabs obey the local graphics preset. Peers still share their paint.
    await host.evaluate(()=>{ document.querySelector('input[value=classic]').click(); draw() })
    assert.ok(await host.evaluate(()=>!graphics.detailed && !lanModel.paintSurfaces[0].normalMap))
    assert.ok(await guest.evaluate(()=>graphics.detailed && lanModel.paintSurfaces[0].isMeshStandardMaterial))
    await Promise.all([verifyPaint(host,hostPaint,guestPaint),verifyPaint(guest,guestPaint,hostPaint)])
    await host.evaluate(()=>{ detailOption.click(); draw() })
    assert.ok(await host.evaluate(()=>graphics.detailed && lanModel.paintSurfaces[0].isMeshStandardMaterial))
    await verifyPaint(host,hostPaint,guestPaint)
    await openPaint(guest)
    await guest.locator('#truck-paint-reset').click()
    const guestDefaults=await guest.evaluate(()=>guestTruckPaint)
    assert.deepEqual(await guest.locator('#truck-paint input').evaluateAll(inputs=>inputs.map(input=>input.value)),guestDefaults)
    await verifyPaint(host,hostPaint,guestDefaults)
    await guest.keyboard.press('Escape')
    await guest.keyboard.press('Escape')
    await choosePaint(guest,guestPaint)
    console.log('Couleurs propres à chaque chariot, synchronisation et réinitialisation OK')
    assert.equal(await host.evaluate(() => localStorage.getItem(saveKey)), null)
    assert.equal(await guest.evaluate(() => localStorage.getItem(saveKey)), null)
    // Les trois invités et le refus du cinquième sont couverts par transport4.cjs.
    // Use real input packets in both directions. The pilot on top can
    // run the wheels and mast without driving off the other vehicle.
    for (const swap of [false,true]) {
      const [carrier,rider]=swap?[guest,host]:[host,guest]
      await host.evaluate(swap=>{
        const a={x:0,z:0,heading:0},b={x:1.98,z:.05,heading:Math.PI/2}
        window.parkedPair=[readLanTruck(),{...lanPeer}]
        setLanTruck({...readLanTruck(),...(swap?b:a)})
        Object.assign(lanPeer,swap?a:b)
        paintLanTruck(lanPeer)
        update()
        sendLanState()
      },swap)
      await wait(rider,()=>x===1.98)
      await carrier.keyboard.press('Space')
      await wait(rider,()=>truckPose?.phase==='carried' && truck.position.y>.18)
      await wait(carrier,()=>carryingTruck && lanModel.truck.position.y>.18)
      const spin=await rider.evaluate(()=>tyres[0].rim.rotation.z)
      await rider.keyboard.down('z')
      await rider.keyboard.down('q')
      await rider.keyboard.press('ArrowUp')
      await wait(rider,prev=>velocity>.2 && steeringInput<-.3 && lift>.2 && tyres[0].rim.rotation.z!==prev,spin)
      await wait(carrier,()=>lanOther.steeringInput<-.3 && lanOther.lift>.15)
      assert.ok(await rider.evaluate(()=>Math.abs(x-1.98)<.01 && Math.abs(z-.05)<.01 && heading===Math.PI/2))
      await rider.keyboard.up('q')
      await rider.keyboard.up('z')
      await rider.keyboard.press('ArrowDown')
      await wait(rider,()=>lift===0 && !steeringInput && !velocity)
      await carrier.keyboard.down('z')
      await wait(rider,()=>x>2.12 && truckPose?.phase==='carried')
      await carrier.keyboard.up('z')
      await wait(carrier,()=>velocity===0)
      await carrier.keyboard.press('Space')
      await wait(rider,()=>!truckPose && truck.position.y===0)
      await wait(carrier,()=>!carryingTruck && !lift)
      // Move the load to one tine, using the same two pilots. Check that
      // the orientation travels over TCP in both directions as well.
      await host.evaluate(swap=>{
        const a={x:0,z:0,heading:0},b={x:2.43,z:.57,heading:0}
        setLanTruck({...readLanTruck(),...(swap?b:a)})
        Object.assign(lanPeer,swap?a:b)
        paintLanTruck(lanPeer)
        update()
        sendLanState()
      },swap)
      await wait(rider,()=>x===2.43)
      await carrier.keyboard.press('Space')
      await carrier.keyboard.press('ArrowUp')
      await Promise.all([
        wait(rider,()=>truckPose?.phase==='fall' && Math.abs(truck.quaternion.x)>.15),
        wait(carrier,()=>lanOther.truckPose?.phase==='fall' && Math.abs(lanModel.truck.quaternion.x)>.15)
      ])
      await wait(rider,()=>truckPose?.phase==='right')
      await wait(rider,()=>!truckPose && truck.position.y===0 && Math.abs(truck.quaternion.x)<.001)
      await wait(carrier,()=>!lanOther.truckPose && !carryingTruck)
      await host.evaluate(()=>{
        setLanTruck(parkedPair[0])
        lanPeer=lanOther=parkedPair[1]
        paintLanTruck(lanPeer)
        update()
        sendLanState()
      })
    }
    console.log('Portage réciproque, roues et fourches en l’air, dépose, chute et redressement synchronisés OK')
    const hostX = await host.evaluate(() => x)
    const guestX = await guest.evaluate(() => x)
    await Promise.all([host,guest].map(page=>page.evaluate(() => {
      const mix=effects.mix
      effects.mix=(channels=[])=>{
        window.tractionChannels=channels.filter(([,type,level])=>['engine','rolling'].includes(type) && level>0)
        mix(channels)
      }
    })))
    const hearsTraction=key=>{
      const row=window.tractionChannels?.find(([id])=>id===key)
      const rolling=window.tractionChannels?.find(([id])=>id===key+'-rolling')
      const source=key==='engine'?null:lanOther
      return row?.[3]>.92 && row[4]===source && rolling?.[3]>.70 && rolling[4]===source
    }
    await guest.keyboard.down('z')
    await wait(guest, start => x > start + .12, guestX)
    await Promise.all([wait(guest,hearsTraction,'engine'),wait(host,hearsTraction,'peer-engine')])
    await guest.keyboard.up('z')
    assert.ok(await host.evaluate(start => lanPeer.x > start + .12, guestX))
    assert.equal(await host.evaluate(() => x), hostX)
    await host.keyboard.down('z')
    await Promise.all([wait(host,hearsTraction,'engine'),wait(guest,hearsTraction,'peer-engine')])
    await host.keyboard.up('z')
    console.log('Traction électrique locale et spatialisée sur les deux postes OK')

    // Both clients must see the same consignment ride up with the chassis
    // and stay on its original forks after setting the truck back down.
    await wait(host,()=>pallets.some(p=>p.active && p.bill && p.mass===940))
    for(const swap of [false,true]) {
      const [carrier,rider]=swap?[guest,host]:[host,guest]
      const ref=await host.evaluate(swap=>{
        const p=pallets.find(p=>p.active && p.bill && p.mass===940)
        const a={x:0,z:0,heading:0,velocity:0,omega:0},b={...a,x:1.98,z:.05,heading:Math.PI/2}
        Object.assign(p,{x:b.x,z:b.z+2,a:b.heading})
        setLanTruck({...readLanTruck(),...(swap?b:a)})
        Object.assign(lanPeer,swap?a:b)
        paintLanTruck(lanPeer)
        update()
        sendLanState()
        return p.bill.ref
      },swap)
      await wait(guest,swap=>x===(swap?0:1.98) && !cargo && !lanOther.cargo,swap)
      await rider.keyboard.press('Space')
      await wait(rider,ref=>cargo?.bill.ref===ref && lift===clearance,ref)
      await wait(carrier,ref=>lanOther.cargo?.bill.ref===ref && lanPhysics.hint(readLanTruck(),lanOther).includes('Espace'),ref)
      await carrier.keyboard.press('Space')
      await wait(rider,ref=>truckPose?.phase==='carried' && truckPose.y>.18 &&
        cargo?.bill.ref===ref && cargo.model.position.y>.29,ref)
      await wait(carrier,ref=>carryingTruck && lanOther.cargo?.bill.ref===ref && lanOther.cargo.model.position.y>.29,ref)
      await carrier.keyboard.down('Shift')
      await carrier.keyboard.down('z')
      await wait(rider,()=>x>2.42 && truckPose?.phase==='carried')
      await carrier.keyboard.up('z')
      await carrier.keyboard.up('Shift')
      await wait(carrier,()=>velocity===0)
      await rider.keyboard.press('ArrowUp')
      await wait(carrier,ref=>lanOther.cargo?.bill.ref===ref && lanOther.cargo.model.position.y>tiers[1]+.2,ref)
      await rider.keyboard.press('ArrowDown')
      await wait(rider,()=>lift===clearance && !!truckPose)
      await carrier.keyboard.press('Space')
      await wait(carrier,ref=>!carryingTruck && !lift && lanOther.cargo?.bill.ref===ref,ref)
      await wait(rider,ref=>!truckPose && cargo?.bill.ref===ref && !cargo.damage && !cargo.loose,ref)
      await rider.keyboard.press('Space')
      await wait(host,()=>!cargo && !lanPeer.cargo && !lift && !lanPeer.lift)
    }
    console.log('Chariot chargé de 940 kg, trajet, levée du colis et dépose dans les deux sens OK')

    // Arrange a routine pickup and then verify the controls and physics
    // through the real LAN connection in both Electron processes.
    await wait(host, () => pallets.some(p => p.active && p.bill))
    const pallet = await host.evaluate(() => {
      const p = pallets.find(p => p.active && p.bill)
      x = 0
      z = 2
      heading=Math.PI
      Object.assign(lanPeer,{x:p.x+2,z:p.z,heading:Math.PI,velocity:0,omega:0})
      return p.id
    })
    await guest.keyboard.press('Space')
    await wait(host, id => lanPeer.cargo?.id === id && cargo === null, pallet)
    await wait(guest, id => cargo?.id === id, pallet)
    await wait(host,()=>lanModel?.beam.intensity>0 && lanModel.halo.visible)
    const rotation=await host.evaluate(()=>lanModel.beacon.rotation.y)
    await wait(host,previous=>lanModel.beacon.rotation.y!==previous && lanModel.halo.visible,rotation)
    console.log('Manœuvre et palette partagée OK')

    await host.evaluate(() => {
      const p = lanPeer.cargo
      const dock = exits.find(d => d.id === p.bill.dock)
      Object.assign(lanPeer,{x:dock.x-p.v,z:dock.z+p.u,heading:-Math.PI/2,velocity:0,omega:0})
      Object.assign(p,{x:dock.x,z:dock.z,a:lanPeer.heading+p.angle})
    })
    await guest.keyboard.press('Space')
    await wait(host, () => exits.some(d => d.load) && !lanPeer.cargo)
    await wait(guest, () => exits.some(d => d.load) && !cargo)
    const dockZ=await guest.evaluate(()=>z)
    await guest.keyboard.down('s')
    await wait(guest, start=>z>start+2.6, dockZ)
    await guest.keyboard.up('s')
    const trip = await host.evaluate(() => {
      // The client has physically cleared the belt. Finish the animation
      // without waiting for several seconds of graphics in a software VM.
      const dock=exits.find(d=>d.load)
      if(!dock) return {delivered}
      dispatch(12.4)
      sendLanState()
      return {delivered,time:dock.time,guestZ:lanPeer.z,hostZ:z}
    })
    assert.equal(trip.delivered, 1, JSON.stringify(trip))
    await wait(guest, () => delivered === 1)
    assert.ok(await host.evaluate(()=>!lanModel.beam.intensity && !lanModel.halo.visible))
    console.log('Expédition et compteur partagé OK')

    await guest.keyboard.press('Escape')
    await guest.locator('#quit').click()
    await wait(host, () => !lanPeer && delivered === 1)
    await joinGame(guest)
    await wait(guest, () => delivered === 1)
    await host.keyboard.press('F1')
    await host.locator('[data-load="PD"]').click()
    await host.evaluate(()=>{
      unload(5)
      x=lanPeer.x=inlets[0].x+1.84
      update()
      sendLanState()
    })
    await wait(guest,()=>freight.trial?.sku==='PD' && pallets[0].active && !delivered)
    await guest.keyboard.press('Space')
    await wait(host,()=>lanPeer.carry && lanPeer.lift>.08)
    assert.ok(await host.evaluate(()=>!tandem.active && !cargo && !lanPeer.cargo))
    await host.keyboard.press('Space')
    await wait(host,()=>tandem.active && cargo && lift===fork.target)
    await wait(guest,()=>tandem.remote && lanOther.cargo===pallets[0] && !cargo)
    const start=await guest.evaluate(()=>x)
    await host.keyboard.down('s')
    await wait(guest,n=>x>n+.25,start)
    await host.keyboard.up('s')
    await guest.keyboard.press('Space')
    await wait(host,()=>!tandem.active && !cargo && !lift && !lanPeer.lift)
    await wait(guest,()=>!tandem.remote && !lanOther.cargo && !cargo && !lift)
    assert.ok(await guest.evaluate(()=>pallets[0].active && !broken && !delivered))
    console.log('F1 partagé, attente du partenaire, levage, trajet et dépose en tandem OK')
    await host.keyboard.press('F2')
    await host.locator('[data-job="5"]').click()
    await host.locator('#job-start').click()
    await wait(guest,()=>shift.exercise?.id===5 && pallets.filter(handling.taskLoad).length===3)
    await host.keyboard.press('e')
    await wait(guest,()=>shift.exercise.scans===1)
    for(const n of [1,2]) {
      await host.evaluate(n=>{
        const p=pallets[n]
        Object.assign(lanPeer,{x:p.x,z:p.z+3.8,heading:-Math.PI/2})
        paintLanTruck(lanPeer)
        sendLanState()
      },n)
      await wait(guest,n=>Math.abs(x-pallets[n].x)<.1,n)
      await guest.keyboard.press('e')
      await wait(host,n=>shift.exercise.scans===(2<<n)-1,n)
      await wait(guest,n=>!lanPendingOrder && shift.exercise.scans===(2<<n)-1,n)
    }
    await wait(guest,()=>shift.exercise.done && !pallets.some(handling.taskLoad))
    await host.keyboard.press('F2')
    await host.locator('[data-job="3"]').click()
    await host.locator('#job-start').click()
    await wait(guest,()=>shift.exercise?.id===3 && pallets[0].mass===540 && pallets[1].bill?.half)
    await host.evaluate(()=>{
      const {to}=handling.plan(shift.exercise)
      to.forEach(({x,z},i)=>Object.assign(pallets[i],{x,z,bay:null}))
      update()
      sendLanState()
    })
    await guest.keyboard.press('e')
    await wait(guest,()=>shift.exercise.packed && pallets[0].mass===1080 &&
      pallets[0].box.scale.y===1 && !pallets[1].bill)
    console.log('F2 partagé, inventaire à deux et palette reconstituée par l’invité OK')
    await host.keyboard.press('F2')
    await host.locator('[data-job="9"]').click()
    await host.locator('#job-start').click()
    await wait(guest,()=>shift.exercise?.id===9 && manualDock.vehicle.visible &&
      pallets[0].bill.s01==='RÉCEPTION' && pallets[2].bill.s01==='ARRÊT 1')
    await guest.keyboard.press('e')
    for(const page of [host,guest]) await wait(page,()=>semi.open())
    await host.evaluate(()=>{
      const {to}=handling.plan(shift.exercise)
      to.forEach(({x,z},i)=>Object.assign(pallets[i],{x,z}))
      // Only the guest's tine tips are still on the leveller.
      Object.assign(lanPeer,{x:sideWall-1.95,z:0,heading:0})
      paintLanTruck(lanPeer)
      update()
      sendLanState()
    })
    await wait(guest,()=>handling.progress(shift.exercise,readLanTruck()).count===3 && !semi.clear())
    await host.keyboard.press('e')
    assert.ok(await host.evaluate(()=>semi.open()))
    await guest.keyboard.down('s')
    await wait(host,()=>semi.clear())
    await guest.keyboard.up('s')
    await wait(host,()=>!lanPeer.velocity && handling.progress(shift.exercise,readLanTruck()).ready)
    await guest.keyboard.press('e')
    const closedE03=()=>!semi.active() && manualDock.site.visible && !manualDock.vehicle.visible &&
      manualDock.door.children.every(panel=>panel.visible) && manualDock.plate.rotation.x>1.5
    for(const page of [host,guest]) {
      await wait(page,()=>shift.exercise.done && !pallets.some(handling.taskLoad))
      await wait(page,closedE03)
    }
    console.log('E03 partagé, pont commandé par l’invité, lames sur le seuil et départ synchronisé OK')
    await host.keyboard.press('F2')
    await host.locator('[data-job="10"]').click()
    await host.locator('#job-start').click()
    await wait(guest,()=>semi.double(shift.exercise) && x<0 && z===semi.west.z &&
      westDock.vehicle.visible && pallets[3].bill?.semiDock==='E04')
    await guest.keyboard.press('e')
    for(const page of [host,guest]) await wait(page,()=>semi.open(semi.west) && !semi.open(semi.east))
    await host.keyboard.press('e')
    for(const page of [host,guest]) await wait(page,()=>semi.docks.every(semi.open))
    await host.evaluate(()=>{
      const {to}=handling.plan(shift.exercise)
      to.forEach(({x,z},i)=>Object.assign(pallets[i],{x,z}))
      Object.assign(lanPeer,{x:-19,z:semi.west.z,heading:Math.PI})
      paintLanTruck(lanPeer)
      update()
      sendLanState()
    })
    await wait(guest,()=>x< -18 && !semi.clear(semi.west))
    await host.keyboard.press('e')
    for(const page of [host,guest]) await wait(page,()=>!manualDock.vehicle.visible &&
      semi.open(semi.west) && !shift.exercise.done && pallets.filter(handling.taskLoad).length===2)
    await guest.keyboard.down('s')
    await wait(host,()=>semi.clear(semi.west))
    await guest.keyboard.up('s')
    await wait(host,()=>!lanPeer.velocity && handling.progress(shift.exercise,lanPeer).ready)
    await guest.keyboard.press('e')
    for(const page of [host,guest]) await wait(page,()=>shift.exercise.done && !semi.active() &&
      !pallets.some(handling.taskLoad) && manualDock.site.visible && westDock.site.visible &&
      westDock.door.children.every(panel=>panel.visible))
    console.log('Deux tournées LAN, départ E03 avec invité dans E04 puis départ E04 OK')
    await host.keyboard.press('Escape')
    await host.locator('#quit').click()
    await wait(guest,()=>lanFeedback.textContent.includes('connexion a été interrompue'))
    // The original fixtures rely on eleven pallets on day two and contracts on day five.
    await classicCalendar(host)
    await host.locator('#lan-host-career').click()
    await joinClassicFleet(host,guest)
    for(const page of [host,guest]) {
      assert.ok(await page.evaluate(()=>wide===driverView && driving()))
      assert.ok(await page.evaluate(()=>{
        const a=lanStatus.getBoundingClientRect(),b=ordersToggle.getBoundingClientRect()
        return a.width>0 && b.width>0 && a.bottom<=b.top
      }))
    }
    await host.evaluate(()=>{
      Object.assign(lanPeer,{x:chargeX-.45,z:chargeZ-.5,heading:Math.PI/2,velocity:0,omega:0,energy:40})
      recharge.restore({state:'connected',guest:true,x:lanPeer.x,z:lanPeer.z,heading:lanPeer.heading})
      update();sendLanState()
    })
    await wait(guest,()=>charging() && shift.energy>42 && shift.energy<80)
    await host.evaluate(()=>{
      recharge.disconnect(true)
      Object.assign(lanPeer,{x:4,z:3,heading:0,energy:100})
    })
    const baseline=await host.evaluate(()=>marketRevision)
    await host.waitForTimeout(820)
    assert.equal(await host.evaluate(()=>marketRevision),baseline)
    // Simulate a missed packet. The next heartbeat must fetch a complete baseline.
    await guest.evaluate(()=>{marketView=0})
    await wait(guest,prior=>marketView>prior,baseline)
    await guest.evaluate(()=>{
      window.receivedLots=[]
      const receive=applyLanBusiness
      applyLanBusiness=(market,time)=>{
        if(market.deltaFrom!==undefined) window.receivedLots.push(market.calendar.supply.lots.length)
        return receive(market,time)
      }
    })
    console.log('Recharge du second véhicule à l’arrêt, interface et journal au repos OK')
    await Promise.all([host,guest].map(page=>page.evaluate(()=>{
      openOrders()
      selectOrderTab('shop')
    })))
    // Both pilots spend 140 out of the same 200. Neither ordering of the TCP
    // request and local click may allow the second purchase.
    await Promise.all([
      host.evaluate(()=>{
        document.querySelector('#qty-FO').value=1
        document.querySelector('#qty-IN').value=2
        renderBasket()
        document.querySelector('#see-cart').click()
        checkout.click()
      }),
      guest.evaluate(()=>requestLanOrder({action:'supplies',qty:[1,0,2,0,0,0,0]}))
    ])
    await wait(guest,()=>!lanPendingOrder && statement(shift.day).cash===60)
    for(const page of [host,guest]) assert.ok(await page.evaluate(()=>
      shift.supply.lots.length===2 && shift.supply.lots.map(l=>l.qty).join()==='1,2' && statement(1).cash===60))
    console.log('Achats concurrents de 140 € sur 200 €, une seule commande encaissée OK')
    await host.evaluate(()=>selectOrderTab('orders'))
    await guest.evaluate(()=>{
      document.querySelector('#qty-PA').value=1
      document.querySelector('#qty-IM').value=1
      renderBasket()
      document.querySelector('#see-cart').click()
      checkout.click()
    })
    await wait(host,()=>shift.supply.lots.length===4 && statement(shift.day).cash===20 &&
      calendar.firstElementChild.textContent.includes('5 entrées prévues'))
    await wait(guest,()=>statement(shift.day).cash===20 && lanMarketNote.textContent.includes('Commande confirmée'))
    // Replay the last request and send a stale order. Both would fit the
    // remaining budget if the host did not check their identity and day.
    await guest.evaluate(()=>{
      const order={action:'supplies',qty:[1,0,0,0,0,0,0]}
      lanBridge.sendCommand({id:lanSeq,...order,day:shift.day})
      lanBridge.sendCommand({id:++lanSeq,...order,day:shift.day+1})
    })
    await wait(host,()=>lastReceipt?.text.includes('journée a changé'))
    assert.ok(await host.evaluate(()=>statement(shift.day).cash===20 &&
      parseCareer(savedText).shift.supply.lots.length===4 && shift.supply.lots.length===4))
    console.log('Rejeu et demande hors journée sans nouveau débit OK')
    assert.deepEqual(await guest.evaluate(()=>window.receivedLots.filter(Boolean)),[2,2])
    await guest.evaluate(()=>{
      selectOrderTab('stock')
      window.heardLanImpact=false
      const play=effects.play
      effects.play=(kind,...args)=>{
        if(kind==='metal') window.heardLanImpact=true
        return play(kind,...args)
      }
    })
    const pushed=await host.evaluate(()=>{
      closeOrders()
      x=0
      z=3
      heading=0
      velocity=3.6
      Object.assign(lanPeer,{x:2.32,z:3,heading:0,velocity:0,omega:0})
      simulate(physicsStep)
      return velocity>0 && velocity<3.6 && lanPeer.velocity>0 && lanPeer.x>2.32 &&
        Math.abs(velocity+lanPeer.velocity-3.55)<.001
    })
    assert.ok(pushed,'Le choc doit déplacer le second chariot et ralentir le premier')
    await wait(guest,()=>window.heardLanImpact)
    await host.evaluate(()=>{
      // Separate the trucks after the impact before saving the end of day.
      x=-2
      velocity=lanPeer.velocity=0
      advanceClock(nextEvent()-shift.elapsed)
      unload(5)
      notifyLanBusiness()
      sendLanState()
    })
    await wait(guest,()=>stockItems().length===2 && document.querySelectorAll('#stock-list .stock-line').length===2)
    console.log('Choc sonorisé, achats des deux joueurs, trésorerie et stock partagés OK')

    const closeCash=await host.evaluate(()=>{
      // J1 orders are assigned on receipt. Use the same storage check as
      // the truck, even if the first batch is also the last of the day.
      for(;;) {
        do {
          unload(5)
          for(const p of stockItems().filter(p=>!p.bay)) {
            const bay=bays.find(b=>!stockItems().some(q=>q.bay===b))
            Object.assign(p,{x:bay.x-.85,z:bay.z,tier:0,a:0})
            locateStock(p)
            if(!p.sorted) throw Error('Rangement non reconnu '+p.bill.ref)
          }
          replenish()
        } while(inlets.some(d=>d.load))
        for(const p of stockItems().filter(p=>p.bill.dock)) {
          const dock=exits.find(d=>d.id===p.bill.dock)
          Object.assign(p,{x:dock.x,z:dock.z,tier:0,bay:null})
          startShipment(dock,p)
          dispatch(12.4)
        }
        const next=nextEvent()
        if(next===closing) break
        advanceClock(next-shift.elapsed)
      }
      advanceClock(closing-shift.elapsed)
      return statement(shift.day).cash
    })
    assert.equal(closeCash,745)
    await wait(guest,()=>screenId==='complete' && !front.hidden && delivered===5)
    await confirmClosing(host,guest)
    assert.ok(await guest.locator('#next-day').isHidden())
    await host.locator('#shop').click()
    await host.locator('#buy-tires').click()
    await guest.evaluate(()=>openLanEquipment())
    await guest.locator('[data-upgrade="tires"][data-mode="review"]').click()
    for(const page of [host,guest]) {
      const forecast=await page.locator('.tomorrow:visible').innerText()
      assert.match(forecast,/11 palettes à acheter/)
      assert.match(forecast,/Il manque 95\s€/)
      assert.match(forecast,/Studio Rivage/)
    }
    await guest.locator('[data-upgrade="tires"][data-mode="confirm"]').click()
    await wait(host,()=>guestPurchases.has('tires') && !purchases.has('tires') && statement(shift.day).cash===245)
    await wait(guest,()=>partInventory('tires').has('tires') && multiplier('tires')===1.2 && statement(shift.day).cash===245)
    await wait(host,()=>!selection && !document.querySelector('#confirm-purchase') &&
      catalog.textContent.includes('245'))
    const firstUpgrade=await host.evaluate(()=>campaign.pace.marks.equipment)
    assert.ok(firstUpgrade.day===1 && firstUpgrade.duo>0 && firstUpgrade.ms>=firstUpgrade.duo)
    assert.deepEqual(await guest.evaluate(()=>campaign.pace.marks.equipment),firstUpgrade)
    await guest.evaluate(()=>selectOrderTab('campaign'))
    assert.match(await guest.locator('#campaign-tab [data-stage="equipment"]').innerText(),/J1 · 18:00/)
    console.log('Budget du lendemain, confirmation invalidée et premier investissement commun OK')
    assert.ok(await host.evaluate(()=>multiplier('tires')===1 && lanModel.parts.get(fittings.tires[0]).visible))
    assert.ok(await host.evaluate(()=>!installEquipment(equipment[0],false) && statement(shift.day).cash===245))
    assert.ok(await host.evaluate(()=>validCareer(captureCareer())))
    await host.locator('#next-day').click()
    await clockTeam(host,guest)
    await boardOperators(host,guest)
    await wait(guest,()=>shift.day===2 && front.hidden && lanOther && guestPurchases.has('tires'))
    await Promise.all([host,guest].map(page=>page.evaluate(()=>{
      openOrders()
      selectOrderTab('contracts')
    })))
    await guest.locator('[data-contract="0"][data-decision="sign"]').click()
    await wait(host,()=>shift.contracts.length===1 && shift.contracts[0].accepted)
    await wait(guest,()=>shift.contracts.length===1 && document.querySelector('#contracts').textContent.includes('Signé'))
    await guest.evaluate(()=>{selectOrderTab('orders');changeOrderDay(1)})
    assert.equal(await guest.evaluate(()=>orderDay),3)
    const tomorrow=await host.evaluate(()=>ordersOn(3))
    assert.ok(tomorrow.length && tomorrow.every(o=>o.day===3 && !o.arrival))
    assert.deepEqual(await guest.evaluate(()=>ordersOn(3)),tomorrow)
    const hostProfile=sessions.get(host).profile
    const guestProfile=sessions.get(guest).profile
    const hostId=await localIdentity(hostProfile)
    const guestId=await localIdentity(guestProfile)
    assert.notEqual(hostId,guestId)
    assert.ok(await host.evaluate(ids=>{
      const save=JSON.parse(localStorage.getItem(lanSaveKey))
      const market=JSON.stringify(businessSnapshot())
      return save.fleet.hostId===ids.host && save.fleet.guestId===ids.guest &&
        !market.includes(ids.host) && !market.includes(ids.guest)
    },{host:hostId,guest:guestId}))
    await host.evaluate(()=>{
      closeOrders()
      closeLanGame()
    })
    await wait(guest,()=>lanFeedback.textContent.includes('connexion a été interrompue'))
    await Promise.all([shutdown(host),shutdown(guest)])
    host=await open(hostProfile)
    guest=await open(guestProfile)
    await host.locator('#lan-host-career').click()
    await joinGame(guest,host)
    await wait(host,()=>shift.day===2 && careerMode && front.hidden)
    await wait(guest,()=>shift.contracts[0]?.accepted && guestPurchases.has('tires'))
    for(const page of [host,guest]) assert.deepEqual(await page.evaluate(()=>ordersOn(3)),tomorrow)
    console.log('Contrat et commandes du lendemain conservés après reconnexion OK')
    for(const page of [host,guest])
      assert.deepEqual(await page.evaluate(()=>campaign.pace.marks.equipment),firstUpgrade)
    for(const page of [host,guest]) assert.ok(await page.evaluate(()=>wide===driverView && driving()))
    await Promise.all([verifyPaint(host,hostPaint,guestPaint),verifyPaint(guest,guestPaint,hostPaint)])
    assert.equal(await localIdentity(hostProfile),hostId)
    assert.equal(await localIdentity(guestProfile),guestId)
    assert.equal(await host.evaluate(()=>localStorage.getItem(saveKey)),null)
    assert.equal(await guest.evaluate(()=>localStorage.getItem(lanSaveKey)),null)
    const sharedCash=await host.evaluate(()=>statement(shift.day).cash)

    await guest.evaluate(()=>closeLanGame())
    await wait(host,()=>!lanPeer)
    const visitor=await open()
    await joinGame(visitor)
    const visitorId=await localIdentity(sessions.get(visitor).profile)
    assert.notEqual(visitorId,guestId)
    assert.notEqual(visitorId,hostId)
    await wait(host,id=>lanGuestId===id,visitorId)
    await verifyPaint(host,hostPaint,guestDefaults)
    assert.ok(await visitor.evaluate(()=>!guestPurchases.has('tires') && multiplier('tires')===1))
    assert.ok(await host.evaluate(({owner,cash})=>{
      const snapshot=captureCareer()
      return !guestPurchases.has('tires') && snapshot.fleet.inactive.some(([id,data])=>
        id===owner && data.parts.some(part=>part.id==='tires')) &&
        statement(shift.day).cash===cash && validCareer(snapshot)
    },{owner:guestId,cash:sharedCash}))
    await visitor.evaluate(()=>closeLanGame())
    await wait(host,()=>!lanPeer)
    await shutdown(visitor)
    await joinGame(guest)
    await boardOperators(host,guest)
    await wait(guest,()=>partInventory('tires').has('tires') && multiplier('tires')===1.2)
    await verifyPaint(host,hostPaint,guestPaint)
    assert.equal(await guest.evaluate(()=>statement(shift.day).cash),sharedCash)
    console.log('Identifiants stables après redémarrage, nouveaux invités distincts et achats retrouvés OK')

    await checkExtensions(host,guest)

    await host.evaluate(()=>{
      const item=equipment.find(item=>item.id==='sideshift')
      guestPurchases.set(item.id,{...item,day:1})
      Object.assign(lanPeer,{x:4,z:4,heading:0,velocity:0,omega:0})
      syncEquipment()
      notifyLanBusiness()
      sendLanState()
    })
    await wait(guest,()=>partInventory('sideshift').has('sideshift'))
    await guest.keyboard.down('k')
    await wait(host,()=>lanPeer?.sideShift===sideShiftLimit && lanModel.forks.position.z===sideShiftLimit)
    await guest.keyboard.up('k')
    await wait(guest,()=>sideShift===sideShiftLimit && forks.position.z===sideShiftLimit)
    assert.ok(await host.evaluate(()=>sideShift===0 && !partInventory('sideshift').has('sideshift') &&
      captureCareer().fleet.guest.sideShift===sideShiftLimit))
    await guest.keyboard.down('h')
    await wait(host,()=>lanPeer?.sideShift===0)
    await guest.keyboard.up('h')
    console.log('Déport de l’invité visible et sauvegardé par l’hôte OK')

    // A fresh career must be independent of the archive and the solo profile.
    await host.evaluate(()=>closeLanGame())
    await wait(guest,()=>lanRole===null)
    await classicCalendar(host)
    await host.locator('#lan-saves').click()
    // Electron uses native OS dialogs. Exercise both answers without requiring a display.
    await host.evaluate(()=>{window.confirm=()=>false})
    await host.locator('#new-lan').click()
    assert.ok(await host.evaluate(()=>!lanRole && savesDialog.open && parseCareer(localStorage.getItem(lanSaveKey)).shift.day===2))
    await host.evaluate(()=>{window.confirm=()=>true})
    await host.locator('#new-lan').click()
    await Promise.all([host,guest].map(page=>page.evaluate(()=>{
      window.auditSounds=[]
      const play=effects.play
      effects.play=(kind,...args)=>{window.auditSounds.push(kind);return play(kind,...args)}
    })))
    await joinClassicFleet(host,guest)
    await wait(host,()=>lanRole==='host' && shift.day===1 && front.hidden)
    assert.ok(await host.evaluate(()=>parseCareer(localStorage.getItem(lanSaveKey+'.archive')).shift.day===2 &&
      !localStorage.getItem(lanSaveKey+'.closing') && !localStorage.getItem(lanSaveKey+'.yesterday') &&
      !localStorage.getItem(saveKey) && !purchases.size))
    // Orders open at the last badge. A wrong dock later in the day must
    // neither confirm a sale nor trigger the old hourly deadline alert.
    await wait(guest,()=>window.auditSounds.includes('order'))
    await guest.evaluate(()=>{window.auditSounds.length=0})
    await host.evaluate(()=>{
      buySupplies([1,0,0,0,0,0,0])
      advanceClock(transit);unload(5)
      const p=stockItems()[0]
      Object.assign(p,{x:2,z:storageRows[0].z+.8,a:0,vx:0,vz:0})
      Object.assign(lanPeer,{x:2,z:-4.1,heading:0,velocity:0,omega:0})
      wide=1;viewLabel();update();draw();setInspection(true,p);update();draw()
      window.observed=p
    })
    await host.keyboard.press('r')
    await host.keyboard.press('r')
    assert.ok(await host.evaluate(()=>instruction.includes('dégagée') &&
      !opposingTruck().all.some(b=>overlaps(footprint(observed),b))))
    assert.ok(await host.evaluate(()=>{
      Object.assign(lanPeer,{x:2.05,z:0})
      Object.assign(observed,{x:0,z:0,a:0,vx:1.75,vz:0})
      for(let i=0;i<120;i++) slide(physicsStep)
      return !overlaps(footprint(observed),opposingTruck().chassis) && !observed.vx
    }))
    await host.evaluate(()=>{
      advanceClock(95*minuteMs-shift.elapsed)
      const d=exits[1]
      Object.assign(observed,{x:d.x,z:d.z})
      startShipment(d,observed)
      dispatch(13)
      advanceClock(290*minuteMs-shift.elapsed)
    })
    await wait(guest,()=>outcomes.has(1) && shift.elapsed>=290*minuteMs)
    assert.ok(await guest.evaluate(()=>!window.auditSounds.includes('late') && !window.auditSounds.includes('confirm') &&
      incidentText(outcomes.get(1)).includes('Mauvais quai')))
    await host.evaluate(()=>advanceClock(closing))
    await confirmClosing(host,guest)
    await host.locator('#rescue').click()
    await wait(guest,()=>statement(1).cash===200 && campaign.rescue?.day===1)
    console.log('Nouvelle carrière LAN, archive, collisions, alertes et redressement partagé OK')

    await host.keyboard.press('Escape')
    await wait(guest,()=>!lanRole)
    await host.locator('#lan-saves').click()
    await host.locator('#new-lan').click()
    await joinClassicFleet(host,guest)
    await guest.keyboard.press('Space')
    await wait(host,()=>lanPeer.carry && lanPeer.lift===clearance)
    await host.keyboard.press('t')
    assert.ok(await host.evaluate(()=>shift.elapsed<95*minuteMs))
    await host.evaluate(()=>advanceClock(95*minuteMs-shift.elapsed))
    await guest.keyboard.press('Space')
    await wait(host,()=>!lanPeer.carry && !lanPeer.lift)
    await host.keyboard.press('Escape')
    const paused=await host.evaluate(()=>JSON.parse(savedText))
    await guest.keyboard.down('z')
    await wait(host,x=>Math.abs(lanPeer.x-x)>.12,paused.fleet.guest.x)
    await guest.keyboard.up('z')
    await wait(host,()=>!lanPeer.velocity)
    await wait(host,start=>{
      const copy=JSON.parse(localStorage.getItem(lanSaveKey))
      return menu.open && copy.shift.elapsed>start && copy.fleet.guest.x===lanPeer.x &&
        saveStatus.textContent.includes(clockLabel(copy.shift.elapsed))
    },paused.shift.elapsed)
    await host.keyboard.press('Escape')
    console.log('Pas de saut horaire avec T et sauvegarde des manœuvres pendant la pause de l’hôte OK')

    await host.evaluate(()=>{
      buySupplies([1,0,0,0,0,0,0])
      advanceClock(transit);unload(5)
      const p=stockItems()[0]
      Object.assign(lanPeer,{x:p.x+1.79,z:p.z,heading:Math.PI,velocity:0,omega:0})
      x=2;z=4
      sendLanState()
    })
    await guest.keyboard.press('Space')
    await wait(host,()=>lanPeer.cargo?.bill.code==='0041' && lanPeer.lift===clearance)
    const inProgress=await host.evaluate(()=>captureCareer())
    assert.ok(await host.evaluate(copy=>{
      copy.fleet.guest.x=40
      return !parseCareer(JSON.stringify(copy))
    },inProgress))
    const overWrongDock=async()=>{
      await guest.keyboard.press('ArrowUp')
      await wait(host,()=>lanPeer.lift===tiers[1]+clearance)
      await host.evaluate(()=>{
        const d=exits[1],p=lanPeer.cargo
        Object.assign(lanPeer,{x:d.x-p.v,z:d.z+p.u,heading:-Math.PI/2,velocity:0,omega:0})
        Object.assign(p,{x:d.x,z:d.z,a:lanPeer.heading+p.angle})
        sendLanState()
      })
      await wait(guest,()=>cargo?.bill.number===1 && onExit(cargo,exits[1]) && fork.carry && lift>tiers[1])
    }
    const checkSafeDeposit=()=>host.evaluate(()=>{
      dispatch(closedAt+1)
      saveCareer()
      const copy=parseCareer(savedText),p=resting()[0]
      return !!p && onExit(p,exits[1]) && !p.outbound && !p.destination && !p.tier &&
        p.bill.dock==='E01' && !outcomes.size && statement(1).cash===180 &&
        copy?.exits.every(d=>!d.load) && !copy.outcomes.length && !storageIssue
    })
    await overWrongDock()
    await host.keyboard.press('Escape')
    await host.locator('#quit').click()
    await wait(guest,()=>!lanRole)
    assert.ok(await host.evaluate(()=>parseCareer(localStorage.getItem(lanSaveKey)).fleet.guest.load===null))
    await host.locator('#lan-host-career').click()
    await joinGame(guest,host)
    // Recover the unattended warehouse with the real disconnect path.
    await guest.evaluate(()=>closeLanGame())
    await wait(host,()=>!lanPeer && !!lanParked)
    const available=()=>!lanOther && !lanModel && !lanParked.cargo && resting().length===1 &&
      resting()[0].bill.ref==='Q001' && resting()[0].bill.code==='0041' && !outcomes.size &&
      orderRefs(orderInfo(0)).join()==='1' && validCareer(captureCareer())
    assert.ok(await host.evaluate(available))
    assert.ok(await checkSafeDeposit())
    // Restore snapshots made with the forks still raised, including older
    // saves without a company identifier. The host can pick up the same load.
    for(const level of [0,1,2]) {
      await host.evaluate(({copy,level})=>{
        delete copy.companyId
        const truck=copy.fleet.guest
        truck.base=tiers[level]
        truck.lift=truck.base+clearance
        launch(true,parseCareer(JSON.stringify(copy)))
      },{copy:inProgress,level})
      assert.ok(await host.evaluate(available))
    }
    await host.evaluate(()=>{
      const p=resting()[0]
      x=p.x+1.79;z=p.z;heading=Math.PI
      handle()
    })
    await wait(host,()=>cargo?.bill.ref==='Q001')
    await joinGame(guest)
    await wait(host,()=>!!lanPeer && !lanPeer.cargo && !overlaps(opposingTruck().chassis,shapes(rect(x,z,heading)).chassis))
    assert.ok(await host.evaluate(()=>cargo?.bill.ref==='Q001' && stockItems().length===1 && !broken))
    console.log('Sortie de l’hôte en premier, reprise avec charge aux trois niveaux et retour de l’invité OK')
    await boardOperators(host,guest)
    await host.keyboard.press('Space')
    await wait(host,()=>!cargo && !lift)
    await host.evaluate(()=>{
      const p=resting()[0]
      Object.assign(lanPeer,{x:p.x+1.79,z:p.z,heading:Math.PI,velocity:0,omega:0})
      x=2;z=4
      sendLanState()
    })
    await guest.keyboard.press('Space')
    await wait(host,()=>lanPeer.cargo?.bill.number===1 && lanPeer.lift===clearance)
    await overWrongDock()
    await shutdown(guest)
    await wait(host,()=>!lanPeer)
    assert.ok(await checkSafeDeposit())
    await host.evaluate(()=>{
      const p=resting()[0]
      x=p.x;z=p.z+1.79;heading=-Math.PI/2
      handle()
    })
    await wait(host,()=>cargo?.bill.number===1 && lift===clearance)
    guest=await open(sessions.get(guest).profile)
    await joinGame(guest)
    await wait(guest,()=>lanOther?.cargo?.bill.number===1)
    await host.evaluate(()=>{
      x=exits[0].x-cargo.v
      z=exits[0].z+cargo.u
      move(0,0,0,physicsStep)
      handle()
    })
    await wait(host,()=>exits[0].load?.bill.number===1)
    await wait(guest,()=>exits[0].load?.bill.number===1 && exits[0].time>0)
    // The host's forks still block the belt. An already requested shipment
    // must survive the other pilot leaving.
    await guest.evaluate(()=>closeLanGame())
    await wait(host,()=>!lanPeer && exits[0].load?.bill.number===1 && !outcomes.size)
    assert.ok(await host.evaluate(()=>{
      x=2;z=4
      dispatch(closedAt+1)
      saveCareer()
      return outcomes.size===1 && outcomes.get(1).dock==='E01' && !incidentsFor(1).length &&
        !storageIssue && parseCareer(savedText).outcomes.length===1
    }))
    await joinGame(guest)
    await wait(guest,()=>outcomes.size===1 && outcomes.get(1).dock==='E01' && !exits[0].load && delivered===1)
    console.log('Déconnexion pendant le chargement autorisé, expédition et recette uniques après reconnexion OK')
    console.log('Coupure au-dessus de E02 dans les deux sens, aucune pénalité, reprise et dépose volontaire à E01 OK')
    await boardOperators(host,guest)
    // Keep the existing fleet and real purchases. Open the intervening
    // unserved calls to exercise the first optional handling job at J5.
    await host.evaluate(()=>{
      for(let d=1;d<5;d++) for(const order of ordersOn(d))
        if(!reservations.has(order.index)) reservations.set(order.index,[])
      shift.day=5
      shift.elapsed=0
      // Fix the plan before reserving J5, including any cached forecast.
      shift.planning.seed=171
      schedules.delete(shift.supply)
      openDailyOrders()
      notifyLanBusiness()
      sendLanState()
    })
    await wait(guest,()=>shift.day===5)
    await guest.evaluate(()=>{openOrders();selectOrderTab('orders')})
    await guest.locator('[data-start-job="5"]').click()
    await wait(host,()=>handling.current()?.day===5 && !!parseCareer(savedText)?.shift.jobs)
    await wait(guest,()=>!lanPendingOrder && handling.current()?.day===5 && pallets.filter(handling.taskLoad).length===2)
    const balance=await guest.evaluate(()=>{closeOrders();return statement(5).cash})
    await guest.keyboard.press('Escape')
    await guest.locator('#quit').click()
    await wait(host,()=>!lanPeer)
    await joinGame(guest)
    await wait(guest,()=>handling.current()?.day===5 && pallets.some(handling.taskLoad))
    await host.evaluate(()=>{
      const {to}=handling.plan(handling.current())
      to.forEach(({x,z,bay},i)=>Object.assign(pallets.find(p=>p.bill?.number===-i-1),{x,z,bay}))
      update()
      sendLanState()
    })
    await guest.keyboard.press('e')
    for(const page of [host,guest]) await wait(page,c=>handling.latest()?.done===5 &&
      statement(5).cash===c+205 && !pallets.some(handling.taskLoad),balance)
    assert.ok(await host.evaluate(()=>!storageIssue && !!parseCareer(savedText)?.shift.jobs[0].done))
    console.log('Mission de manutention choisie et terminée par l’invité, reconnexion et paiement unique OK')
    await host.evaluate(()=>{
      for(const order of ordersOn(5)) if(!reservations.has(order.index)) reservations.set(order.index,[])
      // Reproduce the client-supplied groupage from the real overnight
      // transition before testing E03 on the next morning.
      shift.supply=planning.nextSupply(6,shift)
      shift.day=6
      openDailyOrders()
      shift.elapsed=0
      x=11;z=heading=0
      Object.assign(lanPeer,{x:12,z:3.7,heading:0})
      if(!validCareer(captureCareer())) throw Error('Carrière J6 invalide avant la mission E03')
      notifyLanBusiness()
      sendLanState()
    })
    await wait(guest,()=>shift.day===6)
    await guest.evaluate(()=>{openOrders();selectOrderTab('orders')})
    await guest.locator('[data-start-semi="6"]').click()
    await wait(guest,()=>!lanPendingOrder && handling.current()?.id===8 && pallets.filter(handling.taskLoad).length===3)
    const startCash=await guest.evaluate(()=>{closeOrders();return statement(6).cash})
    await guest.keyboard.press('e')
    await wait(host,()=>semi.open())
    await wait(guest,()=>semi.open())
    await host.evaluate(()=>{
      for(const {p,target} of handling.progress(handling.current(),readLanTruck()).items)
        Object.assign(p,{x:target.x,z:target.z})
      update()
      sendLanState()
    })
    await wait(guest,()=>handling.progress(handling.current(),readLanTruck()).ready)
    await guest.keyboard.press('e')
    for(const page of [host,guest]) await wait(page,c=>handling.latest()?.done===6 &&
      statement(6).cash===c+360 && !pallets.some(handling.taskLoad),startCash)
    for(const page of [host,guest]) await wait(page,closedE03)
    assert.ok(await host.evaluate(()=>!storageIssue && !!parseCareer(savedText)?.shift.jobs[1].done))
    console.log('Tournée E03 de carrière choisie, ouverte et validée par l’invité OK')
    // Let the game release the groupage, close reservations and carry its
    // remaining inventory forward before opening the two-dock offer.
    await host.evaluate(()=>advanceClock(closing-shift.elapsed,true))
    await confirmClosing(host,guest)
    await host.locator('#next-day').click()
    await clockTeam(host,guest)
    await boardOperators(host,guest)
    await wait(host,()=>shift.day===7 && front.hidden && lanPeer)
    await host.evaluate(()=>{
      x=12;z=heading=0
      Object.assign(lanPeer,{x:-9,z:semi.west.z,heading:Math.PI})
      if(!validCareer(captureCareer())) throw Error('Carrière J7 invalide avant les deux tournées')
      notifyLanBusiness()
      sendLanState()
    })
    await wait(guest,()=>shift.day===7 && x<0)
    await guest.evaluate(()=>{openOrders();selectOrderTab('orders')})
    await guest.locator('[data-start-pair="7"]').click()
    await wait(guest,()=>!lanPendingOrder && semi.double(handling.current()) && pallets.filter(handling.taskLoad).length===4)
    const pairCash=await guest.evaluate(()=>{closeOrders();return statement(7).cash})
    await guest.keyboard.press('e')
    await host.keyboard.press('e')
    for(const page of [host,guest]) await wait(page,()=>semi.docks.every(semi.open))
    await host.evaluate(()=>{
      const j=handling.current()
      if(j.drive!==2) throw Error('Tapis attendu en E04')
      for(const {p,target} of handling.progress(j,readLanTruck(),semi.east).items)
        Object.assign(p,{x:target.x,z:target.z})
      const pad=semi.pad(semi.west)
      Object.assign(handling.unit(2),{x:pad.x,z:pad.z})
      update()
      sendLanState()
    })
    await wait(guest,()=>handling.current()?.feed2===3 && handling.unit(2)?.x < -15)
    await wait(host,()=>!handling.current()?.feed2 && handling.unit(2)?.x < -27)
    await host.evaluate(()=>{
      const pad=semi.pad(semi.west)
      Object.assign(handling.unit(3),{x:pad.x,z:pad.z})
      update()
      sendLanState()
    })
    await wait(guest,()=>handling.progress(handling.current(),readLanTruck()).ready)
    await guest.keyboard.press('e')
    for(const page of [host,guest]) await wait(page,c=>semi.open(semi.east) && !westDock.vehicle.visible &&
      statement(7).cash===c && pallets.filter(handling.taskLoad).length===2,pairCash)
    await host.keyboard.press('e')
    for(const page of [host,guest]) await wait(page,c=>handling.latest()?.done===7 && !semi.active() &&
      statement(7).cash===c+480 && !pallets.some(handling.taskLoad),pairCash)
    assert.ok(await host.evaluate(()=>!storageIssue && !!parseCareer(savedText)?.shift.jobs[2].done))
    console.log('Deux tournées en carrière, E04 avant E03 et forfait LAN unique OK')
    assert.deepEqual(errors, [])
    console.log('LAN · deux pilotes, prise, expédition partagée, reconnexion OK')
  } catch (error) {
    if (process.env.RUNNER_TEMP) await Promise.allSettled([...sessions.keys()].map((page,i)=>
      page.screenshot({path:join(process.env.RUNNER_TEMP,`quai-lan-${i}.png`),timeout:5000})))
    throw error
  } finally {
    await Promise.allSettled([...apps].map(app => app.close()))
    await Promise.all([...profiles].map(profile => rm(profile, { recursive: true, force: true, maxRetries: 5 })))
  }
}

testLan().catch(error => {
  console.error(error)
  process.exitCode = 1
})
