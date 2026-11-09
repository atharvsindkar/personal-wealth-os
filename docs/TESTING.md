# Personal Wealth OS — Automated Testing Suite

## 1. Test Overview

Personal Wealth OS uses **Vitest** for backend unit, integration, and financial calculation tests.

All financial calculations are tested mathematically:
1. Integer paise accuracy (Zero floating-point arithmetic).
2. Sub-paise precision protection.
3. Indian currency formatting (Lakhs and Crores).
4. Balanced double-entry accounting ledger invariants (`Total Debits === Total Credits`).
5. Asset vs Liability account balance calculations.
6. Division by zero protection on savings rates.
7. Argon2id password hashing, verification, timing-safe checks, and malformed hash resistance.
8. API route security: unauthenticated route rejections, health status disclosure guards, and Zod validation.

---

## 2. Running Automated Tests

```bash
# Run all tests once
npm run test

# Run tests with live watch mode
cd backend && npm run test:watch
```

### Current Test Suite Output:
```
 ✓ backend/tests/money.test.ts (6 tests)
 ✓ backend/tests/ledger.test.ts (5 tests)
 ✓ backend/tests/api.test.ts (5 tests)
 ✓ backend/tests/password.test.ts (4 tests)

 Test Files  4 passed (4)
      Tests  20 passed (20)
```
