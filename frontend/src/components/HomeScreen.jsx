import { useEffect, useState } from 'react'
import { createGame, listGames } from '../api.js'
import GameTile from './GameTile.jsx'

const WORD_LENGTHS = [5, 6, 7, 8]
const COMPLETED_PER_PAGE = 12

function HomeScreen() {
  const [games, setGames] = useState(null)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [completedShown, setCompletedShown] = useState(COMPLETED_PER_PAGE)

  useEffect(() => {
    let ignore = false
    listGames()
      .then((loaded) => !ignore && setGames(loaded))
      .catch((err) => !ignore && setError(err.message))
    return () => {
      ignore = true
    }
  }, [])

  async function startGame(wordLength) {
    setCreating(true)
    setError('')
    try {
      const game = await createGame(wordLength)
      window.location.assign(`#/games/${game.id}`)
    } catch (err) {
      setError(err.message)
      setCreating(false)
    }
  }

  // The API already sorts the games, so filtering keeps the right order.
  const inProgress = games?.filter((game) => game.status === 'in_progress') ?? []
  const completed = games?.filter((game) => game.status !== 'in_progress') ?? []

  return (
    <main className="panel home">
      <header className="home-header">
        <h1 className="home-title">pick a word length</h1>
        <p className="home-subtitle">You get one more guess than the word has letters.</p>
        <div className="new-game">
          {WORD_LENGTHS.map((length) => (
            <button
              key={length}
              type="button"
              className="button"
              disabled={creating}
              onClick={() => startGame(length)}
            >
              {length} letters
            </button>
          ))}
          <button
            type="button"
            className="button button-primary"
            disabled={creating}
            onClick={() => startGame('random')}
          >
            Random
          </button>
        </div>
        <p className={error ? 'message' : 'message loading'} role="status">
          {error || (!games && 'Loading your games…')}
        </p>
      </header>

      {inProgress.length > 0 && (
        <section className="game-section">
          <h2>In progress</h2>
          <div className="game-grid">
            {inProgress.map((game) => (
              <GameTile key={game.id} game={game} />
            ))}
          </div>
        </section>
      )}

      {completed.length > 0 && (
        <section className="game-section">
          <h2>Completed</h2>
          <div className="game-grid">
            {completed.slice(0, completedShown).map((game) => (
              <GameTile key={game.id} game={game} />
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
