// GET /api/quotes?s=005930.KS,AAPL → { fx, quotes: { 종목: { p 현재가, c 전날 종가, d 기준일, cur 통화 } } }
// 받는 것은 종목 코드뿐이에요. 몇 주를 얼마에 샀는지는 휴대폰 밖으로 나가지 않아요.
import { json, cached, getJson } from './_lib.js';

export function parseChart(j){
  const r = j.chart.result[0], m = r.meta, closes = r.indicators.quote[0].close || [];
  const day = t => new Date((t + m.gmtoffset) * 1000).toISOString().slice(0, 10);   // 그 시장 현지 날짜
  const d = day(m.regularMarketTime), p = m.regularMarketPrice;
  let c = null;
  (r.timestamp || []).forEach((t, i) => { if (closes[i] != null && day(t) < d) c = closes[i]; });
  return p > 0 ? { p, c, d, cur: m.currency } : null;
}

export async function onRequestGet(ctx){
  const syms = [...new Set((new URL(ctx.request.url).searchParams.get('s') || '').split(','))]
    .filter(s => /^[A-Z0-9][A-Z0-9.\-]{0,11}$/.test(s)).slice(0, 12);
  if (!syms.length) return json({ error: 'no symbols' }, 400);
  const one = s => cached(ctx, 'q:' + s, 600, async () =>
    parseChart(await getJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?range=5d&interval=1d`))).catch(() => null);
  const [fx, ...list] = await Promise.all([one('KRW=X'), ...syms.map(one)]);
  const quotes = {};
  syms.forEach((s, i) => { if (list[i]) quotes[s] = list[i]; });
  if (!Object.keys(quotes).length) return json({ error: 'upstream' }, 502);
  return json({ fx: fx ? fx.p : null, quotes });
}
