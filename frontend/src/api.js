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

export const listGames = () => request('/games')
export const getGame = (id) => request(`/games/${encodeURIComponent(id)}`)
export const createGame = (wordLength) => post('/games', { word_length: wordLength })
export const submitGuess = (id, word) =>
  post(`/games/${encodeURIComponent(id)}/guesses`, { word })
export const deleteGame = (id) =>
  request(`/games/${encodeURIComponent(id)}`, { method: 'DELETE' })
/** Fails with a 409 if the game has guesses. */
export const deleteEmptyGame = (id) =>
  request(`/games/${encodeURIComponent(id)}?only_if_empty=true`, { method: 'DELETE' })
