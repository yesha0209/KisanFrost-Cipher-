"""
KisanFrost - DynamoDB Seed Script
Run this after deployment to populate the crops table with initial data.
Usage: python seed_dynamodb.py
"""

import boto3
import json

REGION = "ap-southeast-2"
TABLE_NAME = "kisanfrost-crops"

dynamodb = boto3.resource("dynamodb", region_name=REGION)

CROP_DATA = [
    # ─── Wheat ──────────────────────────────────────────────────
    {
        "crop_id": "wheat", "language": "en",
        "name": "Wheat", "emoji": "🌾",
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
    {
        "crop_id": "wheat", "language": "hi",
        "name": "गेहूं", "emoji": "🌾",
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
    },
    {
        "crop_id": "wheat", "language": "pa",
        "name": "ਕਣਕ", "emoji": "🌾",
        "frost_tips": [
            "ਪਾਲੇ ਤੋਂ ਪਹਿਲਾਂ ਖੇਤਾਂ ਵਿੱਚ ਸਿੰਚਾਈ ਕਰੋ",
            "ਪੌਦਿਆਂ ਦੀਆਂ ਜੜ੍ਹਾਂ ਕੋਲ ਪਰਾਲੀ ਵਿਛਾਓ",
            "ਪਾਲੇ ਦੌਰਾਨ ਨਾਈਟ੍ਰੋਜਨ ਖਾਦ ਨਾ ਪਾਓ"
        ],
        "cold_wave_tips": [
            "ਮਿੱਟੀ ਦੀ ਨਮੀ ਦੇਖੋ — ਸੁੱਕੀ ਮਿੱਟੀ ਜਲਦੀ ਜੰਮਦੀ ਹੈ",
            "ਬਹੁਤ ਜ਼ਿਆਦਾ ਠੰਡ ਵਿੱਚ ਧੂੰਏਂ ਦੀ ਵਰਤੋਂ ਕਰੋ"
        ],
        "ideal_temp_range": "15°C ਤੋਂ 25°C",
        "frost_threshold": "2°C ਤੋਂ ਘੱਟ ਨੁਕਸਾਨਦੇਹ"
    },
    # ─── Mustard ────────────────────────────────────────────────
    {
        "crop_id": "mustard", "language": "en",
        "name": "Mustard", "emoji": "🌻",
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
    {
        "crop_id": "mustard", "language": "hi",
        "name": "सरसों", "emoji": "🌻",
        "frost_tips": [
            "कड़ाके की ठंड में छोटे पौधों को कपड़े से ढकें",
            "हल्की सिंचाई पाले से बचाव में मदद करती है",
            "फूल आने के समय पाले का पूर्वानुमान हो तो जल्दी कटाई करें"
        ],
        "cold_wave_tips": [
            "सरसों हल्की ठंड सहन करती है",
            "पोटेशियम युक्त खाद ठंड प्रतिरोध बढ़ाती है",
            "जलभराव से बचने के लिए उचित जल निकासी सुनिश्चित करें"
        ],
        "ideal_temp_range": "10°C से 25°C",
        "frost_threshold": "3°C से नीचे फूलों पर असर"
    },
    # ─── Potato ─────────────────────────────────────────────────
    {
        "crop_id": "potato", "language": "en",
        "name": "Potato", "emoji": "🥔",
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
    {
        "crop_id": "potato", "language": "hi",
        "name": "आलू", "emoji": "🥔",
        "frost_tips": [
            "पाले से पहले पौधों के चारों ओर मिट्टी चढ़ाएं",
            "रात में फ्रॉस्ट क्लॉथ या प्लास्टिक शीट का उपयोग करें",
            "पाले से पहले सिंचाई करें — गीली मिट्टी अधिक गर्मी रखती है"
        ],
        "cold_wave_tips": [
            "पाले के दौरान खुदाई न करें — कंद फट सकते हैं",
            "खुदाई किए आलू 4°C से ऊपर रखें"
        ],
        "ideal_temp_range": "15°C से 20°C",
        "frost_threshold": "0°C से नीचे पत्तियां नष्ट"
    },
    # ─── Tomato ─────────────────────────────────────────────────
    {
        "crop_id": "tomato", "language": "en",
        "name": "Tomato", "emoji": "🍅",
        "frost_tips": [
            "Tomatoes are very frost sensitive — cover with plastic tunnels",
            "Harvest green tomatoes before frost — they ripen indoors",
            "Use row covers or cloches for individual plant protection"
        ],
        "cold_wave_tips": [
            "Avoid watering in the evening during cold waves",
            "Remove diseased leaves promptly in cold weather",
            "Apply mulch to retain soil warmth"
        ],
        "ideal_temp_range": "18°C to 27°C",
        "frost_threshold": "Below 2°C causes severe damage"
    },
    {
        "crop_id": "tomato", "language": "hi",
        "name": "टमाटर", "emoji": "🍅",
        "frost_tips": [
            "टमाटर बहुत पाला-संवेदनशील है — प्लास्टिक टनल से ढकें",
            "पाले से पहले हरे टमाटर तोड़ें — वे घर में पक जाते हैं",
            "अलग-अलग पौधों के लिए रो कवर का उपयोग करें"
        ],
        "cold_wave_tips": [
            "शीत लहर के दौरान शाम को सिंचाई न करें",
            "ठंड में रोगग्रस्त पत्तियां तुरंत हटाएं",
            "मिट्टी की गर्मी बनाए रखने के लिए मल्च लगाएं"
        ],
        "ideal_temp_range": "18°C से 27°C",
        "frost_threshold": "2°C से नीचे गंभीर नुकसान"
    }
]


def seed():
    table = dynamodb.Table(TABLE_NAME)
    print(f"Seeding {TABLE_NAME} with {len(CROP_DATA)} items...")

    for item in CROP_DATA:
        table.put_item(Item=item)
        print(f"  ✅ {item['crop_id']} ({item['language']})")

    print("\nDone! DynamoDB table seeded successfully.")


if __name__ == "__main__":
    seed()
