import { useRef } from 'react'

// A question mark drawn on a 5 letter grid: g is a green square, y is a yellow one.
const QUESTION_MARK = ['.ggg.', 'g...g', '...g.', '..g..', '.....', '..y..'].join('')
const SQUARE_COLORS = { g: 'green', y: 'yellow' }

/** Starts a game. Hovering shows the empty grid, or a question mark for a random length. */
function NewGameButton({ wordLength, disabled, starting, onStart }) {
  const previewRef = useRef(null)
  const isRandom = wordLength === 'random'
  const letters = isRandom ? 5 : wordLength
  // A game has one more guess than the word has letters.
  const cellCount = letters * (letters + 1)

  function handleClick() {
    const { left, top, width, height } = previewRef.current.getBoundingClientRect()
    onStart(wordLength, { x: left + width / 2, y: top + height / 2 })
  }

  return (
    <div className="new-game-option">
      <button
        type="button"
        className="button"
        disabled={disabled}
        onClick={handleClick}
      >
        {isRandom ? 'Random' : `${wordLength} letters`}
      </button>
      <div
        ref={previewRef}
        className={starting ? 'grid-preview starting' : 'grid-preview'}
        aria-hidden="true"
      >
        <div className="grid-preview-cells" style={{ '--letters': letters }}>
          {Array.from({ length: cellCount }, (_, i) => (
            <span key={i} className={isRandom ? SQUARE_COLORS[QUESTION_MARK[i]] : undefined} />
          ))}
        </div>
      </div>
    </div>
  )
}

export default NewGameButton
