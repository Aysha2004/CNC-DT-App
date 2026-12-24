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
- Sign-in (changed by the user after the previews were re-checked): email and password with a
  separate 6-digit email code page, laid out as pages 1-2 of `docs/page-previews.pdf`
  (`AuthPages.jsx`). Google through Supabase stays as a secondary link. Sign-in is not required:
  "Continue without signing in" keeps the app usable for a demo.
- React + Three.js and FastAPI on separate Vercel Hobby projects, logs in Supabase with CSV export.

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
- Status has two parts (decided 2026-12-23); overall status is the worse one.
  - Operating risk (can rise and fall): Critical if risk >= 50% or RUL at current speed < 30;
    Warning if risk >= 10%, that RUL < 70, or power outside 3,500-9,000 W.
  - Tool condition (wear only, never reverses until reset): life left = 240 - wear.
    Critical if < 30 (wear > 210), Warning if < 70 (wear > 170).
  - No latching of the worst status. Demonstration thresholds only.
- API: `/recommend` results include `status`, `operating_status`, `tool_condition`.
- SHAP explains the model, not physical causation.

## Status
Updated 2026-12-24.

### Live
- Frontend: https://cnc-twin.vercel.app (`VITE_API_URL`, `VITE_PUBLIC_SUPPORT_EMAIL` set in Vercel)
- Backend: https://cnc-twin-api-pi.vercel.app
- Supabase project `oymqprpzwumyhoqleukx`: Site URL and redirects set; SMTP uses
  `cnctwin.support@gmail.com`. Google OAuth app branded and published.
- PR #1 (policy pages) merged. Pushing to `main` redeploys both Vercel projects.

Verified by the user: `/health`, `/live/0`, frontend to backend connection, Google sign-in,
email code delivery, `/privacy`, `/terms`.

### Remaining
- Test every page on the live site.
- New-user registration and saved logs on the live site.
- Keep-alive: `/keepalive` returns `awake` and the cron job is listed in the backend project.

### Built modules (approved unless noted)
- Live Twin: gantry CNC view in teal technical-illustration style (`Router.jsx`, `Cutting.jsx`,
  `Machine3D.jsx`), cutting path illustrative. Future enhancement: a more detailed machine.
  Status is split into operating risk (rises and falls) and tool condition (never reverses);
  Resume after a lost connection keeps history. Overall Warning at minute 137, Critical at 211.
- What-If: `WhatIfPage.jsx`, `useWhatIf.js`; frozen copy of a live reading, `POST /simulate`.
- Overview and RUL Prediction: `OverviewPage.jsx`, `RulPage.jsx`, same live run.
- Advisor & Explainability: `AdvisorPage.jsx`, `backend/explain.py`; SHAP from XGBoost
  `pred_contribs`; rule-based `actions`.
- Data & Logs (`LogsPage.jsx`): this run and saved logs, search, filter, CSV.
- Sign-in (optional), verification and saved logs: `AuthPages.jsx`, `useAccount.js`,
  `useCloudLogs.js`, table and row level security in `supabase/schema.sql`.
- Policy pages: `PolicyPage.jsx`, `frontend/vercel.json`. Update them if data handling changes.

### Deployment notes
Two Vercel Hobby projects from this repo, roots `backend` (`index.py`) and `frontend` (Vite).
`backend/vercel.json` calls `/keepalive` daily (needs `public.keep_awake()`); this reduces but
does not remove the risk of Supabase pausing. `requirements.txt` is runtime only; install
`shap` separately for `scripts/verify.py`.

### Local setup (Windows PowerShell, `$HOME\CNC-DT-App`)
Python 3.12.10, Node v26.13.1, Git 2.56.1; backend venv in `backend\.venv`. The user applies
chat-made patches with `git am` and pushes.

## Checking changes
Sessions may lack package installs. GitHub Actions verifies the backend, builds the frontend and
prints a screenshot (`SHOT:` base64 lines in the job log). Run locally:
`cd backend && uvicorn api:app`, then `cd frontend && npm install && npm run dev`.

### Public OAuth branding (2026-12-24)
The user reports both Vercel deployments are working and has configured Supabase production authentication URLs and Google JavaScript origins. Google OAuth publication is pending.
Public pages `/privacy` and `/terms` are rendered before the app is loaded, without authentication or prediction API calls. They use the existing theme, and the Sign-In page links to both. `frontend/vercel.json` rewrites these paths to the frontend entry point for direct visits. Review the draft policies and verify both production URLs in a private browser before adding them to Google Branding; brand/domain verification may still be required. No model or auth logic changes.

Set the frontend's optional public Config environment variable `VITE_PUBLIC_SUPPORT_EMAIL` to the project owner's approved public contact address before OAuth publication. It is intentionally not committed and is not a secret (visible in the policy pages). If unset, the pages refer to the support contact shown during Google Sign-In; verify the contact is visible to users before publishing.
