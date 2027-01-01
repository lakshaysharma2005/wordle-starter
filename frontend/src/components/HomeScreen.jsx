import { useEffect, useRef, useState } from 'react'
import { createGame, deleteEmptyGame, deleteGame, listGames } from '../api.js'
import { isInProgress } from '../isInProgress.js'
import ColorGuide from './ColorGuide.jsx'
import GameSection from './GameSection.jsx'
import NewGameButton from './NewGameButton.jsx'
import ThemeSwitch from './ThemeSwitch.jsx'

const WORD_LENGTHS = [5, 6, 7, 8, 'random']
const COMPLETED_PER_PAGE = 12

/** Deletes the games with no guesses or typed letters. Returns the games left and any error. */
async function deleteEmpty(games, drafts) {
  const empty = games.filter(({ id, guesses }) => guesses.length === 0 && !drafts[id])
  const results = await Promise.allSettled(empty.map(({ id }) => deleteEmptyGame(id)))
  const deleted = empty.filter((_, i) => results[i].status === 'fulfilled')
  // A conflict means the game was started in another tab since the list loaded, so it is kept.
  const failed = results.find(
    ({ status, reason }) => status === 'rejected' && reason.status !== 409,
  )
  return {
    games: games.filter((game) => !deleted.includes(game)),
    error: failed && `Couldn't delete an empty game: ${failed.reason.message}`,
  }
}

/** `drafts` holds the letters typed but not submitted, by game ID. Those games are kept. */
function HomeScreen({ drafts, onShow, onGameCreated }) {
  const [games, setGames] = useState(null)
  const [error, setError] = useState('')
  // The word length of the game being created, or null.
  const [creating, setCreating] = useState(null)
  // Counts the times the player pressed Try again.
  const [attempt, setAttempt] = useState(0)
  // Set while a game is being created, so that the clean-up can't delete it.
  const creatingRef = useRef(false)
  // False once the player has left this screen.
  const shownRef = useRef(true)
  const [completedShown, setCompletedShown] = useState(COMPLETED_PER_PAGE)

  useEffect(() => {
    let ignore = false
    async function loadGames() {
      try {
        const loaded = await listGames()
        if (ignore) return
        const result = creatingRef.current ? { games: loaded } : await deleteEmpty(loaded, drafts)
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
  }, [drafts, attempt])

  useEffect(() => {
    shownRef.current = true
    return () => {
      shownRef.current = false
    }
  }, [])

  useEffect(() => onShow(), [onShow])

  function retry() {
    setError('')
    setAttempt(attempt + 1)
  }

  async function startGame(wordLength, previewCenter) {
    creatingRef.current = true
    setCreating(wordLength)
    setError('')
    try {
      const game = await createGame(wordLength)
      // The player may have opened another game while waiting. The next clean-up deletes this one.
      if (shownRef.current) onGameCreated(game, previewCenter)
    } catch (err) {
      creatingRef.current = false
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
