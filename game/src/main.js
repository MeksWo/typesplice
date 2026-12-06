/**
 * Application bootstrap for TYPESPLICE.
 * Connects procedural audio, game state, DOM/SVG renderer, and mouse/keyboard input.
 */

import { PressAudio } from "./audio.js";
import { attachInputHandlers } from "./input.js";
import { PressRenderer } from "./renderer.js";
import { GameState } from "./state.js";

function bootstrap() {
  const rootEl = document.querySelector("#app");
  if (!rootEl) {
    throw new Error("Missing #app container.");
  }

  const audio = new PressAudio();
  const state = new GameState(audio);
  const renderer = new PressRenderer(rootEl);

  state.subscribe((current) => renderer.render(current));
  attachInputHandlers(rootEl, state, renderer);
  renderer.render(state);
}

bootstrap();
