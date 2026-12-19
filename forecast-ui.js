/* BirthBook 10-year forecast chapter rendering */
(function (G) {
'use strict';
function render(ctx) {
  const { ch, B, esc, table, fd, ord } = ctx, S = B.SIGNS;
  const start = Date.UTC(2026, 11, 19);
  const t0 = performance.now();
  const fc = G.BBForecast.build(ch, start);
  const fdt = ms => fd(ms + (ch.opts.offsetMin || 0) * 60000);
  const ftm = ms => { const d = new Date(ms + (ch.opts.offsetMin || 0) * 60000); return fdt(ms) + ', ' + String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
  const yr = y => { const a = new Date(y.start), b = new Date(y.end - 1); return a.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }) + ' \u2013 ' + b.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }); };
  const ratingCls = r => r === 'Favourable' ? 'ok' : r === 'Challenging' ? 'warn' : 'mid';
  const toneCls = t => t === 'Favourable' ? 'ok' : t === 'Needs care' ? 'warn' : '';
  const list = a => a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const P = ch.planets;
  let h = '';
  // overview strip
  h += '<div class="fc-strip">' + fc.years.map(y => '<a href="#fy' + y.i + '" class="fc-chip ' + ratingCls(y.rating) + '"><b>' + new Date(y.start).getUTCFullYear() + '</b><span>' + y.rating + '</span></a>').join('') + '</div>';
  h += '<div class="card fc-tl"><h3>Ten-year timeline</h3><div class="fc-scroll">' + G.BBForecast.timelineSVG(ch, fc) + '</div><div class="fc-legend"><span><i class="lg ss1"></i>Sade Sati rising</span><span><i class="lg ss2"></i>peak</span><span><i class="lg ss3"></i>setting</span><span><i class="lg dh"></i>Dhaiya</span><span><i class="lg msat"></i>Saturn sign change</span><span><i class="lg mjup"></i>Jupiter sign change</span><span><i class="lg mrah"></i>Rahu/Ketu shift</span><span><i class="lg mjr"></i>Jupiter return</span></div><p class="note">Bands show the Vimshottari Mahadasha and Antardasha. Diamonds mark sign changes and Jupiter returns (hover a marker for details; Rahu markers are labelled with the sign entered). Scroll sideways on small screens.</p></div>';
  h += '<details class="card"><summary>How each year is rated</summary><p>The score adds up: the natal strength of the Mahadasha and Antardasha lords running that year (dignity, house, lordships, combustion, weighted by how much of the year they cover); Saturn and Jupiter transits counted from your Moon (classical favourable houses Saturn 3/6/11, Jupiter 2/5/7/9/11) and the ashtakavarga points of the sign they transit; penalties for Sade Sati and Dhaiya; a small bonus for a Jupiter return; and the Muntha house of the solar-return year. <b>1.0 or more = Favourable, \u22121.0 or less = Challenging, otherwise Mixed.</b> Each year card lists the factors that moved its score.</p></details>';
  if (fc.extended) h += '<p class="note">This birth is more than 120 years ago, so the Vimshottari cycle is continued by repeating it (the sequence restarts with the same lord order).</p>';
  fc.years.forEach(y => {
    const v = y.varsha;
    let b = '<div class="fy-head"><div><span class="fy-k">Year ' + (y.i + 1) + ' of 10' + (y.i === 0 ? ' \u00b7 starts today' : '') + '</span><h3>' + yr(y) + '</h3><small>Age ' + y.age + ' at the start</small></div><div class="fy-rate ' + ratingCls(y.rating) + '"><b>' + y.rating + '</b><span>score ' + (y.score > 0 ? '+' : '') + y.score.toFixed(1) + '</span></div></div>';
    // summary themes
    b += '<div class="fy-areas">' + ['career', 'money', 'relationships', 'health', 'family'].map(a => { const x = y.areas[a]; return '<div class="fy-area"><small>' + x.name + '</small><b class="' + toneCls(x.tone) + '">' + x.tone + '</b><p>' + (x.notes.length ? esc(x.notes.slice(0, 2).join('; ')) + '.' : 'No major dasha or transit trigger for this area this year.') + '</p></div>'; }).join('') + '</div>';
    b += '<div class="fy-cols"><div><h4>What lifts this year</h4><ul class="clean">' + (y.reasons.filter(r => r.good).map(r => '<li>' + esc(r.text) + '</li>').join('') || '<li>No strong supportive factor stands out.</li>') + '</ul></div><div><h4>What to watch</h4><ul class="clean">' + (y.watch.length ? y.watch.map(w => '<li>' + esc(w) + '</li>').join('') : '<li>Nothing specific flagged by the scoring rules.</li>') + '</ul></div></div>';
    // dasha
    b += '<h4 class="fy-sub">Dasha periods</h4>' + table(['Mahadasha / Antardasha', 'From', 'To', 'Share of year'], y.periods.map(p => ({ cls: p === y.dominant ? 'now' : '', cells: [p.md + ' / ' + p.ad + (p === y.dominant ? ' <small>(main period)</small>' : ''), fd(Math.max(p.start, y.start)), fd(Math.min(p.end, y.end)), Math.round(p.days / ((y.end - y.start) / 86400000) * 100) + '%'] })));
    const readings = [];
    y.mdText.forEach(m => readings.push('<p><b>' + m.lord + ' Mahadasha.</b> ' + esc(m.text) + '</p>'));
    [...new Set(y.periods.map(p => p.md + '/' + p.ad))].forEach(k => { const [md, ad] = k.split('/'); readings.push('<p><b>' + md + ' / ' + ad + '.</b> ' + esc(adReading(ch, ad)) + '</p>'); });
    b += '<div class="fy-read">' + readings.join('') + '</div>';
    const pds = y.periods.flatMap(p => p.pds.map(q => ({ md: p.md, ad: p.ad, ...q })));
    if (pds.length) b += '<details class="fy-pd"><summary>Pratyantar (finer) periods in this year: ' + pds.length + '</summary>' + table(['Period', 'From', 'To'], pds.map(q => [q.md + ' / ' + q.ad + ' / ' + q.lord, fd(Math.max(q.start, y.start)), fd(Math.min(q.end, y.end))])) + '</details>';
    // transits
    const trow = (n, s) => ['<b>' + n + '</b>', S[s.sign], ord(s.house), ord(s.fromMoon), fd(s.start) + ' \u2192 ' + fd(s.end), n === 'Ketu' ? '\u2014' : s.sav];
    b += '<h4 class="fy-sub">Slow-planet transits</h4>' + table(['Planet', 'Sign', 'House from Lagna', 'From Moon', 'In this sign', 'SAV'], ['Saturn', 'Jupiter', 'Rahu', 'Ketu'].flatMap(n => y.transits[n].map(s => trow(n, s))));
    const ev = [];
    y.ingresses.forEach(c => ev.push([fd(c.t), c.planet + (c.retro ? ' retrogrades back into ' : ' enters ') + S[c.to] + (c.planet === 'Rahu' ? ' (Ketu enters ' + S[(c.to + 6) % 12] + ')' : ''), ord(c.house) + ' from Lagna, ' + ord(c.fromMoon) + ' from Moon']));
    y.retro.forEach(r => { if (r.start >= y.start && r.start < y.end) ev.push([fd(r.start), r.planet + ' turns retrograde in ' + S[r.signStart], '']); if (r.end >= y.start && r.end < y.end) ev.push([fd(r.end), r.planet + ' turns direct in ' + S[r.signEnd], '']); });
    y.jreturns.forEach(j => ev.push([fd(j.t), 'Jupiter return' + (j.retro ? ' (retrograde pass)' : '') + ': Jupiter reaches its natal position in ' + S[P.Jupiter.sign], 'Jupiter cycle ' + j.cycle]));
    ev.sort((a, c) => new Date(a[0]) - new Date(c[0]));
    if (ev.length) b += table(['Date', 'Event', 'House'], ev);
    const ssBits = [];
    y.ss.forEach(s => ssBits.push('Sade Sati <b>' + s.name.toLowerCase() + '</b> phase (' + fd(s.start) + ' \u2192 ' + fd(s.end) + ')'));
    y.dhaiya.forEach(d => ssBits.push('<b>Dhaiya</b>: Saturn ' + d.kind + ' (' + fd(d.start) + ' \u2192 ' + fd(d.end) + ')'));
    b += '<p class="fy-ss">' + (ssBits.length ? ssBits.join(' \u00b7 ') : 'No Sade Sati or Dhaiya this year.') + '</p>';
    // varshphal
    if (v) {
      b += '<h4 class="fy-sub">Varshphal (solar return)</h4><div class="fy-vp">' + [['Solar return', ftm(v.t) + ' <small>birth-place time</small>'], ['Completed years', v.age], ['Solar-return lagna', S[v.lagna] + ' ' + B.dms(v.lagnaDeg)], ['Muntha', S[v.muntha] + ' \u00b7 ' + ord(v.munthaHouse) + ' from natal Lagna'], ['Year lord <small>(simplified)</small>', v.yearLord]].map(([a, c]) => '<div><small>' + a + '</small><b>' + c + '</b></div>').join('') + '</div>';
      b += '<p>The Muntha moves one sign per year from your Lagna. In the ' + ord(v.munthaHouse) + ' house it highlights ' + ['self and health', 'money and family', 'effort and communication', 'home and comfort', 'children and creativity', 'work, health and competition', 'partnerships', 'sudden change', 'fortune and travel', 'career', 'gains', 'expenses and rest'][v.munthaHouse - 1] + ([6, 8, 12].includes(v.munthaHouse) ? ', a position tradition treats as demanding.' : [1, 2, 3, 5, 9, 10, 11].includes(v.munthaHouse) ? ', a position tradition treats as supportive.' : '.') + ' The year lord ' + v.yearLord + ' (' + v.yearLordRule.toLowerCase() + ') colours the year with its themes.</p>';
    }
    // key months
    b += '<h4 class="fy-sub">Key months</h4><ul class="fy-keys">' + (y.keyMonths.length ? y.keyMonths.map(k => '<li><span>' + new Date(k.t).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }) + '</span>' + esc(k.text) + '</li>').join('') : '<li>No major dasha or transit changes this year.</li>') + '</ul>';
    h += '<article class="fyear" id="fy' + y.i + '">' + b + '</article>';
  });
  h += '<p class="tmpl">Template text: written in advance and selected by your chart factors. It is not generated live by AI, and not a prediction or a medical, legal or financial guarantee. Dates are computed astronomically; transit dates are shown in UTC and can differ by a day from local calendars. The year lord uses a simplified rule (Muntha lord, replaced by the solar-return lagna lord only if that planet is clearly stronger in the solar-return chart); the full Tajika five-candidate rule is not applied. Varshphal is sidereal (Lahiri).</p>';
  return { html: h, fc, ms: performance.now() - t0 };
}
function adReading(ch, ad) {
  const B = G.BB, P = ch.planets, p = P[ad];
  const hs = [1,2,3,4,5,6,7,8,9,10,11,12].filter(h => B.lordOfHouse(ch, h) === ad);
  const T = G.BBT;
  return 'The ' + ad + ' sub-period brings ' + T.PLANET[ad].t + ' to the foreground' + (hs.length ? ', especially ' + hs.map(h => T.HOUSE[h - 1].split(',')[0]).join(' and ') + ' (it rules the ' + hs.map(B.ordinal).join(' and ') + ')' : '') + '. It sits natally in the ' + B.ordinal(p.house) + ' house' + (p.dignity.score >= 3 ? ' and is ' + p.dignity.label.toLowerCase() + ', which supports its results' : p.dignity.score <= -2 ? ' and is ' + p.dignity.label.toLowerCase() + ', so progress may need patience' : '') + '.';
}
G.BBForecastUI = { render };
})(typeof window !== 'undefined' ? window : globalThis);
