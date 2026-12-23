import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Particles, toolPath, Workpiece } from './Cutting.jsx'
import { Bed, Beacon, Box, Carriage, Cyl, Gantry, TEAL } from './Router.jsx'

export const STATUS_COLOR = { normal: '#3ddc97', warning: '#ffcc4d', critical: '#ff5d5d' }

const VIEWS = {
  machine: { position: [9.5, 8, 12], target: [0, 1.8, 0] },
  cut: { position: [3.2, 3.8, 4.6], target: [0, 1.6, 0] },
}

function Controls({ view }) {
  const { camera, gl } = useThree()
  const controls = useRef(null)
  useEffect(() => {
    const c = new OrbitControls(camera, gl.domElement)
    c.enableDamping = true
    c.minDistance = 2.5
    c.maxDistance = 26
    c.maxPolarAngle = Math.PI / 2.05
    controls.current = c
    return () => c.dispose()
  }, [camera, gl])
  useEffect(() => {
    camera.position.set(...VIEWS[view].position)
    controls.current.target.set(...VIEWS[view].target)
  }, [view, camera])
  useFrame(() => controls.current?.update())
  return null
}

function Machine({ readings, status, running, onSelect }) {
  const spindle = useRef(null)
  const head = useRef(null)
  const gantry = useRef(null)
  const carriage = useRef(null)
  const workpiece = useRef(null)
  const chips = useRef(null)
  const sparks = useRef(null)
  const progress = useRef(0)
  const tip = useMemo(() => new THREE.Vector3(), [])
  const rpm = readings?.['Rotational speed'] ?? 0
  const torque = readings?.Torque ?? 0
  const wear = readings?.['Tool wear'] ?? 0
  const tempGap = readings ? readings['Process temperature'] - readings['Air temperature'] : 10
  const load = (torque * rpm * 2 * Math.PI) / 60 / 6000 // 1 is about a typical cutting power

  // Reset (new tool) clears the readings, so load a fresh workpiece too.
  useEffect(() => {
    if (readings) return
    progress.current = 0
    workpiece.current.fresh()
  }, [readings])

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    // Spin is slowed about 25 times so it stays visible.
    if (running) spindle.current.rotation.y -= (rpm / 60) * Math.PI * 2 * delta * 0.04

    // The Z slide lowers into the work while running and lifts clear when stopped.
    const target = running ? -0.06 : 0.35
    head.current.position.y = THREE.MathUtils.damp(head.current.position.y, target, 5, delta)
    const cutting = running && head.current.position.y < -0.04

    if (cutting) {
      const before = Math.floor(progress.current)
      progress.current += delta * 0.35
      // After the last row, start on a fresh workpiece.
      if (Math.floor(progress.current) !== before && Math.floor(progress.current) % 4 === 0) workpiece.current.fresh()
    }
    const path = toolPath(progress.current)
    // On a gantry machine the work stays still: the gantry moves front to back,
    // the carriage moves sideways.
    carriage.current.position.x = path.x
    gantry.current.position.z = THREE.MathUtils.damp(gantry.current.position.z, path.z, 10, delta)
    if (cutting) workpiece.current.cut(path.x, path.row)

    // Extra shake when critical.
    const shake = cutting && status === 'critical' ? 0.008 : 0
    head.current.position.x = Math.sin(clock.elapsedTime * 90) * shake

    tip.set(carriage.current.position.x, 1.26, gantry.current.position.z)
    chips.current.update(delta, tip, cutting ? 60 * load : 0)
    sparks.current.update(delta, tip, cutting ? 8 + 90 * Math.min(1, wear / 240) ** 3 : 0)
  })

  const wearRatio = Math.min(1, wear / 240)
  const tipColor = new THREE.Color('#d8efee').lerp(new THREE.Color('#ff3b1f'), wearRatio)
  const heat = new THREE.Color('#000000').lerp(
    new THREE.Color('#5a2200'),
    THREE.MathUtils.clamp((tempGap - 9.8) / 1.2, 0, 1),
  )
  const pick = (part) => (e) => {
    e.stopPropagation()
    onSelect(part)
  }

  return (
    <group>
      <group onClick={pick('table')}>
        <Bed />
        <group position={[0, 0.98, 0]}>
          <Workpiece ref={workpiece} />
        </group>
      </group>
      <group ref={gantry}>
        <Gantry />
        <group onClick={pick('beacon')}>
          <Beacon color={STATUS_COLOR[status] ?? '#667085'} />
        </group>
        <group ref={carriage}>
          <Carriage />
          {/* Z slide with the spindle motor */}
          <group ref={head} position={[0, 0.35, 0]}>
            <Box size={[0.66, 0.95, 0.06]} position={[0, 2.12, -0.2]} color={TEAL.light} />
            <group onClick={pick('spindle')}>
              <Box size={[0.56, 0.22, 0.2]} position={[0, 2.02, -0.14]} />
              <Cyl r={0.27} h={0.22} position={[0, 2.02, 0]} />
              <Cyl r={0.23} h={0.72} position={[0, 2.02, 0]} color={TEAL.light} emissive={heat} />
              <Cyl r={0.19} h={0.1} position={[0, 2.43, 0]} color={TEAL.dark} />
              <Cyl r={0.04} h={0.16} position={[-0.09, 2.54, 0]} />
              <Cyl r={0.04} h={0.12} position={[0.09, 2.52, 0]} />
              <Cyl r={0.08} h={0.1} position={[0, 1.61, 0]} />
            </group>
            <group ref={spindle}>
              <Cyl r={0.1} h={0.08} sides={6} position={[0, 1.52, 0]} color={TEAL.light} />
              <group onClick={pick('tool')}>
                <Cyl r={0.04} h={0.22} position={[0, 1.39, 0]} color={tipColor} />
                {Array.from({ length: 6 }, (_, i) => (
                  <Box key={i} size={[0.13, 0.022, 0.03]} position={[0, 1.37 - i * 0.015, 0]}
                    rotation={[0, i * 0.55, 0]} color={tipColor} />
                ))}
              </group>
            </group>
          </group>
        </group>
      </group>
      <Particles ref={chips} count={220} size={[0.035, 0.008, 0.015]} color="#eafffd" glow gravity={5} speed={0.7} life={1.6} />
      <Particles ref={sparks} count={120} size={[0.012, 0.012, 0.04]} color="#ffb347" glow gravity={3} speed={1} life={0.35} />
    </group>
  )
}

export default function Machine3D(props) {
  return (
    <Canvas shadows camera={{ position: VIEWS.machine.position, fov: 22 }}>
      <color attach="background" args={['#04171d']} />
      <ambientLight intensity={1.3} />
      <directionalLight position={[3, 8, 5]} intensity={1.7} castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005} />
      <Machine {...props} />
      <Controls view={props.view} />
    </Canvas>
  )
}
