import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { EASE_OUT } from '../easing.js'
import { isInProgress } from '../isInProgress.js'
import { getKeyColors } from '../keyColors.js'
import { getGameHash } from '../newGame.js'
import { useGame } from '../useGame.js'
import { usePhysicalKeyboard } from '../usePhysicalKeyboard.js'
import Board from './Board.jsx'
import FinishedGame from './FinishedGame.jsx'
import Keyboard from './Keyboard.jsx'
import LoadingGame from './LoadingGame.jsx'
import MaskedLine from './MaskedLine.jsx'
import SwitchArrows from './SwitchArrows.jsx'

const MotionDiv = motion.div
const SLIDE_DISTANCE = 120

// Milliseconds. WAVE is how long App.css takes to color a scored row.
const WAVE = 500
const PAUSE_BEFORE_RESULT = 400

/** `opened` is set for a new game or one reached with the arrows, so it is already loaded. */
function GameScreen({ gameId, opened, typed, onType, onSwitch }) {
  // Kept from the first render: App changes it just before this screen goes away.
  const [{ previewCenter, direction, focusArrow, ...initial }] = useState(opened ?? {})
  // The number of the guess whose row is changing color, or 0.
  const [revealing, setRevealing] = useState(0)
  // Not set when a finished game is reopened, so its ending plays only once.
  const [justFinished, setJustFinished] = useState(false)
  const reducedMotion = useReducedMotion()

  const isNew = Boolean(previewCenter)

  const {
    game,
    activeGames,
    message,
    sending,
    rejected,
    notFound,
    retry,
    clearMessage,
    clearRejected,
    submit,
  } = useGame(gameId, initial, handleScored)

  const isOver = game !== null && !isInProgress(game)

  // The first guess saves a new game, so its address becomes that of a saved one.
  const justSaved = Boolean(initial.game?.unsaved && game && !game.unsaved)
  useEffect(() => {
    if (justSaved) window.location.replace(getGameHash({ id: gameId }))
  }, [justSaved, gameId])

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

  function handleScored(updated) {
    setJustFinished(!isInProgress(updated))
    if (!reducedMotion) setRevealing(updated.guesses.length)
    onType('')
  }

  function handleKey(key) {
    if (!game || isOver || sending) return
    clearMessage()
    if (key === 'Enter') submit(typed)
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
        transition={{ duration: 0.3, ease: EASE_OUT }}
      >
        <Board
          game={game}
          typed={typed}
          previewCenter={previewCenter}
          rejected={rejected}
          onShaken={clearRejected}
        />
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
