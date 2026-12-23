# CNC Digital Twin web app: project requirements

Final-year undergraduate project (CSE, TIST). Must be credible, polished and explainable in a viva.

## Rules
- Never modify the original repo (github.com/Aysha2004/CNC-DT). Its Streamlit app is the fallback.
- Don't retrain the models without a valid reason.
- Never commit credentials, API secrets or `.env` files.
- Never fabricate accuracy, sensor connections or completed features.
- Claude handles Git for this repo.
- One module at a time: don't start the next until the user approves the current one.
- Local testing help: one step at a time, concise. Keep this file current as decisions and status change.

## Decisions
- One machine. Live data is a **simulated run** (`backend/simulation.py`): steady wear, resettable.
- Web app for now. Later, possibly an installable PWA.
- Sign-in: Google through Supabase. No email code, no password form.
- React + Three.js (Vercel), existing FastAPI (Render), logs in Supabase with CSV export.
  Render's free tier loses local files, so SQLite there is not persistent.

## Pages (no Methodology page)
1. Live Twin (landing): interactive 3D machine (rotate, zoom, click parts), readings, risk, RUL,
   status, start/pause/reset, charts, alerts. Visuals follow speed, torque/power, wear,
   temperature difference and status. Table/cutter motion is illustrative (no feed data).
2. Overview: single-machine health, risk, RUL, status, alerts, trends.
3. RUL: wear progression, trend, warning levels, method and assumptions.
4. What-If: its own 3D twin; change speed, torque, temperature; compare baseline and changed
   risk, RUL, power, status, advice. Must use the backend and never alter live state.
5. Advisor & Explainability: advice with reasons, global and local SHAP.
6. Data & Logs: history, search, filters, CSV download.

## Design
Previews: `docs/page-previews.pdf` (starting reference, not final). Charcoal and safety-orange
industrial theme, better visual quality, consistent sidebar, responsive. Preview values are
illustrative. The previews predate the decisions above; the decisions win.

## ML and rules
- UCI AI4I 2020: synthetic, 10,000 independent rows, 339 failures.
- Features: Type (L=0, M=1, H=2), air temp, process temp, speed, torque, wear, temp_diff, power.
- XGBoost primary, Random Forest comparison. Split 80:20, stratified, seed 42.
- Recorded test results (2,000 rows, 68 failures), precision / recall / F1 / PR-AUC:
  RF 0.898 / 0.779 / 0.835 / 0.851 (reproduced 2026-12-23);
  XGBoost 0.844 / 0.794 / 0.818 / 0.870 (reproduced 2026-12-23).
- RUL = max(0, 240 * (1500/rpm)^4 - wear). Physics estimate with assumed constants, not ML.
  It changes with speed, so never label it "of 240 min".
- Critical: risk >= 50% or RUL < 30. Warning: risk >= 10%, RUL < 70, or power outside
  3,500-9,000 W. Else Normal. Demonstration thresholds only.
- SHAP explains the model, not physical causation.

## Status
Verified: model metrics, SHAP local values, API, simulated run.
Done: app shell and Live Twin page (`frontend/`), `GET /live/{step}`.
Live Twin: awaiting user approval.

### Local test progress (Windows PowerShell, project in `$HOME\CNC-DT-App`)
Python 3.12.10, Node v26.13.1, Git 2.56.1.
1. Done: tools checked, repo cloned.
2. Done: `backend\.venv` created, requirements installed.
3. Done: backend runs (`.\.venv\Scripts\python -m uvicorn api:app` in `backend`);
   `/health` and `/live/140` returned the expected values (warning, RUL 59.5).
4. Current: in a second window, `cd $HOME\CNC-DT-App\frontend` then `npm.cmd install`
   (output not yet received).
5. Next: `npm.cmd run dev`, open the address it shows (usually http://localhost:5173).
6. Then test one at a time: start/pause/reset, speed 1x/5x/10x, rotate, zoom, click parts,
   alerts and charts; Warning appears near minute 137, Critical near minute 220.
7. Then ask the user to approve Live Twin.

After approval: What-If, then Overview and RUL, Advisor & Explainability, Data & Logs, Google sign-in, deploy.

## Checking changes
Sessions may lack package installs. GitHub Actions verifies the backend, builds the frontend and
prints a screenshot (`SHOT:` base64 lines in the job log). Run locally:
`cd backend && uvicorn api:app`, then `cd frontend && npm install && npm run dev`.
