export const WORD_LENGTHS = [5, 6, 7, 8]

/**
 * A game that only exists in the browser. The server picks its answer and saves it with its
 * first guess. The ID is chosen here, so that a guess whose reply is lost can still be found.
 */
export function makeNewGame(wordLength, id = crypto.randomUUID()) {
  return {
    id,
    word_length: wordLength,
    max_guesses: wordLength + 1,
    status: 'in_progress',
    guesses: [],
    answer: null,
    unsaved: true,
  }
}

/** The address of a game. An unsaved one includes its length, so refreshing the page reopens it. */
export function getGameHash({ id, word_length: wordLength, unsaved }) {
  return unsaved ? `#/new/${wordLength}/${id}` : `#/games/${id}`
}

/** The game in an address, or null. Only `id` is known unless the game is unsaved. */
export function parseGameHash(hash) {
  const [, wordLength, newId] = hash.match(/^#\/new\/([5-8])\/([\w-]+)$/) ?? []
  if (newId) return makeNewGame(Number(wordLength), newId)
  const [, id] = hash.match(/^#\/games\/([\w-]+)$/) ?? []
  return id ? { id } : null
}
