/**
 * Splits frames (by aspect ratio, in the photographer's order) into `count`
 * rows whose widths at one height are as equal as possible — the linear
 * partition. Every row then fills the line at nearly the same height, the
 * last one included: no lone frame left at the end.
 */
export function balancedRows(ratios: number[], count: number): number[][] {
  const n = ratios.length
  const k = Math.max(1, Math.min(count, n))
  if (n === 0) return []
  if (k === 1) return [ratios.map((_, i) => i)]
  const prefix = [0]
  for (const r of ratios) prefix.push(prefix[prefix.length - 1] + r)
  const mean = prefix[n] / k
  const cost = (a: number, b: number) => (prefix[b] - prefix[a] - mean) ** 2
  // best[j][i]: least cost of the first i frames in j rows; cut[j][i]: where row j starts.
  const best = Array.from({ length: k + 1 }, () => new Array<number>(n + 1).fill(Infinity))
  const cut = Array.from({ length: k + 1 }, () => new Array<number>(n + 1).fill(0))
  best[0][0] = 0
  for (let j = 1; j <= k; j++) {
    for (let i = j; i <= n - (k - j); i++) {
      for (let s = j - 1; s < i; s++) {
        const c = best[j - 1][s] + cost(s, i)
        if (c < best[j][i]) {
          best[j][i] = c
          cut[j][i] = s
        }
      }
    }
  }
  const rows: number[][] = []
  let end = n
  for (let j = k; j >= 1; j--) {
    const start = cut[j][end]
    rows.unshift(Array.from({ length: end - start }, (_, t) => start + t))
    end = start
  }
  return rows
}

/** How many rows suit a grid `width` px wide at about `rowPx` px per row. */
export function rowCount(ratios: number[], width: number, rowPx: number): number {
  const total = ratios.reduce((a, b) => a + b, 0)
  return Math.max(1, Math.min(ratios.length, Math.round((total * rowPx) / Math.max(width, 1))))
}
