// Les essais LAN utilisent plusieurs clients de taille fixe sur le même écran.
// Attendre la sortie du plein écran avant de demander le redimensionnement.
async function windowed(app, width, height) {
  await app.evaluate(async ({ BrowserWindow }, size) => {
    const win = BrowserWindow.getAllWindows()[0]
    if (win.isFullScreen()) {
      await new Promise(resolve => {
        win.once('leave-full-screen', resolve)
        win.setFullScreen(false)
      })
    }
    win.setSize(...size)
  }, [width, height])
}

module.exports = { windowed }
