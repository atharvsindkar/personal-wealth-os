# PERSONAL WEALTH OS 🏛️

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Tests](https://img.shields.io/badge/Tests-49%20Passed-emerald)](backend/tests/)
[![Operating Cost](https://img.shields.io/badge/Monthly%20Cost-₹0%20(Free%20Tier)-positive)](docs/DEPLOYMENT_GUIDE.md)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-cyan)](https://react.dev/)
[![Android](https://img.shields.io/badge/Android-Kotlin%20%7C%20Compose-green)](android/)

> A private, single-user wealth management operating system designed to track your entire financial life: multi-bank accounts, automatic UPI & SMS transaction detection, double-entry accounting ledgers, in-memory statement imports, gold assets, equity & mutual fund portfolios, compounded fixed deposits, and offline financial AI intelligence.

Designed specifically to run on **100% free-tier infrastructure (Render + Neon) for ₹0/month**.

---

## ✨ Core Features

- **Double-Entry Financial Accounting**: Zero floating-point arithmetic. All monetary values stored strictly as PostgreSQL `BIGINT` integer paise (1 INR = 100 paise) with Indian numbering format (`₹1,50,000.00`).
- **Automatic Android Transaction Detection**: Native Kotlin app detects bank SMS alerts (HDFC, SBI, ICICI, Axis) and UPI push notifications (Google Pay, PhonePe, Paytm, BHIM, Cred) with an offline Room queue and WorkManager background sync.
- **In-Memory Bank Statement Import**: Parse `.csv`, `.xlsx`, `.xls`, and digital `.pdf` statements without storing files permanently on Render's ephemeral disk. Reconciles and filters duplicate transactions automatically.
- **Physical Gold & Precious Metals**: Track bullion, jewelry, and Sovereign Gold Bonds (SGB) with weight in grams, karat purity (24K, 22K, 18K), purchase cost, and live per-gram rate tracking.
- **Equities, Mutual Funds & ETFs**: Weighted-average buy price calculation, live valuation updates, and BUY/SELL order journaling.
- **Fixed Deposits with Compounding**: Compounding rules (Quarterly, Monthly, Half-Yearly, Annual), tenure progress bars, maturity schedules, and daily accrued interest calculations.
- **Loans & Debt Amortization**: Track principal payoff progress, interest portions, and monthly EMI schedules.
- **Financial Analytics & Offline Exports**: Historical net worth growth curve, income vs expense cash flow trends, category spend ranking, and one-click data export to CSV and native Excel (`.xlsx`).
- **Offline Financial AI Insights**: Deterministic rule-based anomaly detector (spending surges, emergency fund runway, debt-to-asset leverage ratios, recurring subscription audits) and composite 0-100 Financial Health Score. Zero financial data leaves your private server.

---

## 🏛️ System Architecture

| Component | Technology | Free-Tier Hosting | Monthly Cost |
|---|---|---|---|
| **Web Frontend** | React 18, Vite, TypeScript, Tailwind CSS, Recharts | Render Static Site | **₹0** |
| **Backend API** | Node.js, Express, TypeScript, Prisma ORM, Argon2id | Render Web Service | **₹0** |
| **Database** | Serverless PostgreSQL 16 (21 normalized tables) | Neon Free Tier | **₹0** |
| **Mobile App** | Kotlin, Jetpack Compose, Room, WorkManager | Private APK Sideload | **₹0** |

---

## 🚀 Quick Start Guide (Local Development)

### 1. Prerequisites
- **Node.js 20+** (Active LTS)
- **Neon PostgreSQL** free account at [neon.tech](https://neon.tech) (or local PostgreSQL)

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/<your-username>/personal-wealth-os.git
cd personal-wealth-os

# Install dependencies across all modules
npm --prefix backend install
npm --prefix frontend install
```

### 3. Configure Database
In `backend/.env` (and root `.env`), set your pooled Neon connection string:
```env
PORT=5050
DATABASE_URL="postgresql://<user>:<password>@<endpoint>-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
```

Push all 21 tables to your database:
```bash
powershell -Command "cd backend; npx prisma db push"
```

### 4. Create Your Private Administrator Login
```bash
npm --prefix backend run provision:admin
```
Follow the interactive prompt to set your email, name, and master password.

### 5. Start Development Servers
In two separate terminals:
```bash
# Terminal 1: Backend API (Port 5050)
npm --prefix backend run dev

# Terminal 2: Web Dashboard (Port 5173)
npm --prefix frontend run dev
```

Open **`http://localhost:5173`** in your browser and sign in!

---

## 🧪 Automated Test Suite

Run the full vitest test suite across all engines:
```bash
npm --prefix backend test
```
**All 10 test suites and 49 tests pass** with 100% mathematical precision:
- `money.test.ts` (paise precision & rounding)
- `ledger.test.ts` (double-entry invariants)
- `transaction-engine.test.ts` (transfers, refunds, reversals)
- `statement-import.test.ts` (HDFC, SBI, duplicate matching)
- `wealth-engine.test.ts` (FD compounding, gold price/gram, unit price averaging)
- `analytics.test.ts` (cash flow, savings rates, Excel buffer generation)
- `insight-engine.test.ts` (spending spikes, runway, health score)
- `password.test.ts` (RFC 9106 Argon2id WebAssembly security)
- `mobile-sync.test.ts` (Android sync API)
- `api.test.ts` (session security & rate limiting)

---

## 🌐 Production Cloud Deployment (₹0/mo)

Personal Wealth OS includes complete infrastructure specifications and deployment guides for zero-cost hosting:

- **Blueprint**: [`render.yaml`](render.yaml) for automated one-click Render deployment.
- **Production Runbook**: [`docs/DEPLOYMENT_GUIDE.md`](docs/DEPLOYMENT_GUIDE.md).
- **Android Sideloading Guide**: [`docs/ANDROID_SETUP.md`](docs/ANDROID_SETUP.md).

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
