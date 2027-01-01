/** Whether a game can still be played: it is neither won nor lost. */
export function isInProgress(game) {
  return game.status === 'in_progress'
}
