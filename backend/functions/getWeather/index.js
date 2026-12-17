const https = require("https");

exports.handler = async (event) => {
  const { lat, lon, crop } = event.queryStringParameters || {};

  if (!lat || !lon) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "lat and lon are required" }),
    };
  }

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_min,temperature_2m_max,precipitation_sum&timezone=Asia%2FKolkata&forecast_days=3`;

  const data = await fetchJSON(url);

  const frostRisk = getFrostRisk(data.daily.temperature_2m_min[0]);
  const tips = getCropTips(crop, frostRisk);

  return {
    statusCode: 200,
    headers: { "Access-Control-Allow-Origin": "*" },
    body: JSON.stringify({
      location: { lat, lon },
      crop,
      weather: data.daily,
      frostRisk,
      tips,
    }),
  };
};

function getFrostRisk(minTemp) {
  if (minTemp <= 0) return "high";
  if (minTemp <= 4) return "medium";
  return "low";
}

function getCropTips(crop, risk) {
  const tips = {
    wheat: {
      high: "Cover wheat rows with mulch immediately. Avoid irrigation tonight.",
      medium: "Monitor overnight temps. Light irrigation can protect roots.",
      low: "Conditions are safe. Normal care routine.",
    },
    mustard: {
      high: "Mustard is frost-sensitive. Use smoke screens or covers if possible.",
      medium: "Watch for frost formation on leaves. Water in the evening.",
      low: "No frost risk. Ensure adequate moisture.",
    },
    potato: {
      high: "Hill up soil around potato plants. Frost can damage tubers.",
      medium: "Apply straw mulch around plants as insulation.",
      low: "Conditions are safe. Normal care routine.",
    },
  };

  const cropKey = (crop || "wheat").toLowerCase();
  return tips[cropKey]?.[risk] || tips["wheat"][risk];
}

function fetchJSON(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => resolve(JSON.parse(data)));
    }).on("error", reject);
  });
}
