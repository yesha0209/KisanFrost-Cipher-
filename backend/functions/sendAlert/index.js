const { SNSClient, PublishCommand } = require("@aws-sdk/client-sns");

const sns = new SNSClient({ region: process.env.AWS_REGION || "ap-south-1" });

exports.handler = async (event) => {
  const { phone, crop, location, frostRisk } = JSON.parse(event.body || "{}");

  if (!phone || !frostRisk) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "phone and frostRisk are required" }),
    };
  }

  const message = buildMessage(crop, location, frostRisk);

  await sns.send(new PublishCommand({
    Message: message,
    PhoneNumber: phone,
  }));

  return {
    statusCode: 200,
    headers: { "Access-Control-Allow-Origin": "*" },
    body: JSON.stringify({ success: true, message: "Alert sent!" }),
  };
};

function buildMessage(crop, location, risk) {
  const riskEmoji = risk === "high" ? "🚨" : risk === "medium" ? "⚠️" : "✅";
  return `${riskEmoji} KisanFrost Alert | ${location}
Crop: ${crop || "Your crop"}
Frost Risk: ${risk.toUpperCase()}
${risk === "high" ? "Take protective action immediately!" : risk === "medium" ? "Monitor your crops tonight." : "Conditions are safe today."}
- KisanFrost`;
}
