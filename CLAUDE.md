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
Verified: model metrics, SHAP local values, API, simulated run.
Done: app shell and Live Twin page (`frontend/`), `GET /live/{step}`.
Fixed (2026-12-23): status split into operating risk and tool condition; after a lost
connection, Resume retries the same step and keeps history. Checked with `scripts/verify.py`
and a headless browser test that stopped and restarted the API.
Simulated run: overall Warning at minute 137, Critical at 211. Operating risk still moves
both ways by design. The RUL value also moves with speed.
Upgraded (2026-12-23): the 3D view is a gantry CNC router in a teal technical-illustration
style with dark outlines (user's reference picture; replaces the earlier enclosed machine).
The rest of the app keeps the charcoal and orange theme. It shows the gantry and Z slide
moving, the workpiece being cut, chips (spindle power), sparks and tool colour (wear), a
status lamp and a close-up view (`Router.jsx`, `Cutting.jsx`, `Machine3D.jsx`).
The cutting path is illustrative. Checked in a headless browser only; user to check.
**Live Twin: approved by the user (2026-12-23).**
Future enhancement (not now): a more detailed graphical model of the CNC machine.

**What-If: approved by the user (2026-12-23).** `WhatIfPage.jsx`, `useWhatIf.js`.
- Uses a frozen copy of a live reading and `POST /simulate`; it never writes to the live run.
- Sliders: speed, torque, air and process temperature (training-data ranges). Wear is not changed.
- Own 3D twin with Original/Modified switch; comparison bars for risk, RUL and power; condition cards.
- Checked with `scripts/verify.py` and a headless browser test.

Patches so far are applied on the user's laptop with `git am`; push from there to sync GitHub.
Start both servers from one PowerShell window: `Start-Process powershell` for the backend
(`-WorkingDirectory` set to `backend`), then `npm.cmd run dev` in `frontend`.

**Sign-in and Verification pages: built, awaiting user test.** The code is used to confirm a new
account and to reset a password. Tested with a mocked Supabase only.
Pending in the Supabase dashboard (user): custom SMTP (needed on this free project to edit
templates), `{{ .Token }}` in the "Confirm signup" and "Reset password" templates, OTP length 6.

### Deployment (plan approved 2026-12-23)
Two Vercel Hobby projects from this repo: root `backend` (FastAPI, `index.py`) and root
`frontend` (Vite, env `VITE_API_URL` = backend address). Supabase stays. `vercel.json` in
`backend` calls `/keepalive` daily (needs `public.keep_awake()` from `supabase/schema.sql`);
this reduces the risk of a pause but does not guarantee it. After deploying: set the live URL
in Supabase (Site URL, Redirect URLs) and Google (JavaScript origin), publish the Google app.
`requirements.txt` is now runtime only; `shap` is installed separately for `verify.py`.

### Local setup (Windows PowerShell, project in `$HOME\CNC-DT-App`)
Python 3.12.10, Node v26.13.1, Git 2.56.1. Backend venv in `backend\.venv`. Both servers run.

**Overview and RUL Prediction: approved by the user (2026-12-23)** (`OverviewPage.jsx`, `RulPage.jsx`,
`shared.jsx`). Both read the same live run; no backend change. Status changes list the minute
first seen (5x/10x skip minutes).

**Advisor & Explainability: approved by the user (2026-12-23)** (`AdvisorPage.jsx`,
`backend/explain.py`). `POST /explain`, `GET /explain/global`; SHAP values come from XGBoost's
`pred_contribs` (checked against the `shap` library). Results also include rule-based `actions`.
The backend must be restarted after applying this change.

**Data & Logs: built** (`LogsPage.jsx`) (`LogsPage.jsx`): current-run table, search,
status filter, CSV download (made in the browser).

**Google sign-in and saved logs: built, awaiting user test and approval.** Sign-in is optional.
`supabase.js`, `useAccount.js`, `useCloudLogs.js`; table and row level security in
`supabase/schema.sql` (already run by the user). Project: `oymqprpzwumyhoqleukx`. Google
provider configured by the user, with test users; redirect `http://localhost:5173`.
Tested only with a mocked Supabase. After deploying, add the live URL to Google's JavaScript
origins and Supabase's Site URL and Redirect URLs.

After approval: deploy.

### Local setup (Windows PowerShell, project in `$HOME\CNC-DT-App`)
Python 3.12.10, Node v26.13.1, Git 2.56.1. Backend venv in `backend\.venv`. Both servers run.

**Overview and RUL Prediction: approved by the user (2026-12-23)** (`OverviewPage.jsx`, `RulPage.jsx`,
`shared.jsx`). Both read the same live run; no backend change. Status changes list the minute
first seen (5x/10x skip minutes).

**Advisor & Explainability: approved by the user (2026-12-23)** (`AdvisorPage.jsx`,
`backend/explain.py`). `POST /explain`, `GET /explain/global`; SHAP values come from XGBoost's
`pred_contribs` (checked against the `shap` library). Results also include rule-based `actions`.
The backend must be restarted after applying this change.

**Data & Logs: built** (`LogsPage.jsx`) (`LogsPage.jsx`): current-run table, search,
status filter, CSV download (made in the browser). Not persistent yet: saving logs to Supabase
is still pending and needs the user's Supabase project.

After approval: Google sign-in and Supabase logs, then deploy.

## Checking changes
Sessions may lack package installs. GitHub Actions verifies the backend, builds the frontend and
prints a screenshot (`SHOT:` base64 lines in the job log). Run locally:
`cd backend && uvicorn api:app`, then `cd frontend && npm install && npm run dev`.

### Public OAuth branding (2026-12-24)
The user reports both Vercel deployments are working and has configured Supabase production authentication URLs and Google JavaScript origins. Google OAuth publication is pending.
Public pages `/privacy` and `/terms` are rendered before the app is loaded, without authentication or prediction API calls. They use the existing theme, and the Sign-In page links to both. `frontend/vercel.json` rewrites these paths to the frontend entry point for direct visits. Review the draft policies and verify both production URLs in a private browser before adding them to Google Branding; brand/domain verification may still be required. No model or auth logic changes.

Set the frontend's optional public Config environment variable `VITE_PUBLIC_SUPPORT_EMAIL` to the project owner's approved public contact address before OAuth publication. It is intentionally not committed and is not a secret (visible in the policy pages). If unset, the pages refer to the support contact shown during Google Sign-In; verify the contact is visible to users before publishing.
