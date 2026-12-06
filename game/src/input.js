/**
 * Mouse, touch, and full keyboard input controller for TYPESPLICE.
 */

export function attachInputHandlers(rootEl, state, renderer) {
  rootEl.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;

    switch (action) {
      case "start-play":
        state.resumePlaying();
        break;
      case "open-howto":
        if (state.screen === "howto") state.resumePlaying();
        else state.openHowTo();
        break;
      case "toggle-mute":
        state.audio?.toggleMute();
        state.emit();
        break;
      case "jump-edition": {
        const idx = Number.parseInt(btn.dataset.index ?? "0", 10);
        if (Number.isFinite(idx)) state.startShift(idx);
        break;
      }
      case "clip-1":
        state.setClipMode(1);
        break;
      case "clip-2":
        state.setClipMode(2);
        break;
      case "select-tile": {
        const rail = Number.parseInt(btn.dataset.rail ?? "0", 10);
        const index = Number.parseInt(btn.dataset.index ?? "0", 10);
        state.selectTile(rail, index, event.shiftKey);
        break;
      }
      case "drop-gap": {
        const rail = Number.parseInt(btn.dataset.rail ?? "0", 10);
        const pos = Number.parseInt(btn.dataset.pos ?? "0", 10);
        state.commitSpliceToGap(rail, pos);
        break;
      }
      case "undo":
        state.undo();
        break;
      case "hint":
        state.requestHint();
        break;
      case "reset-edition":
        state.resetEdition();
        break;
      case "next-edition":
        state.nextEdition();
        break;
      case "restart-shift":
        state.restartShift();
        break;
      default:
        break;
    }
  });

  rootEl.addEventListener("pointerover", (event) => {
    const gap = event.target.closest('[data-action="drop-gap"]');
    if (!gap || state.screen !== "playing") return;
    const rail = Number.parseInt(gap.dataset.rail ?? "0", 10);
    const pos = Number.parseInt(gap.dataset.pos ?? "0", 10);
    state.setHoveredGap(rail, pos);
  });

  rootEl.addEventListener("pointerout", (event) => {
    const gap = event.target.closest('[data-action="drop-gap"]');
    if (!gap) return;
    const related = event.relatedTarget?.closest?.('[data-action="drop-gap"]');
    if (!related) {
      state.clearHoveredGap();
    }
  });

  // Keyboard support across all screens
  window.addEventListener("keydown", (event) => {
    const key = event.key;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (key === "?" || (key === "/" && event.shiftKey)) {
      event.preventDefault();
      if (state.screen === "howto") state.resumePlaying();
      else state.openHowTo();
      return;
    }
    if (key === "m" || key === "M") {
      event.preventDefault();
      state.audio?.toggleMute();
      state.emit();
      return;
    }

    if (state.screen === "howto") {
      if (key === "Enter" || key === " ") {
        event.preventDefault();
        state.resumePlaying();
      }
      return;
    }

    if (state.screen === "edition-clear") {
      if (key === "Enter" || key === " ") {
        event.preventDefault();
        state.nextEdition();
      } else if (key === "r" || key === "R") {
        event.preventDefault();
        state.resetEdition();
      }
      return;
    }

    if (state.screen === "shift-complete") {
      if (key === "Enter" || key === "r" || key === "R") {
        event.preventDefault();
        state.restartShift();
      }
      return;
    }

    if (state.screen !== "playing") return;

    if (key === "Escape") {
      event.preventDefault();
      state.clearSelection();
      return;
    }
    if (key === "z" || key === "Z" || key === "Backspace") {
      event.preventDefault();
      state.undo();
      return;
    }
    if (key === "h" || key === "H") {
      event.preventDefault();
      state.requestHint();
      return;
    }
    if (key === "r" || key === "R") {
      event.preventDefault();
      state.resetEdition();
      return;
    }
    if (key === " ") {
      event.preventDefault();
      state.toggleClipMode();
      return;
    }

    // Rail shortcut keys 1..3
    if (key >= "1" && key <= "3") {
      const targetRail = Number.parseInt(key, 10) - 1;
      if (targetRail < state.words.length) {
        event.preventDefault();
        if (state.selection && state.selection.rail !== targetRail) {
          state.setHoveredGap(targetRail, 0);
        } else {
          state.keyboardFocusRail = targetRail;
          state.keyboardFocusIndex = 0;
          state.selectTile(targetRail, 0, false);
        }
      }
      return;
    }

    if (key === "ArrowLeft" || key === "ArrowRight") {
      event.preventDefault();
      const delta = key === "ArrowRight" ? 1 : -1;
      if (state.selection && state.hoveredGap) {
        const maxPos = state.words[state.hoveredGap.rail].length;
        const nextPos = Math.max(0, Math.min(maxPos, state.hoveredGap.insertIndex + delta));
        state.setHoveredGap(state.hoveredGap.rail, nextPos);
      } else if (state.selection) {
        const w = state.words[state.selection.rail];
        if (event.shiftKey) {
          state.setClipMode(state.clipMode === 1 ? 2 : 1);
        } else {
          const maxStart = Math.max(0, w.length - state.selection.clipLength);
          const nextStart = Math.max(0, Math.min(maxStart, state.selection.startIndex + delta));
          state.selectClipExplicit(state.selection.rail, nextStart, state.selection.clipLength);
        }
      } else {
        const w = state.words[state.keyboardFocusRail];
        state.keyboardFocusIndex = Math.max(0, Math.min(w.length - 1, state.keyboardFocusIndex + delta));
        state.emit();
      }
      return;
    }

    if (key === "ArrowUp" || key === "ArrowDown" || key === "Tab") {
      if (key === "Tab" && !state.selection) return;
      event.preventDefault();
      const delta = key === "ArrowUp" ? -1 : 1;
      const count = state.words.length;
      if (state.selection) {
        const base = state.hoveredGap ? state.hoveredGap.rail : state.selection.rail;
        let nextRail = (base + delta + count) % count;
        if (nextRail === state.selection.rail) {
          nextRail = (nextRail + delta + count) % count;
        }
        const pos = Math.min(state.hoveredGap?.insertIndex ?? 0, state.words[nextRail].length);
        state.setHoveredGap(nextRail, pos);
      } else {
        state.keyboardFocusRail = (state.keyboardFocusRail + delta + count) % count;
        state.keyboardFocusIndex = Math.min(
          state.keyboardFocusIndex,
          state.words[state.keyboardFocusRail].length - 1
        );
        state.emit();
      }
      return;
    }

    if (key === "Enter") {
      event.preventDefault();
      if (state.selection && state.hoveredGap) {
        state.commitSpliceToGap(state.hoveredGap.rail, state.hoveredGap.insertIndex);
      } else if (!state.selection) {
        state.selectTile(state.keyboardFocusRail, state.keyboardFocusIndex, false);
      }
    }
  });

  window.addEventListener("resize", () => {
    if (state.screen === "playing" || state.screen === "edition-clear") {
      renderer.drawSpliceArc(state);
    }
  });
}
