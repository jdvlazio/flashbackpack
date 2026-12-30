import { VISITED, CONTINENT_ORDER } from '../data/countries.js'
import { useEffect, useRef } from 'react'
import { flagToAlpha2 } from '../lib/flags.js'

// Banderas SVG (flag-icons, las mismas que el mapa) en vez de emojis: nítidas,
// consistentes y sin el fallo de Windows/Android (emojis que salen como letras).
const BASE = import.meta.env.BASE_URL

export default function Passport({ onSelect, hot, onHot, cont: at }) {
  // El mapa viajó a un continente: la lista va con él y el resto se atenúa.
  const ref = useRef(null)
  useEffect(() => {
    if (!matchMedia('(min-width: 769px)').matches) return
    if (!at) { if (ref.current.dataset.at) { ref.current.dataset.at = ''; scrollTo({ top: 0, behavior: 'smooth' }) } return }
    ref.current.dataset.at = at
    const el = [...ref.current.children].find(e => e.dataset.cont === at)
    scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + scrollY - 32), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [at])
  return (
    <nav ref={ref} className={at ? 'at' : ''} id="sidebar" aria-label="Países visitados">
      {CONTINENT_ORDER.map(cont => {
        const entries = VISITED.filter(v => v.continent === cont)
        if (!entries.length) return null
        return (
          <div key={cont} data-cont={cont} className={`pcont${at === cont ? ' here' : ''}`}>
            <h2>{cont}</h2>
            <div className="passport-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '16px 0' }}>
              {entries.map(ctry => {
                const a2 = flagToAlpha2(ctry.flag)
                return (
                  <button
                    key={ctry.id}
                    data-id={ctry.id}
                    className={`passport-flag${hot === ctry.id ? ' hot' : ''}`}
                    onMouseEnter={() => onHot(ctry.id)} onMouseLeave={() => onHot(null)}
                    onClick={() => onSelect({ id: ctry.id, country: ctry })}
                    title={ctry.name}
                    style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', background: 'none', border: 'none', cursor: 'pointer', padding: '8px 2px', borderRadius: '6px', fontFamily: 'inherit', position: 'relative', transition: 'background 0.12s' }}
                  >
                    <img className={`pflag${a2 === 'np' ? ' pflag-np' : ''}`} src={`${BASE}flags/${a2}.svg`} alt="" loading="lazy" />
                    <span className="pname" style={{ color: 'var(--c-muted-2)', fontFamily: 'var(--font-body)', textAlign: 'center', lineHeight: 1.2 }}>{ctry.name}</span>
                    {ctry.showYear && <span className="pyear" style={{ color: 'var(--c-muted-4)' }}>{ctry.year}</span>}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </nav>
  )
}
