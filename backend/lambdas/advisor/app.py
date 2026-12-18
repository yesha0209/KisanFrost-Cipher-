"""
KisanFrost - Advisor Lambda (Amazon Bedrock)
Generates personalized, localized crop advice using Claude on Bedrock.
Takes weather data + crop type + language and returns tailored guidance.
"""

import json
import os
import boto3

bedrock = boto3.client("bedrock-runtime", region_name=os.environ.get("REGION", "ap-southeast-2"))

# Claude model ID on Bedrock
MODEL_ID = "anthropic.claude-3-haiku-20240307-v1:0"

LANGUAGE_INSTRUCTIONS = {
    "en": "Respond in English.",
    "hi": "हिंदी में जवाब दें। (Respond in Hindi)",
    "mr": "मराठीत उत्तर द्या. (Respond in Marathi)",
    "pa": "ਪੰਜਾਬੀ ਵਿੱਚ ਜਵਾਬ ਦਿਓ। (Respond in Punjabi)",
    "gu": "ગુજરાતીમાં જવાબ આપો. (Respond in Gujarati)"
}

LANGUAGE_NAMES = {
    "en": "English",
    "hi": "Hindi",
    "mr": "Marathi",
    "pa": "Punjabi",
    "gu": "Gujarati"
}


def build_prompt(crop: str, location: str, weather: dict, language: str) -> str:
    """Build a structured prompt for Claude."""
    lang_instruction = LANGUAGE_INSTRUCTIONS.get(language, LANGUAGE_INSTRUCTIONS["en"])

    frost_risk = weather.get("today_frost_risk", {})
    current = weather.get("current", {})

    prompt = f"""You are KisanFrost, an agricultural advisor helping Indian farmers protect their crops from winter cold waves and frost.

{lang_instruction}

Farmer's situation:
- Crop: {crop}
- Location: {location}
- Current temperature: {current.get('temperature', 'N/A')}°C
- Humidity: {current.get('humidity', 'N/A')}%
- Wind speed: {current.get('wind_speed', 'N/A')} km/h
- Frost risk today: {frost_risk.get('level', 'UNKNOWN')}
- Frost risk message: {frost_risk.get('message', 'N/A')}

Based on this weather data, provide:
1. Immediate action (what to do right now)
2. Tonight's precautions (specific steps for tonight)
3. Next 3 days plan (what to watch for)
4. One simple traditional tip that farmers in this region would know

Keep advice practical, simple, and actionable. Use simple language a rural farmer would understand.
Do NOT present this as guaranteed agricultural advice — always say "recommended" or "suggested".
Maximum 200 words."""

    return prompt


def call_bedrock(prompt: str) -> str:
    """Call Claude via Amazon Bedrock."""
    body = {
        "anthropic_version": "bedrock-2023-05-31",
        "max_tokens": 500,
        "messages": [
            {
                "role": "user",
                "content": prompt
            }
        ]
    }

    response = bedrock.invoke_model(
        modelId=MODEL_ID,
        body=json.dumps(body),
        contentType="application/json",
        accept="application/json"
    )

    result = json.loads(response["body"].read())
    return result["content"][0]["text"]


def lambda_handler(event, context):
    """Main Lambda handler."""
    headers = {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
    }

    try:
        # Parse request body
        body = {}
        if event.get("body"):
            body = json.loads(event["body"])

        crop = body.get("crop", "").strip()
        location = body.get("location", "India").strip()
        language = body.get("language", "en").lower().strip()
        weather = body.get("weather", {})

        # Validate inputs
        if not crop:
            return {
                "statusCode": 400,
                "headers": headers,
                "body": json.dumps({
                    "error": "Missing 'crop' in request body",
                    "example": {
                        "crop": "wheat",
                        "location": "Punjab, India",
                        "language": "hi",
                        "weather": {
                            "current": {"temperature": 4, "humidity": 85, "wind_speed": 12},
                            "today_frost_risk": {"level": "HIGH", "message": "High frost risk tonight"}
                        }
                    }
                })
            }

        if language not in LANGUAGE_INSTRUCTIONS:
            language = "en"

        # Build prompt and call Bedrock
        prompt = build_prompt(crop, location, weather, language)
        advice = call_bedrock(prompt)

        return {
            "statusCode": 200,
            "headers": headers,
            "body": json.dumps({
                "crop": crop,
                "location": location,
                "language": language,
                "language_name": LANGUAGE_NAMES.get(language, language),
                "advice": advice,
                "disclaimer": "This is AI-generated advisory guidance, not guaranteed agricultural advice. Consult your local agricultural extension officer for critical decisions."
            })
        }

    except bedrock.exceptions.ModelNotReadyException:
        return {
            "statusCode": 503,
            "headers": headers,
            "body": json.dumps({"error": "Bedrock model not ready. Please try again shortly."})
        }
    except Exception as e:
        return {
            "statusCode": 500,
            "headers": headers,
            "body": json.dumps({"error": f"Internal server error: {str(e)}"})
        }
