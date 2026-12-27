// Shared mutable bits that change every frame. Keeping these out of React state
// avoids re-rendering the tree on scroll or pointer movement.

export const CHAPTERS = 6

export const CHAPTER_TITLES = [
  'OVERTURE',
  'THE FIELD',
  'LATENCY',
  'PROJECTS',
  'LEDGER',
  'INTERFACE'
]

export const scrollState = {
  progress: 0
}

export const cameraReadout = { x: 0, y: 0, z: 0 }

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches
