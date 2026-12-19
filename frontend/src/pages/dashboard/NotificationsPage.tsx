import { useState } from 'react'
import { ALERTS } from '../../data/mockData'

export default function NotificationsPage() {
  const [alerts, setAlerts] = useState(ALERTS)

  const markRead = (id: string) => setAlerts(a => a.map(x => x.id === id ? { ...x, read: true } : x))
  const markAllRead = () => setAlerts(a => a.map(x => ({ ...x, read: true })))

  const icon = { frost: '❄️', cold: '🥶', info: 'ℹ️' }
  const bg = { frost: '#FEF2F2', cold: '#EFF6FF', info: '#F0FDF4' }
  const border = { frost: '#FECACA', cold: '#BFDBFE', info: '#BBF7D0' }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ fontFamily: 'var(--f-serif)', fontSize: 22, fontWeight: 700, color: '#14532D' }}>🔔 Alerts & Notifications</h2>
        <button onClick={markAllRead} style={{ fontSize: 13, color: '#14532D', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
          Mark all read ✓
        </button>
      </div>

      <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 10, padding: '12px 16px', fontSize: 13, color: '#14532D' }}>
        📱 {alerts.filter(a => !a.read).length} unread alert{alerts.filter(a => !a.read).length !== 1 ? 's' : ''}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {alerts.map(a => (
          <div key={a.id} onClick={() => markRead(a.id)} style={{
            background: a.read ? '#fff' : bg[a.type],
            border: `1px solid ${a.read ? '#E5E7EB' : border[a.type]}`,
            borderRadius: 12, padding: '16px 18px',
            cursor: 'pointer', opacity: a.read ? 0.7 : 1,
            transition: 'opacity 0.2s',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <span style={{ fontSize: 24, flexShrink: 0 }}>{icon[a.type]}</span>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: '#1C1C1C', marginBottom: 4 }}>
                    {!a.read && <span style={{ width: 8, height: 8, background: '#DC2626', borderRadius: '50%', display: 'inline-block', marginRight: 8 }} />}
                    {a.title}
                  </div>
                  <p style={{ fontSize: 13, color: '#6B7280', lineHeight: 1.6 }}>{a.body}</p>
                </div>
              </div>
              <div style={{ fontSize: 11, color: '#9CA3AF', flexShrink: 0, fontFamily: 'var(--f-mono)' }}>{a.time}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
