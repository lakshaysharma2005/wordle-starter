# Design

A calm, warm Wordle. The color of the tiles carries the game, so everything around them stays quiet.

## Color

Colors are CSS variables in `frontend/src/index.css`. Don't type color values anywhere else: each one needs a dark and a light version.

| Variable | Used for | Dark | Light |
|---|---|---|---|
| `--frame` | Edge around the page | `#3b2c28` | `#d8cdbd` |
| `--panel` | Page background | `#1f1f1f` | `#f7f4ec` |
| `--card` | Saved games, pop-ups | `#2c2c2b` | `#ebe6d9` |
| `--button` | Normal buttons | `#343433` | `#e0d9c9` |
| `--primary` | The main action, at most one per screen | `#d1cfc0` | `#2b2421` |
| `--text` | Main text | `#d1cfc0` | `#2b2421` |
| `--muted` | Supporting text | `#a9a79b` | `#645d52` |
| `--coral` | Errors and progress | `#f76f53` | `#b23c22` |
| `--key` | Unused keyboard keys | `#d1cfc0` | `#ddd6c5` |
| `--gray` | Letter not in the word | `#3f3e3a` | `#736d62` |
| `--green` | Right letter, right place | `#6ba678` | same |
| `--yellow` | In the word, wrong place | `#e8b84a` | same |

- Dark is the default. The switch on the home screen saves the choice in the browser.
- Text needs a contrast of at least 4.5:1 with its background, in both themes.
- Red is only for deleting.

## Type

- **EB Garamond** for the name and screen headings. The home and result headings are lowercase.
- **Bricolage Grotesque** for everything else. Bold for tiles, keys and section headings.

## Shape and size

- Corners: 14px page, 12px buttons and cards, 10px tiles, 8px keys.
- Tiles are up to 60px and shrink to fit the window.
- Tiles sit 6px apart. The guess message between the board and the keyboard gets about 18px above and below, so the three read as separate. Windows under 760px tall skip the extra room.
- Buttons are at least 44px tall. Smaller ones, such as delete, get a 44px tap area on touch screens.

## Motion

Motion explains what just happened. Endings play once, and not when a finished game is reopened.

| Moment | What happens | Time |
|---|---|---|
| New game | The preview grid grows into the board | 0.65s, plus 0.05s per row |
| Switching games | The next board slides in | 0.3s |
| Scored guess | Color crosses the row, then the keyboard changes | 0.5s |
| Rejected guess | The row shakes | 0.3s |
| Win | The winning row hops | 0.6s |
| Loss | Found letters fly up, shuffle and settle into the answer | about 3.5s |

- The result appears 0.4s after the last row finishes coloring.
- Players can type during the color wave.
- With reduced motion on, guesses and endings change at once, and a rejected row gets a coral border.

## Known gaps

Left as they are on purpose:

- Green and yellow differ only by color.
- Guess results aren't announced to screen readers.
- 7 and 8 letter games need scrolling on short phones.
- Nothing shows while a guess is being checked.
- Focus and the tab title don't follow screen changes.
