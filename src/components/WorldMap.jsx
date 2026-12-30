import { useState, useEffect, useRef } from 'react'
import { select } from 'd3-selection'
import { zoom, zoomIdentity } from 'd3-zoom'
import { VISITED } from '../data/countries.js'
import { flagToAlpha2 } from '../lib/flags.js'
import { spread } from '../lib/spread.js'

// Mapa SVG autocontenido (public/countries.svg.json). Tierra coloreada por
// continente (tonos apagados). Los visitados llevan un PIN con su bandera (chip
// redondeado + sombra, anclado por punto ámbar) sobre el centroide — la bandera
// nunca se deforma. La capa de pines NO escala con el zoom (tamaño constante);
// el zoom solo recoloca cada pin. Zoom/arrastre/pellizco vía d3-zoom.
const BASE = import.meta.env.BASE_URL
const CONT_KEY = { Europa: 'eu', Asia: 'as', 'América': 'am', 'Oceanía': 'oc', 'África': 'af' }
const VISITED_BY_ISO = {}
VISITED.forEach(v => { VISITED_BY_ISO[v.id] = { ...v, alpha2: flagToAlpha2(v.flag), cont: CONT_KEY[v.continent] || 'xx' } })

// En pantallas estrechas las banderas van algo más pequeñas (s = uds por px).
const chipFactor = s => (s > 1.6 ? 0.8 : 1)

export default function WorldMap({ onSelect, hot, onHot }) {
  const [data, setData] = useState(null)
  const svgRef = useRef(null)
  const gRef = useRef(null)
  const pinsRef = useRef(null)
  const stemsRef = useRef(null)
  const tipRef = useRef(null)
  const zoomRef = useRef(null)
  const draggedRef = useRef(false)
  const downRef = useRef(null)
  const lastTfRef = useRef(zoomIdentity)
  const pinScaleRef = useRef(1)

  // Pines a tamaño constante en pantalla. Las banderas que se taparían se
  // apartan (spread) y quedan unidas a su país por una línea. La disposición
  // solo depende del zoom; al cambiar, las banderas se deslizan hasta su sitio.
  const layoutRef = useRef({ key: '', cur: null, target: null, raf: 0 })
  const draw = tf => {
    const L = layoutRef.current, s = pinScaleRef.current
    const stems = stemsRef.current, chips = pinsRef.current
    if (!stems || !chips || !L.cur) return
    const f = chipFactor(s)
    for (let i = 0; i < chips.children.length; i++) {
      const p = chips.children[i], st = stems.children[i]
      const [X, Y] = tf.apply([+p.dataset.cx, +p.dataset.cy])
      const [dx, dy] = L.cur[i]
      p.setAttribute('transform', `translate(${X + dx * s} ${Y + dy * s}) scale(${s * f})`)
      st.setAttribute('transform', `translate(${X} ${Y}) scale(${s})`)
      st.firstChild.setAttribute('x2', dx); st.firstChild.setAttribute('y2', dy - 21 * f)
    }
  }
  const positionPins = tf => {
    const L = layoutRef.current, s = pinScaleRef.current, chips = pinsRef.current
    if (!chips) return
    const key = `${tf.k.toFixed(3)}|${s.toFixed(4)}`
    if (key !== L.key) {
      L.key = key
      const f = chipFactor(s)
      const pts = [...chips.children].map(p => [+p.dataset.cx * tf.k / s, +p.dataset.cy * tf.k / s])
      L.target = spread(pts, 26 * f, 20 * f, 3 * f)
      if (!L.cur) L.cur = L.target.map(t => [...t])
      if (!L.raf) {
        const step = () => {
          let moving = false
          L.cur.forEach((c, i) => { for (const k of [0, 1]) { const d = L.target[i][k] - c[k]; if (Math.abs(d) > 0.2) { c[k] += d * 0.22; moving = true } else c[k] = L.target[i][k] } })
          draw(lastTfRef.current)
          L.raf = moving ? requestAnimationFrame(step) : 0
        }
        L.raf = requestAnimationFrame(step)
      }
    }
    draw(tf)
  }

  useEffect(() => {
    let cancelled = false
    fetch(`${BASE}countries.svg.json`).then(r => r.json()).then(d => { if (!cancelled) setData(d) }).catch(() => {})
    return () => { cancelled = true }
  }, [])

  // Escala de los pines = unidades-viewBox por px de pantalla → 24 uds ≈ 24px
  // en cualquier dispositivo. Se recalcula al redimensionar el SVG.
  useEffect(() => {
    if (!data || !svgRef.current) return
    const svg = svgRef.current
    const update = () => { pinScaleRef.current = data.width / (svg.clientWidth || data.width); positionPins(lastTfRef.current) }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(svg)
    return () => ro.disconnect()
  }, [data])

  // d3-zoom: rueda, arrastre y pellizco táctil. El mapa se transforma por DOM
  // (sin re-render); los pines se recolocan con la misma transformación pero
  // mantienen su tamaño (no van dentro del <g> escalado).
  useEffect(() => {
    if (!data || !svgRef.current || !gRef.current) return
    const z = zoom()
      .scaleExtent([1, 24]) // zoom alto: permite separar pares muy juntos (Israel/Palestina)
      .translateExtent([[0, 0], [data.width, data.height]])
      .on('zoom', e => {
        gRef.current.setAttribute('transform', e.transform.toString())
        lastTfRef.current = e.transform
        positionPins(e.transform)
      })
    zoomRef.current = z
    const sel = select(svgRef.current)
    sel.call(z).on('dblclick.zoom', null)
    return () => { sel.on('.zoom', null) }
  }, [data])

  const zoomBy = k => { if (zoomRef.current) zoomRef.current.scaleBy(select(svgRef.current), k) }
  const zoomReset = () => { if (zoomRef.current) zoomRef.current.transform(select(svgRef.current), zoomIdentity) }

  const moveTip = (e, c) => {
    const t = tipRef.current; if (!t) return
    t.textContent = `${c.flag} ${c.name}`
    t.style.left = e.clientX + 'px'
    t.style.top = e.clientY + 'px'
    t.style.display = 'block'
  }
  const hideTip = () => { if (tipRef.current) tipRef.current.style.display = 'none' }
  const click = (c, v) => { if (!draggedRef.current) { hideTip(); onSelect({ id: c.iso, country: v }) } }

  // Pines: países (clic atraviesa al polígono) + microestados sin polígono
  // (Vaticano/Hong Kong/Singapur), cuyo pin ES clicable por sí mismo.
  const pins = data
    ? [
        ...data.countries.filter(c => c.cen && VISITED_BY_ISO[c.iso]).map(c => ({ iso: c.iso, cen: c.cen, micro: false })),
        ...(data.micros || []).filter(m => VISITED_BY_ISO[m.iso]).map(m => ({ iso: m.iso, cen: m.cen, micro: true }))
      ]
    : []

  return (
    <div id="flashback-map" style={{ opacity: data ? 1 : 0, transition: 'opacity 0.45s ease' }}>
      {data && (
        <svg ref={svgRef} viewBox={`0 0 ${data.width} ${data.height}`} preserveAspectRatio="xMidYMid meet"
          style={{ width: '100%', height: '100%', display: 'block', background: 'var(--map-bg)', touchAction: 'none', cursor: 'grab' }}
          onPointerDown={e => { downRef.current = [e.clientX, e.clientY] }}
          onPointerUp={e => { const d = downRef.current; draggedRef.current = !!d && (Math.abs(e.clientX - d[0]) + Math.abs(e.clientY - d[1]) > 8) }}>
          <defs>
            <clipPath id="pinclip"><rect x="-12" y="-19" width="24" height="18" rx="3" /></clipPath>
            <filter id="pinshadow" x="-60%" y="-60%" width="220%" height="220%">
              <feDropShadow dx="0" dy="1" stdDeviation="1.4" floodColor="#000" floodOpacity="0.6" />
            </filter>
            {/* Marco crema que SIGUE la forma (para Nepal, no rectangular): dilata
                la silueta, la rellena de crema y la pone detrás + sombra. */}
            <filter id="pinframe" x="-80%" y="-80%" width="260%" height="260%">
              <feMorphology in="SourceAlpha" operator="dilate" radius="1" result="dil" />
              <feFlood className="pin-frame-flood" result="cream" />
              <feComposite in="cream" in2="dil" operator="in" result="frame" />
              <feMerge result="framed"><feMergeNode in="frame" /><feMergeNode in="SourceGraphic" /></feMerge>
              <feDropShadow in="framed" dx="0" dy="1" stdDeviation="1.4" floodColor="#000" floodOpacity="0.6" />
            </filter>
          </defs>
          <g ref={gRef}>
            {data.countries.map(c => {
              const v = VISITED_BY_ISO[c.iso]
              if (!v) return <path key={c.iso} className={`cl ${c.cont || 'xx'}`} d={c.d} />
              return (
                <path key={c.iso} className={`cv ${v.cont}${hot === c.iso ? ' hot' : ''}`} d={c.d}
                  onMouseEnter={e => { moveTip(e, v); onHot(c.iso) }}
                  onMouseMove={e => moveTip(e, v)}
                  onMouseLeave={() => { hideTip(); onHot(null) }}
                  onClick={() => click(c, v)} />
              )
            })}
          </g>
          <g ref={stemsRef} className={`stems${hot ? ' dim' : ''}`}>
            {pins.map(p => <g key={p.iso} className={hot === p.iso ? 'hot' : ''}><line className="pin-stem" x1="0" y1="0" /><circle className="pin-dot" r="1.5" /></g>)}
          </g>
          <g ref={pinsRef} className={`pins${hot ? ' dim' : ''}`}>
            {pins.map(p => {
              const v = VISITED_BY_ISO[p.iso]
              const np = v.alpha2 === 'np' // Nepal: bandera no rectangular, sin caja
              return (
                <g key={p.iso} className={`pin pin-i${hot === p.iso ? ' hot' : ''}`} data-cx={p.cen[0]} data-cy={p.cen[1]}
                  onMouseEnter={e => { moveTip(e, v); onHot(p.iso) }} onMouseMove={e => moveTip(e, v)} onMouseLeave={() => { hideTip(); onHot(null) }} onClick={() => click({ iso: p.iso }, v)}>
                  <g className="pin-chip" transform="translate(0 -11)" filter={np ? 'url(#pinframe)' : 'url(#pinshadow)'}>
                    {np ? (
                      <image className="pin-flag" href={`${BASE}flags/np.svg`} x="-8" y="-21" width="16" height="20" preserveAspectRatio="xMidYMid meet" />
                    ) : (
                      <>
                        <rect className="pin-bg" x="-13" y="-20" width="26" height="20" rx="4" />
                        <image className="pin-flag" href={`${BASE}flags/${v.alpha2}.svg`} x="-12" y="-19" width="24" height="18" clipPath="url(#pinclip)" preserveAspectRatio="xMidYMid slice" />
                      </>
                    )}
                  </g>
                </g>
              )
            })}
          </g>
        </svg>
      )}
      <div className="map-zoom">
        <button type="button" aria-label="Acercar" onClick={() => zoomBy(1.6)}>+</button>
        <button type="button" aria-label="Alejar" onClick={() => zoomBy(1 / 1.6)}>−</button>
        <button type="button" aria-label="Restablecer vista" onClick={zoomReset}>⤢</button>
      </div>
      <div ref={tipRef} className="map-tip" />
    </div>
  )
}
