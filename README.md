# PERSONAL WEALTH OS

> A private, single-user personal wealth management operating system designed to track net worth, bank accounts, UPI transactions, cash, gold, investments, loans, and double-entry financial ledgers.

---

## 🏛️ System Architecture

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, TanStack Query, Recharts, Lucide React (Designed for Render Static Site - Free Tier).
- **Backend**: Node.js, Express, TypeScript, Prisma ORM, Zod, Argon2id, HTTP-only Cookie Sessions (Designed for Render Web Service - Free Tier).
- **Database**: PostgreSQL (Neon Free Tier) with 21 normalized double-entry tables.
- **Precision**: Zero floating-point math. All financial amounts stored strictly as `BigInt` integer paise (1 INR = 100 paise) with Indian numbering conventions (`₹12,34,567.89`).
- **Target Operating Cost**: ₹0 / month.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Node.js 20+ (Active LTS)
- npm 10+
- PostgreSQL database (or free Neon account)

### 2. Installation
```bash
# Clone the repository
git clone <repository-url>
cd "Wealth Tracker"

# Install dependencies across all workspaces
npm --prefix backend install
npm --prefix frontend install
```

### 3. Environment Setup
Configure your database connection in `backend/.env`:
```env
PORT=5000
DATABASE_URL="postgresql://user:password@host/neondb?sslmode=require"
COOKIE_SECRET="super-secret-random-key-at-least-32-chars-long"
SESSION_COOKIE_NAME="wealth_os_session"
CORS_ORIGIN="http://localhost:5173"
TZ="Asia/Kolkata"
```

### 4. Push Schema to Database
```bash
cd backend
npx prisma db push
```

### 5. Provision Master Administrator Account
Since public user registration is intentionally removed for security, provision your initial master account via the CLI:
```bash
cd backend
npm run provision:admin
```
Follow the interactive prompt to set your email, name, and master password. This also initializes default financial categories and your primary cash wallet.

### 6. Run Development Servers
In two separate terminals:
```bash
# Terminal 1: Backend API (Port 5000)
npm run dev:backend

# Terminal 2: Web Dashboard (Port 5173)
npm run dev:frontend
```
Open `http://localhost:5173` to access the Personal Wealth OS dashboard.

---

## 🧪 Testing

Run the automated Vitest test suite:
```bash
npm run test
```
All 20 unit and integration tests (precision paise math, double-entry ledger invariants, Argon2id cryptography, and API route security) run with 100% mathematical verification.

---

## 📚 Project Documentation

- [`ARCHITECTURE.md`](file:///c:/Users/Atharv/Desktop/Personal%20Projects/Wealth%20Tracker/docs/ARCHITECTURE.md)
- [`DATABASE_DESIGN.md`](file:///c:/Users/Atharv/Desktop/Personal%20Projects/Wealth%20Tracker/docs/DATABASE_DESIGN.md)
- [`API_DOCUMENTATION.md`](file:///c:/Users/Atharv/Desktop/Personal%20Projects/Wealth%20Tracker/docs/API_DOCUMENTATION.md)
- [`DEPLOYMENT.md`](file:///c:/Users/Atharv/Desktop/Personal%20Projects/Wealth%20Tracker/docs/DEPLOYMENT.md)
- [`SECURITY.md`](file:///c:/Users/Atharv/Desktop/Personal%20Projects/Wealth%20Tracker/docs/SECURITY.md)
- [`BACKUP_AND_RESTORE.md`](file:///c:/Users/Atharv/Desktop/Personal%20Projects/Wealth%20Tracker/docs/BACKUP_AND_RESTORE.md)
- [`TESTING.md`](file:///c:/Users/Atharv/Desktop/Personal%20Projects/Wealth%20Tracker/docs/TESTING.md)
- [`ANDROID_SETUP.md`](file:///c:/Users/Atharv/Desktop/Personal%20Projects/Wealth%20Tracker/docs/ANDROID_SETUP.md)
- [`IMPLEMENTATION_PROGRESS.md`](file:///c:/Users/Atharv/Desktop/Personal%20Projects/Wealth%20Tracker/docs/IMPLEMENTATION_PROGRESS.md)
