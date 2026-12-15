# Security Controls

## 1. Input Validation & Sanitization
- Every query parameter (`/api/geocode`, `/api/analyze`) is strictly validated with **Zod** (`src/lib/validation/schemas.ts`), clamping coordinates (`lat ∈ [-85, 85]`, `lon ∈ [-180, 180]`, `radiusKm ∈ [1, 50]`).
- String inputs pass through `sanitizeTextInput` (`src/lib/security/sanitize.ts`) to strip control characters and angle brackets.
- External URLs in policy/company records are validated with `isSafeHttpUrl` to block `javascript:` or `data:` URI schemes.

## 2. Rate Limiting & Abuse Protection
- `RateLimiter` (`src/lib/security/rateLimit.ts`) enforces per-IP/route quotas (default 60 requests / 60s) with `429 Too Many Requests` and standard `Retry-After` + `X-RateLimit-*` headers.
- Bucket storage is memory-bounded (`maxBuckets = 10,000`) with automatic expired-bucket pruning.

## 3. HTTP Security Headers (`next.config.ts`)
- `Strict-Transport-Security` (HSTS preload)
- `Content-Security-Policy` restricting script, connect, frame, and image origins
- `X-Frame-Options: SAMEORIGIN`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` disabling camera/microphone access
- `poweredByHeader: false`

## 4. Database Safety
- All PostgreSQL/PostGIS queries in `src/db/repository.ts` use strictly parameterized `$1, $2, ...` bindings—zero string interpolation in SQL.
