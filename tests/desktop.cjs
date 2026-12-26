const assert = require('node:assert/strict')
const { mkdtemp, rm } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const { _electron } = require('playwright')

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
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.locator('#career').waitFor()
    assert.equal(page.url(), 'quai07://jeu/')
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
    }), [true, true, true])

    await page.locator('#options').click()
    await page.locator('#music-muted').check()
    await page.keyboard.press('Escape')
    await page.locator('#career').click()
    await page.locator('#begin').click()
    await page.locator('#skip').click()
    await page.keyboard.press('Escape')
    const before = await page.evaluate(() => JSON.parse(localStorage.getItem('quai07.career')).shift)
    assert.equal(before.day, 1)
    assert.ok(before.elapsed > 0)
    assert.deepEqual(errors, [])

    await desktop.close()
    desktop = await _electron.launch(options)
    page = await desktop.firstWindow()
    page.on('pageerror', error => errors.push(error.message))
    await page.locator('#continue').waitFor()
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('quai07.music')).muted), true)
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('quai07.career')).shift), before)
    await page.locator('#continue').click()
    await page.locator('#shift:not([hidden])').waitFor()
    await page.keyboard.press('Escape')
    assert.ok(await page.locator('#pause-trial-equipment').isHidden())
    await page.locator('#quit').click()
    const savedCareer=await page.evaluate(()=>localStorage.getItem('quai07.career'))
    await page.locator('#start').click()
    assert.ok(await page.locator('#battery-meter').isHidden())
    await page.keyboard.press('Escape')
    await page.locator('#pause-trial-equipment').click()
    assert.equal(await page.locator('[data-trial-part]').count(),await page.evaluate(()=>personalEquipment.size))
    for (const id of ['sideshift','tilt','forkcam','traction','regen','battery'])
      await page.locator(`[data-trial-part="${id}"]`).check()
    assert.ok(await page.locator('#trial-battery').isChecked())
    assert.ok(await page.evaluate(()=>batteryCapacity()===150 && charger.visible && multiplier('traction')===1.25))
    await page.locator('#trial-equipment-play').click()
    assert.ok(await page.locator('#battery-meter').isVisible())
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
    await page.locator('#restart').click()
    assert.ok(await page.evaluate(()=>purchases.has('sideshift') && !sideShift && trialBattery && !trialRecovered))
    await page.keyboard.press('Escape')
    await page.locator('#quit').click()
    assert.equal(await page.evaluate(()=>localStorage.getItem('quai07.career')),savedCareer)
    assert.deepEqual(errors, [])
    const closed = desktop.waitForEvent('close')
    await page.locator('#exit').click()
    await closed
    desktop = null
    console.log('Quai 07 · lancement, trois MP3, carrière, équipement d’essai, réglages et fermeture OK')
  } finally {
    await desktop?.close()
    await rm(profile, { recursive: true, force: true, maxRetries: 5 })
  }
}

testDesktop().catch(error => {
  console.error(error)
  process.exitCode = 1
})
