// Maqueta de galería con ritmo editorial. Alterna filas y bloques (una foto
// grande + dos apiladas) SIN recortar: los tamaños salen de las proporciones.
// Devuelve bloques: { type: 'row' | 'solo' | 'left' | 'right', h, items: [{ i, w, h }] }.
const WIDE = ['left', 3, 'solo', 2, 'right', 3, 'solo', 4]
const NARROW = [1, 2, 1, 1, 2]

export function rhythm(ars, W, gap, maxH) {
  const out = [], pattern = W < 640 ? NARROW : WIDE
  let i = 0, step = 0
  const rowH = (a, n) => (W - gap * (n - 1)) / a.slice(0, n).reduce((s, x) => s + x, 0)
  while (i < ars.length) {
    const rest = ars.slice(i), want = pattern[step++ % pattern.length]
    // Respiro: una horizontal sola, grande y centrada. Si no toca, se salta.
    if (want === 'solo') {
      if (rest[0] < 1.2 || rest.length < 4) continue
      const h = Math.min(W / rest[0], maxH)
      out.push({ type: 'solo', h, items: [{ i, w: rest[0] * h, h }] })
      i++
      continue
    }
    if (typeof want === 'string' && rest.length >= 3) {
      const [a, b, c] = want === 'left' ? rest : [rest[2], rest[0], rest[1]]
      const k = 1 / (1 / b + 1 / c)                 // ancho de la columna = k·(H − gap)
      const H = (W - gap + k * gap) / (a + k)
      const cw = k * (H - gap), bw = a * H
      if (H <= maxH && cw > W * 0.22 && bw > W * 0.4) {
        const big = { w: bw, h: H }, s1 = { w: cw, h: cw / b }, s2 = { w: cw, h: cw / c }
        out.push({ type: want, h: H, items: want === 'left' ? [{ i, ...big }, { i: i + 1, ...s1 }, { i: i + 2, ...s2 }] : [{ i, ...s1 }, { i: i + 1, ...s2 }, { i: i + 2, ...big }] })
        i += 3
        continue
      }
    }
    let n = Math.min(typeof want === 'number' ? want : 2, rest.length)
    while (n < rest.length && rowH(rest, n) > maxH) n++
    if (rest.length - n === 1 && W >= 640) n++      // no dejar una foto suelta al final
    const h = Math.min(rowH(rest, n), maxH)
    out.push({ type: 'row', h, items: rest.slice(0, n).map((a, j) => ({ i: i + j, w: a * h, h })) })
    i += n
  }
  return out
}
