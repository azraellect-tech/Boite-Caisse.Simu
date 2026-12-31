// Run separately from all other LAN tests. Both modes use the game's
// simulation, TCP stack and lobby on port 47007 without rasterization.
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { mkdtemp, rm, writeFile } = require('node:fs/promises')
const { join, resolve } = require('node:path')
const { tmpdir } = require('node:os')
const { setTimeout: sleep } = require('node:timers/promises')
const { parseArgs } = require('node:util')
const { _electron } = require('playwright')
const { createLan } = require('../desktop/lan.cjs')

const { values } = parseArgs({ options: {
  runs: { type:'string', default:'3' }, csv: { type:'string' }, help: { type:'boolean' }
} })
const runs = Number(values.runs)
const duration = 2000
const root = resolve(__dirname, '..')
const slots = [0,1,2,3]
const paint = ['#ffb113','#304052','#ffb113','#ca5906','#ff9508']
const ready = { ready:true, outfit:'' }

async function until(fn, label, timeout=30000) {
  const started = performance.now()
  for (;;) {
    const result = await fn()
    if (result) return result
    assert.ok(performance.now()-started < timeout, 'Délai dépassé · '+label)
    await sleep(20)
  }
}

async function windowAt(app, origin) {
  const page = await until(()=>app.windows().find(p=>p.url().startsWith(origin)),origin,60000)
  await page.waitForLoadState('domcontentloaded')
  return page
}

function client(slot, errors) {
  const p = { slot, seq:0, drive:false, frames:[], loads:new Set() }
  p.lan = createLan(event=>{
    if (event.kind==='lobby') return
    if (event.kind!=='state') return errors.push(event.kind+' J'+(slot+1))
    const s = event.state
    if (s.slot!==slot || !(s.sequence>p.seq) || (s.base && s.base!==p.seq) || !s.guest ||
        s.to!==undefined || s.toPlayerId!==undefined) errors.push('Trame incohérente J'+(slot+1))
    p.seq=s.sequence
    p.state=s
    if (!s.base) p.loads.clear()
    for (const load of s.loads) {
      if (load.active) p.loads.add(load.slot)
      else p.loads.delete(load.slot)
    }
    if (p.record) {
      const t=performance.now()
      const bytes=Buffer.byteLength(JSON.stringify(event))+1
      p.frames.push({t,bytes})
    }
  })
  p.input = request=>{
    const operator=request?{request,mask:0,foot:true,first:true,view:0,tool:'hands',yaw:0,pitch:0}:undefined
    p.lan.sendInput({keys:p.drive?['z']:[],actions:[],view:p.seq,marketView:0,repair:0,paint,operator})
  }
  return p
}

async function instrument(page) {
  await page.evaluate(()=>{
    // Measure real fixed steps, including driving, collisions and balance.
    // Avoid measuring GPU emulation on a CI host, for either mode.
    renderer.render=()=>{}
    renderStockView=()=>{}
    courPreparation.schedule=courPreparation.invalidate=()=>{}
    draw=()=>{dirty=false}
    const step=simulate
    window.auditServer={steps:[],active:false}
    simulate=function(...args) {
      if (!auditServer.active) return step(...args)
      const t=performance.now()
      const result=step(...args)
      auditServer.steps.push(performance.now()-t)
      return result
    }
  })
}

async function prepare(page, links, dedicated) {
  const wait=(fn,label)=>until(()=>page.evaluate(fn),label)
  await wait(()=>lanRole==='host' && front.hidden && lanTrucks().length===3,'entrée des quatre joueurs')
  await until(()=>links.every(p=>p.state?.others?.length===(p.slot===0?3:2)),'visibilité des quatre joueurs')
  const board=await page.evaluate(()=>{
    const people=[walking.state,...[1,2,3].map(n=>walking.remoteAt(n))]
    const boarding=people.map((p,slot)=>{
      if (!p) return false
      const spot=passages.exit(slot)
      if (!spot) throw Error('Cabine inaccessible J'+(slot+1))
      Object.assign(p,spot)
      return true
    })
    update()
    sendLanState()
    return boarding
  })
  if (!dedicated && board[0]) await page.keyboard.press('x')
  for (const p of links) if (board[p.slot]) p.input('board')
  await wait(()=>!walking.active && lanTrucks().every(t=>!t.pedestrian),'quatre conducteurs au volant')
  await page.evaluate(()=>{
    syncWarehouse(4)
    unload(5)
    while (pallets.length<144) addPallet()
    pallets.forEach((p,i)=>{
      recycle(p)
      if (i>=144) return
      const bay=bays[Math.floor(i/6)]
      Object.assign(p,{active:true,x:bay.x+(i%2?.84:-.84),z:bay.z,tier:Math.floor(i/2)%3,a:.02,bay,stored:true})
      assignShipment(p,shipment(p.id,p.mass,false))
    })
    update()
    sendLanState()
  })
  await until(()=>links.every(p=>p.loads.size===144),'réception des 144 palettes')
}

function quantiles(samples) {
  assert.ok(samples.length,'Aucun échantillon')
  const sorted=[...samples].sort((a,b)=>a-b)
  return [.5,.95,.99].map(q=>sorted[Math.ceil(q*sorted.length)-1])
}

async function trial(page, links, dedicated, trialNumber) {
  const wait=(fn,label)=>until(()=>page.evaluate(fn),label)
  await page.evaluate(()=>{
    x=-9; z=-3.7; heading=0
    for(const {slot,truck} of lanTrucks()) Object.assign(truck,{x,z:z+slot*2.8,heading})
    update()
    sendLanState()
  })
  await until(()=>links.every(p=>p.state.guest.x===-9 && !p.state.guest.velocity),'ligne de départ')
  await sleep(500)
  for(const p of links) {p.drive=true; p.input()}
  if(!dedicated) await page.keyboard.down('z')
  let start,stop,physics
  try {
    await wait(()=>velocity>0 && lanTrucks().every(t=>t.truck.velocity>0),'accélération simultanée')
    await page.evaluate(()=>{
      Object.assign(auditServer,{steps:[],active:true,start:performance.now()})
    })
    for(const p of links) {p.frames=[]; p.record=true}
    start=performance.now()
    await sleep(duration)
    stop=performance.now()
    for(const p of links) p.record=false
    physics=await page.evaluate(()=>{
      auditServer.active=false
      return {elapsed:performance.now()-auditServer.start,steps:auditServer.steps}
    })
  } finally {
    for(const p of links) {p.drive=false; p.input()}
    if(!dedicated) await page.keyboard.up('z')
  }
  await wait(()=>!velocity && x>-8 && lanTrucks().every(t=>!t.truck.velocity && t.truck.x>-8),'immobilisation')
  const positions=await page.evaluate(()=>[x,...[1,2,3].map(n=>lanTruckAt(n).x)])
  await until(()=>links.every(p=>!p.state.guest.velocity &&
    Math.abs(p.state.guest.x-positions[p.slot])<.01),'positions finales')
  for (const p of links) {
    assert.equal(p.loads.size,144)
    assert.ok(p.frames.length>=2,'Pas assez de trames J'+(p.slot+1))
  }
  if (!trialNumber) return
  const seconds=(stop-start)/1000
  const hz=slots.map(n=>{
    const p=links.find(c=>c.slot===n)
    return p?p.frames.length/seconds:null
  })
  // Compare identical endpoints J2..J4, and report J1 separately. In
  // classic mode J1 is a local player with no round trip on the wire.
  const common=links.filter(p=>p.slot!==0)
  const gaps=common.flatMap(p=>p.frames.slice(1).map((f,i)=>f.t-p.frames[i].t))
  const bytes=group=>group.reduce((sum,p)=>sum+p.frames.reduce((b,f)=>b+f.bytes,0),0)/seconds/1000
  const elapsed=physics.elapsed/1000
  const cost=physics.steps.reduce((sum,ms)=>sum+ms,0)/elapsed
  const row=[dedicated?'Dédié':'Classique',trialNumber,seconds,elapsed,144,4,links.length,
    physics.steps.length,physics.steps.length/elapsed,...quantiles(physics.steps),
    ...hz,...quantiles(gaps),Math.max(...gaps),bytes(common),bytes(links),cost]
  console.log('Essai',trialNumber,row[0],'· pas/s',row[8].toFixed(1),'· p95 physique',
    row[10].toFixed(2),'ms · J1/J2/J3/J4',hz.map(h=>h===null?'local':h.toFixed(2)).join('/'),
    'Hz · p95 intervalle J2–J4',row[17].toFixed(2),'ms ·',bytes(links).toFixed(1),'ko/s')
  return row
}

async function session(dedicated,profile) {
  const args=[root,'--user-data-dir='+profile]
  if(dedicated) args.push('--server')
  if(process.platform==='linux' && !process.env.DISPLAY)
    args.push('--ozone-platform=headless','--use-gl=angle','--use-angle=swiftshader',
      '--enable-unsafe-swiftshader','--disable-gpu-compositing')
  const app=await _electron.launch({args,chromiumSandbox:process.platform==='win32'})
  const links=[],errors=[]
  let timer
  try {
    const control=await windowAt(app,dedicated?'quai07://admin/':'quai07://jeu/')
    control.on('pageerror',e=>errors.push(e.message))
    if (dedicated) {
      await control.waitForFunction(()=>!!document.getElementById('name').value)
      await control.locator('label:has(#free)').click()
      assert.ok(await control.locator('#free').isChecked())
      await control.locator('#start').click()
      await control.locator('#status[data-status="lobby"]').waitFor({state:'attached',timeout:60000})
    } else {
      await control.locator('#lan-menu').click()
      await control.locator('#lan-host').click()
      await control.locator('#salon').waitFor({state:'visible'})
    }
    const page=dedicated?await windowAt(app,'quai07://jeu/'):control
    if (dedicated) page.on('pageerror',e=>errors.push(e.message))
    await instrument(page)
    for (let i=dedicated?0:1;i<4;i++) {
      const p=client(i,errors)
      links.push(p)
      const result=await p.lan.join('127.0.0.1',randomUUID(),'')
      assert.equal(result.slot,i,result.error)
      assert.equal(!!result.dedicated,dedicated)
      p.lan.sendLobby({...ready,name:'Pilote '+(i+1)})
    }
    if (dedicated) await control.locator('#players .ready').nth(3).waitFor({state:'attached'})
    else await control.locator('#salon-ready').click()
    await control.locator(dedicated?'#launch':'#salon-start').click({timeout:60000})
    timer=setInterval(()=>links.forEach(p=>p.input()),48)
    await prepare(page,links,dedicated)
    const rows=[]
    for(let i=0;i<=runs;i++) {
      const row=await trial(page,links,dedicated,i)
      assert.deepEqual(errors,[])
      if (row) rows.push(row)
    }
    return rows
  } catch(e) {
    if(errors.length) console.error(errors.slice(0,3))
    throw e
  } finally {
    clearInterval(timer)
    links.forEach(p=>p.lan.leave())
    await app.close()
  }
}

const header=['Mode','Essai','Durée réseau s','Durée physique s','Palettes','Conducteurs','Clients TCP',
  'Pas physiques','Pas par seconde','Pas p50 ms','Pas p95 ms','Pas p99 ms',
  'J1 Hz','J2 Hz','J3 Hz','J4 Hz','Intervalle J2-J4 p50 ms','Intervalle J2-J4 p95 ms',
  'Intervalle J2-J4 p99 ms','Intervalle J2-J4 max ms','États J2-J4 ko/s','États totaux ko/s',
  'Temps physique cumulé ms/s']

async function run() {
  if(values.help) return console.log('node tests/compare_serveur.cjs [--runs 3] [--csv chemin.csv]')
  assert.ok(Number.isInteger(runs) && runs>=1 && runs<=30,'--runs entre 1 et 30')
  const dir=await mkdtemp(join(tmpdir(),'quai07-compare-'))
  try {
    const classic=await session(false,join(dir,'classic'))
    const dedicated=await session(true,join(dir,'server'))
    const rows=[...classic,...dedicated]
    const median=(list,k)=>{
      const data=list.map(row=>row[k]).sort((a,b)=>a-b)
      const top=Math.floor(data.length/2)
      return data.length%2 ? data[top] : (data[top-1]+data[top])/2
    }
    for(const k of [8,10,22,17,20,21]) {
      const a=median(classic,k),b=median(dedicated,k)
      console.log(header[k],'· médianes',a.toFixed(2),'→',b.toFixed(2),a?((b/a-1)*100).toFixed(1)+' %':'')
    }
    if(values.csv) {
      const line=row=>row.map(v=>v==null?'':typeof v==='number' && !Number.isInteger(v)?v.toFixed(3).replace('.',','):v).join(';')
      const csv='\ufeff'+[header,...rows].map(line).join('\r\n')+'\r\n'
      await writeFile(values.csv,csv,{flag:'wx'})
      console.log('CSV enregistré',resolve(values.csv))
    }
  } finally {
    await rm(dir,{recursive:true,force:true})
  }
}

run().catch(e=>{console.error(e);process.exitCode=1})
