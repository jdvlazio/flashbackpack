// La bandera viaja: de la lista o el mapa a la cabecera de la galería, y de vuelta.
const EASE = 'cubic-bezier(0.32,0.72,0,1)'
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
let from = null
const seen = r => r && r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth
// Bandera de origen (id de país): la que se tocó o, si no, la visible en lista o mapa.
const spots = id => [document.querySelector(`.passport-flag[data-id="${id}"] .pflag`), document.querySelector(`.pin[data-id="${id}"] .pin-flag`)]
export const remember = (id, where) => { const el = spots(id)[where === 'map' ? 1 : 0]; from = el ? { id, where, r: el.getBoundingClientRect() } : null }
export const rememberNext = (id, el) => { from = el ? { id, where: 'list', r: el.getBoundingClientRect() } : null }
export function flyIn(img, id) {
  if (!from || from.id !== id || !seen(from.r) || still()) return
  const to = img.getBoundingClientRect(), r = from.r
  if (!to.width) return
  img.animate([{ transform: `translate(${r.left - to.left}px,${r.top - to.top}px) scale(${r.width / to.width})` }, { transform: 'none' }], { duration: 560, easing: EASE })
}
export function flyOut(img, id) {
  if (still()) return
  const a = img.getBoundingClientRect(), src = img.src
  const where = from?.id === id ? from.where : 'list'
  requestAnimationFrame(() => {
    if (document.querySelector('.g-inner')) return           // se pasó a otro país
    const cand = spots(id); if (where === 'map') cand.reverse()
    const el = cand.find(e => e && seen(e.getBoundingClientRect())), veil = document.createElement('div')
    veil.className = 'fly-veil'; document.body.append(veil)
    veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 360, easing: 'ease-out', fill: 'forwards' }).finished.finally(() => veil.remove())
    if (!el || !seen(a)) return
    const to = el.getBoundingClientRect(), c = document.createElement('img')
    c.src = src; c.className = 'fly-flag'
    Object.assign(c.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' })
    document.body.append(c); el.style.visibility = 'hidden'
    c.animate([{ transform: 'none' }, { transform: `translate(${to.left - a.left}px,${to.top - a.top}px) scale(${to.width / a.width})` }], { duration: 480, easing: EASE, fill: 'forwards' }).finished.finally(() => { el.style.visibility = ''; c.remove() })
  })
}
