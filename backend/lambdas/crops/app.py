"""
KisanFrost - Crops Lambda
Returns crop-specific winter protection tips from DynamoDB.
Supports multiple languages: Hindi, English, Marathi, Punjabi, Gujarati.
"""

import json
import os
import boto3
from boto3.dynamodb.conditions import Key

dynamodb = boto3.resource("dynamodb", region_name=os.environ.get("REGION", "ap-southeast-2"))

SUPPORTED_LANGUAGES = ["en", "hi", "mr", "pa", "gu"]

LANGUAGE_NAMES = {
    "en": "English",
    "hi": "हिंदी",
    "mr": "मराठी",
    "pa": "ਪੰਜਾਬੀ",
    "gu": "ગુજરાતી"
}

# Fallback crop data if DynamoDB is empty (for demo purposes)
FALLBACK_CROPS = {
    "wheat": {
        "en": {
            "name": "Wheat",
            "frost_tips": [
                "Irrigate fields before expected frost to protect roots",
                "Apply light straw mulch around plant base",
                "Avoid nitrogen fertilizer during frost periods"
            ],
            "cold_wave_tips": [
                "Monitor soil moisture — dry soil freezes faster",
                "Use smoke screens in extreme cold",
                "Delay sowing if temperatures drop below 5°C"
            ],
            "ideal_temp_range": "15°C to 25°C",
            "frost_threshold": "Below 2°C is damaging"
        },
        "hi": {
            "name": "गेहूं",
            "frost_tips": [
                "पाले से पहले खेत में सिंचाई करें",
                "पौधों की जड़ों के पास हल्की पुआल बिछाएं",
                "पाले के दौरान नाइट्रोजन खाद न डालें"
            ],
            "cold_wave_tips": [
                "मिट्टी की नमी देखें — सूखी मिट्टी जल्दी जमती है",
                "अत्यधिक ठंड में धुएं का उपयोग करें",
                "5°C से नीचे तापमान पर बुआई टालें"
            ],
            "ideal_temp_range": "15°C से 25°C",
            "frost_threshold": "2°C से नीचे हानिकारक"
        }
    },
    "mustard": {
        "en": {
            "name": "Mustard",
            "frost_tips": [
                "Cover young plants with cloth during severe frost",
                "Light irrigation helps prevent frost damage",
                "Harvest early if frost is forecast during flowering"
            ],
            "cold_wave_tips": [
                "Mustard tolerates mild cold but not prolonged freezing",
                "Apply potassium-rich fertilizer to improve cold resistance",
                "Ensure proper drainage to avoid waterlogging"
            ],
            "ideal_temp_range": "10°C to 25°C",
            "frost_threshold": "Below 3°C affects flowering"
        },
        "hi": {
            "name": "सरसों",
            "frost_tips": [
                "कड़ाके की ठंड में छोटे पौधों को कपड़े से ढकें",
                "हल्की सिंचाई पाले से बचाव में मदद करती है",
                "फूल आने के समय पाले का पूर्वानुमान हो तो जल्दी कटाई करें"
            ],
            "cold_wave_tips": [
                "सरसों हल्की ठंड सहन करती है लेकिन लंबे समय तक जमाव नहीं",
                "पोटेशियम युक्त खाद ठंड प्रतिरोध बढ़ाती है",
                "जलभराव से बचने के लिए उचित जल निकासी सुनिश्चित करें"
            ],
            "ideal_temp_range": "10°C से 25°C",
            "frost_threshold": "3°C से नीचे फूलों पर असर"
        }
    },
    "potato": {
        "en": {
            "name": "Potato",
            "frost_tips": [
                "Earth up soil around plants before frost",
                "Use frost cloth or plastic sheeting overnight",
                "Irrigate before frost — wet soil holds more heat"
            ],
            "cold_wave_tips": [
                "Avoid harvesting during frost — tubers may crack",
                "Store harvested potatoes above 4°C",
                "Apply sulfur-based fungicide to prevent cold-related blight"
            ],
            "ideal_temp_range": "15°C to 20°C",
            "frost_threshold": "Below 0°C kills foliage"
        },
        "hi": {
            "name": "आलू",
            "frost_tips": [
                "पाले से पहले पौधों के चारों ओर मिट्टी चढ़ाएं",
                "रात में फ्रॉस्ट क्लॉथ या प्लास्टिक शीट का उपयोग करें",
                "पाले से पहले सिंचाई करें — गीली मिट्टी अधिक गर्मी रखती है"
            ],
            "cold_wave_tips": [
                "पाले के दौरान खुदाई न करें — कंद फट सकते हैं",
                "खुदाई किए आलू 4°C से ऊपर रखें",
                "ठंड से होने वाले झुलसे से बचाव के लिए सल्फर खाद लगाएं"
            ],
            "ideal_temp_range": "15°C से 20°C",
            "frost_threshold": "0°C से नीचे पत्तियां नष्ट"
        }
    }
}


def get_crop_from_dynamodb(table_name: str, crop_id: str, language: str) -> dict | None:
    """Try to fetch crop data from DynamoDB."""
    try:
        table = dynamodb.Table(table_name)
        response = table.get_item(
            Key={"crop_id": crop_id, "language": language}
        )
        return response.get("Item")
    except Exception:
        return None


def lambda_handler(event, context):
    """Main Lambda handler."""
    headers = {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
    }

    try:
        params = event.get("queryStringParameters") or {}
        crop_id = params.get("crop", "").lower().strip()
        language = params.get("lang", "en").lower().strip()

        # Validate language
        if language not in SUPPORTED_LANGUAGES:
            language = "en"

        # Validate crop
        if not crop_id:
            return {
                "statusCode": 400,
                "headers": headers,
                "body": json.dumps({
                    "error": "Missing crop parameter",
                    "available_crops": list(FALLBACK_CROPS.keys()),
                    "supported_languages": LANGUAGE_NAMES,
                    "example": "/crops?crop=wheat&lang=hi"
                })
            }

        # Try DynamoDB first, fall back to hardcoded data
        table_name = os.environ.get("CROPS_TABLE", "kisanfrost-crops")
        crop_data = get_crop_from_dynamodb(table_name, crop_id, language)

        if not crop_data:
            # Try English fallback from DynamoDB
            crop_data = get_crop_from_dynamodb(table_name, crop_id, "en")

        if not crop_data:
            # Use hardcoded fallback data
            crop_fallback = FALLBACK_CROPS.get(crop_id)
            if not crop_fallback:
                return {
                    "statusCode": 404,
                    "headers": headers,
                    "body": json.dumps({
                        "error": f"Crop '{crop_id}' not found",
                        "available_crops": list(FALLBACK_CROPS.keys())
                    })
                }
            crop_data = crop_fallback.get(language) or crop_fallback.get("en")

        return {
            "statusCode": 200,
            "headers": headers,
            "body": json.dumps({
                "crop_id": crop_id,
                "language": language,
                "language_name": LANGUAGE_NAMES.get(language, language),
                "data": crop_data
            })
        }

    except Exception as e:
        return {
            "statusCode": 500,
            "headers": headers,
            "body": json.dumps({"error": f"Internal server error: {str(e)}"})
        }
