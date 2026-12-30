import { useRef, useState, useEffect, useLayoutEffect } from 'react'
import { cloudinary } from '../lib/cloudinary.js'
import { useFocusTrap } from '../hooks/useFocusTrap.js'

// Visor de escenario fijo: sin recuadro que cambie de tamaño. La foto anterior permanece hasta que la nueva está
// decodificada; entonces se funden. Los controles se esconden sin actividad.
const src = p => cloudinary(p.u, 'w_1600,c_limit')

const EASE = 'cubic-bezier(0.32,0.72,0,1)'
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const tileOf = p => [...document.querySelectorAll('.gphoto')].find(t => t.dataset.u === p.u)
// Transformación que lleva `el` (sin transformar) hasta ocupar el hueco `to`.
const fit = (el, to) => {
  const r = el.getBoundingClientRect()
  return `translate(${to.left + to.width / 2 - r.left - r.width / 2}px,${to.top + to.height / 2 - r.top - r.height / 2}px) scale(${to.width / r.width})`
}

export default function Lightbox({ lightbox, photos, country, onClose, onPrev, onNext, onGo, closeRef }) {
  const ref = useRef(null)
  useFocusTrap(ref)
  const i = photos.indexOf(lightbox)
  const [shown, setShown] = useState(null)
  const [leaving, setLeaving] = useState(null)
  const [first, setFirst] = useState(lightbox)   // borroso solo al abrir, hasta que carga la primera
  const shownRef = useRef(null)
  const phRef = useRef(null), closing = useRef(false)
  const flight = useRef(null)
  const [thumb] = useState(() => tileOf(lightbox)?.querySelector('img')?.currentSrc)
  // Tira de miniaturas: la actual siempre al centro.
  const stripRef = useRef(null)
  const [off, setOff] = useState(0)
  useLayoutEffect(() => { const t = stripRef.current?.children[i]; if (t) setOff(t.offsetLeft + t.offsetWidth / 2) }, [i, photos])
  const [idle, setIdle] = useState(false)
  const [zoom, setZoom] = useState(null)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const drag = useRef(null), moved = useRef(false), touch = useRef(null), timer = useRef(null)

  // Abrir: la miniatura crece desde su sitio en la galería.
  useLayoutEffect(() => {
    const el = phRef.current, tile = tileOf(lightbox)
    if (!el || !tile || still()) return
    const a = el.animate([{ transform: fit(el, tile.getBoundingClientRect()) }, { transform: 'none' }], { duration: 480, easing: EASE })
    tile.style.visibility = 'hidden'
    flight.current = a.finished.catch(() => {}).then(() => { tile.style.visibility = '' })
    return () => { a.cancel(); tile.style.visibility = '' }
  }, [])

  // Cerrar: la foto vuelve a su sitio (el de la foto actual, no la que se abrió).
  const close = () => {
    if (closing.current) return
    const el = ref.current.querySelector('.lb-img.in') || phRef.current, tile = tileOf(lightbox)
    if (!el || !tile || still() || zoom || (shownRef.current && shownRef.current !== lightbox)) { onClose(); return }
    closing.current = true
    tile.scrollIntoView({ block: 'nearest' })
    const to = tile.getBoundingClientRect()
    tile.style.visibility = 'hidden'
    ref.current.classList.add('closing')
    const a = el.animate([{ transform: 'none' }, { transform: fit(el, to) }], { duration: 420, easing: EASE, fill: 'forwards' })
    a.finished.catch(() => {}).then(() => { tile.style.visibility = ''; onClose() })
  }
  closeRef.current = close

  useEffect(() => {
    let alive = true
    setZoom(null); setPan({ x: 0, y: 0 })
    const im = new Image()
    im.src = src(lightbox)
    Promise.all([im.decode().catch(() => {}), flight.current]).then(() => {
      if (!alive || shownRef.current === lightbox) return
      setLeaving(shownRef.current)
      shownRef.current = lightbox
      setShown(lightbox)
    })
    return () => { alive = false }
  }, [lightbox])
  useEffect(() => {
    if (!shown) return
    const t = setTimeout(() => setFirst(null), 600)
    return () => clearTimeout(t)
  }, [shown])
  useEffect(() => {
    if (!leaving) return
    const t = setTimeout(() => setLeaving(null), 600)
    return () => clearTimeout(t)
  }, [leaving])
  useEffect(() => {
    [photos[i + 1], photos[i - 1]].forEach(p => { if (p) new Image().src = src(p) })
  }, [i, photos])

  const wake = () => { setIdle(false); clearTimeout(timer.current); timer.current = setTimeout(() => setIdle(true), 2200) }
  useEffect(() => {
    wake()
    window.addEventListener('keydown', wake)
    return () => { clearTimeout(timer.current); window.removeEventListener('keydown', wake) }
  }, [])

  const toggleZoom = e => {
    e.stopPropagation()
    if (moved.current) { moved.current = false; return }
    if (zoom) { setZoom(null); setPan({ x: 0, y: 0 }); return }
    const r = e.currentTarget.getBoundingClientRect()
    setZoom({ ox: ((e.clientX - r.left) / r.width) * 100, oy: ((e.clientY - r.top) / r.height) * 100 })
  }
  const down = e => { moved.current = false; if (zoom) { e.preventDefault(); drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y } } }
  const move = e => {
    wake()
    if (!drag.current) return
    const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y
    if (Math.abs(dx) + Math.abs(dy) > 4) moved.current = true
    setPan({ x: drag.current.px + dx, y: drag.current.py + dy })
  }
  const end = () => { drag.current = null }
  const touchStart = e => { wake(); if (!zoom) touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }
  const touchEnd = e => {
    if (zoom || !touch.current) return
    const dx = e.changedTouches[0].clientX - touch.current.x, dy = e.changedTouches[0].clientY - touch.current.y
    touch.current = null
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? onNext : onPrev)()
  }
  const stop = f => e => { e.stopPropagation(); f() }
  const layers = [leaving, shown].filter((p, k, a) => p && a.indexOf(p) === k)

  const ar = first && first.w && first.h ? first.w / first.h : null

  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label="Visor de imagen" tabIndex={-1}
      className={`lb-overlay${idle ? ' idle' : ''}`} onClick={close}
      onTouchStart={touchStart} onTouchEnd={touchEnd} onPointerMove={move} onPointerUp={end} onPointerLeave={end}>
      <div className="lb-bg" />
      {ar && (
        <div ref={phRef} className="lb-ph" aria-hidden="true" style={{ aspectRatio: String(ar), width: `min(var(--lb-maxw), calc(var(--lb-maxh) * ${ar}), ${Math.min(first.w, 1600)}px)` }}>
          <img src={thumb || cloudinary(first.u, 'w_40,e_blur:800,q_20')} alt="" className={thumb ? '' : 'blur'} />
        </div>
      )}
      {layers.map(p => {
        const on = p === shown
        return (
          <img key={p.u} src={src(p)} alt={on ? `${country?.name || ''} — foto ${i + 1} de ${photos.length}` : ''}
            draggable={false} className={`lb-img ${on ? 'in' : 'out'}`} onClick={toggleZoom} onPointerDown={down}
            style={on && zoom ? { transform: `translate(${pan.x}px,${pan.y}px) scale(2.4)`, transformOrigin: `${zoom.ox}% ${zoom.oy}%`, cursor: 'grab', transition: drag.current ? 'none' : undefined } : undefined} />
        )
      })}
      <button className="lb-ui lb-close" onClick={stop(close)} aria-label="Cerrar visor"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" /></svg></button>
      {i > 0 && <button className="lb-ui lb-nav prev" onClick={stop(onPrev)} aria-label="Foto anterior"><svg viewBox="0 0 24 24"><path d="M15 3l-9 9 9 9" /></svg></button>}
      {i < photos.length - 1 && <button className="lb-ui lb-nav next" onClick={stop(onNext)} aria-label="Foto siguiente"><svg viewBox="0 0 24 24"><path d="M9 3l9 9-9 9" /></svg></button>}
      <div className="lb-ui lb-strip" onClick={e => e.stopPropagation()} onTouchStart={e => e.stopPropagation()}>
        <div ref={stripRef} style={{ transform: `translateX(${-off}px)` }}>
          {photos.map((p, k) => (
            <button key={p.u} tabIndex={-1} className={k === i ? 'on' : ''} aria-label={`Foto ${k + 1}`} aria-current={k === i || undefined} onClick={() => onGo(p)} style={{ aspectRatio: String(p.w && p.h ? p.w / p.h : 1.5) }}>
              <img src={cloudinary(p.u, 'w_400,c_limit')} alt="" loading="lazy" draggable={false} />
            </button>
          ))}
        </div>
      </div>
      <div className="lb-ui lb-cap"><span>{country?.name}{country?.year ? `, ${country.year}` : ''}</span><span>{i + 1} / {photos.length}</span></div>
    </div>
  )
}
