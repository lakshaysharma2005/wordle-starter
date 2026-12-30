function GameTile({ game }) {
  const href = `#/games/${game.id}`

  if (game.status !== 'in_progress') {
    return (
      <a className="game-tile" href={href}>
        <span className="game-tile-title game-tile-answer">{game.answer}</span>
        <span className="game-tile-detail">Completed</span>
      </a>
    )
  }

  const used = game.guesses.length
  return (
    <a className="game-tile" href={href}>
      <span className="game-tile-title">{game.word_length} letters</span>
      <span className="game-tile-detail">
        {used} of {game.max_guesses} guesses used
      </span>
      <span className="progress" aria-hidden="true">
        {Array.from({ length: game.max_guesses }, (_, i) => (
          <span key={i} className={i < used ? 'progress-step used' : 'progress-step'} />
        ))}
      </span>
    </a>
  )
}

export default GameTile
