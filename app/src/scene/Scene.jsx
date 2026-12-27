import { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import Bar from './Bar.jsx'
import Floor from './Floor.jsx'
import Scan from './Scan.jsx'
import Dust from './Dust.jsx'
import { cameraReadout, scrollState } from '../store.js'

// One camera position per chapter. Scroll interpolates between neighbours.
const CAMERA_STATES = [
  { pos: [7.8, 5.2, 17.2], look: [-3.4, 1.6, 0] }, // 00 overture
  { pos: [9.6, 9.0, 11.2], look: [0, 1.2, 0] },    // 01 the field
  { pos: [-2.2, 1.05, 12.6], look: [0, 1.9, 0] },  // 02 latency
  { pos: [-11.4, 4.2, 8.6], look: [0, 1.4, 0] },   // 03 projects
  { pos: [3.8, 2.8, 9.8], look: [0, 1.4, 0] },     // 04 ledger
  { pos: [0, 12.6, 15.2], look: [0, 0.9, 0] }      // 05 interface
]

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

function Rig({ focusRef }) {
  const { camera, pointer, viewport } = useThree()
  const look = useRef(new THREE.Vector3(0, 1.6, 0))
  const target = useMemo(
    () => ({ pos: new THREE.Vector3(), look: new THREE.Vector3() }),
    []
  )

  useFrame((state, dt) => {
    const span = CAMERA_STATES.length - 1
    const p = Math.min(span, Math.max(0, scrollState.progress * span))
    const i = Math.min(span - 1, Math.floor(p))
    const t = easeInOut(p - i)
    const a = CAMERA_STATES[i]
    const b = CAMERA_STATES[i + 1]

    target.pos.set(
      a.pos[0] + (b.pos[0] - a.pos[0]) * t,
      a.pos[1] + (b.pos[1] - a.pos[1]) * t,
      a.pos[2] + (b.pos[2] - a.pos[2]) * t
    )
    target.look.set(
      a.look[0] + (b.look[0] - a.look[0]) * t,
      a.look[1] + (b.look[1] - a.look[1]) * t,
      a.look[2] + (b.look[2] - a.look[2]) * t
    )

    if (focusRef.current) target.look.lerp(focusRef.current, 0.5)

    // pull back on narrow viewports so the field still fits
    const aspect = viewport.aspect
    const pull = aspect < 0.85 ? 1.62 : aspect < 1.35 ? 1.22 : 1
    target.pos.multiplyScalar(pull)

    // pointer parallax
    target.pos.x += pointer.x * 0.7
    target.pos.y += pointer.y * 0.45

    const k = 1 - Math.exp(-2.8 * dt)
    camera.position.lerp(target.pos, k)
    look.current.lerp(target.look, k)
    camera.lookAt(look.current)

    cameraReadout.x = camera.position.x
    cameraReadout.y = camera.position.y
    cameraReadout.z = camera.position.z
  })

  return null
}

export default function Scene({ events, isVisible, hoveredId, selectedId, activeProject, onHover, onSelect, focusRef }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      camera={{ fov: 38, near: 0.1, far: 180, position: CAMERA_STATES[0].pos }}
      onPointerMissed={() => onHover(null)}
    >
      <Rig focusRef={focusRef} />
      {events.map((ev) => {
        const dimmed =
          (Boolean(activeProject) && ev.project_name !== activeProject) || !isVisible(ev)
        return (
          <Bar
            key={ev.id}
            ev={ev}
            dim={dimmed}
            active={ev.id === hoveredId || ev.id === selectedId}
            onHover={onHover}
            onSelect={onSelect}
          />
        )
      })}
      <Floor />
      <Scan />
      <Dust />
    </Canvas>
  )
}
