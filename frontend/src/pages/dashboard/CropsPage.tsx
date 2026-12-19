import { useState } from 'react'
import RiskBadge from '../../components/RiskBadge'
import { MY_CROPS, ALL_CROPS, CURRENT_WEATHER } from '../../data/mockData'

export default function CropsPage() {
  const [myList, setMyList] = useState(MY_CROPS.map(c => c.id))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <h2 style={{ fontFamily: 'var(--f-serif)', fontSize: 22, fontWeight: 700, color: '#14532D' }}>🌾 My Crops</h2>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 16 }}>
        {MY_CROPS.filter(c => myList.includes(c.id)).map(crop => {
          const risk = CURRENT_WEATHER.temp <= crop.threshold ? 'HIGH' : CURRENT_WEATHER.temp <= crop.threshold + 3 ? 'MEDIUM' : 'LOW'
          return (
            <div key={crop.id} style={{ background: '#fff', borderRadius: 14, border: '1px solid #E5E7EB', overflow: 'hidden' }}>
              <div style={{ background: 'linear-gradient(135deg,#14532D,#166534)', padding: '20px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 42 }}>{crop.emoji}</span>
                <RiskBadge level={risk} />
              </div>
              <div style={{ padding: '16px 18px' }}>
                <h3 style={{ fontFamily: 'var(--f-serif)', fontSize: 18, fontWeight: 600, color: '#14532D', marginBottom: 4 }}>{crop.name}</h3>
                <p style={{ fontSize: 12, color: '#6B7280' }}>{crop.nameHi} · {crop.namePa}</p>
                <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {[['Growth stage', crop.stage], ['Sowing date', crop.sowDate], ['Frost threshold', `${crop.threshold}°C`], ['Tonight low', `${CURRENT_WEATHER.temp}°C`]].map(([k, v]) => (
                    <div key={k as string} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span style={{ color: '#6B7280' }}>{k}</span>
                      <span style={{ fontWeight: 600, color: '#1C1C1C' }}>{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div style={{ background: '#fff', borderRadius: 14, padding: 20, border: '1px solid #E5E7EB' }}>
        <h3 style={{ fontFamily: 'var(--f-serif)', fontSize: 16, fontWeight: 600, marginBottom: 16, color: '#14532D' }}>+ Add a Crop</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))', gap: 10 }}>
          {ALL_CROPS.map(crop => {
            const added = myList.includes(crop.id)
            return (
              <button key={crop.id} onClick={() => setMyList(l => added ? l.filter(x => x !== crop.id) : [...l, crop.id])} style={{
                background: added ? '#D1FAE5' : '#F9FAFB',
                border: `1.5px solid ${added ? '#14532D' : '#E5E7EB'}`,
                borderRadius: 10, padding: '12px 10px', cursor: 'pointer',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
              }}>
                <span style={{ fontSize: 28 }}>{crop.emoji}</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: added ? '#14532D' : '#374151' }}>{crop.name}</span>
                <span style={{ fontSize: 10, color: '#9CA3AF' }}>{crop.nameHi}</span>
                {added && <span style={{ fontSize: 10, color: '#14532D', fontWeight: 700 }}>✓ Added</span>}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
