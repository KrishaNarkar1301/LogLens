const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'does', 'during', 'for', 'from', 'in',
  'is', 'it', 'of', 'on', 'or', 'the', 'to', 'when', 'with',
])

function tokens(report) {
  return new Set(
    `${report.title} ${report.description}`
      .toLowerCase()
      .match(/[a-z0-9]+/g)
      ?.filter((token) => token.length > 1 && !STOP_WORDS.has(token)) || [],
  )
}

export function jaccardSimilarity(left, right) {
  const leftTokens = tokens(left)
  const rightTokens = tokens(right)
  const intersectionSize = [...leftTokens].filter((token) => rightTokens.has(token)).length
  const unionSize = new Set([...leftTokens, ...rightTokens]).size
  return unionSize ? intersectionSize / unionSize : 0
}
