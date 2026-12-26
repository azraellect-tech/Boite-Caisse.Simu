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
    await page.locator('#continue').waitFor()
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('quai07.music')).muted), true)
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('quai07.career')).shift), before)
    await page.locator('#continue').click()
    await page.locator('#shift:not([hidden])').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('#quit').click()
    const closed = desktop.waitForEvent('close')
    await page.locator('#exit').click()
    await closed
    desktop = null
    console.log('Quai 07 · lancement, trois MP3, carrière, réglages et fermeture OK')
  } finally {
    await desktop?.close()
    await rm(profile, { recursive: true, force: true, maxRetries: 5 })
  }
}

testDesktop().catch(error => {
  console.error(error)
  process.exitCode = 1
})
