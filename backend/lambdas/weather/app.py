"""
KisanFrost - Weather Lambda
Fetches weather by latitude/longitude using Open-Meteo (free, no API key).
Detects frost risk based on temperature thresholds.
"""

import json
import urllib.request
import urllib.parse
from datetime import datetime

# Frost risk thresholds (Celsius)
FROST_CRITICAL = 2.0   # Very high risk
FROST_HIGH = 5.0       # High risk
FROST_MODERATE = 8.0   # Moderate risk


def get_frost_risk(min_temp: float) -> dict:
    """Classify frost risk based on minimum temperature forecast."""
    if min_temp <= FROST_CRITICAL:
        return {
            "level": "CRITICAL",
            "color": "red",
            "message": "Severe frost expected. Protect crops immediately.",
            "hindi": "गंभीर पाला पड़ने की संभावना। फसलों को तुरंत सुरक्षित करें।"
        }
    elif min_temp <= FROST_HIGH:
        return {
            "level": "HIGH",
            "color": "orange",
            "message": "High frost risk. Take preventive measures tonight.",
            "hindi": "पाले का अधिक खतरा। आज रात सुरक्षात्मक उपाय करें।"
        }
    elif min_temp <= FROST_MODERATE:
        return {
            "level": "MODERATE",
            "color": "yellow",
            "message": "Moderate frost risk. Monitor overnight temperatures.",
            "hindi": "पाले का मध्यम खतरा। रात के तापमान पर नज़र रखें।"
        }
    else:
        return {
            "level": "LOW",
            "color": "green",
            "message": "Low frost risk. Normal crop care recommended.",
            "hindi": "पाले का कम खतरा। सामान्य फसल देखभाल की सलाह दी जाती है।"
        }


def fetch_weather(lat: float, lon: float) -> dict:
    """Call Open-Meteo API to get current and forecast weather."""
    params = {
        "latitude": lat,
        "longitude": lon,
        "current": "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code",
        "daily": "temperature_2m_min,temperature_2m_max,precipitation_sum,wind_speed_10m_max",
        "timezone": "auto",
        "forecast_days": 7
    }
    url = "https://api.open-meteo.com/v1/forecast?" + urllib.parse.urlencode(params)

    with urllib.request.urlopen(url, timeout=10) as response:
        return json.loads(response.read().decode())


def lambda_handler(event, context):
    """Main Lambda handler."""
    headers = {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
    }

    try:
        params = event.get("queryStringParameters") or {}
        lat = params.get("lat")
        lon = params.get("lon")
        location_name = params.get("location", "Your Location")

        if not lat or not lon:
            return {
                "statusCode": 400,
                "headers": headers,
                "body": json.dumps({
                    "error": "Missing required parameters: lat and lon",
                    "example": "/weather?lat=28.6139&lon=77.2090&location=Delhi"
                })
            }

        lat = float(lat)
        lon = float(lon)

        # Fetch weather from Open-Meteo
        weather_data = fetch_weather(lat, lon)

        current = weather_data.get("current", {})
        daily = weather_data.get("daily", {})

        # Get today's min temperature for frost risk
        today_min_temp = daily.get("temperature_2m_min", [None])[0]
        frost_risk = get_frost_risk(today_min_temp) if today_min_temp is not None else None

        # Build 7-day forecast
        forecast = []
        dates = daily.get("time", [])
        min_temps = daily.get("temperature_2m_min", [])
        max_temps = daily.get("temperature_2m_max", [])
        precip = daily.get("precipitation_sum", [])

        for i, date in enumerate(dates):
            day_min = min_temps[i] if i < len(min_temps) else None
            forecast.append({
                "date": date,
                "min_temp": day_min,
                "max_temp": max_temps[i] if i < len(max_temps) else None,
                "precipitation_mm": precip[i] if i < len(precip) else None,
                "frost_risk": get_frost_risk(day_min)["level"] if day_min is not None else "UNKNOWN"
            })

        response_body = {
            "location": location_name,
            "coordinates": {"lat": lat, "lon": lon},
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "current": {
                "temperature": current.get("temperature_2m"),
                "humidity": current.get("relative_humidity_2m"),
                "wind_speed": current.get("wind_speed_10m"),
                "weather_code": current.get("weather_code")
            },
            "today_frost_risk": frost_risk,
            "forecast": forecast
        }

        return {
            "statusCode": 200,
            "headers": headers,
            "body": json.dumps(response_body)
        }

    except ValueError as e:
        return {
            "statusCode": 400,
            "headers": headers,
            "body": json.dumps({"error": f"Invalid coordinates: {str(e)}"})
        }
    except Exception as e:
        return {
            "statusCode": 500,
            "headers": headers,
            "body": json.dumps({"error": f"Internal server error: {str(e)}"})
        }
