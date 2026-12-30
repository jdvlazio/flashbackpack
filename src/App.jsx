import { useState, useEffect, useRef } from 'react'
import { loadPhotos, REAL_PHOTOS } from './data/photos.js'
import { COUNTRY_BY_SLUG, VISITED, CONTINENT_ORDER } from './data/countries.js'
import { remember, rememberNext } from './lib/flagflight.js'
import { carry } from './lib/nextflight.js'
import { COVERS } from './data/covers.js'
import { ready } from './lib/boot.js'
import Header from './components/Header.jsx'
import Stats from './components/Stats.jsx'
import Passport from './components/Passport.jsx'
import WorldMap from './components/WorldMap.jsx'
import GalleryModal from './components/GalleryModal.jsx'
import Lightbox from './components/Lightbox.jsx'

// País a partir de la URL (/espana → país) y metadatos por país.
const countryFromPath = () => COUNTRY_BY_SLUG[decodeURIComponent(location.pathname.replace(/^\/+|\/+$/g, ''))] || null
function applyMeta(country) {
  document.title = country ? `${country.name} — FLASHBACKPACK · Juan David Villa` : 'FLASHBACKPACK — Juan David Villa'
  const canon = document.querySelector('link[rel="canonical"]')
  if (canon) canon.setAttribute('href', country ? `https://juanvilla.pics/${country.slug}` : 'https://juanvilla.pics/')
}

// Recorrido = orden de la lista de países; tras el último vuelve al primero.
const ROUTE = CONTINENT_ORDER.flatMap(c => VISITED.filter(v => v.continent === c))
const nextCountry = c => ROUTE[(ROUTE.findIndex(v => v.id === c.id) + 1) % ROUTE.length]

export default function App() {
  const [active, setActive] = useState(null)
  const [photos, setPhotos] = useState([])
  const [lightbox, setLightbox] = useState(null)
  const [hot, setHot] = useState(null)   // país señalado en la lista o en el mapa
  const [cont, setCont] = useState(null)   // continente al que viajó el mapa
  const [boot, setBoot] = useState(true)   // hasta que banderas y mapa están listos
  useEffect(() => { ready.then(() => setBoot(false)) }, [])
  const onHot = id => { if (matchMedia('(hover: hover)').matches) setHot(id) }
  const closeViewer = useRef(() => {})   // cierre animado del visor (lo usa Escape)

  useEffect(() => {
    let alive = true
    setPhotos([])
    if (active) loadPhotos(active.country).then(p => { if (alive) setPhotos(p) })
    return () => { alive = false }
  }, [active])

  // Enlaces por galería: abre el país de la URL al cargar, sincroniza con
  // atrás/adelante (popstate) y refleja la URL al abrir/cerrar.
  useEffect(() => {
    const c = countryFromPath()
    if (c) setActive({ id: c.id, country: c })
    applyMeta(c)
    const onPop = () => {
      const c2 = countryFromPath()
      setActive(c2 ? { id: c2.id, country: c2 } : null)
      setLightbox(null)
      applyMeta(c2)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // Abrir una galería = navegar a /slug (entra en el historial → "atrás" cierra).
  const navOpen = (sel, where) => {
    remember(sel.id, where)
    setActive(sel)
    window.history.pushState({ slug: sel.country.slug }, '', '/' + sel.country.slug)
    applyMeta(sel.country)
  }
  // Siguiente país: sustituye la entrada del historial → "atrás" sigue cerrando.
  const navNext = () => {
    const c = nextCountry(active.country)
    rememberNext(c.id, document.querySelector('.g-next .g-flag'))
    carry(document.querySelector('.g-next-ph'), COVERS[c.id] || REAL_PHOTOS[c.id][0])
    setActive({ id: c.id, country: c })
    window.history.replaceState(window.history.state, '', '/' + c.slug)
    applyMeta(c)
  }
  // Cerrar = volver atrás si llegamos abriendo; si se entró directo, ir a la raíz.
  const navClose = () => {
    setLightbox(null)
    if (window.history.state && window.history.state.slug) window.history.back()
    else { setActive(null); window.history.replaceState(null, '', '/'); applyMeta(null) }
  }

  useEffect(() => {
    const handler = e => {
      if (e.key === 'Escape') { if (lightbox) closeViewer.current(); else navClose() }
      if (e.key === 'ArrowRight') { setLightbox(prev => { if (!prev) return prev; const i = photos.indexOf(prev); return i < photos.length - 1 ? photos[i + 1] : prev }) }
      if (e.key === 'ArrowLeft') { setLightbox(prev => { if (!prev) return prev; const i = photos.indexOf(prev); return i > 0 ? photos[i - 1] : prev }) }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [photos, lightbox])

  const prev = () => { const i = photos.indexOf(lightbox); if (i > 0) setLightbox(photos[i - 1]) }
  const next = () => { const i = photos.indexOf(lightbox); if (i < photos.length - 1) setLightbox(photos[i + 1]) }

  return (
    <div className={boot ? 'boot' : 'booted'} style={{ background: 'var(--bg)', minHeight: '100vh', color: 'var(--fg)', fontFamily: 'var(--font-body)', overflowX: 'clip' }}>
      <Header />
      <Stats />
      <div id="main-layout" style={{ display: 'flex', alignItems: 'stretch', position: 'relative' }}>
        <Passport hot={hot} onHot={onHot} onSelect={sel => navOpen(sel, 'list')} cont={cont} />
        <div id="map-wrapper" style={{ flex: 1, background: 'var(--bg)' }}>
          <WorldMap hot={hot} onHot={onHot} onSelect={sel => navOpen(sel, 'map')} cont={cont} setCont={setCont} />
        </div>
      </div>
      {active && <GalleryModal key={active.id} next={nextCountry(active.country)} onNext={navNext} active={active} photos={photos} onClose={navClose} onOpenLightbox={setLightbox} />}
      {lightbox && <Lightbox closeRef={closeViewer} lightbox={lightbox} photos={photos} country={active?.country} onGo={setLightbox} onClose={() => setLightbox(null)} onPrev={prev} onNext={next} />}
    </div>
  )
}
