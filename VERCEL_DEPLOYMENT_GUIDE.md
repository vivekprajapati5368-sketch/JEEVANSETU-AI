# JEEVANSETU AI – Unified Vercel Full-Stack Deployment Guide

This guide details how **JEEVANSETU AI (जीवनसेतु AI)** is architected to run both the **React Frontend** and the **FastAPI Python Backend** together on Vercel as a single unified deployment.

---

## 1. Architecture Overview

```
JEEVANSETU AI/
├── api/
│   └── index.py             # Serverless ASGI entrypoint for Python FastAPI
├── backend/
│   ├── app/                 # FastAPI application, routers, models, schemas, ML services
│   └── ...
├── frontend/
│   ├── src/                 # React 18 + Vite + TypeScript + Tailwind CSS UI
│   ├── dist/                # Production optimized static web bundle
│   └── ...
├── requirements.txt         # Serverless Python dependencies for Vercel
├── vercel.json              # Unified routing and rewrites specification
└── jeevansetu.db            # Seeded SQLite database (replicated to /tmp in cloud)
```

### Route Mappings in `vercel.json`
- **`/api/:path*`** $\rightarrow$ Handled by the FastAPI Serverless Function in `api/index.py`
- **`/docs` & `/openapi.json`** $\rightarrow$ Interactive OpenAPI Swagger documentation
- **`/health`** $\rightarrow$ Health check endpoint
- **`/(.*)`** $\rightarrow$ SPA frontend routed to `/index.html`

---

## 2. Immediate Claim Link (Active Now)

You can claim this newly generated full-stack deployment directly into your Vercel account:

👉 **[Claim Your Deployment on Vercel](https://vercel.com/claim-deployment?code=18e10eb1-f677-4c62-b25b-37f141819d21)**

Once claimed:
1. It is permanently saved under your personal or organization Vercel dashboard.
2. Vercel automatically assigns a clean public domain: `https://<your-project-name>.vercel.app`.
3. You can set a custom domain under **Project Settings > Domains**.

---

## 3. Connecting to GitHub for Automated Full-Stack Builds

Connecting the repository to GitHub allows Vercel's cloud build servers (Linux) to automatically package both the frontend and the Python serverless function on every git push:

### Step 1: Push Local Code to GitHub
Run the following in PowerShell/terminal:
```bash
git remote add origin https://github.com/<your-username>/jeevansetu-ai.git
git branch -M master
git push -u origin master
```

### Step 2: Import into Vercel
1. Go to [vercel.com/new](https://vercel.com/new).
2. Select your `jeevansetu-ai` repository.
3. Leave the default settings (Vercel automatically detects `vercel.json` and `requirements.txt`).
4. Click **Deploy**.

Within 60 seconds, your site will be live with:
- Frontend: `https://<your-project>.vercel.app`
- Backend API: `https://<your-project>.vercel.app/api`
- Interactive Swagger Docs: `https://<your-project>.vercel.app/docs`

---

## 4. Database Storage Options

1. **Default (Zero-Config Serverless SQLite)**:
   - On cold start, `api/index.py` copies the pre-seeded `jeevansetu.db` to `/tmp/jeevansetu.db` (writable directory in serverless runtime).
   - All 6 Delhi hospitals, ambulances, doctors, beds, and demo accounts are pre-loaded and ready.
2. **Persistent Cloud PostgreSQL (Optional)**:
   - If you want persistent state shared across multiple devices, create a free database on [Neon.tech](https://neon.tech) or [Supabase](https://supabase.com).
   - In Vercel Project Settings > **Environment Variables**, add:
     - `DATABASE_URL` = `postgresql://user:password@ep-host.region.neon.tech/neondb?sslmode=require`

---

## 5. Universal Demo Credentials
All pre-seeded accounts use the password: **`Password@123`**

- **Hospital Admin**: `admin.aiims@jeevansetu.gov.in`
- **Doctor**: `dr.rajiv@aiims.gov.in`
- **Ambulance Driver**: `driver.als1@jeevansetu.gov.in`
- **Traffic Police**: `traffic.south@delhipolice.gov.in`
- **Super Administrator**: `superadmin@jeevansetu.gov.in`
- **Citizen / Patient**: `citizen.vikram@gmail.com`
