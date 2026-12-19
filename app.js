/* BirthBook UI */
(function () {
'use strict';
const B = window.BB, T = window.BBT;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fd = ms => new Date(ms).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
const fy = ms => new Date(ms).toLocaleDateString('en-US', { year: 'numeric', month: 'short', timeZone: 'UTC' });
const S = B.SIGNS, ord = B.ordinal;
const GLYPH = { Sun: '\u2609', Moon: '\u263D', Mercury: '\u263F', Venus: '\u2640', Mars: '\u2642', Jupiter: '\u2643', Saturn: '\u2644', Uranus: '\u2645', Neptune: '\u2646', Pluto: '\u2647', 'North Node': '\u260A' };
const ZG = ['\u2648','\u2649','\u264A','\u264B','\u264C','\u264D','\u264E','\u264F','\u2650','\u2651','\u2652','\u2653'].map(g => g + '\uFE0E');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const NOW = Date.now();
let state = { step: 1, place: null, style: localStorage.getItem('bb_style') || 'north', input: null, chart: null };

/* ---------- Form ---------- */
function showStep(n) {
  state.step = n;
  $$('.step').forEach(s => s.classList.toggle('active', +s.dataset.step === n));
  $$('.dots span').forEach((d, i) => d.classList.toggle('on', i < n));
  const f = $('.step.active input'); if (f && window.innerWidth > 700) setTimeout(() => f.focus(), 50);
}
function err(msg) { const e = $('#formErr'); e.textContent = msg || ''; e.hidden = !msg; }
function validStep(n) {
  if (n === 1 && !$('#name').value.trim()) return 'Please enter a name.';
  if (n === 2) { if (!$('#dob').value) return 'Please enter a date of birth.'; if (!$('#tob').value) return 'Please enter the birth time (as exact as you can).'; }
  if (n === 3 && !state.place) return 'Choose a birth place from the list.';
  return '';
}
function parseOffset(str) { const m = String(str).trim().match(/^([+-])?(\d{1,2})(?::?(\d{2}))?$/); if (!m) return null; const v = (+m[2]) * 60 + (+(m[3] || 0)); return m[1] === '-' ? -v : v; }
function fmtOff(min) { const s = min < 0 ? '-' : '+', a = Math.abs(min), h = Math.floor(a / 60), m = Math.round(a - h * 60); return 'UTC' + s + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); }
function resolveTime() {
  const [y, m, d] = $('#dob').value.split('-').map(Number), [hh, mi] = $('#tob').value.split(':').map(Number);
  const p = state.place; if (!p || !y) return null;
  let utcMs, offsetMin, how;
  const ov = parseOffset($('#offset').value);
  if ($('#lmt').checked) { offsetMin = p.lon * 4; utcMs = Date.UTC(y, m - 1, d, hh, mi) - offsetMin * 60000; how = 'Local mean time (longitude ' + p.lon.toFixed(2) + '\u00b0)'; }
  else if ($('#offset').value.trim() && ov !== null) { offsetMin = ov; utcMs = Date.UTC(y, m - 1, d, hh, mi) - ov * 60000; how = 'Manual offset'; }
  else { const r = B.localToUtc(p.tz, y, m, d, hh, mi); utcMs = r.utcMs; offsetMin = r.offsetMin; how = p.tz + ' (historical rules for that date)'; }
  return { y, m, d, hh, mi, utcMs, offsetMin, how, lat: p.lat, lon: p.lon, tz: p.tz, place: p.label };
}
function updateTzNote() {
  const n = $('#tzNote'); const r = state.place && $('#dob').value && $('#tob').value ? resolveTime() : null;
  if (!state.place) { n.textContent = ''; return; }
  n.innerHTML = '<b>' + esc(state.place.label) + '</b> \u00b7 ' + state.place.lat.toFixed(4) + '\u00b0, ' + state.place.lon.toFixed(4) + '\u00b0' + (r ? '<br>' + esc(r.how) + ': <b>' + fmtOff(r.offsetMin) + '</b>' : '');
}
let acTimer = null, acItems = [], acIdx = -1;
function acRender() {
  const l = $('#acList');
  l.innerHTML = acItems.map((r, i) => '<li role="option" data-i="' + i + '" class="' + (i === acIdx ? 'hi' : '') + '"><span>' + esc(r.name) + '</span><small>' + esc([r.admin1, r.country].filter(Boolean).join(', ')) + '</small></li>').join('');
  l.hidden = !acItems.length;
}
function acPick(i) {
  const r = acItems[i]; if (!r) return;
  state.place = { label: [r.name, r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude, tz: r.timezone };
  $('#place').value = state.place.label; acItems = []; acRender(); updateTzNote(); err('');
}
async function acSearch(q) {
  if (q.length < 2) { acItems = []; acRender(); return; }
  try {
    const res = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=8&language=en&format=json&name=' + encodeURIComponent(q));
    const j = await res.json(); acItems = (j.results || []).filter(r => r.timezone); acIdx = acItems.length ? 0 : -1; acRender();
  } catch (e) { acItems = []; acRender(); err('Place lookup is offline. Try again in a moment.'); }
}
function initForm() {
  $('#place').addEventListener('input', e => { state.place = null; updateTzNote(); clearTimeout(acTimer); acTimer = setTimeout(() => acSearch(e.target.value.trim()), 220); });
  $('#place').addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { acIdx = Math.min(acItems.length - 1, acIdx + 1); acRender(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { acIdx = Math.max(0, acIdx - 1); acRender(); e.preventDefault(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (acItems.length) acPick(acIdx); else next(); }
  });
  $('#acList').addEventListener('mousedown', e => { const li = e.target.closest('li'); if (li) { e.preventDefault(); acPick(+li.dataset.i); } });
  ['#dob', '#tob', '#offset', '#lmt'].forEach(s => $(s).addEventListener('input', updateTzNote));
  $$('[data-next]').forEach(b => b.addEventListener('click', next));
  $$('[data-back]').forEach(b => b.addEventListener('click', () => { err(''); showStep(state.step - 1); }));
  $('#name').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); next(); } });
  $('#tob').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); next(); } });
  $('#birthForm').addEventListener('submit', e => { e.preventDefault(); next(); });
  $('#sampleBtn').addEventListener('click', () => {
    const g = new URLSearchParams(location.search).get('sample') === 'gandhi';
    if (g) { $('#name').value = 'Mohandas K. Gandhi'; $('#dob').value = '1869-10-02'; $('#tob').value = '07:12'; state.place = { label: 'Porbandar, Gujarat, India', lat: 21.6417, lon: 69.6293, tz: 'Asia/Kolkata' }; $('#lmt').checked = true; }
    else { $('#name').value = 'Aria Sample'; $('#dob').value = '1990-10-18'; $('#tob').value = '07:10'; state.place = { label: 'New Delhi, Delhi, India', lat: 28.6139, lon: 77.209, tz: 'Asia/Kolkata' }; $('#lmt').checked = false; }
    $('#place').value = state.place.label; $('#offset').value = '';
    generate();
  });
}
function next() {
  const e = validStep(state.step); if (e) { err(e); return; } err('');
  if (state.step < 3) showStep(state.step + 1); else generate();
}
function generate() {
  const input = resolveTime(); if (!input) { err('Please complete all steps.'); return; }
  input.name = $('#name').value.trim();
  sessionStorage.setItem('bb_input', JSON.stringify({ input, place: state.place }));
  const ov = $('#loader'); ov.hidden = false; document.body.classList.add('loading');
  const msgs = ['Locating the rising sign', 'Placing nine grahas', 'Dividing the Navamsa', 'Unrolling 120 years of dasha', 'Binding your book'];
  let k = 0; $('#loadMsg').textContent = msgs[0];
  const iv = setInterval(() => { k = (k + 1) % msgs.length; $('#loadMsg').textContent = msgs[k]; }, 420);
  const t0 = performance.now();
  setTimeout(() => {
    let html;
    try { build(input); html = true; } catch (e) { console.error(e); err('Something went wrong while calculating: ' + e.message); }
    const wait = Math.max(0, (reduced ? 250 : 1900) - (performance.now() - t0));
    setTimeout(() => { clearInterval(iv); ov.hidden = true; document.body.classList.remove('loading'); if (html) openBook(); }, wait);
  }, 60);
}

/* ---------- Chart SVGs ---------- */
const NI = { poly: { 1: '200,0 300,100 200,200 100,100', 2: '0,0 200,0 100,100', 3: '0,0 100,100 0,200', 4: '0,200 100,100 200,200 100,300', 5: '0,200 100,300 0,400', 6: '0,400 100,300 200,400', 7: '200,400 100,300 200,200 300,300', 8: '200,400 300,300 400,400', 9: '400,400 300,300 400,200', 10: '400,200 300,300 200,200 300,100', 11: '400,200 300,100 400,0', 12: '400,0 300,100 200,0' },
  c: { 1: [200, 92], 2: [100, 36], 3: [36, 100], 4: [100, 192], 5: [36, 300], 6: [100, 362], 7: [200, 292], 8: [300, 362], 9: [364, 300], 10: [300, 192], 11: [364, 100], 12: [300, 36] },
  n: { 1: [200, 178], 2: [100, 84], 3: [84, 104], 4: [178, 204], 5: [84, 304], 6: [100, 326], 7: [200, 236], 8: [300, 326], 9: [316, 304], 10: [222, 204], 11: [316, 104], 12: [300, 84] } };
const SI_POS = [[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]];
function itemsText(items) { return items.map(it => '<tspan class="' + (it.cls || '') + '">' + esc(it.t) + '</tspan>'); }
function stackText(x, y, items, per, lh) {
  const rows = []; for (let i = 0; i < items.length; i += per) rows.push(items.slice(i, i + per));
  const y0 = y - (rows.length - 1) * lh / 2;
  return rows.map((r, i) => '<text x="' + x + '" y="' + (y0 + i * lh) + '" class="pl" text-anchor="middle" dominant-baseline="middle">' + itemsText(r).join(' ') + '</text>').join('');
}
function chartSVG(lagnaSign, items, title, style, ascSign) {
  style = style || state.style; if (ascSign == null) ascSign = lagnaSign;
  let s = '<svg class="chart" viewBox="-4 -4 408 408" role="img" aria-label="' + esc(title) + '">';
  if (style === 'north') {
    s += '<rect x="0" y="0" width="400" height="400" class="frame"/><path d="M0 0L400 400M400 0L0 400M200 0L400 200L200 400L0 200Z" class="ln"/>';
    for (let h = 1; h <= 12; h++) {
      const sign = (lagnaSign + h - 1) % 12, n = NI.n[h], c = NI.c[h];
      const its = items.filter(i => i.sign === sign);
      if (sign === ascSign) its.unshift({ t: 'Asc', cls: 'asc' });
      s += '<text x="' + n[0] + '" y="' + n[1] + '" class="sn" text-anchor="middle" dominant-baseline="middle">' + (sign + 1) + '</text>';
      s += stackText(c[0], c[1], its, [1, 4, 7, 10].includes(h) ? 3 : 2, 17);
    }
  } else {
    s += '<rect x="0" y="0" width="400" height="400" class="frame"/>';
    for (let i = 0; i <= 4; i++) { s += '<path class="ln" d="M' + (i * 100) + ' ' + (i === 2 ? '0L200 100M200 300L200 400' : '0L' + (i * 100) + ' 400') + '"/>'; s += '<path class="ln" d="M' + (i === 2 ? '0 200L100 200M300 200L400 200' : '0 ' + (i * 100) + 'L400 ' + (i * 100)) + '"/>'; }
    for (let sign = 0; sign < 12; sign++) {
      const [cx, cy] = SI_POS[(sign + 1) % 12 === 0 ? 11 : sign] ? SI_POS[sign] : [0, 0];
      const x = [1, 2, 3, 3, 3, 3, 2, 1, 0, 0, 0, 0][sign] * 100, y = [0, 0, 0, 1, 2, 3, 3, 3, 3, 2, 1, 0][sign] * 100;
      const its = items.filter(i => i.sign === sign);
      if (sign === ascSign) its.unshift({ t: 'Asc', cls: 'asc' }); if (sign === lagnaSign) { s += '<path class="lagmark" d="M' + x + ' ' + (y + 22) + 'L' + (x + 22) + ' ' + y + '"/>'; }
      s += '<text x="' + (x + 94) + '" y="' + (y + 14) + '" class="sn" text-anchor="end">' + S[sign].slice(0, 3) + '</text>';
      s += stackText(x + 50, y + 56, its, 2, 16);
    }
    s += '<text x="200" y="196" class="ct" text-anchor="middle">' + esc(title) + '</text>';
  }
  return s + '</svg>';
}
function d1Items(ch, withDeg) { return B.GRAHAS.map(n => { const p = ch.planets[n]; return { t: p.abbr + (p.retro && n !== 'Rahu' && n !== 'Ketu' ? '\u211e' : '') + (withDeg ? ' ' + Math.floor(p.deg) + '\u00b0' : ''), sign: p.sign, cls: n === 'Rahu' || n === 'Ketu' ? 'node' : '' }; }); }
function vargaItems(ch, n) { return B.GRAHAS.map(g => ({ t: ch.planets[g].abbr + (ch.planets[g].retro && g !== 'Rahu' && g !== 'Ketu' ? '℞' : ''), sign: B.varga(ch.planets[g].lon, n), cls: g === 'Rahu' || g === 'Ketu' ? 'node' : '' })); }
function chartBlock(ch, lagna, items, title, sub, big, ascSign) { return '<figure class="chartbox' + (big ? ' big' : '') + '" data-chart>' + chartSVG(lagna, items, title, null, ascSign) + '<figcaption><b>' + esc(title) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</figcaption></figure>'; }

function wheelSVG(ch) {
  const cx = 220, cy = 220, R = 210, asc = ch.ascTrop;
  const pt = (L, r) => { const a = (180 + (L - asc)) * Math.PI / 180; return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; };
  let s = '<svg class="wheel" viewBox="0 0 440 440" role="img" aria-label="Western natal wheel">';
  s += '<circle cx="220" cy="220" r="' + R + '" class="frame"/><circle cx="220" cy="220" r="178" class="ln"/><circle cx="220" cy="220" r="112" class="ln"/>';
  for (let i = 0; i < 12; i++) { const [x1, y1] = pt(i * 30, 178), [x2, y2] = pt(i * 30, R); s += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" class="ln"/>'; const [gx, gy] = pt(i * 30 + 15, 194); s += '<text x="' + gx + '" y="' + gy + '" class="zg" text-anchor="middle" dominant-baseline="central">' + ZG[i] + '</text>'; }
  ch.cusps.forEach((c, i) => { const [x1, y1] = pt(c, 40), [x2, y2] = pt(c, 178); s += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" class="' + ([0, 3, 6, 9].includes(i) ? 'axis' : 'cusp') + '"/>'; const [hx, hy] = pt(c + 6, 50); s += '<text x="' + hx + '" y="' + hy + '" class="hn" text-anchor="middle" dominant-baseline="central">' + (i + 1) + '</text>'; });
  const [ax, ay] = pt(asc, 222); s += '<text x="' + (ax - 2) + '" y="' + ay + '" class="axl" text-anchor="end" dominant-baseline="central">AC</text>';
  const [mx, my] = pt(ch.mcTrop, 224); s += '<text x="' + mx + '" y="' + (my - 4) + '" class="axl" text-anchor="middle">MC</text>';
  const pl = Object.values(ch.west).filter(p => p.name !== 'North Node').map(p => ({ ...p, d: p.lon })).sort((a, b) => a.lon - b.lon);
  for (let k = 0; k < 4; k++) for (let i = 0; i < pl.length; i++) { const a = pl[i], b = pl[(i + 1) % pl.length]; const gap = B.norm(b.d - a.d); if (gap < 8) { a.d -= (8 - gap) / 2; b.d += (8 - gap) / 2; } }
  const asps = B.westAspects(ch).filter(a => GLYPH[a.a] && GLYPH[a.b] && a.type !== 'Conjunction');
  for (const a of asps) { const pa = ch.west[a.a], pb = ch.west[a.b]; const [x1, y1] = pt(pa.lon, 108), [x2, y2] = pt(pb.lon, 108); s += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" class="asp ' + (a.type === 'Square' || a.type === 'Opposition' ? 'hard' : 'soft') + '"/>'; }
  for (const p of pl) { const [x, y] = pt(p.d, 150), [tx, ty] = pt(p.lon, 178), [tx2, ty2] = pt(p.lon, 170); s += '<line x1="' + tx + '" y1="' + ty + '" x2="' + tx2 + '" y2="' + ty2 + '" class="tick"/><text x="' + x + '" y="' + y + '" class="pg" text-anchor="middle" dominant-baseline="central">' + GLYPH[p.name] + '\uFE0E</text>'; const [dx, dy] = pt(p.d, 128); s += '<text x="' + dx + '" y="' + dy + '" class="pd" text-anchor="middle" dominant-baseline="central">' + Math.floor(p.deg) + '\u00b0</text>'; }
  return s + '</svg>';
}

/* ---------- Book ---------- */
const chapters = [];
function chapter(id, num, title, kicker, body, attrs) { num = chapters.length + 1; chapters.push({ id, num, title }); return '<section class="chapter" id="' + id + '"' + (attrs || '') + '><header class="ch-head"><span class="ch-num">' + (num ? 'Chapter ' + num : '') + '</span><h2>' + esc(title) + '</h2>' + (kicker ? '<p class="kicker">' + kicker + '</p>' : '') + '</header>' + body + '</section>'; }
const tag = (txt, kind) => '<span class="tag ' + (kind || '') + '">' + esc(txt) + '</span>';
const verdictTag = v => tag(v, v === 'Yes' ? 'warn' : v === 'Partial' ? 'mid' : 'ok');
const tmplNote = '<p class="tmpl">Template text: written in advance and selected by your chart factors. It is not generated live by AI.</p>';
const tradNote = '<p class="tmpl">Traditional guidance from Vedic practice, offered for reflection. It is not a guarantee of results and not medical, financial or legal advice.</p>';
function table(head, rows, cls) { return '<div class="tw"><table class="' + (cls || '') + '"><thead><tr>' + head.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr' + (r.cls ? ' class="' + r.cls + '"' : '') + '>' + (r.cells || r).map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>'; }
function housesRuled(ch, n) { return [1,2,3,4,5,6,7,8,9,10,11,12].filter(h => B.lordOfHouse(ch, h) === n); }
function lordReading(ch, lord) {
  const p = ch.planets[lord], hs = housesRuled(ch, lord);
  return lord + ' governs ' + T.PLANET[lord].t + '. ' + (hs.length ? 'In your chart it rules the ' + hs.map(ord).join(' and ') + ' house' + (hs.length > 1 ? 's' : '') + ' (' + hs.map(h => T.HOUSE[h - 1].split(',')[0]).join('; ') + ') and ' : 'In your chart it ') + 'sits in the ' + ord(p.house) + ', so this period ' + T.HOUSE_GOOD(p.house) + ' ' + T.HOUSE[p.house - 1] + '. ' + (p.dignity.score >= 3 ? 'Its strong dignity (' + p.dignity.label.toLowerCase() + ') favours clear, constructive results.' : p.dignity.score <= -2 ? 'Its weak dignity (' + p.dignity.label.toLowerCase() + ') asks for patience and remedial effort.' : '');
}

function build(inp) {
  chapters.length = 0;
  const ch = B.computeChart({ utcMs: inp.utcMs, lat: inp.lat, lon: inp.lon, y: inp.y, m: inp.m, d: inp.d, offsetMin: inp.offsetMin });
  state.chart = ch; state.input = inp;
  const P = ch.planets, L = ch.lagna, moon = P.Moon, sun = P.Sun, lagLord = B.SIGN_LORD[L];
  const birthStr = new Date(Date.UTC(inp.y, inp.m - 1, inp.d)).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }) + ' \u00b7 ' + String(inp.hh).padStart(2, '0') + ':' + String(inp.mi).padStart(2, '0');
  const cd = B.currentDasha(ch.dasha, NOW);
  const bh = B.bhavas(ch), yg = B.yogas(ch), mg = B.manglik(ch), ks = B.kaalSarp(ch), pt = B.pitra(ch), ss = B.sadeSati(ch), num = B.numerology(inp.name, inp.y, inp.m, inp.d);
  let h = '';
  // Cover
  h += '<section class="chapter cover" id="cover"><div class="cover-mark">' + markSVG(64) + '</div><p class="eyebrow">A Vedic birth book for</p><h1>' + esc(inp.name) + '</h1><p class="cover-meta">' + esc(birthStr) + ' (' + fmtOff(inp.offsetMin) + ')<br>' + esc(inp.place) + ' \u00b7 ' + inp.lat.toFixed(4) + '\u00b0, ' + inp.lon.toFixed(4) + '\u00b0</p><div class="big3"><div><small>Lagna</small><b>' + S[L] + '</b><span>' + B.SIGNS_SKT[L] + ' ' + B.dms(ch.lagnaDeg) + '</span></div><div><small>Moon</small><b>' + S[moon.sign] + '</b><span>' + moon.nak.name + ' ' + moon.nak.pada + '</span></div><div><small>Sun</small><b>' + S[sun.sign] + '</b><span>' + B.dms(sun.deg) + '</span></div></div><p class="cover-foot">Sidereal zodiac \u00b7 Lahiri ayanamsa ' + B.dms(ch.ayanamsa) + ' \u00b7 Whole-sign houses \u00b7 Mean nodes</p></section>';
  // Panchang
  const pc = ch.panchang, lk = T.REMEDY[lagLord];
  h += chapter('panchang', 1, 'The sky at your birth', 'Panchang, Avakahada and lucky factors', '<div class="grid2"><div class="card"><h3>Panchang</h3>' + kv([['Tithi', pc.tithi], ['Vara', pc.vara + (pc.sunrise ? ' <small>(sunrise ' + timeLocal(pc.sunrise, inp.offsetMin) + ')</small>' : '')], ['Nakshatra', pc.nakshatra], ['Yoga', pc.yoga], ['Karana', pc.karana]]) + '</div><div class="card"><h3>Avakahada</h3>' + kv([['Varna', pc.varna], ['Gana', pc.gana], ['Yoni', pc.yoni], ['Nadi', pc.nadi], ['Vashya', pc.vashya], ['Nakshatra lord', moon.nak.lord], ['Rashi lord', B.SIGN_LORD[moon.sign]]]) + '</div></div><div class="card"><h3>Lucky factors <small>from your lagna lord, ' + lagLord + '</small></h3>' + kv([['Colours', lk.col], ['Number', lk.num], ['Day', lk.day], ['Gemstone', lk.g + ' <small>(traditional; consult before wearing)</small>']]) + '</div><p class="note">The Vedic day (vara) runs from sunrise to sunrise, so a birth before sunrise counts as the previous weekday.</p>');
  // D1
  h += chapter('rashi', 2, 'Lagna and Rashi chart', 'Your D1 chart, with the Moon chart beside it', '<div class="charts2">' + chartBlock(ch, L, d1Items(ch, true), 'Rashi \u00b7 D1', 'Lagna ' + S[L] + ' ' + B.dms(ch.lagnaDeg), true) + chartBlock(ch, moon.sign, d1Items(ch, false), 'Chandra \u00b7 Moon chart', 'Houses counted from the Moon in ' + S[moon.sign], false, L) + '</div><p class="lead">Your rising sign is <b>' + S[L] + '</b> (' + B.SIGNS_SKT[L] + ') at ' + B.dms(ch.lagnaDeg) + ', in ' + ch.ascNak.name + ' nakshatra pada ' + ch.ascNak.pada + '. Its lord ' + lagLord + ' sits in the ' + ord(P[lagLord].house) + ' house in ' + S[P[lagLord].sign] + '.</p><p class="note">Signs are numbered 1 (Aries) to 12 (Pisces). \u211e marks a retrograde planet. Toggle North or South Indian style in the toolbar.</p>');
  // Planet table
  h += chapter('planets-table', 3, 'Planetary positions', 'Sidereal longitudes at birth', table(['Graha', 'Sign', 'House', 'Degree', 'Nakshatra', 'Pada', 'Nak. lord', 'Dignity', 'Motion'], B.GRAHAS.map(n => { const p = P[n]; return ['<b>' + n + '</b>', S[p.sign], p.house, B.dms(p.deg), p.nak.name, p.nak.pada, p.nak.lord, p.dignity.label, (n === 'Rahu' || n === 'Ketu') ? 'Always retrograde (mean node)' : (p.retro ? tag('Retrograde', 'mid') : 'Direct') + (p.combust ? ' ' + tag('Combust', 'warn') : '')]; }).concat([['<b>Lagna</b>', S[L], 1, B.dms(ch.lagnaDeg), ch.ascNak.name, ch.ascNak.pada, ch.ascNak.lord, '\u2014', '\u2014']])) + '<p class="note">Positions from the astronomy-engine ephemeris, true (apparent) positions minus nutation and Lahiri ayanamsa (' + B.dms(ch.ayanamsa) + '). Rahu and Ketu use the mean node.</p>');
  // Moon/Sun/Nakshatra
  const nk = T.NAK[moon.nak.index];
  h += chapter('moon-sun', 4, 'Moon, Sun and birth star', '', '<div class="grid3"><div class="card"><small class="lbl">Moon sign</small><h3>' + S[moon.sign] + '</h3><p>' + T.MOON[moon.sign] + '</p></div><div class="card"><small class="lbl">Sun sign (sidereal)</small><h3>' + S[sun.sign] + '</h3><p>Your Sun in ' + S[sun.sign] + ' gives a ' + T.SIGNQ[sun.sign] + ' core identity, expressed through the ' + ord(sun.house) + ' house: ' + T.HOUSE[sun.house - 1] + '.</p></div><div class="card"><small class="lbl">Janma nakshatra</small><h3>' + moon.nak.name + ' \u00b7 pada ' + moon.nak.pada + '</h3><p>Deity: ' + nk[0] + '. Symbol: ' + nk[1] + '. Themes: ' + nk[2] + '. Ruled by ' + moon.nak.lord + ', which also starts your Vimshottari dasha sequence.</p></div></div>' + tmplNote);
  // Divisional charts
  h += chapter('vargas', 5, 'Divisional charts', 'Shodasavarga highlights: each chart zooms into one area of life', '<div class="featured">' + chartBlock(ch, B.varga(ch.ascSid, 9), vargaItems(ch, 9), 'Navamsa \u00b7 D9', 'Marriage, dharma, inner strength', true) + '<div class="card"><h3>Reading the Navamsa</h3><p>Your Navamsa lagna is <b>' + S[B.varga(ch.ascSid, 9)] + '</b>. ' + B.GRAHAS.slice(0, 7).filter(n => B.varga(P[n].lon, 9) === P[n].sign).map(n => n).join(', ').replace(/^(.+)$/, 'Vargottama planets (same sign in D1 and D9): $1, which are considered strengthened. ') + 'Venus sits in ' + S[B.varga(P.Venus.lon, 9)] + ' and Jupiter in ' + S[B.varga(P.Jupiter.lon, 9)] + ' in the D9, key indicators for partnership.</p></div></div><div class="vgrid">' + B.VARGAS.filter(v => v.n !== 1 && v.n !== 9).map(v => chartBlock(ch, B.varga(ch.ascSid, v.n), vargaItems(ch, v.n), v.name, v.area)).join('') + '</div>' + (true ? '<p class="note">D60 changes every 30 arc-minutes of the ascendant (about 2 minutes of clock time), so it is only reliable with a precisely recorded birth time.</p>' : ''));
  // Life readings (rule library in lifedata.js / life.js)
  const LR = window.BBLife.build(ch);
  const lifeNote = '<p class="tmpl">Traditional astrological interpretation, assembled from a rule library keyed to your chart. It is template text, not live AI, and not a medical, legal or predictive guarantee.</p>';
  h += chapter('personality', 0, 'What your chart says about you', 'The ' + LR.summary.length + ' most distinctive signatures in your chart', '<ol class="summary">' + LR.summary.map(t => '<li>' + esc(t) + '</li>').join('') + '</ol>' + lifeNote, ' data-life');
  LR.chapters.forEach(c => { h += chapter(c.id, 0, c.title, c.kicker, c.sections.map(sec => '<div class="card life"><h3>' + esc(sec.h) + '</h3>' + sec.paras.map(p => '<p>' + esc(p.t) + '</p>' + (p.why ? '<p class="why"><span>Why</span>' + esc(p.why) + '</p>' : '')).join('') + '</div>').join('') + lifeNote, ' data-life'); });
  // Houses
  h += chapter('houses', 7, 'The twelve bhavas', 'House by house: lord, occupants and aspects', '<div class="hgrid">' + bh.map(b => '<article class="card house"><div class="hhead"><span class="hno">' + b.house + '</span><div><h3>' + T.HOUSE_NAME[b.house - 1] + ' bhava</h3><small>' + S[b.sign] + ' \u00b7 SAV ' + b.sav + ' bindus</small></div></div>' + kv([['Lord', b.lord + ' in the ' + ord(b.lordHouse) + ' (' + S[P[b.lord].sign] + ')'], ['Occupants', b.occupants.join(', ') || 'None'], ['Aspected by', b.aspectedBy.join(', ') || 'None']]) + '<p>' + houseReading(ch, b) + '</p></article>').join('') + '</div><p class="note">Aspects use classical graha drishti from the seven visible planets (all aspect the 7th; Mars 4th/8th, Jupiter 5th/9th, Saturn 3rd/10th).</p>' + tmplNote);
  // Planet by planet
  h += chapter('grahas', 8, 'Planet by planet', 'Dignity, combustion, motion, house and sign', '<div class="hgrid">' + B.GRAHAS.map(n => { const p = P[n]; const asp = B.aspectedSigns(ch, n).map(s => B.relFrom(L, s)); return '<article class="card"><h3>' + n + ' <small>' + S[p.sign] + ' ' + B.dms(p.deg) + '</small></h3><div class="tags">' + tag(p.dignity.label, p.dignity.score >= 3 ? 'ok' : p.dignity.score <= -2 ? 'warn' : '') + (p.retro && n !== 'Rahu' && n !== 'Ketu' ? tag('Retrograde', 'mid') : '') + (p.combust ? tag('Combust (' + p.sunSep.toFixed(1) + '\u00b0 from Sun)', 'warn') : '') + tag(p.nak.name + ' ' + p.nak.pada) + '</div><p>' + n + ' signifies ' + T.PLANET[n].t + '. Placed in ' + S[p.sign] + ', it acts in a ' + T.SIGNQ[p.sign] + ' way; in the ' + ord(p.house) + ' house it ' + T.HOUSE_GOOD(p.house) + ' ' + T.HOUSE[p.house - 1] + '. ' + (p.retro && n !== 'Rahu' && n !== 'Ketu' ? 'Retrograde motion turns its energy inward and asks you to revisit its themes. ' : '') + (p.combust ? 'Being close to the Sun, its independent voice is muted; it works best in service of your larger purpose. ' : '') + 'It aspects houses ' + asp.join(', ') + '.</p></article>'; }).join('') + '</div>' + tmplNote);
  // Yogas
  const yp = yg.filter(y => y.present), yn = yg.filter(y => !y.present);
  h += chapter('yogas', 9, 'Yogas in your chart', yp.length + ' of ' + yg.length + ' checked combinations are present', '<div class="hgrid">' + yp.map(y => '<article class="card"><h3>' + esc(y.name) + '</h3><div class="tags">' + tag(y.type, y.type === 'Caution' ? 'warn' : 'ok') + tag('Present', y.type === 'Caution' ? 'warn' : 'ok') + '</div><p>' + esc(y.why) + '</p></article>').join('') + '</div><details class="card"><summary>Combinations checked but not formed (' + yn.length + ')</summary><ul class="clean">' + yn.map(y => '<li><b>' + esc(y.name) + '</b>: ' + esc(y.why) + '</li>').join('') + '</ul></details>');
  // Doshas
  h += chapter('manglik', 10, 'Manglik (Kuja) dosha', 'Mars in the 1st, 2nd, 4th, 7th, 8th or 12th from Lagna, Moon or Venus', doshaHead(mg.verdict, mg.severity, mg.verdict === 'No' ? 'Mars does not fall in a Manglik house from any reference.' : 'Mars is in a Manglik house from ' + mg.refs.filter(r => r.dosha).map(r => r.ref).join(', ') + '.') + table(['Reference', 'Mars counted from it', 'Manglik?'], mg.refs.map(r => [r.ref + ' (' + S[r.ref === 'Lagna' ? L : P[r.ref].sign] + ')', ord(r.house) + ' house', r.dosha ? tag('Yes', 'warn') : tag('No', 'ok')])) + '<div class="card"><h3>Cancellation rules checked</h3><ul class="checks">' + mg.cancel.map(c => '<li class="' + (c.ok ? 'yes' : 'no') + '">' + esc(c.text) + '</li>').join('') + '<li class="info">If both partners are Manglik, the dosha is traditionally considered mutually cancelled in marriage matching.</li><li class="info">Many traditions hold that the effects of Manglik dosha ease after age 28.</li></ul></div><div class="card"><h3>How it may show up</h3><p>' + (mg.verdict === 'No' ? 'With no Manglik placement, Mars expresses through its house and sign without this specific marital caution.' : 'Mars brings heat to ' + T.HOUSE[mg.refs[0].house - 1] + '. In relationships this can show as directness, impatience or a need for an energetic, independent partner. Channelled well, it gives drive, protectiveness and courage.') + '</p></div>' + remedyCard('Mitigation (traditional)', [['Puja', 'Mangal Dosha Nivaran or Mangal Shanti puja; Kumbh Vivah or Arka Vivah before marriage in some traditions'], ['Mantra', T.REMEDY.Mars.m + ' (108 times on Tuesdays); Hanuman Chalisa'], ['Fasting', 'Tuesdays (Mangalvar vrat)'], ['Gemstone', 'Red coral only if Mars is a functional benefic for ' + S[L] + ' lagna' + ([0, 3, 4, 7, 8, 11].includes(L) ? ' (it is)' : ' (it is not, so usually avoided)') + '; consult before wearing'], ['Charity', T.REMEDY.Mars.c + ' on Tuesdays'], ['Temples', 'Mangalnath (Ujjain), Hanuman temples, Vaitheeswaran Koil'], ['Marriage matching', 'Match with a partner who also has Kuja dosha, check Ashtakoota Kuja points, and weigh cancellations above before deciding']]));
  h += chapter('kaalsarp', 11, 'Kaal Sarp dosha', 'All seven planets hemmed between Rahu and Ketu', doshaHead(ks.verdict, ks.verdict === 'Yes' ? 'High' : ks.verdict === 'Partial' ? 'Low' : 'None', ks.verdict === 'No' ? 'Planets fall on both sides of the Rahu\u2013Ketu axis.' : ks.kind + (ks.outside.length ? ': only ' + ks.outside.join(', ') + ' falls outside the axis.' : '.')) + table(['Factor', 'Value'], [['Rahu', S[P.Rahu.sign] + ', ' + ord(P.Rahu.house) + ' house'], ['Ketu', S[P.Ketu.sign] + ', ' + ord(P.Ketu.house) + ' house'], ['Rahu \u2192 Ketu side', ks.arcA.join(', ') || 'None'], ['Ketu \u2192 Rahu side', ks.arcB.join(', ') || 'None'], ['Named type (by Rahu\u2019s house)', ks.verdict === 'No' ? '\u2014 (would be ' + ks.type + ')' : '<b>' + ks.type + '</b>'], ['Planets conjunct a node', ks.nodeConj.join(', ') || 'None']]) + '<div class="card"><h3>How it may show up</h3><p>' + (ks.verdict === 'No' ? 'Not applicable. For reference, Rahu in your ' + ord(ks.rahuHouse) + ' house highlights ' + T.KS_LIFE[ks.type] + '.' : 'The ' + ks.type + ' pattern traditionally relates to ' + T.KS_LIFE[ks.type] + '. Effects are said to be strongest during Rahu and Ketu periods and to ease after the mid-30s.') + '</p></div>' + remedyCard('Mitigation (traditional)', [['Puja', 'Kaal Sarp Dosh Nivaran puja (Trimbakeshwar, Ujjain or Srikalahasti)'], ['Mantra', 'Maha Mrityunjaya mantra; ' + T.REMEDY.Rahu.m], ['Fasting', 'Mondays for Shiva; Naag Panchami worship'], ['Gemstone', 'Generally avoided for this dosha; hessonite only on specific advice'], ['Charity', T.REMEDY.Rahu.c], ['Temples', 'Trimbakeshwar (Nashik), Srikalahasti, Mahakaleshwar (Ujjain)']]));
  h += chapter('pitra', 12, 'Pitra dosha', 'Ancestral affliction to the Sun and the 9th house', doshaHead(pt.verdict, pt.severity, pt.factors.filter(f => f.ok).length + ' of ' + pt.factors.length + ' indicators present.') + '<div class="card"><ul class="checks">' + pt.factors.map(f => '<li class="' + (f.ok ? 'yes' : 'no') + '">' + esc(f.text) + '</li>').join('') + '</ul></div>' + remedyCard('Mitigation (traditional)', [['Ritual', 'Shraddha and tarpan during Pitru Paksha; Narayan Nagbali at Trimbakeshwar or pind daan at Gaya'], ['Mantra', T.REMEDY.Sun.m + '; Gayatri mantra'], ['Fasting', 'Amavasya (new moon) days'], ['Charity', 'Feed cows, crows and those in need; support elders'], ['Temples', 'Gaya, Trimbakeshwar, Pushkar']]));
  // Sade Sati
  const nowSS = ss.cycles.find(c => NOW >= c.start && NOW < c.end); const nowPh = nowSS && [1, 2, 3].find(k => nowSS.phases[k] && NOW >= nowSS.phases[k].start && NOW < nowSS.phases[k].end);
  const PHN = { 1: 'Rising (12th from Moon)', 2: 'Peak (over the Moon)', 3: 'Setting (2nd from Moon)' };
  h += chapter('sadesati', 13, 'Sade Sati', 'Saturn\u2019s 7\u00bd-year transit around your Moon in ' + S[moon.sign], doshaHead(nowSS ? 'Yes' : 'No', nowSS ? (nowPh === 2 ? 'High' : 'Low') : 'None', nowSS ? 'You are in Sade Sati now' + (nowPh ? ', ' + PHN[nowPh].toLowerCase() + ' phase' : '') + ' (' + fd(nowSS.start) + ' to ' + fd(nowSS.end) + ').' : 'You are not in Sade Sati today. ' + ((() => { const n = ss.cycles.find(c => c.start > NOW); return n ? 'Next cycle begins ' + fd(n.start) + '.' : ''; })())) + table(['Cycle', 'Rising', 'Peak', 'Setting'], ss.cycles.map((c, i) => ({ cls: c === nowSS ? 'now' : '', cells: [fy(c.start) + ' \u2013 ' + fy(c.end)].concat([1, 2, 3].map(k => c.phases[k] ? fd(c.phases[k].start) + ' \u2192 ' + fd(c.phases[k].end) : '\u2014')) }))) + (ss.dhaiya.some(d => d.end > NOW) ? '<div class="card"><h3>Small Panoti (Dhaiya) ahead</h3><ul class="clean">' + ss.dhaiya.filter(d => d.end > NOW).slice(0, 4).map(d => '<li>' + d.kind + ': ' + fd(Math.max(d.start, NOW)) + ' \u2192 ' + fd(d.end) + '</li>').join('') + '</ul></div>' : '') + '<p class="note">Dates are real sidereal Saturn ingresses computed from the ephemeris, including retrograde re-entries (a phase runs from first entry to final exit).</p>' + remedyCard('Mitigation (traditional)', [['Mantra', T.REMEDY.Saturn.m + '; Hanuman Chalisa on Saturdays'], ['Fasting', 'Saturdays'], ['Charity', T.REMEDY.Saturn.c], ['Temples', 'Shani Shingnapur, Thirunallar']]));
  // Ashtakavarga
  const av = ch.ashtaka, mx = Math.max(...av.sav), mn = Math.min(...av.sav);
  h += chapter('ashtakavarga', 14, 'Ashtakavarga', 'Bindu scores by sign: where transits support you', table(['Planet'].concat(S.map((s, i) => '<span title="' + s + '">' + s.slice(0, 3) + (i === L ? '\u00b7' : '') + '</span>')).concat(['Total']), Object.keys(av.bav).map(p => ['<b>' + p + '</b>'].concat(av.bav[p].map(v => '<span class="heat h' + v + '">' + v + '</span>')).concat([av.bav[p].reduce((a, b) => a + b, 0)])).concat([{ cls: 'sav', cells: ['<b>SAV</b>'].concat(av.sav.map(v => '<b class="' + (v >= 28 ? 'good' : v < 25 ? 'low' : '') + '">' + v + '</b>')).concat(['<b>' + av.sav.reduce((a, b) => a + b, 0) + '</b>']) }]), 'av') + '<p class="lead">Your strongest sign is ' + S[av.sav.indexOf(mx)] + ' (' + mx + ' bindus, your ' + ord(B.relFrom(L, av.sav.indexOf(mx))) + ' house) and the weakest is ' + S[av.sav.indexOf(mn)] + ' (' + mn + ', your ' + ord(B.relFrom(L, av.sav.indexOf(mn))) + ' house). Signs with 28 or more bindus favour good results when slow planets transit them.</p><div class="card stub"><h3>Shadbala</h3><p>Six-fold planetary strength is not calculated in this preview. Planned for the full book.</p></div>');
  // Dasha
  const lifeEnd = ch.utcMs + 100 * B.YEAR_DAYS * B.DAY, span = lifeEnd - ch.utcMs;
  const bar = ch.dasha.list.filter(d => d.end > ch.utcMs && d.start < lifeEnd).map(d => { const a = Math.max(d.start, ch.utcMs), b = Math.min(d.end, lifeEnd); return '<div class="seg' + (cd && d === cd.md ? ' now' : '') + '" style="flex:' + (b - a) + '" title="' + d.lord + ' ' + fy(d.start) + '\u2013' + fy(d.end) + '"><span>' + B.ABBR[d.lord] + '</span></div>'; }).join('');
  const nowPct = Math.min(100, Math.max(0, (NOW - ch.utcMs) / span * 100));
  h += chapter('dasha', 15, 'Your timeline: Vimshottari dasha', 'The future chapter: 120-year planetary periods from your Moon\u2019s nakshatra', (cd ? '<div class="nowcard"><small>Running now (' + fd(NOW) + ')</small><div class="nowrow"><div><b>' + cd.md.lord + '</b><span>Mahadasha</span><em>' + fd(cd.md.start) + ' \u2192 ' + fd(cd.md.end) + '</em></div><div><b>' + cd.ad.lord + '</b><span>Antardasha</span><em>' + fd(cd.ad.start) + ' \u2192 ' + fd(cd.ad.end) + '</em></div><div><b>' + cd.pd.lord + '</b><span>Pratyantar</span><em>' + fd(cd.pd.start) + ' \u2192 ' + fd(cd.pd.end) + '</em></div></div></div>' : '<div class="nowcard"><small>This birth date is more than 120 years ago; the full cycle is shown for reference.</small></div>') + '<div class="timeline"><div class="bar">' + bar + '</div>' + (cd ? '<div class="nowline" style="left:' + nowPct + '%"><span>now</span></div>' : '') + '<div class="scale"><span>' + inp.y + '</span><span>' + (inp.y + 50) + '</span><span>' + (inp.y + 100) + '</span></div></div><p class="note">Balance at birth: ' + ch.dasha.startLord + ' ' + ch.dasha.balanceYears.toFixed(2) + ' years. Year length 365.25 days.</p>' + (cd ? '<div class="card"><h3>Reading for ' + cd.md.lord + ' / ' + cd.ad.lord + '</h3><p>' + lordReading(ch, cd.md.lord) + '</p><p>Within it, the ' + cd.ad.lord + ' sub-period colours the months to ' + fd(cd.ad.end) + ': ' + lordReading(ch, cd.ad.lord) + '</p></div>' + '<h3 class="sub">Pratyantar periods in ' + cd.md.lord + ' / ' + cd.ad.lord + '</h3>' + table(['Pratyantar', 'From', 'To'], cd.ad.pratyantar.map(p => ({ cls: p === cd.pd ? 'now' : '', cells: [p.lord, fd(p.start), fd(p.end)] }))) : '') + '<h3 class="sub">All periods</h3><div class="dlist">' + ch.dasha.list.filter(d => d.end > ch.utcMs).map(d => '<details class="card md' + (cd && d === cd.md ? ' now' : '') + '"' + (cd && d === cd.md ? ' open' : '') + '><summary><b>' + d.lord + ' Mahadasha</b><span>' + fd(Math.max(d.start, ch.utcMs)) + ' \u2192 ' + fd(d.end) + '</span></summary><p>' + lordReading(ch, d.lord) + '</p>' + table(['Antardasha', 'From', 'To'], d.antar.filter(a => a.end > ch.utcMs).map(a => ({ cls: cd && a === cd.ad ? 'now' : '', cells: [d.lord + ' / ' + a.lord, fd(Math.max(a.start, ch.utcMs)), fd(a.end)] }))) + '</details>').join('') + '</div>' + tmplNote);
  // Transits + outlook
  const tr = B.transitsAt(ch, NOW);
  const yr = new Date(NOW).getUTCMonth() === 11 ? new Date(NOW).getUTCFullYear() + 1 : new Date(NOW).getUTCFullYear();
  const months = []; let prev = null;
  for (let m = 0; m < 12; m++) { const ms = Date.UTC(yr, m, 15); const t = B.transitsAt(ch, ms); months.push({ ms, t, prev }); prev = t; }
  h += chapter('transits', 16, 'Transits and the year ahead', 'Current gochara over your natal chart, and a month-by-month ' + yr + ' outlook', table(['Transiting', 'Sign', 'House from Lagna', 'From Moon', 'SAV in sign'], ['Saturn', 'Jupiter', 'Rahu', 'Ketu', 'Mars', 'Sun'].map(n => ['<b>' + n + '</b>', S[tr[n].sign] + ' ' + B.dms(B.degIn(tr[n].lon)), ord(tr[n].house), ord(tr[n].fromMoon), '<span class="' + (tr[n].sav >= 28 ? 'good' : tr[n].sav < 25 ? 'low' : '') + '">' + tr[n].sav + '</span>'])) + '<p class="lead">' + yearSummary(ch, months, yr) + '</p>' + window.BBMonthly.renderMonths(ch, yr, md => monthStars(ch, md)));
  // 10-year forecast
  const FC = window.BBForecastUI.render({ ch, B, esc, table, fd, ord });
  h += chapter('forecast', 0, 'Your next ten years', 'A year-by-year forecast for the 12 months from 19 Dec 2026 and the nine years after', FC.html);
  // Western
  const aspects = B.westAspects(ch); const W = ch.west;
  const el = [0, 0, 0, 0], mo2 = [0, 0, 0];
  ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'].forEach(n => { el[W[n].sign % 4]++; mo2[W[n].sign % 3]++; }); el[B.signOf(ch.ascTrop) % 4]++; mo2[B.signOf(ch.ascTrop) % 3]++;
  h += chapter('western', 17, 'Western natal chart', 'Tropical zodiac \u00b7 ' + ch.houseSystem + ' houses', '<div class="big3 west"><div><small>Sun</small><b>' + S[W.Sun.sign] + '</b><span>' + B.dms(W.Sun.deg) + '</span></div><div><small>Moon</small><b>' + S[W.Moon.sign] + '</b><span>' + B.dms(W.Moon.deg) + '</span></div><div><small>Rising</small><b>' + S[B.signOf(ch.ascTrop)] + '</b><span>' + B.dms(B.degIn(ch.ascTrop)) + '</span></div></div><div class="featured">' + '<figure class="chartbox big">' + wheelSVG(ch) + '<figcaption><b>Natal wheel</b><span>Aspect lines: soft (trine, sextile) and hard (square, opposition)</span></figcaption></figure><div class="card"><h3>Element and modality</h3>' + ['Fire', 'Earth', 'Air', 'Water'].map((e, i) => meter(e, el[i], 11)).join('') + ['Cardinal', 'Fixed', 'Mutable'].map((e, i) => meter(e, mo2[i], 11)).join('') + '<p>Your chart leans <b>' + ['Fire', 'Earth', 'Air', 'Water'][el.indexOf(Math.max(...el))] + '</b> and <b>' + ['Cardinal', 'Fixed', 'Mutable'][mo2.indexOf(Math.max(...mo2))] + '</b>.</p></div></div><div class="grid2">' + '<div>' + table(['Planet', 'Sign', 'Degree', 'House'], Object.values(W).map(p => [GLYPH[p.name] + '\uFE0E ' + p.name + (p.retro && p.name !== 'North Node' ? ' \u211e' : ''), S[p.sign], B.dms(p.deg), p.house]).concat([['AC Ascendant', S[B.signOf(ch.ascTrop)], B.dms(B.degIn(ch.ascTrop)), 1], ['MC Midheaven', S[B.signOf(ch.mcTrop)], B.dms(B.degIn(ch.mcTrop)), 10]])) + '</div><div>' + table(['House', 'Cusp'], ch.cusps.map((c, i) => [ord(i + 1), S[B.signOf(c)] + ' ' + B.dms(B.degIn(c))])) + '</div></div><h3 class="sub">Major aspects</h3>' + table(['Aspect', 'Between', 'Orb'], aspects.slice(0, 24).map(a => [a.glyph + ' ' + a.type, a.a + ' \u2013 ' + a.b, a.orb.toFixed(1) + '\u00b0'])) + '<p class="note">Orbs: conjunction and opposition 8\u00b0, square and trine 7\u00b0, sextile 5\u00b0. Western positions are tropical (no ayanamsa), so signs usually differ from the Vedic chapters by about one sign.</p>');
  // Numerology
  h += chapter('numerology', 18, 'Numerology', 'Pythagorean system', '<div class="grid3">' + [['Life Path', num.lifePath], ['Expression (name)', num.expression], ['Soul Urge', num.soul], ['Personality', num.personality], ['Birthday', num.birthday]].map(([a, v]) => '<div class="card numc"><small class="lbl">' + a + '</small><b class="bignum">' + v + '</b><p>' + T.NUM[v] + '</p></div>').join('') + '</div>' + tmplNote);
  // Remedies
  const weak = B.GRAHAS.filter(n => P[n].dignity.score <= -2 || P[n].combust);
  const rp = [...new Set([lagLord, cd ? cd.md.lord : null].concat(weak).filter(Boolean))];
  h += chapter('remedies', 19, 'Remedies', 'For your lagna lord, current dasha lord and weaker planets', '<div class="hgrid">' + rp.map(n => { const r = T.REMEDY[n]; return '<article class="card"><h3>' + n + ' <small>' + (n === lagLord ? 'lagna lord' : '') + (cd && n === cd.md.lord ? (n === lagLord ? ', ' : '') + 'dasha lord' : '') + (weak.includes(n) ? ' needs support' : '') + '</small></h3>' + kv([['Mantra', r.m], ['Day', r.day], ['Charity', r.c], ['Gemstone', r.g + ' (consult first)'], ['Colour', r.col]]) + '</article>'; }).join('') + '</div>' + tradNote);
  // Glossary
  h += chapter('glossary', 20, 'Glossary', '', '<dl class="gloss">' + T.GLOSSARY.map(([a, b]) => '<dt>' + a + '</dt><dd>' + b + '</dd>').join('') + '</dl>');
  // Method + capture
  h += '<section class="chapter method" id="method"><header class="ch-head"><span class="ch-num">Notes</span><h2>How this book was calculated</h2></header><ul class="clean"><li>Ephemeris: astronomy-engine (VSOP87 and ELP-based), run in your browser. Your birth data is not sent anywhere; only the place search uses the free Open-Meteo geocoding service.</li><li>Time: ' + esc(inp.how) + ', ' + fmtOff(inp.offsetMin) + '. Universal time ' + new Date(inp.utcMs).toISOString().replace('T', ' ').slice(0, 16) + '.</li><li>Vedic: sidereal zodiac, Lahiri ayanamsa ' + B.dms(ch.ayanamsa) + ', whole-sign houses from the lagna, mean lunar nodes, Vimshottari with 365.25-day years.</li><li>Western: tropical zodiac, ' + ch.houseSystem + ' houses.</li><li>All narrative text is template text keyed to chart factors. Remedies are traditional guidance, not guarantees.</li></ul></section>';
  h += '<section class="chapter capture" id="capture"><div class="cap-inner"><h2>Get your full printed book</h2><p>A hardbound edition with extended readings for every period of your life. Join the list and we will let you know when it is ready.</p><form id="capForm"><input type="email" id="capEmail" placeholder="you@example.com" required aria-label="Email"><button class="btn primary" type="submit">Notify me</button></form><p id="capMsg" class="capmsg" hidden></p></div></section>';
  $('#bookBody').innerHTML = h;
  $('#toc').innerHTML = '<a href="#cover" class="toc-cover">Cover</a>' + chapters.map(c => '<a href="#' + c.id + '"><span>' + c.num + '</span>' + esc(c.title) + '</a>').join('') + '<a href="#method"><span>\u00b7</span>Method notes</a>';
  $('#bookTitle').textContent = inp.name;
  $('#capForm').addEventListener('submit', e => { e.preventDefault(); const v = $('#capEmail').value.trim(); const list = JSON.parse(localStorage.getItem('bb_leads') || '[]'); list.push({ email: v, at: new Date().toISOString() }); localStorage.setItem('bb_leads', JSON.stringify(list)); console.log('[BirthBook] email captured locally (not sent):', v); $('#capMsg').hidden = false; $('#capMsg').textContent = 'Thank you. You are on the list.'; e.target.reset(); });
  setupSpy();
}
function kv(rows) { return '<dl class="kv">' + rows.map(([a, b]) => '<dt>' + a + '</dt><dd>' + b + '</dd>').join('') + '</dl>'; }
function timeLocal(ms, off) { const d = new Date(ms + off * 60000); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); }
function meter(label, v, max) { return '<div class="meter"><span>' + label + '</span><i><b style="width:' + (v / max * 100) + '%"></b></i><em>' + v + '</em></div>'; }
function doshaHead(verdict, severity, text) { return '<div class="verdict"><div class="vbig ' + (verdict === 'Yes' ? 'warn' : verdict === 'Partial' ? 'mid' : 'ok') + '">' + verdict + '</div><div><small>Severity: <b>' + esc(severity) + '</b></small><p>' + esc(text) + '</p></div></div>'; }
function remedyCard(title, rows) { return '<div class="card remedy"><h3>' + title + '</h3>' + kv(rows) + '</div>' + tradNote; }
function houseReading(ch, b) {
  const P = ch.planets, lp = P[b.lord];
  let s = 'This house covers ' + T.HOUSE[b.house - 1] + '. Its lord ' + b.lord + ' in the ' + ord(lp.house) + ' links these themes to ' + T.HOUSE[lp.house - 1].split(',').slice(0, 2).join(' and ') + '.';
  if (b.occupants.length) s += ' ' + b.occupants.join(' and ') + ' here add ' + b.occupants.map(o => T.PLANET[o].k).join(' and ') + '.';
  if (b.aspectedBy.includes('Jupiter')) s += ' Jupiter\u2019s aspect protects and expands this area.';
  if (b.aspectedBy.includes('Saturn')) s += ' Saturn\u2019s aspect brings delays that build lasting results.';
  s += b.sav >= 28 ? ' A strong ashtakavarga score supports it.' : b.sav < 25 ? ' A lower ashtakavarga score suggests extra effort is needed here.' : '';
  return s;
}
const FAV = { Sun: [3, 6, 10, 11], Mars: [3, 6, 11], Jupiter: [2, 5, 7, 9, 11], Saturn: [3, 6, 11] };
function monthStars(ch, md) {
  const t = B.transitsAt(ch, md.mid); let score = 0;
  for (const n in FAV) score += FAV[n].includes(t[n].fromMoon) ? (n === 'Jupiter' || n === 'Saturn' ? 2 : 1) : 0;
  if ([12, 1, 2].includes(t.Saturn.fromMoon)) score -= 1; if (t.Saturn.sav >= 28) score += 1;
  return Math.max(1, Math.min(5, Math.round(score * 5 / 7) + 1));
}
function monthCard(ch, mo) {
  const t = mo.t; let score = 0;
  for (const n in FAV) score += FAV[n].includes(t[n].fromMoon) ? (n === 'Jupiter' || n === 'Saturn' ? 2 : 1) : 0;
  if ([12, 1, 2].includes(t.Saturn.fromMoon)) score -= 1; if (t.Saturn.sav >= 28) score += 1;
  const stars = Math.max(1, Math.min(5, Math.round(score * 5 / 7) + 1));
  const ev = []; if (mo.prev) for (const n of ['Jupiter', 'Saturn', 'Rahu']) if (mo.prev[n].sign !== t[n].sign) ev.push(n + ' enters ' + S[t[n].sign]);
  const name = new Date(mo.ms).toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });
  return '<article class="card month"><div class="mhead"><h3>' + name + '</h3><span class="stars" aria-label="' + stars + ' of 5">' + '\u25cf'.repeat(stars) + '<i>' + '\u25cf'.repeat(5 - stars) + '</i></span></div><p>The Sun lights your ' + ord(t.Sun.house) + ' house: focus on ' + T.HOUSE[t.Sun.house - 1].split(',').slice(0, 2).join(' and ') + '. Mars drives ' + T.HOUSE[t.Mars.house - 1].split(',')[0] + '.' + (ev.length ? ' <b>' + ev.join('; ') + '.</b>' : '') + '</p></article>';
}
function yearSummary(ch, months, yr) {
  const j = months.map(m => m.t.Jupiter.house), s = months.map(m => m.t.Saturn.house);
  const ju = [...new Set(j)], sa = [...new Set(s)];
  return 'In ' + yr + ', Jupiter moves through your ' + ju.map(ord).join(' then ') + ' house' + (ju.length > 1 ? 's' : '') + ', expanding ' + ju.map(h => T.HOUSE[h - 1].split(',')[0]).join(' and then ') + '. Saturn works through your ' + sa.map(ord).join(' then ') + ', asking for steady effort around ' + sa.map(h => T.HOUSE[h - 1].split(',')[0]).join(' and ') + '. Monthly ratings combine classical favourable transit houses from your Moon with ashtakavarga support.';
}
function markSVG(sz) { return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".5"/><circle cx="32" cy="32" r="18" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M32 4v56M4 32h56" stroke="currentColor" stroke-width=".8" opacity=".35"/><circle cx="44.7" cy="19.3" r="3" fill="currentColor"/></svg>'; }

/* ---------- Book view ---------- */
function openBook() {
  $('#formView').hidden = true; $('#bookView').hidden = false; document.body.classList.add('book-open');
  window.scrollTo(0, 0); $('#styleToggle').dataset.v = state.style; $('#styleToggle').textContent = state.style === 'north' ? 'North Indian' : 'South Indian';
}
function rerenderCharts() { if (state.input) { build(state.input); } }
function setupSpy() {
  const links = $$('#toc a'); const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  if (window._spy) window._spy.disconnect();
  window._spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { links.forEach(l => l.classList.remove('on')); const a = map.get(e.target.id); if (a) { a.classList.add('on'); } } }), { rootMargin: '-40% 0px -55% 0px' });
  $$('.chapter').forEach(c => window._spy.observe(c));
}
function initBook() {
  $('#printBtn').addEventListener('click', () => window.print());
  $('#newBtn').addEventListener('click', () => { $('#bookView').hidden = true; $('#formView').hidden = false; document.body.classList.remove('book-open'); showStep(1); window.scrollTo(0, 0); });
  $('#styleToggle').addEventListener('click', () => { state.style = state.style === 'north' ? 'south' : 'north'; localStorage.setItem('bb_style', state.style); const y = window.scrollY; rerenderCharts(); openBook(); window.scrollTo(0, y); });
  $('#tocBtn').addEventListener('click', () => document.body.classList.toggle('toc-open'));
  $('#toc').addEventListener('click', e => { if (e.target.closest('a')) document.body.classList.remove('toc-open'); });
  window.addEventListener('beforeprint', () => $$('details').forEach(d => { d.dataset.wasOpen = d.open ? '1' : ''; d.open = true; }));
  window.addEventListener('afterprint', () => $$('details').forEach(d => { d.open = d.dataset.wasOpen === '1'; }));
}
function stars() { const c = $('#stars'); if (!c) return; let s = ''; let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 140; i++) s += '<circle cx="' + (r() * 100).toFixed(2) + '%" cy="' + (r() * 100).toFixed(2) + '%" r="' + (r() * 0.9 + 0.2).toFixed(2) + '" opacity="' + (r() * 0.6 + 0.15).toFixed(2) + '"/>'; c.innerHTML = s; }
document.addEventListener('DOMContentLoaded', () => {
  stars(); initForm(); initBook(); showStep(1);
  const q = new URLSearchParams(location.search);
  if (q.get('sample')) $('#sampleBtn').click();
});
window.BBUI = { build, state, chartSVG };
})();
