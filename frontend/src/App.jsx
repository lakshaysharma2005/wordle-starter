import { useSyncExternalStore } from 'react'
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

  return gameId ? <GameScreen key={gameId} gameId={gameId} /> : <HomeScreen />
}

export default App
