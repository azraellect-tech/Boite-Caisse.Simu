// Exécuté après les deux compilations, avant de distribuer les portables.
const assert = require('node:assert/strict')
const { extractFile } = require('@electron/asar')
const { copyFileSync, mkdirSync, readFileSync, statSync } = require('node:fs')
const { join } = require('node:path')
const { main, version } = require('../package.json')

const revision = process.env.GITHUB_SHA?.slice(0, 7)
assert.match(revision, /^[0-9a-f]{7}$/)
const output = 'dist/publication'
mkdirSync(output, { recursive: true })
for (const [role, dir, entry] of [
  ['Client', 'dist', main],
  ['Serveur', 'dist/serveur', 'desktop/server.cjs']
]) {
  const resources = join(dir, 'win-unpacked/resources')
  assert.deepEqual(readFileSync(join(resources, 'quai-07.ico')), readFileSync('desktop/quai-07.ico'), role)
  const asar = join(resources, 'app.asar')
  const pkg = JSON.parse(extractFile(asar, 'package.json'))
  assert.equal(pkg.version, version, role)
  assert.equal(pkg.quaiRevision, revision, role)
  assert.equal(pkg.main, entry, role)
  assert(extractFile(asar, entry).length > 0)
  const name = `Quai-07-${role}-v${version}-Windows-x64.exe`
  const exe = join(dir, name)
  assert(statSync(exe).size > 0, exe)
  copyFileSync(exe, join(output, name))
  console.log(role, version, revision, entry)
}
