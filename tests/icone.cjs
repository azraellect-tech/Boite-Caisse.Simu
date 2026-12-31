// node tests/icone.cjs [portable.exe] ["win-unpacked/Quai 07.exe"]
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { Data, NtExecutable, NtExecutableResource, Resource } = require('resedit')

const source = require('../package.json').build.win.icon
assert.equal(source, 'desktop/quai-07.ico')
const sizes = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]

// Dans les répertoires ICO et RT_GROUP_ICON, 0 représente 256 pixels.
function images(items, name) {
  const result = new Map()
  for (const item of items) {
    const size = item.width || 256
    const label = name + ' · ' + size + ' px'
    assert(item.isRaw(), label + ' · PNG attendu')
    assert.equal(item.height || 256, size, label)
    assert.equal(item.bitCount, 32, label)
    const png = Buffer.from(item.bin)
    assert.equal(png.toString('hex', 0, 16), '89504e470d0a1a0a0000000d49484452', label)
    assert.equal(png.readUInt32BE(16), size, label)
    assert.equal(png.readUInt32BE(20), size, label)
    assert.equal(png.readUInt16BE(24), 0x0806, label + ' · RGBA 8 bits attendu')
    assert.equal(png.toString('ascii', png.length - 8, png.length - 4), 'IEND', label)
    assert(!result.has(size), label + ' · doublon')
    result.set(size, png)
  }
  assert.deepEqual([...result.keys()].sort((a, b) => a - b), sizes, name)
  return result
}

const ico = Data.IconFile.from(readFileSync(join(__dirname, '..', source)))
const expected = images(ico.icons.map(icon => icon.data), source)
console.log(source, '· PNG RGBA vérifiés en', sizes.join(', '), 'px')
for (const path of process.argv.slice(2)) {
  const exe = NtExecutable.from(readFileSync(path), { ignoreCert: true })
  const { entries } = NtExecutableResource.from(exe)
  const [group] = Resource.IconGroupEntry.fromEntries(entries)
  assert(group, path + ' · groupe d’icônes introuvable')
  // NSIS peut réordonner les ressources. Comparer les PNG par taille.
  const actual = images(group.getIconItemsFromEntries(entries), path)
  for (const size of sizes)
    assert(actual.get(size).equals(expected.get(size)), path + ' · icône différente à ' + size + ' px')
  console.log(path, '· icône principale identique au fichier ICO')
}
