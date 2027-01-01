import { StrictMode } from 'react'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from '../src/App.jsx'

// A small stand-in for the backend. Every guess is gray, except "crane", which wins.

let games
let deletedIds
// When set, called for each request in place of `respond`, to delay a reply or lose it.
let intercept

const GRAY = Array(5).fill('gray')
const addGuess = (game, word) => game.guesses.push({ word, result: GRAY })

function makeGame(id, words = []) {
  const game = {
    id,
    word_length: 5,
    max_guesses: 6,
    status: 'in_progress',
    created_at: '2026-01-01T00:00:00Z',
    guesses: [],
    answer: null,
  }
  words.forEach((word) => addGuess(game, word))
  return game
}

const reply = (status, body) =>
  new Response(status === 204 ? null : JSON.stringify(body), { status })

function respond(path, method, body, onlyIfEmpty) {
  if (path === '/games' && method === 'POST') {
    const created = makeGame(`new-${games.length}`)
    games.unshift(created)
    return reply(201, created)
  }
  if (path === '/games') return reply(200, games)

  const id = path.split('/')[2]
  const game = games.find((other) => other.id === id)
  if (!game) return reply(404, { detail: 'Game not found' })
  if (method === 'DELETE') {
    if (onlyIfEmpty && game.guesses.length > 0) return reply(409, { detail: 'Game has guesses' })
    deletedIds.push(id)
    games = games.filter((other) => other !== game)
    return reply(204)
  }
  if (method === 'POST') {
    if (game.guesses.some(({ word }) => word === body.word)) {
      return reply(422, { detail: 'Already guessed' })
    }
    addGuess(game, body.word)
    if (body.word === 'crane') Object.assign(game, { status: 'won', answer: 'crane' })
  }
  return reply(200, game)
}

beforeEach(() => {
  games = []
  deletedIds = []
  intercept = null

  vi.stubGlobal('fetch', async (url, { method = 'GET', body } = {}) => {
    const { pathname, searchParams } = new URL(url)
    const onlyIfEmpty = searchParams.get('only_if_empty') === 'true'
    const send = () => respond(pathname, method, body && JSON.parse(body), onlyIfEmpty)
    return intercept ? intercept({ path: pathname, method, send }) : send()
  })
  // jsdom has no layout, but a new game's board measures where it is.
  vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
  // Reduced motion, so that no test waits for an animation.
  vi.stubGlobal('matchMedia', (query) => ({
    matches: query.includes('reduce'),
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }))
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  window.location.hash = ''
  delete document.documentElement.dataset.theme
})

function openApp(hash) {
  window.location.hash = hash
  render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

const goTo = (hash) =>
  act(async () => {
    window.location.hash = hash
    await new Promise((resolve) => setTimeout(resolve, 20))
  })

const findUsed = (count) => screen.findByText(`${count} of 6 guesses used`)

/** The server handles each POST, but its reply never arrives. */
async function loseReplies({ method, send }) {
  const response = send()
  if (method === 'POST') throw new TypeError('Failed to fetch')
  return response
}

/** Holds back requests that match until the returned function is called. */
function hold(matches) {
  const { promise, resolve } = Promise.withResolvers()
  intercept = async (request) => {
    if (matches(request)) await promise
    return request.send()
  }
  return () => act(async () => resolve())
}

// Failed guesses

test('a guess whose reply is lost shows on the board', async () => {
  games = [makeGame('a')]
  openApp('#/games/a')
  await findUsed(0)
  intercept = loseReplies

  await userEvent.keyboard('slate{Enter}')

  await findUsed(1)
  expect(screen.getAllByLabelText(/, gray$/).length).toBeGreaterThan(0)
  expect(screen.queryByText(/reach the server/)).toBeNull()
})

test('a winning guess whose reply is lost shows the win', async () => {
  games = [makeGame('a')]
  openApp('#/games/a')
  await findUsed(0)
  intercept = loseReplies

  await userEvent.keyboard('crane{Enter}')

  await screen.findByText('you won')
})

test('with the server down, the letters and the message stay', async () => {
  games = [makeGame('a')]
  openApp('#/games/a')
  await findUsed(0)
  intercept = async () => {
    throw new TypeError('Failed to fetch')
  }

  await userEvent.keyboard('slate{Enter}')

  await screen.findByText(/reach the server/)
  expect(screen.getAllByRole('img')).toHaveLength(5)
})

test('repeating a word on the board says so', async () => {
  games = [makeGame('a', ['slate'])]
  openApp('#/games/a')
  await findUsed(1)

  await userEvent.keyboard('slate{Enter}')

  await screen.findByText('Already guessed')
  await findUsed(1)
})

test('a word already played in another tab shows on the board', async () => {
  games = [makeGame('a')]
  openApp('#/games/a')
  await findUsed(0)
  games = [makeGame('a', ['slate'])]

  await userEvent.keyboard('slate{Enter}')

  await findUsed(1)
  expect(screen.queryByText('Already guessed')).toBeNull()
})

test('guessing in a game deleted elsewhere closes the board', async () => {
  games = [makeGame('a')]
  openApp('#/games/a')
  await findUsed(0)
  games = []

  await userEvent.keyboard('slate{Enter}')

  await screen.findByText('Game not found')
  await waitFor(() => expect(screen.queryByText('Enter')).toBeNull())
  expect(screen.queryByText('Try again')).toBeNull()
})

test.each([
  ['slate', '1 of 6 guesses used'],
  ['crane', 'you won'],
])('a slow first load does not undo the guess "%s"', async (word, shown) => {
  games = [makeGame('a')]
  const slow = Promise.withResolvers()
  intercept = async ({ path, method, send }) => {
    const response = send()
    // The list replies first, so the board can be played before the game itself has loaded.
    if (path === '/games/a' && method === 'GET') await slow.promise
    return response
  }
  openApp('#/games/a')
  await findUsed(0)
  await userEvent.keyboard(`${word}{Enter}`)
  await screen.findByText(shown)

  await act(async () => slow.resolve())
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)))

  screen.getByText(shown)
})

// Switching games

test('switching with the arrows shows guesses made in another tab', async () => {
  games = [makeGame('a', ['moist']), makeGame('b', ['moist'])]
  openApp('#/games/a')
  const next = await screen.findByLabelText('Next game')
  addGuess(games[1], 'slate')

  await userEvent.click(next)

  await waitFor(() => expect(window.location.hash).toBe('#/games/b'))
  await findUsed(2)
})

// Home screen

test('home deletes every empty game, but not started or typed ones', async () => {
  games = [makeGame('typed'), makeGame('empty'), makeGame('started', ['slate'])]
  openApp('#/games/typed')
  await findUsed(0)
  await userEvent.keyboard('sl')

  await goTo('#/')

  await waitFor(() => expect(deletedIds).toEqual(['empty']))
  await findUsed(0)
  await findUsed(1)
})

test('a failed clean-up keeps that tile and says why', async () => {
  games = [makeGame('a'), makeGame('b')]
  intercept = async ({ path, method, send }) => {
    if (method === 'DELETE' && path === '/games/a') throw new TypeError('Failed to fetch')
    return send()
  }

  openApp('#/')

  await screen.findByText(/Couldn't delete an empty game/)
  await findUsed(0)
  expect(deletedIds).toEqual(['b'])
})

test('a game started in another tab after the list loaded is kept', async () => {
  games = [makeGame('a'), makeGame('b')]
  intercept = async ({ path, method, send }) => {
    // The other tab's guess is saved just before this clean-up request arrives.
    if (method === 'DELETE' && path === '/games/a') addGuess(games[0], 'slate')
    return send()
  }

  openApp('#/')

  await waitFor(() => expect(deletedIds).toContain('b'))
  await screen.findByText('5 letters', { selector: '.game-tile-title' })
  expect(deletedIds).toEqual(['b'])
  expect(screen.queryByText(/Couldn't delete/)).toBeNull()
})

test('a started game can still be deleted from its tile', async () => {
  games = [makeGame('a', ['slate'])]
  openApp('#/')
  await findUsed(1)

  await userEvent.click(screen.getByLabelText(/^Delete/))
  await userEvent.click(screen.getByLabelText(/^Confirm deleting/))

  await waitFor(() => expect(deletedIds).toEqual(['a']))
})

test('a game whose first guess is still being sent is kept', async () => {
  games = [makeGame('a')]
  openApp('#/games/a')
  await findUsed(0)
  const release = hold(({ method }) => method === 'POST')
  await userEvent.keyboard('slate{Enter}')

  await goTo('#/')
  await findUsed(0)
  await release()

  await findUsed(1)
  expect(deletedIds).toEqual([])
})

test('a game created while the list loads is kept', async () => {
  const list = Promise.withResolvers()
  const create = Promise.withResolvers()
  intercept = async ({ path, method, send }) => {
    if (path === '/games' && method === 'GET') await list.promise
    const response = send()
    if (method === 'POST') await create.promise
    return response
  }
  openApp('#/')
  await userEvent.click(screen.getByText('5 letters'))

  // The list now includes the new game, but the app hasn't heard that it was created.
  await act(async () => list.resolve())
  await findUsed(0)
  await act(async () => create.resolve())

  await screen.findByText('Enter')
  expect(deletedIds).toEqual([])
})

test("a slow new game doesn't pull the player out of another game", async () => {
  games = [makeGame('a', ['slate'])]
  openApp('#/')
  await findUsed(1)
  const release = hold(({ method }) => method === 'POST')
  await userEvent.click(screen.getByText('6 letters'))

  await goTo('#/games/a')
  await release()

  await waitFor(() => expect(games).toHaveLength(2))
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
  expect(window.location.hash).toBe('#/games/a')
})

test('deleting a tile whose game is already gone removes it', async () => {
  games = [makeGame('a', ['slate'])]
  openApp('#/')
  await findUsed(1)
  games = []

  await userEvent.click(screen.getByLabelText(/^Delete/))
  await userEvent.click(screen.getByLabelText(/^Confirm deleting/))

  await waitFor(() => expect(screen.queryByText('1 of 6 guesses used')).toBeNull())
  expect(screen.queryByText(/Couldn't delete/)).toBeNull()
})

// Theme

test('the app opens and the theme switches when the browser blocks storage', async () => {
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('Access is denied', 'SecurityError')
  })
  openApp('#/')

  await userEvent.click(screen.getByRole('switch'))

  expect(document.documentElement.dataset.theme).toBe('light')
  expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true')
})
