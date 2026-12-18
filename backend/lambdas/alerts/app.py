"""
KisanFrost - Alerts Lambda
Sends frost/cold wave SMS alerts to farmers via Amazon SNS.
Stores alert history in DynamoDB.
"""

import json
import os
import boto3
from datetime import datetime

sns = boto3.client("sns", region_name=os.environ.get("REGION", "ap-southeast-2"))
dynamodb = boto3.resource("dynamodb", region_name=os.environ.get("REGION", "ap-southeast-2"))

SNS_TOPIC_ARN = os.environ.get("SNS_TOPIC_ARN", "")

ALERT_MESSAGES = {
    "CRITICAL": {
        "en": "🚨 CRITICAL FROST ALERT - KisanFrost: Severe frost expected tonight. Irrigate your {crop} fields immediately and cover young plants. Temperature dropping to {temp}°C.",
        "hi": "🚨 गंभीर पाला चेतावनी - KisanFrost: आज रात कड़ाके का पाला पड़ने की संभावना। अपने {crop} के खेतों में तुरंत सिंचाई करें और छोटे पौधों को ढकें। तापमान {temp}°C तक गिरेगा।"
    },
    "HIGH": {
        "en": "⚠️ HIGH FROST RISK - KisanFrost: High frost risk tonight for your {crop}. Take preventive measures. Temperature forecast: {temp}°C.",
        "hi": "⚠️ पाले का अधिक खतरा - KisanFrost: आज रात आपके {crop} के लिए पाले का अधिक खतरा है। सुरक्षात्मक उपाय करें। तापमान: {temp}°C।"
    },
    "MODERATE": {
        "en": "📢 FROST ADVISORY - KisanFrost: Moderate frost risk for {crop}. Monitor overnight. Min temp: {temp}°C.",
        "hi": "📢 पाला सलाह - KisanFrost: {crop} के लिए मध्यम पाले का खतरा। रात भर निगरानी रखें। न्यूनतम तापमान: {temp}°C।"
    }
}


def save_alert_to_dynamodb(table_name: str, user_id: str, alert_data: dict):
    """Save alert history to DynamoDB."""
    try:
        table = dynamodb.Table(table_name)
        table.put_item(Item={
            "user_id": user_id,
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "alert_level": alert_data.get("risk_level"),
            "crop": alert_data.get("crop"),
            "location": alert_data.get("location"),
            "temperature": str(alert_data.get("min_temp", "N/A")),
            "message_sent": alert_data.get("message", "")
        })
    except Exception as e:
        print(f"Warning: Could not save to DynamoDB: {str(e)}")


def lambda_handler(event, context):
    """Main Lambda handler."""
    headers = {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
    }

    try:
        body = {}
        if event.get("body"):
            body = json.loads(event["body"])

        user_id = body.get("user_id", "anonymous")
        crop = body.get("crop", "crops").lower().strip()
        location = body.get("location", "your location")
        risk_level = body.get("risk_level", "").upper()
        min_temp = body.get("min_temp")
        language = body.get("language", "en").lower()
        phone = body.get("phone")  # Optional: for direct SMS

        if not risk_level or risk_level not in ALERT_MESSAGES:
            return {
                "statusCode": 400,
                "headers": headers,
                "body": json.dumps({
                    "error": "Invalid or missing risk_level",
                    "valid_levels": list(ALERT_MESSAGES.keys()),
                    "example": {
                        "user_id": "farmer_001",
                        "crop": "wheat",
                        "location": "Amritsar, Punjab",
                        "risk_level": "HIGH",
                        "min_temp": 3.5,
                        "language": "hi"
                    }
                })
            }

        # Build alert message
        lang = language if language in ["en", "hi"] else "en"
        message_template = ALERT_MESSAGES[risk_level][lang]
        message = message_template.format(
            crop=crop,
            temp=min_temp if min_temp is not None else "N/A",
            location=location
        )

        # Publish to SNS topic (broadcasts to all subscribers)
        sns_response = None
        if SNS_TOPIC_ARN:
            sns_response = sns.publish(
                TopicArn=SNS_TOPIC_ARN,
                Message=message,
                Subject=f"KisanFrost Alert - {risk_level} Frost Risk",
                MessageAttributes={
                    "risk_level": {
                        "DataType": "String",
                        "StringValue": risk_level
                    },
                    "crop": {
                        "DataType": "String",
                        "StringValue": crop
                    }
                }
            )

        # Save to DynamoDB
        table_name = os.environ.get("ALERTS_TABLE", "kisanfrost-alerts")
        save_alert_to_dynamodb(table_name, user_id, {
            "risk_level": risk_level,
            "crop": crop,
            "location": location,
            "min_temp": min_temp,
            "message": message
        })

        return {
            "statusCode": 200,
            "headers": headers,
            "body": json.dumps({
                "success": True,
                "alert_sent": True,
                "risk_level": risk_level,
                "message_preview": message,
                "sns_message_id": sns_response.get("MessageId") if sns_response else None,
                "timestamp": datetime.utcnow().isoformat() + "Z"
            })
        }

    except Exception as e:
        return {
            "statusCode": 500,
            "headers": headers,
            "body": json.dumps({"error": f"Internal server error: {str(e)}"})
        }
