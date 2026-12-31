import { useCallback, useState, useSyncExternalStore } from 'react'
import { MotionConfig } from 'motion/react'
import GameScreen from './components/GameScreen.jsx'
import HomeScreen from './components/HomeScreen.jsx'
import './App.css'

// The open game is kept in the address (#/games/<id>), so refreshing the page reopens it.
function subscribeToHash(onChange) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

function App() {
  const hash = useSyncExternalStore(subscribeToHash, () => window.location.hash)
  const gameId = hash.match(/^#\/games\/([\w-]+)$/)?.[1]

  // How the open game was reached, when its data is already here. A new game has the
  // `previewCenter` its board grows out of. A game reached with the arrows has the
  // `direction` its board slides in from. Showing the home screen again clears it.
  const [opened, setOpened] = useState(null)
  const clearOpened = useCallback(() => setOpened(null), [])

  // Letters typed but not submitted, by game ID.
  const [drafts, setDrafts] = useState({})

  // The last game shown. The home screen deletes it if it was left without being started.
  const [lastGameId, setLastGameId] = useState(gameId)
  if (gameId && gameId !== lastGameId) setLastGameId(gameId)

  function openNewGame(game, previewCenter) {
    setOpened({ game, previewCenter })
    window.location.assign(`#/games/${game.id}`)
  }

  function switchGame(next) {
    setOpened(next)
    // Replaces the address, so the browser's Back button still leads home.
    window.location.replace(`#/games/${next.game.id}`)
  }

  return (
    <MotionConfig reducedMotion="user">
      {gameId ? (
        <GameScreen
          key={gameId}
          gameId={gameId}
          opened={opened?.game.id === gameId ? opened : null}
          typed={drafts[gameId] ?? ''}
          onType={(typed) => setDrafts((current) => ({ ...current, [gameId]: typed }))}
          onSwitch={switchGame}
        />
      ) : (
        <HomeScreen
          // Typed letters count as a start, so that game is kept.
          deleteIfEmptyId={drafts[lastGameId] ? undefined : lastGameId}
          onShow={clearOpened}
          onGameCreated={openNewGame}
        />
      )}
    </MotionConfig>
  )
}

export default App
