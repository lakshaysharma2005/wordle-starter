import GameTile from './GameTile.jsx'

/** A titled grid of saved games. `children` go below the grid. */
function GameSection({ title, games, onDelete, children }) {
  return (
    <section className="game-section">
      <h2>{title}</h2>
      <div className="game-grid">
        {games.map((game) => (
          <GameTile key={game.id} game={game} onDelete={onDelete} />
        ))}
      </div>
      {children}
    </section>
  )
}

export default GameSection
