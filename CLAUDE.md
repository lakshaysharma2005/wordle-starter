# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

A full stack Wordle: FastAPI + SQLite backend, React (Vite, plain JavaScript) frontend. One local player, any number of games, words of 5 to 8 letters with N+1 guesses. `README.md` has the assessment's rules and requirements.

## Commands

Backend, from the repository root. It runs in Docker at http://localhost:8000 (API docs at `/docs`) and reloads on code changes. Changing `requirements.txt` needs a rebuild.

```bash
docker compose up -d --build
docker compose exec backend python -m pytest
docker compose exec backend python -m pytest tests/test_api.py::test_create_game
```

Backend tests don't need Docker: `python -m pytest` from `backend/` works in any Python 3.12 environment with `requirements.txt` installed.

Frontend, from `frontend/`:

```bash
npm install
npm run dev
npm run lint
npm run build
npm test
npx vitest run -t "a failed clean-up says why"   # one test, by name
```

The dev server must be on port 5173, the only origin the backend's CORS setup allows. The API address is hardcoded in `frontend/src/api.js`.

## Backend

- **The answer must never leak.** Every endpoint that returns a game goes through `to_response` in `schemas.py`, which hides the answer until the game is over. Never return a `Game` row or put the answer in an error or log.
- **Colors are calculated, not stored.** `to_response` scores each saved guess with `scoring.py`.
- **Creating and guessing share `play_guess` in `main.py`.** `POST /games` with `first_guess` saves the game and the guess together, or neither. Rejected guesses don't use a turn.
- **Simultaneous guesses are stopped by the database.** The key of `guesses` is `(game_id, guess_number)`; a collision becomes a 409.
- **Error text is shown to the player.** The frontend displays `detail` as is when it is a string, so word it for them. The frontend also relies on the codes: 422 shakes the row, 404 means the game is gone.
- **There are no migrations.** Startup only creates missing tables. Changing a table means deleting `backend/wordle.db`, which erases all saved games, so ask the user first.
- **Word lists load once, at import.** Restart the server after editing `backend/words/`. Every answer must also be in `guesses.txt`. Remove a word from `answers.txt` to stop it being an answer, or from both files to ban it.
- **Tests use a temporary database.** The `client` fixture replaces `database.engine`, so the real `wordle.db` is never opened. Read the engine as `database.engine`; importing it by name would bypass that.

`docs/designs/backend-design.md` has the full API contract and the reasons behind it. Notes marked "Added after approval" override the earlier text.

## Frontend

There is no router or state library. `App.jsx` picks the screen from the address hash: `#/games/{id}` for a saved game, `#/new/{length}/{id}` for an unsaved one, anything else for home.

**A new game exists only in the browser until its first guess.** `makeNewGame` in `newGame.js` creates it with `unsaved: true` and an ID chosen in the browser. The first guess calls `createGame`, the server picks the answer, and `GameScreen` changes the address to the saved form. Opening the home screen deletes any saved game with no guesses and no typed letters. This is intended.

**`useGame.js` owns the game's data and handles lost replies and other tabs.** After a failed guess it reloads the game to see whether the guess was saved anyway. Guesses are only ever added, so the copy with more guesses is the newer one.

**State that outlives a screen is in `App.jsx`:** letters typed but not submitted (`drafts`, by game ID), and `opened`, which passes already loaded data and the entrance animation to the next `GameScreen`. `GameScreen` is keyed by game ID, so it remounts on every switch.

**Animation values shared with CSS** are set in JavaScript and passed as CSS variables, as in `Board.jsx`. The exception is `WAVE` in `GameScreen.jsx`, which must match the color wave of a scored row in `App.css`.

Frontend tests are in `frontend/tests/app.test.jsx`. They render the whole app against a stand-in backend that replaces `fetch`. Set `intercept` in a test to delay or lose a reply.

Read `DESIGN.md` before changing anything visual. Colors are only defined as variables in `index.css`, each with a dark and a light value. Its "Known gaps" are deliberate, so don't fix them unasked.

## Scope and pull requests

- The app is for one player on their own computer. Don't add accounts, caching, API pagination or other complexity meant for scale.
- This repository is a fork of `authenticins/wordle-starter`, and GitHub tools can default to the original. Open pull requests against the fork: pass `--repo lakshaysharma2005/wordle-starter` to `gh pr create`.
