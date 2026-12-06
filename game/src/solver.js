/**
 * Bounded breadth-first shortest-path solver for TYPESPLICE.
 * Computes optimal adaptive hints from any live board state without leaving the browser.
 */

import { isPuzzleSolved, listValidSplices } from "./rules.js";

function stateKey(words) {
  return words.join("|");
}

/**
 * Finds the shortest sequence of valid splices from `startWords` to `targetWords`.
 * Returns an array of move descriptors, or null if none is found within bounds.
 */
export function solveShortestPath(startWords, targetWords, maxDepth = 6, maxVisited = 12000) {
  if (isPuzzleSolved(startWords, targetWords)) return [];
  const goalKey = stateKey(targetWords);
  const rootKey = stateKey(startWords);

  const visited = new Set([rootKey]);
  const queue = [{ words: startWords.slice(), parent: -1, move: null, depth: 0 }];
  let head = 0;

  while (head < queue.length && visited.size < maxVisited) {
    const node = queue[head];
    if (node.depth >= maxDepth) {
      head++;
      continue;
    }
    const moves = listValidSplices(node.words);
    for (let k = 0; k < moves.length; k++) {
      const mv = moves[k];
      const nextWords = node.words.slice();
      nextWords[mv.donorRail] = mv.donorAfter;
      nextWords[mv.targetRail] = mv.targetAfter;
      const key = stateKey(nextWords);
      if (visited.has(key)) continue;
      visited.add(key);

      if (key === goalKey) {
        const path = [mv];
        let cursor = head;
        while (cursor > 0) {
          path.push(queue[cursor].move);
          cursor = queue[cursor].parent;
        }
        path.reverse();
        return path;
      }

      queue.push({ words: nextWords, parent: head, move: mv, depth: node.depth + 1 });
      if (visited.size >= maxVisited) break;
    }
    head++;
  }
  return null;
}

/**
 * Returns the recommended next move from `currentWords` toward `targetWords`,
 * or signals `suggestUndo` if the player drifted beyond quick recovery.
 */
export function findBestHint(currentWords, targetWords, maxDepth = 5) {
  const path = solveShortestPath(currentWords, targetWords, maxDepth, 10000);
  if (path && path.length > 0) {
    return {
      found: true,
      movesRemaining: path.length,
      move: path[0],
      suggestUndo: false
    };
  }
  return {
    found: false,
    movesRemaining: null,
    move: null,
    suggestUndo: true
  };
}
