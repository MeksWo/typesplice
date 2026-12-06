/**
 * Centralized game state manager for TYPESPLICE.
 * Coordinates screen navigation, tile clip selection, target gap preview,
 * undo history, adaptive hints, and best-score persistence.
 */

import { EDITIONS } from "./puzzles.js";
import {
  applySplice,
  evaluateDonorCut,
  evaluateSplice,
  isPuzzleSolved,
  listValidGapsForSelection,
  MAX_CLIP_LENGTH
} from "./rules.js";
import { scoreEdition, summarizeShift } from "./scoring.js";
import { findBestHint } from "./solver.js";

const STORAGE_KEY = "typesplice_best_v1";

function loadBestScore() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(score));
  } catch {
    // Storage unavailable in restricted browser context.
  }
}

export class GameState {
  constructor(audio) {
    this.audio = audio;
    this.listeners = new Set();
    this.screen = "howto"; // "howto" | "playing" | "edition-clear" | "shift-complete"
    this.editionIndex = 0;
    this.results = new Array(EDITIONS.length).fill(null);
    this.bestScore = typeof window !== "undefined" ? loadBestScore() : 0;

    this.words = [];
    this.clipMode = 1; // Preferred default clip length when selecting (1 or 2)
    this.selection = null; // { rail, startIndex, clipLength }
    this.hoveredGap = null; // { rail, insertIndex }
    this.keyboardFocusRail = 0;
    this.keyboardFocusIndex = 0;
    this.undoStack = [];
    this.history = [];
    this.hintsUsed = 0;
    this.activeHint = null;
    this.feedback = null; // { kind: "info"|"valid"|"error"|"hint", message }
    this.shakeKey = 0;
    this.lastStamp = null; // { donorRail, targetRail, stampId }
    this.stampCounter = 0;

    this.loadEdition(0, false);
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit() {
    for (const listener of this.listeners) {
      listener(this);
    }
  }

  getEdition() {
    return EDITIONS[this.editionIndex];
  }

  getTotalScore() {
    return this.results.reduce((acc, r) => acc + (r ? r.score.total : 0), 0);
  }

  getShiftSummary() {
    return summarizeShift(this.results, EDITIONS.length);
  }

  loadEdition(index, goToPlay = true) {
    const clamped = Math.max(0, Math.min(EDITIONS.length - 1, index));
    this.editionIndex = clamped;
    const ed = EDITIONS[clamped];
    this.words = ed.start.slice();
    this.clipMode = 1;
    this.selection = null;
    this.hoveredGap = null;
    this.keyboardFocusRail = 0;
    this.keyboardFocusIndex = 0;
    this.undoStack = [];
    this.history = [];
    this.hintsUsed = 0;
    this.activeHint = null;
    this.feedback = {
      kind: "info",
      message: "Pick 1 or 2 adjacent tiles from a rail, then drop into a gap on another rail."
    };
    this.lastStamp = null;
    if (goToPlay) {
      this.screen = "playing";
    }
    this.emit();
  }

  startShift(editionIndex = 0) {
    this.loadEdition(editionIndex, true);
    this.audio?.playLift();
  }

  restartShift() {
    this.results = new Array(EDITIONS.length).fill(null);
    this.loadEdition(0, true);
    this.audio?.playLift();
  }

  openHowTo() {
    this.screen = "howto";
    this.audio?.playTick();
    this.emit();
  }

  resumePlaying() {
    const ed = this.getEdition();
    if (isPuzzleSolved(this.words, ed.target) && this.results[this.editionIndex]) {
      this.screen = "edition-clear";
    } else {
      this.screen = "playing";
    }
    this.audio?.playTick();
    this.emit();
  }

  setClipMode(len) {
    const nextLen = len === 2 ? 2 : 1;
    this.clipMode = nextLen;
    if (this.selection) {
      const w = this.words[this.selection.rail];
      let start = this.selection.startIndex;
      if (start + nextLen > w.length) {
        start = Math.max(0, w.length - nextLen);
      }
      if (w.length >= nextLen) {
        this.selection = { rail: this.selection.rail, startIndex: start, clipLength: nextLen };
        this.updateSelectionFeedback();
      }
    }
    this.audio?.playTick();
    this.emit();
  }

  toggleClipMode() {
    this.setClipMode(this.clipMode === 1 ? 2 : 1);
  }

  selectTile(rail, index, extendRange = false) {
    if (this.screen !== "playing") return;
    const word = this.words[rail];
    if (!word || index < 0 || index >= word.length) return;

    this.keyboardFocusRail = rail;
    this.keyboardFocusIndex = index;
    this.hoveredGap = null;

    if (extendRange && this.selection && this.selection.rail === rail) {
      if (index === this.selection.startIndex + 1 && this.selection.clipLength === 1) {
        this.selection = { rail, startIndex: this.selection.startIndex, clipLength: 2 };
        this.clipMode = 2;
        this.audio?.playLift();
        this.updateSelectionFeedback();
        this.emit();
        return;
      }
      if (index === this.selection.startIndex - 1 && this.selection.clipLength === 1) {
        this.selection = { rail, startIndex: index, clipLength: 2 };
        this.clipMode = 2;
        this.audio?.playLift();
        this.updateSelectionFeedback();
        this.emit();
        return;
      }
    }

    // Clicking the already selected tile clears selection (if clipLength 1) or collapses if length 2
    if (
      this.selection &&
      this.selection.rail === rail &&
      this.selection.startIndex === index &&
      this.selection.clipLength === this.clipMode
    ) {
      this.selection = null;
      this.feedback = {
        kind: "info",
        message: "Selection cleared. Pick any tile to lift."
      };
      this.audio?.playTick();
      this.emit();
      return;
    }

    let length = this.clipMode;
    let start = index;
    if (length === 2 && start + 2 > word.length) {
      start = Math.max(0, word.length - 2);
      length = Math.min(MAX_CLIP_LENGTH, word.length - start);
    }

    this.selection = { rail, startIndex: start, clipLength: length };
    this.audio?.playLift();
    this.updateSelectionFeedback();
    this.emit();
  }

  selectClipExplicit(rail, startIndex, clipLength) {
    if (this.screen !== "playing") return;
    const word = this.words[rail];
    if (!word || startIndex < 0 || startIndex + clipLength > word.length) return;
    this.clipMode = clipLength === 2 ? 2 : 1;
    this.selection = { rail, startIndex, clipLength: this.clipMode };
    this.keyboardFocusRail = rail;
    this.keyboardFocusIndex = startIndex;
    this.hoveredGap = null;
    this.audio?.playLift();
    this.updateSelectionFeedback();
    this.emit();
  }

  clearSelection() {
    this.selection = null;
    this.hoveredGap = null;
    this.feedback = {
      kind: "info",
      message: "Pick 1 or 2 adjacent tiles from any rail to begin a splice."
    };
    this.emit();
  }

  updateSelectionFeedback() {
    if (!this.selection) return;
    const { rail, startIndex, clipLength } = this.selection;
    const { donorCheck, validGaps } = listValidGapsForSelection(
      this.words,
      rail,
      startIndex,
      clipLength
    );
    if (!donorCheck.valid) {
      this.feedback = {
        kind: "error",
        message: donorCheck.reason
      };
      return;
    }
    if (validGaps.size === 0) {
      this.feedback = {
        kind: "info",
        message: `Lifted [${donorCheck.clip}] (leaves ${donorCheck.donorAfter}). No valid drop gap on other rails.`
      };
      return;
    }
    const gapLabel = validGaps.size === 1 ? "1 valid drop gap" : `${validGaps.size} valid drop gaps`;
    this.feedback = {
      kind: "valid",
      message: `Lifted [${donorCheck.clip}] (${donorCheck.donorBefore} -> ${donorCheck.donorAfter}). ${gapLabel} highlighted.`
    };
  }

  setHoveredGap(rail, insertIndex) {
    if (!this.selection || rail === this.selection.rail) {
      if (this.hoveredGap !== null) {
        this.hoveredGap = null;
        this.emit();
      }
      return;
    }
    if (
      this.hoveredGap &&
      this.hoveredGap.rail === rail &&
      this.hoveredGap.insertIndex === insertIndex
    ) {
      return;
    }
    this.hoveredGap = { rail, insertIndex };
    const verdict = evaluateSplice(this.words, {
      donorRail: this.selection.rail,
      startIndex: this.selection.startIndex,
      clipLength: this.selection.clipLength,
      targetRail: rail,
      insertIndex
    });
    this.feedback = {
      kind: verdict.valid ? "valid" : "error",
      message: verdict.valid
        ? `Ready to stamp: ${verdict.reason}`
        : verdict.reason
    };
    this.emit();
  }

  clearHoveredGap() {
    if (!this.hoveredGap) return;
    this.hoveredGap = null;
    if (this.selection) {
      this.updateSelectionFeedback();
    }
    this.emit();
  }

  commitSpliceToGap(targetRail, insertIndex) {
    if (this.screen !== "playing" || !this.selection) return false;
    const move = {
      donorRail: this.selection.rail,
      startIndex: this.selection.startIndex,
      clipLength: this.selection.clipLength,
      targetRail,
      insertIndex
    };
    const outcome = applySplice(this.words, move);
    if (!outcome.ok) {
      this.shakeKey++;
      this.hoveredGap = { rail: targetRail, insertIndex };
      this.feedback = {
        kind: "error",
        message: outcome.verdict.reason
      };
      this.audio?.playInvalid();
      this.emit();
      return false;
    }

    this.undoStack.push(this.words.slice());
    this.words = outcome.words;
    this.history.push({
      step: this.history.length + 1,
      clip: outcome.verdict.clip,
      isTwin: outcome.verdict.isTwinClip,
      donorRail: move.donorRail,
      targetRail: move.targetRail,
      donorBefore: outcome.verdict.donorBefore,
      donorAfter: outcome.verdict.donorAfter,
      targetBefore: outcome.verdict.targetBefore,
      targetAfter: outcome.verdict.targetAfter
    });
    this.stampCounter++;
    this.lastStamp = {
      donorRail: move.donorRail,
      targetRail: move.targetRail,
      stampId: this.stampCounter
    };
    this.selection = null;
    this.hoveredGap = null;
    this.activeHint = null;
    this.audio?.playStamp(outcome.verdict.isTwinClip);

    const ed = this.getEdition();
    if (isPuzzleSolved(this.words, ed.target)) {
      const twinClipsUsed = this.history.filter((h) => h.isTwin).length;
      const scored = scoreEdition({
        movesUsed: this.history.length,
        par: ed.par,
        twinClipsUsed,
        hintsUsed: this.hintsUsed
      });
      this.results[this.editionIndex] = {
        editionId: ed.id,
        code: ed.code,
        title: ed.title,
        par: ed.par,
        movesUsed: this.history.length,
        twinClipsUsed,
        hintsUsed: this.hintsUsed,
        history: this.history.slice(),
        finalWords: this.words.slice(),
        score: scored
      };
      const total = this.getTotalScore();
      if (total > this.bestScore) {
        this.bestScore = total;
        saveBestScore(total);
      }
      this.feedback = {
        kind: "valid",
        message: `Edition complete in ${this.history.length} moves (+${scored.total} pts).`
      };
      this.screen = "edition-clear";
      this.audio?.playClear();
    } else {
      this.feedback = {
        kind: "valid",
        message: `Stamped [${outcome.verdict.clip}]: ${outcome.verdict.reason}`
      };
    }

    this.emit();
    return true;
  }

  undo() {
    if (this.screen !== "playing" || this.undoStack.length === 0) return false;
    this.words = this.undoStack.pop();
    const removed = this.history.pop();
    this.selection = null;
    this.hoveredGap = null;
    this.activeHint = null;
    this.feedback = {
      kind: "info",
      message: `Undid move #${removed.step} ([${removed.clip}]).`
    };
    this.audio?.playUndo();
    this.emit();
    return true;
  }

  resetEdition() {
    if (this.screen !== "playing" && this.screen !== "edition-clear") return;
    this.loadEdition(this.editionIndex, true);
    this.feedback = {
      kind: "info",
      message: "Press bed reset to starting words."
    };
    this.audio?.playUndo();
    this.emit();
  }

  requestHint() {
    if (this.screen !== "playing") return;
    const ed = this.getEdition();
    const hint = findBestHint(this.words, ed.target, 5);
    this.hintsUsed++;
    if (hint.found && hint.move) {
      this.activeHint = hint.move;
      this.clipMode = hint.move.clipLength === 2 ? 2 : 1;
      this.selection = {
        rail: hint.move.donorRail,
        startIndex: hint.move.startIndex,
        clipLength: hint.move.clipLength
      };
      this.hoveredGap = {
        rail: hint.move.targetRail,
        insertIndex: hint.move.insertIndex
      };
      this.feedback = {
        kind: "hint",
        message: `Hint (${hint.movesRemaining} left): move [${hint.move.clip}] from ${hint.move.donorBefore} (${hint.move.donorAfter}) into ${hint.move.targetBefore} (${hint.move.targetAfter}).`
      };
    } else {
      this.activeHint = null;
      this.feedback = {
        kind: "hint",
        message: "You drifted far from target. Press Undo (Z) or Reset (R) to return to the shortest path."
      };
    }
    this.audio?.playHint();
    this.emit();
  }

  nextEdition() {
    if (this.editionIndex + 1 < EDITIONS.length) {
      this.loadEdition(this.editionIndex + 1, true);
      this.audio?.playLift();
    } else {
      this.screen = "shift-complete";
      this.audio?.playClear();
      this.emit();
    }
  }

  openShiftSummary() {
    this.screen = "shift-complete";
    this.emit();
  }

  getActivePreview() {
    if (!this.selection) return null;
    if (this.hoveredGap) {
      return evaluateSplice(this.words, {
        donorRail: this.selection.rail,
        startIndex: this.selection.startIndex,
        clipLength: this.selection.clipLength,
        targetRail: this.hoveredGap.rail,
        insertIndex: this.hoveredGap.insertIndex
      });
    }
    const donor = evaluateDonorCut(
      this.words,
      this.selection.rail,
      this.selection.startIndex,
      this.selection.clipLength
    );
    return {
      donorOnly: true,
      valid: donor.valid,
      donorValid: donor.valid,
      targetValid: null,
      clip: donor.clip,
      donorBefore: donor.donorBefore,
      donorAfter: donor.donorAfter,
      targetBefore: null,
      targetAfter: null,
      isTwinClip: donor.clip.length === 2,
      reason: donor.reason
    };
  }
}
