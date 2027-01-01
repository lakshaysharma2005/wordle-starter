import { useLayoutEffect } from 'react'
import { useAnimate } from 'motion/react'
import { EASE_OUT } from '../easing.js'

// The size of the cells in the home screen's grid preview, in pixels.
export const PREVIEW_CELL = 16
export const PREVIEW_GAP = 3

// Seconds. Each row of a new board leaves the preview just after the one above it.
const GROW = 0.65
const ROW_DELAY = 0.05

// The same timing for the tile borders, which App.css animates.
const GROW_STYLE = {
  '--grow': `${GROW}s`,
  '--row-delay': `${ROW_DELAY}s`,
  '--ease-out': `cubic-bezier(${EASE_OUT})`,
}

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

      animate(
        tile,
        { x: [x, 0], y: [y, 0], scale: [PREVIEW_CELL / tile.offsetWidth, 1] },
        { duration: GROW, delay: row * ROW_DELAY, ease: EASE_OUT },
      )
    })
  }, [previewCenter, letters, rows, scope, animate])

  return (
    <div
      ref={scope}
      className={previewCenter ? 'board from-preview' : 'board'}
      style={{ '--letters': letters, '--rows': rows, ...GROW_STYLE }}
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
