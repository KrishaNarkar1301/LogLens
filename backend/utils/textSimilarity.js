function normalizeTokens(value) {
  return [
    ...new Set(
      String(value || '')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .match(/[\p{L}\p{N}]+/gu) || [],
    ),
  ];
}

function jaccardSimilarity(leftTokens, rightTokens) {
  const left = new Set(leftTokens);
  const right = new Set(rightTokens);
  if (left.size === 0 || right.size === 0) {
    return 0;
  }

  let intersectionSize = 0;
  for (const token of left) {
    if (right.has(token)) {
      intersectionSize += 1;
    }
  }

  return intersectionSize / (left.size + right.size - intersectionSize);
}

module.exports = { jaccardSimilarity, normalizeTokens };
