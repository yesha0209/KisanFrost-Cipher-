import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'

export default function SignUpPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', state: '', district: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.name.trim()) e.name = 'Name is required'
    if (!form.email.includes('@')) e.email = 'Enter a valid email'
    if (form.password.length < 6) e.password = 'Password must be at least 6 characters'
    if (!form.state) e.state = 'Please select your state'
    return e
  }

  const handleSubmit = (ev: React.FormEvent) => {
    ev.preventDefault()
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      navigate('/dashboard/home')
    }, 1200)
  }

  const F = ({ label, name, type = 'text', placeholder }: { label: string; name: string; type?: string; placeholder?: string }) => (
    <div style={{ marginBottom: 18 }}>
      <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>{label}</label>
      <input type={type} placeholder={placeholder}
        value={form[name as keyof typeof form]}
        onChange={e => setForm(f => ({ ...f, [name]: e.target.value }))}
        style={{
          width: '100%', padding: '10px 14px', borderRadius: 8, fontSize: 14,
          border: `1.5px solid ${errors[name] ? '#DC2626' : '#E5E7EB'}`,
          background: '#fff', outline: 'none', color: '#1C1C1C',
        }} />
      {errors[name] && <p style={{ fontSize: 12, color: '#DC2626', marginTop: 4 }}>{errors[name]}</p>}
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg,#0B1A12,#14532D)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ background: '#fff', borderRadius: 20, padding: '36px 32px', width: '100%', maxWidth: 440, boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ fontSize: 32, marginBottom: 6 }}>❄️</div>
          <h1 style={{ fontFamily: 'var(--f-serif)', fontSize: 24, fontWeight: 700, color: '#14532D' }}>Create your account</h1>
          <p style={{ fontSize: 13, color: '#6B7280', marginTop: 4 }}>Protect your crops this winter</p>
        </div>

        <form onSubmit={handleSubmit}>
          <F label="Full Name" name="name" placeholder="e.g. Gurpreet Singh" />
          <F label="Email address" name="email" type="email" placeholder="you@example.com" />
          <F label="Password" name="password" type="password" placeholder="At least 6 characters" />

          <div style={{ marginBottom: 18 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>State</label>
            <select value={form.state} onChange={e => setForm(f => ({ ...f, state: e.target.value }))}
              style={{ width: '100%', padding: '10px 14px', borderRadius: 8, fontSize: 14, border: `1.5px solid ${errors.state ? '#DC2626' : '#E5E7EB'}`, background: '#fff', color: '#1C1C1C' }}>
              <option value="">Select your state</option>
              {['Punjab','Haryana','Uttar Pradesh','Rajasthan','Himachal Pradesh','Assam','Kerala'].map(s => <option key={s}>{s}</option>)}
            </select>
            {errors.state && <p style={{ fontSize: 12, color: '#DC2626', marginTop: 4 }}>{errors.state}</p>}
          </div>

          <F label="District (optional)" name="district" placeholder="e.g. Ludhiana" />

          <div style={{ background: '#FEF9C3', border: '1px solid #FDE047', borderRadius: 8, padding: '10px 12px', marginBottom: 20, fontSize: 12, color: '#713F12' }}>
            🧪 This is a demo app. No real data is stored.
          </div>

          <button type="submit" disabled={loading} style={{
            width: '100%', padding: '12px', background: loading ? '#9CA3AF' : '#14532D',
            color: '#fff', border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
          }}>
            {loading ? '⏳ Creating account…' : 'Create Account →'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: '#6B7280' }}>
          Already have an account? <Link to="/login" style={{ color: '#14532D', fontWeight: 600 }}>Log in</Link>
        </p>
        <p style={{ textAlign: 'center', marginTop: 10, fontSize: 13 }}>
          <Link to="/" style={{ color: '#6B7280' }}>← Back to home</Link>
        </p>
      </div>
    </div>
  )
}
