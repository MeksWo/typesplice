/**
 * Scoring, star stamps, par efficiency, and shift grade calculations for TYPESPLICE.
 */

export const BASE_EDITION_POINTS = 300;
export const PAR_BONUS_POINTS = 150;
export const TWIN_CLIP_BONUS = 40;
export const CLEAN_SHEET_BONUS = 75;
export const HINT_PENALTY = 50;
export const EXTRA_MOVE_PENALTY = 35;

export function calculateStarRating(movesUsed, par, hintsUsed) {
  if (movesUsed <= par && hintsUsed === 0) return 3;
  if (movesUsed <= par + 2 && hintsUsed <= 1) return 2;
  return 1;
}

export function scoreEdition({ movesUsed, par, twinClipsUsed, hintsUsed }) {
  const overPar = Math.max(0, movesUsed - par);
  const parBonus = movesUsed <= par ? PAR_BONUS_POINTS : 0;
  const twinBonus = twinClipsUsed * TWIN_CLIP_BONUS;
  const cleanBonus = hintsUsed === 0 ? CLEAN_SHEET_BONUS : 0;
  const movePenalty = overPar * EXTRA_MOVE_PENALTY;
  const hintPenalty = hintsUsed * HINT_PENALTY;

  const total = Math.max(
    100,
    BASE_EDITION_POINTS + parBonus + twinBonus + cleanBonus - movePenalty - hintPenalty
  );
  const stars = calculateStarRating(movesUsed, par, hintsUsed);

  return {
    base: BASE_EDITION_POINTS,
    parBonus,
    twinBonus,
    cleanBonus,
    movePenalty,
    hintPenalty,
    total,
    stars,
    atPar: movesUsed <= par
  };
}

export function classifyShiftRank(totalStars, maxStars, parHits, totalEditions) {
  if (totalStars === maxStars) return "Master Compositor";
  if (totalStars >= maxStars - 2 && parHits >= totalEditions - 1) return "Head Pressman";
  if (totalStars >= Math.ceil(maxStars * 0.72)) return "Senior Typesetter";
  if (totalStars >= Math.ceil(maxStars * 0.5)) return "Journeyman Printer";
  return "Apprentice Setter";
}

export function summarizeShift(results, totalEditions) {
  let totalScore = 0;
  let totalStars = 0;
  let totalMoves = 0;
  let totalPar = 0;
  let totalTwinClips = 0;
  let totalHints = 0;
  let parHits = 0;

  for (const r of results) {
    if (!r) continue;
    totalScore += r.score.total;
    totalStars += r.score.stars;
    totalMoves += r.movesUsed;
    totalPar += r.par;
    totalTwinClips += r.twinClipsUsed;
    totalHints += r.hintsUsed;
    if (r.score.atPar) parHits++;
  }

  const maxStars = totalEditions * 3;
  const rank = classifyShiftRank(totalStars, maxStars, parHits, totalEditions);
  return {
    totalScore,
    totalStars,
    maxStars,
    totalMoves,
    totalPar,
    totalTwinClips,
    totalHints,
    parHits,
    rank
  };
}
