// Gantry CNC router drawn like a technical illustration: flat shading with dark outlines.
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

export const TEAL = { dark: '#2f6a6e', mid: '#4a9093', light: '#66adae', line: '#06181d' }

// A solid with its edges drawn on top.
function Outlined({ geometry, color = TEAL.mid, emissive = '#000000', ...props }) {
  const edges = useMemo(() => new THREE.EdgesGeometry(geometry, 25), [geometry])
  useEffect(() => () => { geometry.dispose(); edges.dispose() }, [geometry, edges])
  return (
    <group {...props}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshLambertMaterial color={color} emissive={emissive} polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} />
      </mesh>
      {/* outlines ignore clicks */}
      <lineSegments geometry={edges} raycast={() => null}>
        <lineBasicMaterial color={TEAL.line} />
      </lineSegments>
    </group>
  )
}

export function Box({ size: [w, h, d], ...props }) {
  const geometry = useMemo(() => new THREE.BoxGeometry(w, h, d), [w, h, d])
  return <Outlined geometry={geometry} {...props} />
}

export function Cyl({ r, h, sides = 32, ...props }) {
  const geometry = useMemo(() => new THREE.CylinderGeometry(r, r, h, sides), [r, h, sides])
  return <Outlined geometry={geometry} {...props} />
}

const FACING_Z = [Math.PI / 2, 0, 0]
const ALONG_X = [0, 0, Math.PI / 2]

function Bolt({ position, rotation = FACING_Z }) {
  return <Cyl r={0.035} h={0.04} sides={10} position={position} rotation={rotation} color={TEAL.light} />
}

// Square stepper motor with end caps, pointing up.
function Motor({ position }) {
  return (
    <group position={position}>
      <Box size={[0.42, 0.08, 0.42]} position={[0, 0.04, 0]} color={TEAL.light} />
      <Box size={[0.4, 0.3, 0.4]} position={[0, 0.23, 0]} color={TEAL.dark} />
      <Box size={[0.42, 0.08, 0.42]} position={[0, 0.42, 0]} color={TEAL.light} />
    </group>
  )
}

// Fixed frame: bed with slats, and a grooved rail down each side.
export function Bed() {
  return (
    <group>
      <Box size={[4.4, 0.14, 3.6]} position={[0, 0.79, 0]} color={TEAL.dark} />
      {[-1.5, -0.9, 0.9, 1.5].map((z) => (
        <Box key={z} size={[4.3, 0.12, 0.38]} position={[0, 0.92, z]} />
      ))}
      <Box size={[1.7, 0.12, 1.1]} position={[0, 0.92, 0]} />
      {/* clamps holding the workpiece */}
      {[-0.7, 0.7].map((x) => (
        <group key={x}>
          <Box size={[0.22, 0.08, 0.14]} position={[x, 1.02, 0.15]} color={TEAL.light} />
          <Bolt position={[x, 1.08, 0.15]} rotation={[0, 0, 0]} />
        </group>
      ))}
      {[-2.45, 2.45].map((x) => (
        <group key={x}>
          <Box size={[0.3, 0.34, 4]} position={[x, 0.83, 0]} />
          <Box size={[0.32, 0.06, 4]} position={[x, 0.83, 0]} color={TEAL.dark} />
          <Cyl r={0.055} h={4} position={[x, 1.07, 0]} rotation={FACING_Z} color={TEAL.light} />
          {[-2.05, 2.05].map((z) => <Box key={z} size={[0.4, 0.55, 0.14]} position={[x, 0.88, z]} color={TEAL.light} />)}
        </group>
      ))}
    </group>
  )
}

// Moving bridge: two shaped side plates and the X-axis beam.
export function Gantry() {
  const plate = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.45, 0.98)
    s.lineTo(1.0, 0.98)
    s.lineTo(1.0, 3.05)
    s.lineTo(0.45, 3.05)
    s.lineTo(-0.45, 1.6)
    s.closePath()
    return new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false })
  }, [])
  return (
    <group>
      {[-2.55, 2.41].map((x) => (
        <group key={x}>
          {/* the shape is drawn sideways, then turned to face along x */}
          <Outlined geometry={plate} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]} />
          {[[1.15, 0.2], [1.15, -0.75], [1.9, -0.75], [2.85, -0.75]].map(([y, z]) => (
            <Bolt key={`${y}${z}`} position={[x < 0 ? x - 0.02 : x + 0.16, y, z]} rotation={ALONG_X} />
          ))}
        </group>
      ))}
      {/* beam, built from two extrusions, with its two linear rails */}
      {[1.93, 2.57].map((y) => <Box key={y} size={[4.82, 0.6, 0.34]} position={[0, y, -0.66]} />)}
      {[1.93, 2.57].map((y) => <Box key={y} size={[4.84, 0.07, 0.36]} position={[0, y, -0.66]} color={TEAL.dark} />)}
      {[1.82, 2.55].map((y) => (
        <Cyl key={y} r={0.06} h={4.82} position={[0, y, -0.44]} rotation={ALONG_X} color={TEAL.light} />
      ))}
      <Cyl r={0.035} h={4.82} position={[0, 2.18, -0.43]} rotation={ALONG_X} color={TEAL.dark} />
      <Box size={[0.42, 0.42, 0.4]} position={[-2.82, 2.18, -0.6]} color={TEAL.dark} />
    </group>
  )
}

// X-axis carriage: back plate, Z guide rods, lead screw and Z motor.
export function Carriage() {
  return (
    <group>
      <Box size={[0.95, 1.2, 0.08]} position={[0, 2.25, -0.38]} />
      {[-0.4, 0.4].map((x) => [1.82, 2.55].map((y) => (
        <group key={`${x}${y}`}>
          <Box size={[0.17, 0.24, 0.12]} position={[x, y, -0.34]} color={TEAL.light} />
          <Bolt position={[x, y, -0.27]} />
        </group>
      )))}
      {[-0.27, 0.27].map((x) => <Cyl key={x} r={0.05} h={1.6} position={[x, 2.45, -0.28]} color={TEAL.light} />)}
      <Cyl r={0.03} h={1.6} position={[0, 2.45, -0.3]} color={TEAL.dark} />
      <Box size={[0.95, 0.1, 0.5]} position={[0, 3.27, -0.22]} color={TEAL.light} />
      {[-0.4, 0.4].map((x) => <Bolt key={x} position={[x, 3.34, -0.02]} rotation={[0, 0, 0]} />)}
      <Motor position={[0, 3.32, -0.22]} />
    </group>
  )
}

// Status lamp on top of the right side plate.
export function Beacon({ color }) {
  return (
    <group position={[2.48, 3.05, -0.72]}>
      <Cyl r={0.04} h={0.3} position={[0, 0.15, 0]} />
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.3, 24]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  )
}
