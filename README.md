# KisanFrost

Cold-night (frost) advisory for farmers across India, in English, Hindi and Punjabi.

- `frontend/`  YOUR site (your Tailwind UI file, now `src/App.tsx`), connected to the backend. Your untouched original is `src/App.original.tsx.txt`
- `backend/`   AWS SAM: Lambda (Node 22) + HTTP API + DynamoDB + SES + EventBridge schedule
- `backend/shared/`  crop data, weather client and risk engine, used by BOTH the Lambdas and the browser

If `VITE_API_URL` is empty the site runs on your sample data (mock mode), exactly like your original.
With it set, the backend provides: accounts (sign up, sign in, profile, delete account), crops journal, live district forecast and frost risk per crop, notifications (created by the scheduled job), reports (past 7 nights), a rule-based assistant, settings, and email alerts.

### API (all JSON, `{data}` or `{error:{code,message}}`)
POST /v1/auth/signup, /v1/auth/login  |  GET/PUT/DELETE /v1/me  |  GET/POST /v1/crops, PUT/DELETE /v1/crops/{id}
GET /v1/notifications, POST /v1/notifications/read  |  GET /v1/overview, /v1/reports  |  POST /v1/assistant
Public: GET /v1/forecast?state&district&crops, /v1/risk, /v1/lens, /v1/track-record, /v1/metadata/*, POST /v1/subscriptions
Signed-in routes send `Authorization: Bearer <token>` (30-day signed token). Passwords are hashed with scrypt; 8 wrong logins lock an account for 15 minutes.

## Run locally (no AWS needed)
    cd backend  && npm install --legacy-peer-deps && npm test && npm run local     # API on :8787, in-memory
    cd frontend && npm install --legacy-peer-deps && echo VITE_API_URL=http://localhost:8787 > .env.local && npm run dev   # open http://localhost:5173
    # real-weather check from your own machine:  cd backend && npm run smoke

## Honest limits
- Crop cold limits and guidance text are SAMPLE values from the prototype and are labelled so everywhere. Have ICAR / a state agricultural university / a KVK review them before real use.
- Hindi and Punjabi text needs a native-speaker review (`frontend/src/i18n.ts`).
- Forecast is district level (about 10 km model grid), not the exact field.
- The assistant is rule-based (no AI model): it only restates the forecast, thresholds and sample guidance, so it cannot invent advice and costs nothing.
- No password reset yet (needs verified SES email); no email verification at sign-up.
- Your sample crop names map to the six catalogued crops; other crop names are stored but get no risk rating (we do not guess).
- Not tested in the build environment: live Open-Meteo calls, real SES email, a real `sam deploy`.
- Email only (no SMS: India DLT rules). SES starts in sandbox mode.
See DEPLOY.md to put it on AWS.
