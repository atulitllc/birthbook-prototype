/* BirthBook monthly outlook: detailed, transit-driven month cards. Template text keyed to computed transits. */
(function (G) {
'use strict';
const DAY = 86400000;
const PL = ['Sun', 'Mars', 'Mercury', 'Venus', 'Jupiter', 'Saturn', 'Rahu', 'Ketu'];
const FAVM = { Sun: [3, 6, 10, 11], Moon: [1, 3, 6, 7, 10, 11], Mars: [3, 6, 11], Mercury: [2, 4, 6, 8, 10, 11], Jupiter: [2, 5, 7, 9, 11], Venus: [1, 2, 3, 4, 5, 8, 9, 11, 12], Saturn: [3, 6, 11] };
const THEME = ['yourself, health and new starts', 'money, family and speech', 'effort, siblings and communication', 'home, mother and comfort', 'children, creativity and romance', 'work, competition and health routines', 'partnerships and marriage', 'sudden change, shared finances and rest', 'fortune, travel and learning', 'career and reputation', 'income, gains and friends', 'expenses, foreign matters and withdrawal'];
const WDAY = { Sun: 'Sunday', Moon: 'Monday', Mars: 'Tuesday', Mercury: 'Wednesday', Jupiter: 'Thursday', Venus: 'Friday', Saturn: 'Saturday', Rahu: 'Saturday', Ketu: 'Tuesday' };
const HSHORT = ['self', 'money', 'effort', 'home', 'creativity', 'work', 'partnerships', 'change', 'fortune', 'career', 'gains', 'expenses'];
function lonAt(B, n, ms) { return B.sidLon(n, B.A.MakeTime(new Date(ms))); }
function speed(B, n, ms) { return B.norm(lonAt(B, n, ms + 0.5) - lonAt(B, n, ms - 0.5) + 180) - 180; }
function signAt(B, n, ms) { return B.signOf(lonAt(B, n, ms)); }
// sign changes of planet n within [a,b)
function signChanges(B, n, a, b) {
  const out = []; const step = n === 'Moon' ? 0.5 : 1; let t = a, s = signAt(B, n, t);
  while (t < b) { const t2 = Math.min(b, t + step * DAY), s2 = signAt(B, n, t2);
    if (s2 !== s) { let lo = t, hi = t2; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (signAt(B, n, m) === s) lo = m; else hi = m; } out.push({ t: hi, from: s, to: s2, retro: B.norm(lonAt(B, n, hi + DAY) - lonAt(B, n, hi - DAY) + 180) - 180 < 0 && n !== 'Rahu' }); s = s2; }
    t = t2; }
  return out;
}
// retrograde windows overlapping [a,b] for Mercury, Venus, Mars, Jupiter, Saturn
function retroWindows(B, n, a, b) {
  const out = []; const from = a - 150 * DAY, to = b + 150 * DAY; let t = from, prev = speed(B, n, t) < 0; let st = prev ? from : null;
  while (t < to) { const t2 = t + DAY, cur = speed(B, n, t2) < 0;
    if (cur !== prev) { let lo = t, hi = t2; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if ((speed(B, n, m) < 0) === prev) lo = m; else hi = m; }
      if (cur) st = hi; else if (st !== null) { out.push({ start: st, end: hi, planet: n }); st = null; } prev = cur; }
    t = t2; }
  if (st !== null) out.push({ start: st, end: to, planet: n });
  return out.filter(w => w.end > a && w.start < b);
}
function monthData(ch, y, m) {
  const B = G.BB, L = ch.lagna, moon = ch.planets.Moon.sign;
  const a = Date.UTC(y, m, 1), b = Date.UTC(y, m + 1, 1), mid = Date.UTC(y, m, 15);
  const pos = {};
  for (const n of PL) { const s = signAt(B, n, mid); pos[n] = { sign: s, house: B.relFrom(L, s), fromMoon: B.relFrom(moon, s), sav: ch.ashtaka.sav[s], retro: !['Sun', 'Rahu', 'Ketu'].includes(n) && speed(B, n, mid) < 0, changes: signChanges(B, n, a, b) }; }
  const retro = [];
  for (const n of ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']) retroWindows(B, n, a, b).forEach(w => retro.push(w));
  const aspects = []; // planets aspecting the 7th house sign (from lagna) during the month
  const s7 = B.signOfHouse(ch, 7);
  for (const n of ['Mars', 'Saturn', 'Rahu', 'Sun']) { const p = pos[n]; const asp = B.ASPECTS[n] || [7]; const signs = [p.sign].concat(p.changes.map(c => c.to)); if (signs.some(sg => sg !== s7 && asp.some(k => (sg + k - 1) % 12 === s7)) || signs.includes(s7) && false) aspects.push(n); if (signs.includes(s7) && !aspects.includes(n)) aspects.push(n + ' in 7th'); }
  return { y, m, a, b, mid, pos, retro, aspects, s7 };
}
const ord = n => G.BB.ordinal(n);
const fmtD = ms => new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const list = a => a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

function analyse(ch, md) {
  const B = G.BB, P = md.pos, S = B.SIGNS;
  const fav = [], focus = { career: [], money: [], relationships: [], health: [] }, avoid = [], mitig = [];
  const challenging = new Set();
  const good = n => FAVM[n] && FAVM[n].includes(P[n].fromMoon);
  for (const n of ['Jupiter', 'Saturn', 'Sun', 'Mars', 'Mercury', 'Venus']) {
    if (good(n)) fav.push(n + ' in the ' + ord(P[n].fromMoon) + ' from your Moon supports progress');
  }
  // focus by area
  const put = (area, txt) => focus[area].push(txt);
  const h = n => P[n].house;
  // career
  if ([10, 11, 6].includes(h('Sun'))) put('career', 'The Sun lights your ' + ord(h('Sun')) + ' house: visibility and initiative at work');
  if ([10, 6, 11, 3].includes(h('Saturn'))) put('career', 'Saturn in your ' + ord(h('Saturn')) + ' rewards steady, structured effort');
  if ([10, 11, 9, 5, 2].includes(h('Jupiter'))) put('career', 'Jupiter in your ' + ord(h('Jupiter')) + ' opens opportunities and support from seniors');
  if ([10, 3, 6].includes(h('Mars'))) put('career', 'Mars in your ' + ord(h('Mars')) + ' gives drive to push projects forward');
  if (!focus.career.length) put('career', 'Career momentum is moderate: the Sun is in your ' + ord(h('Sun')) + ' (' + THEME[h('Sun') - 1] + '), so progress comes through routine');
  // money
  if ([2, 11, 5, 9].includes(h('Jupiter'))) put('money', 'Jupiter in your ' + ord(h('Jupiter')) + ' favours income and savings');
  if ([2, 11].includes(h('Venus'))) put('money', 'Venus in your ' + ord(h('Venus')) + ' supports earnings and comfortable spending');
  if ([11, 2].includes(h('Mercury'))) put('money', 'Mercury in your ' + ord(h('Mercury')) + ' helps deals, paperwork and negotiations');
  if ([11].includes(h('Rahu'))) put('money', 'Rahu in your 11th can bring gains through networks, with ups and downs');
  if (!focus.money.length) put('money', 'Finances are steady rather than expansive: Jupiter is in your ' + ord(h('Jupiter')) + ', so budget deliberately');
  // relationships
  if ([7, 5, 1].includes(h('Venus'))) put('relationships', 'Venus in your ' + ord(h('Venus')) + ' favours warmth, romance and harmony');
  if ([7, 5, 9].includes(h('Jupiter'))) put('relationships', 'Jupiter in your ' + ord(h('Jupiter')) + ' supports understanding with your partner and family');
  if ([7].includes(h('Sun')) || [5].includes(h('Sun'))) put('relationships', 'The Sun in your ' + ord(h('Sun')) + ' brings relationships into focus');
  if (!focus.relationships.length) put('relationships', 'Relationships need steady attention: Venus is in your ' + ord(h('Venus')) + ' (' + THEME[h('Venus') - 1] + ')');
  // health
  if ([3, 6, 11].includes(h('Mars')) && !P.Mars.retro) put('health', 'Mars in your ' + ord(h('Mars')) + ' gives energy for exercise and clearing backlog');
  if (good('Sun')) put('health', 'The Sun ' + ord(P.Sun.fromMoon) + ' from your Moon supports vitality');
  if (!focus.health.length) put('health', 'No strong energising transit this month: keep sleep, meals and exercise regular. Saturn is in your ' + ord(h('Saturn')) + ' house, which favours steady routines over bursts of effort.');
  // avoid rules
  const add = (txt, planet) => { avoid.push(txt); if (planet) challenging.add(planet); };
  if ([12, 2].includes(h('Mars'))) add('Impulsive spending and arguments over money: Mars is in your ' + ord(h('Mars')) + ' house (' + (h('Mars') === 12 ? 'expenses' : 'savings and family') + '). Set a spending cap and wait a day before big purchases.', 'Mars');
  if (h('Mars') === 8) add('Risk of haste, injuries and disputes over shared money: Mars is in your 8th. Avoid risky driving and confrontations.', 'Mars');
  if (h('Mars') === 7) add('Friction in partnerships: Mars is in your 7th. Avoid ultimatums and heated debates with your partner or business partners.', 'Mars');
  if (h('Mars') === 1) add('Irritability and overexertion: Mars is in your 1st. Watch your temper and avoid pushing your body past its limits.', 'Mars');
  if (md.retro.some(w => w.planet === 'Mars')) add('Mars is retrograde this month: energy can stall or turn into frustration. Finish existing work rather than forcing new starts.', 'Mars');
  for (const w of md.retro) {
    const span = fmtD(Math.max(w.start, md.a)) + ' to ' + fmtD(Math.min(w.end, md.b - DAY));
    if (w.planet === 'Mercury') add('Mercury retrograde (' + span + '): avoid signing contracts, launching products or buying electronics without double-checking; back up data and confirm travel plans.', 'Mercury');
    if (w.planet === 'Venus') add('Venus retrograde (' + span + '): avoid major purchases for beauty or luxury, and revisiting old relationships without clarity.', 'Venus');
    if (w.planet === 'Jupiter') add('Jupiter retrograde (' + span + '): review long-term plans rather than expanding; avoid over-promising.', 'Jupiter');
    if (w.planet === 'Saturn') add('Saturn retrograde (' + span + '): delays in paperwork and approvals are possible; avoid cutting corners on obligations.', 'Saturn');
  }
  const asp = md.aspects;
  if (asp.includes('Saturn')) add('Saturn aspects your 7th house: partnerships may feel heavy or distant. Avoid coldness and unspoken expectations.', 'Saturn');
  if (asp.includes('Mars') && h('Mars') !== 7) add('Mars aspects your 7th house: friction with partners is more likely. Avoid reacting in the moment.', 'Mars');
  if (asp.some(x => x === 'Saturn in 7th')) add('Saturn is transiting your 7th house: commitments need patience; avoid forcing decisions in relationships.', 'Saturn');
  if (asp.some(x => x === 'Rahu in 7th')) add('Rahu is in your 7th: misunderstandings and unusual attractions are possible; avoid assumptions about others\u2019 intentions.', 'Rahu');
  if ([12, 1, 2].includes(P.Saturn.fromMoon)) { add('Saturn is ' + ord(P.Saturn.fromMoon) + ' from your Moon' + (P.Saturn.fromMoon === 1 ? ' (Sade Sati peak)' : ' (Sade Sati)') + ': pressure, fatigue and delays. Avoid overcommitting and neglecting rest.', 'Saturn'); }
  if ([4, 8].includes(P.Saturn.fromMoon)) { add('Saturn is ' + ord(P.Saturn.fromMoon) + ' from your Moon (Dhaiya): obstacles and extra responsibilities. Avoid taking on more than you can carry.', 'Saturn'); }
  if ([8, 12].includes(P.Jupiter.fromMoon)) add('Jupiter is ' + ord(P.Jupiter.fromMoon) + ' from your Moon: optimism can outrun resources. Avoid speculative spending.', 'Jupiter');
  if ([6, 8, 12].includes(h('Sun')) ) add('The Sun is in your ' + ord(h('Sun')) + ': energy dips or extra workload are possible. Avoid overexertion and keep sleep regular.', 'Sun');
  if ([8, 12].includes(h('Rahu'))) add('Rahu in your ' + ord(h('Rahu')) + ' can stir anxiety or unclear situations. Avoid rumours and shortcuts.', 'Rahu');
  if (h('Ketu') === 1 || h('Ketu') === 7) add('Ketu in your ' + ord(h('Ketu')) + ' can bring detachment or misunderstandings; avoid withdrawing without explanation.', 'Ketu');
  if (!avoid.length) avoid.push('No major difficult transit stands out this month. Keep routines steady and avoid complacency with paperwork.');
  // mitigation
  const R = G.BBT.REMEDY;
  const chal = [...challenging];
  if (!chal.length) chal.push(good('Jupiter') ? 'Jupiter' : 'Saturn');
  for (const n of chal.slice(0, 3)) { const r = R[n]; mitig.push({ planet: n, text: r.day + ': ' + r.m + '. Charity: ' + r.c + '.' }); }
  const practical = [];
  if (md.retro.some(w => w.planet === 'Mercury')) practical.push('Schedule important signatures outside the Mercury retrograde window, or re-read every clause.');
  if ([12, 2].includes(h('Mars'))) practical.push('Use a written budget and a 48-hour rule for non-essential purchases.');
  if (asp.includes('Mars') || h('Mars') === 7 || asp.includes('Saturn')) practical.push('Plan important conversations with your partner for calm moments and lead with questions.');
  if ([12, 1, 2, 4, 8].includes(P.Saturn.fromMoon)) practical.push('Protect sleep, keep a steady daily routine and break big tasks into small steps.');
  if (!practical.length) practical.push('Keep a simple weekly review of goals, spending and health.');
  return { fav, focus, avoid, mitig, practical, chal };
}
function card(ch, md, stars) {
  const B = G.BB, S = B.SIGNS, A = analyse(ch, md);
  const name = new Date(md.a).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const rating = stars >= 4 ? 'Favourable' : stars <= 2 ? 'Demanding' : 'Mixed';
  const cls = stars >= 4 ? 'ok' : stars <= 2 ? 'warn' : 'mid';
  let h = '<article class="mcard"><header class="mcard-head"><div><h3>' + name + '</h3><span class="mrate ' + cls + '">' + rating + '</span></div><span class="stars" aria-label="' + stars + ' of 5">' + '\u25cf'.repeat(stars) + '<i>' + '\u25cf'.repeat(5 - stars) + '</i></span></header>';
  // compact transit strip
  h += '<div class="mstrip">' + PL.map(n => { const p = md.pos[n]; const ch2 = p.changes.map(c => '<em>' + S[c.to].slice(0, 3) + ' ' + fmtD(c.t) + '</em>').join(''); return '<div class="mp"><small>' + (n === 'Rahu' ? 'Rahu' : n) + (p.retro ? ' \u211e' : '') + '</small><b>' + S[p.sign].slice(0, 3) + '</b><span>L' + p.house + ' \u00b7 M' + p.fromMoon + '</span>' + ch2 + '</div>'; }).join('') + '</div>';
  h += '<p class="mlegend">Position on the 15th. L = house from Lagna, M = house from Moon. \u211e = retrograde. Sign changes in the month are shown with dates.</p>';
  const evs = [];
  for (const n of PL) for (const c of md.pos[n].changes) evs.push({ t: c.t, s: n + (c.retro ? ' moves back into ' : ' enters ') + S[c.to] + ' on ' + fmtD(c.t) });
  for (const w of md.retro) { if (w.start >= md.a && w.start < md.b) evs.push({ t: w.start, s: w.planet + ' turns retrograde on ' + fmtD(w.start) }); if (w.end >= md.a && w.end < md.b) evs.push({ t: w.end, s: w.planet + ' turns direct on ' + fmtD(w.end) }); }
  evs.sort((x, y) => x.t - y.t);
  if (evs.length) h += '<p class="mevents"><b>Key dates:</b> ' + evs.map(e => e.s).join(' \u00b7 ') + '</p>';
  h += '<div class="msec"><h4>Favoured and focus</h4><div class="mfocus">' + ['career', 'money', 'relationships', 'health'].map(k => '<div><small>' + k[0].toUpperCase() + k.slice(1) + '</small><p>' + A.focus[k].join('. ') + '.</p></div>').join('') + '</div>' + (A.fav.length ? '<p class="msupport">Supportive: ' + A.fav.join('; ') + '.</p>' : '') + '</div>';
  h += '<div class="msec"><h4>Things to avoid</h4><ul>' + A.avoid.map(x => '<li>' + x + '</li>').join('') + '</ul></div>';
  h += '<div class="msec"><h4>Mitigation steps</h4><ul>' + A.practical.map(x => '<li>' + x + '</li>').join('') + A.mitig.map(x => '<li><b>' + x.planet + ':</b> ' + x.text + '</li>').join('') + '</ul><p class="mtrad">Traditional guidance, offered for reflection; not a guarantee.</p></div>';
  return h + '</article>';
}
function renderMonths(ch, year, starsFn) {
  let h = '<div class="mcards">';
  for (let m = 0; m < 12; m++) { const md = monthData(ch, year, m); h += card(ch, md, starsFn(md)); }
  return h + '</div><p class="tmpl">Template text: written in advance and selected by each month\u2019s computed transits. It is not generated live by AI. Remedies are traditional guidance, not guarantees.</p>';
}
G.BBMonthly = { renderMonths, monthData, analyse };
})(typeof window !== 'undefined' ? window : globalThis);
