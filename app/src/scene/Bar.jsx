import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { barFrag, barVert } from './shaders.js'

const SIZE = 0.42

export default function Bar({ ev, dim, active, onHover, onSelect }) {
  const mat = useRef(null)
  const mesh = useRef(null)

  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(ev.meta.color) },
      uTime: { value: 0 },
      uDim: { value: dim ? 1 : 0 },
      uActive: { value: active ? 1 : 0 },
      uFail: { value: ev.status === 'failure' ? 1 : 0 }
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ev.id]
  )

  useFrame((state, dt) => {
    if (!mat.current) return
    const u = mat.current.uniforms
    u.uTime.value = state.clock.elapsedTime
    const k = 1 - Math.exp(-7 * dt)
    u.uDim.value += ((dim ? 1 : 0) - u.uDim.value) * k
    u.uActive.value += ((active ? 1 : 0) - u.uActive.value) * k
  })

  return (
    <mesh
      ref={mesh}
      position={[ev.x, ev.h / 2, ev.z]}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover(ev.id)
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        onHover(null)
      }}
      onClick={(e) => {
        e.stopPropagation()
        onSelect(ev.id)
      }}
    >
      <boxGeometry args={[SIZE, ev.h, SIZE]} />
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        vertexShader={barVert}
        fragmentShader={barFrag}
        toneMapped={false}
      />
    </mesh>
  )
}
