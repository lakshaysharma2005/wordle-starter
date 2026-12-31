import { useEffect, useState } from 'react'
import { createGame, deleteGame, listGames } from '../api.js'
import ColorGuide from './ColorGuide.jsx'
import GameTile from './GameTile.jsx'
import NewGameButton from './NewGameButton.jsx'
import ThemeSwitch from './ThemeSwitch.jsx'

const WORD_LENGTHS = [5, 6, 7, 8, 'random']
const COMPLETED_PER_PAGE = 12

/** Deletes the game with this ID if it has no guesses. Returns the games left and any error. */
async function deleteIfEmpty(games, id) {
  const game = games.find((other) => other.id === id)
  if (game?.guesses.length !== 0) return { games }
  try {
    await deleteGame(id)
    return { games: games.filter((other) => other !== game) }
  } catch (err) {
    return { games, error: `Couldn't delete the empty game: ${err.message}` }
  }
}

/** `deleteIfEmptyId` is the game just left. It is deleted if it has no guesses. */
function HomeScreen({ deleteIfEmptyId, onShow, onGameCreated }) {
  const [games, setGames] = useState(null)
  const [error, setError] = useState('')
  // The word length of the game being created, or null.
  const [creating, setCreating] = useState(null)
  // Counts the times the player pressed Try again.
  const [attempt, setAttempt] = useState(0)
  const [completedShown, setCompletedShown] = useState(COMPLETED_PER_PAGE)

  useEffect(() => {
    let ignore = false
    async function loadGames() {
      try {
        const loaded = await listGames()
        if (ignore) return
        const result = await deleteIfEmpty(loaded, deleteIfEmptyId)
        if (ignore) return
        setGames(result.games)
        if (result.error) setError(result.error)
      } catch (err) {
        if (!ignore) setError(err.message)
      }
    }
    loadGames()
    return () => {
      ignore = true
    }
  }, [deleteIfEmptyId, attempt])

  useEffect(() => onShow(), [onShow])

  function retry() {
    setError('')
    setAttempt(attempt + 1)
  }

  async function startGame(wordLength, previewCenter) {
    setCreating(wordLength)
    setError('')
    try {
      onGameCreated(await createGame(wordLength), previewCenter)
    } catch (err) {
      setError(err.message)
      setCreating(null)
    }
  }

  async function removeGame(id) {
    setError('')
    try {
      await deleteGame(id)
      setGames((current) => current.filter((game) => game.id !== id))
    } catch (err) {
      setError(`Couldn't delete the game: ${err.message}`)
    }
  }

  // The API already sorts the games, so filtering keeps the right order.
  const inProgress = games?.filter((game) => game.status === 'in_progress') ?? []
  const completed = games?.filter((game) => game.status !== 'in_progress') ?? []

  return (
    <main className="panel home">
      <p className="wordmark">Wordle</p>
      <ThemeSwitch />
      <header className="home-header">
        <h1 className="home-title">pick a word length</h1>
        <p className="home-subtitle">You get one more guess than the word has letters.</p>
        <div className="new-game">
          {WORD_LENGTHS.map((length) => (
            <NewGameButton
              key={length}
              wordLength={length}
              disabled={creating !== null}
              starting={creating === length}
              onStart={startGame}
            />
          ))}
        </div>
        <p className={error ? 'message' : 'message loading'} role="status">
          {error || (!games && 'Loading your games…')}
        </p>
        {!games && error && (
          <div className="load-actions">
            <button type="button" className="button button-primary" onClick={retry}>
              Try again
            </button>
          </div>
        )}
      </header>

      {games?.length === 0 && <ColorGuide />}

      {inProgress.length > 0 && (
        <section className="game-section">
          <h2>In progress</h2>
          <div className="game-grid">
            {inProgress.map((game) => (
              <GameTile key={game.id} game={game} onDelete={removeGame} />
            ))}
          </div>
        </section>
      )}

      {completed.length > 0 && (
        <section className="game-section">
          <h2>Completed</h2>
          <div className="game-grid">
            {completed.slice(0, completedShown).map((game) => (
              <GameTile key={game.id} game={game} onDelete={removeGame} />
            ))}
          </div>
          {completed.length > completedShown && (
            <button
              type="button"
              className="button show-more"
              onClick={() => setCompletedShown(completedShown + COMPLETED_PER_PAGE)}
            >
              Show more
            </button>
          )}
        </section>
      )}
    </main>
  )
}

export default HomeScreen
