import { useState } from 'react'
import { Save, User } from 'lucide-react'

const C = { greenDark: '#1a3d2b', greenMid: '#1a7f3c', border: '#e0e5e0', white: '#ffffff' }

const STATES = ['Punjab', 'Haryana', 'Uttar Pradesh', 'Himachal Pradesh', 'Uttarakhand', 'Rajasthan']
const DISTRICTS: Record<string, string[]> = {
  'Punjab': ['Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Bathinda', 'Mohali'],
  'Haryana': ['Karnal', 'Ambala', 'Hisar', 'Rohtak', 'Panipat', 'Sonipat'],
  'Uttar Pradesh': ['Meerut', 'Agra', 'Lucknow', 'Varanasi', 'Kanpur', 'Aligarh'],
  'Himachal Pradesh': ['Shimla', 'Mandi', 'Kullu', 'Solan', 'Kangra'],
  'Uttarakhand': ['Dehradun', 'Haridwar', 'Nainital', 'Almora'],
  'Rajasthan': ['Jaipur', 'Jodhpur', 'Bikaner', 'Sikar', 'Alwar'],
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label style={{ fontSize: 12, fontWeight: 600, color: '#555', display: 'block', marginBottom: 5 }}>
      {children}
    </label>
  )
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 13px',
  border: `1px solid ${C.border}`,
  borderRadius: 9,
  fontSize: 13.5,
  outline: 'none',
  fontFamily: 'Inter, sans-serif',
  color: '#1a1a1a',
  background: '#fff',
  boxSizing: 'border-box',
}

export default function MyProfile() {
  const [form, setForm] = useState({
    fullName:  'Harpreet Singh',
    phone:     '9000000000',
    email:     'harpreet@example.com',
    village:   'Sahnewal',
    state:     'Punjab',
    district:  'Ludhiana',
  })

  const [saved, setSaved] = useState(false)

  function handleChange(key: keyof typeof form, value: string) {
    setForm(f => {
      const next = { ...f, [key]: value }
      if (key === 'state') {
        const dists = DISTRICTS[value] ?? []
        next.district = dists[0] ?? ''
      }
      return next
    })
    setSaved(false)
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Page header */}
      <div>
        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 700, color: '#1a1a1a' }}>
          My profile
        </h1>
        <p style={{ fontSize: 13.5, color: '#777', marginTop: 4 }}>
          Your personal details and farm location
        </p>
      </div>

      {/* Profile card */}
      <div style={{ background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, padding: 28, maxWidth: 680 }}>
        {/* Avatar row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 28, paddingBottom: 20, borderBottom: `1px solid ${C.border}` }}>
          <div style={{
            width: 56, height: 56, borderRadius: '50%',
            background: C.greenDark, color: '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 700,
          }}>
            HS
          </div>
          <div>
            <p style={{ fontSize: 15.5, fontWeight: 600, color: '#1a1a1a' }}>Harpreet Singh</p>
            <p style={{ fontSize: 13, color: '#888', display: 'flex', alignItems: 'center', gap: 4 }}>
              <User size={12} strokeWidth={1.8} />
              Farmer · Ludhiana, Punjab
            </p>
          </div>
        </div>

        <form onSubmit={handleSave}>
          {/* Row 1: Full name + Phone */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div>
              <FieldLabel>Full name</FieldLabel>
              <input
                value={form.fullName}
                onChange={e => handleChange('fullName', e.target.value)}
                style={inputStyle}
              />
            </div>
            <div>
              <FieldLabel>Phone</FieldLabel>
              <input
                value={form.phone}
                onChange={e => handleChange('phone', e.target.value)}
                style={inputStyle}
              />
            </div>
          </div>

          {/* Row 2: Email (read-only) */}
          <div style={{ marginBottom: 16 }}>
            <FieldLabel>Email address</FieldLabel>
            <input
              value={form.email}
              readOnly
              style={{ ...inputStyle, background: '#f9fafb', color: '#888', cursor: 'not-allowed' }}
            />
            <p style={{ fontSize: 11.5, color: '#aaa', marginTop: 4 }}>Email cannot be changed in the demo</p>
          </div>

          {/* Row 3: Village + (spacer) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div>
              <FieldLabel>Village / locality</FieldLabel>
              <input
                value={form.village}
                onChange={e => handleChange('village', e.target.value)}
                style={inputStyle}
              />
            </div>
            <div />
          </div>

          {/* Row 4: State + District */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
            <div>
              <FieldLabel>State</FieldLabel>
              <select
                value={form.state}
                onChange={e => handleChange('state', e.target.value)}
                style={{ ...inputStyle, cursor: 'pointer' }}
              >
                {STATES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <FieldLabel>District</FieldLabel>
              <select
                value={form.district}
                onChange={e => handleChange('district', e.target.value)}
                style={{ ...inputStyle, cursor: 'pointer' }}
              >
                {(DISTRICTS[form.state] ?? []).map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>

          {/* Save button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="submit"
              style={{
                display: 'flex', alignItems: 'center', gap: 7,
                background: C.greenDark, color: '#fff', border: 'none',
                borderRadius: 9, padding: '11px 22px',
                fontSize: 13.5, fontWeight: 600, cursor: 'pointer',
              }}
            >
              <Save size={15} strokeWidth={2} />
              Save changes
            </button>
            {saved && (
              <span style={{ fontSize: 13, color: C.greenMid, fontWeight: 500 }}>
                ✓ Changes saved (sample data — resets on refresh)
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
