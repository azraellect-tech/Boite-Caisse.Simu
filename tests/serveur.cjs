// Port 47007 exclusif. Deux clients Electron complets et la console du serveur.
// Les profils éphémères excluent tout accès aux carrières habituelles.
const assert = require('node:assert/strict')
const { mkdtemp, readFile, rm } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const { setTimeout:sleep } = require('node:timers/promises')
const { _electron } = require('playwright')
const { windowed } = require('./fenetre.cjs')

const root = resolve(__dirname, '..')
const version='v'+require('../package.json').version
const applications = new Set(), faults=[]
const team=['Clémence','Malo']
const password='serveur de test'
const timeout=60000
let dir, server, admin, simulation
const players=[],clients=[]
const wait=(page,fn,arg)=>page.waitForFunction(fn,arg,{polling:70,timeout})
const both=(fn,arg)=>Promise.all(players.map(p=>wait(p,fn,arg)))
const status=value=>wait(admin,expected=>{
  const current=document.getElementById('status').dataset.status
  if(current==='error') throw Error(document.getElementById('details').textContent)
  return current===expected
},value)
const click=(page,selector)=>page.locator(selector).click({timeout})
const file=async name=>readFile(join(dir,'server',name),'utf8')
const identity=async i=>(await readFile(join(dir,'client'+i,'lan-player-id'),'utf8')).trim()
const saveData=async()=>JSON.parse(await file('carrieres/carriere-2.json'))
const departed=page=>wait(page,()=>screenId==='lan' && !lanRole && !front.hidden)
const inGame=(page,slot)=>wait(page,n=>lanDedicated && lanRole==='guest' && lanSelf()===n &&
  front.hidden && careerMode && seenFrame>0 && marketView>0,slot)

async function launch(name) {
  const args=[root,'--user-data-dir='+join(dir,name)]
  if(name==='server') args.push('--server')
  if(process.platform==='linux' && !process.env.DISPLAY)
    args.push('--ozone-platform=headless','--use-gl=angle','--use-angle=swiftshader',
      '--enable-unsafe-swiftshader','--disable-gpu-compositing')
  const app=await _electron.launch({args,chromiumSandbox:process.platform==='win32'})
  applications.add(app)
  const page=await app.firstWindow()
  const check=p=>p.on('pageerror',e=>{
    if(!faults.length) console.error(name,e.stack)
    faults.push(name+' · '+e.message)
  })
  check(page)
  app.on('window',check)
  await page.waitForURL(name==='server'?'quai07://admin/':'quai07://jeu/',{timeout,waitUntil:'domcontentloaded'})
  if(name==='server') {
    server=app
    admin=page
    assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isFullScreen()),false)
    await wait(admin,()=>!!document.getElementById('name').value)
    await status('closed')
    assert.equal((await admin.locator('#version').textContent()).split('·')[0].trim(), version)
    return
  }
  await windowed(app, 900, 640)
  await click(page,'#lan-menu')
  assert.equal((await page.locator('#lan-title .version').textContent()).split('·')[0].trim(), version)
  await page.evaluate(()=>{
    // Exclure la rastérisation logicielle. La physique, les menus, les
    // envois TCP et le traitement des états du jeu restent actifs.
    renderer.render=()=>{}
    renderStockView=()=>{}
    courPreparation.schedule=courPreparation.invalidate=()=>{}
    draw=()=>{dirty=false}
    const show=showLanReceipt
    window.auditReceipts=[]
    showLanReceipt=message=>{
      auditReceipts.push([message.id,lanPendingOrder?.id,message.ok])
      return show(message)
    }
  })
  clients.push(app)
  players.push(page)
}

async function start(resume=false) {
  await launch('server')
  if(!resume) {
    await admin.locator('#slot').selectOption('2')
    await admin.locator('#name').fill('Carrière test')
  }
  assert.equal(await admin.locator('#slot').inputValue(),'2')
  assert.equal(await admin.locator('#name').inputValue(),'Carrière test')
  assert.equal(await admin.locator('#password').inputValue(),'')
  await admin.locator('#password').fill(password)
  await click(admin,'#start')
  await status('lobby')
  simulation=server.windows().find(p=>p.url()==='quai07://jeu/')
  assert.ok(simulation)
  assert.ok(await simulation.evaluate(()=>serverOnly && !lanRole && !renderer.getContext()))
  assert.ok(await admin.locator('#launch').isDisabled())
  assert.ok(!(await file('serveur.json')).includes(password))
}

async function joinLobby(slot,resume=false) {
  const page=players[slot]
  if(!resume && !slot) {
    await page.locator('#lan-password').fill('mauvaise saisie')
    await click(page,'#lan-local')
    await wait(page,()=>!lanPending && /mot de passe/i.test(lanFeedback.textContent))
    assert.ok(await admin.locator('#launch').isDisabled())
  }
  await page.locator('#lan-password').fill(password)
  if(slot) await page.locator('#lan-ip').fill('127.0.0.1')
  await click(page,slot?'#lan-join':'#lan-local')
  await wait(page,()=>screenId==='salon' && !document.getElementById('salon-ready').disabled)
  assert.equal(await page.evaluate(()=>localLanSlot),slot)
  if(!resume) {
    await page.locator('#salon-name').fill(team[slot])
    if(!slot) {
      await click(page,'#salon-skin')
      await click(page,'#wd-body [data-body="1"]')
      await click(page,'#wd-save')
      assert.equal(await page.evaluate(()=>uniforms.unpack(uniforms.localCode()).body),1)
    }
  } else assert.equal(await page.locator('#salon-name').inputValue(),team[slot])
  await click(page,'#salon-ready')
  await wait(admin,([n,name])=>{
    const seat=document.querySelectorAll('#players li')[n]
    return seat.classList.contains('ready') && seat.querySelector('strong').textContent===name &&
      seat.querySelector('.ping').textContent.endsWith(' ms')
  },[slot,team[slot]])
}

async function paired() {
  await Promise.all(players.map(inGame))
  await both(names=>lanLobby.name(0)===names[0] && lanLobby.name(1)===names[1] &&
    lanTrucks().length===1 && lanTrucks()[0].slot===1-lanSelf() &&
    uniforms.current(0).body===1 && uniforms.current(1).body===0,team)
  assert.deepEqual(await Promise.all(players.map(p=>p.evaluate(()=>lanLobby.leader()))),[true,false])
  assert.ok(await simulation.evaluate(()=>uniforms.current(0).body===1 && uniforms.current(1).body===0))
}

async function walk(slot) {
  const page=players[slot]
  const read=()=>simulation.evaluate(n=>{
    const p=n?walking.remoteAt(n):walking.state
    return p && [p.x,p.z]
  },slot)
  await wait(page,()=>walking.active && !walking.state.seat)
  const initial=await read()
  await page.keyboard.down('z')
  try {
    await wait(simulation,([n,x,z])=>{
      const p=n?walking.remoteAt(n):walking.state
      return p && Math.hypot(p.x-x,p.z-z)>.16
    },[slot,...initial])
  } finally {await page.keyboard.up('z')}
  await wait(simulation,n=>!(n?walking.remoteAt(n):walking.state).speed,slot)
  await wait(page,([x,z])=>walking.state.x===x && walking.state.z===z,await read())
}

async function swipeBadge(slot) {
  const page=players[slot]
  await simulation.evaluate(i=>{
    Object.assign(walking.remoteAt(i),{x:depotPlan.left-.6-i*.9,z:depotPlan.staffZ})
    dirty=true
    sendLanState()
  },slot)
  await wait(page,()=>depotPlan.nearClock(walking.state))
  await page.keyboard.press('e')
}

async function clockIn(slot) {
  const page=players[slot]
  await wait(page,()=>walking.active && !mayWork())
  await page.keyboard.press('Tab')
  assert.ok(await page.evaluate(()=>!tablet.open && ordersToggle.hidden))
  await swipeBadge(slot)
  await wait(page,()=>!lanPendingOrder && clockInStatus().mine)
  await both(i=>{
    const c=badgeSwipe.confirmation()
    return c?.slot===i && c.name===lanLobby.players[i].name && c.outfit===uniforms.pack(uniforms.current(i))
  },slot)
}

async function shopping(slot,sku) {
  const p=players[slot]
  await p.keyboard.press('Tab')
  await click(p,'#show-shop')
  await p.locator('#qty-'+sku).fill('1')
  assert.ok(await p.locator('#buy-products').isHidden())
  await click(p,'#see-cart')
  await click(p,'#buy-products')
  await wait(p,()=>!lanPendingOrder && lanMarketNote.textContent.includes('Commande confirmée'))
  await click(p,'#close-tablet')
}

async function orders() {
  // J1 consulte le manuel en mode AFK pendant que J2 commande.
  const reader=players[0]
  await reader.keyboard.press('Escape')
  await wait(reader,()=>menu.open && document.querySelector('#menu-title').textContent==='Mode AFK')
  assert.ok(await reader.locator('#restart').isHidden())
  await click(reader,'#pause-manual')
  const before=await reader.evaluate(()=>shift.elapsed)
  await reader.locator('#pause-manual-panel input').fill('transpalette')
  await shopping(1,'PA')
  await both(()=>statement(shift.day).cash===165 && shift.supply.lots.length===2)
  await wait(reader,t=>menu.open && shift.elapsed>t && !keys.size && !walking.mask(),before)
  assert.ok(await reader.locator('#pause-manual-panel details[open]').isVisible())
  await reader.keyboard.press('Escape')
  await reader.keyboard.press('Escape')
  await wait(reader,()=>!menu.open && front.hidden)
  console.log('Mode AFK · temps et achat de J2 reçus pendant la consultation du manuel par J1 OK')
  // 165 € disponibles. Deux paniers simultanés de 120 € ne doivent
  // produire qu'un seul débit, chacun avec son propre reçu.
  await Promise.all(players.map(p=>p.evaluate(()=>{
    auditReceipts.length=0
    requestLanOrder({action:'supplies',qty:[0,0,2,0,0,0,0]})
  })))
  await both(()=>!lanPendingOrder && auditReceipts.length===1 && statement(shift.day).cash===45 &&
    shift.supply.lots.map(l=>l.qty).join()==='1,1,2')
  const replies=await Promise.all(players.map(p=>p.evaluate(()=>auditReceipts[0])))
  assert.equal(replies.filter(([,,ok])=>ok).length,1)
  for(const [id,pending] of replies) assert.equal(id,pending)
  await click(admin,'#save')
  await wait(admin,()=>document.getElementById('history').textContent.includes('Carrière enregistrée'))
  await checkSave()
  console.log('Commandes J1 et J2, achat concurrent, reçus privés et sauvegarde OK')
}

async function checkSave() {
  const data=await saveData()
  assert.deepEqual(data.dedicatedProfiles,[await identity(0),await identity(1),null,null])
  assert.deepEqual(data.shift.supply.lots.map(l=>l.qty),[1,1,2])
  assert.ok(!JSON.stringify(data).includes(password))
  await both(()=>!localStorage.getItem(saveKey) && !localStorage.getItem(lanSaveKey))
  return data
}

async function interruptions() {
  const [a,b]=players
  const before=await b.evaluate(()=>seenFrame)
  await clients[0].evaluate(()=>{
    const socket=process._getActiveHandles().find(h=>h.remotePort===47007)
    if(!socket) throw Error("Socket J1 absente")
    socket.destroy()
  })
  await departed(a)
  await wait(b,n=>lanLobby.leader() && !lanLobby.name(0) && seenFrame>n,before)
  await paired()
  console.log('Coupure TCP de J1, continuité de J2 et reconnexion automatique OK')
  await click(admin,'#players [data-slot="1"] .kick')
  await click(admin,'#confirm')
  await departed(b)
  await wait(a,()=>lanTrucks().length===0 && !lanLobby.name(1))
  await a.keyboard.press('Escape')
  await click(a,'#quit')
  await departed(a)
  await status('paused')
  const stopped=await simulation.evaluate(()=>shift.elapsed)
  await sleep(1300)
  assert.equal(await simulation.evaluate(()=>shift.elapsed),stopped)
  await departed(b)
  await b.locator('#lan-password').fill(password)
  await click(b,'#lan-rejoin')
  await inGame(b,1)
  await status('playing')
  await wait(b,t=>lanLobby.leader() && shift.elapsed>t && statement(shift.day).cash===45,stopped)
  await a.locator('#lan-password').fill(password)
  await click(a,'#lan-rejoin')
  await paired()
  console.log('Exclusion J2, arrêt automatique du temps à vide, reprise J2 puis J1 OK')
}

async function stop(nextDay=false) {
  await click(admin,'#stop')
  await click(admin,'#confirm')
  await status('closed')
  await Promise.all(players.map(departed))
  const data=nextDay?await saveData():await checkSave()
  if(nextDay) assert.equal(data.shift.day,2)
  await server.close()
  applications.delete(server)
  return data
}

async function run() {
  dir=await mkdtemp(join(tmpdir(),'quai07-serveur-'))
  try {
    await start()
    await launch('client0')
    await joinLobby(0)
    await click(players[0],'#salon-start')
    await status('playing')
    await inGame(players[0],0)
    assert.ok(await players[0].evaluate(()=>!lanTrucks().length && lanLobby.leader() && statement(shift.day).cash===200))
    await walk(0)
    assert.ok(await simulation.evaluate(()=>shift.elapsed===0 && shift.onDuty===false))
    await clockIn(0)
    await wait(players[0],()=>mayWork() && shift.elapsed>0)
    await shopping(0,'FO')
    await wait(players[0],()=>statement(shift.day).cash===180)
    console.log('Carrière dédiée · mot de passe, chef J1 seul, déplacement à pied et première commande OK')
    await launch('client1')
    await joinLobby(1)
    await paired()
    await walk(1)
    assert.ok(await simulation.evaluate(()=>mayWork(0) && !mayWork(1) && shift.elapsed>0))
    await clockIn(1)
    await both(()=>mayWork())
    console.log('Arrivée de J2 en cours de service, pseudos et tenue personnalisée de J1 OK')
    await orders()
    await interruptions()
    // Seule Clémence passe son badge de sortie. Son poste correspond au
    // pilote réseau de la place zéro sur le serveur sans interface de jeu.
    await simulation.evaluate(()=>advanceClock(closing-30*minuteMs-shift.elapsed))
    await both(()=>shift.elapsed>=closing-30*minuteMs && shift.clockOutMask===0)
    await swipeBadge(0)
    await both(()=>!lanPendingOrder && shift.clockOutMask===1 && clockedMask()===3)
    assert.ok(await simulation.evaluate(()=>clockedOutMask()===1 && shift.elapsed<closing))
    const saved=await stop()
    assert.deepEqual(saved.attendance.departures,[await identity(0)])
    await start(true)
    await joinLobby(1,true)
    await joinLobby(0,true)
    await click(admin,'#launch')
    await status('playing')
    await paired()
    await both(()=>statement(shift.day).cash===45 && shift.supply.lots.length===3)
    const resumed=await simulation.evaluate(()=>({companyId,elapsed:shift.elapsed}))
    assert.equal(resumed.companyId,saved.companyId)
    assert.ok(resumed.elapsed>=saved.shift.elapsed)
    await both(()=>shift.clockOutMask===1 && clockedMask()===3 && !('departures' in shift))
    await simulation.evaluate(()=>advanceClock(closing-shift.elapsed,true))
    await both(()=>screenId==='complete' && shift.day===1)
    assert.ok(await simulation.evaluate(()=>serverOnly && screenId==='complete' && !document.getElementById('boss-call').open))
    assert.ok(await players[0].locator('#boss-call').isHidden())
    assert.ok(await players[1].locator('#boss-call').isVisible())
    assert.ok(await players[1].locator('#next-day').isHidden())
    await players[1].evaluate(()=>lanBridge.sendLobby({next:true}))
    await sleep(350)
    assert.equal(await simulation.evaluate(()=>shift.day),1)
    // Le chef peut démarrer J2 même si Malo lit encore le rappel.
    assert.ok(await players[1].locator('#boss-call').isVisible())
    await click(players[0],'#next-day')
    await both(()=>shift.day===2 && front.hidden && marketView>0)
    await both(()=>!mayWork() && !shift.elapsed && shift.clockOutMask===0 && !document.getElementById('boss-call').open)
    console.log('Sortie de Clémence conservée, rappel réservé à Malo et changement de jour sans attente OK')
    await clockIn(0)
    await sleep(350)
    await both(()=>!mayWork() && !shift.elapsed && clockInStatus().count===1)
    await clockIn(1)
    await both(()=>mayWork() && shift.elapsed>0 && clockInStatus().count===2)
    await stop(true)
    console.log('Bilan à 18 h, autorité du chef et jour 2 enregistrés OK')
    assert.deepEqual(faults,[])
    console.log('Relance de la console, profils en ordre inverse, reprise de la carrière et arrêt propre OK')
  } catch(e) {
    if(admin && !admin.isClosed()) console.error(await admin.evaluate(()=>[
      document.getElementById('status').dataset.status,document.getElementById('details').textContent,
      document.getElementById('count').textContent]))
    throw e
  } finally {
    await Promise.allSettled([...applications].map(app=>app.close()))
    await rm(dir,{recursive:true,force:true})
  }
}

run().catch(e=>{console.error(e);process.exitCode=1})
