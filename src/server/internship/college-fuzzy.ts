/**
 * Fuzzy matching for college names (typeahead). Pure and dependency-free.
 *
 * Handles the ways students actually type college names:
 *  - typos ("collage", "univercity", "techonology")
 *  - dotted / spaced initials ("AN college" -> "A.N. College", "anc" -> "A N College")
 *  - acronyms ("nit patna", "bit mesra", "lpu")
 *  - common abbreviations ("univ", "clg", "engg", "tech", "inst")
 *  - partial words while typing ("magad", "patna wom")
 *  - city / state words ("college patna"), at lower weight
 */

export type FuzzyCandidate = {
  /** Normalized name (see normalizeCollegeName): lowercase, words separated by single spaces. */
  normalized: string;
  city?: string | null;
  state?: string | null;
  usageCount?: number;
};

const STOPWORDS = new Set(["of", "and", "the", "for", "in", "at", "&"]);

/** Query abbreviation -> the word it usually stands for. */
const ABBREVIATIONS: Record<string, string> = {
  clg: "college",
  coll: "college",
  colg: "college",
  univ: "university",
  uni: "university",
  varsity: "university",
  inst: "institute",
  instt: "institute",
  tech: "technology",
  technol: "technology",
  engg: "engineering",
  eng: "engineering",
  mgmt: "management",
  mgt: "management",
  sci: "science",
  med: "medical",
  govt: "government",
  gov: "government",
  intl: "international",
  natl: "national",
  poly: "polytechnic",
  st: "saint",
};

/** Optimal-string-alignment distance (Levenshtein + adjacent transpositions), capped at `max + 1`. */
export function editDistance(a: string, b: string, max = 3): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev2 = new Array<number>(b.length + 1).fill(0);
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  let cur = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    cur[0] = i;
    let rowMin = cur[0];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    for (let j = 0; j <= b.length; j++) prev2[j] = prev[j];
    [prev, cur] = [cur, prev];
  }
  return prev[b.length];
}

/** Typos allowed for a query word of this length. */
const allowedEdits = (len: number) => (len <= 3 ? 0 : len <= 5 ? 1 : 2);

/** How well one query word matches one name word (0..1). */
function wordScore(q: string, w: string): number {
  if (q === w) return 1;
  if (w.startsWith(q)) return q.length === 1 ? 0.55 : 0.92; // still typing the word
  const max = allowedEdits(q.length);
  if (max === 0) return 0;
  const full = editDistance(q, w, max);
  if (full <= max) return 0.85 - 0.1 * (full - 1);
  // Typo inside a partially typed word ("univrs" vs "university").
  if (w.length > q.length) {
    const partial = editDistance(q, w.slice(0, q.length), max);
    if (partial <= max) return 0.75 - 0.1 * (partial - 1);
  }
  return 0;
}

type Prepared = { words: string[]; significant: string[]; placeWords: string[] };

function prepare(c: FuzzyCandidate): Prepared {
  const words = c.normalized.split(" ").filter(Boolean);
  const place = `${c.city ?? ""} ${c.state ?? ""}`
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  return { words, significant: words.filter((w) => !STOPWORDS.has(w)), placeWords: place };
}

/**
 * Best score for one query word against a name: word match, joined initials
 * ("an" = "a" + "n"), or an acronym of consecutive words ("nit" = National Institute (of) Technology).
 */
function queryWordScore(q: string, p: Prepared): number {
  const variants = ABBREVIATIONS[q] ? [q, ABBREVIATIONS[q]] : [q];
  let best = 0;
  for (const v of variants) {
    for (const w of p.significant) best = Math.max(best, wordScore(v, w));
    if (best === 1) return 1;
  }

  if (q.length >= 2) {
    // Joined consecutive words: "an" ~ "a n", "patnauniversity" ~ "patna university".
    for (let i = 0; i < p.words.length; i++) {
      let joined = "";
      for (let j = i; j < Math.min(p.words.length, i + 5); j++) {
        joined += p.words[j];
        if (joined === q) best = Math.max(best, j > i && p.words[i].length === 1 ? 1 : 0.95);
        else if (j > i && joined.startsWith(q)) best = Math.max(best, 0.85);
        if (joined.length >= q.length) break;
      }
    }
    // Acronym of consecutive significant words: "nit", "bit", "lpu", "iitp".
    for (let i = 0; i < p.significant.length; i++) {
      let initials = "";
      for (let j = i; j < p.significant.length && initials.length < q.length; j++) initials += p.significant[j][0];
      if (initials === q) best = Math.max(best, 0.95);
      else if (q.length >= 3 && initials.length === q.length && editDistance(q, initials, 1) <= 1) best = Math.max(best, 0.6);
    }
  }

  // City / state words count, at a lower weight.
  for (const w of p.placeWords) best = Math.max(best, wordScore(q, w) * 0.7);
  return best;
}

/** Score a query against one candidate. 0 means no match. */
export function scoreCollege(queryNormalized: string, c: FuzzyCandidate): number {
  const qWords = queryNormalized.split(" ").filter((w) => w && !STOPWORDS.has(w));
  if (!qWords.length) return 0;
  const p = prepare(c);

  const scores = qWords.map((q) => queryWordScore(q, p));
  const missed = scores.filter((s) => s < 0.5).length;
  // Every word must match, except one stray word in a longer query.
  if (missed > (qWords.length >= 3 ? 1 : 0)) return 0;

  let score = scores.reduce((a, b) => a + b, 0) / qWords.length;
  const compactQuery = qWords.join("");
  const compactName = p.words.join("");
  if (compactName === compactQuery) score += 0.3;
  else if (compactName.startsWith(compactQuery)) score += 0.15;
  else if (scores[0] >= 0.9 && p.words.length && wordScore(qWords[0], p.words[0]) >= 0.9) score += 0.05;
  // Popular colleges win ties.
  score += Math.min(Math.log10(1 + (c.usageCount ?? 0)) * 0.02, 0.06);
  return score;
}

/** Rank candidates for a normalized query; best first. */
export function rankColleges<T extends FuzzyCandidate>(queryNormalized: string, candidates: readonly T[], limit = 10): T[] {
  const scored: { c: T; s: number }[] = [];
  for (const c of candidates) {
    const s = scoreCollege(queryNormalized, c);
    if (s > 0) scored.push({ c, s });
  }
  scored.sort((a, b) => b.s - a.s || a.c.normalized.localeCompare(b.c.normalized));
  return scored.slice(0, limit).map((x) => x.c);
}
