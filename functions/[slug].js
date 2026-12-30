// Cloudflare Pages Function: /noruega, /laos…
// Sirve la misma página, pero con el título, la foto y el número de fotos del
// país en las etiquetas que leen WhatsApp, iMessage, etc. al compartir el enlace.
// Lo que no es un país (favicon.svg, countries.svg.json…) sigue su curso normal.
import { COUNTRY_BY_SLUG } from '../src/data/countries.js'
import { REAL_PHOTOS } from '../src/data/photos.js'
import { COVERS } from '../src/data/covers.js'
import { onRequestGet as listPhotos } from './photos.js'

const BOT = /bot|crawl|spider|whatsapp|facebookexternalhit|facebookcatalog|telegram|slack|discord|twitter|linkedin|pinterest|skype|preview/i

export async function onRequest(context) {
  const { request, env, params, next } = context
  const c = Object.hasOwn(COUNTRY_BY_SLUG, params.slug) && COUNTRY_BY_SLUG[params.slug]
  if (!c || !['GET', 'HEAD'].includes(request.method)) return next()

  const origin = new URL(request.url).origin
  const page = await env.ASSETS.fetch(new Request(origin + '/'))
  if (!page.ok) return next()

  // Solo quien arma la vista previa espera el conteo en vivo; el visitante no.
  let n = REAL_PHOTOS[c.id].length
  if (BOT.test(request.headers.get('user-agent') || '')) n = await liveCount(origin, c.name, env) || n

  const url = `https://juanvilla.pics/${c.slug}`
  const title = `${c.name} — Juan David Villa`
  const text = `${n} fotos`
  const image = (COVERS[c.id] || REAL_PHOTOS[c.id][0]).replace('/upload/q_auto,f_auto/', '/upload/w_1200,h_630,c_fill,q_auto,f_jpg/')
  const set = (attr, value) => ({ element(e) { e.setAttribute(attr, value) } })

  const out = new HTMLRewriter()
    .on('title', { element(e) { e.setInnerContent(title) } })
    .on('link[rel="canonical"]', set('href', url))
    .on('meta[property="og:url"]', set('content', url))
    .on('meta[property="og:title"], meta[name="twitter:title"]', set('content', title))
    .on('meta[property="og:description"], meta[name="twitter:description"], meta[name="description"]', set('content', text))
    .on('meta[property="og:image"], meta[name="twitter:image"]', set('content', image))
    .on('meta[property="og:image:alt"]', set('content', `${c.name}, fotografía de Juan David Villa`))
    .transform(new Response(page.body, page))
  out.headers.set('Cache-Control', 'no-cache')   // _headers no se aplica a las Functions
  out.headers.delete('ETag')                     // el contenido ya no es el de index.html
  return out
}

async function liveCount(origin, name, env) {
  const request = new Request(`${origin}/photos?folder=${encodeURIComponent(name)}`)
  const slow = new Promise(r => setTimeout(r, 2000))
  try {
    const res = await Promise.race([listPhotos({ request, env }), slow])
    return res?.ok ? (await res.json()).total : 0
  } catch { return 0 }
}
