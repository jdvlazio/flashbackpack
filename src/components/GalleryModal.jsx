import { useRef, useState, useEffect, useLayoutEffect, useMemo } from 'react'
import { rhythm } from '../lib/rhythm.js'
import { flyIn, flyOut } from '../lib/flagflight.js'
import Photo from './Photo.jsx'
import { cloudinary } from '../lib/cloudinary.js'
import { fromNext } from '../lib/nextflight.js'
import { REAL_PHOTOS, loadPhotos } from '../data/photos.js'
import { COVERS } from '../data/covers.js'
import { flagToAlpha2 } from '../lib/flags.js'
import { useFocusTrap } from '../hooks/useFocusTrap.js'

// Bandera SVG (la misma del mapa y el pasaporte): protagonista de la cabecera.
const BASE = import.meta.env.BASE_URL

export default function GalleryModal({ active, photos, next, onNext, onClose, onOpenLightbox }) {
  const ref = useRef(null)
  useFocusTrap(ref)
  const gridRef = useRef(null), headRef = useRef(null)
  const [box, setBox] = useState(null)
  const [ars, setArs] = useState({})   // proporciones medidas (solo si el servidor no las da)
  useLayoutEffect(() => {
    const el = gridRef.current
    const read = () => setBox({ w: el.clientWidth, h: window.innerHeight })
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // La bandera llega volando desde donde se tocó y vuelve allí al cerrar.
  const flagRef = useRef(null)
  useLayoutEffect(() => {
    const el = flagRef.current
    flyIn(el, active.id)
    return () => flyOut(el, active.id)
  }, [])
  const [came] = useState(() => fromNext())
  // Al asomar el cierre se piden las fotos del siguiente país, para entrar sin espera.
  const endRef = useRef(null)
  useEffect(() => {
    if (!endRef.current) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); loadPhotos(next) } })
    io.observe(endRef.current)
    return () => io.disconnect()
  }, [photos.length > 0])
  const gap = box && box.w < 640 ? 8 : 12
  const blocks = useMemo(() => box ? rhythm(photos.map(p => p.w && p.h ? p.w / p.h : ars[p.u] || 1.5), box.w, gap, Math.max(box.h * 0.82, 420)) : [], [photos, box, ars, gap])
  // Cabecera: se recoge con el desplazamiento (--p de 0 a 1).
  const onScroll = e => { const h = headRef.current; h.style.setProperty('--p', Math.min(1, e.currentTarget.scrollTop / parseFloat(getComputedStyle(h).getPropertyValue('--fold')))) }
  const cover = COVERS[next.id] || REAL_PHOTOS[next.id][0]
  const a2 = flagToAlpha2(active.country.flag)
  return (
    <div
      className={`g-over${came ? ' g-came' : ''}`}
      style={{ position: 'fixed', inset: 0, background: 'var(--bg)', zIndex: 1000, overflowY: 'auto' }}
      onClick={onClose}
      onScroll={onScroll}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={`Galería de fotos de ${active.country.name}`}
        tabIndex={-1}
        className="g-inner"
        onClick={e => e.stopPropagation()}
      >
        <div className="g-head" ref={headRef}>
          <div className="g-id">
          <img ref={flagRef} className={`g-flag${a2 === 'np' ? ' g-flag-np' : ''}`} src={`${BASE}flags/${a2}.svg`} alt="" />
          <div className="g-title">
            <h2>{active.country.name}</h2>
            <p>{`${active.country.showYear ? `${active.country.year}, ` : ''}${photos.length || REAL_PHOTOS[active.id].length} fotos`}</p>
          </div>
          </div>
          <button onClick={onClose} aria-label="Cerrar galería">
            <svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" /></svg>
          </button>
        </div>
        <div className="gallery-grid" ref={gridRef} style={{ gap }}>
          {blocks.map(bl => {
            const cell = ({ i, w, h }) => {
              const p = photos[i]
              return <Photo key={p.u} photo={p} index={i} w={w} h={h} alt={`${active.country.name} — foto ${i + 1}`} onAr={ar => setArs(o => ({ ...o, [p.u]: ar }))} onClick={() => onOpenLightbox(p)} />
            }
            const [x, y, z] = bl.items
            return (
              <div key={photos[bl.items[0].i].u} className={`g-row${bl.type === 'solo' ? ' g-solo' : ''}`} style={{ gap }}>
                {(bl.type === 'row' || bl.type === 'solo') && bl.items.map(cell)}
                {bl.type === 'left' && <>{cell(x)}<div className="g-col" style={{ gap }}>{cell(y)}{cell(z)}</div></>}
                {bl.type === 'right' && <><div className="g-col" style={{ gap }}>{cell(x)}{cell(y)}</div>{cell(z)}</>}
              </div>
            )
          })}
        </div>
        {photos.length > 0 && next && (
          <button ref={endRef} className="g-next" onClick={onNext} aria-label={`Siguiente país: ${next.name}`}>
            <span className="g-next-id">
            <img className={`g-flag${flagToAlpha2(next.flag) === 'np' ? ' g-flag-np' : ''}`} src={`${BASE}flags/${flagToAlpha2(next.flag)}.svg`} alt="" />
            <span className="g-next-name">{next.name}</span>
            <svg viewBox="0 0 24 24"><path d="M3 12h18M14 5l7 7-7 7" /></svg>
            </span>
            <img className="g-next-ph" loading="lazy" alt="" src={cloudinary(cover, 'w_800,c_limit')} srcSet={`${cloudinary(cover, 'w_800,c_limit')} 800w, ${cloudinary(cover, 'w_1600,c_limit')} 1600w`} sizes="(max-width: 768px) 92vw, 760px" />
          </button>
        )}
      </div>
    </div>
  )
}
