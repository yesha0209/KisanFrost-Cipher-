import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { Download, ChevronRight } from 'lucide-react'

const C = { greenDark: '#1a3d2b', greenMid: '#1a7f3c', border: '#e0e5e0', white: '#ffffff' }
const card: React.CSSProperties = { background: C.white, borderRadius: 12, border: `1px solid ${C.border}`, padding: 24 }

const PAST_DAYS = ['Sat 12', 'Sun 13', 'Mon 14', 'Tue 15', 'Wed 16', 'Thu 17', 'Fri 18']
const chartData = PAST_DAYS.map((day, i) => ({
  day,
  High: [14, 15, 15, 16, 15, 14, 13][i],
  Low:  [7,  6,  6,  5,  4,  2,  3][i],
}))

const FROST_RECORDS = [
  { date: 'Fri 18 Dec', temp: '3°C', risk: 'MEDIUM' as const },
  { date: 'Thu 17 Dec', temp: '2°C', risk: 'HIGH'   as const },
  { date: 'Wed 16 Dec', temp: '4°C', risk: 'MEDIUM' as const },
  { date: 'Tue 15 Dec', temp: '5°C', risk: 'MEDIUM' as const },
  { date: 'Mon 14 Dec', temp: '6°C', risk: 'LOW'    as const },
  { date: 'Sun 13 Dec', temp: '6°C', risk: 'LOW'    as const },
  { date: 'Sat 12 Dec', temp: '7°C', risk: 'LOW'    as const },
]

function RiskBadge({ level }: { level: 'HIGH' | 'MEDIUM' | 'LOW' }) {
  const map = {
    HIGH:   { bg: '#fdecea', color: '#d32f2f' },
    MEDIUM: { bg: '#fff3e0', color: '#f57c00' },
    LOW:    { bg: '#e8f5e9', color: '#2e7d32' },
  }
  const { bg, color } = map[level]
  return (
    <span style={{ background: bg, color, fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, letterSpacing: 0.4, textTransform: 'uppercase' }}>
      {level}
    </span>
  )
}

function downloadCSV() {
  const rows = [
    ['Date', 'High (°C)', 'Low (°C)', 'Frost Risk'],
    ...FROST_RECORDS.map((r, i) => [r.date, chartData[6 - i].High, chartData[6 - i].Low, r.risk]),
  ]
  const csv = rows.map(r => r.join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = 'kisanfrost-sample.csv'; a.click()
  URL.revokeObjectURL(url)
}

export default function ReportsAnalytics() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 700, color: '#1a1a1a' }}>
            Reports & analytics
          </h1>
          <p style={{ fontSize: 13.5, color: '#777', marginTop: 4 }}>
            Past seven days of weather and frost data for Ludhiana, Punjab
          </p>
        </div>
        <button
          onClick={downloadCSV}
          style={{
            display: 'flex', alignItems: 'center', gap: 7,
            background: C.greenDark, color: '#fff', border: 'none',
            borderRadius: 8, padding: '10px 18px',
            fontSize: 13, fontWeight: 600, cursor: 'pointer',
          }}
        >
          <Download size={15} strokeWidth={2} />
          Download CSV
        </button>
      </div>

      {/* Sample data label */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1, color: '#888', textTransform: 'uppercase' }}>
          Illustrative sample data
        </span>
        <div style={{ flex: 1, height: 1, background: C.border }} />
      </div>

      {/* Chart */}
      <div style={card}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 17, fontWeight: 600, color: '#1a1a1a' }}>
              Past seven days
            </h3>
            <p style={{ fontSize: 12, color: '#888', marginTop: 3 }}>High and low temperatures — 12–18 Dec 2026</p>
          </div>
          <span style={{ fontSize: 9, fontWeight: 700, background: '#fff3e0', color: '#f57c00', borderRadius: 4, padding: '2px 6px', letterSpacing: 0.5 }}>
            SAMPLE
          </span>
        </div>

        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={chartData} margin={{ top: 4, right: 16, left: -18, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#888' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#888' }} axisLine={false} tickLine={false} domain={[0, 20]} unit="°" />
            <Tooltip
              contentStyle={{ borderRadius: 8, border: '1px solid #e0e5e0', fontSize: 12 }}
              formatter={(v, name) => [`${v as number}°C`, name as string]}
            />
            <Legend wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
            <Line type="monotone" dataKey="High" stroke={C.greenDark} strokeWidth={2.5} dot={{ r: 4, fill: C.greenDark }} activeDot={{ r: 6 }} />
            <Line type="monotone" dataKey="Low" stroke="#2196f3" strokeWidth={2.5} dot={{ r: 4, fill: '#2196f3' }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>

        <a style={{ fontSize: 12.5, color: C.greenMid, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, marginTop: 10 }}>
          View forecast values <ChevronRight size={13} />
        </a>
      </div>

      {/* Bottom two columns */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

        {/* Frost-risk records table */}
        <div style={card}>
          <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, fontWeight: 600, color: '#1a1a1a', marginBottom: 14 }}>
            Frost-risk records
          </h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f9fafb' }}>
                {['Date', 'Low temp', 'Risk level'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '8px 10px', fontWeight: 600, color: '#555', fontSize: 11, borderBottom: `1px solid ${C.border}` }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FROST_RECORDS.map(({ date, temp, risk }) => (
                <tr key={date} style={{ borderBottom: `1px solid ${C.border}` }}>
                  <td style={{ padding: '8px 10px', color: '#333' }}>{date}</td>
                  <td style={{ padding: '8px 10px', fontWeight: 600, color: '#1a1a1a' }}>{temp}</td>
                  <td style={{ padding: '8px 10px' }}>
                    <RiskBadge level={risk} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Crop-risk summary */}
        <div style={card}>
          <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, fontWeight: 600, color: '#1a1a1a', marginBottom: 14 }}>
            Crop-risk summary
          </h3>
          <p style={{ fontSize: 12.5, color: '#888', marginBottom: 16, lineHeight: 1.5 }}>
            Risk level based on the most recent overnight low for each registered crop
          </p>
          {[
            { name: 'Wheat',   stage: 'Vegetative', risk: 'HIGH'   as const },
            { name: 'Mustard', stage: 'Flowering',  risk: 'HIGH'   as const },
          ].map(({ name, stage, risk }) => (
            <div key={name} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '12px 14px', borderRadius: 10,
              background: '#fdecea', border: '1px solid #f5c6cb',
              marginBottom: 10,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 20 }}>🌱</span>
                <div>
                  <p style={{ fontSize: 13.5, fontWeight: 600, color: '#1a1a1a' }}>{name}</p>
                  <p style={{ fontSize: 11.5, color: '#888' }}>{stage}</p>
                </div>
              </div>
              <RiskBadge level={risk} />
            </div>
          ))}

          <div style={{ marginTop: 16, padding: '10px 14px', background: '#fff8e1', borderRadius: 8, border: '1px solid #ffe082' }}>
            <p style={{ fontSize: 12, color: '#795548', lineHeight: 1.5 }}>
              ℹ️ Based on sample overnight low of 2°C. Both crops are in frost-sensitive stages.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
