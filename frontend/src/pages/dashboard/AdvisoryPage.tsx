import { useState } from 'react'
import { ADVISORIES } from '../../data/mockData'

export default function AdvisoryPage() {
  const [filter, setFilter] = useState<'all' | 'urgent'>('all')
  const list = filter === 'urgent' ? ADVISORIES.filter(a => a.urgent) : ADVISORIES

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <h2 style={{ fontFamily: 'var(--f-serif)', fontSize: 22, fontWeight: 700, color: '#14532D' }}>📋 Crop Advisory</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          {(['all', 'urgent'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              background: filter === f ? '#14532D' : '#fff', color: filter === f ? '#fff' : '#374151',
              border: '1px solid #E5E7EB', borderRadius: 7, padding: '6px 14px', fontSize: 13, cursor: 'pointer', fontWeight: 500,
            }}>
              {f === 'all' ? 'All' : '🚨 Urgent only'}
            </button>
          ))}
        </div>
      </div>

      <div style={{ background: '#FFF7ED', border: '1px solid #FED7AA', borderRadius: 12, padding: '14px 18px', fontSize: 13, color: '#92400E' }}>
        ⚠️ All advice is from verified agricultural advisories (ICAR, PAU Ludhiana, CAZRI). This is not a replacement for your local agriculture extension officer.
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {list.map(a => (
          <div key={a.id} style={{ background: '#fff', borderRadius: 14, border: `1px solid ${a.urgent ? '#FED7AA' : '#E5E7EB'}`, overflow: 'hidden' }}>
            <div style={{ background: a.urgent ? '#FFF7ED' : '#F9FAFB', padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 20 }}>{a.crop === 'Potato' ? '🥔' : a.crop === 'Wheat' ? '🌾' : '🌻'}</span>
                <span style={{ fontSize: 15, fontWeight: 600, color: '#1C1C1C' }}>{a.title}</span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <span style={{ fontSize: 11, background: '#DBEAFE', color: '#1D4ED8', padding: '3px 8px', borderRadius: 10, fontWeight: 600 }}>{a.crop}</span>
                {a.urgent && <span style={{ fontSize: 11, background: '#FEE2E2', color: '#DC2626', padding: '3px 8px', borderRadius: 10, fontWeight: 700 }}>URGENT</span>}
              </div>
            </div>
            <div style={{ padding: '16px 18px' }}>
              <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.7, marginBottom: 12 }}>{a.body}</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#6B7280' }}>
                <span>📚 Source:</span>
                <span style={{ fontStyle: 'italic' }}>{a.source}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
