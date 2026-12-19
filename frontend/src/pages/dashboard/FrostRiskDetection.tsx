import { useNavigate } from 'react-router-dom'
import { Snowflake, ExternalLink } from 'lucide-react'

const C = { greenDark: '#1a3d2b', greenMid: '#1a7f3c', gold: '#f5a623', border: '#e0e5e0', white: '#ffffff' }
const card: React.CSSProperties = { background: C.white, borderRadius: 12, border: `1px solid ${C.border}`, padding: 24 }

const RISK_TABLE = [
  { level: 'LOW',    threshold: 'Above 5°C',           highlight: false },
  { level: 'MEDIUM', threshold: 'Above 2°C to 5°C',    highlight: false },
  { level: 'HIGH',   threshold: '2°C or below',         highlight: true  },
]

function RiskBadge({ level, large }: { level: 'HIGH' | 'MEDIUM' | 'LOW'; large?: boolean }) {
  const map = {
    HIGH:   { bg: '#d32f2f', color: '#fff' },
    MEDIUM: { bg: '#f57c00', color: '#fff' },
    LOW:    { bg: '#2e7d32', color: '#fff' },
  }
  const { bg, color } = map[level]
  return (
    <span style={{
      background: bg, color,
      fontSize: large ? 13 : 11,
      fontWeight: 700,
      padding: large ? '4px 14px' : '3px 10px',
      borderRadius: 20,
      letterSpacing: 0.5,
      textTransform: 'uppercase',
    }}>
      {level}
    </span>
  )
}

export default function FrostRiskDetection() {
  const navigate = useNavigate()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 700, color: '#1a1a1a' }}>
            Frost risk detection
          </h1>
          <p style={{ fontSize: 13.5, color: '#777', marginTop: 4 }}>
            Today's frost estimate for Ludhiana district
          </p>
        </div>
        <button
          onClick={() => navigate('/demo/dashboard')}
          style={{
            background: C.gold, color: '#fff', border: 'none',
            borderRadius: 8, padding: '10px 18px',
            fontSize: 13, fontWeight: 700, cursor: 'pointer',
          }}
        >
          Unlock live weather →
        </button>
      </div>

      {/* Top two columns */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

        {/* Left — Today's district estimate */}
        <div style={card}>
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.1, color: '#888', textTransform: 'uppercase' }}>
            Today's district estimate
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '14px 0 10px' }}>
            <div style={{ background: '#fdecea', borderRadius: 12, padding: 10, display: 'flex' }}>
              <Snowflake size={28} color="#d32f2f" strokeWidth={1.8} />
            </div>
            <div>
              <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 48, fontWeight: 700, color: '#1a1a1a', lineHeight: 1 }}>
                2°C
              </span>
            </div>
            <RiskBadge level="HIGH" large />
          </div>

          <p style={{ fontSize: 13, color: '#555', lineHeight: 1.6, marginBottom: 20 }}>
            Overnight temperatures are expected to drop to or below 2°C in Ludhiana district.
            This level of cold poses a real risk to crops in sensitive growth stages.
            Consider taking protective action before nightfall.
          </p>

          {/* Risk table */}
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f9fafb' }}>
                <th style={{ textAlign: 'left', padding: '8px 10px', fontWeight: 600, color: '#555', fontSize: 11, borderBottom: `1px solid ${C.border}` }}>
                  Risk level
                </th>
                <th style={{ textAlign: 'left', padding: '8px 10px', fontWeight: 600, color: '#555', fontSize: 11, borderBottom: `1px solid ${C.border}` }}>
                  Temperature range
                </th>
              </tr>
            </thead>
            <tbody>
              {RISK_TABLE.map(({ level, threshold, highlight }) => (
                <tr
                  key={level}
                  style={{
                    background: highlight ? '#fdecea' : 'transparent',
                    borderBottom: `1px solid ${C.border}`,
                  }}
                >
                  <td style={{ padding: '9px 10px' }}>
                    <RiskBadge level={level as 'HIGH' | 'MEDIUM' | 'LOW'} />
                    {highlight && (
                      <span style={{ marginLeft: 6, fontSize: 10, color: '#d32f2f', fontWeight: 600 }}>← today</span>
                    )}
                  </td>
                  <td style={{ padding: '9px 10px', color: '#333' }}>{threshold}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Right — Potentially affected crops */}
        <div style={card}>
          <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, fontWeight: 600, color: '#1a1a1a', marginBottom: 14 }}>
            Potentially affected crops
          </h3>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
            {['🌾 Wheat · Vegetative', '🌿 Mustard · Flowering'].map(crop => (
              <span key={crop} style={{
                background: '#fdecea',
                color: '#d32f2f',
                fontSize: 13,
                fontWeight: 500,
                padding: '6px 14px',
                borderRadius: 20,
                border: '1px solid #f5c6cb',
              }}>
                {crop}
              </span>
            ))}
          </div>

          <p style={{ fontSize: 13, color: '#555', lineHeight: 1.65, marginBottom: 16 }}>
            These are the crops you've registered in My Crops. Both the vegetative and
            flowering stages are sensitive to temperatures at or below 2°C. Cold damage
            at flowering can reduce yield significantly.
          </p>

          <div style={{ background: '#fff8e1', borderRadius: 8, padding: '12px 14px', border: '1px solid #ffe082', marginBottom: 16 }}>
            <p style={{ fontSize: 12.5, color: '#795548', lineHeight: 1.5 }}>
              ⚠️ This is a district-level estimate based on sample data. Actual field
              conditions may vary. Always verify with local observations.
            </p>
          </div>

          <a
            onClick={() => navigate('/demo/crops')}
            style={{ fontSize: 13, color: C.greenMid, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
          >
            Manage crops →
          </a>
        </div>
      </div>

      {/* Full-width — Preventive checks */}
      <div style={card}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <div style={{ background: '#e8f5e9', borderRadius: 8, padding: 8 }}>
            <Snowflake size={18} color={C.greenMid} strokeWidth={1.8} />
          </div>
          <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, fontWeight: 600, color: '#1a1a1a' }}>
            Preventive checks for tonight
          </h3>
        </div>

        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
          {[
            'Walk your fields in the late afternoon to check soil moisture — dry soil loses heat faster overnight.',
            'If your wheat or mustard is at a sensitive stage, consider light protective irrigation before dusk to retain soil warmth.',
            'Look for early signs of frost damage tomorrow morning: bleached or water-soaked leaf tips indicate cold injury.',
          ].map((text, i) => (
            <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13.5, color: '#333', lineHeight: 1.6 }}>
              <span style={{
                minWidth: 22, height: 22, borderRadius: '50%',
                background: '#e8f5e9', color: C.greenMid,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 11, fontWeight: 700, marginTop: 1,
              }}>
                {i + 1}
              </span>
              {text}
            </li>
          ))}
        </ul>

        <a
          onClick={() => navigate('/demo/advisory')}
          style={{ fontSize: 13, color: C.greenMid, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
        >
          Read crop guidance <ExternalLink size={13} />
        </a>
      </div>
    </div>
  )
}
