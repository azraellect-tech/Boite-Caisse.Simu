// Régénération facultative à partir de l'illustration originale avec ImageMagick 7.
// La compilation Windows utilise directement l'ICO versionné.
const { execFileSync } = require('node:child_process')
const { writeFileSync } = require('node:fs')
const { resolve } = require('node:path')
const { Data } = require('resedit')

const source = resolve(__dirname, '../docs/Quai-07-E25.png')
const ico = new Data.IconFile()
for (const size of [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]) {
  const png = execFileSync('magick', [
    source, '-filter', 'Lanczos', '-resize', size + 'x' + size, '-strip', 'PNG32:-'
  ])
  ico.icons.push({ data: new Data.RawIconItem(png, size, size, 32) })
}
writeFileSync(resolve(__dirname, '../desktop/quai-07.ico'), Buffer.from(ico.generate()))
