import { useNavigate } from 'react-router-dom'
import RiskBadge from '../../components/RiskBadge'
import { CURRENT_WEATHER, FORECAST_7DAY, ADVISORIES, ALERTS, DEMO_USER, MY_CROPS } from '../../data/mockData'

export default function Dashboard() {
  const navigate = useNavigate()
  const urgent = ADVISORIES.filter(a => a.urgent)
  const unread = ALERTS.filter(a => !a.read)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Welcome */}
      <div style={{ background: 'linear-gradient(135deg,#14532D,#166534)', borderRadius: 16, padding: '24px 28px', color: '#fff' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <p style={{ fontSize: 13, opacity: 0.75, marginBottom: 4 }}>Good evening,</p>
            <h1 style={{ fontFamily: 'var(--f-serif)', fontSize: 26, fontWeight: 700 }}>👋 {DEMO_USER.name}</h1>
            <p style={{ fontSize: 13, opacity: 0.75, marginTop: 4 }}>📍 {DEMO_USER.location}</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontFamily: 'var(--f-serif)', fontSize: 48, fontWeight: 700, lineHeight: 1 }}>{CURRENT_WEATHER.temp}°C</div>
            <div style={{ fontSize: 12, opacity: 0.7 }}>Updated {CURRENT_WEATHER.updatedAt}</div>
          </div>
        </div>
        <div style={{ marginTop: 16, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <RiskBadge level={CURRENT_WEATHER.frostRisk} size="lg" />
          <span style={{ background: 'rgba(255,255,255,0.15)', color: '#fff', fontSize: 13, padding: '5px 12px', borderRadius: 20 }}>
            💧 {CURRENT_WEATHER.humidity}% humidity
          </span>
          <span style={{ background: 'rgba(255,255,255,0.15)', color: '#fff', fontSize: 13, padding: '5px 12px', borderRadius: 20 }}>
            💨 {CURRENT_WEATHER.wind} km/h wind
          </span>
        </div>
      </div>

      {/* Quick stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 14 }}>
        {[
          { icon: '🌡️', label: "Tonight's low", value: '1.2°C', sub: 'Coldest at 4 AM', color: '#FEE2E2' },
          { icon: '⏱️', label: 'Hours at risk', value: '6 hrs', sub: 'Below 2°C threshold', color: '#FEF3C7' },
          { icon: '🌾', label: 'Crops tracked', value: MY_CROPS.length.toString(), sub: 'Active this season', color: '#D1FAE5' },
          { icon: '🔔', label: 'Unread alerts', value: unread.length.toString(), sub: 'Requires attention', color: '#DBEAFE' },
        ].map(({ icon, label, value, sub, color }) => (
          <div key={label} style={{ background: '#fff', borderRadius: 12, padding: '18px 16px', border: '1px solid #E5E7EB', borderTop: `4px solid ${color}` }}>
            <div style={{ fontSize: 24, marginBottom: 8 }}>{icon}</div>
            <div style={{ fontFamily: 'var(--f-serif)', fontSize: 24, fontWeight: 700, color: '#14532D' }}>{value}</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginTop: 2 }}>{label}</div>
            <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>{sub}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* 7-day forecast */}
        <div style={{ background: '#fff', borderRadius: 14, padding: 20, border: '1px solid #E5E7EB' }}>
          <h3 style={{ fontFamily: 'var(--f-serif)', fontSize: 16, fontWeight: 600, marginBottom: 16, color: '#14532D' }}>📅 7-Day Forecast</h3>
          {FORECAST_7DAY.map(day => (
            <div key={day.day} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #F3F4F6' }}>
              <span style={{ width: 48, fontSize: 13, fontWeight: 600, color: '#374151' }}>{day.day}</span>
              <span style={{ fontSize: 20 }}>{day.icon}</span>
              <span style={{ fontSize: 12, color: '#6B7280', flex: 1, marginLeft: 10 }}>{day.condition}</span>
              <span style={{ fontSize: 13, color: '#374151' }}>{day.low}° / {day.high}°</span>
            </div>
          ))}
        </div>

        {/* Urgent advisories */}
        <div style={{ background: '#fff', borderRadius: 14, padding: 20, border: '1px solid #E5E7EB' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontFamily: 'var(--f-serif)', fontSize: 16, fontWeight: 600, color: '#14532D' }}>📋 Tonight's Actions</h3>
            <button onClick={() => navigate('/dashboard/advisory')} style={{ fontSize: 12, color: '#14532D', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>View all →</button>
          </div>
          {urgent.map(a => (
            <div key={a.id} style={{ background: a.urgent ? '#FFF7ED' : '#F9FAFB', border: `1px solid ${a.urgent ? '#FED7AA' : '#E5E7EB'}`, borderRadius: 10, padding: '12px 14px', marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#1C1C1C' }}>{a.title}</span>
                {a.urgent && <span style={{ fontSize: 10, background: '#FEE2E2', color: '#DC2626', padding: '2px 7px', borderRadius: 10, fontWeight: 700, flexShrink: 0, marginLeft: 8 }}>URGENT</span>}
              </div>
              <p style={{ fontSize: 12, color: '#6B7280', lineHeight: 1.5 }}>{a.body.slice(0, 90)}…</p>
              <p style={{ fontSize: 10, color: '#9CA3AF', marginTop: 6 }}>🌾 {a.crop} · {a.source}</p>
            </div>
          ))}
        </div>
      </div>

      {/* My crops */}
      <div style={{ background: '#fff', borderRadius: 14, padding: 20, border: '1px solid #E5E7EB' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ fontFamily: 'var(--f-serif)', fontSize: 16, fontWeight: 600, color: '#14532D' }}>🌾 My Crops Tonight</h3>
          <button onClick={() => navigate('/dashboard/crops')} style={{ fontSize: 12, color: '#14532D', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>Manage →</button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 14 }}>
          {MY_CROPS.map(crop => {
            const risk = CURRENT_WEATHER.temp <= crop.threshold ? 'HIGH' : CURRENT_WEATHER.temp <= crop.threshold + 3 ? 'MEDIUM' : 'LOW'
            return (
              <div key={crop.id} style={{ background: '#F9FAFB', borderRadius: 10, padding: '14px 16px', border: '1px solid #E5E7EB' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <div style={{ fontSize: 28 }}>{crop.emoji}</div>
                  <RiskBadge level={risk} size="sm" />
                </div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#14532D' }}>{crop.name}</div>
                <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>Stage: {crop.stage}</div>
                <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 4 }}>Threshold: {crop.threshold}°C · Sown: {crop.sowDate}</div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
