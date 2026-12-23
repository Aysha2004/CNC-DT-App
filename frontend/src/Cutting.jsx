// Workpiece, chips and sparks. The cutting motion is illustrative: the dataset has no feed data.
import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react'
import * as THREE from 'three'

const COLS = 40
const ROWS = 4
const WIDTH = 1.1 // pocket size along x
const ROW_DEPTH = 0.135 // pocket row size along z
const dummy = new THREE.Object3D()
const RAW = new THREE.Color('#ffffff')
const MACHINED = new THREE.Color('#ff9a4d') // tint so the cut area is easy to see

// Centre of a pocket cell, measured from the middle of the workpiece.
const cellX = (col) => -WIDTH / 2 + (col + 0.5) * (WIDTH / COLS)
const cellZ = (row) => (row - (ROWS - 1) / 2) * ROW_DEPTH

// Tool position after `progress` rows, moving left-right then right-left.
export function toolPath(progress) {
  const row = Math.floor(progress) % ROWS
  const along = progress % 1
  const forward = row % 2 === 0
  return { row, x: (forward ? along - 0.5 : 0.5 - along) * WIDTH, z: cellZ(row) }
}

function setCell(mesh, col, row, cut) {
  dummy.position.set(cellX(col), cut ? 0.2405 : 0.265, cellZ(row))
  dummy.rotation.set(0, 0, 0)
  dummy.scale.set(1, cut ? 0.3 : 1, 1)
  dummy.updateMatrix()
  mesh.setMatrixAt(row * COLS + col, dummy.matrix)
  mesh.setColorAt(row * COLS + col, cut ? MACHINED : RAW)
  mesh.instanceColor.needsUpdate = true
  mesh.instanceMatrix.needsUpdate = true
}

export const Workpiece = forwardRef(function Workpiece(_, ref) {
  const cells = useRef(null)
  useImperativeHandle(ref, () => ({
    cut: (x, row) => {
      for (let col = 0; col < COLS; col++) {
        if (Math.abs(cellX(col) - x) < 0.09) setCell(cells.current, col, row, true)
      }
    },
    fresh: () => {
      for (let i = 0; i < COLS * ROWS; i++) setCell(cells.current, i % COLS, Math.floor(i / COLS), false)
    },
  }))
  const init = (mesh) => {
    if (!mesh || cells.current === mesh) return
    cells.current = mesh
    for (let i = 0; i < COLS * ROWS; i++) setCell(mesh, i % COLS, Math.floor(i / COLS), false)
  }
  const block = (size, position) => (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshLambertMaterial color="#8fc4c2" />
    </mesh>
  )
  return (
    <group>
      {block([1.24, 0.23, 0.62], [0, 0.115, 0])}
      {block([0.07, 0.07, 0.62], [-0.585, 0.265, 0])}
      {block([0.07, 0.07, 0.62], [0.585, 0.265, 0])}
      {block([1.1, 0.07, 0.04], [0, 0.265, -0.29])}
      {block([1.1, 0.07, 0.04], [0, 0.265, 0.29])}
      <instancedMesh ref={init} args={[undefined, undefined, COLS * ROWS]} castShadow receiveShadow frustumCulled={false}>
        <boxGeometry args={[WIDTH / COLS, 0.07, ROW_DEPTH]} />
        <meshLambertMaterial color="#b9e4e1" />
      </instancedMesh>
    </group>
  )
})

// A fixed pool of flying pieces. update() moves them and emits new ones at `origin`.
export const Particles = forwardRef(function Particles({ count, size, color, glow, gravity, speed, life }, ref) {
  const mesh = useRef(null)
  const pool = useMemo(
    () => Array.from({ length: count }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), age: life })),
    [count, life],
  )
  const next = useRef(0)
  const due = useRef(0)
  useImperativeHandle(ref, () => ({
    update: (delta, origin, perSecond) => {
      due.current += perSecond * delta
      while (due.current >= 1) {
        due.current -= 1
        const q = pool[next.current++ % count]
        const angle = Math.random() * Math.PI * 2
        const out = speed * (0.4 + Math.random())
        q.p.copy(origin)
        q.v.set(Math.cos(angle) * out, speed * (0.6 + Math.random()), Math.sin(angle) * out)
        q.age = 0
      }
      pool.forEach((q, i) => {
        q.age += delta
        q.v.y -= gravity * delta
        q.p.addScaledVector(q.v, delta)
        if (q.p.y < 0.99) { q.p.y = 0.99; q.v.set(0, 0, 0) } // rest on the table
        dummy.position.copy(q.p)
        dummy.rotation.set(i + q.age * 9, i * 2, q.age * 7)
        dummy.scale.setScalar(q.age < life ? 1 : 0)
        dummy.updateMatrix()
        mesh.current.setMatrixAt(i, dummy.matrix)
      })
      mesh.current.instanceMatrix.needsUpdate = true
    },
  }))
  const hide = (m) => {
    if (!m || mesh.current === m) return
    mesh.current = m
    dummy.scale.setScalar(0)
    dummy.updateMatrix()
    for (let i = 0; i < count; i++) m.setMatrixAt(i, dummy.matrix)
  }
  return (
    <instancedMesh ref={hide} args={[undefined, undefined, count]} frustumCulled={false}>
      <boxGeometry args={size} />
      {glow ? <meshBasicMaterial color={color} toneMapped={false} />
        : <meshStandardMaterial color={color} metalness={0.9} roughness={0.25} />}
    </instancedMesh>
  )
})
