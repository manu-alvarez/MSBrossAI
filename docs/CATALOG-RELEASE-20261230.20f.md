# MSBross release 2026.12.30.20f (deployed and verified)

Published to https://msbross.me/ on 2026-12-30. Previous release: 2026.12.30.20e.

- [Cuadrante de horarios](https://msbross.me/app/cuadrante-horarios/): exact original public build from pinned MSB commit 8ed0405958b9fe09f2e3164528e91e2f04d13bdb. Default seed is empty; examples are explicitly fictitious. No historical personal records are included or transferred. Browser storage remains origin-specific.
- [LogiTrack Almacén](https://msbross.me/app/logitrack-almacen/): original simulator from the same commit, with only `.mjs` extensions/references adapted to `.module.js` for standard JavaScript MIME on hosting. Trello reference and original GitHub Pages alternatives preserved. Local records are not synchronized across origins.
- 13 exact files deployed via the authenticated, expiring, self-deleting import mechanism; all 13 externally verified at HTTP 200 with matching SHA-256 and MIME, plus the unchanged catalog root. Temporary endpoint returned HTTP 404. Catalog retains 55 cards; no other detail entries changed.
- Chrome isolated synthetic smoke: Cuadrante initial empty state, three fictional records, calculated metrics, one deletion; LogiTrack create, move and delete restored the 4-card starting state. Both applications had zero local JS, console, HTTP and request errors. No AI, Trello connection, real records or user storage touched.
- Original GitHub Pages remain intact. Evidence timestamp: 2026-12-30T18:35:13Z; functional smoke completed in the same verification window.
