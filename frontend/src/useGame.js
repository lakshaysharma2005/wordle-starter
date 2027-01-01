import { useEffect, useState } from 'react'
import { createGame, getGame, listGames, submitGuess } from './api.js'
import { isInProgress } from './isInProgress.js'

/** Guesses are only ever added, so the copy with more of them is the newer one. */
function newest(current, latest) {
  return current && current.guesses.length >= latest.guesses.length ? current : latest
}

/**
 * Loads a game, keeps it up to date and submits its guesses. An unsaved game is saved by its
 * first guess.
 *
 * `initial` has the `game` and `activeGames` if they are already loaded. `onScored` is called
 * with the updated game after a guess is scored.
 */
export function useGame(gameId, initial, onScored) {
  const [game, setGame] = useState(initial.game ?? null)
  // The games in progress, in the home screen's order.
  const [activeGames, setActiveGames] = useState(initial.activeGames ?? [])
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  // Set after a guess that isn't allowed, until its row has shaken or the next key.
  const [rejected, setRejected] = useState(false)
  const [notFound, setNotFound] = useState(false)
  // Counts the times the player pressed Try again.
  const [attempt, setAttempt] = useState(0)

  const alreadyLoaded = Boolean(initial.game)

  useEffect(() => {
    if (alreadyLoaded) return
    let ignore = false
    getGame(gameId)
      .then((loaded) => !ignore && setGame((current) => newest(current, loaded)))
      .catch((err) => {
        if (ignore) return
        setMessage(err.message)
        setNotFound(err.status === 404)
      })
    return () => {
      ignore = true
    }
  }, [gameId, alreadyLoaded, attempt])

  useEffect(() => {
    let ignore = false
    listGames()
      .then((games) => {
        if (ignore) return
        // The server doesn't know about unsaved games, so they are carried over.
        setActiveGames((current) => [
          ...current.filter(({ id, unsaved }) => unsaved && !games.some((game) => game.id === id)),
          ...games.filter(isInProgress),
        ])
        // A game reached with the arrows may have been played in another tab since.
        const latest = games.find(({ id }) => id === gameId)
        if (latest) setGame((current) => newest(current, latest))
      })
      .catch((err) => !ignore && setMessage(err.message))
    return () => {
      ignore = true
    }
  }, [gameId, attempt])

  function retry() {
    setMessage('')
    setAttempt(attempt + 1)
  }

  function clearMessage() {
    setMessage('')
    setRejected(false)
  }

  function showScored(updated) {
    setGame(updated)
    onScored(updated)
  }

  /** After a failed guess: the reply may have been lost, or the game changed in another tab. */
  async function reload(word) {
    const hasWord = ({ guesses }) => guesses.some((guess) => guess.word === word)
    try {
      const latest = await getGame(gameId)
      if (hasWord(latest) && !hasWord(game)) {
        clearMessage()
        showScored(latest)
      } else {
        setGame((current) => newest(current, latest))
      }
    } catch (err) {
      // An unsaved game isn't on the server yet, so the player can try again.
      if (err.status !== 404 || game.unsaved) return
      setGame(null)
      setNotFound(true)
      setMessage(err.message)
    }
  }

  async function submit(word) {
    // Checked here too, so that a short word doesn't wait for the server.
    if (word.length !== game.word_length) {
      setMessage(`Guess must be ${game.word_length} letters`)
      setRejected(true)
      return
    }
    setSending(true)
    try {
      showScored(
        game.unsaved
          ? await createGame(gameId, game.word_length, word)
          : await submitGuess(gameId, word),
      )
    } catch (err) {
      setMessage(err.message)
      setRejected(err.status === 422)
      // A rejected first guess saved nothing, so there is nothing to load.
      if (!(game.unsaved && err.status === 422)) await reload(word)
    } finally {
      setSending(false)
    }
  }

  return {
    game,
    activeGames,
    message,
    sending,
    rejected,
    notFound,
    retry,
    clearMessage,
    clearRejected: () => setRejected(false),
    submit,
  }
}
