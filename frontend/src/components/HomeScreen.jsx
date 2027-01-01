import { useEffect, useState } from 'react'
import { deleteGame, listGames } from '../api.js'
import { isInProgress } from '../isInProgress.js'
import { WORD_LENGTHS } from '../newGame.js'
import ColorGuide from './ColorGuide.jsx'
import GameSection from './GameSection.jsx'
import NewGameButton from './NewGameButton.jsx'
import ThemeSwitch from './ThemeSwitch.jsx'

const COMPLETED_PER_PAGE = 12

/** `drafts` changes when a guess that was still being sent is saved, which reloads the games. */
function HomeScreen({ drafts, onShow, onStart }) {
  const [games, setGames] = useState(null)
  const [error, setError] = useState('')
  // Counts the times the player pressed Try again.
  const [attempt, setAttempt] = useState(0)
  const [completedShown, setCompletedShown] = useState(COMPLETED_PER_PAGE)

  useEffect(() => {
    let ignore = false
    listGames()
      .then((loaded) => !ignore && setGames(loaded))
      .catch((err) => !ignore && setError(err.message))
    return () => {
      ignore = true
    }
  }, [drafts, attempt])

  useEffect(() => onShow(), [onShow])

  function retry() {
    setError('')
    setAttempt(attempt + 1)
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
  const inProgress = games?.filter(isInProgress) ?? []
  const completed = games?.filter((game) => !isInProgress(game)) ?? []

  return (
    <main className="panel home">
      <p className="wordmark">Wordle</p>
      <ThemeSwitch />
      <header className="home-header">
        <h1 className="home-title">pick a word length</h1>
        <p className="home-subtitle">You get one more guess than the word has letters.</p>
        <div className="new-game">
          {[...WORD_LENGTHS, 'random'].map((length) => (
            <NewGameButton key={length} wordLength={length} onStart={onStart} />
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
        <GameSection title="In progress" games={inProgress} onDelete={removeGame} />
      )}

      {completed.length > 0 && (
        <GameSection
          title="Completed"
          games={completed.slice(0, completedShown)}
          onDelete={removeGame}
        >
          {completed.length > completedShown && (
            <button
              type="button"
              className="button show-more"
              onClick={() => setCompletedShown(completedShown + COMPLETED_PER_PAGE)}
            >
              Show more
            </button>
          )}
        </GameSection>
      )}
    </main>
  )
}

export default HomeScreen
