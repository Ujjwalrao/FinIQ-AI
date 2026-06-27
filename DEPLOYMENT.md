# DEPLOYMENT.md — Going live with Vercel + Render.com (both free)

This walks through deploying the whole FinIQ stack: backend on Render.com,
frontend on Vercel. Both have free tiers sufficient for this project.

**Order matters**: deploy the backend first, since the frontend needs its URL.

---

## Part 1 — Backend on Render.com

### 1. Push the `backend/` folder to GitHub
Render deploys from a Git repo. If you haven't already:
```bash
cd finiq                  # the folder containing backend/ and frontend/
git init
git add .
git commit -m "Initial FinIQ commit"
git branch -M main
git remote add origin https://github.com/<your-username>/finiq.git
git push -u origin main
```

### 2. Create the Render service
1. Go to **https://dashboard.render.com** → sign up / log in (free, GitHub login works).
2. Click **New +** → **Blueprint**.
3. Connect your GitHub account if prompted, then select the `finiq` repo.
4. Render detects `backend/render.yaml` automatically and shows the `finiq-backend`
   service it's about to create. Click **Apply**.

   *(No `render.yaml`, or prefer manual setup? Click **New +** → **Web Service**
   instead, point it at the repo, and set: Root Directory = `backend`,
   Build Command = `pip install -r requirements.txt && python models/scripts/train_all.py`,
   Start Command = `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, Plan = Free.)*

### 3. Wait for the first deploy
The build step installs all dependencies **and trains all 10 ML models** (the
`train_all.py` call), which takes a few minutes on Render's free-tier CPU —
slower than your own machine, mostly due to TensorFlow's install size (~300MB).
Expect 5-10 minutes for the very first deploy. Watch the build log in the Render
dashboard; you should see the same "SUMMARY — All 10 models trained successfully"
output you saw locally.

### 4. Note your backend URL
Once live, Render shows a URL like:
```
https://finiq-backend.onrender.com
```
Test it: open `https://finiq-backend.onrender.com/health` in a browser — you
should see `{"status":"ok","models_dir_exists":true,"saved_model_artifact_count":32}`.
Also check `https://finiq-backend.onrender.com/docs` for the live Swagger UI.

### A note on Render's free tier
Free web services on Render **spin down after 15 minutes of inactivity** and
take ~30-60 seconds to wake up on the next request (a "cold start"). This is
normal — the first request after idle time will be slow, then fast again.
If this matters for your use case, Render's paid tier removes the spin-down.

---

### Alternative: deploying without GitHub (Vercel CLI)
If you'd rather not push to GitHub, Vercel's CLI can deploy directly from your
machine:
```bash
cd frontend
npm install -g vercel
vercel login
vercel --prod
```
It'll prompt for the environment variable on first deploy, or set it ahead of
time with `vercel env add VITE_API_BASE_URL production`. Note Render does not
offer an equivalent no-git CLI deploy path — the backend still needs a GitHub
(or GitLab/Bitbucket) repo connected.

---

## Part 2 — Frontend on Vercel

### 1. Get your Render backend URL ready
You'll need it for the next step (e.g. `https://finiq-backend.onrender.com`).

### 2. Import the project on Vercel
1. Go to **https://vercel.com** → sign up / log in (GitHub login works).
2. Click **Add New...** → **Project**.
3. Import the same `finiq` GitHub repo.
4. Vercel will ask for the **Root Directory** — set it to `frontend`.
5. Framework Preset should auto-detect as **Vite**. Build Command
   (`npm run build`) and Output Directory (`dist`) are also auto-filled
   correctly via `frontend/vercel.json`.

### 3. Set the environment variable
Before clicking Deploy, expand **Environment Variables** and add:

| Key | Value |
|---|---|
| `VITE_API_BASE_URL` | `https://finiq-backend.onrender.com` (your actual Render URL, no trailing slash) |

This is essential — without it, the deployed frontend will try to call
`localhost:8000`, which doesn't exist in production.

### 4. Deploy
Click **Deploy**. Vercel builds and gives you a URL like:
```
https://finiq.vercel.app
```

### 5. Point the backend's CORS at your new frontend URL
Go back to the **Render dashboard** → your `finiq-backend` service → **Environment**
→ add:

| Key | Value |
|---|---|
| `FRONTEND_URL` | `https://finiq.vercel.app` (your actual Vercel URL, no trailing slash) |

Save — Render will automatically redeploy with the new CORS origin allowed.
(This is the `FRONTEND_URL` env var referenced in `backend/app/main.py`.)

### 6. Verify end to end
Open your Vercel URL, try any calculator, then try one with an AI widget (e.g.
the EMI calculator's Loan Approval Estimate) — if it loads a prediction instead
of an error, frontend ↔ backend ↔ CORS are all wired correctly.

---

## Redeploying after changes

Both Vercel and Render auto-redeploy on every `git push` to your connected
branch by default — no extra steps needed for routine updates.

If you retrain a model locally and want the *exact* new `.pkl` files (rather
than letting Render retrain from scratch on its own infra), you have two
options: (a) just `git push` — Render's build command re-runs `train_all.py`
itself every deploy, so this is usually all you need; or (b) commit the
`backend/models/saved/` files directly to git and change the Render build
command to skip training (`pip install -r requirements.txt` only) — only worth
doing if you want bit-for-bit identical models between your machine and prod.

## Custom domains (optional)

Both platforms support custom domains for free:
- **Vercel**: Project → Settings → Domains → add your domain, then update your
  DNS as instructed.
- **Render**: Service → Settings → Custom Domains → same idea.

If you add a custom domain to the frontend, remember to update `FRONTEND_URL`
on Render to match (and/or add it to `EXTRA_ALLOWED_ORIGINS` if you want both
the Vercel-assigned URL and the custom domain to work simultaneously — that
variable accepts a comma-separated list).

## Troubleshooting

- **CORS errors in the browser console** → double check `FRONTEND_URL` on
  Render exactly matches your Vercel URL (no trailing slash, correct https://).
- **AI widgets show "Could not reach the FinIQ ML backend"** → check
  `VITE_API_BASE_URL` was set *before* the Vercel build (env vars added after
  a build won't apply until you redeploy), and confirm the Render service is
  awake (visit `/health` directly first to wake it from a cold start).
- **Render build fails on `prophet`** → if your platform lacks a prebuilt
  Prophet wheel, the build will still succeed; `train_forecasting.py` falls
  back to the LSTM automatically and logs this clearly in the build output.
- **First request after idle is slow** → expected Render free-tier cold start
  (see note above), not a bug.
