interface Props { level: 'HIGH' | 'MEDIUM' | 'LOW'; size?: 'sm' | 'md' | 'lg' }

const cfg = {
  HIGH:   { bg: '#FEE2E2', color: '#DC2626', label: '🚨 High Risk' },
  MEDIUM: { bg: '#FEF3C7', color: '#D97706', label: '⚠️ Medium Risk' },
  LOW:    { bg: '#D1FAE5', color: '#059669', label: '✅ Low Risk' },
}

export default function RiskBadge({ level, size = 'md' }: Props) {
  const { bg, color, label } = cfg[level]
  const fs = size === 'sm' ? 11 : size === 'lg' ? 15 : 13
  return (
    <span style={{
      background: bg, color,
      fontSize: fs, fontWeight: 700,
      padding: size === 'sm' ? '3px 8px' : '5px 12px',
      borderRadius: 20, letterSpacing: 0.3,
      display: 'inline-flex', alignItems: 'center', gap: 4,
      whiteSpace: 'nowrap',
    }}>
      {label}
    </span>
  )
}
