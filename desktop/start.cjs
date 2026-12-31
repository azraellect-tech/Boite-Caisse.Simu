// Les deux portables utilisent des points d’entrée distincts. En développement
// on peut aussi ouvrir la console avec npm start -- --server.
if (!require('electron').app.isPackaged && process.argv.includes('--server')) require('./server.cjs')
else require('./main.cjs')
