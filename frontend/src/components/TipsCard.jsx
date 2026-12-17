import React from "react";

const cropEmoji = { wheat: "🌾", mustard: "🌻", potato: "🥔" };

const cropNames = {
  wheat: { en: "Wheat", hi: "गेहूं" },
  mustard: { en: "Mustard", hi: "सरसों" },
  potato: { en: "Potato", hi: "आलू" },
};

export default function TipsCard({ crop, tips, lang }) {
  return (
    <div className="tips-card">
      <h4>{cropEmoji[crop]} {lang === "en" ? cropNames[crop].en : cropNames[crop].hi}</h4>
      <p>{tips?.[lang] || tips?.en}</p>
    </div>
  );
}
