# 🌾 KisanFrost – Winter Crop Protection Assistant

A simple advisory tool that helps farmers monitor local weather risks and receive crop-care reminders.

## Features
- 📍 Location-based weather alerts
- 🌾 Crop-specific winter preparation tips (Wheat, Mustard, Potato)
- 🌡️ Frost risk assessment (High / Medium / Low)
- 🇮🇳 Hindi and English interface
- ☁️ Real-time weather via Open-Meteo API (free, no key needed)

## Project Structure
```
kisanFrost/
├── frontend/   # React + Vite UI
└── backend/    # AWS Lambda functions
```

## Running the Frontend
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:3000

## AWS Backend
- `backend/functions/getWeather` – Fetches weather + frost risk via Lambda
- `backend/functions/sendAlert` – Sends SMS alerts via AWS SNS

## Tech Stack
- React, Vite, Axios
- AWS Lambda, DynamoDB, SNS
- Open-Meteo API (weather data)

> ⚠️ Advisory tool only. Not guaranteed agricultural advice.
