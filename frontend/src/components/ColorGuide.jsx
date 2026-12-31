const COLORS = [
  { color: 'green', letter: 'r', meaning: 'Green: right letter, right place' },
  { color: 'yellow', letter: 'p', meaning: 'Yellow: in the word, wrong place' },
  { color: 'gray', letter: 'c', meaning: 'Gray: not in the word' },
]

/** What the tile colors mean. Shown until the player has a saved game. */
function ColorGuide() {
  return (
    <section className="game-section color-guide">
      <h2>How it works</h2>
      <ul>
        {COLORS.map(({ color, letter, meaning }) => (
          <li key={color}>
            <span className={`tile ${color}`} aria-hidden="true">
              {letter}
            </span>
            {meaning}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default ColorGuide
