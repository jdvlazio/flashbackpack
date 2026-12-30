// Siguiente país sin corte: la foto del cierre crece hasta su sitio en la nueva galería.
const EASE = 'cubic-bezier(0.32,0.72,0,1)'
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
let came = 0
export const fromNext = () => performance.now() - came < 300
export function carry(img, u) {
  came = performance.now()
  if (still() || !img?.naturalWidth) return
  // La foto real dentro de su caja (object-fit: contain, arriba a la derecha).
  const b = img.getBoundingClientRect(), ar = img.naturalWidth / img.naturalHeight
  const w = Math.min(b.width, b.height * ar), h = w / ar
  const c = document.createElement('img')
  c.src = img.currentSrc; c.className = 'fly-next'
  Object.assign(c.style, { left: b.right - w + 'px', top: b.top + 'px', width: w + 'px', height: h + 'px' })
  document.body.append(c)
  const t0 = performance.now(), gone = () => c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished.finally(() => c.remove())
  const look = () => {
    const tile = [...document.querySelectorAll('.gphoto')].find(t => t.dataset.u === u)
    if (!document.querySelector('.g-inner')) { c.remove(); return }
    if (!tile) { if (performance.now() - t0 > 1500) gone(); else requestAnimationFrame(look); return }
    tile.style.animation = 'none'
    const r = tile.getBoundingClientRect()
    if (r.top > innerHeight * 0.8) { gone(); return }
    tile.style.visibility = 'hidden'
    c.animate([{ transform: 'none', filter: 'brightness(0.8)' }, { transform: `translate(${r.left - (b.right - w)}px,${r.top - b.top}px) scale(${r.width / w},${r.height / h})`, filter: 'none' }], { duration: 640, easing: EASE, fill: 'forwards' }).finished
      .then(() => { tile.style.visibility = ''; const im = tile.querySelector('img'); return Promise.race([im?.decode?.(), new Promise(z => setTimeout(z, 1200))]) })
      .catch(() => {}).finally(gone)
  }
  requestAnimationFrame(look)
}
