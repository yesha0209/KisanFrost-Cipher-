import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Snowflake, Globe, ChevronDown, MapPin } from 'lucide-react'

/* ── shared micro-components ── */
function RiskBadge({ level }: { level: 'HIGH' | 'MEDIUM' | 'LOW' }) {
  const map = {
    HIGH:   { bg: '#fdecea', color: '#d32f2f' },
    MEDIUM: { bg: '#fff3e0', color: '#f57c00' },
    LOW:    { bg: '#e8f5e9', color: '#2e7d32' },
  }
  const { bg, color } = map[level]
  return (
    <span style={{
      background: bg,
      color,
      fontSize: 11,
      fontWeight: 700,
      padding: '2px 8px',
      borderRadius: 20,
      letterSpacing: 0.4,
      textTransform: 'uppercase',
    }}>
      {level} RISK
    </span>
  )
}

export default function HomePage() {
  const navigate = useNavigate()
  const [langOpen, setLangOpen] = useState(false)

  return (
    <div style={{ fontFamily: "'Inter', sans-serif", color: '#1a1a1a' }}>

      {/* ═══════════════════════════════════════
          SECTION 1 — Hero
      ═══════════════════════════════════════ */}
      <section style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #1a3d2b 0%, #2d5a40 40%, #4a7c5e 70%, #6b9e82 100%)',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
      }}>
        {/* gradient overlay for text readability */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(to right, rgba(240,244,240,0.97) 45%, rgba(240,244,240,0.15) 100%)',
          pointerEvents: 'none',
        }} />

        {/* ── Navbar ── */}
        <nav style={{
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 48px',
          height: 64,
          borderBottom: '1px solid rgba(26,61,43,0.08)',
          background: 'rgba(240,244,240,0.92)',
          backdropFilter: 'blur(8px)',
        }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Snowflake size={22} color="#1a7f3c" strokeWidth={2} />
            <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, color: '#1a3d2b' }}>
              KisanFrost
            </span>
          </div>

          {/* Center links */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
            {['Home', 'How It Works', 'Features', 'About', 'FAQs'].map(link => (
              <a key={link} href="#" style={{ fontSize: 13.5, color: '#1a3d2b', fontWeight: 500, opacity: 0.85 }}>
                {link}
              </a>
            ))}
          </div>

          {/* Right actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* Language dropdown */}
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setLangOpen(o => !o)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  background: 'none', border: '1px solid #cdd5cd',
                  borderRadius: 6, padding: '6px 10px',
                  fontSize: 13, color: '#1a3d2b', cursor: 'pointer',
                }}
              >
                <Globe size={13} strokeWidth={1.8} />
                English
                <ChevronDown size={12} />
              </button>
              {langOpen && (
                <div style={{
                  position: 'absolute', top: 36, right: 0,
                  background: '#fff', border: '1px solid #e0e5e0',
                  borderRadius: 8, padding: '4px 0', boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
                  zIndex: 20, minWidth: 110,
                }}>
                  {['English', 'हिन्दी', 'ਪੰਜਾਬੀ'].map(l => (
                    <button key={l} onClick={() => setLangOpen(false)} style={{
                      display: 'block', width: '100%', textAlign: 'left',
                      padding: '8px 14px', border: 'none', background: 'none',
                      fontSize: 13, cursor: 'pointer', color: '#1a1a1a',
                    }}>
                      {l}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => navigate('/demo')}
              style={{
                padding: '7px 16px', borderRadius: 7,
                border: '1px solid #1a3d2b',
                background: 'none', color: '#1a3d2b',
                fontSize: 13, fontWeight: 600, cursor: 'pointer',
              }}
            >
              Login
            </button>

            <button
              onClick={() => navigate('/demo')}
              style={{
                padding: '7px 18px', borderRadius: 7,
                border: 'none',
                background: '#f5a623', color: '#fff',
                fontSize: 13, fontWeight: 700, cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(245,166,35,0.35)',
              }}
            >
              Sign Up
            </button>
          </div>
        </nav>

        {/* ── Hero content ── */}
        <div style={{
          position: 'relative', zIndex: 5,
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          padding: '60px 48px 80px',
          gap: 48,
        }}>
          {/* Left text block */}
          <div style={{ flex: '0 0 520px', maxWidth: 520 }}>
            {/* Badge */}
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: 'rgba(26,61,43,0.07)', border: '1px solid rgba(26,61,43,0.15)',
              borderRadius: 20, padding: '5px 12px', marginBottom: 24,
            }}>
              <Snowflake size={12} color="#1a7f3c" strokeWidth={2.5} />
              <span style={{ fontSize: 11, fontWeight: 700, color: '#1a3d2b', letterSpacing: 1, textTransform: 'uppercase' }}>
                Winter Crop Protection Assistant
              </span>
            </div>

            {/* H1 */}
            <h1 style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: 54,
              fontWeight: 700,
              lineHeight: 1.12,
              color: '#1a1a1a',
              marginBottom: 10,
            }}>
              Protect Your Crops.<br />
              <em style={{ color: '#1a7f3c', fontStyle: 'italic' }}>Prepare for Winter.</em>
            </h1>

            <p style={{ fontSize: 15.5, color: '#444', lineHeight: 1.65, margin: '18px 0 28px', maxWidth: 460 }}>
              KisanFrost gives small and marginal farmers in northern India early frost warnings,
              practical crop advice, and an AI assistant in English, Hindi and Punjabi — all in one workspace.
            </p>

            {/* CTA buttons */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
              <button
                onClick={() => navigate('/demo')}
                style={{
                  padding: '13px 28px', borderRadius: 8,
                  border: 'none', background: '#f5a623', color: '#fff',
                  fontSize: 15, fontWeight: 700, cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(245,166,35,0.4)',
                  display: 'flex', alignItems: 'center', gap: 6,
                }}
              >
                Get Started →
              </button>
              <a
                href="#features"
                style={{
                  padding: '13px 24px', borderRadius: 8,
                  border: '1.5px solid #1a3d2b',
                  background: 'rgba(255,255,255,0.7)', color: '#1a3d2b',
                  fontSize: 15, fontWeight: 600, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 6,
                  backdropFilter: 'blur(4px)',
                }}
              >
                Explore How It Works ↓
              </a>
            </div>

            {/* Trust line */}
            <p style={{ fontSize: 13, color: '#555' }}>
              ✓ <strong>Built for farmers across northern India</strong>
            </p>
          </div>

          {/* Right frost outlook card */}
          <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-end' }}>
            <div style={{
              background: '#fff',
              borderRadius: 16,
              padding: '20px 22px',
              border: '1px solid #e0e5e0',
              boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
              minWidth: 220,
              maxWidth: 260,
            }}>
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: '#1a3d2b' }}>
                  <Snowflake size={14} color="#7ec8e3" strokeWidth={2} />
                  Frost outlook
                </div>
                <span style={{ fontSize: 9, fontWeight: 700, background: '#fff3e0', color: '#f57c00', borderRadius: 4, padding: '2px 6px', letterSpacing: 0.5 }}>
                  SAMPLE
                </span>
              </div>

              {/* Location */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: '#777', marginBottom: 14 }}>
                <MapPin size={12} strokeWidth={1.8} />
                Ludhiana, Punjab
              </div>

              {/* Temp */}
              <div style={{ marginBottom: 6 }}>
                <span style={{ fontSize: 44, fontWeight: 700, color: '#1a3d2b', fontFamily: "'Playfair Display', serif", lineHeight: 1 }}>
                  2°C
                </span>
              </div>
              <p style={{ fontSize: 11.5, color: '#777', marginBottom: 12 }}>Overnight low</p>
              <RiskBadge level="HIGH" />
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          SECTION 2 — Features
      ═══════════════════════════════════════ */}
      <section id="features" style={{ background: 'var(--green-sage)', padding: '80px 48px' }}>
        {/* Label */}
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#1a7f3c', letterSpacing: 1.2, textTransform: 'uppercase' }}>
            🌱 The Farmer Workspace
          </span>
        </div>
        <h2 style={{ textAlign: 'center', fontFamily: "'Playfair Display', serif", fontSize: 36, fontWeight: 700, color: '#1a1a1a', marginBottom: 10 }}>
          What's Inside KisanFrost
        </h2>
        <p style={{ textAlign: 'center', color: '#555', fontSize: 15, maxWidth: 520, margin: '0 auto 48px' }}>
          Every tool you need to protect your crops through winter, in one place.
        </p>

        {/* 2×3 grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 20,
          maxWidth: 1000,
          margin: '0 auto',
        }}>
          {[
            { icon: '☀️', title: 'Weather Monitoring',    desc: 'Current conditions and a seven-day outlook for your district.', to: '/demo/weather' },
            { icon: '❄️', title: 'Frost Detection',       desc: 'Clear risk levels and an explanation of what\'s behind them.',  to: '/demo/risk' },
            { icon: '🌾', title: 'Crop Management',       desc: 'Keep sowing dates, growth stages and crops in one place.',      to: '/demo/crops' },
            { icon: '📖', title: 'Crop Advisory',         desc: 'Practical winter and irrigation checks for the crops you grow.', to: '/demo/advisory' },
            { icon: '💬', title: 'AI Farming Assistant',  desc: 'Ask winter crop-care questions in English, Hindi or Punjabi.',  to: '/demo/assistant' },
            { icon: '📊', title: 'Reports & Analytics',   desc: 'Explore weather and frost patterns and download a CSV.',         to: '/demo/reports' },
          ].map(({ icon, title, desc, to }) => (
            <div key={title} style={{
              background: '#fff',
              borderRadius: 12,
              border: '1px solid #e0e5e0',
              padding: '24px 22px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}>
              <span style={{ fontSize: 28 }}>{icon}</span>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 17, fontWeight: 600, color: '#1a3d2b' }}>
                {title}
              </h3>
              <p style={{ fontSize: 13.5, color: '#555', lineHeight: 1.6, flex: 1 }}>{desc}</p>
              <a
                href={to}
                style={{ fontSize: 13, color: '#1a3d2b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}
              >
                Explore feature →
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════════════════════════════════════
          SECTION 3 — Why Choose
      ═══════════════════════════════════════ */}
      <section style={{ background: '#fff', padding: '80px 48px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 64, maxWidth: 1000, margin: '0 auto' }}>
          {/* Left image placeholder */}
          <div style={{
            flex: '0 0 380px',
            height: 420,
            borderRadius: 20,
            background: 'linear-gradient(145deg, #1a3d2b 0%, #2d5a40 50%, #4a7c5e 100%)',
            display: 'flex',
            alignItems: 'flex-end',
            padding: 20,
            position: 'relative',
            overflow: 'hidden',
          }}>
            {/* Decorative snowflake pattern */}
            <div style={{ position: 'absolute', inset: 0, opacity: 0.07, display: 'flex', flexWrap: 'wrap', gap: 20, padding: 20, alignContent: 'flex-start' }}>
              {Array.from({ length: 30 }).map((_, i) => (
                <Snowflake key={i} size={20} color="#fff" strokeWidth={1.5} />
              ))}
            </div>
            <div style={{ background: 'rgba(0,0,0,0.4)', borderRadius: 8, padding: '8px 12px', backdropFilter: 'blur(4px)' }}>
              <p style={{ color: '#fff', fontSize: 12.5, fontStyle: 'italic' }}>
                Made with the winter field in mind
              </p>
            </div>
          </div>

          {/* Right text */}
          <div style={{ flex: 1 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#1a7f3c', letterSpacing: 1.2, textTransform: 'uppercase' }}>
              Made for the way you farm
            </span>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 34, fontWeight: 700, color: '#1a1a1a', margin: '12px 0 16px', lineHeight: 1.2 }}>
              Why Choose KisanFrost?
            </h2>
            <p style={{ fontSize: 14.5, color: '#555', lineHeight: 1.65, marginBottom: 28 }}>
              Designed from the ground up for small and marginal farmers in Haryana, Punjab, Uttar Pradesh
              and neighbouring states — where winter cold spells can undo a full season's work overnight.
            </p>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { icon: '📍', text: 'Location-based warnings for your exact district' },
                { icon: '❄️', text: 'Early frost detection before temperatures drop' },
                { icon: '🌱', text: 'Tailored recommendations for the crops you actually grow' },
                { icon: '💬', text: 'AI assistant in English, Hindi and Punjabi' },
                { icon: '🔔', text: 'Automatic in-app reminders when frost is likely' },
              ].map(({ icon, text }) => (
                <li key={text} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, fontSize: 14, color: '#333' }}>
                  <span style={{ fontSize: 18, lineHeight: 1.3 }}>{icon}</span>
                  <span style={{ lineHeight: 1.5 }}>{text}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={() => window.location.href = '/demo'}
              style={{
                marginTop: 32,
                padding: '12px 28px', borderRadius: 8,
                border: 'none', background: '#1a3d2b', color: '#fff',
                fontSize: 14, fontWeight: 600, cursor: 'pointer',
              }}
            >
              Try the demo →
            </button>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          SECTION 4 — Footer
      ═══════════════════════════════════════ */}
      <footer style={{ background: '#1a3d2b', padding: '40px 48px' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Snowflake size={20} color="#7ec8e3" strokeWidth={2} />
            <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, color: '#fff' }}>
              KisanFrost
            </span>
          </div>
          <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.45)' }}>
            © 2026 KisanFrost · Built for farmers across northern India
          </p>
          <div style={{ display: 'flex', gap: 20 }}>
            {['Privacy', 'Terms', 'Contact'].map(l => (
              <a key={l} href="#" style={{ fontSize: 13, color: 'rgba(255,255,255,0.55)', fontWeight: 500 }}>{l}</a>
            ))}
          </div>
        </div>
      </footer>

    </div>
  )
}
