import { HOURLY, FORECAST_7DAY } from '../../data/mockData'

export default function ReportsPage() {
  const maxTemp = Math.max(...HOURLY.map(h => h.temp))
  const minTemp = Math.min(...HOURLY.map(h => h.temp))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <h2 style={{ fontFamily: 'var(--f-serif)', fontSize: 22, fontWeight: 700, color: '#14532D' }}>📊 Reports & Analytics</h2>
        <span style={{ fontSize: 11, background: '#FEF9C3', color: '#713F12', padding: '4px 10px', borderRadius: 20, fontFamily: 'var(--f-mono)' }}>SAMPLE DATA</span>
      </div>

      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 14 }}>
        {[
          { label: "Tonight's min", value: `${minTemp}°C`, icon: '🌡️', note: 'At 4 AM' },
          { label: "Tonight's max", value: `${maxTemp}°C`, icon: '☀️', note: 'At 6 PM' },
          { label: 'Hours < 2°C', value: `${HOURLY.filter(h => h.temp < 2).length} hrs`, icon: '❄️', note: 'Frost threshold' },
          { label: 'Avg humidity', value: `${Math.round(HOURLY.reduce((s, h) => s + h.humidity, 0) / HOURLY.length)}%`, icon: '💧', note: 'Tonight' },
        ].map(({ label, value, icon, note }) => (
          <div key={label} style={{ background: '#fff', borderRadius: 12, padding: '18px 16px', border: '1px solid #E5E7EB', textAlign: 'center' }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>{icon}</div>
            <div style={{ fontFamily: 'var(--f-serif)', fontSize: 22, fontWeight: 700, color: '#14532D' }}>{value}</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>{label}</div>
            <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>{note}</div>
          </div>
        ))}
      </div>

      {/* Bar chart */}
      <div style={{ background: '#fff', borderRadius: 14, padding: 20, border: '1px solid #E5E7EB' }}>
        <h3 style={{ fontFamily: 'var(--f-serif)', fontSize: 16, fontWeight: 600, marginBottom: 20, color: '#14532D' }}>🌡️ Tonight's Temperature Profile</h3>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 160, overflowX: 'auto', paddingBottom: 24, position: 'relative' }}>
          {/* Threshold line */}
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 24 + ((2 - minTemp) / (maxTemp - minTemp)) * 136, borderTop: '2px dashed #EAB308', zIndex: 1 }} />
          {HOURLY.map(h => {
            const pct = ((h.temp - minTemp) / (maxTemp - minTemp)) * 100
            const isCold = h.temp <= 2
            return (
              <div key={h.time} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: '0 0 50px', gap: 4 }}>
                <div style={{ fontSize: 10, color: '#374151', fontWeight: 600 }}>{h.temp}°</div>
                <div style={{ width: 36, height: `${Math.max(8, pct * 1.2)}px`, background: isCold ? '#FCA5A5' : '#86EFAC', borderRadius: '4px 4px 0 0', border: `1px solid ${isCold ? '#EF4444' : '#22C55E'}` }} />
                <div style={{ fontSize: 9, color: '#9CA3AF', textAlign: 'center', lineHeight: 1.2 }}>{h.time}</div>
              </div>
            )
          })}
        </div>
        <p style={{ fontSize: 11, color: '#9CA3AF', fontFamily: 'var(--f-mono)' }}>Red bars = below 2°C frost threshold · Dashed line = 2°C · SAMPLE DATA</p>
      </div>

      {/* Weekly table */}
      <div style={{ background: '#fff', borderRadius: 14, padding: 20, border: '1px solid #E5E7EB' }}>
        <h3 style={{ fontFamily: 'var(--f-serif)', fontSize: 16, fontWeight: 600, marginBottom: 16, color: '#14532D' }}>📅 7-Day Summary Table</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F3F4F6' }}>
                {['Day', 'Date', 'High', 'Low', 'Condition', 'Frost Risk'].map(h => (
                  <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, color: '#374151', borderBottom: '1px solid #E5E7EB' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FORECAST_7DAY.map((d, i) => {
                const risk = d.low <= 0 ? 'HIGH' : d.low <= 3 ? 'MEDIUM' : 'LOW'
                const riskColor = risk === 'HIGH' ? '#FEE2E2' : risk === 'MEDIUM' ? '#FEF3C7' : '#D1FAE5'
                const riskText = risk === 'HIGH' ? '#DC2626' : risk === 'MEDIUM' ? '#D97706' : '#059669'
                return (
                  <tr key={d.day} style={{ background: i % 2 === 0 ? '#fff' : '#F9FAFB' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: '#14532D' }}>{d.day}</td>
                    <td style={{ padding: '10px 14px', color: '#6B7280' }}>{d.date}</td>
                    <td style={{ padding: '10px 14px' }}>{d.high}°C</td>
                    <td style={{ padding: '10px 14px', color: d.low <= 2 ? '#DC2626' : '#1C1C1C', fontWeight: d.low <= 2 ? 700 : 400 }}>{d.low}°C</td>
                    <td style={{ padding: '10px 14px', color: '#6B7280' }}>{d.icon} {d.condition}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ background: riskColor, color: riskText, fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 10 }}>{risk}</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: 11, color: '#9CA3AF', marginTop: 10, fontFamily: 'var(--f-mono)' }}>SAMPLE DATA — for illustration only</p>
      </div>
    </div>
  )
}
