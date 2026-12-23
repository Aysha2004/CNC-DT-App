import { useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export const STATUS_COLOR = { normal: '#3ddc97', warning: '#ffcc4d', critical: '#ff5d5d' }

function Controls() {
  const { camera, gl } = useThree()
  const controls = useRef(null)
  useEffect(() => {
    const c = new OrbitControls(camera, gl.domElement)
    c.target.set(0, 2.1, 0)
    c.enableDamping = true
    c.minDistance = 3
    c.maxDistance = 14
    c.maxPolarAngle = Math.PI / 2.05
    controls.current = c
    return () => c.dispose()
  }, [camera, gl])
  useFrame(() => controls.current?.update())
  return null
}

// Studio reflections, so metal parts do not render black.
function Reflections() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const target = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = target.texture
    return () => {
      scene.environment = null
      target.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])
  return null
}

function Box({ size, position, color = '#3a4250', metal = 0.5, rough = 0.45, ...rest }) {
  return (
    <mesh position={position} castShadow receiveShadow {...rest}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} metalness={metal} roughness={rough} />
    </mesh>
  )
}

function Cylinder({ r, h, position, color, metal = 0.8, rough = 0.3, emissive = '#000000' }) {
  return (
    <mesh position={position} castShadow>
      <cylinderGeometry args={[r, r, h, 32]} />
      <meshStandardMaterial color={color} metalness={metal} roughness={rough} emissive={emissive} />
    </mesh>
  )
}

function Machine({ readings, status, running, onSelect }) {
  const spindle = useRef(null)
  const table = useRef(null)
  const time = useRef(0)
  const rpm = readings?.['Rotational speed'] ?? 0
  const wear = readings?.['Tool wear'] ?? 0
  const tempGap = readings ? readings['Process temperature'] - readings['Air temperature'] : 10

  // Spin is slowed about 100 times so it stays visible.
  useFrame((_, delta) => {
    if (!running) return
    time.current += delta
    spindle.current.rotation.y -= (rpm / 60) * Math.PI * 2 * delta * 0.01 * 4
    table.current.position.x = Math.sin(time.current * 0.7) * 0.45 // illustrative motion
  })

  const wearRatio = Math.min(1, wear / 240)
  const tipColor = new THREE.Color('#d8dde6').lerp(new THREE.Color('#ff3b1f'), wearRatio)
  const heat = new THREE.Color('#000000').lerp(
    new THREE.Color('#4a1500'),
    THREE.MathUtils.clamp((tempGap - 9.8) / 1.2, 0, 1),
  )
  const beacon = STATUS_COLOR[status] ?? '#667085'
  const pick = (part) => (e) => {
    e.stopPropagation()
    onSelect(part)
  }

  return (
    <group>
      <Box size={[4.4, 0.5, 3]} position={[0, 0.25, 0]} color="#4a5364" />
      <Box size={[4.6, 0.12, 3.2]} position={[0, 0.06, 0]} color="#ff7a1a" />
      {/* column and guide rails */}
      <Box size={[1.6, 3.4, 0.8]} position={[0, 2.2, -1.05]} color="#69758a" />
      {[-0.45, 0.45].map((x) => (
        <Box key={x} size={[0.12, 2.8, 0.08]} position={[x, 2.4, -0.61]} color="#c3cad6" metal={0.9} />
      ))}
      {/* spindle head */}
      <group onClick={pick('spindle')}>
        <mesh position={[0, 2.85, -0.2]} castShadow>
          <boxGeometry args={[1.15, 1.1, 0.85]} />
          <meshStandardMaterial color="#e86a10" metalness={0.35} roughness={0.4} emissive={heat} />
        </mesh>
        <Cylinder r={0.3} h={0.35} position={[0, 2.14, 0.05]} color="#9aa3b2" />
      </group>
      {/* rotating holder and end mill */}
      <group ref={spindle} position={[0, 1.95, 0.05]}>
        <group onClick={pick('spindle')}>
          <Cylinder r={0.2} h={0.18} position={[0, -0.05, 0]} color="#c3cad6" />
          <Box size={[0.44, 0.06, 0.1]} position={[0, -0.05, 0]} color="#ff7a1a" />
        </group>
        <group onClick={pick('tool')}>
          <Cylinder r={0.085} h={0.42} position={[0, -0.35, 0]} color="#b8c0cc" />
          {Array.from({ length: 10 }, (_, i) => (
            <mesh key={i} position={[0, -0.36 - i * 0.028, 0]} rotation={[0, i * 0.35, 0]}>
              <boxGeometry args={[0.215, 0.03, 0.045]} />
              <meshStandardMaterial color={tipColor} metalness={0.8} roughness={0.3} />
            </mesh>
          ))}
          <Cylinder r={0.09} h={0.05} position={[0, -0.64, 0]} color={tipColor} emissive={wearRatio > 0.8 ? '#801000' : '#000000'} />
        </group>
      </group>
      {/* saddle, table, vise and workpiece */}
      <Box size={[2.2, 0.3, 1.6]} position={[0, 0.65, 0.15]} color="#444d5c" />
      <group ref={table} onClick={pick('table')}>
        <Box size={[2.8, 0.18, 1.35]} position={[0, 0.89, 0.15]} color="#8b94a3" metal={0.8} />
        {[-0.45, -0.15, 0.45, 0.75].map((z) => (
          <Box key={z} size={[2.8, 0.01, 0.05]} position={[0, 0.985, z]} color="#2a303b" />
        ))}
        {[-0.22, 0.52].map((z) => (
          <Box key={z} size={[0.9, 0.22, 0.12]} position={[0, 1.09, z]} color="#3a4250" />
        ))}
        <Box size={[0.8, 0.3, 0.6]} position={[0, 1.13, 0.15]} color="#aeb8c6" metal={0.85} />
      </group>
      {/* status beacon */}
      <group onClick={pick('beacon')}>
        <Cylinder r={0.04} h={0.45} position={[0.6, 4.1, -1.05]} color="#9aa3b2" />
        <mesh position={[0.6, 4.45, -1.05]}>
          <cylinderGeometry args={[0.13, 0.13, 0.28, 24]} />
          <meshStandardMaterial color={beacon} emissive={beacon} emissiveIntensity={0.55} />
        </mesh>
        <pointLight position={[0.6, 4.6, -0.8]} color={beacon} intensity={4} distance={4} />
      </group>
      {/* control panel */}
      <Box size={[0.1, 1.6, 0.1]} position={[2.05, 1.3, 0.9]} color="#3a4250" />
      <Box size={[0.75, 0.6, 0.12]} position={[2.05, 2.25, 0.95]} rotation={[-0.15, -0.35, 0]} color="#1b1f27" />
    </group>
  )
}

export default function Machine3D(props) {
  return (
    <Canvas shadows camera={{ position: [5.2, 4.6, 7.2], fov: 40 }}>
      <color attach="background" args={['#14171d']} />
      <hemisphereLight args={['#dfe8ff', '#20242c', 0.8]} />
      <directionalLight position={[4, 7, 5]} intensity={2.2} castShadow />
      <directionalLight position={[-5, 3, -2]} intensity={0.7} color="#7fa8ff" />
      <Reflections />
      <Machine {...props} />
      <gridHelper args={[14, 28, '#333a46', '#222731']} />
      <Controls />
    </Canvas>
  )
}
