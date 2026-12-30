// Separa las banderas que se tapan: cada chip parte de su sitio natural (sobre
// su país) y se aparta lo justo. Determinista: mismo zoom → misma disposición.
// pts: [[x,y]] en px de pantalla. Devuelve desplazamientos [[dx,dy]].
export function spread(pts, w, h, gap = 3) {
  const W = w + gap, H = h + gap
  const pos = pts.map(p => [p[0], p[1]])
  const push = strength => {
    let hit = false
    for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
      const a = pos[i], b = pos[j]
      const dx = b[0] - a[0], dy = b[1] - a[1]
      const ox = W - Math.abs(dx), oy = H - Math.abs(dy)
      if (ox <= 0.01 || oy <= 0.01) continue
      hit = true
      // Empuja por el eje con menos solape; el desempate usa la posición real.
      if (ox / W < oy / H) { const s = (Math.sign(dx || pts[j][0] - pts[i][0]) || 1) * ox / 2 * strength; a[0] -= s; b[0] += s }
      else { const s = (Math.sign(dy || pts[j][1] - pts[i][1]) || 1) * oy / 2 * strength; a[1] -= s; b[1] += s }
    }
    return hit
  }
  for (let n = 0; n < 260; n++) {
    const pull = 0.06 * (1 - n / 260)
    pos.forEach((p, i) => { p[0] += (pts[i][0] - p[0]) * pull; p[1] += (pts[i][1] - p[1]) * pull })
    push(0.6)
  }
  for (let n = 0; n < 200 && push(1); n++);
  return pos.map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]])
}
