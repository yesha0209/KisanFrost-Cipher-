import React, { useState } from "react";
import axios from "axios";

const CROPS = [
  { value: "wheat", en: "Wheat", hi: "गेहूं" },
  { value: "mustard", en: "Mustard", hi: "सरसों" },
  { value: "potato", en: "Potato", hi: "आलू" },
];

const text = {
  en: {
    title: "Winter Crop Protection Assistant",
    subtitle: "Get frost alerts and crop care tips for your farm",
    cropLabel: "Select your crop",
    locationLabel: "Enter your city or district",
    locationPlaceholder: "e.g. Lucknow, Agra, Jaipur",
    button: "Check Weather & Risk",
    loading: "Fetching weather data...",
    error: "Could not fetch weather. Please try again.",
  },
  hi: {
    title: "शीतकालीन फसल सुरक्षा सहायक",
    subtitle: "अपने खेत के लिए पाला चेतावनी और फसल देखभाल टिप्स पाएं",
    cropLabel: "अपनी फसल चुनें",
    locationLabel: "अपना शहर या जिला दर्ज करें",
    locationPlaceholder: "जैसे लखनऊ, आगरा, जयपुर",
    button: "मौसम और जोखिम जांचें",
    loading: "मौसम डेटा प्राप्त हो रहा है...",
    error: "मौसम प्राप्त नहीं हो सका। कृपया पुनः प्रयास करें।",
  },
};

export default function Home({ lang, onResult }) {
  const [crop, setCrop] = useState("wheat");
  const [city, setCity] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const t = text[lang];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!city.trim()) return;

    setLoading(true);
    setError("");

    try {
      // Geocode city to lat/lon using Open-Meteo geocoding API
      const geoRes = await axios.get(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
      );

      if (!geoRes.data.results?.length) {
        setError(t.error);
        setLoading(false);
        return;
      }

      const { latitude, longitude, name } = geoRes.data.results[0];

      // Fetch weather from Open-Meteo
      const weatherRes = await axios.get(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=temperature_2m_min,temperature_2m_max,precipitation_sum&timezone=Asia%2FKolkata&forecast_days=3`
      );

      const minTemp = weatherRes.data.daily.temperature_2m_min[0];
      const frostRisk = minTemp <= 0 ? "high" : minTemp <= 4 ? "medium" : "low";

      onResult({
        crop,
        city: name,
        lat: latitude,
        lon: longitude,
        weather: weatherRes.data.daily,
        frostRisk,
      });
    } catch (err) {
      setError(t.error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="home">
      <h1>{t.title}</h1>
      <p className="subtitle">{t.subtitle}</p>

      <form className="search-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label>{t.cropLabel}</label>
          <div className="crop-buttons">
            {CROPS.map((c) => (
              <button
                key={c.value}
                type="button"
                className={`crop-btn ${crop === c.value ? "active" : ""}`}
                onClick={() => setCrop(c.value)}
              >
                {lang === "en" ? c.en : c.hi}
              </button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label>{t.locationLabel}</label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder={t.locationPlaceholder}
            className="city-input"
          />
        </div>

        {error && <p className="error">{error}</p>}

        <button type="submit" className="submit-btn" disabled={loading}>
          {loading ? t.loading : t.button}
        </button>
      </form>
    </div>
  );
}
