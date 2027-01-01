const API_URL = 'http://localhost:8000'

class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

async function request(path, options) {
  let response
  try {
    response = await fetch(`${API_URL}${path}`, options)
  } catch {
    throw new ApiError("Can't reach the server. Check that the backend is running.")
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    // `detail` is written for the player, except when it is a list of validation errors.
    const message =
      typeof data?.detail === 'string' ? data.detail : `The server returned error ${response.status}`
    throw new ApiError(message, response.status)
  }
  return data
}

function post(path, body) {
  return request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

/** Deletes a game. One that is already gone, such as from another tab, counts as deleted. */
async function remove(path) {
  try {
    await request(path, { method: 'DELETE' })
  } catch (err) {
    if (err.status !== 404) throw err
  }
}

const gamePath = (id) => `/games/${encodeURIComponent(id)}`

export const listGames = () => request('/games')
export const getGame = (id) => request(gamePath(id))
/** Saves a new game together with its first guess. If the guess isn't allowed, nothing is saved. */
export const createGame = (id, wordLength, firstGuess) =>
  post('/games', { id, word_length: wordLength, first_guess: firstGuess })
export const submitGuess = (id, word) => post(`${gamePath(id)}/guesses`, { word })
export const deleteGame = (id) => remove(gamePath(id))
/** Fails with a 409 if the game has guesses. */
export const deleteEmptyGame = (id) => remove(`${gamePath(id)}?only_if_empty=true`)
