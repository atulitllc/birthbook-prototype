# BirthBook (prototype)

Clickable prototype of a Vedic "birth book": enter name, birth date, exact time and place, and get a multi-chapter book with charts,
dashas, yogas, doshas, transits, a Western chapter and a Save as PDF button.

- Static site, no build step. All calculation runs in the browser (`calc.js`, astronomy-engine).
- Place search: Open-Meteo geocoding (free). Historical UTC offsets come from the browser's IANA time-zone database.
- Narrative text is template text (`texts.js`), not live AI. Email capture stores to localStorage only.
- See ACCURACY.md for the Swiss Ephemeris comparison.
