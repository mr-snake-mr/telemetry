import { CHAPTER_TITLES } from '../store.js'

export default function Spine({ chapter, onJump }) {
  return (
    <nav className="spine" aria-label="Chapters">
      {CHAPTER_TITLES.map((title, i) => (
        <button
          key={title}
          type="button"
          onClick={() => onJump(i)}
          aria-current={chapter === i ? 'true' : 'false'}
        >
          <span className="idx">{String(i).padStart(2, '0')}</span>
          <span className="lbl">{title}</span>
        </button>
      ))}
    </nav>
  )
}
