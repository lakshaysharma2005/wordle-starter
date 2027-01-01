import { useLayoutEffect } from 'react'
import { useAnimate } from 'motion/react'
import { EASE_OUT } from '../easing.js'

// The size of the cells in the home screen's grid preview. Matches .grid-preview-cells.
const PREVIEW_CELL = 16
const PREVIEW_GAP = 3

/**
 * With `previewCenter`, the board grows out of the grid preview that was centered there.
 * `rejected` shakes the row being typed, then calls `onShaken`, so that it can shake again.
 * `justWon` makes the last guess hop.
 */
function Board({ game, typed = '', previewCenter, rejected, onShaken, justWon }) {
  const { guesses, word_length: letters, max_guesses: rows } = game
  const [scope, animate] = useAnimate()

  // Runs once: a new game gets a new board.
  useLayoutEffect(() => {
    if (!previewCenter) return
    const parent = scope.current.offsetParent.getBoundingClientRect()

    scope.current.querySelectorAll('.tile').forEach((tile, i) => {
      const row = Math.floor(i / letters)
      const column = i % letters
      const step = PREVIEW_CELL + PREVIEW_GAP
      const previewX = previewCenter.x + (column - (letters - 1) / 2) * step
      const previewY = previewCenter.y + (row - (rows - 1) / 2) * step
      const x = previewX - (parent.left + tile.offsetLeft + tile.offsetWidth / 2)
      const y = previewY - (parent.top + tile.offsetTop + tile.offsetHeight / 2)

      // Each row leaves just after the one above it.
      animate(
        tile,
        { x: [x, 0], y: [y, 0], scale: [PREVIEW_CELL / tile.offsetWidth, 1] },
        { duration: 0.65, delay: row * 0.05, ease: EASE_OUT },
      )
    })
  }, [previewCenter, letters, rows, scope, animate])

  return (
    <div
      ref={scope}
      className={previewCenter ? 'board from-preview' : 'board'}
      style={{ '--letters': letters, '--rows': rows }}
    >
      {Array.from({ length: rows }, (_, row) => {
        const guess = guesses[row]
        const isTyping = row === guesses.length
        const word = guess?.word ?? (isTyping ? typed : '')
        let effect = ''
        if (rejected && isTyping) effect = ' rejected'
        if (justWon && row === guesses.length - 1) effect = ' won'

        return (
          <div
            key={row}
            className={`board-row${effect}`}
            style={{ '--row': row }}
            onAnimationEnd={(event) => event.animationName === 'shake' && onShaken()}
          >
            {Array.from({ length: letters }, (_, i) => {
              const letter = word[i]
              const color = guess?.result[i]
              return (
                <div
                  key={i}
                  className={`tile ${color ?? (letter ? 'typed' : '')}`}
                  style={{ '--column': i }}
                  role={letter && 'img'}
                  aria-label={letter && (color ? `${letter}, ${color}` : letter)}
                >
                  {letter}
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

export default Board
