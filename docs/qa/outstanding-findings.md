# Outstanding Findings (Escalated by Auto-Chain)
Out-of-scope CRITICAL/HIGH findings the acting agent cannot fix are logged here for owner/backend/devops action.

| Date | Source Report | Severity | Description | Owner Agent |
|------|---------------|----------|-------------|-------------|
| 2026-11-30 | docs/qa/security-audit.md | CRITICAL | Next.js unauthenticated RCE on Windows-hosted servers (`GHSA-p293-qw3h-jr36`, affects `next@14.2.35`, requires upgrade to `>=15.5.24`) | owner |
| 2026-11-30 | docs/qa/security-audit.md | CRITICAL | Next.js RCE in Image Optimization API via SVG (`GHSA-2464-fhr4-w9xw`, affects `next@14.2.35`, requires upgrade to `>=15.5.28`) | owner |
| 2026-11-30 | docs/qa/security-audit.md | CRITICAL | Next.js RCE in Image Optimization API via AVIF (`GHSA-2xp9-vwfh-vxw4`, affects `next@14.2.35`, requires upgrade to `>=15.5.24`) | owner |
| 2026-11-30 | docs/qa/security-audit.md | CRITICAL | All `/admin/*` routes are unauthenticated; no `src/app/(admin)/admin/layout.tsx` or guard calls exist | backend |
| 2026-11-30 | docs/qa/security-audit.md | CRITICAL | No RLS policies exist; `supabase/migrations` and `supabase/tests` are empty | backend |
| 2026-11-30 | docs/qa/security-audit.md | CRITICAL | Sensitive financial/customer data serialized in RSC client payloads on unauthenticated admin routes | backend |
| 2026-11-30 | docs/qa/security-audit.md | CRITICAL | Tracking/PII endpoints (`/track/[id]`) have no OTP, session, or `TRACKER_SESSION_SECRET` verification enforcement | backend |
| 2026-11-30 | docs/qa/security-audit.md | HIGH | `requireAuth` and `requireRole` in `src/server/auth/guards.ts` are dead code with zero call sites | backend |
| 2026-11-30 | docs/qa/security-audit.md | HIGH | `requireRole` trusts client-writable `user.user_metadata.role` instead of `app_metadata` or a database profile table | backend |
| 2026-11-30 | docs/qa/security-audit.md | HIGH | No HTTP security headers (CSP, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy) configured in `next.config.mjs` | devops |
| 2026-11-30 | docs/qa/security-audit.md | HIGH | `src/app/robots.ts` allows crawling of the entire site including `/admin/`, `/track/`, and `/api/` | backend |
| 2026-11-30 | docs/qa/security-audit.md | HIGH | Proof-of-payment and ID document uploads have no server-side route handler, MIME signature check, or private bucket enforcement | backend |
| 2026-11-30 | docs/qa/security-audit.md | HIGH | No rate limiting, Cloudflare Turnstile verification, or OTP attempt limiting on any public form or lookup | backend |
| 2026-11-30 | docs/qa/security-audit.md | HIGH | `src/lib/env.ts` is dead code; Supabase modules read secrets via raw `process.env` with non-null assertions | backend |
| 2026-11-30 | docs/qa/security-audit.md | HIGH | `next@14.2.35` has 12 additional HIGH advisories (Server Actions DoS, SSRF, RSC deserialization DoS, middleware bypass) | owner |
| 2026-11-30 | docs/qa/frontend-audit.md | DESIGN DECISION | Deliberate UX override: Home hero (`src/features/home/components/hero-section.tsx`) retains `HeroSlideshow` instead of a static hero image for stronger user engagement | owner |
