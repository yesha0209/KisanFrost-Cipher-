import React from "react";

export default function WeatherCard({ day, lang }) {
  const date = new Date(day.date);
  const dateStr = date.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="weather-card">
      <p className="weather-date">{dateStr}</p>
      <p className="weather-temp">
        🌡️ {day.min}°C – {day.max}°C
      </p>
      <p className="weather-rain">
        🌧️ {day.rain} mm
      </p>
    </div>
  );
}
