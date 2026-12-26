const assert = require('node:assert/strict')
const { mkdtemp, rm } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const { createConnection } = require('node:net')
const { _electron } = require('playwright')

async function testLan() {
  const root = resolve(__dirname, '..')
  const target = process.argv[2] && resolve(process.argv[2])
  const executablePath = target?.endsWith('.exe') ? target : undefined
  const headless = process.platform === 'linux' && !process.env.DISPLAY
  const profiles = []
  const apps = []
  const errors = []
  const wait = (page, condition, argument, timeout = 20000) =>
    page.waitForFunction(condition, argument, { polling: 100, timeout })
  async function open() {
    const profile = await mkdtemp(join(tmpdir(), 'quai07-lan-'))
    profiles.push(profile)
    const args = executablePath ? [] : [target || root]
    args.push(`--user-data-dir=${profile}`)
    if (headless) args.push('--ozone-platform=headless', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader')
    const app = await _electron.launch({ executablePath, args, chromiumSandbox: process.platform === 'win32' })
    apps.push(app)
    const page = await app.firstWindow()
    page.on('pageerror', error => { errors.push(error.message); if (errors.length===1) console.error(error.stack) })
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(680,460))
    await page.locator('#lan-menu').click()
    await page.evaluate(() => { renderer.shadowMap.enabled=false })
    return page
  }
  async function joinGame(page) {
    await page.locator('#lan-ip').fill('127.0.0.1')
    await page.locator('#lan-join').click()
    await wait(page, () => lanRole === 'guest' && lanOther && front.hidden)
  }

  try {
    const host = await open()
    const guest = await open()
    await guest.locator('#lan-ip').fill('8.8.8.8')
    await guest.locator('#lan-join').click()
    await wait(guest,()=>lanFeedback.textContent.includes('Saisissez l’adresse IPv4 locale'))
    await host.locator('#lan-host').click()
    await wait(host,()=>lanStatus.textContent.includes('En attente'))
    await joinGame(guest)
    assert.ok(await host.evaluate(() => !!lanPeer && !!lanModel && front.hidden))
    console.log('Connexion des deux instances OK')
    assert.equal(await host.evaluate(() => localStorage.getItem(saveKey)), null)
    assert.equal(await guest.evaluate(() => localStorage.getItem(saveKey)), null)
    await new Promise((accept, reject) => {
      const socket = createConnection({ host: '127.0.0.1', port: 47007 })
      socket.setTimeout(3000, () => socket.destroy(Error('Le troisième joueur attend toujours')))
      socket.on('error', reject)
      let response = ''
      socket.on('data', chunk => { response += chunk })
      socket.on('close', () => {
        try {
          assert.equal(JSON.parse(response).kind, 'busy')
          accept()
        } catch (error) {
          reject(error)
        }
      })
    })

    const hostX = await host.evaluate(() => x)
    const guestX = await guest.evaluate(() => x)
    await guest.keyboard.down('z')
    await wait(guest, start => x > start + .12, guestX)
    await guest.keyboard.up('z')
    assert.ok(await host.evaluate(start => lanPeer.x > start + .12, guestX))
    assert.equal(await host.evaluate(() => x), hostX)

    // Arrange a routine pickup and then verify the controls and physics
    // through the real LAN connection in both Electron processes.
    await wait(host, () => pallets.some(p => p.active && p.bill))
    const pallet = await host.evaluate(() => {
      const p = pallets.find(p => p.active && p.bill)
      x = 0
      z = 2
      Object.assign(lanPeer,{x:p.x+2,z:p.z,heading:Math.PI,velocity:0,omega:0})
      return p.id
    })
    await guest.keyboard.press('Space')
    await wait(host, id => lanPeer.cargo?.id === id && cargo === null, pallet)
    await wait(guest, id => cargo?.id === id, pallet)
    console.log('Manœuvre et palette partagée OK')

    await host.evaluate(() => {
      const p = lanPeer.cargo
      const dock = exits.find(d => d.id === p.bill.dock)
      Object.assign(lanPeer,{x:dock.x-p.v,z:dock.z+p.u,heading:-Math.PI/2,velocity:0,omega:0})
      Object.assign(p,{x:dock.x,z:dock.z,a:lanPeer.heading+p.angle})
    })
    await guest.keyboard.press('Space')
    await wait(host, () => exits.some(d => d.load) && !lanPeer.cargo)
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
    console.log('Expédition et compteur partagé OK')

    await guest.keyboard.press('Escape')
    await guest.locator('#quit').click()
    await wait(host, () => !lanPeer && delivered === 1)
    await joinGame(guest)
    await wait(guest, () => delivered === 1)
    await host.keyboard.press('Escape')
    await host.locator('#quit').click()
    await wait(guest,()=>lanFeedback.textContent.includes('connexion a été interrompue'))
    assert.deepEqual(errors, [])
    console.log('LAN · deux pilotes, prise, expédition partagée, session pleine et reconnexion OK')
  } finally {
    await Promise.allSettled(apps.map(app => app.close()))
    await Promise.all(profiles.map(profile => rm(profile, { recursive: true, force: true, maxRetries: 5 })))
  }
}

testLan().catch(error => {
  console.error(error)
  process.exitCode = 1
})
