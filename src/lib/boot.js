import { VISITED } from '../data/countries.js'
import { flagToAlpha2 } from './flags.js'
// Entrada: nada se enseña a medias. Banderas y mapa aparecen cuando están
// listos, con un tope de 1,5 s por si la red va lenta.
const BASE = import.meta.env.BASE_URL
export const mapData = fetch(`${BASE}countries.svg.json`).then(r => r.json())
export const cap = new Promise(r => setTimeout(r, 1500))
const flags = VISITED.map(v => { const i = new Image(); i.src = `${BASE}flags/${flagToAlpha2(v.flag)}.svg`; return i.decode().catch(() => {}) })
export const ready = Promise.race([Promise.all([...flags, mapData.catch(() => {})]), cap])
