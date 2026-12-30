function Board({ game, typed = '' }) {
  const { guesses, word_length: letters, max_guesses: rows } = game

  return (
    <div className="board" style={{ '--letters': letters, '--rows': rows }}>
      {Array.from({ length: rows }, (_, row) => {
        const guess = guesses[row]
        const word = guess?.word ?? (row === guesses.length ? typed : '')

        return (
          <div key={row} className="board-row">
            {Array.from({ length: letters }, (_, i) => {
              const letter = word[i]
              const color = guess?.result[i]
              return (
                <div
                  key={i}
                  className={`tile ${color ?? (letter ? 'typed' : '')}`}
                  role={letter && 'img'}
                  aria-label={letter && (color ? `${letter}, ${color}` : letter)}
                >
                  {letter}
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

export default Board
