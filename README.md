<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/header-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/header-light.svg" />
  <img src="assets/header-dark.svg" alt="TYPESPLICE" width="100%" />
</picture>

<p align="center">
  <a href="https://mekswo.github.io/typesplice/"><img src="https://img.shields.io/badge/Play_Online-mekswo.github.io-0E3462?style=flat-square" alt="Play Online" /></a>
  <img src="https://img.shields.io/badge/Stack-Vanilla_JS_%2B_SVG-1D63B0?style=flat-square" alt="Vanilla JS + SVG" />
  <img src="https://img.shields.io/badge/Audio-Procedural_Web_Audio-2B77C6?style=flat-square" alt="Procedural Web Audio" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-4A6A8A?style=flat-square" alt="MIT License" /></a>
</p>

<p align="center">
  <a href="#how-to-play">How to Play</a> &nbsp;·&nbsp;
  <a href="#controls">Controls</a> &nbsp;·&nbsp;
  <a href="#gallery">Gallery</a> &nbsp;·&nbsp;
  <a href="#run-locally">Run Locally</a> &nbsp;·&nbsp;
  <a href="#origin">Origin</a>
</p>

**Offline letterpress word-splicing puzzle game** built with vanilla HTML, CSS, JavaScript (ES modules), and procedural Web Audio — zero external dependencies.

<p align="center">
  <a href="https://mekswo.github.io/typesplice/">
    <img src="./screenshots/1-cover.jpg" alt="TYPESPLICE gameplay cover" width="100%" />
  </a>
</p>

## How to Play

Every letter tile on the press bed stays in play: nothing is added or thrown away.

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>1. Cut a Clip</strong><br />
      Lift 1 or 2 adjacent letter tiles from any word (<code>CHART → CART</code> carrying <code>H</code>, or <code>CLEAR → EAR</code> carrying <code>CL</code>).
    </td>
    <td width="50%" valign="top">
      <strong>2. Wedge into a Gap</strong><br />
      Drop the lifted clip into any <code>+</code> gap on another rail (<code>+AIR → HAIR</code>, <code>+OWN → CLOWN</code>).
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>3. Keep Every Word Real</strong><br />
      Both the remaining donor word and the receiving word must be valid 3 to 7 letter English words in the bundled offline dictionary.
    </td>
    <td width="50%" valign="top">
      <strong>4. Beat Par</strong><br />
      Solve all 6 Press Editions at or under Par with zero hints for a 3-star brass stamp, plus <code>+40</code> bonus points for 2-tile twin clips.
    </td>
  </tr>
</table>

## Controls

- **Click** a tile to lift a 1-letter clip.
- **Shift + Click** an adjacent tile to lift a 2-letter twin clip.
- **Click** any `+` gap on another rail to stamp the clip in place.
- Use the top bar for **Rules (?)** and **Sound On/Off**.

## Gallery

| Rules & Example | Live Feedback | Shift Complete |
| :---: | :---: | :---: |
| ![How to play](./screenshots/2-howto.jpg) | ![Feedback](./screenshots/3-feedback.jpg) | ![Complete](./screenshots/4-complete.jpg) |

## Run Locally

Because the game uses ES modules (`<script type="module">`), serve the `game/` directory with any static server:

```bash
python -m http.server 8080 --directory game
```

Then open `http://localhost:8080` in your browser.

<details>
<summary><strong>Project Structure</strong></summary>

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
screenshots/         # 1280x800 gameplay screenshots
main.ts              # make.fun dossier bundler entrypoint (Node 22+)
vendor/              # make.fun deterministic dossier library
```

</details>

## Origin

Original entry built for the `make.fun` word game bounty (`u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`), finishing **#28 / 11,993** (top 0.23%, score `725541`). The original bounty anchor and submission commits are preserved in git history (`f302cd6`).

---

<p align="center">
  <sub><a href="./LICENSE">MIT License</a> · <a href="https://github.com/MeksWo">github.com/MeksWo</a></sub>
</p>
