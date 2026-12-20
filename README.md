<div align="center">

# किसान फ्रॉस्ट · KisanFrost

### आज रात फसल सुरक्षित है? &nbsp;·&nbsp; *Is my crop safe tonight?*

**Tonight's district forecast, turned into a plain answer for each crop.<br/>A risk level against that crop's own cold limits, shown on screen.<br/>A public record of how often yesterday's call matched what the weather model later reported.**

<br/>

[![Live site](https://img.shields.io/badge/▶_Live_site-open-1f6feb?style=for-the-badge)](https://YOUR-AMPLIFY-URL.amplifyapp.com/)
&nbsp;
[![AWS Builder Center](https://img.shields.io/badge/AWS_Builder_Center-Article-FF9900?style=for-the-badge&logo=amazon-aws)](https://builder.aws.com/YOUR-ARTICLE-LINK)
&nbsp;
![Serverless on AWS](https://img.shields.io/badge/Serverless-Lambda_%2B_DynamoDB_%2B_EventBridge_%2B_SES-2b6cb0?style=for-the-badge)

*Winter Hacks* on AWS Builder · theme: winter and the festive season

<br/>

<img src="docs/screenshots/home.png" alt="KisanFrost home page: a live preview card for a district and crop, using the real forecast" width="900"/>

<sub>The home page shows a live preview for a district and crop, using the real hourly forecast.</sub>

<br/>

### 🎬 Demo video

<!-- Replace VIDEO_ID with your YouTube id -->
[![Watch the KisanFrost demo on YouTube](https://img.youtube.com/vi/VIDEO_ID/maxresdefault.jpg)](https://www.youtube.com/watch?v=VIDEO_ID)

<sub><a href="https://www.youtube.com/watch?v=VIDEO_ID">Watch on YouTube</a></sub>

</div>

---

## Contents

[The problem](#the-problem) · [What it does](#what-it-does) · [How a farmer uses it](#how-a-farmer-uses-it) · [A tour](#a-tour) · [How the risk is worked out](#how-the-risk-is-worked-out) · [How the loop works](#how-the-loop-works) · [Track record](#track-record) · [Architecture](#architecture) · [Where AI is used](#where-ai-is-used) · [Honest by design](#honest-by-design) · [Honest limits](#honest-limits) · [Run it](#run-it-locally) · [Deploy](#deploy-to-aws) · [API](#api) · [Repo layout](#repository-layout) · [Status](#status) · [What's next](#whats-next)

---

## The problem

Cold nights and frost can damage winter crops such as wheat, mustard and potato. Farmers do get weather numbers, but a number like **"2°C"** does not say whether *their crop* is at risk tonight, or what to do next.

The advice that does reach them is often generic, late, or not in their language. A potato field and a rice field do not share the same cold limits, yet a district forecast treats them the same.

Nobody turns tonight's forecast into **an answer per crop**, shows the lines it was compared against, says how fresh the forecast is, and then **checks its own calls afterwards**. KisanFrost does all four.

## What it does

| | |
|---|---|
| **One plain risk level per crop** | **Low**, **medium** or **high**, from a fixed rule on the next 24 hours of the district's hourly forecast: temperature, hours below 0°C, wind and humidity. |
| **The coldest hour** | Each crop card says how cold it gets and when, so a farmer knows when to be in the field. |
| **The lines, on screen** | The crop's cold limits are shown next to a 48-hour temperature chart, so the farmer can see *why* the risk is what it is. |
| **Growth stage counts** | At flowering or grain fill, the crop's limits are raised (multiplied) because the plant is more sensitive. The result says so. |
| **What to check** | Guidance steps for that crop, in English or Hindi. |
| **Freshness, always** | Every result carries the time of the forecast. Past 6 hours old, it is marked **low confidence** with a warning. |
| **Alerts that come to you** | A scheduled job runs every 6 hours. Signed-in farmers get an in-app notification (one per crop per day) and, if they opted in, an email when a crop reaches medium or high risk. Anyone can also sign up for alerts without an account. |
| **Field Lens** | A map with one dot per district, coloured by tonight's risk for the chosen crop. Districts with no recent forecast show grey. |
| **Track record** | Each evening the system logs the risk it expects. After the night, it re-reads the weather model's values and records whether the call matched. See [Track record](#track-record). |
| **Assistant** | Ask about tonight's risk, irrigation or what to check, in English, Hindi or Punjabi. It is rule-based with no AI model, so every sentence comes from the forecast, the thresholds or the guidance text. |
| **Reports** | The last 7 nights with the risk level, and a CSV download. |
| **My crops** | Add, edit and remove crops with growth stage and sowing date. Each user sees only their own. |
| **All of India** | All 36 states and union territories, by district. |

> **Honesty line.** We say: the forecast's age, the crop's cold limits, the rule that produced the risk level, and how often our past calls matched. We never claim an official warning, never claim field-level accuracy, and never guess a rating for a crop we have no limits for. *District forecast, not your field. Advisory, not a warning.*

### What the numbers back up

- **44 automated backend tests** across the risk engine (19), the public API (15) and accounts (10), run with `npm test`.
- **One risk engine, two places.** `backend/shared/risk.ts` is pure, deterministic and has no I/O. The same file runs in the Lambda functions and in the browser, so a farmer sees the same answer either way.
- **Passwords are hashed with scrypt.** 8 wrong logins lock an account for 15 minutes.
- **Forecasts are cached for 30 minutes per district**, so many farmers in one district cost a single Open-Meteo call.
- **The API is throttled** (20 requests/s, burst 40).
- **No personal data in logs.** CloudWatch never receives email addresses or names.

## How a farmer uses it

1. **Sign up** and pick a state and district.
2. **Add crops** with the growth stage and sowing date.
3. **Open the dashboard.** KisanFrost reads the live hourly forecast for the district and compares it with each crop's cold limits.
4. **Read the card** for each crop: risk level, coldest hour, and the steps to check.
5. **Leave it running.** Every 6 hours the job re-checks and notifies the farmer when a crop reaches medium or high risk, or when the night's low is at or below the farmer's own alert temperature (3°C unless changed in Settings).

## A tour

<!-- Add screenshots to docs/screenshots/ and these will render. Delete any you don't have. -->

<table>
<tr>
<td width="62%" valign="top">
<img src="docs/screenshots/dashboard.png" alt="The dashboard"/>
<p align="center"><b>Dashboard</b><br/><sub>Temperature, humidity, wind, dew point and a 7-day forecast chart.</sub></p>
</td>
<td width="38%" valign="top">
<img src="docs/screenshots/mobile.png" alt="KisanFrost on a phone"/>
<p align="center"><b>On your phone</b><br/><sub>Thumb-friendly, built for a farmer's phone.</sub></p>
</td>
</tr>
</table>

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/screenshots/frost-risk.png" alt="Frost risk per crop, with the cold limits shown"/>
<p align="center"><b>Frost risk</b><br/><sub>Risk per crop, with the crop's limits shown against the forecast.</sub></p>
</td>
<td width="50%" valign="top">
<img src="docs/screenshots/field-lens.png" alt="Field Lens: a map of districts coloured by tonight's risk"/>
<p align="center"><b>Field Lens</b><br/><sub>Every district, coloured by tonight's risk for the chosen crop.</sub></p>
</td>
</tr>
</table>

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/screenshots/assistant.png" alt="The rule-based assistant"/>
<p align="center"><b>Assistant</b><br/><sub>Rule-based answers in English, Hindi or Punjabi.</sub></p>
</td>
<td width="50%" valign="top">
<img src="docs/screenshots/reports.png" alt="Reports for the last 7 nights"/>
<p align="center"><b>Reports</b><br/><sub>The last 7 nights, with a CSV download.</sub></p>
</td>
</tr>
</table>

## How the risk is worked out

The risk engine is plain, deterministic code with **no AI**. It looks at the next 24 hours from now, and applies these rules in order:

| Rule | Result |
|---|---|
| The lowest temperature is at or below the crop's **high** limit | **High** |
| Otherwise, at or below the crop's **medium** limit | **Medium** |
| The number of hours below 0°C reaches the crop's critical-hours value | **High** |
| Average wind is at or above the crop's wind value, and the low is at or below the medium limit | At least **Medium** |
| Average humidity is at or above the crop's humidity value, and the low is within 2°C above the medium limit | At least **Medium** |
| Growth stage is flowering or grain fill | Both limits are multiplied by the crop's sensitivity factor first |

Every result carries reason codes, so the screen can say which rule fired.

### Cold limits (sample values)

| Crop | High below (°C) | Medium below (°C) | Hours below 0°C for high | Wind (km/h) | Humidity (%) |
|---|---|---|---|---|---|
| Wheat | 2 | 5 | 2 | 20 | 80 |
| Mustard | 3 | 6 | 1 | 15 | 75 |
| Potato | 0 | 3 | 1 | 10 | 85 |
| Tomato | 2 | 7 | 1 | 15 | 80 |
| Rice | 10 | 15 | 1 | 20 | 70 |
| Sugarcane | 0 | 5 | 2 | 25 | 80 |
| Any other crop | none | none | none | none | none |

> **Sample values.** These limits and the guidance text are sample values from our prototype. They are labelled as samples on screen and must be reviewed by agriculture experts (ICAR, a state agricultural university or a Krishi Vigyan Kendra) before real use. A crop with no entry above is saved but gets **no rating**. We do not guess.

## How the loop works

```
  every 6 hours     ┌──────────────────────────────────────────────────────────────┐
  EventBridge  ───▶ │ 1. Fetch    : hourly forecast for every district, in batches  │
                    │ 2. Notify   : signed-in farmers at medium/high, one per crop  │
                    │               per day, plus an email if they opted in         │
  evening run  ───▶ │ 3. Log      : the risk we expect for each district and crop   │
  (3 pm to 10 pm)   │ 4. Alert    : sign-up subscribers, at most one a day          │
                    │ 5. Check    : compare earlier calls with what the model       │
                    │               later reported for the same hours               │
                    └──────────────────────────────────────────────────────────────┘
```

When a farmer opens the dashboard, the API reads the cached forecast (refreshed if older than 30 minutes) and runs the same engine, so the screen and the alert never disagree.

## Track record

Every evening the pipeline logs one prediction per district and crop. Two hours after the 24-hour window closes, it re-reads the weather model's own values for those hours, runs the same engine on them, and records whether the risk level **matched** and how far apart the lowest temperatures were. Totals and the 12 most recent checks are public at `GET /v1/track-record`.

> **What this is and isn't.** It compares our forecast-time call with the weather model's later values for the same hours. It is **not** a field thermometer and **not** a check against real frost reports. That is on the roadmap.

## Architecture

```mermaid
flowchart LR
  F[Farmer's browser<br/>Amplify Hosting] -->|HTTPS| G[API Gateway<br/>HTTP API]
  G --> L[Lambda functions]
  L <--> D[(DynamoDB)]
  L -->|forecast, cached 30 min| W[Open-Meteo]
  E[EventBridge Scheduler<br/>every 6 hours, IST] --> P[Pipeline Lambda]
  P --> D
  P -->|alerts| S[Amazon SES]
  P -->|forecasts, past days for checks| W
  K[Secrets Manager] -.signs login tokens.-> L
```

| Service | Why this one |
|---|---|
| **AWS Lambda** (Node.js 22, TypeScript) | 10 functions: accounts and dashboard data, risk, Field Lens map, track record, subscribe, confirm, unsubscribe, health, metadata, and the scheduled pipeline. Bundled with esbuild |
| **Amazon API Gateway** (HTTP API) | The public REST API, with CORS and throttling |
| **Amazon DynamoDB** | One on-demand table: users, crops, notifications, subscriptions, cached forecasts, predictions and track-record counters. Notifications and snapshots expire on their own (TTL) |
| **Amazon EventBridge Scheduler** | Runs the pipeline every 6 hours in the Asia/Kolkata time zone, with no server |
| **Amazon SES** | Email alerts. With no sender configured, sign-ups are still saved and no email is sent |
| **AWS Secrets Manager** | A generated secret that signs 30-day login tokens |
| **AWS Amplify Hosting** | The website (React 19, Vite, Tailwind), built from `amplify.yml` |
| **Amazon CloudWatch** | Logs, with no email addresses or names written to them |

Infrastructure is **one AWS SAM template** (`backend/template.yaml`), so the whole backend deploys with `sam build && sam deploy`. Region: `ap-south-1` (Mumbai).

## Where AI is used

**Nowhere in the decision.** This is deliberate.

| Where | What it does | Why not an AI model |
|---|---|---|
| **Risk level** | A deterministic engine compares the forecast with the crop's cold limits | A farmer can check every step, and the same inputs always give the same answer |
| **Assistant** | Chooses a rule-based reply from the forecast, the thresholds or the guidance text | Every sentence traces to a source, so nothing is invented. It costs nothing and makes no outside calls |

If a model is added later, it should only rephrase text, and a guard should reject any change to a number. It should never decide the risk.

## Honest by design

- **Rules, not guesses.** The risk level comes from fixed thresholds on the forecast.
- **Says how fresh it is.** Every result carries the age of its forecast, and goes to low confidence after 6 hours.
- **Shows its lines.** The crop's cold limits and the reason codes are on screen.
- **No rating without limits.** A crop with no cold limits is saved but not rated.
- **Samples are labelled as samples.** Crop limits and guidance text are marked on screen and in every alert.
- **Every alert says what it is.** Notifications state that this is a district forecast with sample thresholds, not an official warning, and point to the local KVK.
- **The track record is a method, not a boast.** It states what it compares and what it does not.
- **Alerts don't spam.** One notification per crop per day. Sign-up subscribers get at most one email a day, with an unsubscribe link.
- **Consent and privacy.** Sign-ups record consent. Unsubscribe deletes the name and email. Passwords are scrypt-hashed, each user sees only their own crops, and logs hold no emails or names.
- **Demo runs are labelled.** The pipeline's demo mode writes nothing to snapshots or the track record.

## Honest limits

- **Sample crop limits.** They must be reviewed by agriculture experts (ICAR, a state agricultural university or a Krishi Vigyan Kendra) before real use.
- **District forecast, not the exact field.** The weather model grid is about 10 km wide. Low spots, water and trees can be colder.
- **Advisory only.** Not an official warning, and not connected to any government body.
- **Track record compares against the model, not the field.** It is not yet checked against real frost reports.
- **Languages.** The website text is in English. The assistant replies in English, Hindi or Punjabi, and the Hindi and Punjabi wording needs a native-speaker review. Full translation is next.
- **Not built yet:** password reset, email verification at sign-up, and SMS alerts (India's DLT rules apply).
- **Crops.** Six crops have cold limits: wheat, mustard, potato, tomato, rice and sugarcane.
- **Basic hardening only.** API throttling is on, but there is no WAF. Review `DEPLOY.md` ("Cost and safety") before real use.
- **Not yet tested:** live Open-Meteo calls from a developer machine (`npm run smoke`), real SES email, and a real `sam deploy`.

## Run it locally

No AWS account is needed. Needs Node.js 20+ (22 to match Lambda).

```bash
# backend: install, run the 44 tests, start the in-memory API
cd backend && npm install --legacy-peer-deps && npm test && npm run local     # http://localhost:8787

# website
cd frontend && npm install --legacy-peer-deps
echo VITE_API_URL=http://localhost:8787 > .env.local
npm run dev                                                                    # http://localhost:5173

# real-weather check from your own machine
cd backend && npm run smoke
```

If `VITE_API_URL` is empty, the website runs on built-in sample data (mock mode), like the original design. The local API can use synthetic weather (`WEATHER_MODE=synthetic`), which is for development only.

## Deploy to AWS

Prerequisites: an AWS account, the AWS CLI, the SAM CLI and Node 22.

```bash
cd backend
sam build
sam deploy --guided --stack-name kisanfrost-hackathon --region ap-south-1
```

| Parameter | Purpose |
|---|---|
| `FromEmail` | Verified SES sender. Blank means no email, though sign-ups are still saved. In SES sandbox mode, recipients must be verified too |
| `FrontendUrl` | Public website URL, used in links |
| `AllowedOrigin` | CORS origin. Use `*` at first, then lock it to the site |
| `AutoConfirm` | `true` activates sign-ups at once. `false` sends a confirmation link first (double opt-in) |
| `AlertMinRisk` | Lowest risk that triggers an alert: `MEDIUM` (default) or `HIGH` |
| `PipelineSchedule` | Default `rate(6 hours)` |

Then connect the repo in **AWS Amplify Hosting** (it reads `amplify.yml`) and set `VITE_API_URL` to the stack's `ApiUrl` output. The full step-by-step, including how to fill the map and track record for a demo, is in [DEPLOY.md](DEPLOY.md). The demo script is in [DEMO.md](DEMO.md).

To rehearse a cold-night alert without waiting, invoke the pipeline with a fake low. Nothing is written to snapshots or the track record:

```bash
aws lambda invoke --function-name <PipelineFunctionName> --region ap-south-1 \
  --cli-binary-format raw-in-base64-out \
  --payload '{"demoMinTempC": -1, "district": "PB#LDH"}' out.json
```

> **Order matters.** The website and the backend deploy separately. Deploy the backend first when a change touches both.

## API

All responses are JSON: `{data}` or `{error:{code,message}}`. Signed-in routes send `Authorization: Bearer <token>` (a 30-day signed token).

| Route | What it does |
|---|---|
| `POST /v1/auth/signup` · `/v1/auth/login` | Create an account, sign in |
| `GET` · `PUT` · `DELETE /v1/me` | Read, update or delete the profile |
| `GET` · `POST /v1/crops` · `PUT` · `DELETE /v1/crops/{id}` | Manage the user's crops |
| `GET /v1/notifications` · `POST /v1/notifications/read` | List notifications, mark as read |
| `GET /v1/overview` · `GET /v1/reports` | Dashboard data, the last 7 nights |
| `POST /v1/assistant` | Rule-based answers about tonight |
| `GET /v1/forecast?state&district&crops` | **Public.** The forecast with the risk per crop |
| `GET /v1/risk?state&district&crop` | **Public.** The risk for one crop |
| `GET /v1/lens?crop=` | **Public.** One dot per district for the Field Lens map |
| `GET /v1/track-record` | **Public.** Totals, mean temperature error and the 12 latest checks |
| `GET /v1/metadata/states` · `/districts` · `/crops` | **Public.** Reference data |
| `POST /v1/subscriptions` · `GET /v1/subscriptions/confirm` · `GET /v1/unsubscribe` | **Public.** Alert sign-up, confirmation, unsubscribe |
| `GET /v1/health` | **Public.** Health check |

## Repository layout

```
backend/
  template.yaml       SAM: table, secret, HTTP API, 10 Lambdas, EventBridge schedule
  shared/             risk engine, weather client (Open-Meteo), catalog,
                      data/ (crops, states, districts, thresholds, guidance)
                      used by both the Lambdas and the browser
  src/                handlers: account, risk, lens, record, subscribe, confirm, unsubscribe,
                      metadata, health, assistant, pipeline; plus store, mailer, messages, forecasts
  tests/              44 tests: engine, api, account
  local/              in-memory dev server and the real-weather smoke test
frontend/             React 19, TypeScript, Tailwind and Vite. Original single-file UI kept as src/App.original.tsx.txt
amplify.yml           Amplify build for frontend/
DEPLOY.md             step-by-step AWS deployment
DEMO.md               the demo script and checklist
```

## Status

Built for *Winter Hacks* on AWS Builder.

- [x] Accounts: sign up, sign in, profile, delete account, scrypt hashing and 15-minute lockout
- [x] My crops: add, edit and remove, per user, with growth stage and sowing date
- [x] Risk engine for six crops, shared between Lambda and the browser
- [x] Dashboard with live forecast, 7-day chart and frost risk
- [x] Scheduled pipeline every 6 hours: snapshots, notifications, optional SES email
- [x] Public alert sign-up with consent, optional double opt-in and unsubscribe
- [x] Field Lens district map
- [x] Track record: logged predictions checked against the model's later values
- [x] Rule-based assistant in English, Hindi and Punjabi
- [x] Reports with the last 7 nights and CSV download
- [x] 44 backend tests, `sam build` and `cfn-lint` clean
- [x] Sign-up to dashboard flow checked in a browser against the local API with synthetic weather
- [ ] Live Open-Meteo check, real SES email and a real `sam deploy`
- [ ] Expert review of crop limits and guidance text
- [ ] Native-speaker review of Hindi and Punjabi wording
- [ ] Password reset and email verification

## What's next

- Expert-reviewed thresholds per crop **and growth stage**
- Hindi and Punjabi across the whole website
- WhatsApp delivery through an approved provider
- Field-level sensors
- A track record verified against **real frost reports**, not only the model

---

**Data:** hourly forecasts (2 m temperature, relative humidity, 10 m wind) from [Open-Meteo](https://open-meteo.com/). Values are district-level, not your field. KisanFrost is advisory only and is not an official warning.
