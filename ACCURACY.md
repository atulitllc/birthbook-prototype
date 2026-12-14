# BirthBook accuracy check

Engine under test: `calc.js` (astronomy-engine + Lahiri ayanamsa + mean node), run in Node 24.
Reference: Swiss Ephemeris 2.10.03 (swisseph-wasm, `SE_SIDM_LAHIRI`, `SE_MEAN_NODE`, Placidus) for the same UTC instant and coordinates,
plus published Swiss-Ephemeris-based kundli pages for sign, nakshatra and dasha checks.

## Chart 1: Narendra Modi, 17 Sep 1950 11:00 IST (UTC+05:30), Vadnagar 23.7801 N, 72.6373 E

| Point | BirthBook | Swiss Ephemeris | Delta | Published (AstroKaya) |
|---|---|---|---|---|
| Ayanamsa | 23.1686 | 23.1686 | -0.1" | |
| Lagna | Scorpio 1.2516 | Scorpio 1.2515 | 0.1" | Scorpio 1.16 (their coordinates) |
| Sun | Virgo 0.5916 | Virgo 0.5917 | -0.7" | Virgo 0.59 |
| Moon | Scorpio 8.8081 | Scorpio 8.8079 | 0.7" | Scorpio 8.81, Anuradha 2 |
| Mars | Scorpio 0.9297 | Scorpio 0.9297 | 0.0" | Scorpio 0.93 |
| Mercury | Virgo 0.7834 | Virgo 0.7847 | -4.6" | Virgo 0.78 |
| Jupiter | Aquarius 6.5940 | Aquarius 6.5948 | -2.9" | Aquarius 6.59 |
| Venus | Leo 15.6867 | Leo 15.6873 | -2.0" | Leo 15.69 |
| Saturn | Leo 29.6511 | Leo 29.6514 | -1.2" | Leo 29.65 |
| Rahu (mean) | Pisces 5.2174 | Pisces 5.2174 | 0.1" | Pisces 5.22 |
| Placidus cusps 2/3/11/12 | | | <= 0.1" | |
| Moon nakshatra | Anuradha pada 2 | Anuradha pada 2 | | Anuradha pada 2 |
| Dasha on 14 Dec 2026 | Mars MD 28 Nov 2021 to 28 Nov 2028, Venus AD to 23 Dec 2027 | (dasha start shift from Moon delta: 0.1 day) | | Mars MD 28 Nov 2021 to 28 Nov 2028, Venus AD to 23 Dec 2027 (aradhana.life) |

## Chart 2: M. K. Gandhi, 2 Oct 1869 07:12 local mean time (UTC+04:38:31), Porbandar 21.6417 N, 69.6293 E

| Point | BirthBook | Swiss Ephemeris | Delta |
|---|---|---|---|
| Ayanamsa | 22.0382 | 22.0382 | -0.1" |
| Lagna | Libra 4.6197 | Libra 4.6160 | 13.4" |
| Sun | Virgo 16.8937 | Virgo 16.8935 | 0.7" |
| Moon | Cancer 27.9390 | Cancer 27.9379 | 4.0" |
| Mars | Libra 26.3663 | Libra 26.3658 | 1.8" |
| Mercury | Libra 11.7358 | Libra 11.7355 | 0.9" |
| Jupiter | Aries 28.1369 | Aries 28.1387 | -6.5" |
| Venus | Libra 24.3999 | Libra 24.3996 | 1.3" |
| Saturn | Scorpio 20.3266 | Scorpio 20.3280 | -4.8" |
| Rahu (mean) | Cancer 12.1472 | Cancer 12.1472 | 0.0" |
| Moon nakshatra | Ashlesha 4 | Ashlesha 4 | |

Published (zivyaa.app): Libra lagna, Moon in Cancer, Sun in Virgo, Malavya yoga, Moon MD 1905-1915, Mars MD 1915-1922.
BirthBook: Libra lagna, Moon Cancer, Sun Virgo, Malavya present, Moon MD May 1905 to May 1915, Mars MD May 1915 to May 1922. Match.
The 13" lagna delta in 1869 comes from different Delta T models for the 19th century; it is about 1 second of clock time.

## Chart 3: test chart, 24 Apr 1973 18:30 IST, Mumbai 19.076 N, 72.8777 E (Swiss only)

All nine grahas within 3.4", lagna 0.1", Placidus cusps 0.1"; Libra lagna in both.

## Libra (Tula) lagna checks

- Gandhi chart: Libra lagna (matches published).
- Built-in sample "Aria Sample" (fictional, 18 Oct 1990 07:10 IST, New Delhi): Libra lagna 9.9.
- Chart 3: Libra lagna 4.99 in both engines.

Verdict: sidereal planet longitudes agree with Swiss Ephemeris to within 7 arc-seconds, the lagna to within 0.1" for 20th-century charts,
and signs, nakshatras, padas and Vimshottari dates match the published references exactly.
