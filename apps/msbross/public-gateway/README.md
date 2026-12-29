# MSBross public chat gateway (deployed on Workers Free)

The original Python service is not suitable for public requests: it read a shared local credential vault. This separate Cloudflare Worker has no API/provider keys and does not access the owner's session or quota. It uses only the dedicated Workers AI binding with the verified Workers Free plan, one model, a dedicated D1 ledger and a project-specific Turnstile widget. There is no model/provider fallback and no conversation storage.

Sources:
- https://developers.cloudflare.com/workers-ai/platform/pricing/ — 10,000 Neurons/account/day on Workers Free, resets midnight UTC; requests beyond hard Free limit fail. Costed requests only on Workers Paid.
- https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/ — Llama 3.3 70B, 26,668 input + 204,805 output neurons per million.
- https://developers.cloudflare.com/turnstile/get-started/server-side-validation/ — server verification; token single-use, hostname/action checked.

Do not deploy until the administrator has verified the Cloudflare account is Workers Free (not Paid or AI Gateway credits), the budget is available and the authorization boundary is dedicated to public use. If the account contains other apps, the 10,000 neurons are shared across the account; the account's hard free cap is the ultimate safeguard. Never use an owner's private LLM or route when exhausted. The D1 reservation checks estimated input bytes and bounded model output, and reconciles usage when valid provider usage is supplied. There is no arbitrary daily request count. A missing usage value leaves the conservative reservation in place.

Provision a D1 database for this app and apply schema.sql, configure a new Turnstile widget limited to manuelalvarez.dev and msbross.me, set its public sitekey in vars and its secret using Wrangler secret management (never in the frontend or commit). Only after verifying Workers Free plan and bindings set PUBLIC_CHAT_FREE_VERIFIED to true and PUBLIC_CHAT_DAILY_NEURONS to an available public budget (1..10000). If a plan changes, turn the flag off before any more traffic. Nothing starts or bills automatically during configuration.

Public API:
- GET /health (no inference) — readiness, model, public sitekey.
- POST /chat — canonical origin only; JSON { mode: "chat" or "stitch", messages: [{role:"user"|"assistant",content:string}], consent:true, turnstileToken:string }. Turnstile action must be msbross_public_chat. Every request needs a new token; no token reuse. Returns model/content, 429/503 without fallback if unavailable. No personal data should be supplied. The Worker does not log or persist message bodies. The portfolio should explicitly confirm before sending text and must not silently switch to this service.

Offline tests: node --test worker.test.mjs. They only use mocked fetch/AI/D1; no production requests. After deployment verify only GET /health and an OPTIONS preflight, not a chat invocation unless explicitly approved.

## Verified deployment — 2026-12-29

- URL: https://msbross-public-chat.manuelalvarezdianez.workers.dev
- Cloudflare Worker version: c5ee08f4-6cc1-4f64-9b62-ef5d38ac041f
- Dedicated EU D1 database `msbross-public-chat-quota` provisioned and schema applied.
- Dedicated managed Turnstile widget for `manuelalvarez.dev` and `msbross.me`; site key delivered by `/health`, secret server-side only.
- Workers Free plan confirmed by account owner screenshot. Budget 10,000 Neurons/day account-wide; no paid or private routes.
- GET /health HTTP 200 with available=true and OPTIONS /chat 204 for canonical origin verified. No paid inference or bypass; actual visitor inference requires a valid Turnstile token. Frontend integrated in MSB commit 950888b90b3e31a2d4bf27561d5ff49fa47d74ff.
