import { useNavigate } from 'react-router-dom'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { Thermometer, Droplets, Wind, Snowflake, ChevronRight, Bell } from 'lucide-react'

/* ── Shared design tokens ── */
const C = {
  greenDark: '#1a3d2b',
  greenMid:  '#1a7f3c',
  gold:      '#f5a623',
  border:    '#e0e5e0',
  sage:      '#f0f4f0',
  white:     '#ffffff',
}

const card: React.CSSProperties = {
  background: C.white,
  borderRadius: 12,
  border: `1px solid ${C.border}`,
  padding: 20,
}

function RiskBadge({ level }: { level: 'HIGH' | 'MEDIUM' | 'LOW' }) {
  const map = {
    HIGH:   { bg: '#fdecea', color: '#d32f2f' },
    MEDIUM: { bg: '#fff3e0', color: '#f57c00' },
    LOW:    { bg: '#e8f5e9', color: '#2e7d32' },
  }
  const { bg, color } = map[level]
  return (
    <span style={{ background: bg, color, fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, letterSpacing: 0.5, textTransform: 'uppercase' }}>
      {level}
    </span>
  )
}

/* ── Mock data ── */
const forecastDays = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const forecastData = forecastDays.map((day, i) => ({
  day,
  High: [15, 16, 17, 18, 17, 16, 17][i],
  Low:  [2,  3,  4,  5,  4,  3,  4][i],
}))

export default function Dashboard() {
  const navigate = useNavigate()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* ── Welcome banner ── */}
      <div style={{
        background: C.greenDark,
        borderRadius: 14,
        padding: '22px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div>
          <span style={{ fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.5)', letterSpacing: 1.2, textTransform: 'uppercase' }}>
            Your winter field briefing
          </span>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, color: '#fff', margin: '4px 0 6px', fontWeight: 700 }}>
            Welcome, Harpreet
          </h2>
          <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.65)', display: 'flex', alignItems: 'center', gap: 4 }}>
            📍 Sahnewal · Ludhiana · Punjab
          </span>
        </div>
        <button
          onClick={() => navigate('/demo/weather')}
          style={{
            background: C.gold, color: '#fff', border: 'none',
            borderRadius: 8, padding: '10px 18px',
            fontSize: 13, fontWeight: 700, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 6,
            whiteSpace: 'nowrap',
          }}
        >
          Unlock live weather →
        </button>
      </div>

      {/* Sample data label */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1, color: '#888', textTransform: 'uppercase' }}>
          Illustrative sample data
        </span>
        <div style={{ flex: 1, height: 1, background: C.border }} />
      </div>

      {/* ── 4 Stat cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
        {[
          {
            Icon: Thermometer, label: 'Temperature', value: '12°C',
            sub: 'Cloudy with fog', iconBg: '#e8f5e9', iconColor: C.greenMid,
          },
          {
            Icon: Droplets, label: 'Humidity', value: '74%',
            sub: 'High moisture', iconBg: '#e3f2fd', iconColor: '#1565c0',
          },
          {
            Icon: Wind, label: 'Wind speed', value: '8 km/h',
            sub: 'Light breeze', iconBg: '#f3f4f6', iconColor: '#6b7280',
          },
          {
            Icon: Snowflake, label: 'Frost risk', value: 'HIGH',
            sub: '2°C daily low', iconBg: '#fdecea', iconColor: '#d32f2f',
            isRisk: true,
          },
        ].map(({ Icon, label, value, sub, iconBg, iconColor, isRisk }) => (
          <div key={label} style={card}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontSize: 12, color: '#777', fontWeight: 500 }}>{label}</span>
              <div style={{ background: iconBg, borderRadius: 8, padding: 7, display: 'flex' }}>
                <Icon size={16} color={iconColor} strokeWidth={1.8} />
              </div>
            </div>
            {isRisk ? (
              <div>
                <RiskBadge level="HIGH" />
                <p style={{ fontSize: 11.5, color: '#888', marginTop: 6 }}>{sub}</p>
              </div>
            ) : (
              <div>
                <div style={{ fontSize: 26, fontWeight: 700, color: '#1a1a1a', fontFamily: "'Playfair Display', serif" }}>
                  {value}
                </div>
                <p style={{ fontSize: 11.5, color: '#888', marginTop: 2 }}>{sub}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* ── Bottom two columns ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

        {/* Weekly forecast chart */}
        <div style={card}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, fontWeight: 600, color: '#1a1a1a' }}>
                Weekly forecast
              </h3>
              <p style={{ fontSize: 11.5, color: '#888', marginTop: 2 }}>Sat → Fri temperature range</p>
            </div>
            <span style={{ fontSize: 9, fontWeight: 700, background: '#fff3e0', color: '#f57c00', borderRadius: 4, padding: '2px 6px', letterSpacing: 0.5 }}>
              SAMPLE
            </span>
          </div>

          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={forecastData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#888' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#888' }} axisLine={false} tickLine={false} domain={[0, 22]} />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: '1px solid #e0e5e0', fontSize: 12 }}
                formatter={(v, name) => [`${v as number}°C`, name as string]}
              />
              <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
              <Line type="monotone" dataKey="High" stroke={C.greenDark} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              <Line type="monotone" dataKey="Low" stroke="#2196f3" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>

          <a
            onClick={() => navigate('/demo/weather')}
            style={{ fontSize: 12.5, color: C.greenMid, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, marginTop: 10 }}
          >
            View forecast values <ChevronRight size={13} />
          </a>
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* Recommended actions */}
          <div style={card}>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 15, fontWeight: 600, color: '#1a1a1a', marginBottom: 12 }}>
              Recommended actions
            </h3>
            {[
              { icon: '🌡️', title: 'Review the lowest temperatures', link: 'Check the forecast →', to: '/demo/risk' },
              { icon: '💧', title: 'Check before irrigating',          link: 'Read the advisory →', to: '/demo/advisory' },
            ].map(({ icon, title, link, to }) => (
              <div key={title} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: `1px solid ${C.border}` }}>
                <span style={{ fontSize: 20 }}>{icon}</span>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 13, fontWeight: 500, color: '#1a1a1a' }}>{title}</p>
                </div>
                <a
                  onClick={() => navigate(to)}
                  style={{ fontSize: 12, color: C.greenMid, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}
                >
                  {link}
                </a>
              </div>
            ))}
          </div>

          {/* My crops */}
          <div style={card}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 15, fontWeight: 600, color: '#1a1a1a' }}>
                My crops
              </h3>
              <a
                onClick={() => navigate('/demo/crops')}
                style={{ fontSize: 12, color: C.greenMid, fontWeight: 600, cursor: 'pointer' }}
              >
                Manage crops →
              </a>
            </div>
            {[
              { name: 'Wheat',   stage: 'Vegetative', risk: 'HIGH'   as const },
              { name: 'Mustard', stage: 'Flowering',  risk: 'HIGH'   as const },
            ].map(({ name, stage, risk }) => (
              <div key={name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 0', borderBottom: `1px solid ${C.border}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 18 }}>🌱</span>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 600, color: '#1a1a1a' }}>{name}</p>
                    <p style={{ fontSize: 11, color: '#888' }}>{stage}</p>
                  </div>
                </div>
                <RiskBadge level={risk} />
              </div>
            ))}
          </div>

          {/* Recent notifications */}
          <div style={card}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 15, fontWeight: 600, color: '#1a1a1a' }}>
                Recent notifications
              </h3>
              <a
                onClick={() => navigate('/demo/notifications')}
                style={{ fontSize: 12, color: C.greenMid, fontWeight: 600, cursor: 'pointer' }}
              >
                View all →
              </a>
            </div>
            {[
              { title: 'Sample · High frost potential', time: '2 hrs ago', icon: '🔔' },
              { title: 'Sample · Cold spell watch',     time: '8 hrs ago', icon: '🔔' },
              { title: 'Crop-care reminder',            time: 'Yesterday', icon: '🔔' },
            ].map(({ title, time, icon }) => (
              <div key={title} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0', borderBottom: `1px solid ${C.border}` }}>
                <span style={{ fontSize: 16 }}>{icon}</span>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 12.5, fontWeight: 500, color: '#1a1a1a' }}>{title}</p>
                  <p style={{ fontSize: 11, color: '#aaa' }}>{time}</p>
                </div>
                <Bell size={13} color="#aaa" strokeWidth={1.5} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
