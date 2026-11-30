# PersonalVault

Responsive MERN web app + installable PWA for storing and organizing your academic and professional records
(certificates, resumes, internships, projects, events, links), with an auto-generated timeline, JavaScript-only
OCR/extraction, an Image-to-PDF tool, read-only project sharing, and offline support.

## Stack
React + Vite + Tailwind · React Router · TanStack Query · React Hook Form + Zod · Framer Motion · Recharts ·
Express · MongoDB/Mongoose · JWT (HttpOnly cookie) + email OTP (Nodemailer) · Multer · Cloudflare R2 (or local disk in dev) ·
PDF.js + Tesseract.js (in the browser) · pdf-lib · Dexie + Workbox (vite-plugin-pwa). No Python, no AI/LLM APIs.

## Run locally
Requirements: Node 18+, a MongoDB instance (local or Atlas).

```bash
# 1) backend
cd server
cp .env.example .env        # set MONGO_URI and a long random JWT_SECRET
npm install
npm run dev                 # http://localhost:5000  (OTP codes print in this console if SMTP is not set)

# 2) frontend (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173  (proxies /api to :5000)
```
Register -> enter the 6-digit code (see server console in dev) -> you're in.

Tests: `cd client && npm test` (extraction parsers), `cd server && npm test` (file-signature validation).

## Configuration (server/.env)
| Variable | Purpose |
|---|---|
| `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` | core |
| `SMTP_*`, `MAIL_FROM` | real OTP emails (required in production) |
| `STORAGE_DRIVER` | `local` (dev only, `server/uploads`) or `r2` |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | Cloudflare R2 (private bucket) |
| `STORAGE_QUOTA_MB`, `MAX_FILE_MB`, `MAX_VIDEO_MB` | limits |

## Deploy
- **Database:** MongoDB Atlas. **Files:** Cloudflare R2 private bucket (`STORAGE_DRIVER=r2`). **Email:** any SMTP provider.
- **Backend:** Render (or any Node host). Build: `npm install`, start: `npm start`. Set `NODE_ENV=production`, all env vars, `CLIENT_URL=https://your-frontend`.
- **Frontend:** Vercel, root `client`, build `npm run build`, output `dist`. Edit `client/vercel.json` and replace
  `YOUR-BACKEND.onrender.com`. The rewrite keeps `/api` same-origin so the HttpOnly cookie works without third-party-cookie problems.
- Never commit `.env`.

## Architecture notes
- **Ownership:** every query is scoped by `req.user._id`; related ids and file ids are verified to belong to the user.
- **Files:** bytes live in R2/local storage; MongoDB stores metadata (`File` model) and references. Uploads are validated by
  magic bytes, size-limited, quota-checked, and served only through the authenticated `/api/files/:id` (no public URLs).
- **Timeline:** computed on each request from the original records - there is no duplicate timeline collection.
- **Dashboard counts:** computed from MongoDB. Certificates = all certificate records; Achievements/Courses = category counts;
  event brochures/posters are event media and never counted as certificates.
- **Extraction:** PDF.js (text PDFs) or PDF.js render + Tesseract.js (scans/images) in the browser; regex parsers return only
  what they find. The user reviews/edits, and only ticked values are applied. Nothing is overwritten automatically.
- **Sharing:** 256-bit random token, only its SHA-256 is stored; optional expiry and bcrypt password; revocable; backend returns
  only the approved fields and media of that single project.
- **Offline:** service worker caches the app shell; GET responses are cached in IndexedDB; creating records offline queues
  them (with file blobs) and the sync engine uploads when online using idempotent `clientOpId`s. Files can be saved for offline
  from the file viewer. Statuses: Synced / Pending Sync / Sync Failed.

## Known limitations (be aware)
- Offline **creation** is supported; **editing and deleting** require a connection. Conflict handling on edits: the server
  returns 409 if a record changed since you opened it and you choose to overwrite or cancel.
- Offline OCR: Tesseract.js downloads its WASM core and language data from a CDN on first use. For fully offline OCR, self-host
  those files (`workerPath`, `corePath`, `langPath` in `client/src/utils/extract.js`).
- Auth uses `bcryptjs` (pure JS) instead of native `bcrypt` to avoid build problems on hosts.
- Cloudinary is not implemented; storage drivers are local and R2 (`server/services/storage/index.js` is the place to add more).
- Resume/letter parsing is heuristic (regex); it is meant for review, not for trust. Scanned PDFs: first 5 pages OCR'd.
- Browser storage can be evicted; the Settings page shows usage and the sync queue.
- Not included: native apps, notifications, camera scanning (Stage 4 items), automated end-to-end tests.
- **This code was written without being able to run `npm install` or start the servers in my environment**, so apart from syntax
  checks and the parser/file-signature unit tests it has not been exercised end-to-end. Expect to fix small integration issues on
  first run; see the checklist below.

## First-run checklist
1. Register -> verify OTP -> land on dashboard (stats all 0).
2. Add an event, then a certificate linked to it; confirm Certificates = 1 and event media does not change it.
3. Upload a PDF resume -> Extract details -> edit -> save.
4. Add internship -> attach a document -> extract. Add project -> upload a report -> extract -> apply selected fields.
5. Share a project, open the link in a private window, revoke it, reload (404).
6. DevTools -> Network -> Offline: reload, browse cached pages, add a link/certificate, go online, watch it sync.
7. Install the PWA (Chrome address-bar icon).
