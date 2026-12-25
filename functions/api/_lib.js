// 시세·검색 공통 도구. 비공식 주소라 언제든 막힐 수 있어요 → 앱은 마지막으로 받은 시세를 계속 보여줘요.
const UA = { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' } };

export const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
});

// 같은 종목을 여러 사람이 봐도 바깥에는 ttl초에 한 번만 물어봐요
export async function cached(ctx, key, ttl, make){
  const store = globalThis.caches && caches.default;
  const req = new Request(new URL('/api/_cache/' + encodeURIComponent(key), ctx.request.url));
  const hit = store && await store.match(req);
  if (hit) return hit.json();
  const data = await make();
  if (store && data) ctx.waitUntil(store.put(req, new Response(JSON.stringify(data), { headers: { 'Cache-Control': `max-age=${ttl}` } })));
  return data;
}

export async function getJson(url){
  const r = await fetch(url, { ...UA, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}
