import { useCallback, useState, useSyncExternalStore } from 'react'
import { MotionConfig } from 'motion/react'
import GameScreen from './components/GameScreen.jsx'
import HomeScreen from './components/HomeScreen.jsx'
import { getGameHash, makeNewGame, parseGameHash } from './newGame.js'
import './App.css'

// The open game is kept in the address, so refreshing the page reopens it.
function subscribeToHash(onChange) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

function App() {
  const hash = useSyncExternalStore(subscribeToHash, () => window.location.hash)
  const addressed = parseGameHash(hash)
  const gameId = addressed?.id

  // How the open game was reached, when its data is already here. A new game has the
  // `previewCenter` its board grows out of. A game reached with the arrows has the
  // `direction` its board slides in from. Showing the home screen again clears it.
  const [opened, setOpened] = useState(null)
  const clearOpened = useCallback(() => setOpened(null), [])

  // Letters typed but not submitted, by game ID.
  const [drafts, setDrafts] = useState({})

  function startGame(wordLength, previewCenter) {
    const game = makeNewGame(wordLength)
    setOpened({ game, activeGames: [game], previewCenter })
    window.location.assign(getGameHash(game))
  }

  function switchGame(next) {
    setOpened(next)
    // Replaces the address, so the browser's Back button still leads home.
    window.location.replace(getGameHash(next.game))
  }

  // A new game that was reopened by refreshing the page.
  const reopened = addressed?.unsaved ? { game: addressed, activeGames: [addressed] } : null

  return (
    <MotionConfig reducedMotion="user">
      {gameId ? (
        <GameScreen
          key={gameId}
          gameId={gameId}
          opened={opened?.game.id === gameId ? opened : reopened}
          typed={drafts[gameId] ?? ''}
          onType={(typed) => setDrafts((current) => ({ ...current, [gameId]: typed }))}
          onSwitch={switchGame}
        />
      ) : (
        <HomeScreen
          drafts={drafts}
          onShow={clearOpened}
          onStart={startGame}
        />
      )}
    </MotionConfig>
  )
}

export default App
