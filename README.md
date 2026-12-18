# 🌾 KisanFrost — Winter Crop Protection Assistant

A web application that helps Indian farmers monitor local weather risks and receive crop-care reminders in their regional language.

## Features

- 📍 **Location-based weather alerts** — real-time frost & cold wave detection
- 🌱 **Crop-specific winter tips** — wheat, mustard, potato, tomato and more
- 💬 **Multi-language support** — Hindi, Marathi, Punjabi, Gujarati, English
- 🤖 **AI-powered advice** — personalized guidance via Amazon Bedrock (Claude)
- 📲 **SMS alerts** — frost warnings via Amazon SNS

## AWS Architecture

| Service | Purpose |
|---|---|
| Lambda | Weather fetch, crop tips, AI advisor, alerts |
| API Gateway | REST API endpoints |
| DynamoDB | Crop data & alert history |
| SNS | SMS frost alerts |
| Bedrock (Claude) | Regional language advice generation |
| S3 + CloudFront | Frontend hosting |

**Region:** `ap-southeast-2` (Sydney)

## Project Structure

```
KisanFrost/
├── backend/
│   ├── template.yaml          # SAM template — all AWS resources
│   ├── seed_dynamodb.py       # Seed script for crop data
│   └── lambdas/
│       ├── weather/           # Weather + frost risk detection
│       ├── crops/             # Crop-specific tips from DynamoDB
│       ├── advisor/           # Bedrock AI language advisor
│       └── alerts/            # SNS frost alert sender
├── frontend/                  # React web app (coming soon)
└── docs/                      # Documentation
```

## API Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/weather?lat=28.6&lon=77.2&location=Delhi` | Weather + frost risk |
| GET | `/crops?crop=wheat&lang=hi` | Crop tips in language |
| POST | `/advisor` | AI advice in regional language |
| POST | `/alerts` | Send frost alert via SNS |

## Getting Started

### Prerequisites
- AWS CLI configured
- AWS SAM CLI installed
- Python 3.11+

### Deploy Backend
```bash
cd backend
sam build
sam deploy --guided
```

### Seed DynamoDB
```bash
python seed_dynamodb.py
```

## Supported Languages
- 🇮🇳 Hindi (hi)
- 🇮🇳 Marathi (mr)
- 🇮🇳 Punjabi (pa)
- 🇮🇳 Gujarati (gu)
- 🌐 English (en)

---
> ⚠️ This tool provides advisory guidance only. Always consult your local agricultural extension officer for critical crop decisions.
