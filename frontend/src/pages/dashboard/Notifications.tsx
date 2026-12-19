import { useState } from 'react'
import { Bell, ChevronRight } from 'lucide-react'

const C = { greenDark: '#1a3d2b', greenMid: '#1a7f3c', border: '#e0e5e0', white: '#ffffff' }

interface Notification {
  id: number
  title: string
  description: string
  time: string
  read: boolean
  type: 'frost' | 'cold' | 'crop'
}

const INITIAL_NOTIFICATIONS: Notification[] = [
  {
    id: 1,
    title: 'Sample · High frost potential',
    description: 'Overnight temperatures in Ludhiana district are forecast to drop to around 2°C. Your Wheat and Mustard crops may be at risk. Consider taking protective action before dusk.',
    time: '2 hours ago',
    read: false,
    type: 'frost',
  },
  {
    id: 2,
    title: 'Sample · Cold spell watch',
    description: 'A cold spell is expected to continue over the next three days. Temperatures will remain below 5°C overnight. Monitor your Mustard crop especially during its flowering stage.',
    time: '8 hours ago',
    read: false,
    type: 'cold',
  },
  {
    id: 3,
    title: 'Crop-care reminder',
    description: 'It\'s a good time to check soil moisture levels for your Wheat crop. Adequate moisture helps the soil retain heat overnight and reduces frost injury risk.',
    time: 'Yesterday',
    read: false,
    type: 'crop',
  },
]

type TabFilter = 'all' | 'unread'

export default function Notifications() {
  const [notifications, setNotifications] = useState<Notification[]>(INITIAL_NOTIFICATIONS)
  const [tab, setTab] = useState<TabFilter>('all')

  function markRead(id: number) {
    setNotifications(n => n.map(x => x.id === id ? { ...x, read: true } : x))
  }

  function markAllRead() {
    setNotifications(n => n.map(x => ({ ...x, read: true })))
  }

  const unreadCount = notifications.filter(n => !n.read).length
  const displayed = tab === 'unread' ? notifications.filter(n => !n.read) : notifications

  const typeIcons: Record<Notification['type'], string> = {
    frost: '❄️',
    cold:  '🌬️',
    crop:  '🌱',
  }

  const typeBg: Record<Notification['type'], string> = {
    frost: '#fdecea',
    cold:  '#e3f2fd',
    crop:  '#e8f5e9',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 700, color: '#1a1a1a' }}>
            Notifications
          </h1>
          <p style={{ fontSize: 13.5, color: '#777', marginTop: 4 }}>
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}` : 'All caught up'}
          </p>
        </div>
        <button
          onClick={markAllRead}
          disabled={unreadCount === 0}
          style={{
            background: 'none',
            border: `1px solid ${C.border}`,
            borderRadius: 8, padding: '9px 16px',
            fontSize: 13, fontWeight: 600,
            color: unreadCount > 0 ? C.greenDark : '#aaa',
            cursor: unreadCount > 0 ? 'pointer' : 'default',
          }}
        >
          Mark all as read
        </button>
      </div>

      {/* Tab filters */}
      <div style={{ display: 'flex', gap: 0, borderBottom: `1px solid ${C.border}` }}>
        {(['all', 'unread'] as TabFilter[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: '10px 18px',
              border: 'none',
              background: 'none',
              fontSize: 13.5,
              fontWeight: tab === t ? 600 : 400,
              color: tab === t ? C.greenDark : '#888',
              borderBottom: tab === t ? `2px solid ${C.greenDark}` : '2px solid transparent',
              cursor: 'pointer',
              marginBottom: -1,
            }}
          >
            {t === 'all' ? 'All notifications' : `Unread (${unreadCount})`}
          </button>
        ))}
      </div>

      {/* Notification list */}
      {displayed.length === 0 ? (
        <div style={{
          background: C.white, borderRadius: 12, border: `1px solid ${C.border}`,
          padding: 48, textAlign: 'center',
        }}>
          <Bell size={28} color="#ccc" strokeWidth={1.5} style={{ margin: '0 auto 10px' }} />
          <p style={{ fontSize: 14, color: '#aaa' }}>No notifications in this view</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {displayed.map(notif => (
            <div
              key={notif.id}
              style={{
                background: notif.read ? '#fafafa' : C.white,
                borderRadius: 12,
                border: `1px solid ${notif.read ? C.border : '#c8dfc8'}`,
                padding: 20,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                {/* Left content */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: 1 }}>
                  <div style={{
                    background: typeBg[notif.type],
                    borderRadius: 10, padding: 9,
                    fontSize: 18, flexShrink: 0, lineHeight: 1,
                  }}>
                    {typeIcons[notif.type]}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 15, fontWeight: 600, color: '#1a1a1a' }}>
                        {notif.title}
                      </h3>
                      {!notif.read && (
                        <span style={{
                          width: 8, height: 8, borderRadius: '50%',
                          background: C.greenMid, flexShrink: 0,
                          display: 'inline-block',
                        }} />
                      )}
                    </div>
                    <p style={{ fontSize: 13.5, color: '#555', lineHeight: 1.6, marginBottom: 10 }}>
                      {notif.description}
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <span style={{ fontSize: 11.5, color: '#aaa' }}>{notif.time}</span>
                      <a style={{ fontSize: 12.5, color: C.greenMid, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3 }}>
                        View details <ChevronRight size={12} />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Mark as read */}
                {!notif.read && (
                  <button
                    onClick={() => markRead(notif.id)}
                    style={{
                      flexShrink: 0,
                      background: 'none',
                      border: `1px solid ${C.border}`,
                      borderRadius: 7, padding: '5px 12px',
                      fontSize: 12, color: '#666', cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Mark as read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
