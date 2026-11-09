# How to Access JEEVANSETU AI on Different Phones, Computers & Vercel

---

## 📱 Option 1: Access Instantly from Any Mobile Phone or Laptop on Your Wi-Fi

You don't even need to wait for cloud deployment to test on your phone right now! Both the frontend and backend servers are already configured and running on `0.0.0.0`.

1. Make sure your phone/laptop is connected to the same Wi-Fi network as this computer.
2. Open your phone's browser (Chrome / Safari) and go to:
   ```
   http://192.168.1.14:5173
   ```
3. When prompted, tap **"Allow"** for Location Access.
   - Your phone will automatically detect your live mobile GPS position!
   - You can test One-Tap SOS, Live Ambulance Tracking, Hospital Finder, and Voice SOS in Hindi, English, and Bengali directly on your phone!

---

## 🚀 Option 2: 1-Click Claim to Your Personal Vercel Account

A temporary deployment has already been generated via the Vercel CLI.

👉 **[Click Here to Claim Deployment to Your Vercel Account](https://vercel.com/claim-deployment?code=370d4794-db39-48e8-be16-7ced333e7520)**

When you open this link while logged into [vercel.com](https://vercel.com):
1. Vercel will ask you to confirm adding this deployment to your personal or team account.
2. Vercel will assign you a permanent public domain (e.g., `https://jeevansetu-ai.vercel.app`).
3. You can share that URL with anyone across the world on any device.

---

## 🌐 Option 3: Deploy via GitHub + Vercel Dashboard (Standard Production Path)

1. Create a new repository on your GitHub account (e.g. `jeevansetu-ai`).
2. In your terminal, link your repository and push the code:
   ```bash
   git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/jeevansetu-ai.git
   git branch -M main
   git push -u origin main
   ```
3. Go to [vercel.com/new](https://vercel.com/new).
4. Click **Import** next to your `jeevansetu-ai` repository.
5. In the configuration settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: Select `frontend` (or leave default root as `vercel.json` is configured)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
6. Click **Deploy**.

---

## 💻 Option 4: Direct Deployment via Vercel CLI

In your terminal, log in to your Vercel account:
```powershell
cd "c:\Users\Vivek\Desktop\JEEVANSETU AI\frontend"
npx vercel login
```
After confirming the authentication email from Vercel in your browser, deploy directly to production:
```powershell
npx vercel --prod
```
Vercel CLI will immediately print your live permanent URL!
