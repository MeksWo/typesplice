/**
 * Six handcrafted, solver-verified Press Editions for TYPESPLICE.
 * Every move along each optimal solution uses everyday English words.
 */

export const EDITIONS = [
  {
    id: 1,
    code: "NO. 01",
    title: "First Proof",
    subtitle: "Two rails. Send one letter across to free another.",
    tag: "Warm-up",
    par: 2,
    start: ["PLANT", "EAR"],
    target: ["PLANE", "TAR"],
    tip: "Click T in PLANT, then click the gap before EAR to form TEAR."
  },
  {
    id: 2,
    code: "NO. 02",
    title: "Braided Galley",
    subtitle: "Three rails in play. Peel letters from one word to build two.",
    tag: "3 Rails",
    par: 2,
    start: ["BRAID", "CAP", "EAT"],
    target: ["AID", "CARP", "BEAT"],
    tip: "Start by slipping B from BRAID to the front of EAT."
  },
  {
    id: 3,
    code: "NO. 03",
    title: "Twin-Clip Debut",
    subtitle: "Grab two adjacent tiles at once to splice a blend intact.",
    tag: "2-Letter Clip",
    par: 3,
    start: ["CHAIR", "PLAN", "STORE"],
    target: ["AIR", "PLANTS", "CHORE"],
    tip: "Strip S and T onto PLAN, then grab CH together (Space or 2-Tile toggle)."
  },
  {
    id: 4,
    code: "NO. 04",
    title: "The Bounce",
    subtitle: "Park a letter on a neighbor rail, then bring it back in a new slot.",
    tag: "Parking Trick",
    par: 3,
    start: ["STONE", "ARE", "BREAD"],
    target: ["ONE", "STARE", "BEARD"],
    tip: "Bounce R from BREAD onto ARE to form RARE, then tuck it back into BEAD."
  },
  {
    id: 5,
    code: "NO. 05",
    title: "Bloom and Halts",
    subtitle: "Grow a word just long enough to clip a two-letter suffix off it.",
    tag: "Twin Suffix",
    par: 4,
    start: ["CHART", "BLOOM", "ATE"],
    target: ["CATER", "BOOM", "HALT"],
    tip: "Build HATER on rail 3 first, then transfer ER back onto CAT."
  },
  {
    id: 6,
    code: "NO. 06",
    title: "Grand Edition",
    subtitle: "Five clean splices: open with a twin clip and cascade into PETAL.",
    tag: "Finale",
    par: 5,
    start: ["CLEAR", "OWN", "PLANT"],
    target: ["PETAL", "CLOWN", "RAN"],
    tip: "Open with CL from CLEAR into OWN to lock CLOWN right away."
  }
];
