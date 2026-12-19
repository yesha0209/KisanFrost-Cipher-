import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  CloudSun,
  Snowflake,
  Wheat,
  BookOpen,
  MessageSquare,
  BarChart2,
  Bell,
  User,
  Settings,
  LogOut,
  MapPin,
} from 'lucide-react'

const NAV_ITEMS = [
  { to: '/demo/dashboard',      label: 'Dashboard',              Icon: LayoutDashboard },
  { to: '/demo/weather',        label: 'Weather Monitoring',     Icon: CloudSun },
  { to: '/demo/risk',           label: 'Frost Risk Detection',   Icon: Snowflake },
  { to: '/demo/crops',          label: 'My Crops',               Icon: Wheat },
  { to: '/demo/advisory',       label: 'Crop Advisory',          Icon: BookOpen },
  { to: '/demo/assistant',      label: 'AI Farming Assistant',   Icon: MessageSquare },
  { to: '/demo/reports',        label: 'Reports & Analytics',    Icon: BarChart2 },
  { to: '/demo/notifications',  label: 'Notifications',          Icon: Bell, badge: 3 },
  { to: '/demo/profile',        label: 'My Profile',             Icon: User },
  { to: '/demo/settings',       label: 'Settings',               Icon: Settings },
]

const PAGE_LABELS: Record<string, string> = {
  dashboard:     'Dashboard',
  weather:       'Weather Monitoring',
  risk:          'Frost Risk Detection',
  crops:         'My Crops',
  advisory:      'Crop Advisory',
  assistant:     'AI Farming Assistant',
  reports:       'Reports & Analytics',
  notifications: 'Notifications',
  profile:       'My Profile',
  settings:      'Settings',
}

export default function DashboardLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const segment = location.pathname.split('/').filter(Boolean).pop() ?? 'dashboard'
  const pageLabel = PAGE_LABELS[segment] ?? 'Dashboard'

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--green-sage)' }}>
      {/* ── Sidebar ── */}
      <aside style={{
        width: 'var(--sidebar-w)',
        minWidth: 'var(--sidebar-w)',
        background: 'var(--green-dark)',
        display: 'flex',
        flexDirection: 'column',
        position: 'fixed',
        top: 0,
        left: 0,
        height: '100vh',
        zIndex: 100,
        overflowY: 'auto',
      }}>
        {/* Logo */}
        <div style={{ padding: '20px 16px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Snowflake size={22} color="#7ec8e3" strokeWidth={2} />
            <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 17, fontWeight: 700, color: '#fff', letterSpacing: 0.3 }}>
              KisanFrost
            </span>
          </div>
        </div>

        {/* Section label */}
        <div style={{ padding: '14px 16px 6px' }}>
          <span style={{ fontSize: 10, fontWeight: 600, color: 'rgba(255,255,255,0.4)', letterSpacing: 1.2, textTransform: 'uppercase' }}>
            Farmer Workspace
          </span>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '0 8px' }}>
          {NAV_ITEMS.map(({ to, label, Icon, badge }) => (
            <NavLink
              key={to}
              to={to}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '9px 10px',
                borderRadius: 8,
                marginBottom: 2,
                color: isActive ? '#fff' : 'rgba(255,255,255,0.65)',
                background: isActive ? 'rgba(255,255,255,0.12)' : 'transparent',
                borderLeft: isActive ? '3px solid #7ec8e3' : '3px solid transparent',
                fontSize: 13,
                fontWeight: isActive ? 600 : 400,
                transition: 'all 0.15s',
                textDecoration: 'none',
              })}
            >
              <Icon size={15} strokeWidth={1.8} />
              <span style={{ flex: 1 }}>{label}</span>
              {badge ? (
                <span style={{
                  background: '#d32f2f',
                  color: '#fff',
                  borderRadius: 10,
                  fontSize: 10,
                  fontWeight: 700,
                  padding: '1px 6px',
                  minWidth: 18,
                  textAlign: 'center',
                }}>
                  {badge}
                </span>
              ) : null}
            </NavLink>
          ))}
        </nav>

        {/* Exit demo */}
        <div style={{ padding: '12px 8px 20px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <button
            onClick={() => navigate('/')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              padding: '9px 10px',
              borderRadius: 8,
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.15)',
              color: 'rgba(255,255,255,0.65)',
              fontSize: 13,
              fontWeight: 400,
              cursor: 'pointer',
            }}
          >
            <LogOut size={15} strokeWidth={1.8} />
            Exit demo
          </button>
        </div>
      </aside>

      {/* ── Main area ── */}
      <div style={{ marginLeft: 'var(--sidebar-w)', flex: 1, display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        {/* Top bar */}
        <header style={{
          height: 52,
          background: '#fff',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px',
          position: 'sticky',
          top: 0,
          zIndex: 50,
        }}>
          {/* Breadcrumb */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-light)' }}>
            <span>Workspace</span>
            <span style={{ fontSize: 11 }}>›</span>
            <span style={{ color: 'var(--text-dark)', fontWeight: 500 }}>{pageLabel}</span>
          </div>

          {/* Right cluster */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, color: 'var(--text-mid)' }}>
              <MapPin size={13} strokeWidth={1.8} color="var(--green-mid)" />
              <span>Ludhiana, Punjab</span>
            </div>
            <button
              onClick={() => navigate('/demo/notifications')}
              style={{ background: 'none', border: 'none', padding: 4, display: 'flex', alignItems: 'center', position: 'relative', color: 'var(--text-mid)' }}
            >
              <Bell size={18} strokeWidth={1.8} />
              <span style={{ position: 'absolute', top: 2, right: 2, width: 7, height: 7, background: '#d32f2f', borderRadius: '50%', border: '1.5px solid #fff' }} />
            </button>
            <div style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: 'var(--green-dark)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: 0.5,
            }}>
              HS
            </div>
          </div>
        </header>

        {/* Mock banner */}
        <div style={{
          background: '#dbeafe',
          borderBottom: '1px solid #bfdbfe',
          padding: '8px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 12.5,
          color: '#1e40af',
        }}>
          <span>🧪 <strong>Mock farmer workspace.</strong> Sample data only; changes reset on refresh.</span>
          <a
            href="#"
            style={{
              color: '#1d4ed8',
              fontWeight: 600,
              fontSize: 12,
              textDecoration: 'underline',
            }}
          >
            Create a real account →
          </a>
        </div>

        {/* Page content */}
        <main style={{ flex: 1, padding: '24px', overflowY: 'auto' }}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
