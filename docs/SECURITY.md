# Personal Wealth OS — Security Architecture & Threat Model

Financial information is private and confidential. Security is treated as a primary engineering requirement.

---

## 1. Authentication & Session Security

- **Argon2id Hashing**:
  - Hashing utilizes standard RFC 9106 Argon2id parameters (64 MB memory, 3 iterations, 1 parallelism, 32-byte output, 16-byte cryptographically secure random salt).
  - Timing-safe constant-time comparison (`crypto.timingSafeEqual`) eliminates side-channel timing attacks.
- **Single-User Architecture**:
  - Public registration is completely removed.
  - Zero default passwords in source code.
  - Initial provisioning requires physical shell / CLI execution (`npm run provision:admin`).
- **Session Tokens**:
  - 64-character hex cryptographically secure tokens (`crypto.randomBytes(32)`).
  - Tokens stored in the database as SHA-256 hashes; compromise of the database does not reveal plaintext active session cookies.
  - Stored in browser via HTTP-only, Secure, SameSite=Strict cookies. JavaScript cannot access session tokens via `document.cookie` (immune to XSS exfiltration).
- **Brute-Force & Credential Stuffing Defense**:
  - Strict Express rate limiter (`loginRateLimiter` limits attempts to 10 per 15 minutes per IP).
  - Account locks automatically after 5 consecutive failed login attempts.

---

## 2. API & Network Protection

- **Helmet**: Disables MIME sniffing, enforces strict Referrer policy, X-Frame-Options, DNS prefetch controls, and Content-Security-Policy.
- **CORS**: Restricted strictly to authenticated frontend origins (`CORS_ORIGIN`).
- **Payload Limits**: Strict 1 MB request body caps prevent memory exhaustion attacks.
- **SQL Injection**: Complete parameterization and type-safe query formulation through Prisma ORM. No raw string concatenated SQL queries.
- **Sanitized Error Responses**: Internal database error codes, schema details, and stack traces are suppressed in production mode; client receives sanitized `{ success: false, error: { code: '...', details: '...' } }`.

---

## 3. Data Integrity & Auditing

- **Audit Logs**:
  - Every login, failed attempt, password change, account creation, edit, or status modification writes an immutable record to `audit_logs` including IP address, user-agent, previous values, and new values.
- **Zero Silent Deletion**:
  - Verified financial ledger records are never deleted without full audit reversal chains.
