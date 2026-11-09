# PERSONAL WEALTH OS — TECHNICAL IMPLEMENTATION PLAN & ARCHITECTURE

## 1. System Architecture Overview

Personal Wealth OS is a single-user, private financial operating system designed to track net worth, bank balances, investments, gold, loans, and cash with precision.

```
+-----------------------------------------------------------------------------------+
|                                  CLIENT LAYER                                     |
|                                                                                   |
|  +---------------------------------------+    +--------------------------------+  |
|  | Web Frontend (React + Vite + TS)      |    | Android Native Collector App   |  |
|  | - Tailwind CSS (Minimal & Premium UI) |    | - Jetpack Compose + Kotlin     |  |
|  | - TanStack Query + React Hook Form    |    | - Room DB (Offline Queue)      |  |
|  | - Recharts (Financial analytics)     |    | - NotificationListenerService  |  |
|  | - Hosted on Render Static Site (Free) |    | - SMS Receiver + Parser Engine |  |
|  +---------------------------------------+    +--------------------------------+  |
+-----------------------------------------|-----------------------------------------+
                                          | HTTPS / REST API (/api/v1)
                                          v
+-----------------------------------------------------------------------------------+
|                                 BACKEND LAYER                                     |
|                                                                                   |
|  Node.js + Express.js + TypeScript (Render Web Service - Free Tier)               |
|  - Security: Helmet, CORS, Rate Limiting, Argon2id, HTTP-only SameSite Cookies    |
|  - Double-Entry Financial Engine: Immutable balanced ledger entries (Debits=Credits) |
|  - Strict Integer Paise Math: 1 INR = 100 paise; ZERO floating-point operations  |
|  - Idempotency & Reconciliation Engine                                            |
|  - Audit Logging on all financial mutations                                      |
+-----------------------------------------|-----------------------------------------+
                                          | Prisma ORM (Connection Pooler)
                                          v
+-----------------------------------------------------------------------------------+
|                                DATABASE LAYER                                     |
|                                                                                   |
|  PostgreSQL (Neon Free Tier)                                                      |
|  - Tables: users, bank_accounts, categories, financial_transactions,              |
|            ledger_entries, transaction_sources, transfers, assets, liabilities,   |
|            devices, audit_logs, app_settings, etc.                               |
|  - BigInt paise monetary storage, UUID v4 primary keys, strict foreign keys       |
|  - Off-cloud independent encrypted backups (AES-256 + pg_dump)                    |
+-----------------------------------------------------------------------------------+
```

---

## 2. Financial Ledger & Calculation Architecture

### 2.1 Integer Paise Representation
- Monetary amounts stored strictly as `BigInt` (paise):
  `₹1,245.50` -> `124550` paise.
- All calculations, sums, and ledger balances operate on integers.
- Indian formatting helper: `formatINR(124550)` -> `₹1,245.50` or `₹1,00,000.00`.

### 2.2 Double-Entry Ledger Mechanics
Every posted financial movement creates at least 2 balanced `LedgerEntry` records:
- **Debit** = Increase in Assets / Expenses, or Decrease in Liabilities / Equity.
- **Credit** = Increase in Liabilities / Equity / Income, or Decrease in Assets.
- **Invariant**: `SUM(debit_paise) == SUM(credit_paise)` for every transaction.
- Account Balance at timestamp $T$:
  $$\text{Balance} = \text{Opening Balance} + \sum \text{Debits (to Asset)} - \sum \text{Credits (from Asset)}$$

---

## 3. Database Schema Blueprint (Prisma)

Core entity models:
1. `User`: Single master user with Argon2id hash, session tokens, locked status.
2. `Session`: Revocable HTTP-only cookie sessions with IP, user-agent, expiry.
3. `BankAccount`: Bank name, account number last 4, type (SAVINGS, CURRENT, SALARY, CASH, CREDIT_CARD), opening balance in paise, opening date, status.
4. `Category`: Hierarchical income/expense categories (icon, color, type).
5. `FinancialTransaction`: Core transaction master record with status, direction, reference, source, merchant.
6. `LedgerEntry`: Balanced double-entry record linked to an account or category.
7. `Transfer`: Links source and destination accounts with 1:1 ledger pairing.
8. `AuditLog`: Action, IP, entity type, diff payload, timestamp.
9. `Device`: Android device registration with public key, push token, sync state.
10. `Asset` & `Liability`: Gold, Stocks, Mutual Funds, Fixed Deposits, Loans.

---

## 4. Phase-by-Phase Roadmap

- **Phase 1: Foundation (Current Milestone)**
  - Full project structure: `backend/`, `frontend/`, `docs/`, `shared/`
  - Prisma Schema with complete Phase 1-6 model foundations
  - Secure Authentication: Argon2id, HTTP-only cookie sessions, rate-limiting, CSRF protection
  - User Provisioning CLI script (`npm run provision:admin`)
  - Bank Account Management: Full CRUD, opening balances, status management
  - Double-Entry Ledger scaffolding for opening balances and adjustments
  - Minimalist, high-end Dashboard UI in React + Tailwind (Inter font, neutral palette, zero visual clutter)
  - Phase 1 automated integration tests (Auth, Accounts, Ledger, Invariants)

- **Phase 2: Financial Transaction Engine & Categorization**
- **Phase 3: Android Native Collector App**
- **Phase 4: Bank Statement Importer (CSV/PDF/Excel)**
- **Phase 5: Wealth Management (Gold, Investments, FDs, Loans)**
- **Phase 6: Advanced Analytics & Financial Reports**
- **Phase 7: Financial AI Assistant (Offline/Ollama)**
