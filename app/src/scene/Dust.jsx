import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { prefersReducedMotion } from '../store.js'

export default function Dust() {
  const ref = useRef(null)
  const still = useMemo(() => prefersReducedMotion(), [])

  const geometry = useMemo(() => {
    const count = 380
    const pos = new Float32Array(count * 3)
    let seed = 11
    const rnd = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rnd() - 0.5) * 58
      pos[i * 3 + 1] = rnd() * 15 + 0.4
      pos[i * 3 + 2] = (rnd() - 0.5) * 34
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return g
  }, [])

  useFrame(({ clock }) => {
    if (ref.current && !still) ref.current.rotation.y = clock.elapsedTime * 0.008
  })

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial
        size={0.05}
        color="#9AA0AE"
        transparent
        opacity={0.5}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  )
}
