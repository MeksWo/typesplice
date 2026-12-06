/**
 * Core TYPESPLICE word-splicing mechanics.
 * Pull 1 or 2 adjacent tiles out of a donor word and wedge them into a receiver word.
 * Every move conserves all letters and requires both affected words to remain valid.
 */

import { isValidWord, MAX_WORD_LENGTH, MIN_WORD_LENGTH } from "./dictionary.js";

export const MAX_CLIP_LENGTH = 2;

export function extractClip(word, startIndex, clipLength) {
  const clip = word.slice(startIndex, startIndex + clipLength);
  const remainder = word.slice(0, startIndex) + word.slice(startIndex + clipLength);
  return { clip, remainder };
}

export function insertClip(word, insertIndex, clip) {
  return word.slice(0, insertIndex) + clip + word.slice(insertIndex);
}

export function evaluateDonorCut(words, donorRail, startIndex, clipLength) {
  const donorWord = words[donorRail];
  if (donorWord === undefined) {
    return { valid: false, reason: "Invalid rail." };
  }
  if (clipLength < 1 || clipLength > MAX_CLIP_LENGTH) {
    return { valid: false, reason: "Select 1 or 2 adjacent tiles." };
  }
  if (startIndex < 0 || startIndex + clipLength > donorWord.length) {
    return { valid: false, reason: "Selection out of range." };
  }
  const { clip, remainder } = extractClip(donorWord, startIndex, clipLength);
  if (remainder.length < MIN_WORD_LENGTH) {
    return {
      valid: false,
      clip,
      donorBefore: donorWord,
      donorAfter: remainder,
      reason: `${remainder || "(empty)"} is shorter than ${MIN_WORD_LENGTH} letters.`
    };
  }
  if (!isValidWord(remainder)) {
    return {
      valid: false,
      clip,
      donorBefore: donorWord,
      donorAfter: remainder,
      reason: `Cutting ${clip} leaves "${remainder}", not a valid word.`
    };
  }
  return {
    valid: true,
    clip,
    donorBefore: donorWord,
    donorAfter: remainder,
    reason: `${donorWord} becomes ${remainder}`
  };
}

export function evaluateSplice(words, move) {
  const { donorRail, startIndex, clipLength, targetRail, insertIndex } = move;
  if (donorRail === targetRail) {
    return { valid: false, donorValid: false, targetValid: false, reason: "Drop into a different word rail." };
  }
  const donorCheck = evaluateDonorCut(words, donorRail, startIndex, clipLength);
  const targetWord = words[targetRail];
  if (targetWord === undefined || insertIndex < 0 || insertIndex > targetWord.length) {
    return { valid: false, donorValid: donorCheck.valid, targetValid: false, reason: "Invalid drop gap." };
  }
  const clip = donorCheck.clip ?? words[donorRail].slice(startIndex, startIndex + clipLength);
  const targetAfter = insertClip(targetWord, insertIndex, clip);
  const targetTooLong = targetAfter.length > MAX_WORD_LENGTH;
  const targetValid = !targetTooLong && isValidWord(targetAfter);

  let reason = "";
  if (!donorCheck.valid && !targetValid) {
    reason = `Leaves "${donorCheck.donorAfter}" and forms "${targetAfter}", neither valid.`;
  } else if (!donorCheck.valid) {
    reason = donorCheck.reason;
  } else if (targetTooLong) {
    reason = `"${targetAfter}" exceeds the ${MAX_WORD_LENGTH}-letter rail limit.`;
  } else if (!targetValid) {
    reason = `"${targetAfter}" is not in the dictionary.`;
  } else {
    reason = `${donorCheck.donorBefore} \u2192 ${donorCheck.donorAfter} and ${targetWord} \u2192 ${targetAfter}`;
  }

  return {
    valid: donorCheck.valid && targetValid,
    donorValid: donorCheck.valid,
    targetValid,
    clip,
    donorBefore: words[donorRail],
    donorAfter: donorCheck.donorAfter,
    targetBefore: targetWord,
    targetAfter,
    isTwinClip: clip.length === 2,
    reason
  };
}

export function applySplice(words, move) {
  const verdict = evaluateSplice(words, move);
  if (!verdict.valid) {
    return { ok: false, verdict, words };
  }
  const next = words.slice();
  next[move.donorRail] = verdict.donorAfter;
  next[move.targetRail] = verdict.targetAfter;
  return { ok: true, verdict, words: next };
}

export function listValidSplices(words) {
  const moves = [];
  for (let i = 0; i < words.length; i++) {
    const donor = words[i];
    for (let clipLength = 1; clipLength <= MAX_CLIP_LENGTH; clipLength++) {
      if (donor.length - clipLength < MIN_WORD_LENGTH) continue;
      for (let startIndex = 0; startIndex <= donor.length - clipLength; startIndex++) {
        const { clip, remainder } = extractClip(donor, startIndex, clipLength);
        if (!isValidWord(remainder)) continue;
        for (let j = 0; j < words.length; j++) {
          if (j === i) continue;
          const target = words[j];
          if (target.length + clipLength > MAX_WORD_LENGTH) continue;
          for (let insertIndex = 0; insertIndex <= target.length; insertIndex++) {
            const formed = insertClip(target, insertIndex, clip);
            if (!isValidWord(formed)) continue;
            moves.push({
              donorRail: i,
              startIndex,
              clipLength,
              targetRail: j,
              insertIndex,
              clip,
              donorBefore: donor,
              donorAfter: remainder,
              targetBefore: target,
              targetAfter: formed
            });
          }
        }
      }
    }
  }
  return moves;
}

export function listValidGapsForSelection(words, donorRail, startIndex, clipLength) {
  const validGaps = new Set();
  const donorCheck = evaluateDonorCut(words, donorRail, startIndex, clipLength);
  const clip = donorCheck.clip;
  if (!clip) return { donorCheck, validGaps };

  for (let j = 0; j < words.length; j++) {
    if (j === donorRail) continue;
    const target = words[j];
    if (target.length + clipLength > MAX_WORD_LENGTH) continue;
    for (let b = 0; b <= target.length; b++) {
      const formed = insertClip(target, b, clip);
      if (isValidWord(formed)) {
        validGaps.add(`${j}:${b}`);
      }
    }
  }
  return { donorCheck, validGaps };
}

export function isPuzzleSolved(words, targets) {
  if (words.length !== targets.length) return false;
  for (let i = 0; i < words.length; i++) {
    if (words[i] !== targets[i]) return false;
  }
  return true;
}

export function countMatchedRails(words, targets) {
  let matched = 0;
  for (let i = 0; i < words.length; i++) {
    if (words[i] === targets[i]) matched++;
  }
  return matched;
}

export function matchTargetMask(currentWord, targetWord) {
  const mask = new Array(targetWord.length).fill(false);
  for (let i = 0; i < targetWord.length; i++) {
    if (currentWord[i] === targetWord[i]) {
      mask[i] = true;
    }
  }
  return mask;
}
