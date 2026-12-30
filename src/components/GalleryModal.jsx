import { useRef } from 'react'
import Photo from './Photo.jsx'
import { flagToAlpha2 } from '../lib/flags.js'
import { useFocusTrap } from '../hooks/useFocusTrap.js'

// Bandera SVG (la misma del mapa y el pasaporte): protagonista de la cabecera.
const BASE = import.meta.env.BASE_URL

export default function GalleryModal({ active, photos, next, onNext, onClose, onOpenLightbox }) {
  const ref = useRef(null)
  useFocusTrap(ref)
  const a2 = flagToAlpha2(active.country.flag)
  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'var(--bg)', zIndex: 1000, overflowY: 'auto', animation: 'fadeIn 0.2s ease' }}
      onClick={onClose}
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
        <div className="g-head">
          <img className={`g-flag${a2 === 'np' ? ' g-flag-np' : ''}`} src={`${BASE}flags/${a2}.svg`} alt="" />
          <div className="g-title">
            <h2>{active.country.name}</h2>
            <p>{`${active.country.year ? `${active.country.year}, ` : ''}${photos.length} fotos`}</p>
          </div>
          <button onClick={onClose} aria-label="Cerrar galería">
            <svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" /></svg>
          </button>
        </div>
        <div className="gallery-grid">
          {photos.map((p, i) => (
            <Photo
              key={p.u}
              photo={p}
              index={i}
              alt={`${active.country.name} — foto ${i + 1}`}
              onClick={() => onOpenLightbox(p)}
            />
          ))}
        </div>
        {photos.length > 0 && next && (
          <button className="g-next" onClick={onNext} aria-label={`Siguiente país: ${next.name}`}>
            <img className={`g-flag${flagToAlpha2(next.flag) === 'np' ? ' g-flag-np' : ''}`} src={`${BASE}flags/${flagToAlpha2(next.flag)}.svg`} alt="" />
            <span className="g-next-name">{next.name}</span>
            <svg viewBox="0 0 24 24"><path d="M3 12h18M14 5l7 7-7 7" /></svg>
          </button>
        )}
      </div>
    </div>
  )
}
