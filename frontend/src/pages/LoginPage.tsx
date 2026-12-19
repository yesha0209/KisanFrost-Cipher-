import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'

export default function LoginPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = (ev: React.FormEvent) => {
    ev.preventDefault()
    if (!form.email || !form.password) { setError('Please enter your email and password.'); return }
    setLoading(true); setError('')
    setTimeout(() => { setLoading(false); navigate('/dashboard/home') }, 1000)
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg,#0B1A12,#14532D)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ background: '#fff', borderRadius: 20, padding: '36px 32px', width: '100%', maxWidth: 400, boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ fontSize: 32, marginBottom: 6 }}>❄️</div>
          <h1 style={{ fontFamily: 'var(--f-serif)', fontSize: 24, fontWeight: 700, color: '#14532D' }}>Welcome back</h1>
          <p style={{ fontSize: 13, color: '#6B7280', marginTop: 4 }}>Log in to your KisanFrost account</p>
        </div>

        {/* Demo hint */}
        <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 8, padding: '10px 14px', marginBottom: 20, fontSize: 13, color: '#14532D' }}>
          💡 Demo: use any email and password to log in.
        </div>

        <form onSubmit={handleSubmit}>
          {[{ label: 'Email', name: 'email', type: 'email', ph: 'you@example.com' }, { label: 'Password', name: 'password', type: 'password', ph: '••••••••' }].map(({ label, name, type, ph }) => (
            <div key={name} style={{ marginBottom: 18 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>{label}</label>
              <input type={type} placeholder={ph}
                value={form[name as keyof typeof form]}
                onChange={e => setForm(f => ({ ...f, [name]: e.target.value }))}
                style={{ width: '100%', padding: '10px 14px', borderRadius: 8, fontSize: 14, border: '1.5px solid #E5E7EB', background: '#fff', color: '#1C1C1C', outline: 'none' }} />
            </div>
          ))}

          {error && <p style={{ fontSize: 13, color: '#DC2626', marginBottom: 14 }}>{error}</p>}

          <button type="submit" disabled={loading} style={{
            width: '100%', padding: '12px', background: loading ? '#9CA3AF' : '#14532D',
            color: '#fff', border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
          }}>
            {loading ? '⏳ Logging in…' : 'Log In →'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: '#6B7280' }}>
          Don't have an account? <Link to="/signup" style={{ color: '#14532D', fontWeight: 600 }}>Sign up free</Link>
        </p>
        <p style={{ textAlign: 'center', marginTop: 10, fontSize: 13 }}>
          <Link to="/" style={{ color: '#6B7280' }}>← Back to home</Link>
        </p>
      </div>
    </div>
  )
}
