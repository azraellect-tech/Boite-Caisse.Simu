const assert = require('node:assert/strict')
const { mkdtemp, readFile, rm } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const { _electron } = require('playwright')

// Playwright envoie les touches de page au rendu. Pour tester F11, passer par
// la fenêtre Electron, comme le fait le clavier physique avant la page.
async function checkDisplay(desktop, firstLaunch) {
  if (process.platform === 'linux' && !process.env.DISPLAY) return
  const isFullScreen = () => desktop.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].isFullScreen())
  assert.equal(await isFullScreen(), true, 'Plein écran attendu au lancement')
  for (const expected of firstLaunch ? [false, true, false] : [false]) {
    await desktop.evaluate(async ({ BrowserWindow }, entering) => {
      const win = BrowserWindow.getAllWindows()[0]
      win.focus()
      win.webContents.focus()
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error('F11 sans changement de mode')), 5000)
        win.once(entering ? 'enter-full-screen' : 'leave-full-screen', () => {
          clearTimeout(timer)
          resolve()
        })
        for (const type of ['keyDown', 'keyUp']) win.webContents.sendInputEvent({type, keyCode:'F11'})
      })
    }, expected)
    assert.equal(await isFullScreen(), expected)
  }
  console.log(firstLaunch ? 'Démarrage plein écran et bascule F11 OK' : 'Plein écran rétabli après relance OK')
}

async function testDesktop() {
  const profile = await mkdtemp(join(tmpdir(), 'quai07-test-'))
  const target = process.argv[2] && resolve(process.argv[2])
  const executablePath = target?.endsWith('.exe') ? target : undefined
  const args = executablePath ? [] : [target || resolve(__dirname, '..')]
  args.push(`--user-data-dir=${profile}`)
  if (process.platform === 'linux' && !process.env.DISPLAY) {
    args.push('--ozone-platform=headless', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader')
  }
  const options = { executablePath, args, chromiumSandbox: process.platform === 'win32' }
  let desktop
  try {
    desktop = await _electron.launch(options)
    let page = await desktop.firstWindow()
    if (process.platform === 'win32') {
      const loaded = await desktop.evaluate(({ app, nativeImage }) => {
        const folder = app.isPackaged ? process.resourcesPath : app.getAppPath() + '/desktop'
        return !nativeImage.createFromPath(folder + '/quai-07.ico').isEmpty()
      })
      assert.ok(loaded, 'Icône de la fenêtre introuvable ou illisible')
    }
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    // The menu markup can be visible while Electron is still loading the
    // scripts that set the version and attach the controls.
    await page.waitForURL('quai07://jeu/', { waitUntil: 'domcontentloaded' })
    await page.locator('#career').waitFor()
    await checkDisplay(desktop, true)
    assert.equal(page.url(), 'quai07://jeu/')
    const version='v'+require('../package.json').version
    const revision=await page.evaluate(()=>window.quaiLan.revision)
    const info=await page.evaluate(()=>window.quaiLan.benchmarkInfo())
    assert.ok(info.cpu && info.ram>0 && info.system && info.launch>0)
    if (executablePath && process.env.GITHUB_SHA) assert.equal(revision,process.env.GITHUB_SHA.slice(0,7))
    assert.equal(await page.locator('#front > .version').innerText(),version+(revision?' · '+revision:''))
    assert.equal(await page.title(),'Quai 07 · '+version)
    assert.equal(await page.locator('meta[name=quai-version]').getAttribute('content'),version.slice(1))
    assert.equal(await page.evaluate(() => typeof require), 'undefined')
    assert.ok(await page.locator('#continue').isDisabled())
    assert.deepEqual(await page.evaluate(async () => {
      const audio = new AudioContext()
      try {
        const files = Object.values(document.querySelector('#soundtrack').dataset)
        return await Promise.all(files.map(async file => {
          const response = await fetch(file)
          if (!response.ok) throw Error(`Piste introuvable ${file}`)
          const track = await audio.decodeAudioData(await response.arrayBuffer())
          return track.duration > 10
        }))
      } finally {
        await audio.close()
      }
    }), [true, true, true, true])

    await page.keyboard.press('F10')
    await page.selectOption('#bench-size','720')
    await page.locator('#bench-start').click()
    await page.waitForFunction(()=>document.querySelector('#bench-status').textContent.startsWith('1/4 · Cabine · 144 palettes · 8.0 · Initiale'),null,{timeout:60000})
    await page.keyboard.press('Escape')
    await page.locator('#bench iframe').waitFor({state:'detached'})
    assert.ok(await page.evaluate(()=>pallets.length===freeLoads && !localStorage.getItem('quai07.career')))
    await page.locator('#options').click()
    await page.locator('#music-muted').check()
    await page.keyboard.press('Escape')
    await page.locator('#career').click()
    await page.locator('#begin').click()
    assert.equal(await page.locator('header .version').innerText(),version)
    assert.ok(await page.evaluate(()=>driving() && staffHall.near(walking.state) &&
      yard.current()==='elec' && x===yard.home().x && z===yard.home().z))
    await page.waitForFunction(()=>graphics.enhanced && film.profile==='ultra' && film.fx.ao==='gtao' && film.name==='AgX' && indirect.enabled && workshop.active,null,{timeout:60000})
    await page.keyboard.press('t')
    await page.keyboard.press('Tab')
    assert.ok(await page.evaluate(()=>!tablet.open && shift.elapsed===0 && ordersToggle.hidden))
    await page.evaluate(()=>Object.assign(walking.state,{x:depotPlan.left-1.10,z:depotPlan.staffZ}))
    await page.keyboard.press('e')
    await page.waitForFunction(()=>shift.elapsed>0 && mayWork())
    await page.keyboard.press('Escape')
    const before = await page.evaluate(() => JSON.parse(localStorage.getItem('quai07.career')).shift)
    assert.equal(before.day, 1)
    assert.ok(before.elapsed > 0)
    assert.deepEqual(errors, [])

    await desktop.close()
    desktop = await _electron.launch(options)
    page = await desktop.firstWindow()
    page.on('pageerror', error => errors.push(error.message))
    await page.waitForURL('quai07://jeu/', { waitUntil: 'domcontentloaded' })
    await page.locator('#continue').waitFor()
    await checkDisplay(desktop, false)
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('quai07.music')).muted), true)
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('quai07.career')).shift), before)
    await page.locator('#continue').click()
    await page.locator('#shift:not([hidden])').waitFor()
    assert.ok(await page.evaluate(()=>driving() && depotPlan.nearClock(walking.state) && mayWork() &&
      yard.current()==='elec' && x===yard.home().x && z===yard.home().z))
    async function readExport(button,name) {
      const destination=join(profile,name)
      await desktop.evaluate(({ BrowserWindow },path)=>{
        const win=BrowserWindow.getAllWindows()[0]
        win.exported=new Promise(resolve=>{
          const timer=setTimeout(()=>resolve('Export bloqué'),15000)
          win.webContents.session.once('will-download',(_,item)=>{
            const name=item.getFilename()
            item.setSavePath(path)
            item.once('done',(_,state)=>{
              clearTimeout(timer)
              resolve([name,state])
            })
          })
        })
      },destination)
      await button.click()
      const exported=await desktop.evaluate(({ BrowserWindow })=>BrowserWindow.getAllWindows()[0].exported)
      assert.deepEqual(exported,[name,'completed'])
      return readFile(destination,'utf8')
    }
    await page.keyboard.press('Tab')
    await page.locator('#show-campaign').click()
    const csv=await readExport(page.locator('#campaign-tab [data-export-pace]'),'Quai-07-Progression-Solo-J1.csv')
    const rows=csv.trim().split(/\r?\n/)
    assert.equal(rows.length,5)
    assert.ok(rows.slice(1).every(row=>row.startsWith(`${version.slice(1)};${revision || ''};Solo;Complet;`)))
    assert.ok(rows.at(-1).includes(';Rachat du dépôt;En cours;'))
    await page.locator('#close-tablet').click()
    console.log('Tablette, export CSV solo et quatre jalons OK')
    await page.keyboard.press('Escape')
    assert.ok(await page.locator('#pause-trial-equipment').isHidden())
    await page.locator('#quit').click()
    const savedCareer=await page.evaluate(()=>localStorage.getItem('quai07.career'))
    await page.locator('#options').click()
    await page.locator('#solo-saves').click()
    const json=await readExport(page.locator('#saves-list button').first(),`Quai-07-${version}-Solo-J1.json`)
    assert.equal(json,savedCareer)
    await page.locator('#close-saves').click()
    await page.keyboard.press('Escape')
    await page.locator('#start').click()
    await page.evaluate(()=>{
      if(!staffHall.near(walking.state) || x!==yard.home().x || z!==yard.home().z)
        throw Error('Arrivée à l’accueil')
      Object.assign(walking.state,passages.exit())
    })
    await page.keyboard.press('x')
    await page.waitForFunction(()=>!walking.active,null,{timeout:60000})
    assert.ok(await page.evaluate(()=>wide===driverView && driving()))
    assert.equal(await page.locator('#battery-meter').count(),0)
    assert.ok(await page.evaluate(()=>lcd.visible && dialEnergy().value==='∞'))
    await page.keyboard.press('Escape')
    await page.locator('#pause-trial-equipment').click()
    assert.equal(await page.locator('[data-trial-part]').count(),await page.evaluate(()=>personalEquipment.size))
    for (const id of ['sideshift','tilt','forkcam','traction','regen','battery'])
      await page.locator(`[data-trial-part="${id}"]`).check()
    assert.ok(await page.locator('#trial-battery').isChecked())
    assert.ok(await page.evaluate(()=>batteryCapacity()===150 && charger.visible && multiplier('traction')===1.25))
    await page.locator('#trial-equipment-play').click()
    await page.waitForFunction(()=>dialState.includes('BATTERIE') && dialState.includes('100,0 %'))
    const result=await page.evaluate(()=>{
      x=0;z=4;heading=0;shift.energy=80;velocity=0
      keys.add('k')
      for(let i=0;i<130;i++) simulate(physicsStep)
      keys.clear()
      velocity=3.5
      for(let i=0;i<100;i++) simulate(physicsStep)
      update()
      return {offset:sideShift,recovered:trialRecovered,velocity}
    })
    assert.equal(result.offset,.15)
    assert.ok(result.recovered>0 && result.velocity===0)
    assert.ok(await page.evaluate(()=>{
      x=chargeX
      z=chargeZ
      const previousEnergy=shift.energy
      simulate(physicsStep)
      if(charging() || shift.energy!==previousEnergy) return false
      recharge.restore({state:'connected',guest:false,x,z,heading})
      simulate(physicsStep)
      return charging() && shift.energy>previousEnergy
    }))
    await page.keyboard.press('Escape')
    await page.locator('#pause-trial-equipment').click()
    assert.ok(await page.locator('[data-trial-part="sideshift"]').isDisabled())
    assert.match(await page.locator('#trial-battery-data').innerText(),/Récupérées au freinage 0,08/)
    await page.locator('[data-trial-part="traction"]').uncheck()
    assert.ok(await page.evaluate(()=>multiplier('traction')===1))
    await page.keyboard.press('Escape')
    await page.locator('#resume').click()
    await page.keyboard.press('v')
    await page.keyboard.press('Escape')
    await page.locator('#restart').click()
    // Depuis la 17.7.20, recommencer le service libre remet le cariste
    // à l'accueil et son E25 sur la place 01, même après un changement de vue.
    assert.ok(await page.evaluate(()=>driving() && walking.state?.first && staffHall.near(walking.state) &&
      yard.current()==='base' && x===yard.home().x && z===yard.home().z && heading===yard.home().heading))
    assert.ok(await page.evaluate(()=>purchases.has('sideshift') && !sideShift && trialBattery && !trialRecovered))
    await page.keyboard.press('Escape')
    await page.locator('#quit').click()
    assert.equal(await page.evaluate(()=>localStorage.getItem('quai07.career')),savedCareer)
    assert.deepEqual(errors, [])
    const closed = desktop.waitForEvent('close')
    // Electron may close the window before Playwright receives the click result.
    try {
      await page.locator('#exit').click()
    } catch (error) {
      if (!page.isClosed() || !error.message.includes('has been closed')) throw error
    }
    await closed
    desktop = null
    console.log('Quai 07 · lancement, quatre MP3, carrière, équipement d’essai, réglages et fermeture OK')
  } catch (error) {
    if (desktop && process.env.RUNNER_TEMP) await Promise.allSettled(desktop.windows().map((page,i)=>
      page.screenshot({path:join(process.env.RUNNER_TEMP,`quai-desktop-${i}.png`),timeout:5000})))
    throw error
  } finally {
    await desktop?.close()
    await rm(profile, { recursive: true, force: true, maxRetries: 5 })
  }
}

testDesktop().catch(error => {
  console.error(error)
  process.exitCode = 1
})
