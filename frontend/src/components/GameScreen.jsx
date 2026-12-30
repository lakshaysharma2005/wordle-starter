import { useEffect, useEffectEvent, useState } from 'react'
import { getGame, submitGuess } from '../api.js'
import { getKeyColors } from '../keyColors.js'
import Board from './Board.jsx'
import Keyboard from './Keyboard.jsx'

function GameScreen({ gameId }) {
  const [game, setGame] = useState(null)
  const [typed, setTyped] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    let ignore = false
    getGame(gameId)
      .then((loaded) => !ignore && setGame(loaded))
      .catch((err) => !ignore && setMessage(err.message))
    return () => {
      ignore = true
    }
  }, [gameId])

  async function submit() {
    setSending(true)
    try {
      setGame(await submitGuess(gameId, typed))
      setTyped('')
    } catch (err) {
      setMessage(err.message)
      // A conflict means the game changed elsewhere, such as in another tab.
      if (err.status === 409) await getGame(gameId).then(setGame, () => {})
    } finally {
      setSending(false)
    }
  }

  function handleKey(key) {
    if (game?.status !== 'in_progress' || sending) return
    setMessage('')
    if (key === 'Enter') submit()
    else if (key === 'Backspace') setTyped(typed.slice(0, -1))
    else if (typed.length < game.word_length) setTyped(typed + key)
  }

  const handleKeyDown = useEffectEvent((event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === 'Enter') {
      // Enter on a focused button or link should press it, not submit the guess.
      if (event.repeat || event.target.closest?.('a, button')) return
      handleKey('Enter')
    } else if (event.key === 'Backspace') {
      handleKey('Backspace')
    } else if (/^[a-z]$/i.test(event.key)) {
      handleKey(event.key.toLowerCase())
    }
  })

  useEffect(() => {
    const listener = (event) => handleKeyDown(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  if (!game) {
    return (
      <main className="panel game">
        <p className={message ? 'message' : 'message loading'} role="status">
          {message || 'Loading your game…'}
        </p>
        {message && (
          <a className="button button-primary home-button" href="#/">
            Home
          </a>
        )}
      </main>
    )
  }

  const used = game.guesses.length

  if (game.status !== 'in_progress') {
    const answer = <strong className="answer">{game.answer}</strong>
    return (
      <main className="panel game">
        <h1 className="result-title">{game.status === 'won' ? 'you won' : 'you lost'}</h1>
        <p className="result-detail" role="status">
          {game.status === 'won' ? (
            <>
              You got {answer} in {used} of {game.max_guesses} guesses.
            </>
          ) : (
            <>The word was {answer}.</>
          )}
        </p>
        <Board game={game} />
        <a className="button button-primary home-button" href="#/">
          Home
        </a>
      </main>
    )
  }

  return (
    <main className="panel game">
      <a className="button leave-button" href="#/">
        Home
      </a>
      <h1 className="game-title">{game.word_length} letters</h1>
      <p className="game-detail">
        {used} of {game.max_guesses} guesses used
      </p>
      <Board game={game} typed={typed} />
      <p className="message game-message" role="status">
        {message}
      </p>
      <Keyboard colors={getKeyColors(game.guesses)} onKey={handleKey} />
    </main>
  )
}

export default GameScreen
