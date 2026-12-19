import { useState } from 'react'
import { Plus, Pencil, Trash2, X } from 'lucide-react'

const C = { greenDark: '#1a3d2b', greenMid: '#1a7f3c', border: '#e0e5e0', white: '#ffffff', sage: '#f0f4f0' }
const card: React.CSSProperties = { background: C.white, borderRadius: 12, border: `1px solid ${C.border}`, padding: 24 }

interface Crop {
  id: number
  name: string
  sownDate: string
  stage: string
}

const STAGES = ['Germination', 'Seedling', 'Vegetative', 'Flowering', 'Grain Filling', 'Maturity']

export default function MyCrops() {
  const [crops, setCrops] = useState<Crop[]>([
    { id: 1, name: 'Wheat',   sownDate: '2026-11-01', stage: 'Vegetative' },
    { id: 2, name: 'Mustard', sownDate: '2026-10-15', stage: 'Flowering'  },
  ])

  const [modalOpen, setModalOpen] = useState(false)
  const [editingCrop, setEditingCrop] = useState<Crop | null>(null)
  const [form, setForm] = useState({ name: '', sownDate: '', stage: 'Vegetative' })

  function openAdd() {
    setEditingCrop(null)
    setForm({ name: '', sownDate: '', stage: 'Vegetative' })
    setModalOpen(true)
  }

  function openEdit(crop: Crop) {
    setEditingCrop(crop)
    setForm({ name: crop.name, sownDate: crop.sownDate, stage: crop.stage })
    setModalOpen(true)
  }

  function handleSave() {
    if (!form.name.trim() || !form.sownDate) return
    if (editingCrop) {
      setCrops(c => c.map(x => x.id === editingCrop.id ? { ...x, ...form } : x))
    } else {
      setCrops(c => [...c, { id: Date.now(), ...form }])
    }
    setModalOpen(false)
  }

  function handleRemove(id: number) {
    setCrops(c => c.filter(x => x.id !== id))
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 700, color: '#1a1a1a' }}>
            My crops
          </h1>
          <p style={{ fontSize: 13.5, color: '#777', marginTop: 4 }}>
            Your registered crops and their current growth stages
          </p>
        </div>
        <button
          onClick={openAdd}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: C.greenDark, color: '#fff', border: 'none',
            borderRadius: 8, padding: '10px 18px',
            fontSize: 13, fontWeight: 600, cursor: 'pointer',
          }}
        >
          <Plus size={15} strokeWidth={2.5} />
          Add crop
        </button>
      </div>

      {/* Crop cards */}
      {crops.length === 0 ? (
        <div style={{ ...card, textAlign: 'center', padding: 48 }}>
          <span style={{ fontSize: 36, marginBottom: 10, display: 'block' }}>🌱</span>
          <p style={{ fontSize: 14, color: '#888' }}>No crops added yet. Click "+ Add crop" to get started.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {crops.map(crop => (
            <div key={crop.id} style={card}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                <div style={{ background: '#e8f5e9', borderRadius: 10, padding: 10, fontSize: 24 }}>
                  🌱
                </div>
                <div>
                  <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 600, color: '#1a1a1a' }}>
                    {crop.name}
                  </h3>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: '#888' }}>Sown date</span>
                  <span style={{ color: '#1a1a1a', fontWeight: 500 }}>{crop.sownDate}</span>
                </div>
                <div style={{ height: 1, background: C.border }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: '#888' }}>Growth stage</span>
                  <span style={{
                    background: '#e8f5e9', color: C.greenMid,
                    fontWeight: 600, fontSize: 12,
                    padding: '2px 10px', borderRadius: 20,
                  }}>
                    {crop.stage}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => openEdit(crop)}
                  style={{
                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                    background: 'none', border: `1px solid ${C.border}`,
                    borderRadius: 7, padding: '8px 12px',
                    fontSize: 12.5, fontWeight: 500, color: '#444', cursor: 'pointer',
                  }}
                >
                  <Pencil size={13} strokeWidth={1.8} />
                  Edit
                </button>
                <button
                  onClick={() => handleRemove(crop.id)}
                  style={{
                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                    background: 'none', border: '1px solid #f5c6cb',
                    borderRadius: 7, padding: '8px 12px',
                    fontSize: 12.5, fontWeight: 500, color: '#d32f2f', cursor: 'pointer',
                  }}
                >
                  <Trash2 size={13} strokeWidth={1.8} />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Add / Edit Modal ── */}
      {modalOpen && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.45)',
          zIndex: 200,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 14,
            padding: 28,
            width: 400,
            boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
          }}>
            {/* Modal header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 600, color: '#1a1a1a' }}>
                {editingCrop ? 'Edit crop' : 'Add a crop'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888', display: 'flex' }}
              >
                <X size={18} strokeWidth={2} />
              </button>
            </div>

            {/* Form */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#555', display: 'block', marginBottom: 5 }}>
                  Crop name *
                </label>
                <input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Wheat, Mustard, Potato"
                  style={{
                    width: '100%', padding: '9px 12px',
                    border: `1px solid ${C.border}`, borderRadius: 8,
                    fontSize: 13, outline: 'none', fontFamily: 'Inter, sans-serif',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#555', display: 'block', marginBottom: 5 }}>
                  Sown date *
                </label>
                <input
                  type="date"
                  value={form.sownDate}
                  onChange={e => setForm(f => ({ ...f, sownDate: e.target.value }))}
                  style={{
                    width: '100%', padding: '9px 12px',
                    border: `1px solid ${C.border}`, borderRadius: 8,
                    fontSize: 13, outline: 'none', fontFamily: 'Inter, sans-serif',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#555', display: 'block', marginBottom: 5 }}>
                  Growth stage *
                </label>
                <select
                  value={form.stage}
                  onChange={e => setForm(f => ({ ...f, stage: e.target.value }))}
                  style={{
                    width: '100%', padding: '9px 12px',
                    border: `1px solid ${C.border}`, borderRadius: 8,
                    fontSize: 13, outline: 'none', fontFamily: 'Inter, sans-serif',
                    boxSizing: 'border-box', background: '#fff',
                  }}
                >
                  {STAGES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            {/* Footer buttons */}
            <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
              <button
                onClick={() => setModalOpen(false)}
                style={{
                  flex: 1, padding: '10px 16px', borderRadius: 8,
                  border: `1px solid ${C.border}`, background: '#fff',
                  fontSize: 13, fontWeight: 500, color: '#444', cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                style={{
                  flex: 1, padding: '10px 16px', borderRadius: 8,
                  border: 'none', background: C.greenDark,
                  fontSize: 13, fontWeight: 600, color: '#fff', cursor: 'pointer',
                }}
              >
                {editingCrop ? 'Save changes' : 'Add crop'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
