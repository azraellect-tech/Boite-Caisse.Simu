const {build: client} = require('../package.json')
const config = {
  ...client,
  appId: client.appId + '.serveur',
  productName: 'Quai 07 Serveur',
  extraMetadata: {main:'desktop/server.cjs'},
  files: [...client.files, 'desktop/admin.*', '!public/musique/**/*', '!public/patron.mp3', '!public/modeles/**/*',
    '!public/pbr/**/*', '!public/phase0/**/*'],
  directories: {output: 'dist/serveur'},
  win: {...client.win, artifactName:'Quai-07-Serveur-v${version}-Windows-x64.exe'}
}
module.exports = config
if (require.main === module) {
  const {build, Platform, Arch} = require('electron-builder')
  // Ce fichier contient déjà la configuration du client. Indiquer son chemin évite
  // une seconde fusion avec package.json et deux copies concurrentes de l’icône.
  build({config: __filename, targets: Platform.WINDOWS.createTarget('portable', Arch.x64), publish: 'never'})
    .catch(error=>{console.error(error);process.exitCode=1})
}
