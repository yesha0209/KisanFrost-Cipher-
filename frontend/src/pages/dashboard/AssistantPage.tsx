import { useState, useRef, useEffect } from 'react'
import { LANGUAGES } from '../../data/mockData'

interface Message { role: 'user' | 'assistant'; text: string; lang: string }

const CANNED: Record<string, Record<string, string>> = {
  en: {
    'frost': 'Frost occurs when surface temperatures fall below 0°C. For potato, risk begins at 2°C. Irrigating before the cold night and covering plants with straw are effective protective measures. Source: ICAR Frost Management Guide.',
    'irrigate': 'Evening irrigation (before 8 PM) on a cold night raises soil temperature by 1–2°C, reducing frost damage to roots and tubers. Avoid irrigation after midnight as cold water can increase damage.',
    'wheat': 'Wheat at tillering stage tolerates light frost (down to 0°C). No action needed tonight unless temperature drops below 0°C. Keep monitoring the forecast.',
    'mustard': 'Mustard at flowering stage is sensitive to frost below 1°C. If frost is expected, apply light evening irrigation and check leaves in the morning for water-soaked patches.',
    'default': 'I can help with frost protection for wheat, potato, mustard, tea and apple. Ask me about irrigation timing, covering plants, or what to do before a cold night.',
  },
  hi: {
    'default': 'मैं गेहूं, आलू, सरसों, चाय और सेब की पाला सुरक्षा में मदद कर सकता हूं। सिंचाई के समय, पौधों को ढकने, या ठंडी रात से पहले क्या करें — इसके बारे में पूछें।',
    'पाला': 'पाला तब होता है जब तापमान 0°C से नीचे जाता है। आलू के लिए 2°C पर खतरा शुरू होता है। शाम की सिंचाई और पुआल से ढकना प्रभावी उपाय हैं।',
  },
  pa: {
    'default': 'ਮੈਂ ਕਣਕ, ਆਲੂ, ਸਰ੍ਹੋਂ, ਚਾਹ ਅਤੇ ਸੇਬ ਲਈ ਪਾਲੇ ਤੋਂ ਸੁਰੱਖਿਆ ਵਿੱਚ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ। ਸਿੰਚਾਈ ਦੇ ਸਮੇਂ, ਪੌਦਿਆਂ ਨੂੰ ਢੱਕਣ ਬਾਰੇ ਪੁੱਛੋ।',
  },
}

function getReply(text: string, lang: string): string {
  const lc = text.toLowerCase()
  const dict = CANNED[lang] || CANNED.en
  for (const [key, val] of Object.entries(dict)) {
    if (key !== 'default' && lc.includes(key)) return val
  }
  return dict.default || CANNED.en.default
}

export default function AssistantPage() {
  const [lang, setLang] = useState('en')
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', lang: 'en', text: 'Hello! I am your KisanFrost farming assistant. Ask me about frost protection, irrigation, or crop care in English, Hindi or Punjabi.' },
  ])
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const send = () => {
    if (!input.trim()) return
    const userMsg: Message = { role: 'user', text: input, lang }
    setMessages(m => [...m, userMsg])
    setInput(''); setLoading(true)
    setTimeout(() => {
      setMessages(m => [...m, { role: 'assistant', text: getReply(input, lang), lang }])
      setLoading(false)
    }, 900)
  }

  const suggestions = {
    en: ['How to protect potato from frost?', 'When should I irrigate tonight?', 'Is wheat safe tonight?'],
    hi: ['आलू को पाले से कैसे बचाएं?', 'आज रात सिंचाई कब करें?', 'क्या आज रात सरसों सुरक्षित है?'],
    pa: ['ਆਲੂ ਨੂੰ ਪਾਲੇ ਤੋਂ ਕਿਵੇਂ ਬਚਾਈਏ?', 'ਅੱਜ ਰਾਤ ਸਿੰਚਾਈ ਕਦੋਂ ਕਰੀਏ?'],
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)', gap: 0 }}>
      {/* Header */}
      <div style={{ background: '#fff', borderRadius: '14px 14px 0 0', border: '1px solid #E5E7EB', borderBottom: 'none', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ fontFamily: 'var(--f-serif)', fontSize: 18, fontWeight: 700, color: '#14532D' }}>💬 AI Farming Assistant</h2>
        <div style={{ display: 'flex', gap: 6 }}>
          {LANGUAGES.map(l => (
            <button key={l.code} onClick={() => setLang(l.code)} style={{
              background: lang === l.code ? '#14532D' : '#F3F4F6',
              color: lang === l.code ? '#fff' : '#374151',
              border: 'none', borderRadius: 6, padding: '5px 10px', fontSize: 12, cursor: 'pointer', fontWeight: 500,
            }}>{l.native}</button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', background: '#F9FAFB', border: '1px solid #E5E7EB', borderTop: 'none', borderBottom: 'none', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <div style={{
              maxWidth: '75%', padding: '10px 14px', borderRadius: m.role === 'user' ? '14px 14px 2px 14px' : '14px 14px 14px 2px',
              background: m.role === 'user' ? '#14532D' : '#fff',
              color: m.role === 'user' ? '#fff' : '#1C1C1C',
              fontSize: 14, lineHeight: 1.6,
              border: m.role === 'assistant' ? '1px solid #E5E7EB' : 'none',
              boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
            }}>
              {m.role === 'assistant' && <span style={{ fontSize: 16, marginRight: 6 }}>🤖</span>}
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: 'flex' }}>
            <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: '14px 14px 14px 2px', padding: '10px 16px', fontSize: 14, color: '#6B7280' }}>
              🤖 Thinking…
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggestions */}
      <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderTop: 'none', borderBottom: 'none', padding: '8px 12px', display: 'flex', gap: 8, overflowX: 'auto' }}>
        {(suggestions[lang as keyof typeof suggestions] || suggestions.en).map(s => (
          <button key={s} onClick={() => { setInput(s) }} style={{
            flexShrink: 0, background: '#F0FDF4', border: '1px solid #BBF7D0',
            borderRadius: 20, padding: '5px 12px', fontSize: 12, color: '#14532D', cursor: 'pointer', fontWeight: 500,
          }}>{s}</button>
        ))}
      </div>

      {/* Input */}
      <div style={{ background: '#fff', borderRadius: '0 0 14px 14px', border: '1px solid #E5E7EB', borderTop: 'none', padding: 12, display: 'flex', gap: 10 }}>
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()}
          placeholder={lang === 'hi' ? 'अपना सवाल लिखें…' : lang === 'pa' ? 'ਆਪਣਾ ਸਵਾਲ ਲਿਖੋ…' : 'Ask about frost, irrigation, crops…'}
          style={{ flex: 1, padding: '10px 14px', borderRadius: 8, border: '1.5px solid #E5E7EB', fontSize: 14, color: '#1C1C1C', outline: 'none', background: '#F9FAFB' }} />
        <button onClick={send} disabled={!input.trim() || loading} style={{
          background: '#14532D', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', fontSize: 14, fontWeight: 600, cursor: 'pointer',
        }}>Send →</button>
      </div>

      <p style={{ fontSize: 11, color: '#9CA3AF', textAlign: 'center', marginTop: 6, fontFamily: 'var(--f-mono)' }}>
        DEMO — Responses are pre-written sample answers, not live AI. Source: ICAR, PAU advisories.
      </p>
    </div>
  )
}
