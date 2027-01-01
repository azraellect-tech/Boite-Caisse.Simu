// Offline rig check. Use the game's own Three.js and the actual grip path.
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')
const THREE = require('../public/three.min.js')
const world = vm.createContext({ THREE, performance, window: {}, scene: new THREE.Scene(), ground: 0, pallets: [],
  innerWidth: 1280, innerHeight: 720, walking: { state: { x: 0, z: 0, face: 0 } } })
for (const name of ['tenues.js', 'coupe.js', 'visages.js', 'scanettes.js', 'gants.js', 'cariste.js', 'transpalette.js', 'borne.js', 'controle.js']) {
  vm.runInContext(readFileSync(join(__dirname, '../public', name), 'utf8'), world, { filename: name })
}
const { createOperator, operatorHands, jack, uniforms, cabFit, workGloves } = vm.runInContext('({createOperator, operatorHands, jack, uniforms, cabFit, workGloves})', world)
const camera = new THREE.PerspectiveCamera(68, 16 / 9, .04, 110)
const palm = glove => glove.localToWorld(new THREE.Vector3(0, -.331, 0))
function floorGap(model) {
  let low = Infinity
  model.updateMatrixWorld(true)
  model.traverseVisible(node => {
    if (!node.isMesh) return
    const m = node.matrixWorld.elements, points = node.geometry.attributes.position.array
    for (let i = 0; i < points.length; i += 3)
      low = Math.min(low, m[13] + m[1] * points[i] + m[5] * points[i + 1] + m[9] * points[i + 2])
  })
  return low
}
// Exercise the guest rig with the other shoulder width and the same tools.
const visitor = { ...uniforms.outfit(0, true), body: 1 }
assert.equal(uniforms.receive(uniforms.pack(visitor)), true)
for (const guest of [false, true]) {
  const { model, pose } = createOperator(guest)
  const belt = model.getObjectByName('ceinture')
  for (const tool of ['hands', 'jack', 'scanner', 'film']) {
    pose(0, 0, .1, 0, 0, 0, 0, 1, { id: 'idle', tool, progress: 0 })
    for (const [part, selected] of [['scan', 'scanner'], ['wrap', 'film']]) {
      const stowed = belt.getObjectByName(part)
      assert.equal(stowed.visible, tool !== selected)
      let copies = 0
      model.traverseVisible(node => { if (node.geometry === stowed.geometry) copies++ })
      assert.equal(copies, 1, selected)
    }
  }
  pose(0, 0, .1, 0, 0, 0, 1)
  assert.equal(belt.visible, false)
  for (const id of ['jack-grab', 'jack-release']) for (let i = 0; i <= 200; i++) {
    const progress = i / 200, t = id === 'jack-grab' ? progress : 1 - progress
    const action = { id, tool: 'jack', progress }
    pose(0, 0, 1.65 / 200, 0, -.24, 0, 0, 1, action)
    operatorHands(camera, true, guest, action)
    const grips = jack.gesture(id, progress)
    for (const [side, grip] of [[-1, grips.left], [1, grips.right]]) {
      const hand = palm(model.getObjectByName('gant' + side))
      if (t > .25 && t < .32) assert.ok(hand.x < -.18, 'Gant derrière le dos')
      if (t >= (side === 1 ? .36 : .70)) {
        assert.ok(hand.distanceTo(grip) < .005, 'Prise du timon en suivi')
        assert.ok(palm(operatorHands.view.hands[side === 1 ? 1 : 0]).distanceTo(grip) < .005, 'Prise en vue subjective')
      }
    }
  }
  const head = model.getObjectByName('casque')
  const position = () => head.getWorldPosition(new THREE.Vector3())
  for (const force of [0, .54, 1]) {
    const hit = t => pose(0, 0, 1 / 60, 0, 0, 0, 0, 1, null, { t, force, side: guest ? -1 : 1 })
    let impact
    for (const t of [0, .22, .39, .48, .55, .62, .7, .85, 1, 1.5, 2.65, 2.8, 3, 3.32, 3.54, 3.85, 4.12]) {
      hit(t)
      const gap = floorGap(model)
      assert.ok(gap > -.005 && (t < 1.5 || gap < .005), 'Appui au sol à ' + t + ' s')
      if (t === .39) assert.ok(position().x > .47, 'Projection vers l’avant')
      if (t === .7) impact = position()
      if (t === 1.5) assert.ok(position().y < .27, 'Chute au sol')
      if (t === 3.54) assert.ok(position().y > .89 && position().y < 1.24, 'Appui sur un genou')
    }
    // A client first seeing the hit mid-fall must reproduce the same pose.
    hit(.7)
    assert.ok(position().distanceTo(impact) < 1e-8)
    hit(4.2)
    assert.ok(Math.abs(floorGap(model)) < 1e-6 && position().y > 1.49)
  }
}

// Both views use the same material and the same cut for each gesture.
// Keep the socket on the tool axis when changing operator or camera.
const gloveCuts = [new Map(), new Map()]
let textile
for (const guest of [true, false]) {
  const cache = gloveCuts[uniforms.current(guest).body]
  const { model, pose } = createOperator(guest)
  const right = model.getObjectByName('Main droite')
  const left = model.getObjectByName('Main gauche')
  textile ??= right.material
  assert.ok(textile.isMeshStandardMaterial && textile.map && textile.normalMap && textile.roughnessMap)
  assert.equal(textile.metalness, 0)
  assert.equal(textile.map.colorSpace, THREE.SRGBColorSpace)
  for (const [action, style] of [
    [{ id: 'idle', tool: 'hands' }, 'free'],
    [{ id: 'idle', tool: 'scanner' }, 'scan'],
    [{ id: 'scan-1', progress: .4 }, 'scan'],
    [{ id: 'idle', tool: 'film' }, 'grip'],
    [{ id: 'service-1', progress: .5 }, 'grip'],
    [{ id: 'jack', hands: { x: .442, y: 1.09, z: .164 } }, 'bar'],
    [{ id: 'idle', tool: 'hands' }, 'free']
  ]) {
    pose(.25, 1, .1, 0, -.2, 0, 0, 1, action)
    operatorHands(camera, true, guest, action)
    const { root, tool } = operatorHands.view
    const fps = root.getObjectByName('Main droite')
    assert.equal(fps.layers.mask, 2)
    assert.equal(right.layers.mask, 1)
    assert.equal(fps.geometry, right.geometry)
    for (const hand of [left, right, fps, root.getObjectByName('Main gauche')]) {
      assert.equal(hand.material, textile)
      assert.ok(Math.abs(hand.quaternion.length() - 1) < 1e-6)
    }
    const geometry = right.geometry
    if (cache.has(style)) assert.equal(cache.get(style), geometry)
    else {
      assert.ok(![...cache.values()].includes(geometry), style)
      cache.set(style, geometry)
      for (const attribute of Object.values(geometry.attributes)) assert.ok(attribute.array.every(Number.isFinite))
      assert.ok(geometry.index.count / 3 < 2000, 'Budget par gant')
    }
    if (tool.visible) {
      const centre = obj => obj.getWorldPosition(new THREE.Vector3())
      assert.ok(centre(fps).distanceTo(centre(tool)) < 1e-6)
      const held = model.children.find(node => node.isMesh && node.visible)
      assert.ok(centre(right).distanceTo(centre(held)) < 1e-6)
    }
  }
  operatorHands(camera, false, guest, null)
  assert.equal(operatorHands.view.root.visible, false)
}
const [broad, slim] = gloveCuts.map(cache => cache.get('free').attributes.position.array)
assert.ok(broad.some((x, i) => Math.abs(x - slim[i]) > .001), 'Deux coupes de gants distinctes')
console.log('Gants PBR, prises, caméras, timon et chutes des deux caristes vérifiés.')

// Repère du lecteur du garage. Ici seule l'impression est remplacée.
const anchor = { x: -12.75344, y: 1.33, z: 17.81531, yaw: -Math.PI / 2 + .61 }
const tag = new THREE.Group()
world.badgeArt = { anchor, card: () => tag }
for (const guest of [false, true]) {
  const { model, pose, viewpoint, dispose } = createOperator(guest)
  model.position.set(-13.015, .045, 18.37)
  model.rotation.y = 1.354
  const hand = model.getObjectByName('Main droite')
  const target = new THREE.Vector3().copy(anchor)
  for (let i = 0; i <= 108; i++) {
    const progress = i / 108
    viewpoint(i < 54, false)
    pose(0, 0, 1 / 60, .224, -.30, 0, 0, 1, { id: 'badge', progress })
    assert.equal(tag.parent, model)
    if (!i || i === 108) assert.equal(tag.visible, false)
    if (i < 13 || i > 95) continue
    assert.ok(tag.visible && hand.layers.test(camera.layers))
    const grip = hand.localToWorld(new THREE.Vector3(.049, .036, 0))
    const corner = tag.localToWorld(new THREE.Vector3(.066, .022, 0))
    assert.ok(grip.distanceTo(corner) < .001, 'Le bord du badge reste entre les doigts')
    if (Math.abs(i - 54) <= 3) {
      assert.ok(tag.getWorldPosition(new THREE.Vector3()).distanceTo(target) < .001, 'Lecture sur le capteur')
      assert.ok(tag.getWorldDirection(new THREE.Vector3()).dot(
        new THREE.Vector3(Math.sin(anchor.yaw), 0, Math.cos(anchor.yaw))) > .999, 'Badge parallèle au capteur')
    }
  }
  pose(0, 0, 1 / 60)
  assert.equal(tag.visible, false)
  assert.ok(hand.position.distanceTo(new THREE.Vector3(0, -.331, 0)) < 1e-6, 'Retour à la prise de repos')
  dispose()
  assert.equal(tag.parent, null)
}
console.log('Badge, passage au lecteur et retour en poche vérifiés sur les deux gabarits.')

function verifyHand(g, bare) {
  const { position, normal, uv } = g.attributes, indices = g.index.array
  assert.ok(indices.length / 3 < 2000, g.name)
  // UV cuts duplicate vertices. Weld positions to one micron before
  // counting connected surfaces, without modifying the game geometry.
  const points = new Map()
  const vertex = Array.from({ length: position.count }, (_, i) => {
    const key = [position.getX(i), position.getY(i), position.getZ(i)].map(x => Math.round(x * 1e6)).join()
    if (!points.has(key)) points.set(key, i)
    return points.get(key)
  })
  // Only a shared edge joins two triangles. Overlapping the palm with a
  // second closed shape, or welding a single vertex, leaves a seam.
  const parent = Array.from({ length: indices.length / 3 }, (_, i) => i)
  const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]))
  const edges = new Map(), skin = [], nails = new Set()
  for (let i = 0; i < indices.length; i += 3) {
    const face = indices.subarray(i, i + 3)
    if (bare && uv.getY(face[0]) > .75) nails.add(i / 3)
    else skin.push(...face)
    for (let j = 0; j < 3; j++) {
      const a = vertex[face[j]], b = vertex[face[(j + 1) % 3]]
      if (a === b) continue
      const edge = Math.min(a, b) * position.count + Math.max(a, b)
      if (edges.has(edge)) parent[root(i / 3)] = root(edges.get(edge))
      else edges.set(edge, i / 3)
    }
  }
  const sections = new Set(parent.map((_, i) => root(i)))
  const tips = new Set([...nails].map(root))
  assert.equal(sections.size - tips.size, 5, g.name + ' · quatre doigts et pouce solidaire de la paume')
  if (!bare) {
    // On the knitted atlas, the last quarter is the thumb, not nails.
    const palm = indices.findIndex(i => uv.getY(i) < .5)
    const thumb = indices.findIndex(i => uv.getY(i) > .75)
    assert.ok(palm >= 0 && thumb >= 0 && root(Math.floor(palm / 3)) === root(Math.floor(thumb / 3)),
      g.name + ' · raccord entre les zones de tissu du pouce et de la paume')
    const rim = new Set()
    for (const i of indices) {
      const j = vertex[i]
      if (uv.getY(i) <= .75 || uv.getY(j) >= .5) continue
      rim.add(j)
      for (let d = 0; d < 3; d++) assert.equal(normal.array[3 * i + d], normal.array[3 * j + d])
    }
    assert.equal(rim.size, 16, g.name + ' · éclairage continu sur le pourtour du pouce')
    return
  }

  // Front faces only. A nail underneath the skin cannot hit the underlying
  // finger by casting inward. Check its sides and free edge as well.
  assert.equal(tips.size, 5, g.name + ' · cinq ongles')
  const mesh = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', position).setIndex(skin))
  const ray = new THREE.Raycaster(undefined, undefined, .000001, .002)
  const vertices = new Set()
  for (const i of nails) for (const j of indices.subarray(3 * i, 3 * i + 3)) vertices.add(j)
  for (const i of vertices) {
    ray.ray.origin.fromBufferAttribute(position, i)
    ray.ray.direction.fromBufferAttribute(normal, i).negate()
    assert.ok(ray.intersectObject(mesh).length, g.name + ' · ongle extérieur à moins de 2 mm de la peau')
  }
}
for (const body of [0, 1]) {
  const shared = new Map()
  const hands = [-1, 1].map(side => {
    const sleeve = new THREE.Group()
    sleeve.geometry = { userData: { slim: body === 1 } }
    const fit = workGloves.sew(sleeve, side)
    return { fit, hand: sleeve.children[0] }
  })
  for (let id = 0; id < uniforms.names.gloves.length; id++) {
    const look = uniforms.outfit(id, false, body), kit = workGloves.dress(look.gloves, look)
    for (const style of ['free', 'press', 'pinch', 'wheel', 'bar', 'scan', 'grip', 'knob', 'plug']) {
      const pair = hands.map(({ fit, hand }) => {
        hand.material = kit.material
        fit(style)
        return hand.geometry
      })
      if (id > 0 && id < 18) {
        assert.ok(pair.every((g, i) => g === shared.get(style)[i]), style + ' · coupe commune aux gants')
        continue
      }
      if (!id) {
        shared.set(style, pair)
        const equipped = gloveCuts[body].get(style)
        if (equipped) assert.ok(pair[1] === equipped, style + ' · coupe portée en jeu')
      }
      for (const g of pair) verifyHand(g, id === 18)
      const [a, b] = pair.map(g => g.attributes.position)
      assert.equal(a.count, b.count)
      assert.ok(a.array.every((v, i) => Math.abs(v - (i % 3 === 2 ? -1 : 1) * b.array[i]) < 1e-6), style + ' · symétrie')
    }
    kit.dispose()
  }
}
console.log('18 gants et mains nues, raccord des pouces et symétrie sur neuf prises et deux morphologies vérifiés.')

// A preview must not evict a live suit or change what goes out over LAN.
uniforms.reset()
const live = createOperator.uniform
// Elbows and knees share a closed ring, even though each half is animated
// in a different local frame. Both coordinates and lighting must agree.
function verifySeams(model) {
  model.updateMatrixWorld(true)
  let joints = 0
  model.traverse(node => {
    const edge = node.geometry?.userData.edge
    if (edge === undefined) return
    const upper = node.parent
    for (const attr of ['position', 'normal']) {
      function sample(mesh, i) {
        const v = new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes[attr], i)
        return attr === 'position' ? v.applyMatrix4(mesh.matrixWorld) : v.transformDirection(mesh.matrixWorld)
      }
      for (let i = 0; i < 16; i++) {
        const distance = sample(upper, i).distanceTo(sample(node, edge + i))
        assert.ok(distance < 1e-5, [node.name, attr, i, distance].join(' '))
      }
    }
    joints++
  })
  assert.equal(joints, 4)
}
// Compare both leg panels and the elastic in pelvis coordinates. A
// silhouette can look correct at rest but split as one knee comes up.
function verifyPelvis(model, body) {
  function sample(name) {
    const mesh = model.getObjectByName(name)
    mesh.updateMatrix()
    const p = mesh.geometry.attributes.position
    return Array.from({ length: p.count }, (_, i) =>
      new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrix))
  }
  const right = sample('cuisse1'), left = sample('cuisse-1')
  const seam = right.filter(p => Math.abs(p.z) < 1e-6)
  const touches = (panel, p) => panel.some(q => q.distanceToSquared(p) < 1e-10)
  assert.ok(seam.length > 20 && seam.every(p => touches(left, p)), 'Raccord des deux jambes')
  const low = Math.min(...seam.map(p => p.y))
  assert.ok(body ? low > -.06 && low < -.04 : low > -.09 && low < -.07, 'Profondeur du bassin')
  assert.ok(seam.every(p => p.x < (body ? .10 : .12)), 'Profil du bas-ventre')
  assert.ok(seam.filter(p => p.y < low + .01).every(p => p.x < .06), 'Couture sous le bassin')
  if (!body) {
    // The added ease belongs below the elastic, clear of the leg binding.
    const front = Math.max(...seam.filter(p => p.y > -.04 && p.y < -.025).map(p => p.x))
    assert.ok(front > .113 && front < .12, 'Galbe du slip de bain masculin')
    assert.ok(seam.filter(p => p.y > .01).every(p => p.x < .116), 'Taille du slip de bain')
  }
  const edge = sample('bassin').slice(0, 65)
  assert.ok(edge.every(p => touches(left, p) || touches(right, p)), 'Bord inférieur de l’élastique')
  const base = Math.min(...sample('veste').map(p => p.y))
  assert.ok(Math.abs(base - (body ? .015 : -.015)) < 1e-5, 'Ancrage du buste en flexion')
}
// Sample the same reflective jacket, trousers and helmet in joint space.
function silhouette(model) {
  function radius(name, low, high, axis, minX = -Infinity) {
    const p = model.getObjectByName(name).geometry.attributes.position
    let extent = 0
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < low || p.getY(i) > high || p.getX(i) < minX) continue
      extent = Math.max(extent, axis === 'x' ? p.getX(i) : Math.abs(p.getZ(i)))
    }
    assert.ok(extent > 0, name)
    return extent
  }
  const rise = model.getObjectByName('ceinture').position.y
  return {
    chest: radius('veste', .30, .36, 'x'),
    waist: radius('veste', .14, .185, 'z'),
    hips: radius('bassin', rise - .09, rise - .08, 'z'),
    chin: radius('casque', 0, .019, 'z', .072) // exclude the hair behind the jaw
  }
}
function verifySkin(model) {
  const torso = model.getObjectByName('veste')
  const head = model.getObjectByName('casque')
  const skin = torso.material
  assert.equal(head.material, skin)
  assert.ok(skin.map.isDataTexture && skin.map.generateMipmaps)
  assert.equal(skin.bumpMap, skin.roughnessMap)
  assert.equal(skin.metalnessMap, skin.roughnessMap)
  const { data: tint, width, height } = skin.map.image
  const packed = skin.roughnessMap.image.data
  assert.equal(tint.length, packed.length)
  // Sample the actual skin UVs, not just unused areas of the atlas.
  for (const [part, label] of [[torso, 'Torse'], [head, 'Visage'],
    [model.getObjectByName('cuisse1'), 'Cuisse']]) {
    const uv = part.geometry.attributes.uv
    const pigment = new Set(), roughness = new Set(), bump = new Set()
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i), v = uv.getY(i)
      if (u <= .25 && v <= .5) continue // clothing, eyes and accessories
      assert.ok(u >= 0 && u < 1 && v >= 0 && v < 1, label)
      const k = 4 * (Math.floor(v * height) * width + Math.floor(u * width))
      pigment.add(tint[k + 1])
      bump.add(packed[k])
      roughness.add(packed[k + 1])
      assert.equal(packed[k + 2], 0, label + ' sans reflet métallique')
    }
    assert.ok(pigment.size > 12 && roughness.size > 15 && bump.size > 12, label)
  }
  // The recolourable waistband must not pick up a second skin tint.
  const belt = model.getObjectByName('bassin').geometry.attributes.uv
  for (let i = 0; i < belt.count; i++) {
    const k = 4 * (Math.floor(belt.getY(i) * height) * width + Math.floor(belt.getX(i) * width))
    assert.equal(tint[k] + tint[k + 1] + tint[k + 2], 765)
  }
}
// Check the maps on real garment vertices. A packed texture can exist
// even if a mesh is accidentally mapped to the original flat strip.
const { uniformTiles, uniformRects } = vm.runInContext('({uniformTiles, uniformRects})', world)
function verifyWorkwear(model) {
  const { width, data } = model.getObjectByName('veste').material.roughnessMap.image
  for (const [part, finishes] of [
    ['veste', ['mesh', 'tape', 'stitch', 'metal']],
    ['cuisse1', ['canvas', 'metal']], ['ceinture', ['canvas', 'leather', 'metal']],
    ['scan', ['plastic', 'rubber', 'metal']]
  ]) {
    const uv = model.getObjectByName(part).geometry.attributes.uv
    for (const finish of finishes) {
      const [x, y, w, h] = uniformRects[uniformTiles[finish]]
      let found = false
      for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i) * width, v = uv.getY(i) * width
        if (u < x || u > x + w || v < y || v > y + h) continue
        found = true
        break
      }
      assert.ok(found, part + ' · ' + finish)
      const bumps = new Set(), roughness = new Set()
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
        const offset = (j * width + i) * 4
        bumps.add(data[offset])
        roughness.add(data[offset + 1])
        const metal = data[offset + 2]
        assert.ok(finish === 'metal' ? metal > 128 : finish === 'tape' ? metal < 128 : metal === 0)
      }
      assert.ok(bumps.size > 6 && roughness.size > 6, finish)
    }
  }
}
const profiles = []
const sharedSkin = []
const encoded = new Set()
for (const labels of Object.values(uniforms.names)) assert.equal(new Set(labels).size, 19)
for (const body of [0, 1]) for (let i = 0; i < 19; i++) {
  const look = uniforms.outfit(i, false, body)
  look.face = [i % 6, (i + 1) % 6, i % 4]
  const code = uniforms.pack(look)
  assert.equal(code.length, 88)
  encoded.add(code)
  assert.equal(uniforms.unpack(code).body, body)
  assert.equal(uniforms.unpack(code.slice(0, -1)).body, 0)
  assert.equal(uniforms.unpack(code.slice(0, -1) + '2'), null)
  assert.equal(uniforms.pack(uniforms.unpack(code)), code)
  assert.equal(uniforms.unpack('19' + code.slice(2)), null)
  assert.equal(uniforms.unpack(code.slice(0, -1) + '4'), null)
  const preview = createOperator(false, look)
  preview.pose(0, 0, 0)
  const material = preview.model.getObjectByName('veste').material
  sharedSkin[body] ??= material
  assert.equal(material, sharedSkin[body])
  if (body) assert.notEqual(material, sharedSkin[0])
  if (i === 0) {
    profiles[body] = silhouette(preview.model)
    verifyWorkwear(preview.model)
  }
  if (i === 18) {
    verifyPelvis(preview.model, body)
    verifySkin(preview.model)
    for (const part of uniforms.parts) assert.equal(look[part][0], 18)
    assert.equal(look.gloves[2], body)
    assert.equal(preview.boots[0].name, 'chaussure-1')
    assert.equal(preview.boots[1].name, 'chaussure1')
    assert.notEqual(preview.boots[0].geometry, preview.boots[1].geometry)
  }
  assert.ok(Math.abs(floorGap(preview.model)) < .005, uniforms.names.set[i])
  preview.model.traverseVisible(node => {
    if (!node.isMesh) return
    assert.ok(node.material.isMeshStandardMaterial && node.material.roughnessMap)
    assert.ok(node.material.bumpMap || node.material.normalMap)
    if (node.material === material) {
      const { uv, position } = node.geometry.attributes
      assert.equal(uv.count, position.count)
      assert.ok(uv.array.every(v => v >= 0 && v <= 1), node.name)
    }
    for (const attr of Object.values(node.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite))
  })
  verifySeams(preview.model)
  for (const args of [
    [.001, 3, .5, 0, 0, .08], [0, 0, .5, 0, 0, 0, .5], [0, 0, .5, 0, 0, 0, 1],
    [0, 0, .3, 0, -.04, 0, 0, 1, { id: 'idle', tool: 'scanner' }],
    [0, 0, .2, 0, 0, 0, 0, 1, null, { t: 1.5, force: 1, side: i % 2 ? 1 : -1 }]
  ]) {
    preview.pose(...args)
    verifySeams(preview.model)
    if (args[6] === 1) {
      preview.model.updateMatrixWorld(true)
      for (const boot of preview.boots) {
        const bounds = new THREE.Box3().setFromObject(boot, true)
        assert.ok(Math.abs(bounds.min.y - cabFit.floor) < .005, 'Appui de la semelle en cabine')
        assert.ok(bounds.min.x + cabFit.seat > -.105 && bounds.max.x + cabFit.seat < .302,
          'Chaussure entre le siège et le capot')
      }
    }
    if (i === 18) verifyPelvis(preview.model, body)
  }
  assert.ok(Math.abs(floorGap(preview.model)) < .005, uniforms.names.set[i])
  preview.dispose()
  assert.equal(createOperator.uniform, live)
  assert.equal(uniforms.current(false), live.look)
}
// Long locks follow the head at their roots, but the tips stay against
// the back when the driver looks over a shoulder. Compare in neck space.
{
  const beach = uniforms.outfit(18, false, 1)
  assert.equal(beach.face[1], 3)
  beach.longHair = true
  const sample = look => {
    const rig = createOperator(false, look)
    const head = rig.model.getObjectByName('casque')
    const { start, end } = head.geometry.userData.hair
    const { position, color } = head.geometry.attributes
    assert.ok(start < end && end <= position.count)
    let tip = start
    for (let i = start; i < end; i++) if (position.getY(i) < position.getY(tip)) tip = i
    const point = () => new THREE.Vector3().fromBufferAttribute(position, tip).applyQuaternion(head.quaternion)
    rig.pose(0, 0, .2)
    const rest = point(), neutral = head.quaternion.clone()
    assert.ok(rest.y < -.2)
    rig.pose(0, 0, .7, 1.1, -.28)
    assert.ok(neutral.angleTo(head.quaternion) > .1)
    assert.ok(rest.distanceTo(point()) < .000002)
    assert.equal(head.material, sharedSkin[1])
    const shade = new THREE.Vector3().fromBufferAttribute(color, tip)
    rig.dispose()
    return shade
  }
  assert.ok(sample(beach).distanceTo(sample({ ...beach, hairColor: 0x472650 })) > .1)
  const covered = createOperator(false, { ...uniforms.outfit(3, false, 1), longHair: true })
  assert.ok(!covered.model.getObjectByName('casque').geometry.userData.hair)
  covered.dispose()
}
// Check the small changes between successive frames as well. A pose
// sampled in isolation cannot catch stale normals in the joint cache.
for (const body of [0, 1]) {
  const rig = createOperator(false, uniforms.outfit(18, false, body))
  for (const mode of ['walk', 'run', 'climb', 'fall']) {
    const speed = mode === 'walk' ? 1 : mode === 'run' ? 3 : 0
    for (let frame = 0; frame <= 24; frame++) {
      const t = frame / 24
      const seat = mode === 'climb' ? t : 0
      const fall = mode === 'fall' ? { t: t * 4.19, force: 1, side: body ? 1 : -1 } : null
      rig.pose(t, speed, 1 / 24, .3 * Math.sin(t * 2 * Math.PI), -.2, .09, seat, 1, null, fall)
      verifySeams(rig.model)
      verifyPelvis(rig.model, body)
    }
  }
  rig.dispose()
}
console.log('Bassin, taille, coudes et genoux vérifiés sur 200 positions successives.')
const [man, woman] = profiles
assert.ok(woman.chest > .16 && woman.chest < .18 && woman.waist < .14, 'Coupe du gilet')
assert.ok(woman.hips > woman.waist + .035 && woman.hips < .195, 'Contour des hanches')
assert.ok(woman.chin < man.chin - .012, 'Profil du menton')
assert.equal(encoded.size, 38)
assert.equal(uniforms.delta(), '')
assert.equal(uniforms.delta(), undefined)
assert.equal(uniforms.receive('invalid'), false)
const royal = uniforms.pack(uniforms.outfit(17))
assert.equal(uniforms.receive(royal), true)
assert.equal(uniforms.receive(royal), false)
assert.equal(uniforms.current(true).head[0], 17)
assert.equal(uniforms.current(false), live.look)
uniforms.reset()
assert.equal(uniforms.current(true).head[0], 0)
console.log('19 ensembles PBR sur les deux modèles, articulations, apparences locales et distantes, validation des données et isolement du studio vérifiés.')

// Bare hands can be worn with the work suit as well. Reuse the live FPS
// rig for both sexes and the six skin tones, then put the gloves back on.
for (const flag of [2, 0x100000, 0xffffff]) {
  const look = uniforms.outfit(18, false, 1)
  look.gloves[2] = flag
  const invalid = uniforms.pack(look)
  assert.equal(uniforms.unpack(invalid), null)
  assert.equal(uniforms.receive(invalid), false)
}
function sample(map, u, v) {
  const { data, width, height } = map.image
  const i = 4 * (Math.floor(v * height) * width + Math.floor(u * width))
  return (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
}
for (const body of [0, 1]) for (let tone = 0; tone < uniforms.skin.length; tone++) {
  const look = uniforms.outfit(tone % 2 ? 18 : 0, false, body)
  const colour = tone < 3 ? 0x007ed7 : 0
  look.gloves = [18, colour, tone % 3 ? 1 : 0]
  look.face[0] = tone
  assert.ok(uniforms.receive(uniforms.pack(look)))
  const actor = createOperator(true)
  const skin = actor.model.getObjectByName('Main droite').material
  assert.equal(sample(skin.map, .5, .15), uniforms.skin[tone])
  assert.equal(sample(skin.map, .5, .87) === colour, !!(body && look.gloves[2]), 'Vernis facultatif, noir compris')
  const poses = new Set()
  let relaxed, pinch
  for (const action of [
    { id: 'idle', tool: 'hands' }, { id: 'scan-1', progress: .4 },
    { id: 'strap-1', progress: .45 }, { id: 'wrap-1', progress: .6 },
    { id: 'jack', hands: { x: .442, y: 1.09, z: .164 } }, { id: 'plug-take', progress: 1 }
  ]) {
    actor.pose(.25, 1, .1, 0, -.2, 0, 0, 1, action)
    operatorHands(camera, true, true, action)
    for (const side of ['droite', 'gauche']) {
      const tps = actor.model.getObjectByName('Main ' + side)
      const fps = operatorHands.view.root.getObjectByName('Main ' + side)
      if (!fps.parent.visible) continue
      assert.equal(tps.material, skin)
      assert.equal(fps.material, skin)
      assert.equal(fps.geometry, tps.geometry)
      assert.ok(tps.geometry.index.count / 3 < 2000)
      for (const attr of Object.values(tps.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite))
      if (side === 'droite') poses.add(tps.geometry)
      else if (action.id === 'idle') relaxed = tps.geometry
      else if (action.id === 'strap-1') pinch = tps.geometry
      else if (action.id === 'wrap-1') assert.equal(tps.geometry, pinch)
    }
  }
  assert.equal(poses.size, 5)
  assert.ok(pinch && relaxed && pinch !== relaxed, 'Pincement du film et des sangles')
  actor.dispose()
}
operatorHands(camera, true, false, { id: 'idle', tool: 'hands' })
assert.equal(operatorHands.view.root.getObjectByName('Main droite').geometry, gloveCuts[0].get('free'))
assert.equal(operatorHands.view.root.getObjectByName('Main droite').material, textile)
uniforms.reset()
console.log('Mains nues, six teints, ongles naturels ou vernis, six prises FPS/TPS et retour aux gants vérifiés.')
