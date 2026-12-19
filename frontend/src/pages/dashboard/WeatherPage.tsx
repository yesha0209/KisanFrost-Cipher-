import RiskBadge from '../../components/RiskBadge'
import { CURRENT_WEATHER, HOURLY, FORECAST_7DAY } from '../../data/mockData'

export default function WeatherPage() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <h2 style={{ fontFamily: 'var(--f-serif)', fontSize: 22, fontWeight: 700, color: '#14532D' }}>🌤️ Weather Monitoring</h2>

      {/* Current conditions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 14 }}>
        {[
          { icon: '🌡️', label: 'Temperature', value: `${CURRENT_WEATHER.temp}°C`, sub: `Feels like ${CURRENT_WEATHER.feelsLike}°C` },
          { icon: '💧', label: 'Humidity', value: `${CURRENT_WEATHER.humidity}%`, sub: 'Relative humidity' },
          { icon: '💨', label: 'Wind Speed', value: `${CURRENT_WEATHER.wind} km/h`, sub: 'Surface wind' },
          { icon: '🌙', label: 'Condition', value: 'Clear', sub: CURRENT_WEATHER.condition },
        ].map(({ icon, label, value, sub }) => (
          <div key={label} style={{ background: '#fff', borderRadius: 12, padding: '20px 16px', border: '1px solid #E5E7EB', textAlign: 'center' }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>{icon}</div>
            <div style={{ fontFamily: 'var(--f-serif)', fontSize: 22, fontWeight: 700, color: '#14532D' }}>{value}</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginTop: 2 }}>{label}</div>
            <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>{sub}</div>
          </div>
        ))}
      </div>

      {/* Frost risk card */}
      <div style={{ background: '#FFF1F2', border: '1px solid #FECDD3', borderRadius: 14, padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 4 }}>Tonight's frost risk assessment</div>
          <div style={{ fontFamily: 'var(--f-serif)', fontSize: 20, fontWeight: 700, color: '#1C1C1C', marginBottom: 8 }}>
            Tonight's low: <span style={{ color: '#DC2626' }}>1.2°C</span> — below threshold for potato (2°C)
          </div>
          <RiskBadge level="HIGH" size="lg" />
        </div>
        <div style={{ fontSize: 13, color: '#6B7280', maxWidth: 280 }}>
          💡 Irrigate before 8 PM and cover potato plants with straw or dry leaves to protect from frost injury.
        </div>
      </div>

      {/* Hourly forecast */}
      <div style={{ background: '#fff', borderRadius: 14, padding: 20, border: '1px solid #E5E7EB' }}>
        <h3 style={{ fontFamily: 'var(--f-serif)', fontSize: 16, fontWeight: 600, marginBottom: 16, color: '#14532D' }}>🕐 Hourly Temperature (Tonight → Morning)</h3>
        <div style={{ display: 'flex', overflowX: 'auto', gap: 10, paddingBottom: 8 }}>
          {HOURLY.map(h => {
            const isCold = h.temp <= 2
            return (
              <div key={h.time} style={{ flexShrink: 0, textAlign: 'center', background: isCold ? '#FEE2E2' : '#F0FDF4', borderRadius: 10, padding: '10px 12px', minWidth: 70, border: `1px solid ${isCold ? '#FECACA' : '#BBF7D0'}` }}>
                <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 6 }}>{h.time}</div>
                <div style={{ fontFamily: 'var(--f-serif)', fontSize: 18, fontWeight: 700, color: isCold ? '#DC2626' : '#14532D' }}>{h.temp}°</div>
                <div style={{ fontSize: 10, color: '#9CA3AF', marginTop: 4 }}>💧{h.humidity}%</div>
              </div>
            )
          })}
        </div>
        <p style={{ fontSize: 11, color: '#9CA3AF', marginTop: 10, fontFamily: 'var(--f-mono)' }}>Red = below 2°C frost threshold · SAMPLE DATA</p>
      </div>

      {/* 7-day forecast */}
      <div style={{ background: '#fff', borderRadius: 14, padding: 20, border: '1px solid #E5E7EB' }}>
        <h3 style={{ fontFamily: 'var(--f-serif)', fontSize: 16, fontWeight: 600, marginBottom: 16, color: '#14532D' }}>📅 7-Day Outlook</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(120px,1fr))', gap: 12 }}>
          {FORECAST_7DAY.map(d => (
            <div key={d.day} style={{ background: '#F9FAFB', borderRadius: 10, padding: '14px 12px', textAlign: 'center', border: '1px solid #E5E7EB' }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#374151' }}>{d.day}</div>
              <div style={{ fontSize: 11, color: '#9CA3AF', marginBottom: 8 }}>{d.date}</div>
              <div style={{ fontSize: 28, marginBottom: 6 }}>{d.icon}</div>
              <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 6 }}>{d.condition}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#14532D' }}>{d.low}° / {d.high}°</div>
            </div>
          ))}
        </div>
        <p style={{ fontSize: 11, color: '#9CA3AF', marginTop: 10, fontFamily: 'var(--f-mono)' }}>SAMPLE DATA — for illustration only</p>
      </div>
    </div>
  )
}
