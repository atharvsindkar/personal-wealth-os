# Personal Wealth OS — Production Deployment Guide (Render & Neon Free Tier)

Target Operating Cost: **₹0 / month**

---

## 1. Free-Tier Infrastructure Architecture

| Service | Role | Provider | Cost | Tier Spec |
|---|---|---|---|---|
| PostgreSQL | Central Database | **Neon** | ₹0/mo | 0.5 GB storage, connection pooler, autosuspend |
| Web Service | Node.js Backend API | **Render** | ₹0/mo | 512 MB RAM, spins down on idle (cold starts) |
| Static Site | React Frontend | **Render** | ₹0/mo | Free CDN, custom subdomains, zero spin down |
| Source Control | Git Repository | **GitHub** | ₹0/mo | Private repository |

---

## 2. Step 1: Database Setup (Neon PostgreSQL)

1. Create a free account at [neon.tech](https://neon.tech).
2. Create a new project named `personal-wealth-os` in the nearest region (e.g., `AWS ap-southeast-1 Singapore` or `AWS ap-south-1 Mumbai`).
3. Copy the **Pooled Connection String**:
   ```
   postgresql://[user]:[password]@[neon-hostname]/neondb?sslmode=require
   ```
4. Run migrations from your local workspace:
   ```bash
   cd backend
   npx prisma db push
   ```

---

## 3. Step 2: Backend Deployment (Render Web Service)

1. Log in to [dashboard.render.com](https://dashboard.render.com).
2. Click **New +** -> **Web Service**.
3. Connect your GitHub repository.
4. Set the following configuration:
   - **Name**: `wealth-os-backend`
   - **Root Directory**: `backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run prisma:generate && npm run build`
   - **Start Command**: `node dist/server.js`
   - **Instance Type**: `Free`
5. Configure Environment Variables:
   - `NODE_ENV`: `production`
   - `DATABASE_URL`: Your Neon connection string (with `?sslmode=require`)
   - `COOKIE_SECRET`: A secure 32+ character random string
   - `SESSION_COOKIE_NAME`: `wealth_os_session`
   - `SESSION_TTL_HOURS`: `720`
   - `CORS_ORIGIN`: Your Render static site URL (e.g., `https://wealth-os.onrender.com`)
   - `TZ`: `Asia/Kolkata`
6. Deploy the web service.

---

## 4. Step 3: Initial Administrator Provisioning

Since registration is disabled for private single-user security, provision your initial master account:

- Through the Render Shell terminal:
  ```bash
  npm run provision:admin
  ```
  Follow the secure prompt to define your administrator email, name, and master password.

---

## 5. Step 4: Frontend Deployment (Render Static Site)

1. Click **New +** -> **Static Site**.
2. Connect your GitHub repository.
3. Set the following configuration:
   - **Name**: `wealth-os-app`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
4. Set **Rewrite Rule**:
   - `/*` -> `/index.html` (Status: 200) for SPA routing.
5. Create a reverse proxy or point frontend API client to your backend service domain.

---

## 6. Cold-Start Tolerance Architecture

Render Free web services spin down after 15 minutes of inactivity. When a request arrives, a cold start takes approximately 30–50 seconds:
- Frontend Axios client includes exponential backoff retry interceptors.
- UI displays a clean status indicator while the backend engine awakens.
