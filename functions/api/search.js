// GET /api/search?q=삼성전자 → { items: [{ s 종목코드, n 이름, m 'KR'|'US' }] }  (국내·미국 주식과 ETF)
import { json, cached, getJson } from './_lib.js';

export function toItem(x){
  if (x.nationCode === 'USA') return { s: x.code.replace(/[. ]/g, '-'), n: x.name, m: 'US' };
  const tail = { KOSPI: '.KS', KOSDAQ: '.KQ' }[x.typeCode];
  return x.nationCode === 'KOR' && tail ? { s: x.code + tail, n: x.name, m: 'KR' } : null;
}

export async function onRequestGet(ctx){
  const q = (new URL(ctx.request.url).searchParams.get('q') || '').trim().toLowerCase().slice(0, 30);
  if (!q) return json({ items: [] });
  try {
    const items = await cached(ctx, 's:' + q, 86400, async () =>
      ((await getJson(`https://ac.stock.naver.com/ac?q=${encodeURIComponent(q)}&target=stock`)).items || []).map(toItem).filter(Boolean).slice(0, 8));
    return json({ items });
  } catch(e){ return json({ error: 'upstream' }, 502); }
}
