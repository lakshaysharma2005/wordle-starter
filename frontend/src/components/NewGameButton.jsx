/** Starts a game. Hovering shows the empty grid, or a question mark for a random length. */
function NewGameButton({ wordLength, disabled, onStart }) {
  const isRandom = wordLength === 'random'
  // A game has one more guess than the word has letters.
  const cellCount = isRandom ? 0 : wordLength * (wordLength + 1)

  return (
    <div className="new-game-option">
      <button
        type="button"
        className={isRandom ? 'button button-primary' : 'button'}
        disabled={disabled}
        onClick={() => onStart(wordLength)}
      >
        {isRandom ? 'Random' : `${wordLength} letters`}
      </button>
      <div className="grid-preview" aria-hidden="true">
        {isRandom ? (
          <span className="grid-preview-unknown">?</span>
        ) : (
          <div className="grid-preview-cells" style={{ '--letters': wordLength }}>
            {Array.from({ length: cellCount }, (_, i) => (
              <span key={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default NewGameButton
