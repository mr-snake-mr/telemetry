import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { scanFrag, scanVert } from './shaders.js'
import { prefersReducedMotion } from '../store.js'

export default function Scan() {
  const ref = useRef(null)
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), [])
  const still = useMemo(() => prefersReducedMotion(), [])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    uniforms.uTime.value = t
    if (ref.current && !still) {
      ref.current.position.x = Math.sin(t * 0.16) * 13.4
    }
  })

  return (
    <mesh ref={ref} position={[0, 2.3, 0]} rotation-y={Math.PI / 2}>
      <planeGeometry args={[10.4, 5.4]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={scanVert}
        fragmentShader={scanFrag}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  )
}
