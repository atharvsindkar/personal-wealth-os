# Personal Wealth OS — Database Design & Financial Ledger Architecture

## 1. Principles

1. **Integer Arithmetic**:
   - All amounts are stored as integer paise (`BigInt` / PostgreSQL `BIGINT`).
   - ₹1.00 = `100` paise.
   - ₹1,50,000.75 = `15000075` paise.
   - Zero floating-point drift or rounding errors.

2. **Immutable Double-Entry Ledger**:
   - Financial movements are never silently updated or deleted.
   - Every transaction posts balancing `LedgerEntry` records (Total Debits = Total Credits).
   - Corrections are processed as reversal or adjustment entries with full audit traces.

3. **Ownership Isolation**:
   - Every single entity carries a `userId` foreign key.
   - Authentication and session middlewares strictly enforce user ownership.

4. **Auditability**:
   - All critical mutations create an `AuditLog` entry documenting the operation, previous values, new values, IP, and timestamp.

---

## 2. Table Summary

| Table | Description |
|---|---|
| `users` | Root personal account, Argon2id hash, session & lock tracking |
| `sessions` | HTTP-only cookie session tokens with expiration and IP tracking |
| `bank_accounts` | Bank accounts, credit cards, cash accounts, opening balance |
| `categories` | Income & expense taxonomy with optional parent hierarchy |
| `financial_transactions` | Master transaction records (manual, SMS, notification, import) |
| `ledger_entries` | Balanced double-entry debit & credit rows |
| `transaction_sources` | Audit metadata of raw incoming SMS / notifications for idempotency |
| `transfers` | Atomic account-to-account transfer linkage |
| `assets` | Physical assets, real estate, gold (weight & purity) |
| `asset_valuations` | Historical valuation snapshot records |
| `investments` | Stocks, Mutual Funds, ETFs with units and cost basis |
| `investment_transactions` | Buy, sell, dividend transactions |
| `fixed_deposits` | Term deposits with compounding rules and maturity schedule |
| `liabilities` | Loans and credit card balances |
| `liability_payments` | Principal vs interest breakdown payments |
| `budgets` | Monthly/yearly category budget caps |
| `recurring_transactions` | Standing instructions and recurring cash flows |
| `devices` | Registered Android collector devices |
| `statement_imports` | Statement upload batches with reconciliation audit |
| `audit_logs` | Immutable audit trail for all system mutations |
| `app_settings` | Key-value preferences (theme, notification config, etc.) |
