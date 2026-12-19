import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'

/* ── Frost particle canvas ─────────────────────────────────── */
function FrostCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current; if (!c) return
    const ctx = c.getContext('2d')!
    let raf: number
    const resize = () => { c.width = c.offsetWidth; c.height = c.offsetHeight }
    resize()
    window.addEventListener('resize', resize)
    const particles = Array.from({ length: 60 }, () => ({
      x: Math.random() * c.width, y: Math.random() * c.height,
      r: Math.random() * 1.8 + 0.4,
      vx: (Math.random() - 0.5) * 0.3, vy: Math.random() * 0.5 + 0.2,
      o: Math.random() * 0.6 + 0.2,
    }))
    const draw = () => {
      ctx.clearRect(0, 0, c.width, c.height)
      particles.forEach(p => {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(219,234,254,${p.o})`; ctx.fill()
        p.x += p.vx; p.y += p.vy
        if (p.y > c.height) { p.y = -4; p.x = Math.random() * c.width }
        if (p.x < 0) p.x = c.width; if (p.x > c.width) p.x = 0
      })
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize) }
  }, [])
  return <canvas ref={ref} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
}

/* ── FAQ item ──────────────────────────────────────────────── */
function FAQ({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ borderBottom: '1px solid #E5E7EB' }}>
      <button onClick={() => setOpen(o => !o)} style={{
        width: '100%', textAlign: 'left', background: 'none', border: 'none',
        padding: '18px 0', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', fontSize: 15, fontWeight: 600, color: '#1C1C1C', cursor: 'pointer',
      }}>
        {q}
        <span style={{ fontSize: 20, color: '#14532D', transform: open ? 'rotate(45deg)' : 'none', transition: 'transform 0.2s' }}>+</span>
      </button>
      {open && <p style={{ color: '#6B7280', fontSize: 14, lineHeight: 1.7, paddingBottom: 16 }}>{a}</p>}
    </div>
  )
}

export default function HomePage() {
  const navigate = useNavigate()
  const [lang, setLang] = useState<'en' | 'hi' | 'pa'>('en')
  const [langOpen, setLangOpen] = useState(false)

  const heroText = {
    en: { h1a: 'Protect Your Crops.', h1b: 'Prepare for Winter.', sub: 'KisanFrost gives farmers early frost warnings, crop-specific advice and an AI assistant in English, Hindi and Punjabi.' },
    hi: { h1a: 'अपनी फसल बचाएं।', h1b: 'सर्दी की तैयारी करें।', sub: 'KisanFrost किसानों को पाला चेतावनी, फसल सलाह और हिंदी में AI सहायक देता है।' },
    pa: { h1a: 'ਆਪਣੀ ਫਸਲ ਬਚਾਓ।', h1b: 'ਸਰਦੀ ਲਈ ਤਿਆਰ ਹੋਵੋ।', sub: 'KisanFrost ਕਿਸਾਨਾਂ ਨੂੰ ਪਾਲੇ ਦੀ ਚੇਤਾਵਨੀ ਅਤੇ ਪੰਜਾਬੀ ਵਿੱਚ AI ਸਹਾਇਕ ਦਿੰਦਾ ਹੈ।' },
  }
  const ht = heroText[lang]

  return (
    <div style={{ fontFamily: 'var(--f-sans)', background: 'var(--bg)', color: 'var(--text)' }}>

      {/* ── NAV ─────────────────────────────────────────────── */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: 'rgba(250,250,247,0.95)', backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 5%', height: 64,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 22 }}>❄️</span>
          <span style={{ fontFamily: 'var(--f-serif)', fontSize: 20, fontWeight: 700, color: '#14532D' }}>KisanFrost</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          {['Features', 'How It Works', 'FAQs'].map(l => (
            <a key={l} href={`#${l.toLowerCase().replace(/ /g, '-')}`} style={{ fontSize: 14, color: '#374151', fontWeight: 500 }}>{l}</a>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* language */}
          <div style={{ position: 'relative' }}>
            <button onClick={() => setLangOpen(o => !o)} style={{
              display: 'flex', alignItems: 'center', gap: 5,
              background: 'none', border: '1px solid var(--border)',
              borderRadius: 6, padding: '6px 10px', fontSize: 13, cursor: 'pointer',
            }}>
              🌐 {lang === 'en' ? 'English' : lang === 'hi' ? 'हिन्दी' : 'ਪੰਜਾਬੀ'} ▾
            </button>
            {langOpen && (
              <div style={{
                position: 'absolute', top: 38, right: 0,
                background: '#fff', border: '1px solid var(--border)',
                borderRadius: 8, boxShadow: 'var(--shadow)', zIndex: 10, minWidth: 120,
              }}>
                {[['en','English'],['hi','हिन्दी'],['pa','ਪੰਜਾਬੀ']] .map(([c,l]) => (
                  <button key={c} onClick={() => { setLang(c as 'en'|'hi'|'pa'); setLangOpen(false) }} style={{
                    display: 'block', width: '100%', textAlign: 'left',
                    padding: '9px 14px', border: 'none', background: 'none',
                    fontSize: 13, cursor: 'pointer', color: '#1C1C1C',
                  }}>{l}</button>
                ))}
              </div>
            )}
          </div>
          <button onClick={() => navigate('/login')} style={{
            background: 'none', border: '1px solid #14532D', color: '#14532D',
            borderRadius: 7, padding: '7px 16px', fontSize: 13, fontWeight: 600,
          }}>Login</button>
          <button onClick={() => navigate('/signup')} style={{
            background: '#EAB308', border: 'none', color: '#fff',
            borderRadius: 7, padding: '7px 18px', fontSize: 13, fontWeight: 700,
            boxShadow: '0 2px 8px rgba(234,179,8,0.4)',
          }}>Sign Up</button>
        </div>
      </nav>

      {/* ── HERO ────────────────────────────────────────────── */}
      <section style={{
        position: 'relative', minHeight: '95vh',
        background: 'linear-gradient(135deg, #0B1A12 0%, #0d2818 40%, #0B1A12 100%)',
        display: 'flex', alignItems: 'center', overflow: 'hidden',
      }}>
        <FrostCanvas />
        {/* glow */}
        <div style={{ position: 'absolute', top: '20%', left: '10%', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(20,83,45,0.4) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: '10%', right: '5%', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(234,179,8,0.15) 0%, transparent 70%)', pointerEvents: 'none' }} />

        {/* Stars */}
        {Array.from({ length: 40 }).map((_, i) => (
          <div key={i} style={{
            position: 'absolute',
            top: `${Math.random() * 60}%`, left: `${Math.random() * 100}%`,
            width: 2, height: 2, background: '#fff', borderRadius: '50%',
            opacity: Math.random() * 0.5 + 0.2,
          }} />
        ))}

        <div style={{ position: 'relative', zIndex: 5, padding: '80px 5%', maxWidth: 1200, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 60, width: '100%' }}>
          {/* Left */}
          <div style={{ flex: '0 0 55%', maxWidth: 580 }}>
            <div className="fade-up" style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: 'rgba(234,179,8,0.15)', border: '1px solid rgba(234,179,8,0.3)',
              borderRadius: 20, padding: '5px 14px', marginBottom: 24,
            }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#EAB308', letterSpacing: 1.2, textTransform: 'uppercase' }}>❄ Winter Crop Protection</span>
            </div>

            <h1 className="fade-up fade-up-1" style={{
              fontFamily: 'var(--f-serif)', fontSize: 'clamp(2.2rem,5vw,3.6rem)',
              fontWeight: 700, lineHeight: 1.1, color: '#fff', marginBottom: 8,
            }}>
              {ht.h1a}<br />
              <em style={{ color: '#4ADE80', fontStyle: 'italic' }}>{ht.h1b}</em>
            </h1>

            <p className="fade-up fade-up-2" style={{ fontSize: 16, color: 'rgba(255,255,255,0.75)', lineHeight: 1.7, margin: '20px 0 32px', maxWidth: 480 }}>
              {ht.sub}
            </p>

            <div className="fade-up fade-up-3" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button onClick={() => navigate('/signup')} style={{
                background: '#EAB308', border: 'none', color: '#fff',
                padding: '14px 32px', borderRadius: 8, fontSize: 15, fontWeight: 700,
                boxShadow: '0 4px 20px rgba(234,179,8,0.5)', cursor: 'pointer',
              }}>Get Started Free →</button>
              <button onClick={() => navigate('/dashboard/home')} style={{
                background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.2)',
                color: '#fff', padding: '14px 24px', borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: 'pointer',
              }}>Try Demo</button>
            </div>

            <div className="fade-up fade-up-4" style={{ display: 'flex', gap: 24, marginTop: 32 }}>
              {[['❄️','Frost alerts'],['🌾','6+ crops'],['🗣️','3 languages']].map(([icon, text]) => (
                <div key={text} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>
                  <span>{icon}</span><span>{text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right card */}
          <div className="fade-up fade-up-2" style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
            <div style={{
              background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 20, padding: 24, minWidth: 280, maxWidth: 320,
              boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.8)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  ❄️ Tonight's Forecast
                </div>
                <span style={{ fontSize: 10, background: 'rgba(234,179,8,0.2)', color: '#EAB308', padding: '2px 8px', borderRadius: 10, fontWeight: 700 }}>SAMPLE</span>
              </div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 16 }}>📍 Ludhiana, Punjab</div>
              <div style={{ fontFamily: 'var(--f-serif)', fontSize: 56, fontWeight: 700, color: '#fff', lineHeight: 1 }}>1.2°</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 16 }}>Tonight's low</div>
              <div style={{ background: '#FEE2E2', color: '#DC2626', fontSize: 13, fontWeight: 700, padding: '8px 14px', borderRadius: 8, marginBottom: 12 }}>
                🚨 High Frost Risk — Potato
              </div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', lineHeight: 1.6 }}>
                💡 Irrigate before 8 PM and cover plants with straw.
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                {[{ t: '🌡️', v: '8.4°C', l: 'Now' }, { t: '💧', v: '72%', l: 'Humid.' }, { t: '💨', v: '14 km/h', l: 'Wind' }].map(({ t, v, l }) => (
                  <div key={l} style={{ flex: 1, background: 'rgba(255,255,255,0.05)', borderRadius: 8, padding: '8px 6px', textAlign: 'center' }}>
                    <div style={{ fontSize: 16 }}>{t}</div>
                    <div style={{ fontSize: 12, color: '#fff', fontWeight: 600 }}>{v}</div>
                    <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)' }}>{l}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ────────────────────────────────────── */}
      <section id="how-it-works" style={{ background: '#fff', padding: '80px 5%' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', textAlign: 'center' }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#14532D', letterSpacing: 1.5, textTransform: 'uppercase' }}>Simple 3-step process</span>
          <h2 style={{ fontFamily: 'var(--f-serif)', fontSize: 'clamp(1.8rem,3vw,2.6rem)', fontWeight: 700, margin: '12px 0 48px' }}>
            How KisanFrost Works
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 32 }}>
            {[
              { n: '01', icon: '📍', title: 'Select your location & crop', body: 'Tell us your district and what you are growing. No account needed to check.' },
              { n: '02', icon: '🌡️', title: 'We fetch the forecast', body: 'We pull the latest district-level weather forecast and compare it with your crop\'s frost threshold.' },
              { n: '03', icon: '📱', title: 'Get a clear verdict', body: 'You see one sentence: what tonight means for your crop and what to do, in your language.' },
            ].map(({ n, icon, title, body }) => (
              <div key={n} style={{ position: 'relative', padding: '28px 20px', background: '#F9FAFB', borderRadius: 16, border: '1px solid #E5E7EB' }}>
                <div style={{ position: 'absolute', top: 16, right: 16, fontFamily: 'var(--f-mono)', fontSize: 11, color: '#D1D5DB', fontWeight: 700 }}>{n}</div>
                <div style={{ fontSize: 36, marginBottom: 14 }}>{icon}</div>
                <h3 style={{ fontFamily: 'var(--f-serif)', fontSize: 17, fontWeight: 600, marginBottom: 8, color: '#14532D' }}>{title}</h3>
                <p style={{ fontSize: 14, color: '#6B7280', lineHeight: 1.65 }}>{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ─────────────────────────────────────────── */}
      <section id="features" style={{ background: '#F0FDF4', padding: '80px 5%' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#14532D', letterSpacing: 1.5, textTransform: 'uppercase' }}>🌱 Everything in one place</span>
            <h2 style={{ fontFamily: 'var(--f-serif)', fontSize: 'clamp(1.8rem,3vw,2.6rem)', fontWeight: 700, marginTop: 10 }}>What's Inside KisanFrost</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 20 }}>
            {[
              { icon: '☀️', title: 'Live Weather', desc: 'Temperature, humidity and wind for your district, updated hourly.' },
              { icon: '❄️', title: 'Frost Detection', desc: 'Clear risk levels — High, Medium or Low — with an explanation.' },
              { icon: '🌾', title: 'Crop Management', desc: 'Track your crops, growth stages and sowing dates in one place.' },
              { icon: '📖', title: 'Crop Advisory', desc: 'Practical winter protection steps specific to your crops, from verified sources.' },
              { icon: '💬', title: 'AI Assistant', desc: 'Ask farming questions in English, Hindi or Punjabi and get instant answers.' },
              { icon: '📊', title: 'Reports', desc: 'Seven-day forecasts, hourly trends and historical patterns for your area.' },
            ].map(({ icon, title, desc }) => (
              <div key={title} style={{
                background: '#fff', borderRadius: 14, border: '1px solid #D1FAE5',
                padding: '24px 22px', cursor: 'pointer',
                transition: 'transform 0.2s, box-shadow 0.2s',
              }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-4px)'; (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-lg)' }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'none'; (e.currentTarget as HTMLElement).style.boxShadow = 'none' }}
              >
                <div style={{ fontSize: 32, marginBottom: 12 }}>{icon}</div>
                <h3 style={{ fontFamily: 'var(--f-serif)', fontSize: 17, fontWeight: 600, color: '#14532D', marginBottom: 8 }}>{title}</h3>
                <p style={{ fontSize: 13.5, color: '#6B7280', lineHeight: 1.6 }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── WHY CHOOSE ───────────────────────────────────────── */}
      <section style={{ background: '#fff', padding: '80px 5%' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 64, flexWrap: 'wrap' }}>
          <div style={{ flex: '0 0 380px', height: 400, background: 'linear-gradient(145deg,#0B1A12,#14532D)', borderRadius: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 80 }}>
            🌾❄️🥔
          </div>
          <div style={{ flex: 1, minWidth: 260 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#14532D', letterSpacing: 1.5, textTransform: 'uppercase' }}>Made for the way you farm</span>
            <h2 style={{ fontFamily: 'var(--f-serif)', fontSize: 'clamp(1.6rem,3vw,2.2rem)', fontWeight: 700, margin: '12px 0 20px', lineHeight: 1.2 }}>Why Choose KisanFrost?</h2>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                ['📍', 'Location-based warnings for your exact district'],
                ['❄️', 'Early frost detection before temperatures drop overnight'],
                ['🌱', 'Tailored advice for the crops you actually grow'],
                ['💬', 'AI assistant in English, Hindi and Punjabi'],
                ['🔔', 'Automatic alerts before cold nights'],
                ['📊', 'All data labelled — no guesswork, no false promises'],
              ].map(([icon, text]) => (
                <li key={text as string} style={{ display: 'flex', gap: 12, fontSize: 14, color: '#374151', alignItems: 'flex-start' }}>
                  <span style={{ fontSize: 18, flexShrink: 0 }}>{icon}</span>
                  <span style={{ lineHeight: 1.5 }}>{text}</span>
                </li>
              ))}
            </ul>
            <button onClick={() => navigate('/signup')} style={{
              marginTop: 28, background: '#14532D', color: '#fff',
              border: 'none', borderRadius: 8, padding: '12px 28px', fontSize: 14, fontWeight: 600, cursor: 'pointer',
            }}>Get started free →</button>
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────── */}
      <section id="faqs" style={{ background: '#F9FAFB', padding: '80px 5%' }}>
        <div style={{ maxWidth: 700, margin: '0 auto' }}>
          <h2 style={{ fontFamily: 'var(--f-serif)', fontSize: 'clamp(1.6rem,3vw,2.2rem)', fontWeight: 700, textAlign: 'center', marginBottom: 40 }}>Frequently Asked Questions</h2>
          {[
            { q: 'Is this a government app?', a: 'No. KisanFrost is an independent advisory tool. It is not affiliated with any government ministry. Always verify critical decisions with your local agriculture office or Krishi Vigyan Kendra.' },
            { q: 'Is the weather exactly for my field?', a: 'No. KisanFrost uses district-level forecast data. Your field may differ due to local terrain, irrigation and microclimates. The forecast is a guide, not a measurement of your exact plot.' },
            { q: 'Where do the crop protection rules come from?', a: 'Cold thresholds and action advice come from published advisories by ICAR, PAU Ludhiana, CAZRI Jodhpur, and IMD Agro-Advisory bulletins. Each piece of advice is labelled with its source.' },
            { q: 'Do I need to create an account?', a: 'No account is needed to check the weather for your area. You only need to sign up if you want to save your crop preferences and receive advance alerts.' },
            { q: 'What if my crop is not listed?', a: 'If your crop does not have verified advice in our data, we will tell you clearly. We will not guess. Please contact your local Krishi Vigyan Kendra for guidance.' },
          ].map(faq => <FAQ key={faq.q} {...faq} />)}
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────── */}
      <section style={{
        background: 'linear-gradient(135deg,#0B1A12,#14532D)',
        padding: '80px 5%', textAlign: 'center', color: '#fff',
      }}>
        <h2 style={{ fontFamily: 'var(--f-serif)', fontSize: 'clamp(1.8rem,4vw,2.8rem)', fontWeight: 700, marginBottom: 16 }}>
          Tonight, before you sleep,<br />take one look at your field.
        </h2>
        <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: 15, marginBottom: 32 }}>Free to use. No app download needed.</p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button onClick={() => navigate('/signup')} style={{
            background: '#EAB308', border: 'none', color: '#fff',
            padding: '14px 36px', borderRadius: 8, fontSize: 16, fontWeight: 700, cursor: 'pointer',
            boxShadow: '0 4px 20px rgba(234,179,8,0.5)',
          }}>Create Free Account →</button>
          <button onClick={() => navigate('/dashboard/home')} style={{
            background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)',
            color: '#fff', padding: '14px 28px', borderRadius: 8, fontSize: 16, cursor: 'pointer',
          }}>Try Demo</button>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────── */}
      <footer style={{ background: '#0B1A12', padding: '40px 5%' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span style={{ fontSize: 20 }}>❄️</span>
              <span style={{ fontFamily: 'var(--f-serif)', fontSize: 18, fontWeight: 700, color: '#fff' }}>KisanFrost</span>
            </div>
            <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', maxWidth: 280 }}>
              Advisory only. Forecast: Open-Meteo. Rules: ICAR, PAU, IMD. District-level data, not your exact field.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 24 }}>
            {['Privacy', 'Terms', 'Contact', 'GitHub'].map(l => (
              <a key={l} href="#" style={{ fontSize: 13, color: 'rgba(255,255,255,0.45)', fontWeight: 500 }}>{l}</a>
            ))}
          </div>
          <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)' }}>© 2026 KisanFrost</p>
        </div>
      </footer>
    </div>
  )
}
