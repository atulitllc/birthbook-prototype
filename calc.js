/* BirthBook calculation core. Real astronomy via astronomy-engine (client-side). */
(function (G) {
'use strict';
const A = G.Astronomy;
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const norm = x => ((x % 360) + 360) % 360;
const DAY = 86400000, YEAR_DAYS = 365.25;
const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const SIGNS_SKT = ['Mesha','Vrishabha','Mithuna','Karka','Simha','Kanya','Tula','Vrishchika','Dhanu','Makara','Kumbha','Meena'];
const SIGN_LORD = ['Mars','Venus','Mercury','Moon','Sun','Mercury','Venus','Mars','Jupiter','Saturn','Saturn','Jupiter'];
const GRAHAS = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];
const ABBR = {Sun:'Su',Moon:'Mo',Mars:'Ma',Mercury:'Me',Jupiter:'Ju',Venus:'Ve',Saturn:'Sa',Rahu:'Ra',Ketu:'Ke',Uranus:'Ur',Neptune:'Ne',Pluto:'Pl',Asc:'As'};
const NAKS = ['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishta','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'];
const DASHA_LORDS = ['Ketu','Venus','Sun','Moon','Mars','Rahu','Jupiter','Saturn','Mercury'];
const DASHA_YEARS = {Ketu:7,Venus:20,Sun:6,Moon:10,Mars:7,Rahu:18,Jupiter:16,Saturn:19,Mercury:17};
const NAK_SPAN = 360 / 27;

function ayanamsaLahiri(time) { // Lahiri (Chitrapaksha), mean, epoch 1956-03-21 per Swiss Ephemeris definition
  const T = time.tt / 36525, T0 = (2435553.5 - 2451545.0) / 36525;
  const p = t => (5028.796195 * t + 1.1054348 * t * t) / 3600;
  return 23.245524743 + p(T) - p(T0);
}
function meanNode(time) { // Meeus 47.7, mean equinox of date
  const T = time.tt / 36525;
  return norm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + T * T * T / 467441 - T * T * T * T / 60616000);
}
function tropLon(name, time) { // apparent geocentric longitude, true equinox of date
  if (name === 'Sun') return A.SunPosition(time).elon;
  if (name === 'Moon') return A.EclipticGeoMoon(time).lon;
  return A.Ecliptic(A.GeoVector(A.Body[name], time, true)).elon;
}
function siderealOf(tropTrue, time) { const tl = A.e_tilt(time); return norm(tropTrue - tl.dpsi / 3600 - ayanamsaLahiri(time)); }
function sidLon(name, time) {
  if (name === 'Rahu') return norm(meanNode(time) - ayanamsaLahiri(time));
  if (name === 'Ketu') return norm(meanNode(time) + 180 - ayanamsaLahiri(time));
  return siderealOf(tropLon(name, time), time);
}
function angles(time, lat, lon) {
  const tl = A.e_tilt(time), eps = tl.tobl * D2R, phi = lat * D2R;
  const ramc = norm(A.SiderealTime(time) * 15 + lon), th = ramc * D2R;
  const asc = norm(Math.atan2(Math.cos(th), -(Math.sin(th) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps))) * R2D);
  const mc = norm(Math.atan2(Math.sin(th), Math.cos(th) * Math.cos(eps)) * R2D);
  return { asc, mc, ramc, eps: tl.tobl, dpsi: tl.dpsi / 3600 };
}
function placidus(ramc, eps, lat, asc, mc) {
  const e = eps * D2R, phi = lat * D2R;
  if (Math.abs(lat) > 66) return null;
  const cusp = (offsetFn) => {
    let lam = norm(ramc + 90);
    for (let i = 0; i < 60; i++) {
      const dec = Math.asin(Math.sin(e) * Math.sin(lam * D2R));
      const x = Math.tan(phi) * Math.tan(dec);
      const ad = Math.asin(Math.max(-1, Math.min(1, x))) * R2D;
      const ra = norm(offsetFn(ad));
      const nl = norm(Math.atan2(Math.sin(ra * D2R), Math.cos(ra * D2R) * Math.cos(e)) * R2D);
      if (Math.abs(nl - lam) < 1e-7) { lam = nl; break; }
      lam = nl;
    }
    return lam;
  };
  const c = new Array(12);
  c[0] = asc; c[9] = mc;
  c[10] = cusp(ad => ramc + (90 + ad) / 3);
  c[11] = cusp(ad => ramc + 2 * (90 + ad) / 3);
  c[1] = cusp(ad => ramc + 180 - 2 * (90 - ad) / 3);
  c[2] = cusp(ad => ramc + 180 - (90 - ad) / 3);
  c[3] = norm(mc + 180); c[4] = norm(c[10] + 180); c[5] = norm(c[11] + 180);
  c[6] = norm(asc + 180); c[7] = norm(c[1] + 180); c[8] = norm(c[2] + 180);
  return c;
}
const signOf = L => Math.floor(norm(L) / 30);
const degIn = L => norm(L) % 30;
function nakOf(L) { const i = Math.floor(norm(L) / NAK_SPAN); const within = norm(L) - i * NAK_SPAN; return { index: i, name: NAKS[i], pada: Math.floor(within / (NAK_SPAN / 4)) + 1, lord: DASHA_LORDS[i % 9], frac: within / NAK_SPAN }; }
function dms(x) { x = Math.abs(x); let d = Math.floor(x), m = Math.floor((x - d) * 60), s = Math.round(((x - d) * 60 - m) * 60); if (s === 60) { s = 0; m++; } if (m === 60) { m = 0; d++; } return d + '\u00b0' + String(m).padStart(2, '0') + '\u2032' + String(s).padStart(2, '0') + '\u2033'; }

// Divisional charts (Parashari)
function varga(L, n) {
  L = norm(L); const s = signOf(L), d = degIn(L), odd = s % 2 === 0;
  switch (n) {
    case 1: return s;
    case 2: { const first = d < 15; return odd ? (first ? 4 : 3) : (first ? 3 : 4); }
    case 3: return (s + [0, 4, 8][Math.floor(d / 10)]) % 12;
    case 7: { const p = Math.floor(d / (30 / 7)); return ((odd ? s : s + 6) + p) % 12; }
    case 9: return Math.floor(L / (30 / 9)) % 12;
    case 10: { const p = Math.floor(d / 3); return ((odd ? s : s + 8) + p) % 12; }
    case 12: return (s + Math.floor(d / 2.5)) % 12;
    case 60: return (s + Math.floor(d * 2)) % 12;
  }
}
const VARGAS = [{n:1,name:'Rashi (D1)',area:'the whole life; body and overall destiny'},{n:2,name:'Hora (D2)',area:'wealth and resources'},{n:3,name:'Drekkana (D3)',area:'siblings, courage and initiative'},{n:7,name:'Saptamsa (D7)',area:'children and creativity'},{n:9,name:'Navamsa (D9)',area:'marriage, dharma and inner strength of planets'},{n:10,name:'Dasamsa (D10)',area:'career and public standing'},{n:12,name:'Dwadasamsa (D12)',area:'parents and lineage'},{n:60,name:'Shashtiamsa (D60)',area:'past karma; very birth-time sensitive'}];

// Dignity and relationships
const EXALT = {Sun:0,Moon:1,Mars:9,Mercury:5,Jupiter:3,Venus:11,Saturn:6};
const OWN = {Sun:[4],Moon:[3],Mars:[0,7],Mercury:[2,5],Jupiter:[8,11],Venus:[1,6],Saturn:[9,10]};
const MT = {Sun:[4,0,20],Moon:[1,3,30],Mars:[0,0,12],Mercury:[5,15,20],Jupiter:[8,0,10],Venus:[6,0,15],Saturn:[10,0,20]};
const FRIENDS = {Sun:{f:['Moon','Mars','Jupiter'],e:['Venus','Saturn']},Moon:{f:['Sun','Mercury'],e:[]},Mars:{f:['Sun','Moon','Jupiter'],e:['Mercury']},Mercury:{f:['Sun','Venus'],e:['Moon']},Jupiter:{f:['Sun','Moon','Mars'],e:['Mercury','Venus']},Venus:{f:['Mercury','Saturn'],e:['Sun','Moon']},Saturn:{f:['Mercury','Venus'],e:['Sun','Moon','Mars']}};
function relation(p, q) { if (p === q) return 'own'; const r = FRIENDS[p]; if (!r) return 'neutral'; return r.f.includes(q) ? 'friend' : r.e.includes(q) ? 'enemy' : 'neutral'; }
function dignity(name, L) {
  if (name === 'Rahu' || name === 'Ketu') return { label: 'Node (no classical rulership)', score: 0 };
  const s = signOf(L), d = degIn(L);
  if (EXALT[name] === s) return { label: 'Exalted', score: 5 };
  if ((EXALT[name] + 6) % 12 === s) return { label: 'Debilitated', score: -5 };
  const mt = MT[name]; if (mt[0] === s && d >= mt[1] && d < mt[2]) return { label: 'Moolatrikona', score: 4 };
  if (OWN[name].includes(s)) return { label: 'Own sign', score: 3 };
  const rel = relation(name, SIGN_LORD[s]);
  return rel === 'friend' ? { label: 'Friendly sign', score: 1 } : rel === 'enemy' ? { label: 'Enemy sign', score: -2 } : { label: 'Neutral sign', score: 0 };
}
const COMBUST = {Moon:12,Mars:17,Mercury:14,Jupiter:11,Venus:10,Saturn:15};
const ASPECTS = {Sun:[7],Moon:[7],Mercury:[7],Venus:[7],Mars:[4,7,8],Jupiter:[5,7,9],Saturn:[3,7,10],Rahu:[5,7,9],Ketu:[5,7,9]};

function computeChart(opts) {
  const { utcMs, lat, lon } = opts;
  const time = A.MakeTime(new Date(utcMs));
  const ay = ayanamsaLahiri(time);
  const ang = angles(time, lat, lon);
  const ascSid = norm(ang.asc - ang.dpsi - ay);
  const lagna = signOf(ascSid);
  const t1 = A.MakeTime(new Date(utcMs - DAY / 2)), t2 = A.MakeTime(new Date(utcMs + DAY / 2));
  const planets = {};
  for (const n of GRAHAS) {
    const L = sidLon(n, time);
    let speed = norm(sidLon(n, t2) - sidLon(n, t1) + 180) - 180;
    const retro = n === 'Rahu' || n === 'Ketu' ? true : speed < 0;
    const s = signOf(L);
    planets[n] = { name: n, abbr: ABBR[n], lon: L, sign: s, deg: degIn(L), speed, retro, house: (s - lagna + 12) % 12 + 1, nak: nakOf(L), dignity: dignity(n, L) };
  }
  const sunL = planets.Sun.lon;
  for (const n of Object.keys(COMBUST)) { const p = planets[n]; const orb = (n === 'Mercury' && p.retro) ? 12 : (n === 'Venus' && p.retro) ? 8 : COMBUST[n]; const sep = Math.abs(norm(p.lon - sunL + 180) - 180); p.combust = n !== 'Moon' && sep < orb; p.sunSep = sep; }
  planets.Sun.combust = false;
  // Western (tropical, true equinox)
  const west = {};
  for (const n of ['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto']) {
    const L = tropLon(n, time); const sp = norm(tropLon(n, t2) - tropLon(n, t1) + 180) - 180;
    west[n] = { name: n, lon: L, sign: signOf(L), deg: degIn(L), retro: sp < 0 };
  }
  west.Node = { name: 'North Node', lon: norm(meanNode(time) + ang.dpsi), sign: signOf(meanNode(time)), deg: degIn(meanNode(time)), retro: true };
  const cusps = placidus(ang.ramc, ang.eps, lat, ang.asc, ang.mc);
  const chart = { opts, time, utcMs, ayanamsa: ay, ascSid, ascTrop: ang.asc, mcTrop: ang.mc, lagna, lagnaDeg: degIn(ascSid), ascNak: nakOf(ascSid), planets, west, cusps: cusps || Array.from({length:12},(_,i)=>norm(signOf(ang.asc)*30+i*30)), houseSystem: cusps ? 'Placidus' : 'Whole Sign (Placidus undefined above 66\u00b0 latitude)' };
  for (const k in west) { const L = west[k].lon; let h = 12; for (let i = 0; i < 12; i++) { const a = chart.cusps[i], b = chart.cusps[(i + 1) % 12]; if (norm(L - a) < norm(b - a)) { h = i + 1; break; } } west[k].house = h; }
  chart.dasha = vimshottari(planets.Moon.lon, utcMs);
  chart.panchang = panchang(chart);
  chart.ashtaka = ashtakavarga(chart);
  return chart;
}

// Vimshottari
function subPeriods(lord, startMs, lengthDays) {
  const i0 = DASHA_LORDS.indexOf(lord), out = []; let t = startMs;
  for (let k = 0; k < 9; k++) { const l = DASHA_LORDS[(i0 + k) % 9]; const len = lengthDays * DASHA_YEARS[l] / 120; out.push({ lord: l, start: t, end: t + len * DAY }); t += len * DAY; }
  return out;
}
function vimshottari(moonL, birthMs) {
  const nk = nakOf(moonL), lord = nk.lord, yrs = DASHA_YEARS[lord];
  const firstStart = birthMs - nk.frac * yrs * YEAR_DAYS * DAY;
  const out = []; let i0 = DASHA_LORDS.indexOf(lord), t = firstStart;
  for (let k = 0; k < 10; k++) {
    const l = DASHA_LORDS[(i0 + k) % 9], len = DASHA_YEARS[l] * YEAR_DAYS;
    const md = { lord: l, start: t, end: t + len * DAY };
    md.antar = subPeriods(l, t, len).map(a => ({ ...a, pratyantar: subPeriods(a.lord, a.start, (a.end - a.start) / DAY) }));
    out.push(md); t = md.end;
    if (t > birthMs + 121 * YEAR_DAYS * DAY) break;
  }
  return { balanceYears: (1 - nk.frac) * yrs, startLord: lord, list: out };
}
function currentDasha(dasha, ms) {
  const md = dasha.list.find(d => ms >= d.start && ms < d.end); if (!md) return null;
  const ad = md.antar.find(a => ms >= a.start && ms < a.end); const pd = ad && ad.pratyantar.find(p => ms >= p.start && ms < p.end);
  return { md, ad, pd };
}

// Panchang
const TITHIS = ['Pratipada','Dwitiya','Tritiya','Chaturthi','Panchami','Shashthi','Saptami','Ashtami','Navami','Dashami','Ekadashi','Dwadashi','Trayodashi','Chaturdashi'];
const YOGAS = ['Vishkambha','Priti','Ayushman','Saubhagya','Shobhana','Atiganda','Sukarma','Dhriti','Shula','Ganda','Vriddhi','Dhruva','Vyaghata','Harshana','Vajra','Siddhi','Vyatipata','Variyan','Parigha','Shiva','Siddha','Sadhya','Shubha','Shukla','Brahma','Indra','Vaidhriti'];
const KARANAS = ['Bava','Balava','Kaulava','Taitila','Gara','Vanija','Vishti'];
const VARAS = ['Ravivara (Sunday)','Somavara (Monday)','Mangalavara (Tuesday)','Budhavara (Wednesday)','Guruvara (Thursday)','Shukravara (Friday)','Shanivara (Saturday)'];
const GANA = 'DMRMDMDDRRMMDRDRDRRMMDRRMMD';
const GANA_N = {D:'Deva (divine)',M:'Manushya (human)',R:'Rakshasa (fierce)'};
const NADI6 = ['Adi (Vata)','Madhya (Pitta)','Antya (Kapha)','Antya (Kapha)','Madhya (Pitta)','Adi (Vata)'];
const YONI = ['Horse','Elephant','Sheep','Serpent','Serpent','Dog','Cat','Sheep','Cat','Rat','Rat','Cow','Buffalo','Tiger','Buffalo','Tiger','Deer','Deer','Dog','Monkey','Mongoose','Monkey','Lion','Horse','Lion','Cow','Elephant'];
const VARNA = s => ['Kshatriya','Vaishya','Shudra','Brahmin'][[0,1,2,3,0,1,2,3,0,1,2,3][s]];
function panchang(ch) {
  const sun = ch.planets.Sun.lon, moon = ch.planets.Moon.lon, diff = norm(moon - sun);
  const ti = Math.floor(diff / 12); // 0..29
  const paksha = ti < 15 ? 'Shukla' : 'Krishna';
  const tName = ti === 14 ? 'Purnima' : ti === 29 ? 'Amavasya' : TITHIS[ti % 15];
  const ki = Math.floor(diff / 6); const karana = ki === 0 ? 'Kimstughna' : ki >= 57 ? ['Shakuni','Chatushpada','Naga'][ki - 57] : KARANAS[(ki - 1) % 7];
  const yi = Math.floor(norm(sun + moon) / NAK_SPAN);
  // Vara: Vedic day runs sunrise to sunrise
  const o = ch.opts; const localMidnightUtc = Date.UTC(o.y, o.m - 1, o.d) - o.offsetMin * 60000;
  let weekday = new Date(Date.UTC(o.y, o.m - 1, o.d)).getUTCDay(), sunrise = null;
  try { const r = A.SearchRiseSet(A.Body.Sun, new A.Observer(o.lat, o.lon, 0), +1, A.MakeTime(new Date(localMidnightUtc)), 1); if (r) { sunrise = r.date.getTime(); if (ch.utcMs < sunrise) weekday = (weekday + 6) % 7; } } catch (e) {}
  const nk = ch.planets.Moon.nak;
  return { tithi: paksha + ' ' + tName, tithiNum: ti + 1, paksha, vara: VARAS[weekday], weekday, sunrise, nakshatra: nk.name + ' (pada ' + nk.pada + ')', yoga: YOGAS[yi], karana,
    varna: VARNA(ch.planets.Moon.sign), gana: GANA_N[GANA[nk.index]], yoni: YONI[nk.index], nadi: NADI6[nk.index % 6], vashya: ['Chatushpada','Chatushpada','Manava','Jalachara','Vanachara','Manava','Manava','Keeta','Manava/Chatushpada','Chatushpada/Jalachara','Manava','Jalachara'][ch.planets.Moon.sign] };
}

// Ashtakavarga (Parashari bindu tables). Order of references: Sun Moon Mars Mercury Jupiter Venus Saturn Lagna
const AV = {
 Sun:[[1,2,4,7,8,9,10,11],[3,6,10,11],[1,2,4,7,8,9,10,11],[3,5,6,9,10,11,12],[5,6,9,11],[6,7,12],[1,2,4,7,8,9,10,11],[3,4,6,10,11,12]],
 Moon:[[3,6,7,8,10,11],[1,3,6,7,10,11],[2,3,5,6,9,10,11],[1,3,4,5,7,8,10,11],[1,4,7,8,10,11,12],[3,4,5,7,9,10,11],[3,5,6,11],[3,6,10,11]],
 Mars:[[3,5,6,10,11],[3,6,11],[1,2,4,7,8,10,11],[3,5,6,11],[6,10,11,12],[6,8,11,12],[1,4,7,8,9,10,11],[1,3,6,10,11]],
 Mercury:[[5,6,9,11,12],[2,4,6,8,10,11],[1,2,4,7,8,9,10,11],[1,3,5,6,9,10,11,12],[6,8,11,12],[1,2,3,4,5,8,9,11],[1,2,4,7,8,9,10,11],[1,2,4,6,8,10,11]],
 Jupiter:[[1,2,3,4,7,8,9,10,11],[2,5,7,9,11],[1,2,4,7,8,10,11],[1,2,4,5,6,9,10,11],[1,2,3,4,7,8,10,11],[2,5,6,9,10,11],[3,5,6,12],[1,2,4,5,6,7,9,10,11]],
 Venus:[[8,11,12],[1,2,3,4,5,8,9,11,12],[3,5,6,9,11,12],[3,5,6,9,11],[5,8,9,10,11],[1,2,3,4,5,8,9,10,11],[3,4,5,8,9,10,11],[1,2,3,4,5,8,9,11]],
 Saturn:[[1,2,4,7,8,10,11],[3,6,11],[3,5,6,10,11,12],[6,8,9,10,11,12],[5,6,11,12],[6,11,12],[3,5,6,11],[1,3,4,6,10,11]]
};
function ashtakavarga(ch) {
  const refs = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn'].map(n => ch.planets[n].sign).concat([ch.lagna]);
  const bav = {}, sav = new Array(12).fill(0);
  for (const p in AV) { const row = new Array(12).fill(0); AV[p].forEach((houses, ri) => houses.forEach(h => { row[(refs[ri] + h - 1) % 12]++; })); bav[p] = row; row.forEach((v, i) => sav[i] += v); }
  return { bav, sav };
}

// Houses, lords, aspects, yogas, doshas
const houseOfSign = (ch, s) => (s - ch.lagna + 12) % 12 + 1;
const signOfHouse = (ch, h) => (ch.lagna + h - 1) % 12;
const lordOfHouse = (ch, h) => SIGN_LORD[signOfHouse(ch, h)];
function aspectedSigns(ch, name) { const p = ch.planets[name]; return ASPECTS[name].map(k => (p.sign + k - 1) % 12); }
function aspectsOnSign(ch, s, include = GRAHAS) { return include.filter(n => aspectedSigns(ch, n).includes(s)); }
const relFrom = (fromSign, sign) => (sign - fromSign + 12) % 12 + 1;
function bhavas(ch) {
  return Array.from({ length: 12 }, (_, i) => { const h = i + 1, s = signOfHouse(ch, h), lord = SIGN_LORD[s];
    return { house: h, sign: s, lord, lordHouse: ch.planets[lord].house, occupants: GRAHAS.filter(n => ch.planets[n].sign === s), aspectedBy: aspectsOnSign(ch, s, ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn']), sav: ch.ashtaka.sav[s] }; });
}
function related(ch, a, b) { // conjunction, mutual aspect, or sign exchange
  const pa = ch.planets[a], pb = ch.planets[b];
  if (pa.sign === pb.sign) return 'conjunct';
  if (OWN[a] && OWN[b] && OWN[a].includes(pb.sign) && OWN[b].includes(pa.sign)) return 'exchange signs';
  if (aspectedSigns(ch, a).includes(pb.sign) && aspectedSigns(ch, b).includes(pa.sign)) return 'mutually aspect';
  return null;
}
function yogas(ch) {
  const P = ch.planets, out = [], add = (name, type, present, why) => out.push({ name, type, present, why });
  const kendraFromMoon = [1,4,7,10].map(k => (P.Moon.sign + k - 1) % 12);
  add('Gaja Kesari', 'Fortune', kendraFromMoon.includes(P.Jupiter.sign), 'Jupiter is ' + ordinal(relFrom(P.Moon.sign, P.Jupiter.sign)) + ' from the Moon (needs 1st, 4th, 7th or 10th).');
  add('Budhaditya', 'Intellect', P.Sun.sign === P.Mercury.sign, P.Sun.sign === P.Mercury.sign ? 'Sun and Mercury share ' + SIGNS[P.Sun.sign] + (P.Mercury.combust ? ' (Mercury is combust, so the yoga is softer).' : '.') : 'Sun and Mercury are in different signs.');
  add('Chandra-Mangala', 'Wealth', P.Moon.sign === P.Mars.sign || relFrom(P.Moon.sign, P.Mars.sign) === 7, 'Moon and Mars ' + (P.Moon.sign === P.Mars.sign ? 'are conjunct.' : relFrom(P.Moon.sign, P.Mars.sign) === 7 ? 'oppose each other.' : 'are not conjunct or opposed.'));
  const PM = {Mars:'Ruchaka',Mercury:'Bhadra',Jupiter:'Hamsa',Venus:'Malavya',Saturn:'Shasha'};
  for (const n in PM) { const p = P[n], ok = [1,4,7,10].includes(p.house) && (EXALT[n] === p.sign || OWN[n].includes(p.sign)); add(PM[n] + ' (Pancha Mahapurusha)', 'Greatness', ok, n + ' is in ' + SIGNS[p.sign] + ', house ' + p.house + ' (needs own/exalted sign in a kendra).'); }
  const kendraL = [...new Set([1,4,7,10].map(h => lordOfHouse(ch, h)))], trikL = [...new Set([1,5,9].map(h => lordOfHouse(ch, h)))];
  const raj = [];
  const seen = new Set(); for (const k of kendraL) for (const t of trikL) { if (k === t) continue; const key = [k, t].sort().join('|'); if (seen.has(key)) continue; seen.add(key); const r = related(ch, k, t); if (r) raj.push(k + ' & ' + t + ' ' + r); }
  const yk = GRAHAS.slice(0,7).filter(n => { const hs = [1,2,3,4,5,6,7,8,9,10,11,12].filter(h => lordOfHouse(ch, h) === n); return hs.some(h => [4,7,10].includes(h)) && hs.some(h => [5,9].includes(h)); });
  add('Raja Yoga (kendra\u2013trikona lords)', 'Power', raj.length > 0, raj.length ? [...new Set(raj)].join('; ') + '.' : 'No kendra lord is joined with a trikona lord by conjunction, exchange or mutual aspect.');
  add('Yogakaraka planet', 'Power', yk.length > 0, yk.length ? yk.join(', ') + ' rules both a kendra and a trikona for ' + SIGNS[ch.lagna] + ' lagna.' : 'No single planet rules both a kendra and a trikona for this lagna.');
  const dl = [...new Set([2,5,9,11].map(h => lordOfHouse(ch, h)))], dh = [];
  for (let i = 0; i < dl.length; i++) for (let j = i + 1; j < dl.length; j++) { const r = related(ch, dl[i], dl[j]); if (r) dh.push(dl[i] + ' & ' + dl[j] + ' ' + r); }
  add('Dhana Yoga', 'Wealth', dh.length > 0, dh.length ? 'Lords of wealth houses (2, 5, 9, 11): ' + dh.join('; ') + '.' : 'Lords of 2, 5, 9 and 11 are not linked.');
  const vip = [6,8,12].filter(h => [6,8,12].includes(P[lordOfHouse(ch, h)].house));
  add('Viparita Raja Yoga', 'Resilience', vip.length > 0, vip.length ? 'Lord of ' + vip.map(ordinal).join(', ') + ' sits in a dusthana (6/8/12).' : 'No dusthana lord sits in another dusthana.');
  const nb = GRAHAS.slice(0,7).filter(n => P[n].dignity.label === 'Debilitated').filter(n => { const disp = P[SIGN_LORD[P[n].sign]]; return [1,4,7,10].includes(disp.house) || [1,4,7,10].includes(relFrom(P.Moon.sign, disp.sign)); });
  add('Neecha Bhanga Raja Yoga', 'Resilience', nb.length > 0, nb.length ? nb.join(', ') + ' is debilitated but its dispositor is in a kendra from lagna or Moon.' : 'No debilitation is cancelled this way (or none is debilitated).');
  const around = n => !['Sun','Rahu','Ketu','Moon'].includes(n);
  const in2 = GRAHAS.filter(n => around(n) && relFrom(P.Moon.sign, P[n].sign) === 2), in12 = GRAHAS.filter(n => around(n) && relFrom(P.Moon.sign, P[n].sign) === 12);
  add('Sunapha', 'Self-made', in2.length > 0 && in12.length === 0, in2.length ? in2.join(', ') + ' in the 2nd from Moon.' : 'Nothing in 2nd from Moon.');
  add('Anapha', 'Charisma', in12.length > 0 && in2.length === 0, in12.length ? in12.join(', ') + ' in the 12th from Moon.' : 'Nothing in 12th from Moon.');
  add('Durudhara', 'Comfort', in2.length > 0 && in12.length > 0, 'Planets on both sides of the Moon: ' + (in2.length && in12.length ? 'yes' : 'no') + '.');
  const kem = in2.length === 0 && in12.length === 0; const kemCancel = GRAHAS.some(n => around(n) && ([1,4,7,10].includes(P[n].house) || [1,4,7,10].includes(relFrom(P.Moon.sign, P[n].sign))));
  add('Kemadruma (challenging)', 'Caution', kem && !kemCancel, kem ? (kemCancel ? 'Formed but cancelled: a planet occupies a kendra.' : 'No planets flank the Moon and no kendra cancellation.') : 'Not formed: the Moon has planetary support.');
  const adhi = ['Mercury','Jupiter','Venus'].filter(n => [6,7,8].includes(relFrom(P.Moon.sign, P[n].sign)));
  add('Adhi Yoga', 'Leadership', adhi.length >= 2, adhi.length ? adhi.join(', ') + ' in 6/7/8 from Moon (' + adhi.length + ' of 3).' : 'No benefic in 6/7/8 from Moon.');
  const amala = ['Mercury','Jupiter','Venus'].filter(n => P[n].house === 10 || relFrom(P.Moon.sign, P[n].sign) === 10);
  add('Amala Yoga', 'Reputation', amala.length > 0, amala.length ? amala.join(', ') + ' in the 10th from lagna or Moon.' : 'No natural benefic in the 10th.');
  return out;
}
function ordinal(n) { const s = ['th','st','nd','rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }

function manglik(ch) {
  const P = ch.planets, m = P.Mars, DH = [1,2,4,7,8,12];
  const refs = [['Lagna', ch.lagna], ['Moon', P.Moon.sign], ['Venus', P.Venus.sign]].map(([r, s]) => { const h = relFrom(s, m.sign); return { ref: r, house: h, dosha: DH.includes(h) }; });
  const count = refs.filter(r => r.dosha).length;
  const hL = refs[0].house, cancel = [];
  const chk = (ok, text) => cancel.push({ ok, text });
  chk(OWN.Mars.includes(m.sign) || EXALT.Mars === m.sign, 'Mars in its own sign (Aries/Scorpio) or exalted (Capricorn). Mars is in ' + SIGNS[m.sign] + '.');
  const jupAsp = P.Jupiter.sign === m.sign || aspectedSigns(ch, 'Jupiter').includes(m.sign);
  chk(jupAsp, 'Jupiter conjoins or aspects Mars. ' + (jupAsp ? 'It does.' : 'It does not.'));
  chk(P.Moon.sign === m.sign, 'Mars conjunct the Moon (Chandra-Mangala) softens the dosha. ' + (P.Moon.sign === m.sign ? 'Present.' : 'Not present.'));
  const ex = {2:[2,5],4:[0,7],7:[3,9],8:[8,11],12:[1,6]};
  chk(!!(ex[hL] && ex[hL].includes(m.sign)), 'House-specific exception (2nd in Gemini/Virgo, 4th in Aries/Scorpio, 7th in Cancer/Capricorn, 8th in Sagittarius/Pisces, 12th in Taurus/Libra). Mars is ' + ordinal(hL) + ' from lagna in ' + SIGNS[m.sign] + '.');
  chk([4,10].includes(m.sign), 'Mars in Leo or Aquarius (cited exception in some texts). Mars is in ' + SIGNS[m.sign] + '.');
  const benAsp = ['Venus','Mercury'].filter(n => P[n].sign === m.sign);
  chk(benAsp.length > 0, 'Mars conjunct a natural benefic (Venus/Mercury). ' + (benAsp.length ? benAsp.join(', ') + ' present.' : 'None.'));
  const nCancel = cancel.filter(c => c.ok).length;
  let verdict = count === 0 ? 'No' : (nCancel > 0 || count === 1) ? 'Partial' : 'Yes';
  const severity = count === 0 ? 'None' : nCancel > 0 ? 'Low (cancellation applies)' : count >= 2 && refs[0].dosha ? 'High' : 'Low';
  return { refs, count, verdict, severity, cancel, marsSign: m.sign };
}
const KS_TYPES = ['Anant','Kulik','Vasuki','Shankhpal','Padma','Mahapadma','Takshak','Karkotak','Shankhachud','Ghatak','Vishdhar','Sheshnag'];
function kaalSarp(ch) {
  const P = ch.planets, r = P.Rahu.lon;
  const seven = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn'];
  const off = seven.map(n => ({ n, a: norm(P[n].lon - r) }));
  const inA = off.filter(o => o.a < 180).map(o => o.n), inB = off.filter(o => o.a > 180).map(o => o.n);
  let kind = 'None', outside = [];
  if (inA.length === 7) kind = 'Full (Kaal Sarp: planets from Rahu to Ketu)';
  else if (inB.length === 7) kind = 'Full (Kaal Amrit: planets from Ketu to Rahu)';
  else if (inA.length === 6 || inB.length === 6) { kind = 'Partial'; outside = inA.length === 6 ? inB : inA; }
  const nodeConj = seven.filter(n => P[n].sign === P.Rahu.sign || P[n].sign === P.Ketu.sign);
  const present = kind !== 'None';
  return { present, kind, verdict: kind.startsWith('Full') ? 'Yes' : kind === 'Partial' ? 'Partial' : 'No', outside, rahuHouse: P.Rahu.house, type: KS_TYPES[P.Rahu.house - 1], nodeConj, arcA: inA, arcB: inB };
}
function pitra(ch) {
  const P = ch.planets, f = [];
  const t = (ok, text) => f.push({ ok, text });
  t(P.Sun.sign === P.Rahu.sign || P.Sun.sign === P.Ketu.sign, 'Sun conjunct Rahu or Ketu (eclipse-type affliction to the Sun).');
  t(P.Sun.sign === P.Saturn.sign, 'Sun conjunct Saturn.');
  const ninth = GRAHAS.filter(n => P[n].house === 9 && ['Rahu','Ketu','Saturn'].includes(n));
  t(ninth.length > 0, '9th house (ancestors, father) occupied by ' + (ninth.length ? ninth.join(', ') : 'Rahu/Ketu/Saturn: none') + '.');
  const l9 = lordOfHouse(ch, 9);
  t(P[l9].sign === P.Rahu.sign || P[l9].sign === P.Ketu.sign, '9th lord (' + l9 + ') conjunct Rahu or Ketu.');
  t([6,8,12].includes(P[l9].house) && P[l9].dignity.score < 0, '9th lord weak in a dusthana.');
  const n = f.filter(x => x.ok).length;
  return { factors: f, verdict: n >= 2 ? 'Yes' : n === 1 ? 'Partial' : 'No', severity: n >= 3 ? 'High' : n >= 1 ? 'Low' : 'None', lord9: l9 };
}
// Saturn sign ingresses (sidereal) for Sade Sati
function ingresses(name, fromMs, toMs, stepDays) {
  const out = []; let t = fromMs, s = signOf(sidLon(name, A.MakeTime(new Date(t))));
  while (t < toMs) {
    const t2 = t + stepDays * DAY, s2 = signOf(sidLon(name, A.MakeTime(new Date(t2))));
    if (s2 !== s) { let a = t, b = t2; while (b - a > 3600000) { const mid = (a + b) / 2; if (signOf(sidLon(name, A.MakeTime(new Date(mid)))) === s) a = mid; else b = mid; } out.push({ t: b, from: s, to: s2 }); s = s2; }
    t = t2;
  }
  return out;
}
function sadeSati(ch, years = 100) {
  const from = ch.utcMs - 3 * YEAR_DAYS * DAY, to = ch.utcMs + years * YEAR_DAYS * DAY;
  const ing = ingresses('Saturn', from, to, 4);
  const moon = ch.planets.Moon.sign, ph = { [(moon + 11) % 12]: 1, [moon]: 2, [(moon + 1) % 12]: 3 };
  const segs = []; let curS = signOf(sidLon('Saturn', A.MakeTime(new Date(from)))), curT = from;
  for (const g of ing) { segs.push({ sign: curS, start: curT, end: g.t }); curS = g.to; curT = g.t; }
  segs.push({ sign: curS, start: curT, end: to });
  const cycles = []; let cur = null;
  for (const sg of segs) {
    const p = ph[sg.sign];
    if (p) { if (!cur) { cur = { start: sg.start, phases: {} }; cycles.push(cur); } cur.end = sg.end; const x = cur.phases[p] || (cur.phases[p] = { start: sg.start, end: sg.end }); x.end = sg.end; }
    else if (cur) { // short retrograde dips out of the window stay inside the same cycle
      const back = sg.end - sg.start < 1.2 * YEAR_DAYS * DAY; if (!back) cur = null; }
  }
  const dhaiya = segs.filter(sg => [3, 7].includes(relFrom(moon, sg.sign) - 1)).map(sg => ({ ...sg, kind: relFrom(moon, sg.sign) === 4 ? 'Kantaka (4th from Moon)' : 'Ashtama (8th from Moon)' }));
  return { cycles: cycles.filter(c => c.end > ch.utcMs - 2.5 * YEAR_DAYS * DAY), dhaiya, moonSign: moon };
}
function transitsAt(ch, ms) {
  const t = A.MakeTime(new Date(ms)), out = {};
  for (const n of ['Sun','Mars','Jupiter','Saturn','Rahu','Ketu']) { const L = sidLon(n, t), s = signOf(L); out[n] = { lon: L, sign: s, house: houseOfSign(ch, s), fromMoon: relFrom(ch.planets.Moon.sign, s), sav: ch.ashtaka.sav[s] }; }
  return out;
}
// Western aspects
const W_ASP = [{n:'Conjunction',a:0,o:8,g:'\u260c'},{n:'Sextile',a:60,o:5,g:'\u26b9'},{n:'Square',a:90,o:7,g:'\u25a1'},{n:'Trine',a:120,o:7,g:'\u25b3'},{n:'Opposition',a:180,o:8,g:'\u260d'}];
function westAspects(ch) {
  const pts = Object.values(ch.west).filter(p => p.name !== 'North Node').concat([{ name: 'Ascendant', lon: ch.ascTrop }, { name: 'Midheaven', lon: ch.mcTrop }]);
  const out = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    if (pts[i].name === 'Ascendant' && pts[j].name === 'Midheaven') continue;
    const sep = Math.abs(norm(pts[i].lon - pts[j].lon + 180) - 180);
    for (const a of W_ASP) if (Math.abs(sep - a.a) <= a.o) out.push({ a: pts[i].name, b: pts[j].name, type: a.n, glyph: a.g, orb: Math.abs(sep - a.a) });
  }
  return out.sort((x, y) => x.orb - y.orb);
}
// Numerology
function reduceNum(n) { while (n > 9 && ![11, 22, 33].includes(n)) n = String(n).split('').reduce((a, b) => a + +b, 0); return n; }
function numerology(name, y, m, d) {
  const lifePath = reduceNum(reduceNum(y) + reduceNum(m) + reduceNum(d));
  const val = c => { const i = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(c); return i < 0 ? 0 : (i % 9) + 1; };
  const letters = name.toUpperCase().replace(/[^A-Z]/g, '').split('');
  const expression = reduceNum(letters.reduce((a, c) => a + val(c), 0));
  const soul = reduceNum(letters.filter(c => 'AEIOU'.includes(c)).reduce((a, c) => a + val(c), 0));
  const personality = reduceNum(letters.filter(c => !'AEIOU'.includes(c)).reduce((a, c) => a + val(c), 0));
  return { lifePath, expression, soul, personality, birthday: reduceNum(d) };
}
// Time zone helpers (historical offsets from the browser's IANA database)
function tzOffsetMin(tz, utcMs) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const p = {}; for (const x of f.formatToParts(new Date(utcMs))) p[x.type] = x.value;
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return Math.round((asUtc - Math.floor(utcMs / 1000) * 1000) / 60000 * 100) / 100;
}
function localToUtc(tz, y, m, d, hh, mi) {
  const guess = Date.UTC(y, m - 1, d, hh, mi);
  let off = tzOffsetMin(tz, guess); let t = guess - off * 60000;
  const off2 = tzOffsetMin(tz, t); if (off2 !== off) { t = guess - off2 * 60000; off = off2; }
  return { utcMs: t, offsetMin: off };
}
G.BB = { A, SIGNS, SIGNS_SKT, SIGN_LORD, GRAHAS, ABBR, NAKS, DASHA_LORDS, DASHA_YEARS, VARGAS, KS_TYPES, W_ASP, EXALT, OWN, ASPECTS, norm, signOf, degIn, nakOf, dms, varga, computeChart, currentDasha, bhavas, yogas, manglik, kaalSarp, pitra, sadeSati, transitsAt, westAspects, numerology, tzOffsetMin, localToUtc, ordinal, relFrom, lordOfHouse, signOfHouse, aspectedSigns, ayanamsaLahiri, sidLon, ingresses, YEAR_DAYS, DAY };
})(typeof window !== 'undefined' ? window : globalThis);
