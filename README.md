# TYPESPLICE

**Offline letterpress word-splicing puzzle game** built with vanilla HTML, CSS, JavaScript (ES modules), and procedural Web Audio. Zero external dependencies.

**Play online:** https://mekswo.github.io/typesplice/

![TYPESPLICE gameplay cover](./screenshots/1-cover.jpg)

## How to Play

Every letter tile on the press bed stays in play: nothing is added or thrown away.

1. **Cut** 1 or 2 adjacent letter tiles from a word (`CHART` -> `CART`, carrying `H`; or `CLEAR` -> `EAR`, carrying `CL`).
2. **Wedge** the lifted clip into any `+` gap of another word (`+AIR` -> `HAIR`; `+OWN` -> `CLOWN`).
3. **Keep every word real:** both the remaining word and the receiving word must be valid 3 to 7 letter English words in the bundled offline dictionary.
4. **Beat Par:** solve all 6 Press Editions at or under Par with zero hints for a 3-star brass stamp, plus `+40` bonus points for 2-tile twin clips.

### Controls
- **Click** a tile to lift a 1-letter clip.
- **Shift + Click** an adjacent tile to lift a 2-letter twin clip.
- **Click** any `+` gap on another rail to stamp the clip in place.
- Use the top bar for **Rules (?)** and **Sound On/Off**.

## Run Locally

Because the game uses ES modules (`<script type="module">`), serve the `game/` directory with any static server:

```bash
python -m http.server 8080 --directory game
```

Then open `http://localhost:8080` in your browser.

## Project Structure

```text
game/
  index.html         # Semantic app shell and inline SVG favicon
  styles.css         # Letterpress theme and responsive layout
  src/
    main.js          # App entrypoint
    state.js         # Game state, undo, edition progression, hints
    rules.js         # 1-tile and 2-tile splice validation
    puzzles.js       # 6 curated Press Editions
    dictionary.js    # Bundled offline English word list
    solver.js        # BFS hint solver
    scoring.js       # Move par, twin-clip bonus, and star grading
    renderer.js      # DOM/SVG board & feedback rendering
    input.js         # Mouse, keyboard, and touch interactions
    audio.js         # Procedural Web Audio letterpress sound effects
screenshots/         # 1280x800 captures from Chrome playtest
main.ts              # make.fun dossier bundler entrypoint (Node 22+)
vendor/              # make.fun deterministic dossier library
```

## Gallery

| Rules & Example | Live Feedback | Shift Complete |
| :---: | :---: | :---: |
| ![How to play](./screenshots/2-howto.jpg) | ![Feedback](./screenshots/3-feedback.jpg) | ![Complete](./screenshots/4-complete.jpg) |

## Origin

Original entry built for the `make.fun` word game bounty (`u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`), finishing **#28 / 11,993** (top 0.23%, score `725541`). The original bounty anchor and submission commits are preserved in git history (`f302cd6`).

## License

[MIT](./LICENSE)
