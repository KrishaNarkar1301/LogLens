const test = require('node:test');
const assert = require('node:assert/strict');
const { jaccardSimilarity, normalizeTokens } = require('../utils/textSimilarity');

test('normalizes case, accents, punctuation, and duplicate words', () => {
  assert.deepEqual(normalizeTokens('Café ERROR, café!'), ['cafe', 'error']);
});

test('Jaccard similarity handles identical, disjoint, and empty token sets', () => {
  assert.equal(jaccardSimilarity(['database', 'timeout'], ['timeout', 'database']), 1);
  assert.equal(jaccardSimilarity(['database'], ['network']), 0);
  assert.equal(jaccardSimilarity([], []), 0);
});

test('lexically different reports can have low similarity', () => {
  const first = normalizeTokens('Database connection timeout');
  const differentlyWorded = normalizeTokens('The storage service became unavailable');
  assert.ok(jaccardSimilarity(first, differentlyWorded) < 0.25);
});
