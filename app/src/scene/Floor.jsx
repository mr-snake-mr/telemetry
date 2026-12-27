import { useMemo } from 'react'
import { floorFrag, floorVert } from './shaders.js'

export default function Floor() {
  const uniforms = useMemo(() => ({}), [])
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]}>
      <planeGeometry args={[220, 220]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={floorVert}
        fragmentShader={floorFrag}
        toneMapped={false}
        depthWrite={false}
      />
    </mesh>
  )
}
