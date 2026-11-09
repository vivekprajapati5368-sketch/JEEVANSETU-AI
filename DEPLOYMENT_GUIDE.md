# JEEVANSETU AI – Production Cloud Deployment Guide

**Target Tier**: 100% Free / Open-Source Cloud Infrastructure  
**Platforms**: Render / Railway / Vercel / Neon / Supabase  
**Date**: November 2026  

---

## 1. Cloud Architecture Overview

```
[ User Browser / Mobile Web ]
            │
            ├─► HTTPS ──► [ Frontend on Vercel / Render Static ] (React + Vite + Leaflet)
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
1. Create a new **Web Service** connected to your repository.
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

## 4. Deploying the Frontend (Vercel or Netlify)

### Using Vercel (vercel.com):
1. Import your Git repository into Vercel.
2. Set **Root Directory**: `frontend`
3. Set **Framework Preset**: `Vite`
4. Set **Build Command**: `npm run build`
5. Set **Output Directory**: `dist`
6. Add **Environment Variables**:
   - `VITE_API_URL`: `https://your-backend-app.onrender.com/api`
   - `VITE_WS_URL`: `wss://your-backend-app.onrender.com`
7. Click **Deploy**.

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
