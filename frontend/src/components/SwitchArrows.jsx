// Clicking an arrow must not focus it, or the next Enter would press it instead of guessing.
const keepFocus = (event) => event.preventDefault()

const ARROWS = [
  { direction: -1, side: 'left', label: 'Previous game', path: 'M15 5l-7 7 7 7' },
  { direction: 1, side: 'right', label: 'Next game', path: 'M9 5l7 7-7 7' },
]

/** `focused` is the direction of the arrow that should start with the focus, if any. */
function SwitchArrows({ disabled, focused, onSwitch }) {
  return ARROWS.map(({ direction, side, label, path }) => (
    <button
      key={side}
      type="button"
      className={`button switch-arrow switch-arrow-${side}`}
      aria-label={label}
      autoFocus={focused === direction}
      disabled={disabled}
      onMouseDown={keepFocus}
      onClick={(event) => onSwitch(direction, document.activeElement === event.currentTarget)}
    >
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path
          d={path}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  ))
}

export default SwitchArrows
