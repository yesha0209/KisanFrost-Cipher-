import React from "react";
import WeatherCard from "../components/WeatherCard.jsx";
import FrostRiskBadge from "../components/FrostRiskBadge.jsx";
import TipsCard from "../components/TipsCard.jsx";

const CROP_TIPS = {
  wheat: {
    high: { en: "Cover wheat rows with mulch immediately. Avoid irrigation tonight.", hi: "गेहूं की पंक्तियों को तुरंत पलवार से ढकें। आज रात सिंचाई से बचें।" },
    medium: { en: "Monitor overnight temps. Light irrigation can protect roots.", hi: "रात के तापमान पर नज़र रखें। हल्की सिंचाई जड़ों की रक्षा कर सकती है।" },
    low: { en: "Conditions are safe. Follow normal care routine.", hi: "स्थिति सुरक्षित है। सामान्य देखभाल जारी रखें।" },
  },
  mustard: {
    high: { en: "Mustard is frost-sensitive. Use smoke screens or covers if possible.", hi: "सरसों पाले के प्रति संवेदनशील है। धुएं या आवरण का उपयोग करें।" },
    medium: { en: "Watch for frost on leaves. Water in the evening.", hi: "पत्तियों पर पाले पर ध्यान दें। शाम को पानी दें।" },
    low: { en: "No frost risk. Ensure adequate moisture.", hi: "पाले का कोई खतरा नहीं। पर्याप्त नमी सुनिश्चित करें।" },
  },
  potato: {
    high: { en: "Hill up soil around plants. Frost can damage tubers.", hi: "पौधों के चारों ओर मिट्टी चढ़ाएं। पाला कंदों को नुकसान पहुंचा सकता है।" },
    medium: { en: "Apply straw mulch around plants as insulation.", hi: "पौधों के चारों ओर पुआल पलवार लगाएं।" },
    low: { en: "Conditions are safe. Normal care routine.", hi: "स्थिति सुरक्षित है। सामान्य देखभाल जारी रखें।" },
  },
};

const text = {
  en: { back: "← Back", location: "Location", forecast: "3-Day Forecast", advice: "Crop Advice" },
  hi: { back: "← वापस", location: "स्थान", forecast: "3 दिन का पूर्वानुमान", advice: "फसल सलाह" },
};

export default function Dashboard({ lang, data, onBack }) {
  const { crop, city, weather, frostRisk } = data;
  const t = text[lang];
  const tips = CROP_TIPS[crop]?.[frostRisk];

  const days = weather.time.map((date, i) => ({
    date,
    min: weather.temperature_2m_min[i],
    max: weather.temperature_2m_max[i],
    rain: weather.precipitation_sum[i],
  }));

  return (
    <div className="dashboard">
      <button className="back-btn" onClick={onBack}>{t.back}</button>

      <div className="dashboard-header">
        <h2>📍 {city}</h2>
        <FrostRiskBadge risk={frostRisk} lang={lang} />
      </div>

      <section>
        <h3>{t.forecast}</h3>
        <div className="weather-grid">
          {days.map((day) => (
            <WeatherCard key={day.date} day={day} lang={lang} />
          ))}
        </div>
      </section>

      <section>
        <h3>{t.advice}</h3>
        <TipsCard crop={crop} tips={tips} lang={lang} />
      </section>
    </div>
  );
}
