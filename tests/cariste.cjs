// Offline rig check. Use the game's own Three.js and the actual grip path.
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')
const THREE = require('../public/three.min.js')
const world = vm.createContext({ THREE, performance, scene: new THREE.Scene(), ground: 0,
  walking: { state: { x: 0, z: 0, face: 0 } } })
for (const name of ['tenues.js', 'coupe.js', 'visages.js', 'scanettes.js', 'gants.js', 'cariste.js', 'transpalette.js']) {
  vm.runInContext(readFileSync(join(__dirname, '../public', name), 'utf8'), world, { filename: name })
}
const { createOperator, operatorHands, jack, uniforms } = vm.runInContext('({createOperator, operatorHands, jack, uniforms})', world)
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
const cache = new Map()
let textile
for (const guest of [true, false]) {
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
console.log('Gants PBR, prises, caméras, timon et chutes des deux caristes vérifiés.')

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
  return {
    chest: radius('veste', .30, .36, 'x'),
    waist: radius('veste', .14, .185, 'z'),
    hips: radius('bassin', -.09, -.08, 'z'),
    chin: radius('casque', 0, .019, 'z', .072) // exclude the hair behind the jaw
  }
}
const profiles = []
const encoded = new Set()
for (const labels of Object.values(uniforms.names)) assert.equal(new Set(labels).size, 18)
for (const body of [0, 1]) for (let i = 0; i < 18; i++) {
  const look = uniforms.outfit(i)
  look.body = body
  look.face = [i % 6, (i + 1) % 6, i % 4]
  const code = uniforms.pack(look)
  encoded.add(code)
  assert.equal(uniforms.unpack(code).body, body)
  assert.equal(uniforms.unpack(code.slice(0, -1)).body, 0)
  assert.equal(uniforms.unpack(code.slice(0, -1) + '2'), null)
  assert.equal(uniforms.pack(uniforms.unpack(code)), code)
  assert.equal(uniforms.unpack('18' + code.slice(2)), null)
  assert.equal(uniforms.unpack(code.slice(0, -1) + '4'), null)
  const preview = createOperator(false, look)
  preview.pose(0, 0, 0)
  if (i === 0) profiles[body] = silhouette(preview.model)
  assert.ok(Math.abs(floorGap(preview.model)) < .005, uniforms.names.set[i])
  preview.model.traverseVisible(node => {
    if (!node.isMesh) return
    assert.ok(node.material.isMeshStandardMaterial && node.material.roughnessMap)
    assert.ok(node.material.bumpMap || node.material.normalMap)
    for (const attr of Object.values(node.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite))
  })
  verifySeams(preview.model)
  for (const args of [
    [.001, 3, .5, 0, 0, .08], [0, 0, .5, 0, 0, 0, 1],
    [0, 0, .3, 0, -.04, 0, 0, 1, { id: 'idle', tool: 'scanner' }],
    [0, 0, .2, 0, 0, 0, 0, 1, null, { t: 1.5, force: 1, side: i % 2 ? 1 : -1 }]
  ]) {
    preview.pose(...args)
    verifySeams(preview.model)
  }
  assert.ok(Math.abs(floorGap(preview.model)) < .005, uniforms.names.set[i])
  preview.dispose()
  assert.equal(createOperator.uniform, live)
  assert.equal(uniforms.current(false), live.look)
}
const [man, woman] = profiles
assert.ok(woman.chest > man.chest + .035 && woman.waist < man.waist - .025, 'Coupe du gilet')
assert.ok(woman.hips > man.hips + .018, 'Contour des hanches')
assert.ok(woman.chin < man.chin - .012, 'Profil du menton')
assert.equal(encoded.size, 36)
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
console.log('18 ensembles PBR sur les deux modèles, articulations, apparences locales et distantes, validation des données et isolement du studio vérifiés.')
