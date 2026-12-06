/**
 * DOM and SVG arc renderer for TYPESPLICE.
 * Renders the letterpress masthead, Start / How-To-Play screen, live galley rails
 * with lifted clips and drop-gap slots, curved SVG transfer arc, preview cards,
 * proof tape history, edition-clear card, and final shift certificate.
 */

import { getDictionarySize } from "./dictionary.js";
import { EDITIONS } from "./puzzles.js";
import { countMatchedRails, listValidGapsForSelection, matchTargetMask } from "./rules.js";

function renderStars(count, max = 3) {
  let html = "";
  for (let i = 0; i < max; i++) {
    const filled = i < count;
    html += `<span class="star ${filled ? "star--filled" : "star--empty"}" aria-hidden="true">&#9733;</span>`;
  }
  return html;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export class PressRenderer {
  constructor(rootEl) {
    this.root = rootEl;
    this.headerStatsEl = rootEl.querySelector("#header-stats");
    this.editionStripEl = rootEl.querySelector("#edition-strip");
    this.muteBtnEl = rootEl.querySelector("#btn-mute");
    this.howtoBtnEl = rootEl.querySelector("#btn-howto");

    this.howtoViewEl = rootEl.querySelector("#view-howto");
    this.playViewEl = rootEl.querySelector("#view-play");
    this.clearOverlayEl = rootEl.querySelector("#overlay-clear");
    this.completeViewEl = rootEl.querySelector("#view-complete");

    this.editionMetaEl = rootEl.querySelector("#edition-meta");
    this.galleyBoardEl = rootEl.querySelector("#galley-board");
    this.arcSvgEl = rootEl.querySelector("#splice-arc-svg");
    this.previewBarEl = rootEl.querySelector("#preview-bar");
    this.feedbackBarEl = rootEl.querySelector("#feedback-bar");
    this.clip1BtnEl = rootEl.querySelector("#btn-clip-1");
    this.clip2BtnEl = rootEl.querySelector("#btn-clip-2");
    this.undoBtnEl = rootEl.querySelector("#btn-undo");
    this.hintBtnEl = rootEl.querySelector("#btn-hint");
    this.resetBtnEl = rootEl.querySelector("#btn-reset");
    this.proofTapeEl = rootEl.querySelector("#proof-tape-list");
    this.tipBoxEl = rootEl.querySelector("#edition-tip");
    this.howtoDictCountEl = rootEl.querySelector("#howto-dict-count");
    this.howtoEditionsEl = rootEl.querySelector("#howto-editions");
    this.howtoResumeBtnEl = rootEl.querySelector("#btn-start-play");

    this.lastShakeRendered = 0;
  }

  render(state) {
    this.renderHeader(state);
    this.howtoViewEl.hidden = state.screen !== "howto";
    this.playViewEl.hidden = state.screen !== "playing" && state.screen !== "edition-clear";
    this.clearOverlayEl.hidden = state.screen !== "edition-clear";
    this.completeViewEl.hidden = state.screen !== "shift-complete";

    if (state.screen === "howto") {
      this.renderHowTo(state);
    } else if (state.screen === "playing" || state.screen === "edition-clear") {
      this.renderPlay(state);
      if (state.screen === "edition-clear") {
        this.renderClearOverlay(state);
      }
    } else if (state.screen === "shift-complete") {
      this.renderShiftComplete(state);
    }
  }

  renderHeader(state) {
    const ed = state.getEdition();
    const totalScore = state.getTotalScore();
    const solvedCount = state.results.filter(Boolean).length;
    const movesUsed = state.history.length;
    const overPar = movesUsed > ed.par;

    this.headerStatsEl.innerHTML = `
      <div class="stat-pill">
        <span class="stat-label">EDITION</span>
        <span class="stat-value">${ed.id}/${EDITIONS.length}</span>
      </div>
      <div class="stat-pill ${overPar && state.screen === "playing" ? "stat-pill--warn" : ""}">
        <span class="stat-label">MOVES / PAR</span>
        <span class="stat-value">${movesUsed} / ${ed.par}</span>
      </div>
      <div class="stat-pill">
        <span class="stat-label">SCORE</span>
        <span class="stat-value">${totalScore}</span>
      </div>
      <div class="stat-pill stat-pill--subtle">
        <span class="stat-label">SOLVED</span>
        <span class="stat-value">${solvedCount}/${EDITIONS.length}</span>
      </div>
    `;

    this.editionStripEl.innerHTML = EDITIONS.map((item, idx) => {
      const done = state.results[idx];
      const active = idx === state.editionIndex && state.screen !== "shift-complete";
      const cls = [
        "ed-dot",
        active ? "ed-dot--active" : "",
        done ? "ed-dot--done" : ""
      ].filter(Boolean).join(" ");
      const label = done
        ? `Edition ${item.id}: ${item.title} (${done.score.stars} stars)`
        : `Edition ${item.id}: ${item.title} (Par ${item.par})`;
      return `<button type="button" class="${cls}" data-action="jump-edition" data-index="${idx}" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}">${item.id}</button>`;
    }).join("");

    const muted = state.audio?.muted ?? false;
    this.muteBtnEl.textContent = muted ? "Sound: Off" : "Sound: On";
    this.muteBtnEl.setAttribute("aria-pressed", String(muted));
    this.howtoBtnEl.textContent = state.screen === "howto" ? "Back to Press" : "Rules (?)";
  }

  renderHowTo(state) {
    if (this.howtoDictCountEl) {
      this.howtoDictCountEl.textContent = `${getDictionarySize().toLocaleString("en-US")} everyday English words offline`;
    }
    const anyProgress = state.history.length > 0 || state.results.some(Boolean);
    if (this.howtoResumeBtnEl) {
      this.howtoResumeBtnEl.textContent = anyProgress ? "Resume Press Shift" : "Start Press Shift";
    }
    if (this.howtoEditionsEl) {
      this.howtoEditionsEl.innerHTML = EDITIONS.map((ed, idx) => {
        const res = state.results[idx];
        return `
          <button type="button" class="howto-ed-card ${res ? "howto-ed-card--done" : ""}" data-action="jump-edition" data-index="${idx}">
            <span class="howto-ed-code">${escapeHtml(ed.code)}</span>
            <strong class="howto-ed-title">${escapeHtml(ed.title)}</strong>
            <span class="howto-ed-meta">${ed.start.length} rails · Par ${ed.par} · ${escapeHtml(ed.tag)}</span>
            <span class="howto-ed-stars">${res ? renderStars(res.score.stars) : "Unstamped"}</span>
          </button>
        `;
      }).join("");
    }
  }

  renderPlay(state) {
    const ed = state.getEdition();
    const matched = countMatchedRails(state.words, ed.target);

    this.editionMetaEl.innerHTML = `
      <div class="edition-heading-row">
        <span class="edition-code">${escapeHtml(ed.code)} · ${escapeHtml(ed.tag.toUpperCase())}</span>
        <span class="edition-progress">${matched} of ${ed.target.length} rails matched</span>
      </div>
      <h2 class="edition-title">${escapeHtml(ed.title)}</h2>
      <p class="edition-subtitle">${escapeHtml(ed.subtitle)}</p>
    `;

    this.clip1BtnEl.classList.toggle("seg-btn--active", state.clipMode === 1);
    this.clip2BtnEl.classList.toggle("seg-btn--active", state.clipMode === 2);
    this.clip1BtnEl.setAttribute("aria-pressed", String(state.clipMode === 1));
    this.clip2BtnEl.setAttribute("aria-pressed", String(state.clipMode === 2));
    this.undoBtnEl.disabled = state.undoStack.length === 0;
    this.resetBtnEl.disabled = state.history.length === 0 && !state.selection;

    const sel = state.selection;
    const hint = state.activeHint;
    let gapInfo = { donorCheck: null, validGaps: new Set() };
    if (sel) {
      gapInfo = listValidGapsForSelection(state.words, sel.rail, sel.startIndex, sel.clipLength);
    }

    const railsHtml = state.words.map((word, railIdx) => {
      const targetWord = ed.target[railIdx];
      const railSolved = word === targetWord;
      const isDonorRail = sel && sel.rail === railIdx;
      const isReceiverRail = sel && sel.rail !== railIdx;
      const isFreshStamp =
        state.lastStamp &&
        (state.lastStamp.donorRail === railIdx || state.lastStamp.targetRail === railIdx);
      const mask = matchTargetMask(word, targetWord);

      const slots = [];
      for (let pos = 0; pos <= word.length; pos++) {
        if (isReceiverRail) {
          const gapKey = `${railIdx}:${pos}`;
          const isValidGap = gapInfo.validGaps.has(gapKey) && gapInfo.donorCheck?.valid;
          const isTargetWordValidOnly = gapInfo.validGaps.has(gapKey) && !gapInfo.donorCheck?.valid;
          const isHovered =
            state.hoveredGap &&
            state.hoveredGap.rail === railIdx &&
            state.hoveredGap.insertIndex === pos;
          const isHintGap =
            hint && hint.targetRail === railIdx && hint.insertIndex === pos;
          const gapCls = [
            "drop-gap",
            isValidGap ? "drop-gap--valid" : "",
            isTargetWordValidOnly ? "drop-gap--warn" : "",
            isHovered ? (isValidGap ? "drop-gap--hover-valid" : "drop-gap--hover-bad") : "",
            isHintGap ? "drop-gap--hint" : ""
          ].filter(Boolean).join(" ");
          const clipText = isHovered ? state.words[sel.rail].slice(sel.startIndex, sel.startIndex + sel.clipLength) : "+";
          slots.push(`
            <button
              type="button"
              class="${gapCls}"
              data-action="drop-gap"
              data-rail="${railIdx}"
              data-pos="${pos}"
              aria-label="Insert before letter ${pos + 1} of rail ${railIdx + 1} (${escapeHtml(word)})"
            ><span class="drop-gap-chip">${escapeHtml(clipText)}</span></button>
          `);
        }

        if (pos < word.length) {
          const ch = word[pos];
          const inSel =
            isDonorRail && pos >= sel.startIndex && pos < sel.startIndex + sel.clipLength;
          const isSelStart = isDonorRail && pos === sel.startIndex;
          const isSelEnd = isDonorRail && pos === sel.startIndex + sel.clipLength - 1;
          const isTwinSel = inSel && sel.clipLength === 2;
          const isBadCut = inSel && gapInfo.donorCheck && !gapInfo.donorCheck.valid;
          const isHintTile =
            hint &&
            hint.donorRail === railIdx &&
            pos >= hint.startIndex &&
            pos < hint.startIndex + hint.clipLength;
          const isFocused =
            state.keyboardFocusRail === railIdx && state.keyboardFocusIndex === pos;
          const tileCls = [
            "type-tile",
            railSolved ? "type-tile--solved" : "",
            inSel ? "type-tile--lifted" : "",
            isTwinSel ? "type-tile--twin" : "",
            isTwinSel && isSelStart ? "type-tile--twin-left" : "",
            isTwinSel && isSelEnd ? "type-tile--twin-right" : "",
            isBadCut ? "type-tile--bad-cut" : "",
            isHintTile ? "type-tile--hint" : "",
            isFocused ? "type-tile--focused" : ""
          ].filter(Boolean).join(" ");
          slots.push(`
            <button
              type="button"
              class="${tileCls}"
              data-action="select-tile"
              data-rail="${railIdx}"
              data-index="${pos}"
              aria-pressed="${inSel ? "true" : "false"}"
              aria-label="Rail ${railIdx + 1} letter ${ch} at position ${pos + 1} of ${escapeHtml(word)}"
            ><span class="tile-letter">${escapeHtml(ch)}</span></button>
          `);
        }
      }

      const blueprintLetters = targetWord
        .split("")
        .map((ch, i) => {
          const hit = railSolved || mask[i];
          return `<span class="bp-char ${hit ? "bp-char--hit" : ""}">${escapeHtml(ch)}</span>`;
        })
        .join("");

      const rowCls = [
        "rail-row",
        railSolved ? "rail-row--solved" : "",
        isDonorRail ? "rail-row--donor" : "",
        isReceiverRail ? "rail-row--receiver" : "",
        isFreshStamp ? "rail-row--stamped" : ""
      ].filter(Boolean).join(" ");

      return `
        <div class="${rowCls}" data-rail-row="${railIdx}">
          <div class="rail-index" aria-hidden="true">
            <span class="rail-num">${railIdx + 1}</span>
            <span class="rail-state-tag">${railSolved ? "LOCKED" : isDonorRail ? "CUT" : isReceiverRail ? "DROP" : "RAIL"}</span>
          </div>
          <div class="rail-bed" role="group" aria-label="Word rail ${railIdx + 1}: ${escapeHtml(word)}">
            <div class="rail-groove" aria-hidden="true"></div>
            <div class="tile-track">${slots.join("")}</div>
          </div>
          <div class="rail-arrow" aria-hidden="true">&#8594;</div>
          <div class="rail-target ${railSolved ? "rail-target--solved" : ""}" aria-label="Target word: ${escapeHtml(targetWord)}">
            <span class="target-caption">${railSolved ? "MATCHED" : "TARGET"}</span>
            <div class="bp-word">${blueprintLetters}</div>
          </div>
        </div>
      `;
    }).join("");

    this.galleyBoardEl.innerHTML = railsHtml;

    if (state.shakeKey !== this.lastShakeRendered) {
      this.lastShakeRendered = state.shakeKey;
      this.galleyBoardEl.classList.remove("is-shaking");
      void this.galleyBoardEl.offsetWidth;
      this.galleyBoardEl.classList.add("is-shaking");
    }

    this.renderPreviewBar(state);
    this.renderFeedbackBar(state);
    this.renderProofTape(state);

    if (this.tipBoxEl) {
      this.tipBoxEl.textContent = ed.tip;
    }

    // Measure lifted clip + hovered/hinted gap after layout to draw live curved SVG arc
    requestAnimationFrame(() => this.drawSpliceArc(state));
  }

  renderPreviewBar(state) {
    const preview = state.getActivePreview();
    if (!preview) {
      this.previewBarEl.innerHTML = `
        <div class="preview-idle">
          <span class="preview-rule-chip">1-2 TILE CLIP</span>
          <span>Click any tile to lift it (Shift+Click or toggle <strong>2 Tiles</strong> for a twin clip). Letters are conserved across rails.</span>
        </div>
      `;
      return;
    }

    const donorCls = preview.donorValid ? "pcard--ok" : "pcard--bad";
    const donorBadge = preview.donorValid ? "VALID WORD" : "NOT A WORD";
    const clipTag = preview.isTwinClip ? `TWIN CLIP [${preview.clip}]` : `CLIP [${preview.clip}]`;

    let receiverHtml = `
      <div class="pcard pcard--pending">
        <span class="pcard-label">RECEIVER WORD</span>
        <div class="pcard-expr">Hover or click a <strong>+</strong> gap on another rail</div>
        <span class="pcard-status">WAITING</span>
      </div>
    `;
    if (!preview.donorOnly && preview.targetBefore !== null) {
      const recvCls = preview.targetValid ? "pcard--ok" : "pcard--bad";
      const recvBadge = preview.targetValid ? "VALID WORD" : "NOT A WORD";
      receiverHtml = `
        <div class="pcard ${recvCls}">
          <span class="pcard-label">RECEIVER RAIL</span>
          <div class="pcard-expr">
            <span class="pw-before">${escapeHtml(preview.targetBefore)}</span>
            <span class="pw-arrow">&#8594;</span>
            <strong class="pw-after">${escapeHtml(preview.targetAfter)}</strong>
          </div>
          <span class="pcard-status">${preview.targetValid ? "&#10003;" : "&#10007;"} ${recvBadge}</span>
        </div>
      `;
    }

    this.previewBarEl.innerHTML = `
      <div class="preview-grid">
        <div class="pcard ${donorCls}">
          <span class="pcard-label">DONOR RAIL</span>
          <div class="pcard-expr">
            <span class="pw-before">${escapeHtml(preview.donorBefore)}</span>
            <span class="pw-arrow">&#8594;</span>
            <strong class="pw-after">${escapeHtml(preview.donorAfter)}</strong>
          </div>
          <span class="pcard-status">${preview.donorValid ? "&#10003;" : "&#10007;"} ${donorBadge}</span>
        </div>
        <div class="preview-clip-badge ${preview.isTwinClip ? "preview-clip-badge--twin" : ""}">
          <span>${escapeHtml(clipTag)}</span>
        </div>
        ${receiverHtml}
      </div>
    `;
  }

  renderFeedbackBar(state) {
    const fb = state.feedback ?? { kind: "info", message: "" };
    this.feedbackBarEl.className = `feedback-bar feedback-bar--${fb.kind}`;
    const prefix =
      fb.kind === "error"
        ? "REJECTED"
        : fb.kind === "valid"
          ? "PROOF OK"
          : fb.kind === "hint"
            ? "HINT"
            : "STATUS";
    this.feedbackBarEl.innerHTML = `<span class="fb-tag">${prefix}</span><span class="fb-msg">${escapeHtml(fb.message)}</span>`;
  }

  renderProofTape(state) {
    if (state.history.length === 0) {
      this.proofTapeEl.innerHTML = `
        <li class="tape-empty">No splices stamped yet. Your valid moves appear here in order.</li>
      `;
      return;
    }
    this.proofTapeEl.innerHTML = state.history
      .map(
        (entry) => `
      <li class="tape-row ${entry.isTwin ? "tape-row--twin" : ""}">
        <span class="tape-step">${entry.step}.</span>
        <span class="tape-clip">${escapeHtml(entry.clip)}</span>
        <span class="tape-detail">
          ${escapeHtml(entry.donorBefore)}&#8594;<strong>${escapeHtml(entry.donorAfter)}</strong>
          <span class="tape-sep">·</span>
          ${escapeHtml(entry.targetBefore)}&#8594;<strong>${escapeHtml(entry.targetAfter)}</strong>
        </span>
      </li>
    `
      )
      .join("");
  }

  drawSpliceArc(state) {
    if (!this.arcSvgEl) return;
    const svgRect = this.arcSvgEl.getBoundingClientRect();
    if (svgRect.width === 0 || svgRect.height === 0) {
      this.arcSvgEl.innerHTML = "";
      return;
    }
    this.arcSvgEl.setAttribute("viewBox", `0 0 ${svgRect.width} ${svgRect.height}`);

    const paths = [];
    const buildCurve = (fromEl, toEl, color, dashed, label, bowBias = 0) => {
      if (!fromEl || !toEl) return "";
      const a = fromEl.getBoundingClientRect();
      const b = toEl.getBoundingClientRect();
      const aCy = a.top + a.height / 2;
      const bCy = b.top + b.height / 2;
      const goingUp = bCy < aCy;

      // Anchor on the tile outer edges so letter glyphs stay completely unobstructed.
      const x1 = a.left + a.width / 2 - svgRect.left;
      const y1 = (goingUp ? a.top - 2 : a.bottom + 6) - svgRect.top;
      const x2 = b.left + b.width / 2 - svgRect.left;
      const y2 = (goingUp ? b.bottom + 8 : b.top - 8) - svgRect.top;

      const dx = x2 - x1;
      const dy = y2 - y1;
      const span = Math.hypot(dx, dy);
      const side = bowBias !== 0 ? bowBias : dx >= 0 ? 1 : -1;
      const bow = Math.min(96, Math.max(24, span * 0.28));
      const cx1 = x1 + dx * 0.22 + side * bow * (bowBias !== 0 ? 0.95 : 0.35);
      const cy1 = y1 + dy * 0.35;
      const cx2 = x1 + dx * 0.78 + side * bow * (bowBias !== 0 ? 0.95 : 0.35);
      const cy2 = y1 + dy * 0.65;
      const tMid = bowBias !== 0 ? 0.24 : 0.5;
      const omt = 1 - tMid;
      const mx =
        omt * omt * omt * x1 +
        3 * omt * omt * tMid * cx1 +
        3 * omt * tMid * tMid * cx2 +
        tMid * tMid * tMid * x2;
      const my =
        omt * omt * omt * y1 +
        3 * omt * omt * tMid * cy1 +
        3 * omt * tMid * tMid * cy2 +
        tMid * tMid * tMid * y2;

      const angle = Math.atan2(y2 - cy2, x2 - cx2);
      const headLen = 10;
      const tipX = x2 + Math.cos(angle) * 3;
      const tipY = y2 + Math.sin(angle) * 3;
      const p1x = tipX - Math.cos(angle - 0.5) * headLen;
      const p1y = tipY - Math.sin(angle - 0.5) * headLen;
      const p2x = tipX - Math.cos(angle + 0.5) * headLen;
      const p2y = tipY - Math.sin(angle + 0.5) * headLen;

      const badgeW = label && label.length > 1 ? 42 : 30;
      return `
        <path
          d="M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}"
          fill="none"
          stroke="#FFFDF8"
          stroke-width="6.5"
          stroke-linecap="round"
          opacity="0.88"
        />
        <path
          d="M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}"
          fill="none"
          stroke="${color}"
          stroke-width="3.5"
          stroke-linecap="round"
          ${dashed ? 'stroke-dasharray="7 5"' : ""}
        />
        <circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="4.5" fill="${color}" stroke="#FFFDF8" stroke-width="1.5" />
        <polygon points="${tipX.toFixed(1)},${tipY.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}" fill="${color}" />
        ${
          label
            ? `<g transform="translate(${mx.toFixed(1)}, ${my.toFixed(1)})">
                 <rect x="${(-badgeW / 2).toFixed(1)}" y="-11.5" width="${badgeW}" height="23" rx="4" fill="${color}" stroke="#FFFDF8" stroke-width="2" />
                 <text x="0" y="4.5" text-anchor="middle" font-family="Georgia, serif" font-size="12.5" font-weight="700" fill="#FFFDF8">${escapeHtml(label)}</text>
               </g>`
            : ""
        }
      `;
    };

    const getClipAnchor = (rail, startIndex, clipLength) => {
      const first = this.galleyBoardEl.querySelector(
        `[data-action="select-tile"][data-rail="${rail}"][data-index="${startIndex}"]`
      );
      if (clipLength === 1 || !first) return first;
      const second = this.galleyBoardEl.querySelector(
        `[data-action="select-tile"][data-rail="${rail}"][data-index="${startIndex + 1}"]`
      );
      if (!second) return first;
      const r1 = first.getBoundingClientRect();
      const r2 = second.getBoundingClientRect();
      return {
        getBoundingClientRect: () => ({
          left: r1.left,
          right: r2.right,
          top: Math.min(r1.top, r2.top),
          bottom: Math.max(r1.bottom, r2.bottom),
          width: r2.right - r1.left,
          height: Math.max(r1.bottom, r2.bottom) - Math.min(r1.top, r2.top)
        })
      };
    };

    if (state.activeHint) {
      const h = state.activeHint;
      const fromHint = getClipAnchor(h.donorRail, h.startIndex, h.clipLength);
      const toHint = this.galleyBoardEl.querySelector(
        `[data-action="drop-gap"][data-rail="${h.targetRail}"][data-pos="${h.insertIndex}"]`
      );
      const isSameAsHover =
        state.hoveredGap &&
        state.selection &&
        state.selection.rail === h.donorRail &&
        state.selection.startIndex === h.startIndex &&
        state.selection.clipLength === h.clipLength &&
        state.hoveredGap.rail === h.targetRail &&
        state.hoveredGap.insertIndex === h.insertIndex;
      if (!isSameAsHover) {
        paths.push(buildCurve(fromHint, toHint, "#B37D1A", true, h.clip));
      }
    }

    if (state.selection && state.hoveredGap) {
      const s = state.selection;
      const g = state.hoveredGap;
      const preview = state.getActivePreview();
      const fromEl = getClipAnchor(s.rail, s.startIndex, s.clipLength);
      const toEl = this.galleyBoardEl.querySelector(
        `[data-action="drop-gap"][data-rail="${g.rail}"][data-pos="${g.insertIndex}"]`
      );
      const isHintExact =
        state.activeHint &&
        s.rail === state.activeHint.donorRail &&
        s.startIndex === state.activeHint.startIndex &&
        s.clipLength === state.activeHint.clipLength &&
        g.rail === state.activeHint.targetRail &&
        g.insertIndex === state.activeHint.insertIndex;
      const color = isHintExact
        ? "#B37D1A"
        : preview?.valid
          ? "#266D4B"
          : "#C83E2B";
      const clipStr = state.words[s.rail].slice(s.startIndex, s.startIndex + s.clipLength);
      const jumpBias = Math.abs(s.rail - g.rail) >= 2 ? -1 : 0;
      paths.push(buildCurve(fromEl, toEl, color, !preview?.valid, clipStr, jumpBias));
    }

    this.arcSvgEl.innerHTML = paths.join("");
  }

  renderClearOverlay(state) {
    const res = state.results[state.editionIndex];
    if (!res) return;
    const isLast = state.editionIndex + 1 >= EDITIONS.length;
    const wordsRow = res.finalWords
      .map((w) => `<span class="clear-word-chip">${escapeHtml(w)}</span>`)
      .join("");
    const tapeLines = res.history
      .map(
        (h) =>
          `<li><span class="ct-n">${h.step}.</span> <span class="ct-c">${escapeHtml(h.clip)}</span> ${escapeHtml(h.donorBefore)}&#8594;<strong>${escapeHtml(h.donorAfter)}</strong> · ${escapeHtml(h.targetBefore)}&#8594;<strong>${escapeHtml(h.targetAfter)}</strong></li>`
      )
      .join("");

    this.clearOverlayEl.innerHTML = `
      <div class="clear-card" role="dialog" aria-modal="true" aria-labelledby="clear-title">
        <div class="stamp-seal">${res.score.atPar ? "PROOF PASSED · AT PAR" : "PROOF PASSED"}</div>
        <h2 id="clear-title" class="clear-title">${escapeHtml(res.code)}: ${escapeHtml(res.title)}</h2>
        <div class="clear-stars" aria-label="${res.score.stars} out of 3 stars">${renderStars(res.score.stars)}</div>
        <div class="clear-words-row">${wordsRow}</div>
        <div class="clear-metrics">
          <div><span class="cm-label">Moves</span><strong>${res.movesUsed} / Par ${res.par}</strong></div>
          <div><span class="cm-label">Twin Clips</span><strong>${res.twinClipsUsed}</strong></div>
          <div><span class="cm-label">Hints</span><strong>${res.hintsUsed}</strong></div>
          <div><span class="cm-label">Edition Score</span><strong>+${res.score.total}</strong></div>
        </div>
        <div class="clear-breakdown">
          <span>Base ${res.score.base}</span>
          ${res.score.parBonus ? `<span>Par +${res.score.parBonus}</span>` : ""}
          ${res.score.twinBonus ? `<span>Twin +${res.score.twinBonus}</span>` : ""}
          ${res.score.cleanBonus ? `<span>No Hints +${res.score.cleanBonus}</span>` : ""}
          ${res.score.movePenalty ? `<span class="neg">Over Par -${res.score.movePenalty}</span>` : ""}
          ${res.score.hintPenalty ? `<span class="neg">Hints -${res.score.hintPenalty}</span>` : ""}
        </div>
        <ol class="clear-tape">${tapeLines}</ol>
        <div class="clear-actions">
          <button type="button" class="btn btn--ghost" data-action="reset-edition">Replay Edition</button>
          <button type="button" class="btn btn--primary" data-action="next-edition">${isLast ? "View Final Proof Sheet" : "Next Edition"}</button>
        </div>
      </div>
    `;
  }

  renderShiftComplete(state) {
    const summary = state.getShiftSummary();
    const rows = EDITIONS.map((ed, idx) => {
      const r = state.results[idx];
      if (!r) {
        return `
          <tr class="cert-row cert-row--pending">
            <td>${escapeHtml(ed.code)}</td>
            <td><strong>${escapeHtml(ed.title)}</strong></td>
            <td>${escapeHtml(ed.start.join(" · "))}</td>
            <td>${escapeHtml(ed.target.join(" · "))}</td>
            <td>- / ${ed.par}</td>
            <td>-</td>
            <td class="num">-</td>
          </tr>
        `;
      }
      return `
        <tr class="cert-row">
          <td>${escapeHtml(r.code)}</td>
          <td><strong>${escapeHtml(r.title)}</strong></td>
          <td>${escapeHtml(ed.start.join(" · "))}</td>
          <td class="cert-target">${escapeHtml(r.finalWords.join(" · "))}</td>
          <td>${r.movesUsed} / ${r.par} ${r.score.atPar ? '<span class="par-tag">PAR</span>' : ""}</td>
          <td class="cert-stars">${renderStars(r.score.stars)}</td>
          <td class="num"><strong>+${r.score.total}</strong></td>
        </tr>
      `;
    }).join("");

    this.completeViewEl.innerHTML = `
      <section class="cert-sheet" aria-labelledby="cert-heading">
        <div class="cert-top">
          <div>
            <div class="stamp-seal stamp-seal--sage">PRESS SHIFT COMPLETE</div>
            <h2 id="cert-heading" class="cert-title">${escapeHtml(summary.rank)}</h2>
            <p class="cert-sub">Final Proof Sheet · All ${EDITIONS.length} Editions Printed · Best Score: ${state.bestScore}</p>
          </div>
          <div class="cert-total-box">
            <span class="cert-total-label">TOTAL SCORE</span>
            <strong class="cert-total-value">${summary.totalScore}</strong>
            <div class="cert-total-stars">${summary.totalStars} / ${summary.maxStars} &#9733;</div>
          </div>
        </div>

        <div class="cert-kpis">
          <div class="kpi-card">
            <span class="kpi-label">PAR EDITIONS</span>
            <strong class="kpi-val">${summary.parHits} / ${EDITIONS.length}</strong>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">TOTAL SPLICES</span>
            <strong class="kpi-val">${summary.totalMoves} (Par ${summary.totalPar})</strong>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">TWIN CLIPS</span>
            <strong class="kpi-val">${summary.totalTwinClips}</strong>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">HINTS USED</span>
            <strong class="kpi-val">${summary.totalHints}</strong>
          </div>
        </div>

        <div class="cert-table-wrap">
          <table class="cert-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Edition</th>
                <th>Start Galley</th>
                <th>Stamped Target</th>
                <th>Moves / Par</th>
                <th>Rating</th>
                <th class="num">Points</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>

        <div class="cert-actions">
          <button type="button" class="btn btn--ghost" data-action="open-howto">Review Rules</button>
          <button type="button" class="btn btn--primary" data-action="restart-shift">Play New Shift</button>
        </div>
      </section>
    `;
  }
}
