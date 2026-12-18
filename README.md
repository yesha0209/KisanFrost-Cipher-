# 🌾 KisanFrost — Winter Crop Protection Advisory

A production-grade, serverless advisory service that alerts Indian farmers about frost and cold-wave risks in their regional language.

**Suitable for government handover** — secure, auditable, DPDP Act 2023 compliant, data stays in India.

---

## Architecture

See [`docs/architecture.md`](docs/architecture.md) for the full Mermaid diagram and Architecture Decision Records.

**Key design decisions:**
- Risk level (LOW/MEDIUM/HIGH) is computed by a **deterministic rule engine** — fully auditable, never by AI
- **Bedrock (Claude)** is used only to rewrite pre-approved guidance text into the farmer's language
- Advisory text is **cached** by (crop, state, risk, language, version) — Bedrock cost is nearly flat regardless of subscriber count
- **Data stays in `ap-south-1` (Mumbai)** — DPDP Act 2023 compliance

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 22, TypeScript |
| Infrastructure | AWS CDK (TypeScript) |
| Compute | AWS Lambda |
| API | API Gateway HTTP API + WAF |
| Database | DynamoDB (single-table, KMS encrypted, PITR) |
| Auth | Cognito (OTP for farmers, password for admin) |
| AI | Amazon Bedrock — Claude via Converse API + Guardrails |
| Email | Amazon SES (double opt-in) |
| Pipeline | Step Functions + EventBridge Scheduler |
| Queue | SQS with DLQ |
| Observability | CloudWatch + X-Ray + CloudTrail |
| Region | `ap-south-1` (Mumbai) |

## Monorepo Structure

```
KisanFrost/
├── shared/              # Shared types, Zod schemas, risk engine, utils
│   └── src/
│       ├── types/       # TypeScript interfaces
│       ├── schemas/     # Zod validators for every API endpoint
│       ├── risk-engine/ # Pure deterministic risk assessment
│       └── utils/       # DynamoDB helpers, crypto, weather provider
├── functions/           # Lambda functions
│   ├── subscriptions/   # POST /v1/subscriptions
│   ├── confirm/         # GET /v1/subscriptions/confirm
│   ├── unsubscribe/     # GET /v1/unsubscribe
│   ├── risk/            # GET /v1/risk
│   ├── metadata/        # GET /v1/metadata/*
│   ├── health/          # GET /v1/health
│   ├── admin/           # Admin endpoints
│   ├── farmer/          # Farmer self-service API (/v1/me/*)
│   ├── pipeline/        # Nightly pipeline steps
│   │   ├── fetch-weather/
│   │   ├── assess-risk/
│   │   ├── generate-advisory/
│   │   └── send-alerts/
│   └── auth/            # Cognito OTP custom auth
│       ├── define-challenge/
│       ├── create-challenge/
│       └── verify-challenge/
├── cdk/                 # CDK infrastructure stack
├── seed/                # Seed data (states, districts, crops, guidance)
├── tests/               # Unit and integration tests
├── docs/                # Architecture, cost estimates, runbook
└── .github/workflows/   # CI/CD pipeline
```

## API Endpoints

### Public
| Method | Path | Description |
|---|---|---|
| POST | `/v1/subscriptions` | Subscribe with double opt-in |
| GET | `/v1/subscriptions/confirm?token=` | Confirm email |
| GET | `/v1/unsubscribe?token=` | One-click unsubscribe |
| GET | `/v1/risk?state=&district=&crop=` | Current risk (cached 30 min) |
| GET | `/v1/metadata/states` | All 28 states + 8 UTs |
| GET | `/v1/metadata/districts?state=` | Districts with coordinates |
| GET | `/v1/metadata/crops?state=` | Crops with local names |
| GET | `/v1/health` | Liveness check |

### Farmer (Cognito JWT required)
| Method | Path | Description |
|---|---|---|
| GET | `/v1/me` | Profile |
| PATCH | `/v1/me` | Update preferences |
| GET/POST | `/v1/me/fields` | List/add crop fields (max 5) |
| PUT/DELETE | `/v1/me/fields/{fieldId}` | Edit/remove field |
| GET | `/v1/me/dashboard` | Risk per field + 5-day outlook |
| GET | `/v1/me/alerts` | Alert history |
| GET | `/v1/me/weather?fieldId=` | 48-hour weather + danger zone |
| POST | `/v1/me/alerts/pause` | Pause alerts until date |
| GET | `/v1/me/export` | Download all data (DPDP right to access) |
| DELETE | `/v1/me` | Erase account (DPDP right to erasure) |

## Supported Languages
Hindi (hi) · Marathi (mr) · Punjabi (pa) · Gujarati (gu) · Bengali (bn) · Tamil (ta) · Telugu (te) · Kannada (kn) · English (en)

## Cost Estimates
See [`docs/cost-estimate.md`](docs/cost-estimate.md)
- 10,000 subscribers: **~$7/month**
- 100,000 subscribers: **~$47/month**
- 1,000,000 subscribers: **~$426/month**

## Getting Started

```bash
# Install dependencies
npm install

# Run tests
npm test

# Deploy to dev
cd cdk && npx cdk deploy KisanFrostStack-dev
```

---

> ⚠️ Guidance templates in `seed/data/guidance-sample.json` are marked **SAMPLE** and must be reviewed and approved by agriculture domain experts (ICAR / KVK) before production use.

> ⚠️ This service provides advisory information only. It is not a substitute for advice from your local Krishi Vigyan Kendra (KVK).
