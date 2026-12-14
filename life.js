/* BirthBook life readings: combines the rule library (lifedata.js) with the computed chart. */
(function (G) {
'use strict';
function build(ch) {
  const B = G.BB, X = G.BBL, T = G.BBT, S = B.SIGNS, P = ch.planets, Lg = ch.lagna, ord = B.ordinal;
  const GR = B.GRAHAS, VIS = GR.slice(0, 7), MAL = ['Saturn', 'Mars', 'Rahu', 'Ketu'];
  const lord = h => B.lordOfHouse(ch, h), sOfH = h => B.signOfHouse(ch, h);
  const occ = h => GR.filter(n => P[n].house === h);
  const conj = n => GR.filter(x => x !== n && P[x].sign === P[n].sign);
  const aspBy = sign => VIS.filter(n => P[n].sign !== sign && B.aspectedSigns(ch, n).includes(sign));
  const hasDig = (n, s) => n === 'Rahu' || n === 'Ketu' ? '' : B.EXALT[n] === s ? 'exalted' : (B.EXALT[n] + 6) % 12 === s ? 'debilitated' : B.OWN[n].includes(s) ? 'own sign' : '';
  const facts = [];
  const fact = (w, t) => facts.push({ w, t });
  const para = (t, why) => ({ t, why });
  const list = a => a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  function afflict(n) {
    const p = P[n], r = [];
    if (p.dignity.label === 'Debilitated') r.push('debilitated');
    if (p.dignity.label === 'Enemy sign') r.push('in an enemy sign');
    if (p.combust) r.push('combust');
    const cm = conj(n).filter(x => MAL.includes(x) && x !== n); if (cm.length) r.push('conjunct ' + list(cm));
    const am = aspBy(p.sign).filter(x => (x === 'Saturn' || x === 'Mars') && x !== n); if (am.length) r.push('aspected by ' + list(am));
    if ([6, 8, 12].includes(p.house)) r.push('in the ' + ord(p.house) + ' house');
    return r;
  }
  const AF = {}; GR.forEach(n => AF[n] = afflict(n));
  const strong = n => ['Exalted', 'Moolatrikona', 'Own sign'].includes(P[n].dignity.label) && !P[n].combust;
  const pih = n => X.PIH[n][P[n].house - 1];
  const why = (...a) => a.filter(Boolean).join('; ');
  const pdesc = n => n + ' in ' + S[P[n].sign] + ', ' + ord(P[n].house) + ' house' + (P[n].dignity.label && !/Neutral|Node/.test(P[n].dignity.label) ? ' (' + P[n].dignity.label.toLowerCase() + ')' : '') + (P[n].combust ? ', combust' : '') + (P[n].retro && n !== 'Rahu' && n !== 'Ketu' ? ', retrograde' : '');
  const conjText = (n, tag) => { const out = []; for (const c of X.CONJ) { if ((c[0] === n || c[1] === n) && P[c[0]].sign === P[c[1]].sign && c[2].includes(tag)) out.push(para(c[3], c[0] + ' and ' + c[1] + ' together in ' + S[P[c[0]].sign] + ' (' + ord(P[c[0]].house) + ' house)')); } return out; };
  const conjTag = tag => { const out = []; for (const c of X.CONJ) if (P[c[0]].sign === P[c[1]].sign && c[2].includes(tag)) out.push(para(c[3], c[0] + ' and ' + c[1] + ' together in ' + S[P[c[0]].sign] + ' (' + ord(P[c[0]].house) + ' house)')); return out; };
  const occText = (h, skip) => occ(h).filter(n => !(skip || []).includes(n)).map(n => para(pih(n), pdesc(n)));
  const lordIn = (h, tbl) => { const l = lord(h), lh = P[l].house; return para((tbl ? tbl[lh - 1] : X.lordGeneric(h, lh)) + digNote(l), ord(h) + ' lord ' + l + ' in the ' + ord(lh) + ' house (' + S[P[l].sign] + ')'); };
  function digNote(n) { const p = P[n]; let s = ''; if (p.dignity.score >= 3) s += ' Because ' + n + ' is ' + p.dignity.label.toLowerCase() + ', tradition expects these results to come out strongly and constructively.'; else if (p.dignity.score <= -2) s += ' Because ' + n + ' is ' + p.dignity.label.toLowerCase() + ', results tend to arrive with struggle and improve with remedies and maturity.'; if (p.combust) s += ' ' + n + ' is combust, so its independent results are muted by the Sun.'; return s; }
  const agesOf = ms => (ms - ch.utcMs) / (B.YEAR_DAYS * B.DAY);
  const fy = ms => new Date(ms).toLocaleDateString('en-US', { year: 'numeric', month: 'short', timeZone: 'UTC' });
  const NOW = Date.now();
  const ads = []; ch.dasha.list.forEach(md => md.antar.forEach(ad => ads.push({ md: md.lord, ad: ad.lord, start: ad.start, end: ad.end })));
  // ---------- Who you are ----------
  const who = [];
  const lagLord = lord(1), lx = X.LAGNA_X[Lg], lt = T.LAGNA[Lg];
  who.push({ h: 'Core nature and temperament', paras: [
    para(lt.p + ' ' + lx.core + ' ' + lx.path, S[Lg] + ' lagna at ' + B.dms(ch.lagnaDeg)),
    para(X.NAK_X[ch.ascNak.index] + ' Your rising degree falls in this nakshatra, so its qualities colour how you meet the world.', 'Lagna in ' + ch.ascNak.name + ' pada ' + ch.ascNak.pada),
    para(X.L1[P[lagLord].house - 1] + digNote(lagLord), 'Lagna lord ' + pdesc(lagLord))]
    .concat(occText(1)).concat(aspBy(sOfH(1)).length ? [para('Your 1st house is aspected by ' + list(aspBy(sOfH(1))) + '. ' + (aspBy(sOfH(1)).includes('Jupiter') ? 'Jupiter\u2019s gaze on the lagna is a classic protection: tradition says it brings good judgement, recovery from setbacks and respect. ' : '') + (aspBy(sOfH(1)).includes('Saturn') ? 'Saturn\u2019s gaze adds seriousness, a sense of burden early in life and remarkable staying power. ' : '') + (aspBy(sOfH(1)).includes('Mars') ? 'Mars\u2019s gaze adds drive, competitiveness and a short fuse. ' : ''), 'Aspects on the 1st house')] : []) });
  fact(6, X.LAGNA_X[Lg].core.split(';')[0].replace(/\.$/, '') + '.');
  if (occ(1).length) fact(5, occ(1).map(n => n + ' in your 1st house').join(' and ') + ' shapes your personality strongly: ' + pih(occ(1)[0]).split('.')[0].toLowerCase() + '.');
  // Mind
  const mo = P.Moon, pc = ch.panchang, waxing = pc.paksha === 'Shukla';
  const moonParas = [para(T.MOON[mo.sign] + ' ' + X.MOON_X[mo.sign], 'Moon in ' + S[mo.sign]), para(X.NAK_X[mo.nak.index], 'Moon in ' + mo.nak.name + ' pada ' + mo.nak.pada), para(pih('Moon'), pdesc('Moon')),
    para(waxing ? 'You were born under a waxing Moon (' + pc.tithi + '), which tradition counts as a strengthening factor for optimism and emotional resilience.' : 'You were born under a waning Moon (' + pc.tithi + '). Tradition says the mind turns more inward and reflective, and emotional energy needs deliberate replenishing.', 'Tithi at birth: ' + pc.tithi)];
  if (AF.Moon.length) moonParas.push(para('The Moon is ' + list(AF.Moon) + '. Tradition reads an afflicted Moon as a sensitive mind that absorbs stress: you may notice worry, mood swings or sleep that changes with your circumstances, and the stomach often reacts first.', 'Moon ' + list(AF.Moon)));
  moonParas.push(...conjText('Moon', 'mind'));
  const ma = aspBy(mo.sign); if (ma.length) moonParas.push(para('The Moon receives the aspect of ' + list(ma) + '. ' + (ma.includes('Saturn') ? 'Saturn on the Moon is a classic signature of a serious, responsible mind that carries burdens quietly and can slip into low moods. ' : '') + (ma.includes('Jupiter') ? 'Jupiter on the Moon protects the mind with faith and good counsel. ' : '') + (ma.includes('Mars') ? 'Mars on the Moon adds emotional fire and impatience. ' : ''), 'Aspects on the Moon'));
  who.push({ h: 'Mind and emotions (Moon)', paras: moonParas });
  if (AF.Moon.length >= 2) fact(8, 'Your emotional health needs active care: the Moon is ' + list(AF.Moon) + ', a classic sign of a mind that worries and holds stress in the body.');
  // Sun
  const su = P.Sun; const sunP = [para(X.SUN_X[su.sign], 'Sun in ' + S[su.sign]), para(pih('Sun'), pdesc('Sun'))];
  if (AF.Sun.length) sunP.push(para('The Sun is ' + list(AF.Sun) + '. Tradition links this to confidence that comes and goes, friction with authority or the father, and a need to protect vitality.', 'Sun ' + list(AF.Sun)));
  sunP.push(...conjText('Sun', 'core'));
  who.push({ h: 'Ego, vitality and the father principle (Sun)', paras: sunP });
  // Strengths / weaknesses
  const yg = B.yogas(ch).filter(y => y.present && y.type !== 'Caution');
  const strongP = VIS.filter(strong);
  const stP = [para(lt.s, S[Lg] + ' lagna')];
  if (strongP.length) stP.push(para('Your strongest planets are ' + list(strongP.map(n => n + ' (' + P[n].dignity.label.toLowerCase() + ')')) + '. Tradition says a dignified planet delivers its gifts reliably: ' + strongP.map(n => T.PLANET[n].k).join(', ') + ' are areas where you can lean on natural strength.', strongP.map(pdesc).join('; ')));
  if (yg.length) stP.push(para('Supportive combinations in your chart: ' + yg.map(y => y.name).join(', ') + '. ' + yg.slice(0, 3).map(y => y.why).join(' '), 'Yogas detected in the chart'));
  const av = ch.ashtaka.sav, best = [...Array(12).keys()].sort((a, b) => av[b] - av[a]).slice(0, 2);
  stP.push(para('Your ashtakavarga is strongest in the ' + best.map(s => ord(B.relFrom(Lg, s)) + ' house (' + T.HOUSE[B.relFrom(Lg, s) - 1].split(',')[0] + ', ' + av[s] + ' points)').join(' and ') + ': these are life areas where effort tends to pay off.', 'Sarvashtakavarga totals'));
  who.push({ h: 'Strengths', paras: stP });
  const weakP = VIS.filter(n => P[n].dignity.score <= -2 || P[n].combust);
  const wkP = [para(lt.w + ' ' + lx.blind, S[Lg] + ' lagna')];
  if (weakP.length) wkP.push(para('Planets that need support: ' + list(weakP.map(n => n + ' (' + list(AF[n].filter(r => !/house$/.test(r))) + ')')) + '. Their themes, ' + weakP.map(n => T.PLANET[n].k).join(', ') + ', are where you may notice repeated lessons.', weakP.map(pdesc).join('; ')));
  const worst = [...Array(12).keys()].sort((a, b) => av[a] - av[b]).slice(0, 2);
  wkP.push(para('Lower ashtakavarga scores in the ' + worst.map(s => ord(B.relFrom(Lg, s)) + ' house (' + T.HOUSE[B.relFrom(Lg, s) - 1].split(',')[0] + ', ' + av[s] + ')').join(' and ') + ' suggest areas where results need extra patience.', 'Sarvashtakavarga totals'));
  who.push({ h: 'Weaknesses and blind spots', paras: wkP });
  if (weakP.length) fact(6, 'Repeated lessons come through ' + list(weakP.map(n => T.PLANET[n].k)) + ' (' + list(weakP) + ' weak in your chart).');
  // ---------- Work and wealth ----------
  const work = [];
  const l10 = lord(10), d10L = B.varga(ch.ascSid, 10), d10lord = B.SIGN_LORD[(d10L + 9) % 12], d10dig = hasDig(d10lord, B.varga(P[d10lord].lon, 10));
  const amk = VIS.slice().sort((a, b) => P[b].deg - P[a].deg)[1], ak = VIS.slice().sort((a, b) => P[b].deg - P[a].deg)[0];
  const careerPl = [...new Set(occ(10).concat([l10]))].filter(n => X.CAREER_P[n]);
  const cP = [para(lt.c + ' Your 10th house is ' + S[sOfH(10)] + ', which gives a ' + T.SIGNQ[sOfH(10)] + ' style at work.', '10th house ' + S[sOfH(10)]), lordIn(10, X.L10)].concat(occText(10));
  cP.push(para('The planets that define your career are ' + list(careerPl) + '. Tradition associates them with ' + careerPl.map(n => X.CAREER_P[n]).join('; ') + '.', 'Occupants and lord of the 10th'));
  cP.push(para('In the Dasamsa (D10, the career chart) the rising sign is ' + S[d10L] + ' and the 10th lord there is ' + d10lord + (d10dig ? ', ' + d10dig + ' in the D10, a strong sign of professional distinction' : ', in an ordinary sign, so career growth depends on steady effort rather than sudden breaks') + '. Your Amatyakaraka (career significator by Jaimini) is ' + amk + ', pointing to ' + X.CAREER_P[amk] + '.', 'D10 lagna ' + S[d10L] + '; Amatyakaraka ' + amk));
  const tri = ['Sun', 'Saturn', 'Mercury'].map(n => n + ' ' + P[n].dignity.label.toLowerCase() + ' in the ' + ord(P[n].house));
  cP.push(para('Sun (authority), Saturn (work ethic) and Mercury (skills) are ' + tri.join('; ') + '. ' + (P.Saturn.dignity.score >= 3 ? 'A dignified Saturn gives exceptional staying power: career success compounds with age. ' : P.Saturn.dignity.score <= -2 ? 'A weak Saturn means early career frustrations and the need to build patience and systems. ' : '') + (P.Sun.house === 10 || P.Sun.dignity.score >= 3 ? 'A strong Sun brings recognition from seniors and suitability for leadership. ' : '') + (P.Mercury.dignity.score >= 3 ? 'A strong Mercury makes skills, data and communication your competitive edge.' : ''), 'Career karakas'));
  cP.push(...conjTag('career'));
  const cAD = ads.filter(a => (a.ad === l10 || a.md === l10 || occ(10).includes(a.ad)) && a.end > NOW && a.start < NOW + 20 * B.YEAR_DAYS * B.DAY).slice(0, 4);
  if (cAD.length) cP.push(para('Career-defining periods ahead: ' + cAD.map(a => a.md + '/' + a.ad + ' (' + fy(a.start) + ' to ' + fy(a.end) + ')').join(', ') + '. These are when the 10th lord or 10th-house planets are activated by dasha.', 'Vimshottari periods of ' + l10 + ' and 10th-house planets'));
  work.push({ h: 'Career and vocation', paras: cP });
  fact(7, 'Your career signature (' + careerPl[0] + (occ(10).includes(careerPl[0]) ? ' in the 10th' : ', the 10th lord') + ') points to ' + X.CAREER_P[careerPl[0]].split(',').slice(0, 3).join(',') + '.');
  // Wealth
  const wP = [lordIn(2), lordIn(11)].concat(occText(2)).concat(occText(11));
  const dh = B.yogas(ch).filter(y => y.present && /Dhana|Chandra-Mangala|Gaja|Lakshmi/.test(y.name));
  wP.push(para(dh.length ? 'Wealth combinations present: ' + dh.map(y => y.name + ' (' + y.why + ')').join(' ') : 'No classical Dhana yoga links your wealth-house lords, so tradition reads wealth as earned steadily through work and skill rather than windfalls.', 'Dhana yoga check'));
  wP.push(para('Jupiter, the natural significator of wealth, is ' + pdesc('Jupiter').replace(/^\w+ /, '') + '. ' + (strong('Jupiter') ? 'A dignified Jupiter is one of the best long-term wealth protections in a chart.' : P.Jupiter.dignity.score <= -2 ? 'A weak Jupiter asks for disciplined saving and caution with advice from others.' : 'Its influence is moderate: wealth grows with wise investment.') + ' Your 2nd house scores ' + av[sOfH(2)] + ' and your 11th scores ' + av[sOfH(11)] + ' ashtakavarga points' + (av[sOfH(11)] >= 30 ? ', a strong income signature.' : av[sOfH(11)] < 25 ? ', so income needs several streams.' : '.'), 'Jupiter and ashtakavarga'));
  if (P.Rahu.house === 11 || P.Rahu.house === 2) wP.push(para('Rahu in the ' + ord(P.Rahu.house) + ' gives hunger for wealth and gains from unconventional or foreign sources; tradition warns against speculative shortcuts.', pdesc('Rahu')));
  if ([6, 8, 12].includes(P[lord(2)].house) || [6, 8, 12].includes(P[lord(11)].house)) fact(6, 'Money can slip through your fingers: a wealth-house lord sits in a house of loss or debt, so saving needs structure.');
  work.push({ h: 'Wealth and finances', paras: wP });
  // ---------- Love & marriage ----------
  const l7 = lord(7), ve = P.Venus, s7 = sOfH(7), o7 = occ(7), a7 = aspBy(s7), mg = B.manglik(ch);
  const d9 = s => B.varga(P[s].lon, 9), d9L = B.varga(ch.ascSid, 9);
  const mP = [para('Your 7th house is ' + S[s7] + ', ruled by ' + l7 + '. Tradition describes the partner you attract as ' + X.PARTNER[s7] + '. Relationships for you work best when there is ' + T.SIGNQ[s7].split(',')[1].trim() + ' energy on both sides.', '7th house ' + S[s7]), lordIn(7, X.L7)].concat(occText(7));
  mP.push(para('Venus, the significator of love, is ' + pdesc('Venus').replace(/^\w+ /, '') + '. ' + pih('Venus') + (AF.Venus.length ? ' Venus is ' + list(AF.Venus) + ', which tradition reads as friction, delay or disappointment in love until you consciously choose maturity over passion.' : ''), pdesc('Venus')));
  if (a7.length) mP.push(para('The 7th house is aspected by ' + list(a7) + '. ' + (a7.includes('Saturn') ? 'Saturn\u2019s aspect on the 7th is the classical signature of delayed marriage, a serious or older partner, or a relationship that tests patience. ' : '') + (a7.includes('Mars') ? 'Mars\u2019s aspect brings heat and arguments into partnership. ' : '') + (a7.includes('Jupiter') ? 'Jupiter\u2019s aspect is a strong protection for marriage: it brings a good-natured partner and helps the relationship survive difficult periods. ' : '') + (a7.includes('Sun') ? 'The Sun\u2019s aspect adds pride and ego to partnership: tradition warns of power struggles and a partner with a strong personality. ' : '') + (a7.includes('Moon') ? 'The Moon\u2019s aspect makes you emotionally invested in partnership and sensitive to the partner\u2019s moods. ' : '') + (a7.includes('Venus') ? 'Venus\u2019s aspect brings affection, attraction and a love of shared comforts. ' : '') + (a7.includes('Mercury') ? 'Mercury\u2019s aspect makes communication the key to the relationship. ' : ''), 'Aspects on the 7th house'));
  mP.push(...conjTag('marriage'));
  const ax = [P.Rahu.house, P.Ketu.house].some(h => h === 1 || h === 7);
  if (ax) mP.push(para('The Rahu\u2013Ketu axis runs through your 1st and 7th houses. Tradition associates this with unconventional relationships, a karmic or unusual partner, and recurring tension between independence and partnership; separation tendencies are possible when other factors agree.', 'Rahu in ' + ord(P.Rahu.house) + ', Ketu in ' + ord(P.Ketu.house)));
  mP.push(para('Manglik status: ' + mg.verdict + ' (' + mg.severity.toLowerCase() + '). ' + (mg.verdict === 'No' ? 'Mars does not disturb marriage houses.' : 'Mars falls in a sensitive house from ' + mg.refs.filter(r => r.dosha).map(r => r.ref).join(', ') + '; tradition advises matching with a partner of similar Mars strength. See the Manglik chapter for cancellations.'), 'Mars ' + mg.refs.map(r => ord(r.house) + ' from ' + r.ref).join(', ')));
  const vD9 = hasDig('Venus', d9('Venus')), l7D9 = hasDig(l7, d9(l7));
  mP.push(para('In the Navamsa (D9), the chart of marriage, your rising sign is ' + S[d9L] + ', Venus is in ' + S[d9('Venus')] + (vD9 ? ' (' + vD9 + ')' : '') + ' and the 7th lord ' + l7 + ' is in ' + S[d9(l7)] + (l7D9 ? ' (' + l7D9 + ')' : '') + '. ' + (vD9 === 'debilitated' || l7D9 === 'debilitated' ? 'A debilitated marriage significator in the D9 is a traditional warning of disappointment or adjustment issues within marriage, which improve with effort and maturity.' : vD9 || l7D9 ? 'A dignified marriage significator in the D9 is a strong sign that marriage improves with time and becomes a source of support.' : 'The D9 is neutral for marriage: quality depends on mutual effort.'), 'D9 placements'));
  // Upapada
  const s12 = sOfH(12), l12 = B.SIGN_LORD[s12], n12 = B.relFrom(s12, P[l12].sign); let ul = (P[l12].sign + n12 - 1) % 12; if (ul === s12 || ul === (s12 + 6) % 12) ul = (ul + 9) % 12;
  const ul2 = (ul + 1) % 12, ulOcc = GR.filter(n => P[n].sign === ul2);
  mP.push(para('Your Upapada Lagna (the Jaimini indicator of the spouse and married life) falls in ' + S[ul] + ', your ' + ord(B.relFrom(Lg, ul)) + ' house. ' + (ulOcc.some(n => MAL.includes(n)) ? 'Malefics (' + list(ulOcc.filter(n => MAL.includes(n))) + ') in the 2nd from it are a classical signal of strain, separation tendencies or a need to work hard at sustaining the marriage.' : ulOcc.length ? list(ulOcc) + ' in the 2nd from it support the continuity of marriage.' : 'The 2nd from it is unoccupied, so marriage continuity is governed by its lord, ' + B.SIGN_LORD[ul2] + '.'), 'Upapada in ' + S[ul] + '; 2nd from it ' + S[ul2]));
  // challenges
  const ch7 = [];
  if (o7.some(n => MAL.includes(n) || n === 'Sun')) ch7.push('malefic planets in the 7th (' + list(o7.filter(n => MAL.includes(n) || n === 'Sun')) + ')');
  if ([6, 8, 12].includes(P[l7].house)) ch7.push('the 7th lord in the ' + ord(P[l7].house));
  if (AF.Venus.length >= 2) ch7.push('an afflicted Venus');
  if (a7.includes('Saturn')) ch7.push('Saturn aspecting the 7th');
  if (ax) ch7.push('the Rahu\u2013Ketu axis on 1/7');
  if (mg.verdict === 'Yes') ch7.push('Manglik dosha');
  if (ulOcc.some(n => MAL.includes(n))) ch7.push('malefics in the 2nd from the Upapada');
  mP.push(para(ch7.length ? 'Likely relationship challenges, as tradition reads them: ' + list(ch7) + '. ' + (ch7.length >= 3 ? 'With several factors together, the chart suggests marriage is a major area of karmic learning: delays, misunderstandings, distance or separation tendencies are possible, and conscious communication, patience and shared purpose are the remedy.' : 'This is a moderate signature: occasional friction or delay, not a pattern of breakdown.') : 'No major classical afflictions to marriage were found: tradition reads this as a generally supportive partnership signature.', 'Marriage affliction check'));
  if (ch7.length >= 2) fact(9, 'Marriage is a major area of learning for you: ' + list(ch7.slice(0, 3)) + ' point to delays, friction or distance that need conscious work.');
  else fact(5, 'Your marriage signature is broadly supportive' + (a7.includes('Jupiter') ? ', protected by Jupiter\u2019s aspect on the 7th' : '') + '.');
  // timing
  const sig = new Set(['Venus', l7, 'Rahu', 'Jupiter'].concat(o7));
  const win = ads.filter(a => { const ag = agesOf(a.start); return ag >= 20 && ag <= 40 && sig.has(a.ad); }).map(a => ({ ...a, sc: (sig.has(a.md) ? 1 : 0) + (a.ad === 'Venus' || a.ad === l7 ? 1 : 0) })).sort((a, b) => b.sc - a.sc || a.start - b.start).slice(0, 5).sort((a, b) => a.start - b.start);
  if (win.length) mP.push(para('Traditional marriage-timing windows (ages 20 to 40, when Venus, the 7th lord ' + l7 + ', Rahu, Jupiter or 7th-house planets run as sub-periods): ' + win.map(a => a.md + '/' + a.ad + ', ' + fy(a.start) + ' to ' + fy(a.end) + ' (age ' + Math.floor(agesOf(a.start)) + '\u2013' + Math.ceil(agesOf(a.end)) + (a.end < NOW ? ', past' : a.start <= NOW ? ', now' : '') + ')').join('; ') + '. Commitments, engagements or major relationship turning points traditionally cluster in these windows.', 'Vimshottari sub-periods of marriage significators'));
  // children / family / siblings
  const fam = [];
  const l5 = lord(5), d7L = B.varga(ch.ascSid, 7);
  const kP = [lordIn(5)].concat(occText(5));
  kP.push(para('Jupiter, the significator of children, is ' + pdesc('Jupiter').replace(/^\w+ /, '') + '. ' + (strong('Jupiter') ? 'A dignified Jupiter is a traditional blessing for children and their success.' : AF.Jupiter.length ? 'Jupiter is ' + list(AF.Jupiter) + ', which tradition reads as delays, fewer children or worries about them.' : 'Its condition is moderate.') + ' The 5th house holds ' + av[sOfH(5)] + ' ashtakavarga points.', 'Putrakaraka and 5th house'));
  if (occ(5).some(n => ['Saturn', 'Rahu', 'Ketu'].includes(n))) kP.push(para('Saturn, Rahu or Ketu in the 5th is the classical signature of delay, fewer children, or children who arrive through effort; it also points to a serious, unusual or deeply intuitive intellect.', occ(5).filter(n => ['Saturn', 'Rahu', 'Ketu'].includes(n)).map(pdesc).join('; ')));
  kP.push(para('In the Saptamsa (D7, the chart of children) the rising sign is ' + S[d7L] + ', ruled by ' + B.SIGN_LORD[d7L] + '.', 'D7 lagna'));
  fam.push({ h: 'Children and creativity', paras: kP });
  const l4 = lord(4), l9 = lord(9);
  const fP = [lordIn(4)].concat(occText(4));
  fP.push(para('Your mother is represented by the 4th house and the Moon. ' + (AF.Moon.length || occ(4).some(n => MAL.includes(n)) ? 'With ' + list(AF.Moon.concat(occ(4).filter(n => MAL.includes(n)).map(n => n + ' in the 4th'))) + ', tradition points to an emotionally complex bond, worries about her health, or living apart at some stage.' : 'The 4th house and Moon are free of major affliction: tradition reads a supportive, nurturing bond.'), '4th house and Moon'));
  fP.push(lordIn(9)); fP.push(...occText(9));
  fP.push(para('Your father is represented by the 9th house and the Sun. ' + (AF.Sun.length || occ(9).some(n => MAL.includes(n)) ? 'With ' + list(AF.Sun.concat(occ(9).filter(n => MAL.includes(n)).map(n => n + ' in the 9th'))) + ', tradition points to differences of opinion, a strict or distant father, or responsibility for him.' : 'The Sun and 9th house are well placed: tradition reads a father or mentor who supports your growth.'), 'Sun and 9th house'));
  fP.push(...conjTag('family'));
  fam.push({ h: 'Family, home and parents', paras: fP });
  const sP = [lordIn(3)].concat(occText(3));
  sP.push(para('Mars, the significator of siblings and courage, is ' + pdesc('Mars').replace(/^\w+ /, '') + '. ' + (P.Mars.house === 3 || strong('Mars') ? 'A strong Mars gives initiative and siblings who matter in your life.' : AF.Mars.length ? 'An afflicted Mars can bring rivalry or distance with siblings.' : '') + ' Mercury, the ruler of communication, is ' + pdesc('Mercury').replace(/^\w+ /, '') + '.', 'Mars and Mercury'));
  fam.push({ h: 'Siblings, courage and communication', paras: sP });
  // ---------- Health ----------
  const hl = [];
  const s6 = sOfH(6), l6 = lord(6), l8 = lord(8);
  const ll = P[lagLord];
  hl.push(para('Your overall vitality depends on the lagna and its lord ' + lagLord + '. ' + (ll.dignity.score >= 3 && !ll.combust ? 'The lagna lord is ' + ll.dignity.label.toLowerCase() + ', a sign of a robust constitution and good recovery.' : ll.dignity.score <= -2 || [6, 8, 12].includes(ll.house) ? 'The lagna lord is ' + list(AF[lagLord]) + ', which tradition reads as a constitution that needs deliberate care: regular routines, rest and early attention to symptoms matter more for you than for most.' : 'The lagna lord is moderately placed: health is generally steady with sensible habits.') + ' For a ' + S[Lg] + ' lagna, tradition highlights: ' + lt.h.charAt(0).toLowerCase() + lt.h.slice(1), 'Lagna lord ' + pdesc(lagLord)));
  hl.push(para('Your 6th house (illness) is ' + S[s6] + ', which governs the ' + X.BODY_S[s6] + '. Tradition says this is the body zone most likely to show stress. The 6th lord ' + l6 + ' sits in the ' + ord(P[l6].house) + ' (' + S[P[l6].sign] + ', linked to the ' + X.BODY_S[P[l6].sign] + ')' + (occ(6).length ? ', and ' + list(occ(6)) + ' occupy the 6th, adding ' + occ(6).map(n => X.BODY_P[n].split(',')[0]).join(' and ') + ' themes.' : '.'), '6th house ' + S[s6] + '; 6th lord ' + pdesc(l6)));
  const afP = GR.filter(n => AF[n].filter(r => !/house$/.test(r)).length >= 1 || (AF[n].length >= 2));
  if (afP.length) hl.push(para('Planets under stress map to body areas: ' + afP.map(n => n + ' (' + list(AF[n]) + ') \u2192 ' + X.BODY_P[n]).join('; ') + '. Tradition treats these as areas to monitor rather than predictions of illness.', 'Afflicted planets'));
  const stomach = [];
  if (AF.Moon.length) stomach.push('the Moon is ' + list(AF.Moon));
  if (AF.Jupiter.length >= 2) stomach.push('Jupiter is ' + list(AF.Jupiter));
  if (P.Moon.house === 6 || P.Moon.house === 8) stomach.push('the Moon is in the ' + ord(P.Moon.house));
  if ([3, 5].includes(s6)) stomach.push('the 6th house falls in ' + S[s6]);
  const cv = GR.filter(n => MAL.includes(n) && (P[n].sign === 3 || P[n].sign === 5)); if (cv.length) stomach.push(list(cv) + ' in Cancer or Virgo (the stomach and gut signs)');
  if (occ(5).some(n => MAL.includes(n)) || occ(6).some(n => MAL.includes(n))) stomach.push('malefics occupy the 5th or 6th');
  if (stomach.length) { hl.push(para('Digestion and the stomach deserve particular attention: ' + list(stomach) + '. Tradition associates this combination with acidity, gut sensitivity, irregular appetite or stress that lands in the stomach. Regular meals, lighter evening food and stress management are the classic advice.', 'Stomach indicators')); if (stomach.length >= 2) fact(9, 'Your stomach and digestion are a key health watch-point: ' + list(stomach.slice(0, 2)) + '.'); else fact(5, 'Watch digestion under stress: ' + stomach[0] + '.'); }
  const hx = [];
  if (occ(8).length) hx.push(list(occ(8)) + ' in the 8th (chronic or sudden conditions, ' + occ(8).map(n => X.BODY_P[n].split(',')[0]).join(', ') + ')');
  if (occ(12).length) hx.push(list(occ(12)) + ' in the 12th (sleep, rest and hospital-related expense)');
  if (hx.length) hl.push(para('Other health houses: ' + hx.join('; ') + '. Good sleep hygiene and periodic check-ups are the traditional antidote.', '8th and 12th houses'));
  hl.push(...conjTag('health'));
  const hAD = ads.filter(a => (a.ad === l6 || a.ad === l8) && (a.md === l6 || a.md === l8 || occ(6).includes(a.md) || occ(8).includes(a.md) || true) && a.end > NOW && a.start < NOW + 12 * B.YEAR_DAYS * B.DAY).slice(0, 4);
  if (hAD.length) hl.push(para('Periods to be more health-conscious (sub-periods of the 6th lord ' + l6 + ' and 8th lord ' + l8 + '): ' + hAD.map(a => a.md + '/' + a.ad + ' ' + fy(a.start) + '\u2013' + fy(a.end)).join('; ') + '.', 'Dasha activation of health houses'));
  hl.push(para('This is traditional astrological interpretation, not medical advice. If you notice persistent symptoms, please consult a doctor.', ''));
  // ---------- Mind, spirit, travel ----------
  const sp = [];
  const eP = [para('Learning is governed by the 4th (formal education), the 5th (intelligence) and Mercury and Jupiter. Mercury is ' + pdesc('Mercury').replace(/^\w+ /, '') + ' and Jupiter is ' + pdesc('Jupiter').replace(/^\w+ /, '') + '. ' + (strong('Mercury') || strong('Jupiter') ? 'A dignified learning planet is a traditional sign of academic distinction.' : 'Learning comes through persistence and practical application.'), 'Mercury and Jupiter'), lordIn(5)];
  if (B.yogas(ch).find(y => y.name === 'Budhaditya' && y.present)) eP.push(para('Budhaditya yoga (Sun with Mercury) sharpens intellect and speech and favours exams, analysis and writing.', 'Sun and Mercury conjunct'));
  eP.push(...conjTag('edu'));
  sp.push({ h: 'Education and intellect', paras: eP });
  const kh = P.Ketu.house;
  const sP2 = [lordIn(9), para(X.AK[ak] + ' Your Atmakaraka (the planet with the highest degree, the soul indicator in Jaimini astrology) is ' + ak + ' at ' + B.dms(P[ak].deg) + '.', 'Atmakaraka ' + ak), para('Ketu, the planet of liberation, sits in your ' + ord(kh) + ' house: ' + X.PIH.Ketu[kh - 1] + ' Tradition says this is the area where you already carry mastery from the past and where you will eventually seek detachment.', pdesc('Ketu')), para('Your 12th house (' + S[sOfH(12)] + ') holds ' + (occ(12).length ? list(occ(12)) : 'no planets') + ' and its lord ' + lord(12) + ' sits in the ' + ord(P[lord(12)].house) + '. ' + ([4, 8, 12].reduce((a, h) => a + occ(h).length, 0) >= 3 ? 'With several planets in the moksha houses (4, 8, 12), tradition reads a strongly introspective, spiritual life path.' : 'Spiritual life tends to deepen in the second half of life.'), '12th house and moksha houses')];
  sP2.push(...conjTag('spirit'));
  sp.push({ h: 'Spirituality and life purpose', paras: sP2 });
  const fr = [];
  if ([1, 4, 9, 10, 12].includes(P[lord(12)].house)) fr.push('the 12th lord ' + lord(12) + ' in the ' + ord(P[lord(12)].house));
  if ([1, 4, 7, 9, 10, 12].includes(P.Rahu.house)) fr.push('Rahu in the ' + ord(P.Rahu.house));
  if (P.Moon.house === 12 || P.Moon.house === 9) fr.push('the Moon in the ' + ord(P.Moon.house));
  if (P[lagLord].house === 12 || P[lagLord].house === 9) fr.push('the lagna lord in the ' + ord(P[lagLord].house));
  if (occ(12).length >= 2) fr.push(occ(12).length + ' planets in the 12th');
  const trP = [para(fr.length >= 2 ? 'Foreign travel and possibly settlement abroad are strongly indicated: ' + list(fr) + '. Tradition reads this as a life that unfolds far from the birthplace, or with strong international links.' : fr.length ? 'Foreign connections are indicated by ' + fr[0] + ': travel and international work are likely, though settlement abroad depends on dasha timing.' : 'The classic foreign-settlement indicators are not prominent: travel is likely for work or pleasure, but roots tend to stay close to home.', 'Foreign-travel indicators'), lordIn(12)];
  if (fr.length >= 2) fact(7, 'Your chart has a strong foreign signature (' + list(fr.slice(0, 2)) + '): life tends to unfold far from your birthplace.');
  const rAD = ads.filter(a => (a.ad === 'Rahu' || a.ad === lord(12)) && a.end > NOW && a.start < NOW + 15 * B.YEAR_DAYS * B.DAY).slice(0, 3);
  if (rAD.length) trP.push(para('Periods that traditionally favour long-distance moves or foreign work: ' + rAD.map(a => a.md + '/' + a.ad + ' ' + fy(a.start) + '\u2013' + fy(a.end)).join('; ') + '.', 'Rahu and 12th-lord sub-periods'));
  sp.push({ h: 'Travel and foreign lands', paras: trP });
  // ---------- Key life periods ----------
  const TAG = { 1: 'self and health', 2: 'money and family', 3: 'skills and courage', 4: 'home and property', 5: 'children and creativity', 6: 'work pressure and health', 7: 'marriage and partnership', 8: 'sudden change and transformation', 9: 'luck, travel and learning', 10: 'career', 11: 'gains and networks', 12: 'expenses, abroad and spiritual life' };
  const kp = ch.dasha.list.filter(d => d.end > ch.utcMs && agesOf(d.start) < 95).map(d => {
    const hs = [1,2,3,4,5,6,7,8,9,10,11,12].filter(h => lord(h) === d.lord).concat([P[d.lord].house]);
    const themes = [...new Set(hs.map(h => TAG[h]))];
    return para(d.lord + ' Mahadasha, ' + fy(Math.max(d.start, ch.utcMs)) + ' to ' + fy(d.end) + ' (age ' + Math.max(0, Math.floor(agesOf(d.start))) + '\u2013' + Math.floor(agesOf(d.end)) + ')' + (d.start <= NOW && d.end > NOW ? ', running now' : '') + ': emphasises ' + list(themes) + '. ' + (P[d.lord].dignity.score >= 3 ? 'A strong period overall.' : P[d.lord].dignity.score <= -2 ? 'Results come with effort and lessons.' : ''), d.lord + (hs.length > 1 ? ' rules ' + hs.slice(0, -1).map(ord).join(' and ') + ', ' : ' ') + 'sits in the ' + ord(P[d.lord].house));
  });
  // summary
  const cd = B.currentDasha(ch.dasha, NOW);
  if (cd) fact(7, 'You are now in ' + cd.md.lord + '/' + cd.ad.lord + ' (to ' + fy(cd.ad.end) + '), a period that emphasises ' + list([...new Set([1,2,3,4,5,6,7,8,9,10,11,12].filter(h => lord(h) === cd.md.lord).concat([P[cd.md.lord].house]).map(h => TAG[h]))]) + '.');
  fact(5, 'Emotionally, ' + X.MOON_X[mo.sign].charAt(0).toLowerCase() + X.MOON_X[mo.sign].slice(1));
  fact(5, X.NAK_X[mo.nak.index].replace(' natives', ' Moon natives'));
  if (strongP.length) fact(6, 'Your natural strengths come from ' + list(strongP.map(n => n + ' (' + T.PLANET[n].k + ')')) + '.');
  if (yg.length) fact(5, 'Your chart carries ' + list(yg.slice(0, 3).map(y => y.name.replace(/ \(.*\)/, ''))) + '.');
  fact(4, 'Your Atmakaraka is ' + ak + ': ' + X.AK[ak].split(': ')[1]);
  fact(4, 'Your blind spot: ' + lx.blind.charAt(0).toLowerCase() + lx.blind.slice(1));
  if (P[lord(2)].dignity.score >= 3 || P[lord(11)].dignity.score >= 3 || dh.length) fact(6, 'Wealth builds through ' + (dh.length ? dh[0].name : 'strong wealth-house lords') + ' and patient accumulation.');
  if (afP.length) fact(5, 'Health areas to watch: ' + afP.slice(0, 3).map(n => X.BODY_P[n].split(',').slice(0, 2).map(x => x.trim()).join(' and ')).join('; ') + '.');
  const summary = facts.sort((a, b) => b.w - a.w).slice(0, 15).map(f => f.t);
  return {
    chapters: [
      { id: 'life-self', title: 'Who you are', kicker: 'Temperament, mind, vitality, strengths and blind spots', sections: who },
      { id: 'life-work', title: 'Career and wealth', kicker: 'The 10th, 2nd and 11th houses, the D10 and your career karakas', sections: work },
      { id: 'life-love', title: 'Love and marriage', kicker: 'The 7th house, Venus, the Navamsa, Upapada and timing', sections: [{ h: 'Marriage and relationships', paras: mP }] },
      { id: 'life-family', title: 'Family, children and siblings', kicker: 'The 3rd, 4th, 5th and 9th houses', sections: fam },
      { id: 'life-health', title: 'Health and wellbeing', kicker: 'Constitution, vulnerable body zones and timing', sections: [{ h: 'Health', paras: hl }] },
      { id: 'life-spirit', title: 'Mind, spirit and travel', kicker: 'Education, purpose and foreign lands', sections: sp },
      { id: 'life-periods', title: 'Key life periods', kicker: 'What each Mahadasha emphasises in your life', sections: [{ h: 'Your life in chapters', paras: kp }] }
    ], summary };
}
G.BBLife = { build };
})(typeof window !== 'undefined' ? window : globalThis);
