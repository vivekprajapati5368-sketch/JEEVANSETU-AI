# JEEVANSETU AI – Production Cloud Deployment Guide

**Target Tier**: 100% Free / Open-Source Cloud Infrastructure  
**Platforms**: GitHub Pages (Frontend) + Render / Railway (Backend) + Neon / Supabase (PostgreSQL)  
**Date**: November 2026  

---

## 1. Cloud Architecture Overview

```
[ User Browser / Mobile Web ]
            │
            ├─► HTTPS ──► [ Frontend on GitHub Pages ] (React + Vite + Leaflet)
            │
            └─► WSS / HTTPS ──► [ Backend on Render / Railway ] (FastAPI + WebSockets)
                                         │
                                         ▼
                            [ PostgreSQL Database on Neon / Supabase ]
```

---

## 2. Deploying the PostgreSQL Database (Free Tier)

1. **Option A: Neon (neon.tech) - Recommended**
   - Create a free project on [neon.tech](https://neon.tech).
   - Copy your connection string: `postgresql://user:password@ep-xyz.us-east-2.aws.neon.tech/neondb?sslmode=require`.

2. **Option B: Supabase (supabase.com)**
   - Create a free database project and copy the Transaction Pooler or Direct URL.

---

## 3. Deploying the Backend (Render or Railway)

### Using Render (render.com):
1. Create a new **Web Service** connected to your GitHub repository.
2. Set **Root Directory**: `.`
3. Set **Runtime**: `Python 3`
4. Set **Build Command**:
   ```bash
   pip install -r backend/requirements.txt
   ```
5. Set **Start Command**:
   ```bash
   uvicorn backend.app.main:app --host 0.0.0.0 --port $PORT
   ```
6. Add the following **Environment Variables**:
   - `DATABASE_URL`: Your PostgreSQL connection string.
   - `SECRET_KEY`: A strong random string for JWT signatures.
   - `GEMINI_API_KEY`: *(Optional)* Your free Google Gemini API key.

---

## 4. Deploying the Frontend (GitHub Pages via GitHub Actions)

This repository includes an automated workflow at `.github/workflows/deploy.yml`:

1. Push the repository to a new GitHub repo (`main` or `master` branch).
2. Open **Settings -> Pages** on GitHub and set **Build and deployment Source** to **GitHub Actions**.
3. *(Optional, for live multi-user backend sync)* Open **Settings -> Secrets and variables -> Actions -> Variables** and set:
   - `VITE_API_URL`: `https://your-backend-app.onrender.com/api`
   - `VITE_WS_URL`: `wss://your-backend-app.onrender.com`
   Without these variables, the GitHub Pages site runs cleanly in location-aware standalone mode.
4. GitHub Actions automatically runs backend `pytest`, frontend `oxlint`, `tsc -b --noEmit`, `npm run build` (with `VITE_BASE_PATH` and `404.html` SPA fallback), and publishes to `https://<your-github-username>.github.io/<repo-name>/`.

---

## 5. Docker Deployment (Self-Hosted Option)

A `Dockerfile` can be used to run the unified stack:
```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ backend/
EXPOSE 8000
CMD ["uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```
Build and run:
```bash
docker build -t jeevansetu-backend .
docker run -p 8000:8000 -e DATABASE_URL="sqlite:///./jeevansetu.db" jeevansetu-backend
```
