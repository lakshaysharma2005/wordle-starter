import { useLayoutEffect, useState } from 'react'
import { useAnimate, useReducedMotion } from 'motion/react'
import { getAnswerLetters } from '../answerLetters.js'

// Seconds.
const FLY = 0.7
const HOLD = 0.08
const MOVE = 0.4
const SHUFFLES = 3

/** A random order of the slots in which most tiles leave the place they had in `previous`. */
function shuffle(previous) {
  const order = [...previous]
  do {
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
  } while (order.filter((slot, i) => slot === previous[i]).length > 1)
  return order
}

/**
 * The slot each tile is in at each stop. The last stop is the answer. Built backwards from it,
 * so that the tiles still have to move at the end.
 */
function getStops(length) {
  const stops = [Array.from({ length }, (_, i) => i)]
  for (let i = 0; i <= SHUFFLES; i++) stops.unshift(shuffle(stops[0]))
  return stops
}

/** The center of a tile, ignoring any animation it is in. */
function getCenter(tile) {
  return {
    x: tile.offsetLeft + tile.offsetWidth / 2,
    y: tile.offsetTop + tile.offsetHeight / 2,
  }
}

/**
 * The keyframes and timing that fly one tile in and then shuffle it, as arguments for `animate`.
 *
 * `slot` is the tile's place in the answer and `stopSlots` are the slots it stops in on the way.
 * It flies up from `source`, its tile on the board, or fades in if it has none.
 */
function getTileAnimation(slot, stopSlots, source) {
  const home = getCenter(slot)
  const stopX = stopSlots.map((stopSlot) => getCenter(stopSlot).x - home.x)
  const start = source ? getCenter(source) : null

  const x = [start ? start.x - home.x : stopX[0], stopX[0]]
  const xTimes = [0, FLY]
  const blur = ['blur(0px)', 'blur(0px)']
  const blurTimes = [0, FLY]
  let time = FLY
  for (let stop = 1; stop < stopX.length; stop++) {
    const leave = time + HOLD
    time = leave + MOVE
    x.push(stopX[stop - 1], stopX[stop])
    xTimes.push(leave, time)
    const moves = stopX[stop] !== stopX[stop - 1]
    blur.push('blur(0px)', moves ? 'blur(3px)' : 'blur(0px)', 'blur(0px)')
    blurTimes.push(leave, leave + MOVE / 2, time)
  }

  const toTimes = (seconds) => ({
    duration: time,
    times: seconds.map((second) => second / time),
    ease: 'easeInOut',
  })
  const fly = { duration: FLY, ease: 'easeInOut' }
  return [
    {
      x,
      filter: blur,
      y: [start ? start.y - home.y : 0, 0],
      scale: [source ? source.offsetWidth / slot.offsetWidth : 0.6, 1],
      opacity: [source ? 1 : 0, 1],
    },
    { x: toTimes(xTimes), filter: toTimes(blurTimes), y: fly, scale: fly, opacity: fly },
  ]
}

/** The answer of a lost game. With `animated`, the found letters fly up from the board first. */
function AnswerReveal({ game, animated }) {
  const [scope, animate] = useAnimate()
  const reducedMotion = useReducedMotion()
  const [shouldAnimate] = useState(animated && !reducedMotion)
  const [settled, setSettled] = useState(!shouldAnimate)
  const letters = getAnswerLetters(game)

  // A layout effect, so the tiles are never painted in the answer's order first.
  useLayoutEffect(() => {
    if (!shouldAnimate) return
    let ignore = false
    const slots = [...scope.current.children]
    const boardTiles = scope.current.parentElement.querySelectorAll('.board .tile')
    const stops = getStops(slots.length)

    const animations = getAnswerLetters(game).map(({ from }, i) => {
      const stopSlots = stops.map((stop) => slots[stop[i]])
      const source = from && boardTiles[from.row * slots.length + from.column]
      return animate(slots[i], ...getTileAnimation(slots[i], stopSlots, source))
    })

    Promise.all(animations).then(() => !ignore && setSettled(true))
    return () => {
      ignore = true
      animations.forEach((animation) => animation.stop())
    }
  }, [game, shouldAnimate, scope, animate])

  return (
    <div
      ref={scope}
      className={`answer-row${settled ? ' settled' : ''}${shouldAnimate ? ' animated' : ''}`}
      style={{ '--letters': letters.length }}
      aria-hidden="true"
    >
      {letters.map(({ letter, color }, i) => (
        <div key={i} className="answer-slot" style={{ '--column': i }}>
          {color === 'gray' ? (
            <div className="answer-flip">
              <div className="tile gray" />
              <div className="tile green answer-back">{letter}</div>
            </div>
          ) : (
            <div className={`tile ${settled ? 'green' : color}`}>{letter}</div>
          )}
        </div>
      ))}
    </div>
  )
}

export default AnswerReveal
