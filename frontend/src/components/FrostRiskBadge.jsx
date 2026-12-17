import React from "react";

const riskConfig = {
  high: {
    color: "#dc2626",
    bg: "#fef2f2",
    en: "🚨 High Frost Risk",
    hi: "🚨 उच्च पाला जोखिम",
  },
  medium: {
    color: "#d97706",
    bg: "#fffbeb",
    en: "⚠️ Medium Frost Risk",
    hi: "⚠️ मध्यम पाला जोखिम",
  },
  low: {
    color: "#16a34a",
    bg: "#f0fdf4",
    en: "✅ Low Frost Risk",
    hi: "✅ कम पाला जोखिम",
  },
};

export default function FrostRiskBadge({ risk, lang }) {
  const config = riskConfig[risk];
  return (
    <span
      className="frost-badge"
      style={{ color: config.color, backgroundColor: config.bg }}
    >
      {lang === "en" ? config.en : config.hi}
    </span>
  );
}
