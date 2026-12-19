import { useNavigate } from 'react-router-dom'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { Thermometer, Droplets, Wind, Gauge, ChevronRight } from 'lucide-react'

const C = { greenDark: '#1a3d2b', greenMid: '#1a7f3c', gold: '#f5a623', border: '#e0e5e0', white: '#ffffff' }
const card: React.CSSProperties = { background: C.white, borderRadius: 12, border: `1px solid ${C.border}`, padding: 20 }

const forecastDays = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const forecastData = forecastDays.map((day, i) => ({
  day,
  High: [15, 16, 17, 18, 17, 16, 17][i],
  Low:  [2,  3,  4,  5,  4,  3,  4][i],
}))

export default function WeatherMonitoring() {
  const navigate = useNavigate()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 700, color: '#1a1a1a' }}>
            Weather monitoring
          </h1>
          <p style={{ fontSize: 13.5, color: '#777', marginTop: 4 }}>
            District weather for Ludhiana, Punjab
          </p>
        </div>
        <button
          onClick={() => navigate('/demo/dashboard')}
          style={{
            background: C.gold, color: '#fff', border: 'none',
            borderRadius: 8, padding: '10px 18px',
            fontSize: 13, fontWeight: 700, cursor: 'pointer',
          }}
        >
          Unlock live weather →
        </button>
      </div>

      {/* Sample data label */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1, color: '#888', textTransform: 'uppercase' }}>
          Illustrative sample data
        </span>
        <div style={{ flex: 1, height: 1, background: C.border }} />
      </div>

      {/* 4 Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
        {[
          { Icon: Thermometer, label: 'Temperature', value: '12°C', sub: 'Cloudy with fog',  iconBg: '#e8f5e9', iconColor: C.greenMid },
          { Icon: Droplets,    label: 'Humidity',    value: '74%',  sub: 'High moisture',    iconBg: '#e3f2fd', iconColor: '#1565c0' },
          { Icon: Wind,        label: 'Wind speed',  value: '8 km/h', sub: 'Light breeze',  iconBg: '#f3f4f6', iconColor: '#6b7280' },
          { Icon: Gauge,       label: 'Dew point',   value: '7°C',  sub: 'Near saturation',  iconBg: '#fce4ec', iconColor: '#c62828' },
        ].map(({ Icon, label, value, sub, iconBg, iconColor }) => (
          <div key={label} style={card}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontSize: 12, color: '#777', fontWeight: 500 }}>{label}</span>
              <div style={{ background: iconBg, borderRadius: 8, padding: 7, display: 'flex' }}>
                <Icon size={16} color={iconColor} strokeWidth={1.8} />
              </div>
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#1a1a1a', fontFamily: "'Playfair Display', serif" }}>
              {value}
            </div>
            <p style={{ fontSize: 11.5, color: '#888', marginTop: 2 }}>{sub}</p>
          </div>
        ))}
      </div>

      {/* Seven-day chart */}
      <div style={card}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 17, fontWeight: 600, color: '#1a1a1a' }}>
              Seven-day temperature forecast
            </h3>
            <p style={{ fontSize: 12, color: '#888', marginTop: 3 }}>High and low temperatures for Ludhiana district</p>
          </div>
          <span style={{ fontSize: 9, fontWeight: 700, background: '#fff3e0', color: '#f57c00', borderRadius: 4, padding: '2px 6px', letterSpacing: 0.5 }}>
            SAMPLE
          </span>
        </div>

        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={forecastData} margin={{ top: 4, right: 16, left: -18, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#888' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: '#888' }} axisLine={false} tickLine={false} domain={[0, 22]} unit="°" />
            <Tooltip
              contentStyle={{ borderRadius: 8, border: '1px solid #e0e5e0', fontSize: 12 }}
              formatter={(v, name) => [`${v as number}°C`, name as string]}
            />
            <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
            <Line type="monotone" dataKey="High" stroke={C.greenDark} strokeWidth={2.5} dot={{ r: 4, fill: C.greenDark }} activeDot={{ r: 6 }} />
            <Line type="monotone" dataKey="Low" stroke="#2196f3" strokeWidth={2.5} dot={{ r: 4, fill: '#2196f3' }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>

        <a
          onClick={() => {}}
          style={{ fontSize: 12.5, color: C.greenMid, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, marginTop: 12 }}
        >
          View forecast values <ChevronRight size={13} />
        </a>
      </div>
    </div>
  )
}
