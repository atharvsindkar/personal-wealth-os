# Personal Wealth OS — Production Deployment Guide

This guide documents the complete deployment, initial provisioning, and operations lifecycle for **Personal Wealth OS**.

Operating target: **₹0 per month**, hosted exclusively on 100% free-tier cloud infrastructure.

---

## 1. Zero-Cost Infrastructure Architecture

| Tier | Provider | Service Plan | Monthly Cost | Constraints & Strategies |
|---|---|---|---|---|
| **Database** | Neon | Free Serverless Postgres | ₹0 | 0.5 GB storage, connection pooling enabled. |
| **Backend API** | Render | Free Web Service | ₹0 | 512 MB RAM, ephemeral disk (RAM-only file parsing), spin-down after 15m inactivity. |
| **Frontend Web** | Render | Free Static Site | ₹0 | Unlimited bandwidth, global CDN, automated SSL. |
| **Android App** | Self-hosted | Private APK Sideload | ₹0 | Direct local installation; no Google Play developer fee ($25). |
| **Source Code** | GitHub | Private Repository | ₹0 | Unlimited private commits and actions. |

---

## 2. Step 1: Database Setup on Neon (Free Tier)

1. Sign up at [neon.tech](https://neon.tech) (Free Plan, no credit card required).
2. Create a new project:
   - **Project Name**: `personal-wealth-os`
   - **Postgres Version**: `16`
   - **Region**: `Asia Pacific (Singapore) - ap-southeast-1`
3. In the Neon Dashboard, go to **Connection Details**:
   - Select **Pooled connection** (uses PgBouncer, essential for serverless and free-tier scale).
   - Copy the connection string. It will look like:
     ```env
     DATABASE_URL="postgresql://<user>:<password>@<endpoint>-pooler.ap-southeast-1.aws.neon.tech/wealth_os?sslmode=require"
     ```

---

## 3. Step 2: Backend API Deployment on Render (Free Plan)

### Option A: Using Render Blueprint (`render.yaml`)
1. Push your repository to your private GitHub repo.
2. Sign in to [render.com](https://render.com).
3. Click **New +** -> **Blueprint**.
4. Connect your GitHub repository. Render will automatically detect `render.yaml`.
5. Fill in the required secret variables:
   - `DATABASE_URL`: Your pooled Neon connection string from Step 1.
   - `CORS_ORIGIN`: Your frontend URL (e.g. `https://personal-wealth-os-web.onrender.com`).
6. Click **Apply**.

### Option B: Manual Web Service Setup
1. In Render Dashboard, click **New +** -> **Web Service**.
2. Connect your private repository:
   - **Name**: `personal-wealth-os-api`
   - **Region**: `Singapore`
   - **Root Directory**: `backend`
   - **Runtime**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `node dist/server.js`
   - **Plan**: `Free`
3. Add Environment Variables:
   - `NODE_ENV`: `production`
   - `PORT`: `10000`
   - `DATABASE_URL`: `<Your Neon pooled connection string>`
   - `JWT_SECRET`: `<64+ char random hex string>`
   - `CORS_ORIGIN`: `https://personal-wealth-os-web.onrender.com`
   - `COOKIE_DOMAIN`: (leave empty for default same-origin cookie matching)
4. Click **Create Web Service**.

---

## 4. Step 3: Database Migrations & Initial Administrator Provisioning

Once Render finishes deploying the backend service, provision the database schema and create your single private administrator account:

### Push Prisma Schema to Neon:
From your local terminal (pointing `DATABASE_URL` to your Neon production string):
```bash
cd backend
npx prisma db push
```

### Run Admin Provisioning CLI:
Execute the interactive provisioning script:
```bash
npm run provision:admin
```
Follow the interactive prompts:
```
--- PERSONAL WEALTH OS ADMIN PROVISIONING ---
Enter Admin Email: your-email@domain.com
Enter Admin Full Name: Your Name
Enter Master Password (min 12 chars): ***************
Confirm Master Password: ***************
```
*Note: Master passwords are encrypted with RFC 9106 Argon2id (pure WebAssembly). No plain-text or default passwords exist anywhere in source code.*

---

## 5. Step 4: Frontend Web Dashboard Deployment on Render

1. In Render Dashboard, click **New +** -> **Static Site**.
2. Connect your private repository:
   - **Name**: `personal-wealth-os-web`
   - **Region**: `Singapore`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
3. Add Redirects / Rewrites in Render Static Site Settings:
   - **Rewrite**:
     - Source: `/api/*`
     - Destination: `https://personal-wealth-os-api.onrender.com/api/*`
   - **Rewrite** (for SPA navigation):
     - Source: `/*`
     - Destination: `/index.html`
4. Click **Create Static Site**.

Your Personal Wealth OS dashboard is now live and fully protected by HTTPS at `https://personal-wealth-os-web.onrender.com`.

---

## 6. Step 5: Android Collector App Build & Sideloading

The native Android app detects SMS alerts and UPI notifications on your personal Android device and syncs them automatically to your backend.

### Prerequisites:
- Android Studio Ladybug or later.
- Android device running Android 9.0 (API 28) or higher.

### 1. Configure Production URL in Android:
Open `android/app/src/main/java/com/personalwealthos/app/api/WealthOsApiService.kt` (or `build.gradle.kts` `buildConfigField`):
Set the base URL to your Render API subdomain:
```kotlin
const val BASE_URL = "https://personal-wealth-os-api.onrender.com/api/v1/"
```

### 2. Generate Release APK:
From your terminal in the `android/` directory:
```bash
cd android
./gradlew assembleRelease
```
The compiled APK will be output to:
`android/app/build/outputs/apk/release/app-release.apk`

### 3. Sideloading onto your Android Phone:
1. Transfer `app-release.apk` to your phone via USB cable or Google Drive / private link.
2. In Android Settings, enable **Install Unknown Apps** for your file browser.
3. Tap the APK to install.
4. Launch **Wealth OS** on your phone.
5. In **Permissions Setup**:
   - Grant **Notification Access** (allows reading GPay, PhonePe, Paytm alerts).
   - Grant **SMS Permission** (allows parsing HDFC, SBI, ICICI, Axis bank transaction SMS).
   - Enable **Biometric Protection** (Fingerprint / Face Unlock).
6. In **Settings**, enter your Master Email and Password to pair your device.

---

## 7. Render Free Tier Cold-Start Tolerance

On Render's Free tier, the web service spins down after 15 minutes of inactivity:
- **First request after sleep**: Takes ~30 to 45 seconds to wake up (spin-up).
- **Subsequent requests**: Respond within milliseconds.
- **Frontend & Android handling**:
  - The React frontend displays a clean spinner while waiting for the health check.
  - The Android WorkManager uses exponential backoff and automatically retries background sync when the server wakes up.

---

## 8. Independent Encrypted Backups & Disaster Recovery

Render Free tier uses ephemeral disk. Never store permanent backups on the server disk.

### 1. Manual One-Click Export (Zero Effort):
1. Navigate to **Reports & Analytics** in the web dashboard.
2. Click **Full Wealth Snapshot (Excel)** and **Transactions (CSV)**.
3. Save the downloaded files to an encrypted folder on your local computer or secure cloud storage.

### 2. Full PostgreSQL Database Dump:
Run a raw SQL dump from your local computer:
```bash
pg_dump "postgresql://<user>:<pass>@<endpoint>-pooler.ap-southeast-1.aws.neon.tech/wealth_os?sslmode=require" > wealth_os_backup_$(date +%Y%m%d).sql
```

### 3. Restore to a New Database:
```bash
psql "postgresql://<user>:<pass>@<endpoint>-pooler.ap-southeast-1.aws.neon.tech/wealth_os?sslmode=require" < wealth_os_backup_20261109.sql
```

---

## 9. Security & Compliance Checklist

- [x] **Zero Paid Subscriptions**: Operating monthly cost is exactly ₹0.
- [x] **Argon2id Password Security**: Uses RFC 9106 pure WebAssembly hashing (`hash-wasm`).
- [x] **HTTP-Only Secure Cookie Sessions**: Browser sessions are protected against XSS and CSRF.
- [x] **Rate Limiting & Account Lockout**: Limits failed login attempts to prevent brute-force attacks.
- [x] **Zero Ephemeral Disk Leaks**: Statement parsing takes place exclusively in memory buffers (`multer.memoryStorage()`).
- [x] **Double-Entry Financial Invariants**: Internal transfers and ledger adjustments maintain conservation of value without floating-point errors.
- [x] **On-Device Private Parsing**: Android app parses messages locally; OTPs and private SMS never leave the device.
