// Lightweight plagiarism detector using 5-word shingle Jaccard similarity.
function normalize(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function shingles(text, size = 5) {
  const words = normalize(text).split(' ').filter(Boolean);
  const set = new Set();
  for (let i = 0; i + size <= words.length; i++) {
    set.add(words.slice(i, i + size).join(' '));
  }
  return set;
}

function jaccard(a, b) {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const s of a) if (b.has(s)) inter++;
  return inter / (a.size + b.size - inter);
}

// Returns { similarity, matchedWith } against a list of { _id, text }
function checkPlagiarism(text, priorSubmissions, threshold = 0.5) {
  const candidate = shingles(text);
  let best = { similarity: 0, matchedWith: null };
  for (const prior of priorSubmissions) {
    const sim = jaccard(candidate, shingles(prior.text));
    if (sim > best.similarity) best = { similarity: sim, matchedWith: prior._id };
  }
  best.flagged = best.similarity >= threshold;
  return best;
}

module.exports = { checkPlagiarism, jaccard, shingles };
