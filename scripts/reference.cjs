// Extraire la référence du dépôt local pour les comparaisons hors ligne.
// Les moteurs partagent les mêmes fichiers Three.js et Cannon.
const {execFileSync}=require('node:child_process')
const {mkdirSync,writeFileSync,readFileSync}=require('node:fs')
const {resolve,join}=require('node:path')
const root=resolve(__dirname,'..')
// Le jeu hors Electron, les deux portables et les exports partagent la même version.
const {version}=require('../package.json')
const lock=require('../package-lock.json')
const page=readFileSync(join(root,'public','index.html'),'utf8')
const webVersion=page.match(/<meta name="quai-version" content="([^"]+)"/)?.[1]
if (!version || lock.version!==version || lock.packages[''].version!==version || webVersion!==version)
  throw Error('Versions différentes dans package.json, package-lock.json ou public/index.html')
const rev='9e774185861aa5a7749cd533733d77a020bc7a51'
const dir=join(root,'public','phase0')
const source=file=>execFileSync('git',['show',rev+':public/'+file],{cwd:root,encoding:'utf8'}).replaceAll('\r\n','\n')
function replace(text,old,substitute){
  if(!text.includes(old)) throw Error('Référence incompatible · '+old)
  return text.replace(old,substitute)
}
for(const file of ['three.min.js','cannon.min.js']){
  if(source(file)!==readFileSync(join(root,'public',file),'utf8').replaceAll('\r\n','\n'))
    throw Error('Bibliothèque différente · '+file)
}
// Le cadre F10 dimensionne le canevas et pilote les images. Il ne lance
// aucun menu, son ou chargement de carrière dans cette ancienne version.
let game=replace(source('jeu.js'),'new ResizeObserver(([entry])=>{','if(false) new ResizeObserver(([entry])=>{')
game=replace(game,"readCareer()\nshowScreen('choices',suspended?'continue':'career')",'')
const html=replace(source('index.html'),'</html>',
  '<script src="../validation.js"></script>\n<script src="../mesures.js"></script>\n</html>')
  .replace('src="three.min.js"','src="../three.min.js"')
  .replace('src="cannon.min.js"','src="../cannon.min.js"')
  .replaceAll('accueil.webp','../accueil.webp').replaceAll('musique/','../musique/')
  .replace('</style>','.bench-scene body>*:not(canvas){display:none!important}.bench-scene canvas{width:100vw;height:100vh}</style>')
mkdirSync(dir,{recursive:true})
for(const file of ['matieres.js','eclairage.js','lan.js']) writeFileSync(join(dir,file),source(file))
writeFileSync(join(dir,'jeu.js'),game)
writeFileSync(join(dir,'index.html'),html)
console.log('Moteur de référence de la phase 0 · '+rev)
