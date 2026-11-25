# JEEVANSETU AI – GitHub Deployment Guide

This guide covers deploying **JEEVANSETU AI** from a new GitHub repository with GitHub Actions & GitHub Pages (completely replacing Vercel).

---

## 1. Create a New GitHub Repository & Push

1. Create a new empty repository on [GitHub](https://github.com/new) (for example, `jeevansetu-ai`) without initializing a README or `.gitignore`.
2. Add the remote and push your branch from this project directory:
   ```bash
   git remote add origin https://github.com/<your-username>/<your-repo-name>.git
   git branch -M main
   git push -u origin main
   ```

---

## 2. Enable GitHub Pages (Automated CI/CD)

1. In your GitHub repository, go to **Settings -> Pages**.
2. Under **Build and deployment -> Source**, select **GitHub Actions**.
3. The included workflow `.github/workflows/deploy.yml` runs automatically on every push to `main` (or `master`):
   - Runs backend tests (`python -m pytest backend/tests/`)
   - Runs frontend static checks (`npm run lint`, `npx tsc -b --noEmit`)
   - Builds the Vite SPA with automatic `VITE_BASE_PATH` (`/your-repo-name/` or `/`) and copies `dist/index.html` to `dist/404.html` so direct client-side routes like `/track` and `/hospitals` load cleanly on refresh
   - Publishes `frontend/dist` to GitHub Pages

Your live URL will be:
- `https://<your-username>.github.io/<your-repo-name>/`

---

## 3. Optional Live Backend Connection (Render / Railway)

By default, the GitHub Pages frontend works standalone with location-aware fleet resolution, browser Geolocation + OpenStreetMap Overpass/Nominatim discovery, and interactive GPS simulation.

To also connect a persistent multi-user FastAPI backend:
1. Deploy the FastAPI service (`backend/app/main.py`) on Render, Railway, or Fly.io using `backend/requirements.txt`.
2. In your GitHub repository go to **Settings -> Secrets and variables -> Actions -> Variables**.
3. Add repository variables:
   - `VITE_API_URL`: `https://<your-backend-host>/api`
   - `VITE_WS_URL`: `wss://<your-backend-host>`
4. Re-run the **Verify & Deploy JEEVANSETU AI to GitHub Pages** workflow from the **Actions** tab.
