import { useEffect, useState } from 'react'
import { deleteGame, listGames } from '../api.js'
import { isInProgress } from '../isInProgress.js'
import { WORD_LENGTHS } from '../newGame.js'
import ColorGuide from './ColorGuide.jsx'
import GameSection from './GameSection.jsx'
import NewGameButton from './NewGameButton.jsx'
import ThemeSwitch from './ThemeSwitch.jsx'

const COMPLETED_PER_PAGE = 12

/** `drafts` holds the letters typed but not submitted, by game ID. Those games are kept. */
function HomeScreen({ drafts, onShow, onStart }) {
  const [games, setGames] = useState(null)
  const [error, setError] = useState('')
  // Counts the times the player pressed Try again.
  const [attempt, setAttempt] = useState(0)
  const [completedShown, setCompletedShown] = useState(COMPLETED_PER_PAGE)

  useEffect(() => {
    let ignore = false
    async function loadGames() {
      try {
        const loaded = await listGames()
        if (ignore) return
        // Games with no guesses or typed letters are deleted.
        const isEmpty = ({ id, guesses }) => guesses.length === 0 && !drafts[id]
        setGames(loaded.filter((game) => !isEmpty(game)))
        await Promise.all(loaded.filter(isEmpty).map(({ id }) => deleteGame(id)))
      } catch (err) {
        if (!ignore) setError(err.message)
      }
    }
    loadGames()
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
