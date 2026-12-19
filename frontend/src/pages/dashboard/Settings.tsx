import { useState } from 'react'
import { Save, Settings as SettingsIcon } from 'lucide-react'

const C = { greenDark: '#1a3d2b', greenMid: '#1a7f3c', border: '#e0e5e0', white: '#ffffff' }

export default function Settings() {
  const [language, setLanguage] = useState('English')
  const [cropReminders, setCropReminders] = useState(true)
  const [saved, setSaved] = useState(false)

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
          Settings
        </h1>
        <p style={{ fontSize: 13.5, color: '#777', marginTop: 4 }}>
          Manage your preferences for language and notifications
        </p>
      </div>

      {/* Settings card */}
      <div style={{ background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, padding: 28, maxWidth: 540 }}>
        {/* Card header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 22, paddingBottom: 16, borderBottom: `1px solid ${C.border}` }}>
          <div style={{ background: '#f0f4f0', borderRadius: 9, padding: 8, display: 'flex' }}>
            <SettingsIcon size={18} color={C.greenDark} strokeWidth={1.8} />
          </div>
          <div>
            <p style={{ fontSize: 14.5, fontWeight: 600, color: '#1a1a1a' }}>App preferences</p>
            <p style={{ fontSize: 12, color: '#888' }}>Resets on page refresh in demo mode</p>
          </div>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Language setting */}
          <div>
            <label style={{ fontSize: 12.5, fontWeight: 600, color: '#555', display: 'block', marginBottom: 6 }}>
              Preferred language
            </label>
            <p style={{ fontSize: 12.5, color: '#888', marginBottom: 8, lineHeight: 1.5 }}>
              The language used for the AI assistant and in-app guidance
            </p>
            <select
              value={language}
              onChange={e => { setLanguage(e.target.value); setSaved(false) }}
              style={{
                width: '100%',
                padding: '10px 13px',
                border: `1px solid ${C.border}`,
                borderRadius: 9,
                fontSize: 13.5,
                fontFamily: 'Inter, sans-serif',
                background: '#fff',
                color: '#1a1a1a',
                outline: 'none',
                cursor: 'pointer',
                boxSizing: 'border-box',
              }}
            >
              <option value="English">English</option>
              <option value="Hindi">हिन्दी (Hindi)</option>
              <option value="Punjabi">ਪੰਜਾਬੀ (Punjabi)</option>
            </select>
          </div>

          <div style={{ height: 1, background: C.border }} />

          {/* Crop reminders toggle */}
          <div>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 13.5, fontWeight: 600, color: '#1a1a1a', marginBottom: 4 }}>
                  Show in-app crop reminders
                </p>
                <p style={{ fontSize: 12.5, color: '#888', lineHeight: 1.5 }}>
                  Receive in-app alerts when frost risk is HIGH for your registered crops
                </p>
              </div>
              {/* Custom toggle */}
              <button
                type="button"
                onClick={() => { setCropReminders(r => !r); setSaved(false) }}
                style={{
                  width: 44,
                  height: 24,
                  borderRadius: 12,
                  border: 'none',
                  background: cropReminders ? C.greenMid : '#d1d5db',
                  position: 'relative',
                  cursor: 'pointer',
                  transition: 'background 0.2s',
                  flexShrink: 0,
                  marginTop: 2,
                }}
                aria-checked={cropReminders}
                role="switch"
              >
                <span style={{
                  position: 'absolute',
                  top: 3,
                  left: cropReminders ? 23 : 3,
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  background: '#fff',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                  transition: 'left 0.2s',
                }} />
              </button>
            </div>

            {/* Checkbox as an accessible fallback (hidden visually, used for form semantics) */}
            <input
              type="checkbox"
              checked={cropReminders}
              onChange={e => { setCropReminders(e.target.checked); setSaved(false) }}
              style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }}
              aria-hidden="true"
            />
          </div>

          <div style={{ height: 1, background: C.border }} />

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
                ✓ Saved (resets on refresh)
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
