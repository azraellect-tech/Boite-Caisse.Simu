// The local look belongs to the player, independently of the current
// career, vehicle, save slot and role in a network session.
const uniforms=(()=>{
  const skin=[0xffd9b8,0xe9aa80,0xd48b63,0xb57451,0x895034,0x5e3428]
  const hair=[0x302529,0x65402d,0xbc6c39,0xf6ce88,0xdee5e9,0x1b819b]
  const canWearLongHair=look=>look.body===1 && [0,1,4,5,6,7,8,9,12,17,18].includes(look.head[0])
  const parts=['head','top','legs','shoes','gloves','scanner']
  const names={
    set:'Quai 07|Mécano|Pompier|Pilote de rallye|Marin|Montagnard|Jardinier|Chef de cuisine|Cow-boy|Détective|Astronaute|Disco|Pirate|Ninja|Grenouille|Canard|Carton express|Roi du quai|Plage',
    head:'Casque 07|Casquette atelier|Casque incendie|Intégral rallye|Bachi à pompon|Bonnet des cimes|Chapeau de paille|Toque du chef|Stetson|Feutre privé|Casque orbital|Afro étoilée|Tricorne|Cagoule furtive|Capuche grenouille|Bec de canard|Colis sur tête|Couronne|Casquette de plage',
    top:'Gilet de quai|Veste atelier|Veste feu|Blouson rallye|Marinière|Doudoune|Salopette|Veste du chef|Gilet western|Trench|Scaphandre|Veste à paillettes|Capitaine|Kimono|Ventre de grenouille|Plumage|Emballage|Manteau royal|Torse nu',
    legs:'Cargo 07|Bleu de travail|Surpantalon feu|Pantalon de piste|Pont rayé|Fuseau de ski|Toile de jardin|Pied-de-poule|Chaps|Prince de Galles|Jambes orbitales|Patte d’éléphant|Corsaire|Hakama|Pattes amphibies|Pattes de canard|Cartonnage|Culotte de cour|Slip de bain',
    shoes:'Rangers 07|Baskets d’atelier|Bottes feu|Bottines rallye|Chaussures de pont|Après-ski|Bottes de jardin|Sabots|Santiags|Richelieus|Bottes orbitales|Plateformes|Bottes de pirate|Tabi|Palmes grenouille|Pieds palmés|Boîtes à pieds|Souliers royaux|Tongs',
    gloves:'Atelier 07|Clé plate|Pare-feu|Drapeau à damier|Matelot|Flocon|Main verte|Manique Vichy|Étoile du shérif|Pied-de-poule|Orbite|Boule à facettes|Tête de mort|Shuriken|Nénuphar|Pattes palmées|Fragile|Couronne|Mains nues',
    scanner:'Optique 07|Turbo V8|Lance à eau|Pole position|Sous-marin|Téléphérique|Pousse minute|Grille-pain|Saloon|Inspecteur|Fusée|Boîte de nuit|Coffre au trésor|Lame furtive|Croâ-code|Coin-coin|Colis surprise|Sceptre|Seau de plage'
  }
  for(const name in names) names[name]=names[name].split('|')
  const beach={head:'Chapeau de paille',top:'Haut de bikini',legs:'Bas de bikini'}
  function label(key,id,body) {
    return (id===18 && body && beach[key]) || names[key][id]
  }
  // Fabric / trim. The six pairs are coordinated, but deliberately
  // different across the hat, coat, trousers, footwear, gloves and reader.
  const palettes=[
    'ffbb10 ffa014 d4ed29 20384f 20384f 345570 182434 58778b 3d5e77 ff9916 ff7617 152635',
    '17667a f68430 127584 f39b36 174965 2a8694 174353 fbaf50 205771 ff8126 e16024 226276',
    'e4332e ffe566 c52f27 ffdf44 303443 fdda35 1a2336 ffba13 393d46 ffe438 f12b31 ffde4a',
    '1a63da e8f7ff 215bd2 f0faff 21499c f9ffff ef4440 f0f9ff 215ad5 ffffff 254fdd fff9ed',
    'fff7d9 183e78 fff6dc 18518a 1c4777 e4ebea 553320 f5f1d6 2864a5 f6f2d5 ffbd18 1e4c85',
    'ed7037 fde5b7 77cfeb ff6514 203e76 71cbec 474c69 ff892e 22529f c1eefa ff7114 3164a0',
    'edbe69 2d7845 428551 f5e6bf 3a6942 769352 25452d ecd375 468649 ffb840 208556 ffbf1d',
    'fffaf0 c33630 ffefd7 c33831 272c39 fbeccb 192737 f0e8d9 d23b3e fff2dc edce8f d83023',
    '8c4827 f0bd66 a95a29 f7e3b4 335e8b 93442b 74341d e6b462 855528 ffbd29 95532e f7bf57',
    '755644 392b2c c79c68 513b31 483c3b c2a67a 4f2a22 ad814e 4b382d c69a68 c69a68 392b2c',
    'fafafa 2167c6 edf6fd 3268be d9e8ef 316be8 f1f4ec 255897 2656a8 f4f8ff e9eff8 3d69df',
    '3b2534 ffd25c af27c3 ffd044 8122a2 eeb437 ffd456 c83499 9125c5 ffe173 982bdd 28f5db',
    '332236 ecc459 9e2234 e6b452 433447 b53341 4f3026 e6b452 9d252c efc875 8e471d ffca56',
    '202b41 cf2945 253042 eb2a40 1c253e 404d65 182334 bd2e40 232840 d92f3b 2f3c53 ff2c42',
    '73c84a ecf38d 5abe58 dcf082 53a353 b4e566 49a538 edf56b 68ae3b d4ee58 6dc545 ffcc3c',
    'ffdf33 ff8521 ffd83e fff4c3 ff9e1d ffce3b fb831c ffd337 f5c433 fd721b ffde28 ff831c',
    'c68b4c f7d881 d39c58 f0c78a b97a3c fce092 ca864a f9d893 aa723f fbedbd b87836 fecc67',
    'ffd246 ac1a47 891f61 f7be35 592150 edba42 712345 f7bd38 911848 f4c53d eaa32b b71c53',
    '028b9a ffcf55 028b9a ffcf55 028b9a ffcf55 028b9a ffcf55 e74056 000000 ffbc2b 098897'
  ].map(row=>row.split(' ').map(value=>parseInt(value,16)))
  // Bare hands take their skin from the face. The two glove fields
  // store polish colour and a separate on/off flag (black is valid).
  const coral='edbe69 e74056 e74056 fff1cf e74056 fff1cf e74056 fff1cf e74056 000001 ffbc2b 098897'
    .split(' ').map(value=>parseInt(value,16))
  function outfit(id,guest=false,body=0) {
    const colors=id===18 && body?coral:palettes[id]
    const look=Object.fromEntries(parts.map((key,i)=>[key,[id,colors[2*i],colors[2*i+1]]]))
    if(!id && guest) {
      look.head[1]=0x188cef
      look.top[1]=0x19d6f1
    }
    look.face=[2,body?3:0,0]
    look.body=body
    look.longHair=false
    look.hairColor=null
    return look
  }
  const hex=n=>n.toString(16).padStart(6,'0')
  const pack=look=>parts.map(key=>{
    const [id,dye,piping]=look[key]
    return String(id).padStart(2,'0')+hex(dye)+hex(piping)
  }).join('')+look.face.join('')+(look.body??0)+(look.longHair?'w':'')+
    (look.hairColor==null?'':'#'+hex(look.hairColor))
  // 17.7.19 omitted the body selector. Keep all existing codes intact,
  // appending only a wavy cut (female) and/or a custom dye when used.
  const valid=s=>typeof s==='string' && s.length>=87 && s.length<=96 &&
    (s.slice(56,58)!=='18' || /^00000[01]$/.test(s.slice(64,70))) &&
    /^(?:(?:0[0-9]|1[0-8])[a-f0-9]{12}){6}[0-5][0-5][0-3](?:(?:0|1w?)(?:#[a-f0-9]{6})?)?$/.test(s)
  function unpack(s) {
    if(!valid(s)) return null
    const look=Object.fromEntries(parts.map((key,index)=>{
      const i=index*14
      return [key,[+s.slice(i,i+2),parseInt(s.slice(i+2,i+8),16),parseInt(s.slice(i+8,i+14),16)]]
    }))
    look.face=s.slice(84,87).split('').map(Number)
    look.body=Number(s[87]??0)
    look.longHair=s[88]==='w'
    look.hairColor=s.includes('#')?parseInt(s.slice(-6),16):null
    return look
  }
  const store='quai07.vestiaire.v1'
  let local=null,previous
  const visitors=[],received=[]
  // Les aperçus du vestiaire peuvent aussi tourner hors du jeu et du LAN.
  const slot=guest=>typeof lanSlot==='function'?lanSlot(guest):Number(guest)
  const self=()=>typeof lanSelf==='function'?lanSelf():Number(typeof lanRole!=='undefined' && lanRole==='guest')
  const defaults=[outfit(0),outfit(0,true),outfit(0,true),outfit(0,true)]
  defaults[2].head[1]=0x15a168
  defaults[2].top[1]=0x4bd379
  defaults[3].head[1]=0x8e54bc
  defaults[3].top[1]=0xba8bf3
  try { local=unpack(localStorage.getItem(store)) } catch {}
  function current(guest) {
    const i=slot(guest)
    return (i===self() && !window.quaiLan?.server?local:visitors[i]) || defaults[i]
  }
  function apply(look) {
    const s=pack(look)
    if(!valid(s)) throw Error('Tenue invalide')
    local=unpack(s)
    try { localStorage.setItem(store,s);return true } catch {return false}
  }
  // Dans le salon, le numéro du poste est déjà connu mais le rôle
  // réseau de la simulation n’est pas encore actif.
  const localCode=()=>window.quaiLan?.server?received[0]||'':local?pack(local):''
  const defaultCode=i=>pack(defaults[i] || defaults[0])
  // Reliable LAN stream: resend on connection, a full refresh or an edit.
  function delta(full=false) {
    const code=localCode()
    if(!full && code===previous) return
    previous=code
    return code
  }
  function receive(code,i=typeof lanRemoteSlot==='function'?lanRemoteSlot():1) {
    if(code===undefined || code===received[i] || (code!=='' && !valid(code))) return false
    received[i]=code
    visitors[i]=unpack(code)
    return true
  }
  function code(i) { return i===self()?localCode():received[i]||'' }
  function drop(i) { visitors[i]=received[i]=undefined }
  function reset() { visitors.length=received.length=0;previous=undefined }
  return {skin,hair,canWearLongHair,parts,names,label,outfit,hex,valid,pack,unpack,current,apply,slot,delta,receive,code,localCode,defaultCode,drop,reset}
})()
