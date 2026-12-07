# Public demo deployment (Vercel + Render + Neon)

This puts the demo version of Qoldau on the internet for the course defence, the project video and usability tests.
It costs nothing and needs no domain or bank card:

| Part | Host | What runs there |
|---|---|---|
| Web app (Next.js) | Vercel, Hobby plan | `frontend/` |
| API (FastAPI) | Render, Free plan | `backend/` from `render.yaml` |
| Database (PostgreSQL) | Neon, Free plan | Sample data loaded by the "Seed demo database" GitHub Action |

The API cannot run on Vercel. Vercel functions do not keep WebSocket connections open, so live notifications and chat
would not work. The SLA timers (APScheduler) also need a process that keeps running.

**This is a demo, not the pilot.** The API runs in the development profile. It uses sample data with the public demo
password `Qoldau123!`. Attachments are accepted without a virus scan. Registration opens the confirmation step directly,
because Render's free plan blocks outbound e-mail. Never enter real student data. The pilot uses
`compose.production.yml` on a university server, as described in [SPRINT5_DEPLOY.md](SPRINT5_DEPLOY.md).

## 1. Database: Neon (5 min)

1. Sign in at [neon.tech](https://neon.tech) with GitHub and create a project named `qoldau`. Choose the region
   **AWS Europe Central 1 (Frankfurt)**, close to the Render API.
2. On the project dashboard, open **Connect**, turn **Connection pooling off**, and copy the connection string.
   It looks like `postgresql://neondb_owner:…@ep-….eu-central-1.aws.neon.tech/neondb?sslmode=require`.
   You can paste it as it is: the API adds the `+psycopg` driver itself.

## 2. Sample data: GitHub Action (3 min)

1. In the GitHub repository, open **Settings → Secrets and variables → Actions → New repository secret**.
   Name: `DEMO_DATABASE_URL`. Value: the Neon connection string.
2. Open **Actions → Seed demo database → Run workflow**, type `RESET`, and run it.
   It builds the sample data next to a local PostgreSQL, then copies it to Neon in one step. That takes about
   3 minutes. The last log line shows `522 requests, 61 users`.

Run the same workflow again whenever you want to reset the demo, for example before each usability session.

## 3. API: Render (10 min)

1. Sign in at [render.com](https://render.com) with GitHub. Choose **New → Blueprint** and select this repository.
   Render reads `render.yaml` and proposes the service `qoldau-api`.
2. Fill in the three values Render asks for:

   | Variable | Value |
   |---|---|
   | `QOLDAU_DATABASE_URL` | the Neon connection string |
   | `QOLDAU_CORS_ORIGINS` | `["https://qoldau-sdu.vercel.app"]` |
   | `QOLDAU_EMAIL_PORTAL_URL` | `https://qoldau-sdu.vercel.app/login` |

3. Apply. The first build takes about 5 minutes. Then open `https://qoldau-api.onrender.com/api/ready`; it should
   return `{"status":"ready"}`. If Render added a suffix to the name, use the address shown on the service page.

## 4. Web app: Vercel (5 min)

1. Sign in at [vercel.com](https://vercel.com) with GitHub. Choose **Add New → Project** and import this repository.
2. Set **Project Name** to `qoldau-sdu` and **Root Directory** to `frontend`. Vercel detects Next.js by itself.
3. Under **Environment Variables**, add `NEXT_PUBLIC_API_URL` = the Render address, for example
   `https://qoldau-api.onrender.com`, with no slash at the end.
4. Deploy. The site opens at `https://qoldau-sdu.vercel.app`.

If Vercel gives a different address, put that address into `QOLDAU_CORS_ORIGINS` and `QOLDAU_EMAIL_PORTAL_URL` on
Render (**Environment**, then **Save, rebuild and deploy**). If you change `NEXT_PUBLIC_API_URL` on Vercel, redeploy
the web app, because the address is built into it.

## 5. Check

Sign in with each demo account (password `Qoldau123!`):

| Role | E-mail |
|---|---|
| Student | `student@qoldau.edu.kz` |
| Agent, IT Help Desk | `agent1.it@qoldau.edu.kz` |
| Agent, Triage | `agent1.triage@qoldau.edu.kz` |
| Head, Main Library Desk | `head.library@qoldau.edu.kz` |
| Administrator | `admin@qoldau.edu.kz` |

Submit a request as the student and watch it appear on the IT agent's board in a second browser.

## Free plan limits

- The API sleeps after 15 minutes without traffic. The first request after that takes about a minute.
  Open the `/api/ready` address a minute before a demo or a test session.
- Files on Render are lost when the API restarts or sleeps. That covers attachments and exports.
  When the API starts, `app.ml.restore_demo_artifacts` puts back the model version files from the shipped classifier,
  so rollback on the AI Models page keeps working.
- Vercel and Render redeploy automatically when `main` changes.
