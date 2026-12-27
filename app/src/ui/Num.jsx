import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { prefersReducedMotion } from '../store.js'

export default function Num({ value, decimals = 0, prefix = '', suffix = '' }) {
  const ref = useRef(null)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const final = Number(value) || 0
    if (prefersReducedMotion()) {
      node.textContent = prefix + final.toFixed(decimals) + suffix
      return
    }
    const box = { v: 0 }
    const tween = gsap.to(box, {
      v: final,
      duration: 1.35,
      ease: 'power2.out',
      onUpdate: () => {
        node.textContent = prefix + box.v.toFixed(decimals) + suffix
      }
    })
    return () => tween.kill()
  }, [value, decimals, prefix, suffix])

  return <span ref={ref}>{prefix}0{suffix}</span>
}
