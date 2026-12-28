# EliteScout — server build preparation (not deployed)

The public HTML at /app/elitescout/ is reachable, but all five existing API routes currently return 404 from the published host. Next's static export cannot handle POST routes. Build and verify the actual Node server before repointing the existing reverse proxy:

1. From apps/elitescout: npm ci; npm run test:compare; npm run build:server.
2. npm run start:server (port 8003 by default; require matching proxy/DNS and HTTPS; do not expose port directly).
3. Confirm GET /app/elitescout/api/health returns HTTP 200 and mode server. This consumes no inference or external data.

Only the deterministic comparison API works in this safe candidate. It compares supplied observations, only selects a unique minimum when costs are complete and currency matches, and never claims live prices. Search, coupon, chat and family travel routes return explicit 503 until dedicated public no-billing search/AI credentials, privacy/abuse controls and provider/data-source permission are verified. No legacy shared env variables or fabricated travel prices are used; prior implementations remain in Git history.

The existing UI/backend source uses Tavily, DuckDuckGo/Bing HTML scraping, direct URL scraping, Groq and Gemini. Do not recover private/personal API keys; direct URL retrieval currently follows arbitrary redirects, so an egress/SSRF review is a prerequisite before enabling automated search. If a separate Tavily Free account is verified, use only its scoped backend key with a durable quota ledger; Cloudflare free public chat gateway is another candidate for opt-in AI, not a silent fallback. The publicly accessible HTML is not proof of working live searches. Keep catalogue status explicit until end-to-end testing is authorized.
