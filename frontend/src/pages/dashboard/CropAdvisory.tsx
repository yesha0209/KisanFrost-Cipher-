import { BookOpen, ExternalLink, Droplets, Sprout } from 'lucide-react'

const C = { greenDark: '#1a3d2b', greenMid: '#1a7f3c', border: '#e0e5e0', white: '#ffffff' }
const card: React.CSSProperties = { background: C.white, borderRadius: 12, border: `1px solid ${C.border}`, padding: 24 }

export default function CropAdvisory() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Page header */}
      <div>
        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 700, color: '#1a1a1a' }}>
          Crop advisory
        </h1>
        <p style={{ fontSize: 13.5, color: '#777', marginTop: 4 }}>
          Practical winter and irrigation checks for your registered crops
        </p>
      </div>

      {/* Full-width disclaimer card */}
      <div style={{ ...card, background: '#fffbf0', border: '1px solid #ffe082' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
          <div style={{ background: '#fff3cd', borderRadius: 10, padding: 10, display: 'flex', flexShrink: 0 }}>
            <BookOpen size={20} color="#f57c00" strokeWidth={1.8} />
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 15, fontWeight: 600, color: '#7b4f00', marginBottom: 6 }}>
              Verify field actions with a local bulletin
            </h3>
            <p style={{ fontSize: 13, color: '#8b5e00', lineHeight: 1.65, marginBottom: 10 }}>
              The guidance below is based on general best practices for winter crops in northern India.
              Always cross-check with your state's official agrometeorology advisory before taking
              action — especially around frost events or unusual weather.
            </p>
            <a
              href="https://imd.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13, color: '#c47c00', fontWeight: 600 }}
            >
              IMD Agromet advisories <ExternalLink size={13} />
            </a>
          </div>
        </div>
      </div>

      {/* Two-column advisory cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

        {/* Before irrigating */}
        <div style={card}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <div style={{ background: '#e3f2fd', borderRadius: 9, padding: 9 }}>
              <Droplets size={18} color="#1565c0" strokeWidth={1.8} />
            </div>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, fontWeight: 600, color: '#1a1a1a' }}>
              Before irrigating
            </h3>
          </div>

          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              'Check the overnight low temperature. Irrigating just before a frost event can lower soil temperature further and increase cold injury risk.',
              'If the forecast shows temperatures dropping below 4°C in the next 24 hours, avoid flood irrigation in the evening.',
              'Light irrigation in the morning after a cold night can help crops recover — it gently warms the soil and reduces desiccation stress.',
            ].map((text, i) => (
              <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13.5, color: '#333', lineHeight: 1.65 }}>
                <span style={{
                  minWidth: 22, height: 22, borderRadius: '50%',
                  background: '#e3f2fd', color: '#1565c0',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11, fontWeight: 700, marginTop: 1,
                }}>
                  {i + 1}
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        {/* Your winter crop checks */}
        <div style={card}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <div style={{ background: '#e8f5e9', borderRadius: 9, padding: 9 }}>
              <Sprout size={18} color={C.greenMid} strokeWidth={1.8} />
            </div>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, fontWeight: 600, color: '#1a1a1a' }}>
              Your winter crop checks
            </h3>
          </div>

          {/* Wheat */}
          <div style={{ marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
              <span style={{ fontSize: 16 }}>🌾</span>
              <span style={{ fontSize: 13.5, fontWeight: 600, color: '#1a3d2b' }}>Wheat — Vegetative stage</span>
            </div>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                'Inspect leaves for silvery or bleached patches — an early sign of frost burn.',
                'Ensure there is adequate soil moisture; dry soils cool faster at night.',
                'Avoid applying nitrogen fertiliser during predicted frost periods.',
              ].map((text, i) => (
                <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, color: '#444', lineHeight: 1.6 }}>
                  <span style={{ color: C.greenMid, fontWeight: 700, marginTop: 1 }}>·</span>
                  {text}
                </li>
              ))}
            </ul>
          </div>

          <div style={{ height: 1, background: C.border, marginBottom: 16 }} />

          {/* Mustard */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
              <span style={{ fontSize: 16 }}>🌿</span>
              <span style={{ fontSize: 13.5, fontWeight: 600, color: '#1a3d2b' }}>Mustard — Flowering stage</span>
            </div>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                'Flowering is the most frost-sensitive stage — even a brief cold spell can damage open flowers.',
                'Walk the field at dawn and check for water-soaked or limp petals.',
                'If frost damage is suspected, delay irrigation for 24–48 hours to allow recovery assessment.',
              ].map((text, i) => (
                <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, color: '#444', lineHeight: 1.6 }}>
                  <span style={{ color: C.greenMid, fontWeight: 700, marginTop: 1 }}>·</span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
