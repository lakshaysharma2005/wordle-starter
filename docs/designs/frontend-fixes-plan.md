# Frontend fixes plan

**Status:** Built. The tables and steps describe the code before the build.

**Scope:** Four fixes in `frontend/`, plus the frontend's first automated tests. The backend stays as it is.

## What gets fixed

| # | Today | After |
|---|---|---|
| 1 | If the reply to a guess is lost, the turn is used but the board doesn't show it. Trying again says "Already guessed". The same happens if the word was played in another tab. | The guess appears on the board with its colors. |
| 1 | Guessing in a game that was deleted in another tab says "Game not found", but the board and keyboard stay. | The game is replaced by "Game not found" and a Home button. |
| 2 | Switching to a game with the arrows can show an old board, without guesses made in another tab. | The board catches up as soon as the game list loads. |
| 3 | Only the empty game you just left is deleted. Empty games left by closing the tab stay. | Opening the home screen deletes every game with no guesses. |
| 3 | Deleting a tile whose game is already gone shows an error, and the tile stays. | The tile disappears. |
| 3 | If you open a saved game while a new one is still being created, you get pulled into the new one. | You stay in the game you opened. |
| 4 | If the browser blocks site storage, the page is blank. | The app works. The theme choice lasts until the page is reloaded. |

## Steps

### 0. Commit the current work first

Commit the uncommitted frontend work on its own, so these fixes are a separate change.

### 1. Test setup

- In `frontend/`, run `npm install -D vitest jsdom @testing-library/react @testing-library/user-event`.
- `package.json`: add the script `"test": "vitest run"`.
- `vite.config.js`: import `defineConfig` from `vitest/config` and add `test: { environment: 'jsdom' }`.
- `tests/app.test.jsx`: render `<App />` in `StrictMode` against a small in-memory server that replaces `fetch`. Replace `matchMedia` too, with reduced motion on, so that no test waits for an animation. Import the test functions from `vitest`, so ESLint needs no changes.
- `README.md`: add `npm test` to the Frontend section.

### 2. Failed guesses and old boards: `src/components/GameScreen.jsx`

- Add `newest(current, latest)`. It returns the copy with more guesses, and `current` if they are equal. Guesses are only ever added, so a slow reply can't undo a newer one.
- Move the success part of `submit` into `showScored(updated)`: set the game, `justFinished` and `revealing`, and clear the typed letters.
- After any failed guess, call `reload()`, which replaces today's reload after a 409:
  - The typed word is in the loaded game but wasn't on the board: clear the message and the shake, then call `showScored`. A win or loss plays its ending as usual.
  - Otherwise: `setGame((current) => newest(current, latest))`. The message and typed letters stay, so a real repeat still says "Already guessed".
  - Loading returns 404: clear the game, set `notFound`, and show the message.
  - Loading fails in any other way: keep the board, the letters and the first message.
- When the game list loads, find this game in the full list and apply `newest` to it as well. Add `gameId` to that effect's dependencies.

### 3. Home screen: `src/components/HomeScreen.jsx` and `src/App.jsx`

- `App.jsx`: remove `lastGameId`, and pass `drafts` in place of `deleteIfEmptyId`.
- Replace `deleteIfEmpty` with `deleteEmpty(games, drafts)`:
  - It deletes every game with no guesses, except those with typed letters in `drafts`. This also protects a game whose first guess is still being sent, because its letters stay in `drafts` until the reply.
  - It deletes them at the same time with `Promise.allSettled`. A game that can't be deleted keeps its tile, and one error message is shown.
- Add `deleteIfThere(id)`, which treats a 404 as deleted. Use it here and in `removeGame`.
- Keep the `if (ignore) return` before the clean-up. Without it, development mode would run the clean-up twice.
- Skip the clean-up while a game is being created (`creatingRef`). Otherwise a slow list could include the new game, and it would be deleted as the player enters it. Reset the ref if creating fails.
- After creating a game, call `onGameCreated` only if the home screen is still showing (`shownRef`, set to true in an effect and to false in its cleanup). The unused game is deleted the next time the home screen opens.

### 4. Blocked storage: `index.html` and `src/components/ThemeSwitch.jsx`

- `index.html`: put the theme script in `try`/`catch`. Dark is the default.
- `ThemeSwitch.jsx`: read the starting theme from `document.documentElement.dataset.theme`, which `index.html` has already set. When switching, change the page first, then save inside `try`/`catch`.

## Tests

In `tests/app.test.jsx`:

| Fix | Test |
|---|---|
| 1 | A guess whose reply is lost shows on the board |
| 1 | A winning guess whose reply is lost shows the win |
| 1 | With the server down, the letters and the message stay |
| 1 | A real repeat still says "Already guessed" |
| 1 | A word already played in another tab shows on the board |
| 1 | A game deleted elsewhere shows "Game not found" without a board or "Try again" |
| 2 | Switching with the arrows shows guesses made in another tab |
| 3 | Home deletes every empty game, and keeps games with guesses or typed letters |
| 3 | A failed clean-up keeps that tile and shows why |
| 3 | A game whose first guess is still being sent isn't deleted |
| 3 | A game created while the list loads isn't deleted |
| 3 | A slow new game doesn't pull the player out of another game |
| 3 | Deleting a tile that is already gone removes it |
| 4 | Home opens and the theme switch works with storage blocked |

Done means that `npm test`, `npm run lint` and `npm run build` pass, and one won and one lost game still play their endings in the browser with motion on.

## What the clean-up in fix 3 means for saved games

- Empty games already in `backend/wordle.db` are deleted the first time the home screen opens.
- An empty game that is open in another tab is deleted too, even with letters typed there. The next guess in that tab shows "Game not found".
- The arrows still delete nothing themselves, but an empty game left with them is deleted the next time the home screen opens.
- Typed letters don't survive a page reload, so they no longer protect a game after one.

## Not included

- **The port.** If 5173 is taken, Vite uses another port, which the backend refuses. The app then says it can't reach the server. Left as it is by choice.
- **Backend changes.** If a game is deleted at the exact moment a guess is being saved, the backend returns error 500 and can leave one unused row in `guesses`. No game ever shows that row, and fix 1 shows the player "Game not found".
- **The known gaps in `DESIGN.md`.** They were left on purpose.
- **Going Back to a deleted empty game.** It shows "Game not found" and a Home button, which is correct.
