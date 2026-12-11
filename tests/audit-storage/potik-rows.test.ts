import assert from 'node:assert/strict'
import { test } from 'node:test'
import { balancedRows, rowCount } from '../../src/components/site/potik/rows'

const L = 1.5 // landscape
const P = 0.667 // portrait

test('«Потік»: рядки «Усі» — порядок кадрів зберігається, кожен кадр рівно раз', () => {
  const ratios = [L, P, P, L, P, L, P, L]
  for (let k = 1; k <= ratios.length; k++) {
    const rows = balancedRows(ratios, k)
    assert.equal(rows.length, k)
    assert.deepEqual(rows.flat(), ratios.map((_, i) => i))
  }
})

test('«Потік»: останній рядок не лишається з одним кадром, рядки рівні за шириною', () => {
  const ratios = [L, P, P, L, P, L, P, L]
  for (const [width, rowPx] of [[1164, 300], [900, 300], [358, 170]] as const) {
    const rows = balancedRows(ratios, rowCount(ratios, width, rowPx))
    const sums = rows.map((r) => r.reduce((a, i) => a + ratios[i], 0))
    const mean = sums.reduce((a, b) => a + b, 0) / sums.length
    for (const s of sums) assert.ok(Math.abs(s - mean) / mean < 0.5, `${width}: ${sums.join(', ')}`)
    if (rows.length > 1) assert.ok(rows[rows.length - 1].length > 1 || ratios[rows[rows.length - 1][0]] >= mean * 0.6)
  }
})

test('«Потік»: порожньо і один кадр', () => {
  assert.deepEqual(balancedRows([], 3), [])
  assert.deepEqual(balancedRows([P], 3), [[0]])
})
