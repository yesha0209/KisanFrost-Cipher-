import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import DemoBanner from '../components/DemoBanner'
import { DEMO_USER } from '../data/mockData'

const NAV = [
  { to: '/dashboard/home',          icon: '🏠', label: 'Dashboard' },
  { to: '/dashboard/weather',       icon: '🌤️', label: 'Weather' },
  { to: '/dashboard/crops',         icon: '🌾', label: 'My Crops' },
  { to: '/dashboard/advisory',      icon: '📋', label: 'Advisory' },
  { to: '/dashboard/assistant',     icon: '💬', label: 'AI Assistant' },
  { to: '/dashboard/reports',       icon: '📊', label: 'Reports' },
  { to: '/dashboard/notifications', icon: '🔔', label: 'Alerts' },
]

export default function DashboardLayout() {
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: '#F3F4F6' }}>
      <DemoBanner />

      {/* Top bar */}
      <header style={{
        background: '#14532D', color: '#fff',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 20px', height: 56, flexShrink: 0,
        boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={() => setSidebarOpen(o => !o)} style={{
            background: 'none', border: 'none', color: '#fff', fontSize: 20, padding: 4,
            display: 'flex', alignItems: 'center',
          }}>☰</button>
          <span style={{ fontFamily: 'var(--f-serif)', fontSize: 18, fontWeight: 700 }}>❄ KisanFrost</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 13, opacity: 0.85 }}>📍 {DEMO_USER.location}</span>
          <div style={{
            width: 34, height: 34, borderRadius: '50%',
            background: '#EAB308', color: '#14532D',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, fontSize: 14,
          }}>
            {DEMO_USER.name[0]}
          </div>
          <button onClick={() => navigate('/')} style={{
            background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)',
            color: '#fff', borderRadius: 6, padding: '5px 12px', fontSize: 12, cursor: 'pointer',
          }}>Logout</button>
        </div>
      </header>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Sidebar */}
        <aside style={{
          width: sidebarOpen ? 220 : 64,
          background: '#fff',
          borderRight: '1px solid #E5E7EB',
          display: 'flex', flexDirection: 'column',
          transition: 'width 0.25s ease',
          overflow: 'hidden', flexShrink: 0,
        }}>
          {/* User info */}
          {sidebarOpen && (
            <div style={{ padding: '16px 14px 12px', borderBottom: '1px solid #F3F4F6' }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#14532D' }}>{DEMO_USER.name}</div>
              <div style={{ fontSize: 11, color: '#6B7280', marginTop: 2 }}>{DEMO_USER.location}</div>
            </div>
          )}

          <nav style={{ flex: 1, padding: '8px 0' }}>
            {NAV.map(({ to, icon, label }) => (
              <NavLink key={to} to={to} style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '10px 14px', fontSize: 13.5, fontWeight: 500,
                color: isActive ? '#14532D' : '#374151',
                background: isActive ? '#F0FDF4' : 'transparent',
                borderLeft: isActive ? '3px solid #14532D' : '3px solid transparent',
                transition: 'all 0.15s', textDecoration: 'none',
                whiteSpace: 'nowrap',
              })}>
                <span style={{ fontSize: 18, flexShrink: 0 }}>{icon}</span>
                {sidebarOpen && <span>{label}</span>}
              </NavLink>
            ))}
          </nav>
        </aside>

        {/* Main content */}
        <main style={{ flex: 1, overflow: 'auto', padding: 20 }}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
