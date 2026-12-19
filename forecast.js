/* BirthBook 10-year forecast engine. All values computed from the existing astronomy-engine core in calc.js. */
(function (G) {
'use strict';
const B = G.BB, A = B.A, DAY = B.DAY, YR = B.YEAR_DAYS * DAY;
const SIGNS = B.SIGNS, GR = B.GRAHAS;
const sl = (n, ms) => B.sidLon(n, A.MakeTime(new Date(ms)));
const trop = (n, ms) => A.EclipticLongitude(A.Body[n], A.MakeTime(new Date(ms)));

// Crossings of a continuous longitude function through target values (sign boundaries or a natal degree)
function crossings(fn, targets, from, to, stepDays) {
  const out = []; const isT = L => targets.some(t => Math.abs(B.norm(L - t + 180) - 180) < 1e-9);
  let t = from, L0 = fn(t);
  while (t < to) {
    const t2 = Math.min(to, t + stepDays * DAY), L1 = fn(t2);
    // detect boundary crossing via sign of (L - boundary) change for each target within +/- step range
    for (const tg of targets) {
      const d0 = B.norm(L0 - tg + 180) - 180, d1 = B.norm(L1 - tg + 180) - 180;
      if (d0 === 0) { if (!out.length || out[out.length - 1].t !== t) out.push({ t, target: tg, dir: d1 > 0 ? 1 : -1 }); continue; }
      if ((d0 < 0) !== (d1 < 0) && Math.abs(d1 - d0) < 20) {
        let a = t, b = t2, da = d0;
        for (let i = 0; i < 50; i++) { const m = (a + b) / 2, dm = B.norm(fn(m) - tg + 180) - 180; if ((dm < 0) === (da < 0)) { a = m; da = dm; } else b = m; }
        out.push({ t: b, target: tg, dir: d1 > d0 ? 1 : -1 });
      }
    }
    t = t2; L0 = L1;
  }
  return out.sort((x, y) => x.t - y.t);
}
const SIGB = Array.from({ length: 12 }, (_, i) => i * 30);
function signChanges(name, from, to) {
  return crossings(ms => sl(name, ms), SIGB, from, to, name === 'Saturn' ? 4 : name === 'Jupiter' ? 2 : 3).map(c => {
    const before = B.signOf(sl(name, c.t - 2 * DAY)), after = B.signOf(sl(name, c.t + 2 * DAY));
    return { t: c.t, from: before, to: after, retro: c.dir < 0, planet: name };
  }).filter(c => c.from !== c.to);
}
function stations(name, from, to) {
  const out = []; const sp = ms => { const a = sl(name, ms - DAY / 2), b = sl(name, ms + DAY / 2); return B.norm(b - a + 180) - 180; };
  let t = from, s0 = sp(t);
  while (t < to) {
    const t2 = t + 3 * DAY, s1 = sp(t2);
    if ((s0 < 0) !== (s1 < 0)) { let a = t, b = t2; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if ((sp(m) < 0) === (s0 < 0)) a = m; else b = m; } out.push({ t: b, type: s1 < 0 ? 'retrograde' : 'direct', sign: B.signOf(sl(name, b)), planet: name }); }
    t = t2; s0 = s1;
  }
  return out;
}
function retroWindows(name, from, to) {
  const st = stations(name, from - 200 * DAY, to + 200 * DAY), out = [];
  for (let i = 0; i < st.length; i++) if (st[i].type === 'retrograde') { const nx = st.slice(i + 1).find(s => s.type === 'direct'); if (nx && nx.t > from && st[i].t < to) out.push({ start: st[i].t, end: nx.t, planet: name, signStart: st[i].sign, signEnd: nx.sign }); }
  return out;
}
function jupiterReturns(ch, from, to) {
  const nat = ch.planets.Jupiter.lon;
  return crossings(ms => sl('Jupiter', ms), [nat], from, to, 3).map(c => ({ t: c.t, retro: c.dir < 0 }));
}
// Sidereal solar return: sidereal Sun back at natal sidereal longitude (Lahiri)
function solarReturn(ch, k) {
  const nat = ch.planets.Sun.lon, guess = ch.utcMs + k * 365.256363 * DAY;
  let t = guess;
  for (let i = 0; i < 30; i++) {
    const d = B.norm(sl('Sun', t) - nat + 180) - 180;
    if (Math.abs(d) < 1e-7) break;
    t -= d / 0.9856 * DAY;
  }
  return t;
}
function completedYears(ch, ms) { return (ms - ch.utcMs) / (365.256363 * DAY); }

const lordsOf = (ch, n) => [1,2,3,4,5,6,7,8,9,10,11,12].filter(h => B.lordOfHouse(ch, h) === n);
const HOUSETHEME = ['self, health and new beginnings','money, family and speech','effort, courage, siblings and short trips','home, property, mother and peace of mind','children, creativity, romance and learning','work, health, competition and debts','marriage, partnerships and business deals','sudden change, shared resources and research','fortune, travel, teachers and the father','career, status and public life','gains, income, friends and ambitions','expenses, foreign lands, rest and letting go'];
const SHORT = ['self','money','effort','home','children','work & health','partnerships','change','fortune','career','gains','expenses'];
const AREA = {
  career: [10, 6, 11], money: [2, 11, 5, 9], relationships: [7, 5], health: [1, 6, 8, 12], family: [4, 2, 5, 9]
};
const FAV = { Saturn: [3, 6, 11], Jupiter: [2, 5, 7, 9, 11], Rahu: [3, 6, 10, 11], Ketu: [3, 6, 11] };
const UNFAV = { Saturn: [1, 4, 8, 12], Jupiter: [3, 6, 8, 12], Rahu: [8, 12], Ketu: [8, 12] };
function fmtReading(ch, lord, level) {
  const p = ch.planets[lord], hs = lordsOf(ch, lord);
  const themes = [...new Set(hs.concat([p.house]).map(h => SHORT[h - 1]))];
  let s = (level === 'MD' ? 'As the major period, ' : level === 'AD' ? 'As the sub-period, ' : 'As the finer sub-period, ') + lord + ' turns attention to ' + themes.join(', ') + '. ';
  s += 'It sits natally in the ' + ord(p.house) + ' house (' + HOUSETHEME[p.house - 1] + ')' + (hs.length ? ' and rules the ' + hs.map(ord).join(' and ') : '') + '. ';
  if (p.dignity.score >= 3) s += 'Its strong dignity (' + p.dignity.label.toLowerCase() + ') favours constructive results.';
  else if (p.dignity.score <= -2) s += 'Its weak dignity (' + p.dignity.label.toLowerCase() + ') asks for patience and extra effort.';
  else if (p.combust) s += 'It is combust, so results may feel muted or delayed.';
  return s;
}
const ord = n => B.ordinal(n);
function dashaSegs(ch) {
  const ads = []; ch.dasha.list.forEach(md => md.antar.forEach(ad => ads.push({ md: md.lord, ad: ad.lord, start: ad.start, end: ad.end, pds: ad.pratyantar })));
  return ads;
}
function overlap(a, b, s, e) { return Math.max(0, Math.min(b, e) - Math.max(a, s)); }

function build(ch, startMs) {
  const P = ch.planets, L = ch.lagna, moon = P.Moon.sign;
  const years = []; const N = 10;
  const endMs = addYears(startMs, N);
  const pad = 40 * DAY, from = startMs - pad, to = endMs + pad;
  const ing = { Saturn: signChanges('Saturn', from - 400 * DAY, to), Jupiter: signChanges('Jupiter', from - 200 * DAY, to), Rahu: signChanges('Rahu', from - 200 * DAY, to) };
  const retro = { Saturn: retroWindows('Saturn', from, to), Jupiter: retroWindows('Jupiter', from, to) };
  const jret = jupiterReturns(ch, from, to);
  const ss = B.sadeSati(ch, Math.ceil((to - ch.utcMs) / YR) + 5);
  // Vimshottari repeats after 120 years; the base engine stops there, so extend by repeating the cycle for charts older than that.
  const dlist = ch.dasha.list.slice();
  while (dlist[dlist.length - 1].end < to + 400 * DAY) {
    const prev = dlist[dlist.length - 1]; let idx = B.DASHA_LORDS.indexOf(prev.lord), t = prev.end;
    for (let q = 1; q <= 9; q++) { const l = B.DASHA_LORDS[(idx + q) % 9], len = B.DASHA_YEARS[l] * B.YEAR_DAYS; const md = { lord: l, start: t, end: t + len * DAY }; const i0 = B.DASHA_LORDS.indexOf(l); let tt = t; md.antar = []; for (let k = 0; k < 9; k++) { const al = B.DASHA_LORDS[(i0 + k) % 9], alen = len * B.DASHA_YEARS[al] / 120; const ad = { lord: al, start: tt, end: tt + alen * DAY }; const j0 = B.DASHA_LORDS.indexOf(al); ad.pratyantar = []; let pt = tt; for (let z = 0; z < 9; z++) { const pl = B.DASHA_LORDS[(j0 + z) % 9], plen = alen * B.DASHA_YEARS[pl] / 120; ad.pratyantar.push({ lord: pl, start: pt, end: pt + plen * DAY }); pt += plen * DAY; } md.antar.push(ad); tt += alen * DAY; } dlist.push(md); t = md.end; }
  }
  const ads = []; dlist.forEach(md => md.antar.forEach(ad => ads.push({ md: md.lord, ad: ad.lord, start: ad.start, end: ad.end, pds: ad.pratyantar })));
  const mdList = dlist;
  // Sade Sati phase spans, split where retrograde motion re-enters
  const PH = { 1: 'Rising', 2: 'Peak', 3: 'Setting' };
  for (let i = 0; i < N; i++) {
    const ys = addYears(startMs, i), ye = addYears(startMs, i + 1);
    const y = { i, start: ys, end: ye, age: Math.floor(completedYears(ch, ys)) };
    // dasha periods overlapping
    y.periods = ads.filter(a => overlap(a.start, a.end, ys, ye) > 0).map(a => ({ md: a.md, ad: a.ad, start: a.start, end: a.end, days: overlap(a.start, a.end, ys, ye) / DAY, pds: a.pds.filter(p => overlap(p.start, p.end, ys, ye) > 0) }));
    const dom = y.periods.slice().sort((a, b) => b.days - a.days)[0];
    y.dominant = dom;
    y.mdText = [...new Set(y.periods.map(p => p.md))].map(l => ({ lord: l, text: fmtReading(ch, l, 'MD') }));
    // transits: sign segments within the year for each planet
    y.transits = {};
    for (const n of ['Saturn', 'Jupiter', 'Rahu']) {
      const segs = []; let s0 = B.signOf(sl(n, ys)), t0 = ys;
      for (const c of ing[n]) if (c.t > ys && c.t < ye) { segs.push({ sign: s0, start: t0, end: c.t }); s0 = c.to; t0 = c.t; }
      segs.push({ sign: s0, start: t0, end: ye });
      // merge quick retrograde wobbles back to same sign? keep all, drop slivers < 1 day
      y.transits[n] = segs.filter(s => s.end - s.start > DAY).map(s => ({ ...s, house: B.relFrom(L, s.sign), fromMoon: B.relFrom(moon, s.sign), sav: ch.ashtaka.sav[s.sign], bav: ch.ashtaka.bav[n === 'Rahu' ? 'Saturn' : n] ? ch.ashtaka.bav[n === 'Rahu' ? 'Saturn' : n][s.sign] : null }));
    }
    y.transits.Ketu = y.transits.Rahu.map(s => ({ ...s, sign: (s.sign + 6) % 12, house: B.relFrom(L, (s.sign + 6) % 12), fromMoon: B.relFrom(moon, (s.sign + 6) % 12) }));
    y.ingresses = [].concat(ing.Saturn, ing.Jupiter, ing.Rahu).filter(c => c.t >= ys && c.t < ye).sort((a, b) => a.t - b.t).map(c => ({ ...c, house: B.relFrom(L, c.to), fromMoon: B.relFrom(moon, c.to) }));
    y.retro = [].concat(retro.Saturn, retro.Jupiter).filter(r => r.end > ys && r.start < ye);
    y.jreturns = jret.filter(j => j.t >= ys && j.t < ye).map(j => ({ ...j, cycle: Math.round(completedYears(ch, j.t) / 11.862) }));
    // Sade Sati / dhaiya within the year
    y.ss = [];
    for (const c of ss.cycles) for (const k of [1, 2, 3]) { const p = c.phases[k]; if (p && p.end > ys && p.start < ye) y.ss.push({ phase: k, name: PH[k], start: p.start, end: p.end }); }
    y.dhaiya = ss.dhaiya.filter(d => d.end > ys && d.start < ye).map(d => ({ kind: d.kind, start: d.start, end: d.end }));
    // Varshphal: solar return inside the year window (the birthday that falls in it)
    let sr = null;
    for (let k = Math.floor(completedYears(ch, ys)) - 1; k <= Math.ceil(completedYears(ch, ye)) + 1; k++) { if (k < 1) continue; const t = solarReturn(ch, k); if (t >= ys && t < ye) { sr = { t, k }; break; } }
    if (sr) {
      const src = B.computeChart({ utcMs: sr.t, lat: ch.opts.lat, lon: ch.opts.lon, y: ch.opts.y, m: ch.opts.m, d: ch.opts.d, offsetMin: ch.opts.offsetMin });
      const muntha = (L + sr.k) % 12;
      const cands = [['Muntha lord', B.SIGN_LORD[muntha]], ['Solar-return lagna lord', B.SIGN_LORD[src.lagna]]];
      const score = n => src.planets[n].dignity.score + ([1,4,5,7,9,10].includes(src.planets[n].house) ? 1 : 0) + (src.planets[n].combust ? -2 : 0);
      const pick = score(cands[1][1]) > score(cands[0][1]) + 2 ? cands[1] : cands[0];
      y.varsha = { t: sr.t, age: sr.k, lagna: src.lagna, lagnaDeg: src.lagnaDeg, muntha, munthaHouse: B.relFrom(L, muntha), munthaFromSR: B.relFrom(src.lagna, muntha), yearLord: pick[1], yearLordRule: pick[0], munthaLord: cands[0][1], srLord: cands[1][1], sunSid: src.planets.Sun.lon, chart: src };
    }
    years.push(y);
  }
  for (const y of years) scoreYear(ch, y);
  // month-level rating for key months
  return { start: startMs, end: endMs, years, ing, retro, jret, ss, mdList, ads, extended: ch.dasha.list[ch.dasha.list.length - 1].end < to };
}
function addYears(ms, n) { const d = new Date(ms); return Date.UTC(d.getUTCFullYear() + n, d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()); }

function scoreYear(ch, y) {
  const P = ch.planets, L = ch.lagna, reasons = [];
  let s = 0;
  const dur = y.end - y.start;
  // 1. dasha lords (weighted by share of the year)
  for (const p of y.periods) {
    const w = (p.end > y.end ? y.end : p.end) - (p.start < y.start ? y.start : p.start); const share = w / dur;
    for (const [lord, wt] of [[p.md, 1.2], [p.ad, 1.0]]) {
      const pl = P[lord]; let v = 0;
      const hs = lordsOf(ch, lord);
      if (pl.dignity.score >= 3) v += 1; else if (pl.dignity.score <= -2) v -= 1;
      if ([6, 8, 12].includes(pl.house)) v -= 0.7; else if ([1, 4, 5, 7, 9, 10, 11].includes(pl.house)) v += 0.5;
      if (hs.some(h => [6, 8, 12].includes(h)) && !hs.some(h => [1, 5, 9, 10, 11].includes(h))) v -= 0.4;
      if (pl.combust) v -= 0.3;
      s += v * wt * share;
      if (Math.abs(v) >= 1 && share > 0.3) reasons.push({ good: v > 0, text: lord + (lord === p.md ? ' Mahadasha' : ' sub-period') + (v > 0 ? ' is well placed natally' : ' is under strain natally') });
    }
  }
  // 2. transits from the Moon (share of year) + SAV
  for (const n of ['Saturn', 'Jupiter']) {
    for (const sg of y.transits[n]) {
      const share = (sg.end - sg.start) / dur; let v = 0;
      if (FAV[n].includes(sg.fromMoon)) v += 1; else if (UNFAV[n].includes(sg.fromMoon)) v -= 1;
      if (sg.sav >= 30) v += 0.4; else if (sg.sav < 25) v -= 0.4;
      s += v * (n === 'Saturn' ? 1.0 : 0.9) * share;
      if (share > 0.4 && v !== 0) reasons.push({ good: v > 0, text: n + ' transits the ' + ord(sg.fromMoon) + ' from your Moon (' + SIGNS[sg.sign] + ')' + (v > 0 ? ', a favourable position' : ', a demanding position') });
    }
  }
  if (y.ss.length) { const peak = y.ss.some(x => x.phase === 2); s -= peak ? 0.8 : 0.5; reasons.push({ good: false, text: 'Sade Sati ' + y.ss.map(x => x.name.toLowerCase()).join(' and ') + ' phase' }); }
  if (y.dhaiya.length) { s -= 0.4; reasons.push({ good: false, text: 'Dhaiya: Saturn ' + y.dhaiya[0].kind.toLowerCase() }); }
  if (y.jreturns.length) { s += 0.3; reasons.push({ good: true, text: 'Jupiter return (a new 12-year Jupiter cycle begins)' }); }
  // 3. Varshphal Muntha
  if (y.varsha) { const mh = y.varsha.munthaHouse; if ([1, 2, 3, 5, 9, 10, 11].includes(mh)) { s += 0.5; reasons.push({ good: true, text: 'Muntha in the ' + ord(mh) + ' house, a supportive Muntha position' }); } else if ([6, 8, 12].includes(mh)) { s -= 0.5; reasons.push({ good: false, text: 'Muntha in the ' + ord(mh) + ' house, a difficult Muntha position' }); } }
  y.score = Math.round(s * 10) / 10;
  y.rating = s >= 1.0 ? 'Favourable' : s <= -1.0 ? 'Challenging' : 'Mixed';
  y.reasons = reasons;
  // area themes
  const AREA_NAMES = { career: 'Career', money: 'Money', relationships: 'Relationships', health: 'Health', family: 'Family' };
  y.areas = {};
  const dom = y.dominant;
  for (const a in AREA) {
    const hs = AREA[a]; let sc = 0; const notes = [];
    for (const p of y.periods) {
      const share = ((p.end > y.end ? y.end : p.end) - (p.start < y.start ? y.start : p.start)) / dur;
      for (const lord of [p.md, p.ad]) {
        const lh = lordsOf(ch, lord), ph = P[lord].house;
        if (lh.some(h => hs.includes(h)) || hs.includes(ph)) { const v = (P[lord].dignity.score >= 1 ? 1 : P[lord].dignity.score <= -2 ? -1 : 0.3) * share; sc += v; if (share > 0.3) notes.push(lord + (lord === p.md ? ' Mahadasha' : ' antardasha') + ' activates ' + (lh.filter(h => hs.includes(h)).length ? 'the ' + lh.filter(h => hs.includes(h)).map(ord).join('/') + ' house' : 'the ' + ord(ph) + ' house')); }
      }
    }
    for (const n of ['Saturn', 'Jupiter']) for (const sg of y.transits[n]) { const share = (sg.end - sg.start) / dur; if (hs.includes(sg.house)) { const fav = FAV[n].includes(sg.fromMoon); sc += (n === 'Jupiter' ? (fav ? 0.8 : 0.2) : fav ? 0.5 : -0.5) * share; if (share > 0.35) notes.push(n + ' transits your ' + ord(sg.house) + ' house'); } }
    for (const sg of y.transits.Rahu) { const share = (sg.end - sg.start) / dur; if (hs.includes(sg.house) && share > 0.35) { sc += 0; notes.push('Rahu transits your ' + ord(sg.house) + ' house'); } if (hs.includes(sg.house + 6 > 12 ? sg.house - 6 : sg.house + 6) && share > 0.35) notes.push('Ketu transits your ' + ord(sg.house + 6 > 12 ? sg.house - 6 : sg.house + 6) + ' house'); }
    if (a === 'health') { if (y.ss.some(x => x.phase === 2)) { sc -= 0.5; notes.push('Sade Sati peak phase'); } if (y.dhaiya.length) { sc -= 0.3; } }
    if (a === 'relationships' && y.ss.length) notes.push('Sade Sati can test patience in close relationships');
    if (a === 'family' && y.varsha && [4, 2].includes(y.varsha.munthaHouse)) notes.push('Muntha in the ' + ord(y.varsha.munthaHouse) + ' highlights home and family');
    const tone = sc >= 0.6 ? 'Favourable' : sc <= -0.5 ? 'Needs care' : 'Steady';
    y.areas[a] = { name: AREA_NAMES[a], score: Math.round(sc * 10) / 10, tone, notes: [...new Set(notes)] };
  }
  // key months & watch
  const key = [];
  for (const p of y.periods) { if (p.start >= y.start && p.start < y.end) key.push({ t: p.start, text: p.md + ' / ' + p.ad + ' sub-period begins' }); }
  for (const c of y.ingresses) key.push({ t: c.t, text: c.planet + (c.retro ? ' moves back into ' : ' enters ') + SIGNS[c.to] + ' (your ' + ord(c.house) + ' house)' });
  for (const r of y.retro) { if (r.start >= y.start && r.start < y.end) key.push({ t: r.start, text: r.planet + ' turns retrograde' }); if (r.end >= y.start && r.end < y.end) key.push({ t: r.end, text: r.planet + ' turns direct' }); }
  for (const j of y.jreturns) key.push({ t: j.t, text: 'Jupiter returns to its natal position' });
  if (y.varsha) key.push({ t: y.varsha.t, text: 'Solar return: new Varshphal year (age ' + y.varsha.age + ')' });
  y.keyMonths = key.sort((a, b) => a.t - b.t);
  const watch = y.reasons.filter(r => !r.good).map(r => r.text);
  for (const r of y.retro) if (r.planet === 'Saturn' || r.planet === 'Jupiter') watch.push(r.planet + ' retrograde ' + fmt(Math.max(r.start, y.start)) + ' to ' + fmt(Math.min(r.end, y.end)) + ': review rather than rush ' + (r.planet === 'Saturn' ? 'commitments and structures' : 'plans for growth and spending'));
  if (dom && ['Saturn', 'Rahu', 'Ketu'].includes(dom.ad)) watch.push(dom.ad + ' sub-period: tradition advises patience with delays and careful paperwork');
  y.watch = [...new Set(watch)];
}
function fmt(ms) { return new Date(ms).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }); }

// Timeline SVG
function timelineSVG(ch, fc) {
  const W = 960, mL = 92, mR = 16, w = W - mL - mR, t0 = fc.start, t1 = fc.end;
  const x = t => mL + (Math.max(t0, Math.min(t1, t)) - t0) / (t1 - t0) * w;
  const H = 262;
  let s = '<svg class="ftl" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Ten-year timeline of dashas and major transits">';
  // year gridlines + labels
  for (let i = 0; i <= 10; i++) { const t = addYears(t0, i), xx = x(t); s += '<line x1="' + xx + '" y1="18" x2="' + xx + '" y2="' + (H - 22) + '" class="fg"/>'; if (i < 10) { const d = new Date(t); s += '<text x="' + (xx + 4) + '" y="13" class="fl">' + d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }) + '</text>'; } }
  // MD band
  const mds = fc.mdList.filter(d => d.end > t0 && d.start < t1);
  s += '<text x="4" y="43" class="fl">Mahadasha</text>';
  mds.forEach((d, k) => { const a = x(d.start), b = x(d.end); s += '<rect x="' + a + '" y="26" width="' + Math.max(0, b - a) + '" height="26" class="md' + (k % 2) + '"/>'; if (b - a > 34) s += '<text x="' + ((a + b) / 2) + '" y="43" class="ft" text-anchor="middle">' + d.lord + '</text>'; });
  // AD band
  s += '<text x="4" y="73" class="fl">Antardasha</text>';
  fc.ads.filter(a => a.end > t0 && a.start < t1).forEach((a, k) => { const p = x(a.start), q = x(a.end); s += '<rect x="' + p + '" y="58" width="' + Math.max(0, q - p) + '" height="22" class="ad' + (k % 2) + '"><title>' + a.md + '/' + a.ad + '</title></rect>'; if (q - p > 22) s += '<text x="' + ((p + q) / 2) + '" y="73" class="ft sm" text-anchor="middle">' + B.ABBR[a.ad] + '</text>'; });
  // Sade sati / dhaiya spans
  const rows = [['Sade Sati', 92], ['Saturn', 118], ['Jupiter', 144], ['Rahu / Ketu', 170], ['Jupiter return', 196]];
  rows.forEach(([n, yy]) => { s += '<text x="4" y="' + (yy + 12) + '" class="fl">' + n + '</text><line x1="' + mL + '" y1="' + (yy + 8) + '" x2="' + (W - mR) + '" y2="' + (yy + 8) + '" class="fg"/>'; });
  for (const c of fc.ss.cycles) for (const k of [1, 2, 3]) { const p = c.phases[k]; if (!p || p.end < t0 || p.start > t1) continue; const a = x(p.start), b = x(p.end); s += '<rect x="' + a + '" y="92" width="' + Math.max(1, b - a) + '" height="16" class="ss' + k + '"><title>Sade Sati ' + ['', 'rising', 'peak', 'setting'][k] + '</title></rect>'; if (b - a > 40) s += '<text x="' + ((a + b) / 2) + '" y="104" class="ft sm" text-anchor="middle">' + ['', 'Rising', 'Peak', 'Setting'][k] + '</text>'; }
  for (const d of fc.ss.dhaiya) { if (d.end < t0 || d.start > t1) continue; const a = x(d.start), b = x(d.end); s += '<rect x="' + a + '" y="92" width="' + Math.max(1, b - a) + '" height="16" class="dh"><title>' + d.kind + '</title></rect>'; if (b - a > 44) s += '<text x="' + ((a + b) / 2) + '" y="104" class="ft sm" text-anchor="middle">Dhaiya</text>'; }
  const mark = (t, yy, cls, label, title, li) => { if (t < t0 || t > t1) return ''; const xx = x(t); return '<g><title>' + title + '</title><path d="M' + xx + ' ' + (yy) + ' l6 8 l-6 8 l-6 -8 z" class="' + cls + '"/>' + (label ? '<text x="' + xx + '" y="' + (yy + (li ? 40 : 27)) + '" class="ft xs" text-anchor="middle">' + label + '</text>' : '') + '</g>'; };
  const stagger = arr => { let last = [-1e9, -1e9]; return arr.map(c => { if (c.t < t0 || c.t > t1) return 0; const xx = x(c.t); let li = 0; if (xx - last[0] < 24) li = (xx - last[1] < 24) ? -1 : 1; if (li >= 0) last[li] = xx; return li; }); };
  { const ls = stagger(fc.ing.Saturn); fc.ing.Saturn.forEach((c, i) => { s += mark(c.t, 110, 'msat', '', 'Saturn ' + (c.retro ? 'retrograde back into ' : 'enters ') + SIGNS[c.to], ls[i]); }); }
  { const ls = stagger(fc.ing.Jupiter); fc.ing.Jupiter.forEach((c, i) => { s += mark(c.t, 136, 'mjup', '', 'Jupiter ' + (c.retro ? 'retrograde back into ' : 'enters ') + SIGNS[c.to], ls[i]); }); }
  for (const c of fc.ing.Rahu) s += mark(c.t, 162, 'mrah', SIGNS[c.to].slice(0, 3), 'Rahu enters ' + SIGNS[c.to] + ', Ketu enters ' + SIGNS[(c.to + 6) % 12]);
  for (const j of fc.jret) s += mark(j.t, 188, 'mjr', '', 'Jupiter return');
  // today line
  s += '</svg>';
  return s;
}
G.BBForecast = { build, timelineSVG, addYears };
})(typeof window !== 'undefined' ? window : globalThis);
