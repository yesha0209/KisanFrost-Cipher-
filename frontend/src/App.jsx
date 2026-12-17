import React, { useState } from "react";
import Home from "./pages/Home.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import "./App.css";

export default function App() {
  const [lang, setLang] = useState("en");
  const [result, setResult] = useState(null);

  return (
    <div className="app">
      <header className="app-header">
        <div className="logo">🌾 KisanFrost</div>
        <button
          className="lang-toggle"
          onClick={() => setLang(lang === "en" ? "hi" : "en")}
        >
          {lang === "en" ? "हिंदी" : "English"}
        </button>
      </header>

      <main>
        {!result ? (
          <Home lang={lang} onResult={setResult} />
        ) : (
          <Dashboard lang={lang} data={result} onBack={() => setResult(null)} />
        )}
      </main>

      <footer className="app-footer">
        <p>{lang === "en" ? "⚠️ Advisory tool only. Not guaranteed agricultural advice." : "⚠️ केवल सलाह उपकरण। कृषि सलाह की गारंटी नहीं।"}</p>
      </footer>
    </div>
  );
}
