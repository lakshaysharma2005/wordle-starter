const ROWS = [
  [...'qwertyuiop'],
  [...'asdfghjkl'],
  ['Enter', ...'zxcvbnm', 'Backspace'],
]
const LABELS = { Enter: 'Enter', Backspace: 'Delete' }

// Clicking a key must not focus it, or the next Enter would press that key again.
const keepFocus = (event) => event.preventDefault()

function Keyboard({ colors, onKey }) {
  return (
    <div className="keyboard">
      {ROWS.map((row) => (
        <div key={row[0]} className="keyboard-row">
          {row.map((key) => (
            <button
              key={key}
              type="button"
              className={`key ${LABELS[key] ? 'key-wide' : (colors[key] ?? '')}`}
              aria-label={colors[key] && `${key}, ${colors[key]}`}
              onMouseDown={keepFocus}
              onClick={() => onKey(key)}
            >
              {LABELS[key] ?? key}
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}

export default Keyboard
