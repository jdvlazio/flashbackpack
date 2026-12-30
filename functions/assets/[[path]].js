// Cloudflare Pages Function: /assets/*
// Durante una publicación, un archivo con hash nuevo puede no existir todavía en
// algún nodo. El fallback de _redirects respondía entonces index.html con 200 y
// caché de un año, y ese visitante se quedaba sin estilos. Aquí, si lo que llega
// es HTML, se responde 404 sin caché. Los archivos reales pasan tal cual.
export async function onRequest({ request, env }) {
  const res = await env.ASSETS.fetch(request)
  if ((res.headers.get('content-type') || '').includes('text/html'))
    return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } })
  const out = new Response(res.body, res)
  // _headers no se aplica a lo que responde una Function.
  if (res.ok || res.status === 304) out.headers.set('Cache-Control', 'public, max-age=31536000, immutable')
  return out
}
