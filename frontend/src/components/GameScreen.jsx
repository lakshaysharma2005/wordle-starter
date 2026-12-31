import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { getGame, listGames, submitGuess } from '../api.js'
import { getKeyColors } from '../keyColors.js'
import { usePhysicalKeyboard } from '../usePhysicalKeyboard.js'
import Board from './Board.jsx'
import FinishedGame from './FinishedGame.jsx'
import Keyboard from './Keyboard.jsx'
import SwitchArrows from './SwitchArrows.jsx'

const MotionSpan = motion.span
const MotionDiv = motion.div
const SLIDE_DISTANCE = 120

// Milliseconds. WAVE is how long App.css takes to color a scored row.
const WAVE = 500
const PAUSE_BEFORE_RESULT = 400

/** Slides a line of text up from behind its own bottom edge. */
function MaskedLine({ animated, delay, children }) {
  return (
    <span className="masked-line">
      <MotionSpan
        initial={animated ? { y: '100%' } : false}
        animate={{ y: 0 }}
        transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </MotionSpan>
    </span>
  )
}

/** Shown until the game loads. `error` is set if it can't be, and `onRetry` if trying again may help. */
function LoadingGame({ error, onRetry }) {
  return (
    <main className="panel game">
      <p className={error ? 'message' : 'message loading'} role="status">
        {error || 'Loading your game…'}
      </p>
      {error && (
        <div className="load-actions">
          {onRetry && (
            <button type="button" className="button button-primary" onClick={onRetry}>
              Try again
            </button>
          )}
          <a className={onRetry ? 'button' : 'button button-primary'} href="#/">
            Home
          </a>
        </div>
      )}
    </main>
  )
}

/** `opened` is set for a new game or one reached with the arrows, so it is already loaded. */
function GameScreen({ gameId, opened, typed, onType, onSwitch }) {
  // Kept from the first render: App changes it just before this screen goes away.
  const [{ previewCenter, direction, focusArrow, ...initial }] = useState(opened ?? {})
  const [game, setGame] = useState(initial.game ?? null)
  // The games in progress, in the home screen's order.
  const [activeGames, setActiveGames] = useState(initial.activeGames ?? [])
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  // Set after a guess that isn't allowed, until the next key.
  const [rejected, setRejected] = useState(false)
  // The number of the guess whose row is changing color, or 0.
  const [revealing, setRevealing] = useState(0)
  // Not set when a finished game is reopened, so its ending plays only once.
  const [justFinished, setJustFinished] = useState(false)
  const [notFound, setNotFound] = useState(false)
  // Counts the times the player pressed Try again.
  const [attempt, setAttempt] = useState(0)
  const reducedMotion = useReducedMotion()

  const alreadyLoaded = Boolean(initial.game)
  const isNew = Boolean(previewCenter)

  useEffect(() => {
    if (alreadyLoaded) return
    let ignore = false
    getGame(gameId)
      .then((loaded) => !ignore && setGame(loaded))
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
        if (!ignore) setActiveGames(games.filter(({ status }) => status === 'in_progress'))
      })
      .catch((err) => !ignore && setMessage(err.message))
    return () => {
      ignore = true
    }
  }, [attempt])

  const isOver = game !== null && game.status !== 'in_progress'

  // The keyboard's colors and the result wait for the row to finish.
  useEffect(() => {
    if (!revealing) return
    const timer = setTimeout(() => setRevealing(0), isOver ? WAVE + PAUSE_BEFORE_RESULT : WAVE)
    return () => clearTimeout(timer)
  }, [revealing, isOver])

  const position = activeGames.findIndex(({ id }) => id === gameId)
  const canSwitch = position !== -1 && activeGames.length > 1

  function switchGame(step, arrowHadFocus) {
    const { length } = activeGames
    onSwitch({
      game: activeGames[(position + step + length) % length],
      // This game may have new guesses since the list was loaded.
      activeGames: activeGames.map((other) => (other.id === gameId ? game : other)),
      direction: step,
      focusArrow: arrowHadFocus,
    })
  }

  function retry() {
    setMessage('')
    setAttempt(attempt + 1)
  }

  async function submit() {
    setSending(true)
    try {
      const updated = await submitGuess(gameId, typed)
      setGame(updated)
      setJustFinished(updated.status !== 'in_progress')
      if (!reducedMotion) setRevealing(updated.guesses.length)
      onType('')
    } catch (err) {
      setMessage(err.message)
      setRejected(err.status === 422)
      // A conflict means the game changed elsewhere, such as in another tab.
      if (err.status === 409) await getGame(gameId).then(setGame, () => {})
    } finally {
      setSending(false)
    }
  }

  function handleKey(key) {
    if (game?.status !== 'in_progress' || sending) return
    setMessage('')
    setRejected(false)
    if (key === 'Enter') submit()
    else if (key === 'Backspace') onType(typed.slice(0, -1))
    else if (typed.length < game.word_length) onType(typed + key)
  }

  usePhysicalKeyboard(handleKey)

  if (!game) return <LoadingGame error={message} onRetry={notFound ? undefined : retry} />
  if (isOver && !revealing) return <FinishedGame game={game} justFinished={justFinished} />

  const shownGuesses = revealing ? game.guesses.slice(0, revealing - 1) : game.guesses

  return (
    <main className="panel game">
      <a className="button leave-button" href="#/">
        Home
      </a>
      <div className="game-heading">
        <h1 className="game-title">
          <MaskedLine animated={isNew} delay={0.1}>
            {game.word_length} letters
          </MaskedLine>
        </h1>
        <p className="game-detail">
          <MaskedLine animated={isNew} delay={0.18}>
            {game.guesses.length} of {game.max_guesses} guesses used
          </MaskedLine>
        </p>
        {canSwitch && (
          <SwitchArrows
            disabled={sending || isOver}
            focused={focusArrow ? direction : undefined}
            onSwitch={switchGame}
          />
        )}
      </div>
      <MotionDiv
        initial={direction ? { x: direction * SLIDE_DISTANCE, opacity: 0 } : false}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        <Board game={game} typed={typed} previewCenter={previewCenter} rejected={rejected} />
      </MotionDiv>
      <p className="message guess-message" role="status">
        {message}
      </p>
      <Keyboard
        colors={getKeyColors(shownGuesses)}
        onKey={handleKey}
        fadeIn={isNew}
      />
    </main>
  )
}

export default GameScreen
