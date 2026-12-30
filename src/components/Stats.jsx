import { useState, useEffect } from 'react'
import { VISITED } from '../data/countries.js'
import { TOTAL_PHOTOS } from '../data/photos.js'
import { cap } from '../lib/boot.js'


// Países y continentes se derivan de los datos (coinciden siempre con el mapa
// y el pasaporte). El total de fotos se pide a /stats (conteo REAL en Cloudinary);
// hasta que responda, se muestra el número estático como fallback.
export default function Stats() {
  const totalC = VISITED.length
  const conts = [...new Set(VISITED.map(v => v.continent))].length
  // Valor inicial = último conteo REAL recordado (localStorage); así quien ya
  // visitó la web ve el número correcto al instante, sin el parpadeo del
  // estático. Solo la primera visita de todas cae al fallback derivado.
  const [photos, setPhotos] = useState(() => {
    try { const c = localStorage.getItem('fb_photos'); if (c) return Number(c) } catch { /* ignore */ }
    return TOTAL_PHOTOS
  })

  // La línea espera al conteo real (tope 1,5 s): el número no cambia a la vista.
  const [known, setKnown] = useState(false)

  useEffect(() => {
    cap.then(() => setKnown(true))
    fetch('/stats')
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (d && typeof d.photos === 'number' && d.photos > 0) {
          setPhotos(d.photos); setKnown(true)
          try { localStorage.setItem('fb_photos', String(d.photos)) } catch { /* ignore */ }
        }
      })
      .catch(() => { /* mantiene el fallback */ })
  }, [])

  return (
    <div className={`stats${known ? '' : ' wait'}`}>
      <p>
        {totalC} países <span>·</span> {conts} continentes <span>·</span> {photos} fotos
      </p>
    </div>
  )
}
