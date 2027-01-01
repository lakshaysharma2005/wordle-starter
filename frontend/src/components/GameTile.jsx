import { useState } from 'react'
import { isInProgress } from '../isInProgress.js'
import { getGameHash } from '../newGame.js'

function GameTile({ game, onDelete }) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const inProgress = isInProgress(game)
  const used = game.guesses.length
  const name = inProgress ? `${game.word_length} letter game` : game.answer

  // Deleting can't be undone, so the first click only asks.
  async function handleDelete() {
    if (!confirming) {
      setConfirming(true)
      return
    }
    setDeleting(true)
    await onDelete(game.id)
    setDeleting(false)
    setConfirming(false)
  }

  return (
    <div className="game-tile" onMouseLeave={() => setConfirming(false)}>
      <a className="game-tile-link" href={getGameHash(game)}>
        {inProgress ? (
          <>
            <span className="game-tile-title">{game.word_length} letters</span>
            <span className="game-tile-detail">
              {used} of {game.max_guesses} guesses used
            </span>
            <span className="progress" aria-hidden="true">
              {Array.from({ length: game.max_guesses }, (_, i) => (
                <span key={i} className={i < used ? 'progress-step used' : 'progress-step'} />
              ))}
            </span>
          </>
        ) : (
          <>
            <span className={`game-tile-answer ${game.status}`} role="img" aria-label={game.answer}>
              {[...game.answer].map((letter, i) => (
                <span key={i}>{letter}</span>
              ))}
            </span>
            <span className="game-tile-detail">{game.status === 'won' ? 'Won' : 'Lost'}</span>
          </>
        )}
      </a>
      <button
        type="button"
        className={confirming ? 'delete-button confirming' : 'delete-button'}
        aria-label={confirming ? `Confirm deleting ${name}` : `Delete ${name}`}
        disabled={deleting}
        onClick={handleDelete}
        onBlur={() => setConfirming(false)}
      >
        {confirming ? (
          'Delete?'
        ) : (
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path
              d="M2.5 4h11M6 4V2.5h4V4M4 4l.6 9.5h6.8L12 4M6.7 6.5v4.5M9.3 6.5v4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>
    </div>
  )
}

export default GameTile
