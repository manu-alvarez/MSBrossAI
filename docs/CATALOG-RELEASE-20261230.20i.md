# MSBross release 2026.12.30.20i (deployed and verified)

Published to https://msbross.me/app/web-restaurante-atenea/ on 2026-12-30. Previous release: 2026.12.30.20h.

- Restaurant Atenea original current Pages build from MSB source commit 613487734bc716adcd98a4785f14d9dacd297d50, exact HTML. Five shipped icon files already matched and were verified without rewriting. Old Nominalia HTML (35,131 B, SHA-256 0abb35744b578fbb9f9947fdcd4ca71c8c3146899701a6accda9d901ddda0b06) replaced only after matching its baseline. Original Pages remains https://manuelalvarez.dev/web-restaurante-atenea/.
- Catalog 55 cards, only ID59 changed primary and alternative target; detail links original fallback. Root unchanged. 3 exact writes, 5 verify-only assets, 8/8 external SHA-256+HTTP200. Exact expiring authenticated importer self-deleted, HTTP404.
- Isolated production browser verified original menu, 15 controls, modal, locally generated fictitious consultation for three people; copy button visible, 0 JS/local HTTP failures. No actual booking, voice call, WhatsApp, clipboard or private data. External images/fonts deliberately blocked in smoke. This is informational with local consultation and telephone contact; real web bookings/voice are not enabled publicly. Original private backend health was confirmed; no exposure or modification of it.
