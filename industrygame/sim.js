/* How a break spreads: power, gas and internet, in three moments after the strikes.
   A simplified model with public data. See "How real is this?" on the page. */
function makeSim(S, D, geo) {
  const STAGES = ['hour', 'day', 'week'], KM = 6371;
  const vec = (x, y) => { const r = Math.PI / 180, c = Math.cos(y * r); return [c * Math.cos(x * r), c * Math.sin(x * r), Math.sin(y * r)] };
  const dist = (a, b) => 2 * KM * Math.asin(Math.min(1, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2));
  const ids = Object.keys(S.i).filter(i => geo[i]), spot = {}, has = new Set(ids);
  for (const i of ids) spot[i] = vec(...geo[i]);
  const pop = i => S.i[i][0], need = i => S.i[i][1];

  /* ---------- power ---------- */
  const plants = S.plants.filter(p => has.has(p[0])).map(p => ({ c: p[0], v: vec(p[1], p[2]), mw: p[3], gas: p[4] }));
  const own = {}; for (const i of ids) own[i] = { gas: 0, other: 0, est: true };
  for (const p of plants) { own[p.c][p.gas ? 'gas' : 'other'] += p.mw; own[p.c].est = false }
  for (const i of ids) { // old or missing plants: scale so every country can cover itself on a normal day
    const o = own[i], t = o.gas + o.other, want = need(i) * Math.max(1.12, Math.min(1.5, t / need(i)));
    o.k = t ? want / t : 0; if (!t) o.other = want; o.sum = want; o.g = t ? o.gas / t : 0
  }
  const link = {}, addLink = (a, b, mw) => { if (!has.has(a) || !has.has(b)) return; (link[a] ??= {})[b] = Math.max(link[a]?.[b] || 0, mw); (link[b] ??= {})[a] = link[a][b] };
  for (const a in S.near) for (const b of S.near[a]) if (S.g[a] && S.g[a] === S.g[b] && has.has(a) && has.has(b)) addLink(a, b, .15 * Math.min(need(a), need(b)) + .02 * Math.max(need(a), need(b)));
  for (const [a, b, mw] of S.hv) addLink(a, b, mw);
  const lineLen = {}; D.power.forEach(x => x.c.forEach(c => lineLen[c] = (lineLen[c] || 0) + x.len));

  function power(B, ev, twn, gasLevel) {
    const lost = {}, cut = {}, out = {};
    plants.forEach(p => { if (ev.some(e => e.tool !== 'anchor' && dist(e.v, p.v) < e.r * (e.tool === 'storm' ? .6 : 1))) (lost[p.c] ??= { gas: 0, other: 0 })[p.gas ? 'gas' : 'other'] += p.mw });
    const hard = new Set; for (const e of ev) if (e.tool !== 'storm') for (const i of e.h.power || []) hard.add(i); // a storm takes down some lines, not all
    D.power.forEach((x, i) => { if (B.power?.has(i)) x.c.forEach(c => cut[c] = (cut[c] || 0) + x.len / lineLen[c] * (hard.has(i) ? 1 : .4)) });
    const supply = (i, st) => { const o = own[i], l = lost[i] || { gas: 0, other: 0 }; let s = o.k ? ((o.gas - l.gas) * (st === 'week' ? Math.min(1, .15 + gasLevel[i]) : 1) + (o.other - l.other)) * o.k : o.sum; return Math.max(0, s) * (1 - .55 * (cut[i] || 0)) };
    /* first hour: the whole connected grid feels a sudden loss of power */
    const G = {}; for (const i of ids) { const g = S.g[i] || i, z = G[g] ??= { need: 0, lost: 0, m: [] }; const miss = Math.max(0, own[i].sum - supply(i, 'hour')) * need(i) / own[i].sum; z.need += need(i); z.lost += miss; z.m.push([i, miss]) }
    const hour = {}, shock = [];
    for (const g in G) { const z = G[g], f = z.lost / z.need; if (z.lost < 1) continue; const worst = z.m.filter(m => m[1] > 0), casc = Math.min(1, Math.max(0, (f - .05) / .25)); // automatic load shedding from about 5 %, collapse near 30 %
      if (f > .012 && z.m.length > 1) shock.push({ grid: g, f, casc });
      for (const [i, miss] of z.m) { const o = Math.min(1, miss / need(i)), d = Math.min(...worst.map(w => dist(spot[i], spot[w[0]]) * (1 + .5 * (1 - Math.min(1, w[1] / z.lost))))), nearby = Math.exp(-d / (500 + 2200 * casc)); hour[i] = 1 - Math.min(1, Math.max(o > .06 ? o * 1.25 : o * .4, o * .6 + casc * nearby * 1.1 + Math.max(0, f - .015) * .8 * nearby)) } }
    /* later: neighbours help as far as the cross-border lines allow */
    const later = st => { const s = {}, got = {}, room = {}; for (const i of ids) { s[i] = supply(i, st); got[i] = Math.min(need(i), s[i]); s[i] -= got[i] }
      for (const a in link) for (const b in link[a]) room[a + b] = link[a][b] * (1 - .5 * Math.min(1, (cut[a] || 0) + (cut[b] || 0)));
      for (let r = 0; r < 6; r++) for (const i of ids) { let gap = need(i) - got[i]; if (gap < .1 || !link[i]) continue; const L = Object.keys(link[i]).filter(b => s[b] > 0 && room[i + b] > 0), all = L.reduce((t, b) => t + Math.min(s[b], room[i + b]), 0); if (!all) continue; const k = Math.min(1, gap / all); for (const b of L) { const x = Math.min(s[b], room[i + b]) * k; s[b] -= x; got[i] += x; room[i + b] -= x } }
      const o = {}; for (const i of ids) o[i] = need(i) ? got[i] / need(i) : 1; return o };
    const day = later('day'), week = later('week');
    for (const i of ids) { const t = 1 - (twn[i] || 0), loc = [t, Math.min(1, t + (1 - t) * .25), Math.min(1, t + (1 - t) * .6)]; out[i] = [Math.min(hour[i] ?? 1, loc[0]), Math.min(day[i], loc[1]), Math.min(week[i], loc[2])] }
    return { level: out, shock }
  }

  /* ---------- gas ---------- */
  function gas(B) { const rows = {}, dom = {}, lvl = {};
    D.gas.forEach((x, i) => { const w = x.w || 4, bad = B.gas?.has(i), src = x.c.filter(c => !x.e.includes(c)); for (const c of x.e) (rows[c] ??= []).push([w, bad, x.e.length === x.c.length ? null : src[0]]); if (x.c.length === 1) { const d = dom[x.c[0]] ??= [0, 0]; d[0] += x.k; if (bad) d[1] += x.k } });
    D.lng.forEach((x, i) => { for (const c of x.c) (rows[c] ??= []).push([x.w, B.lng?.has(i), null]) });
    const all = new Set([...Object.keys(rows), ...Object.keys(dom)]); for (const i of all) lvl[i] = 1;
    for (let r = 0; r < 5; r++) for (const i of all) { const R = rows[i], d = dom[i] ? 1 - dom[i][1] / dom[i][0] : 1; let s = 1; if (R) { let t = 0, a = 0; for (const [w, bad, src] of R) { t += w; if (!bad) a += w * (src && rows[src] ? .5 + .5 * (lvl[src] ?? 1) : 1) } s = Math.min(1, a / t * 1.2) } lvl[i] = R ? Math.min(s, .35 + .65 * d) : .2 + .8 * d }
    for (const i in lvl) lvl[i] = .1 + .9 * lvl[i]; // a little is always left: storage, trucks, biogas
    return lvl }

  /* ---------- internet ---------- */
  const N = new Map(), E = [], node = n => { if (!N.has(n)) N.set(n, N.size); return N.get(n) }; for (const i of ids) node(i);
  const hubs = S.hub.map(h => ({ c: h[0], v: vec(h[1], h[2]) })), use = i => pop(i) / 1000 * Math.min(1.6, Math.max(.05, Math.sqrt(need(i) / pop(i) / .45)));
  for (const a in S.near) for (const b of S.near[a]) if (a < b && has.has(a) && has.has(b)) E.push({ a: node(a), b: node(b), k: Math.max(120, Math.min(2500, dist(spot[a], spot[b]))) * 1.15, land: 1, ca: a, cb: b });
  const cables = S.land.map((L, i) => { const pts = L.filter(l => has.has(l[0])).map(l => ({ c: l[0], v: vec(l[1], l[2]) })); let far = [0, 0, 0]; for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) { const d = dist(pts[a].v, pts[b].v); if (d > far[2]) far = [a, b, d] } if (pts.length < 2 || far[2] < 1) return null; const u = v => { const x = dist(v, pts[far[0]].v), y = dist(v, pts[far[1]].v); return x / (x + y || 1) }; for (const p of pts) p.u = u(p.v); pts.sort((a, b) => a.u - b.u); return { pts, u, len: far[2] } });
  cables.forEach((c, i) => { if (!c) return; for (let j = 0; j < c.pts.length - 1; j++) { const p = c.pts[j], q = c.pts[j + 1]; if (p.c !== q.c) E.push({ a: node(p.c), b: node(q.c), k: Math.max(60, dist(p.v, q.v)) * 1.25, cab: i, ua: p.u, ub: q.u, pa: p.v, pb: q.v }) } });
  const adj = Array.from({ length: N.size }, () => []); E.forEach((e, j) => { adj[e.a].push(j); adj[e.b].push(j) });
  const R = 16, list = ids.map(i => ({ i, n: node(i), d: use(i) / R }));
  function route(dead, cap, deadHub) { const load = new Float32Array(E.length), got = {}, path = {}, n = N.size, ref = 2.5; for (const i of ids) { got[i] = 0; path[i] = 0 } const live = new Set(hubs.filter((h, j) => !deadHub.has(j)).map(h => h.c));
    for (let r = 0, idle = 0; r < 60 && idle < 3; r++) { let moved = false; const best = new Float64Array(n).fill(Infinity), via = new Int32Array(n).fill(-1), done = new Uint8Array(n), Q = []; for (const c of live) if (has.has(c)) { best[node(c)] = 0; Q.push([0, node(c)]) }
      const order = []; while (Q.length) { let m = 0; for (let q = 1; q < Q.length; q++) if (Q[q][0] < Q[m][0]) m = q; const [d, x] = Q[m]; Q[m] = Q[Q.length - 1]; Q.pop(); if (done[x]) continue; done[x] = 1; order.push(x);
        for (const j of adj[x]) { if (dead.has(j) || (cap && load[j] >= cap[j])) continue; const e = E[j], y = e.a === x ? e.b : e.a, w = d + (e.k + 250) * (1 + (load[j] / (e.land ? ref * 3 : ref)) ** 2 * .5); if (w < best[y]) { best[y] = w; via[y] = j; Q.push([w, y]) } } }
      for (const c of list) { if (got[c.i] > .999 || best[c.n] === Infinity) continue; let x = c.n, km = 0, ok = true; const P = []; while (via[x] >= 0) { const j = via[x]; if (cap && load[j] + c.d > cap[j] * 1.02) { ok = false; break } P.push(j); km += E[j].k; x = E[j].a === x ? E[j].b : E[j].a } if (!ok) continue; for (const j of P) load[j] += c.d; got[c.i] += 1 / R; path[c.i] += km / R; moved = true }
      idle = moved ? 0 : idle + 1; if (ids.every(i => got[i] > .999)) break }
    for (const i of ids) path[i] = got[i] ? path[i] / got[i] : 0; return { load, got, path } }
  const base = route(new Set, null, new Set), CAP = base.load.map((l, j) => E[j].land ? l * 3 + 14 : l * 2 + .8), ref = route(new Set, CAP, new Set);
  function internet(B, ev, light) { const dead = new Set, dh = new Set; hubs.forEach((h, j) => { if (ev.some(e => e.tool !== 'anchor' && e.tool !== 'storm' && dist(e.v, h.v) < e.r * .8)) dh.add(j) });
    if (B.net?.size) E.forEach((e, j) => { if (e.cab == null || !B.net.has(e.cab)) return; const c = cables[e.cab]; for (const s of ev) { if (!s.h.net?.includes(e.cab)) continue; if (dist(s.v, e.pa) < s.r || dist(s.v, e.pb) < s.r) { dead.add(j); return } const p = s.cut?.[e.cab]; if (!p) { dead.add(j); return } const u = c.u(p); if ((u > e.ua && u < e.ub) || (e.ub - e.ua < .02 && Math.abs(u - e.ua) < .05)) { dead.add(j); return } } });
    const r = dead.size || dh.size ? route(dead, CAP, dh) : ref, o = {}; for (const i of ids) { const s = ref.got[i] ? Math.min(1, r.got[i] / ref.got[i]) : 1, L = light[i], net = .25 + .75 * s; /* a quarter of the traffic stays inside the country */
      o[i] = { v: [net * (1 - .12 * (1 - L[0])), net * (1 - .75 * (1 - L[1])), net * (1 - .6 * (1 - L[2]))], ms: r.got[i] ? Math.max(0, Math.round((r.path[i] - ref.path[i]) / 100)) : null, off: s < .02, known: !!ref.got[i] } } return o }

  return { STAGES, ids, pop, spot,
    run(B, ev, twn) { const g = gas(B), gl = {}; for (const i of ids) gl[i] = g[i] ?? 1; const p = power(B, ev, twn, gl), n = internet(B, ev, p.level), O = {};
      for (const i of ids) { const G = g[i]; O[i] = { light: p.level[i], net: n[i].v, gas: G == null ? null : [Math.min(1, .85 + .15 * G), Math.min(1, .6 + .4 * G), G], ms: n[i].ms, off: n[i].off, netEst: !n[i].known, est: own[i].est, people: pop(i) * 1000 } }
      return { at: O, shock: p.shock } } }
}
if (typeof module !== 'undefined') module.exports = makeSim;
