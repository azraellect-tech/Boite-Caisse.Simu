// Four actual Electron processes and TCP connections. No rasterization or
// saved profiles. Run separately from tests/lan.cjs and tests/transport4.cjs.
const assert = require('node:assert/strict')
const { mkdtemp, rm } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const { randomUUID } = require('node:crypto')
const { setTimeout: sleep } = require('node:timers/promises')
const { _electron } = require('playwright')
const { createLan } = require('../desktop/lan.cjs')

const root = resolve(__dirname, '..')
const headless = process.platform === 'linux' && !process.env.DISPLAY
const bench = process.argv.includes('--bench')
const apps = [], pages = [], errors = []
const wait = (page, condition, argument, timeout = 20000) =>
  page.waitForFunction(condition, argument, { polling:100, timeout })
const all = (condition, arg, group = pages) => Promise.all(group.map(p => wait(p, condition, arg)))
const read = (fn, arg, group = pages) => Promise.all(group.map(p => p.evaluate(fn, arg)))
const guests = () => pages.slice(1)
let host

async function session(profile) {
  const args = [root, '--user-data-dir=' + profile]
  if (headless) args.push('--ozone-platform=headless', '--use-gl=angle', '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader', '--disable-gpu-compositing')
  const app = await _electron.launch({ args, chromiumSandbox:process.platform === 'win32' })
  apps.push(app)
  const page = await app.firstWindow()
  page.on('pageerror', e => {
    if (!errors.length) console.error(e.stack)
    errors.push(e.message)
  })
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(680,460))
  await page.waitForURL('quai07://jeu/', { waitUntil:'domcontentloaded' })
  await page.locator('#lan-menu').click()
  await page.evaluate(() => {
    courPreparation.schedule = courPreparation.invalidate = () => {}
    renderer.render = () => {}
    renderStockView = () => {}
    draw = () => { dirty=false }
    const log = window.multi4 = { active:false, steps:[], frames:[], receipts:[], rejected:0 }
    const advance = simulate, apply = applyLanWorld, receipt = showLanReceipt
    simulate = function (...args) {
      if (!log.active) return advance(...args)
      const t = performance.now()
      const result = advance(...args)
      log.steps.push(performance.now()-t)
      return result
    }
    applyLanWorld = s => {
      const previous = seenFrame
      const result = apply(s)
      if (s.sequence>previous && seenFrame!==s.sequence) log.rejected++
      if (log.active && seenFrame>previous) log.frames.push(performance.now())
      return result
    }
    showLanReceipt = r => {
      log.receipts.push([r.id,r.ok,lanPendingOrder?.id])
      return receipt(r)
    }
  })
  return page
}

async function connect(page, slot) {
  await page.locator('#lan-ip').fill('127.0.0.1')
  await page.locator('#lan-join').click({ timeout:90000 })
  await wait(page, () => lanRole==='guest' && front.hidden && lanTrucks().length>0, undefined, 60000)
  assert.equal(await page.evaluate(() => lanSelf()),slot)
}

async function start(career) {
  if (career) await host.evaluate(()=>{const c=document.querySelector('#progressive'); if (c.checked) c.click()})
  await host.locator(career?'#lan-host-career':'#lan-host').click({ timeout:90000 })
  await host.locator('#salon').waitFor({state:'visible'})
  assert.ok(await host.locator('#salon-start').isDisabled())
  for(let i=1;i<=3;i++) {
    await pages[i].locator('#lan-ip').fill('127.0.0.1')
    await pages[i].locator('#lan-join').click({timeout:90000})
    await wait(pages[i],()=>screenId==='salon' && !document.getElementById('salon-ready').disabled)
    assert.equal(await pages[i].evaluate(()=>localLanSlot),i)
  }
  const names=['Aurélie','Marc 07','Dépôt-Z','Lison']
  for(let i=0;i<4;i++) await pages[i].locator('#salon-name').fill(names[i])
  await all(n=>n.every((name,i)=>lanLobby.name(i)===name) && !lanRole && !front.hidden,names)
  await pages[2].locator('#salon-name').fill('  MARC 07 ')
  assert.ok(await pages[2].locator('#salon-ready').isDisabled())
  await pages[2].locator('#salon-name').fill(names[2])
  await pages[1].locator('#salon-skin').click()
  await pages[1].locator('#wd-body [data-body="1"]').click()
  await pages[1].locator('#wd-save').click()
  await Promise.all(pages.slice(0,3).map(p=>p.locator('#salon-ready').click()))
  await wait(host,()=>document.querySelectorAll('#salon-players .ready').length===3)
  assert.ok(await host.locator('#salon-start').isDisabled())
  await pages[3].locator('#salon-ready').click()
  await all(()=>!lanRole && document.querySelectorAll('#salon-players .ready').length===4)
  await pages[3].locator('#salon-ready').click()
  await wait(host,()=>document.getElementById('salon-start').disabled)
  await pages[3].locator('#salon-ready').click()
  await host.locator('#salon-start').click({timeout:90000})
  await all(n=>n.every((name,i)=>lanLobby.name(i)===name) && !!lanRole && front.hidden && uniforms.current(1).body===1,names)
  console.log('Salon · quatre pseudos, doublon refusé, vestiaire, prêt annulé, départ groupé et apparence de J2 OK')
  await all(c => lanTrucks().length===3 && careerMode===c, career)
  const expected = career?'elec':'base'
  const states = await read(() => ({
    seats:[lanSelf(),...lanTrucks().map(t=>t.slot)].sort(),
    models:lanTrucks().filter(t=>t.model && t.truck).length,
    active:yard.wire().active,
    positions:[0,1,2,3].map(n=>{
      const v=yard.position(yard.starter(),n)
      return [v.x,v.z]
    })
  }))
  const positions=states[0].positions
  assert.equal(new Set(positions.map(p=>p.join())).size,4)
  for (const s of states) {
    assert.deepEqual(s.seats,[0,1,2,3])
    assert.equal(s.models,3)
    assert.deepEqual(s.active,Array(4).fill(expected))
    assert.deepEqual(s.positions,positions)
  }
  console.log(career?'Carrière':'Libre','· quatre places et quatre départs personnels',expected,positions)
}

async function restart(career) {
  await host.evaluate(() => closeLanGame())
  await all(() => !lanRole && !front.hidden)
  await start(career)
}

async function sharedSeat() {
  const points = await host.evaluate(() => {
    const v=yard.position('retract',1)
    if (!v || v.active) throw Error('Mât rétractable attendu au garage')
    const frame=rect(v.x,v.z,v.heading)
    const points=[1,2].map(n=>{
      const point=[-1.2,1.2,-1.05,1.05].map(d=>offset(frame,-.055,d))
        .find(p=>passages.free(p.x,p.z,n) && passages.boardingPoint(p.x,p.z,n,v))
      if (!point) throw Error('Pas de porte disponible pour '+n)
      const {x,z}=point
      Object.assign(walking.remoteAt(n),{x,z})
      return {x,z}
    })
    update()
    sendLanState()
    return points
  })
  assert.notDeepEqual(points[0],points[1])
  const contenders=pages.slice(1,3)
  await Promise.all(contenders.map((p,i)=>wait(p, t => walking.active &&
    Math.hypot(walking.state.x-t.x,walking.state.z-t.z)<.01,points[i])))
  await Promise.all(contenders.map(p=>p.keyboard.press('x')))
  await wait(host,()=>[1,2].every(n=>lanWithPeer(n,()=>walking.reply?.id===1)))
  const winner=await host.evaluate(()=>yard.wire().active.indexOf('retract'))
  assert.ok(winner===1 || winner===2)
  const loser=3-winner
  assert.ok(await host.evaluate(n=>lanWithPeer(n,()=>!!walking.reply.reason),loser),
    'Le second cariste doit rester à pied, sans sauter dans le diesel voisin')
  await all(n=>walking.active===(lanSelf()!==n) && yard.current(n)==='retract' &&
    yard.wire().active.filter(id=>id==='retract').length===1 &&
    yard.wire().parked.filter(p=>p.id===yard.starter() && +p.guest===n).length===1,winner)
  // Repeat on the side looking onto the diesel, regardless of which player
  // won. The nearer vehicle is occupied and the neighbouring one is free.
  const second=await host.evaluate(n=>{
    const v=yard.position('retract',n)
    const {x,z}=offset(rect(v.x,v.z,v.heading),-.055,1.2)
    if (!passages.free(x,z,n)) throw Error('Essai impossible entre les deux véhicules')
    Object.assign(walking.remoteAt(n),{x,z})
    update()
    sendLanState()
    return {x,z}
  },loser)
  await wait(pages[loser],p=>walking.active && Math.hypot(walking.state.x-p.x,walking.state.z-p.z)<.01,second)
  await pages[loser].keyboard.press('x')
  await wait(host,n=>lanWithPeer(n,()=>walking.reply?.id===2),loser)
  assert.ok(await host.evaluate(n=>lanWithPeer(n,()=>!!walking.reply.reason && !!walking.remote),loser))
  // A personal vehicle remains reserved, even when its owner is on an
  // upgraded machine. Approach it between two available doors again.
  const door=await host.evaluate(n=>{
    const v=yard.position(yard.starter(),n)
    const frame=rect(v.x,v.z,v.heading)
    const point=(n===1?[-1.2,1.2]:[1.2,-1.2]).map(d=>offset(frame,-.055,d))
      .find(p=>passages.free(p.x,p.z,3) && passages.boardingPoint(p.x,p.z,3,v))
    if (!point) throw Error('Aucun accès au véhicule personnel')
    const {x,z}=point
    Object.assign(walking.remoteAt(3),{x,z})
    update()
    sendLanState()
    return {x,z}
  },winner)
  await wait(pages[3],p=>walking.active && Math.hypot(walking.state.x-p.x,walking.state.z-p.z)<.01,door)
  await pages[3].keyboard.press('x')
  await wait(host,()=>lanWithPeer(3,()=>walking.reply?.id===1))
  assert.ok(await host.evaluate(()=>lanWithPeer(3,()=>!!walking.reply.reason && !!walking.remote)),
    'Un véhicule personnel ne doit pas faire monter le cariste dans un autre véhicule')
  await all(n=>walking.active===(lanSelf()!==n) && yard.current(3)===yard.starter() && yard.current(n)==='retract' &&
    yard.wire().parked.some(p=>p.id===yard.starter() && +p.guest===n),winner)
  console.log('Prise simultanée par X · 1 seul conducteur, place',winner,'· véhicule de départ protégé')
  await disconnect(winner)
  await wait(host,()=>{
    const s=yard.wire()
    return !s.active.includes('retract') &&
      s.parked.filter(p=>p.id==='retract').length + Number(Number.isFinite(s.reserve.retract))===1
  })
  assert.ok(await host.evaluate(()=>yard.action('retract','select').ok))
  await reconnect(winner)
  await all(()=>yard.wire().parked.filter(v=>v.id==='retract').length===1)
}

async function disconnect(slot) {
  await pages[slot].evaluate(()=>closeLanGame())
  const rest=pages.filter((_,i)=>i!==slot)
  await all(n=>lanTrucks().length===2 && !lanTrucks().some(t=>t.slot===n),slot,rest)
  const listeners=rest.slice(1)
  const seq=await read(()=>seenFrame,undefined,listeners)
  await Promise.all(listeners.map((p,i)=>wait(p,n=>seenFrame>=n+3,seq[i])))
}

async function reconnect(slot) {
  if(slot===2) {
    await pages[slot].locator('#lan-rejoin').click()
    await wait(pages[slot],()=>lanRole==='guest' && front.hidden && lanOther)
  } else await connect(pages[slot],slot)
  await all(()=>lanTrucks().length===3)
  assert.deepEqual(await read(()=>lanSelf()),[0,1,2,3])
  await all(n=>lanLobby.name(n)===['Aurélie','Marc 07','Dépôt-Z','Lison'][n] && uniforms.current(1).body===1,slot)
  console.log('Déconnexion et retour de la place',slot,'· les autres continuent de recevoir les états')
}

async function interruptions() {
  // Couper la vraie socket, sans passer par le bouton de départ volontaire.
  for(const menu of ['Y','Rendu +']) {
    const before=await pages[1].evaluate(()=>seenFrame)
    await pages[3].evaluate(name=>{
      if(name==='Y') contratsCour.open()
      else document.getElementById('film-open').click()
      if(!document.querySelector('dialog[open]')) throw Error('Dialogue absent · '+name)
    },menu)
    await apps[3].evaluate(()=>{
      const socket=process._getActiveHandles().find(h=>h.remotePort===47007)
      if(!socket) throw Error('Connexion TCP de J4 absente')
      socket.destroy()
    })
    await wait(pages[3],()=>!lanRole && screenId==='lan' && !document.querySelector('dialog[open]'))
    await wait(pages[3],()=>lanRole==='guest' && lanSelf()===3 && lanOther && front.hidden,undefined,40000)
    await all(()=>lanTrucks().length===3 && lanLobby.name(3)==='Lison')
    await wait(pages[1],n=>seenFrame>n,before)
    console.log('Coupure TCP de J4 dans',menu,'· reconnexion automatique et service continu')
  }
  await disconnect(3)
  let frames=0
  const late=createLan(e=>{if(e.kind==='state') frames++})
  try {
    assert.equal((await late.join('127.0.0.1',randomUUID())).slot,3)
    const visitor={name:'Visiteur',outfit:'',ready:false}
    late.sendLobby(visitor)
    await wait(host,()=>lanLobby.name(3)==='Visiteur' && lanTrucks().length===2)
    assert.equal(frames,0)
    late.sendLobby({...visitor,ready:true})
    await wait(host,()=>lanTrucks().length===3)
    for(let i=0;i<100 && !frames;i++) await sleep(50)
    assert.ok(frames>0)
  } finally {late.leave()}
  await wait(host,()=>lanTrucks().length===2)
  await reconnect(3)
  console.log('Visiteur en cours de partie · entrée après Prêt uniquement, retour de J4')
}

async function clockInTeam() {
  await all(()=>!mayWork() && walking.active && clockInStatus().total===4)
  await pages[2].evaluate(()=>requestLanOrder({action:'clock'}))
  await wait(pages[2],()=>!lanPendingOrder && !clockInStatus().mine)
  for(const slot of [1,3,0,2]) {
    await host.evaluate(i=>{
      for(let j=0;j<4;j++) Object.assign(walking.remoteAt(j),{x:depotPlan.left-(j===i?1.1:4+j),z:depotPlan.staffZ})
      dirty=true
      sendLanState()
    },slot)
    await wait(pages[slot],()=>depotPlan.nearClock(walking.state))
    await pages[slot].keyboard.press('e')
    await wait(pages[slot],()=>!lanPendingOrder && clockInStatus().mine)
    const card=await pages[slot].evaluate(()=>({
      slot:lanSelf(),name:lanLobby.players[lanSelf()].name,outfit:uniforms.pack(uniforms.current(lanSelf()))
    }))
    await all(expected=>{
      const c=badgeSwipe.confirmation()
      return c?.slot===expected.slot && c.name===expected.name && c.outfit===expected.outfit
    },card)
    if(slot!==2) assert.ok(await host.evaluate(()=>!mayWork() && shift.elapsed===0))
  }
  await all(()=>mayWork() && clockInStatus().count===4 && shift.elapsed>0 && !ordersToggle.hidden)
  await all(()=>!badgeSwipe.moving && !badgeSwipe.confirmation())
  console.log('Pointage distant refusé, quatre portraits successifs, départ au dernier badge et retour en veille OK')
}

async function purchase() {
  // Complete one day of real deliveries, skipping trips to each dock. The
  // extra funds let all three guests race to buy the very same machine.
  const budget=await host.evaluate(()=>{
    const needs=Array(products.length).fill(0)
    for (const [,index,qty] of calls[shift.day-1]) needs[index]+=qty
    if (!buySupplies(needs)) throw Error('Approvisionnement')
    advanceClock(transit)
    for (let i=0;i<20 && inlets.some(d=>d.load);i++) {
      unload(5)
      for (const [index,p] of stockItems().entries()) {
        const bay=bays[index]
        Object.assign(p,{bay,x:bay.x,z:bay.z})
      }
      replenish()
    }
    for (const [minute] of calls[shift.day-1]) {
      advanceClock(minute*minuteMs-shift.elapsed)
      for (const p of stockItems().filter(p=>p.bill.dock)) {
        const dock=exits.find(d=>d.id===p.bill.dock)
        Object.assign(p,{x:dock.x,z:dock.z,tier:0,bay:null})
        startShipment(dock,p)
        dispatch(12.4)
      }
    }
    notifyLanBusiness()
    sendLanState()
    return statement(shift.day).cash-yard.spec('gerbeur').price
  })
  assert.ok(budget>=0)
  await all(()=>delivered===5 && !yard.owned('gerbeur'))
  await read(()=>{
    multi4.receipts.length=0
    requestLanOrder({action:'vehicle',item:'gerbeur',type:'buy'})
  },undefined,guests())
  await all(()=>!lanPendingOrder && multi4.receipts.length>0,undefined,guests())
  await all(b=>yard.wire().purchases.length===1 && statement(shift.day).cash===b &&
    yard.wire().parked.filter(v=>v.id==='gerbeur').length===1,budget)
  const responses=await read(()=>multi4.receipts,undefined,guests())
  for (const list of responses) {
    assert.equal(list.length,1)
    assert.equal(list[0][0],list[0][2])
  }
  assert.equal(responses.flat().filter(r=>r[1]).length,1)
  console.log('3 achats concurrents · 1 débit, 1 gerbeur, 3 réponses privées',responses.flat())
}

function percentiles(values) {
  const sorted=[...values].sort((a,b)=>a-b)
  return [.5,.95,.99].map(q=>sorted[Math.ceil(q*sorted.length)-1].toFixed(2)).join('/')
}

// Alternate load test. One real host renderer, three TCP clients following the
// input cadence of the game, without three extra copies of Chromium on the CPU.
async function hostBench() {
  const links=[]
  let timer
  function input(p,request) {
    if(p.paused) return
    const operator=request?{request,mask:0,foot:true,first:true,view:0,tool:'hands',yaw:0,pitch:0}:undefined
    p.lan.sendInput({keys:p.keys,view:p.seq,marketView:0,repair:0,operator,actions:[],
      paint:['#ffb113','#304052','#ffb113','#ca5906','#ff9508']})
  }
  async function until(fn,label) {
    const start=performance.now()
    while (!fn()) {
      assert.ok(performance.now()-start<10000,'Délai dépassé · '+label)
      await sleep(20)
    }
  }
  try {
    await host.locator('#lan-host').click()
    await host.locator('#salon').waitFor({state:'visible'})
    for (let slot=1;slot<=3;slot++) {
      const p={slot,seq:0,keys:[],frames:[]}
      links.push(p)
      p.lan=createLan(e=>{
        if(e.kind==='lobby') return
        if(e.kind!=='state') return errors.push(e.kind)
        const s=e.state
        if(s.slot!==slot || s.sequence<=p.seq || s.base && s.base!==p.seq || s.to || s.toPlayerId)
          errors.push('Séquence ou destinataire incorrect · '+slot)
        p.seq=s.sequence
        p.state=s
        if(p.awaiting) { p.recovery=s; p.awaiting=false }
        p.frames.push(performance.now())
      })
      const r=await p.lan.join('127.0.0.1',randomUUID())
      assert.equal(r.slot,slot,r.error)
      p.lan.sendLobby({name:'Pilote '+slot,ready:true,outfit:''})
    }
    await host.locator('#salon-ready').click()
    await host.locator('#salon-start').click()
    timer=setInterval(()=>links.forEach(p=>input(p)),48)
    await wait(host,()=>lanTrucks().length===3)
    await until(()=>links.every(p=>p.state?.others.length===2),'trois invités visibles')
    await setup(links,p=>input(p,'board'))
    await until(()=>links.every(p=>p.state.total===144),'stock 144')
    for(let i=0;i<4;i++) {
      const lag=i===3
      const slow=links[2]
      await resetLanes()
      await until(()=>links.every(p=>p.state.guest.x===-9),'départ des quatre véhicules')
      await host.evaluate(()=>{multi4.steps=[]; multi4.active=true})
      for(const p of links) {p.keys=['z']; input(p)}
      await host.keyboard.down('z')
      try {
        await wait(host,()=>velocity>0 && lanTrucks().every(t=>t.truck.velocity>0))
        slow.paused=lag
        for(const p of links) p.frames.length=0
        const start=performance.now()
        let expected
        if(lag) {
          await sleep(550)
          await host.evaluate(()=>{ pallets[12].a=.031; pallets[13].a=.027; update() })
          await sleep(450)
          expected=await host.evaluate(()=>{
            pallets[12].a=.013
            update()
            return [pallets[12].a,pallets[13].a]
          })
        }
        await sleep(Math.max(0,2000-(performance.now()-start)))
        const elapsed=performance.now()-start
        const frames=links.map(p=>p.frames.slice())
        const hz=frames.map(f=>(1000*f.length/elapsed).toFixed(2))
        let restartX
        if(lag) {
          // The host may finish only a few in-flight states for the late
          // guest. The recovery uses this client's own base and the newest
          // version of every missed row. Both other streams must continue.
          assert.ok(frames[2].length<=5)
          assert.ok(frames[0].length>=10 && frames[1].length>=10)
          // Les commandes de J4 expirent au bout de 500 ms. À partir de
          // l’arrêt, contrôler une vraie reprise de mouvement avant de lâcher Z.
          const stopped=await host.evaluate(()=>{
            const t=lanTruckAt(3)
            return {x:t.x,velocity:t.velocity,others:[x,lanTruckAt(1).x,lanTruckAt(2).x]}
          })
          restartX=stopped.x
          assert.equal(stopped.velocity,0)
          assert.ok(stopped.x>-9 && stopped.others.every(x=>x>stopped.x),JSON.stringify(stopped))
          const before=slow.seq
          slow.paused=false
          slow.awaiting=true
          input(slow)
          await until(()=>slow.recovery,'reprise des états')
          const {base,loads}=slow.recovery
          assert.ok(!base || base===before)
          assert.deepEqual([12,13].map(i=>loads.find(row=>row.slot===i)?.a),expected)
          assert.equal(new Set(loads.map(r=>r.slot)).size,loads.length)
          console.log('J4 · 2 s sans acquittement · reprise en',
            (performance.now()-start-elapsed).toFixed(1),'ms ·',loads.length,'lignes reçues, deux modifiées')
        }
        const gaps=frames.slice(0,lag?2:3).flatMap(f=>f.slice(1).map((t,j)=>t-f[j]))
        const steps=await host.evaluate(()=>{multi4.active=false;return multi4.steps})
        console.log('Hôte Electron · 144 palettes · essai',i+1,lag?'(J4 retardé)':'',
          '· J2/J3/J4',hz.join('/'),'Hz · intervalles p50/95/99',percentiles(gaps),
          'ms ·',steps.length,'pas physiques p50/95/99',percentiles(steps),'ms')
        if(lag) {
          console.log('J4 · freinage automatique après', (restartX+9).toFixed(2), 'm')
          await wait(host,x0=>lanTruckAt(3).velocity>0 && lanTruckAt(3).x>Math.max(x0+.1,-8),restartX)
        }
      } finally {
        for(const p of links) {p.keys=[];input(p)}
        await host.keyboard.up('z')
      }
      await wait(host,()=>!velocity && x>-8 && lanTrucks().every(t=>!t.truck.velocity && t.truck.x>-8)).catch(async e=>{
        console.error('Arrêts des pilotes',await host.evaluate(()=>lanTrucks().map(t=>[t.slot,t.truck.x,t.truck.z,t.truck.velocity])))
        throw e
      })
      await until(()=>links.every(p=>!p.state.guest.velocity && p.state.guest.x>-8),'immobilisation')
      assert.deepEqual(errors,[])
    }
    console.log('Hôte Electron et 3 clients TCP · succès')
  } finally {
    clearInterval(timer)
    links.forEach(p=>p.lan.leave())
  }
}

async function setup(links=[],board) {
  // As in the F10 fixture, use all four storage rows. Skip only walking
  // from reception and driving to four clear, parallel test lanes.
  const boarding=await host.evaluate(()=>{
    const next=[walking.state,...lanTrucks().map(t=>t.pedestrian)].map((p,n)=>{
      if (!p) return false
      const spot=passages.exit(n)
      if (!spot) throw Error('Porte inaccessible '+n)
      Object.assign(p,spot)
      return true
    })
    update()
    sendLanState()
    return next
  })
  for (const [i,page] of pages.entries()) if (boarding[i]) {
    await wait(page,()=>walking.active && passages.canBoard(walking.state.x,walking.state.z,lanSelf()))
    await page.keyboard.press('x')
    await wait(page,()=>!walking.active)
  }
  for (const p of links) if (boarding[p.slot]) board(p)
  await all(()=>!walking.active)
  await wait(host,()=>lanTrucks().every(t=>!t.pedestrian))
  console.log('Quatre conducteurs au volant')
  await read(()=>syncWarehouse(4))
  await host.evaluate(()=>{
    unload(5)
    while (pallets.length<144) addPallet()
    pallets.forEach((p,i)=>{
      recycle(p)
      if (i>=144) return
      const bay=bays[Math.floor(i/6)]
      Object.assign(p,{active:true,x:bay.x+(i%2?.84:-.84),z:bay.z,
        tier:Math.floor(i/2)%3,a:.02,bay,stored:true})
      assignShipment(p,shipment(p.id,p.mass,false))
    })
    update()
    sendLanState()
  })
  await all(()=>pallets.filter(p=>p.active).length===144)
}

async function resetLanes() {
  await host.evaluate(()=>{
    x=-9; z=-3.7; heading=0
    for (const {slot,truck} of lanTrucks()) Object.assign(truck,{x,z:z+slot*2.8,heading})
    update()
    sendLanState()
  })
  await all(()=>x===-9 && !velocity && lanTrucks().every(t=>t.truck.x===-9))
  await sleep(600)
}

async function loadTest() {
  await setup()
  console.log('144 palettes sur les quatre postes')
  for (let trial=1;trial<=(bench?3:1);trial++) {
    await resetLanes()
    await read(()=>{
      Object.assign(multi4,{steps:[],frames:[],active:true,rejected:0})
    })
    await Promise.all(pages.map(page=>page.keyboard.down('z')))
    try {
      await wait(host,()=>velocity>0 && lanTrucks().every(t=>t.truck.velocity>0))
      await sleep(2000)
    } finally { await Promise.all(pages.map(page=>page.keyboard.up('z'))) }
    await all(()=>!velocity && x>-8 && lanTrucks().every(t=>!t.truck.velocity && t.truck.x>-8))
    const [main,...others]=await read(()=>{
      multi4.active=false
      const poses=[{slot:lanSelf(),truck:{x,z}},...lanTrucks()].sort((a,b)=>a.slot-b.slot)
        .map(t=>[t.truck.x,t.truck.z])
      return {poses,steps:multi4.steps,frames:multi4.frames,rejected:multi4.rejected}
    })
    assert.ok(main.steps.length>0)
    console.log('144 palettes · essai',trial,'·',main.steps.length,'pas physiques · p50/95/99',
      percentiles(main.steps),'ms · abscisses finales',main.poses.map(p=>p[0].toFixed(2)))
    for (const [i,{poses,frames,rejected}] of others.entries()) {
      assert.ok(frames.length>1)
      for (const [n,[x,z]] of poses.entries())
        assert.ok(Math.hypot(x-main.poses[n][0],z-main.poses[n][1])<.01,'Position J'+(n+1)+' vue par J'+(i+2))
      const gaps=frames.slice(1).map((t,j)=>t-frames[j])
      const hz=1000*gaps.length/(frames.at(-1)-frames[0])
      console.log('J'+(i+2),frames.length,'états acceptés ·',hz.toFixed(2),'Hz · intervalles p50/95/99',
        percentiles(gaps),'ms ·',rejected,'refus')
    }
  }
}

async function run() {
  const temp=await mkdtemp(join(tmpdir(),'quai07-multi4-'))
  try {
    host=await session(join(temp,'0'))
    pages.push(host)
    if(process.argv.includes('--host-bench')) return await hostBench()
    for(let i=1;i<4;i++) pages.push(await session(join(temp,String(i))))
    await start(false)
    const fifth=createLan(()=>{})
    try { assert.match((await fifth.join('127.0.0.1',randomUUID())).error,/quatre/) }
    finally { fifth.leave() }
    console.log('5e joueur refusé')
    await interruptions()
    await sharedSeat()
    for (const n of [1,2,3]) {
      await disconnect(n)
      await reconnect(n)
    }
    await restart(true)
    await clockInTeam()
    await purchase()
    assert.deepEqual(errors,[])
    if(process.argv.includes('--salon')) return
    await restart(false)
    await loadTest()
    assert.equal(errors.length,0)
    console.log('Quatre joueurs · succès')
  } catch(e) {
    for(const page of pages) console.error(await page.evaluate(()=>JSON.stringify({
      role:lanRole, slot:lanSelf(), peers:lanTrucks().map(t=>t.slot), active:yard.wire().active,
      foot:walking.active, frames:seenFrame, repair:repairFrame, rejected:multi4.rejected,
      receipts:multi4.receipts, status:document.querySelector('#lan-status')?.textContent,
      coords:[x,z,velocity], loads:pallets.filter(p=>p.active).length, replies:lanRole==='host' ?
        lanTrucks().map(t=>lanWithPeer(t.slot,()=>walking.reply)) : undefined
    })).catch(e=>e.message))
    throw e
  } finally {
    const closed=await Promise.allSettled(apps.map(app=>app.close()))
    await rm(temp,{recursive:true,force:true})
    for(const result of closed) if(result.status==='rejected') throw result.reason
  }
}

run().catch(e=>{ console.error(e); process.exitCode=1 })
