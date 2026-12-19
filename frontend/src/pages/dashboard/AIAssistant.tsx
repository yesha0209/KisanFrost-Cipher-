import { useState, useRef, useEffect } from 'react'
import { Send, Snowflake } from 'lucide-react'

const C = { greenDark: '#1a3d2b', greenMid: '#1a7f3c', border: '#e0e5e0', white: '#ffffff', sage: '#f0f4f0' }

interface Message {
  id: number
  role: 'assistant' | 'user'
  text: string
}

const MOCK_RESPONSES: Record<string, string> = {
  'Is frost likely?':
    'Based on the sample data for Ludhiana, overnight temperatures are forecast to drop to around 2°C — that is HIGH frost risk. Wheat and Mustard crops in sensitive stages can be affected. Walk your fields before dusk and consider protective measures.',
  'What should I check before irrigating?':
    'Before irrigating, check the overnight low forecast. If temperatures are expected to drop below 4°C, avoid evening flood irrigation as it can lower soil temperature and increase frost injury risk. Morning irrigation after a cold night can help crops recover gently.',
  'How do I inspect for cold damage?':
    'Inspect your fields at dawn, the coldest point of the day. Look for water-soaked, limp or silvery patches on leaves — these are early signs of frost burn. On Mustard flowers, check for wilted or transparent petals. Document any affected areas to assess yield impact.',
  default:
    'That\'s a good question. For your Wheat (Vegetative) and Mustard (Flowering) crops in Ludhiana, the key winter care steps are: keep soil moisture adequate, avoid late-evening irrigation during cold spells, and inspect fields at dawn for early frost damage signs. For specific guidance, refer to your state\'s IMD Agromet advisory.',
}

const SUGGESTIONS = [
  'Is frost likely?',
  'What should I check before irrigating?',
  'How do I inspect for cold damage?',
]

const INITIAL_MESSAGE: Message = {
  id: 0,
  role: 'assistant',
  text: 'Hello! I\'m your KisanFrost guide. I can answer common winter crop-care questions for your registered crops — Wheat and Mustard — in Ludhiana district.\n\nThis is a guided preview with sample responses. Try one of the suggested questions below, or type your own.',
}

export default function AIAssistant() {
  const [language, setLanguage] = useState('English')
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE])
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function handleSend(text?: string) {
    const q = (text ?? input).trim()
    if (!q) return

    const userMsg: Message = { id: Date.now(), role: 'user', text: q }
    setMessages(m => [...m, userMsg])
    setInput('')

    setTimeout(() => {
      const reply = MOCK_RESPONSES[q] ?? MOCK_RESPONSES.default
      setMessages(m => [...m, { id: Date.now() + 1, role: 'assistant', text: reply }])
    }, 700)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 700, color: '#1a1a1a' }}>
            AI farming assistant
          </h1>
          <p style={{ fontSize: 13.5, color: '#777', marginTop: 4 }}>
            A multilingual chat for common winter crop-care questions.
          </p>
        </div>
        {/* Language dropdown */}
        <div style={{ display: 'flex', flex: 'row', alignItems: 'center', gap: 8 }}>
          <label style={{ fontSize: 12.5, fontWeight: 600, color: '#555' }}>Chat language</label>
          <select
            value={language}
            onChange={e => setLanguage(e.target.value)}
            style={{
              padding: '8px 12px', border: `1px solid ${C.border}`, borderRadius: 8,
              fontSize: 13, background: C.white, cursor: 'pointer',
              fontFamily: 'Inter, sans-serif', outline: 'none',
            }}
          >
            <option value="English">English</option>
            <option value="Hindi">हिन्दी</option>
            <option value="Punjabi">ਪੰਜਾਬੀ</option>
          </select>
        </div>
      </div>

      {/* Chat container */}
      <div style={{
        background: C.white,
        borderRadius: 14,
        border: `1px solid ${C.border}`,
        display: 'flex',
        flexDirection: 'column',
        minHeight: 520,
        overflow: 'hidden',
      }}>
        {/* Chat header */}
        <div style={{
          padding: '14px 20px',
          borderBottom: `1px solid ${C.border}`,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          background: C.greenDark,
        }}>
          <div style={{ background: 'rgba(126,200,227,0.2)', borderRadius: 8, padding: 7, display: 'flex' }}>
            <Snowflake size={18} color="#7ec8e3" strokeWidth={1.8} />
          </div>
          <div>
            <p style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>KisanFrost guide</p>
            <p style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.55)' }}>Guided preview · Sample responses</p>
          </div>
        </div>

        {/* Suggested questions */}
        <div style={{ padding: '12px 20px', borderBottom: `1px solid ${C.border}`, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {SUGGESTIONS.map(s => (
            <button
              key={s}
              onClick={() => handleSend(s)}
              style={{
                padding: '6px 14px', borderRadius: 20,
                border: `1px solid ${C.border}`,
                background: C.sage, color: C.greenDark,
                fontSize: 12.5, fontWeight: 500, cursor: 'pointer',
                fontFamily: 'Inter, sans-serif',
              }}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {messages.map(msg => (
            <div
              key={msg.id}
              style={{
                display: 'flex',
                justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              }}
            >
              {msg.role === 'assistant' && (
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: C.greenDark, display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: 8, flexShrink: 0, marginTop: 2 }}>
                  <Snowflake size={13} color="#7ec8e3" strokeWidth={2} />
                </div>
              )}
              <div style={{
                maxWidth: '72%',
                background: msg.role === 'user' ? C.greenDark : C.sage,
                color: msg.role === 'user' ? '#fff' : '#1a1a1a',
                borderRadius: msg.role === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                padding: '10px 14px',
                fontSize: 13.5,
                lineHeight: 1.65,
                whiteSpace: 'pre-wrap',
              }}>
                {msg.text}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Input bar */}
        <div style={{
          padding: '12px 16px',
          borderTop: `1px solid ${C.border}`,
          display: 'flex',
          gap: 8,
          alignItems: 'flex-end',
          background: '#fafafa',
        }}>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about frost, irrigation or winter crop care"
            rows={1}
            style={{
              flex: 1,
              resize: 'none',
              border: `1px solid ${C.border}`,
              borderRadius: 10,
              padding: '10px 14px',
              fontSize: 13.5,
              fontFamily: 'Inter, sans-serif',
              outline: 'none',
              lineHeight: 1.5,
              background: C.white,
              color: '#1a1a1a',
            }}
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim()}
            style={{
              background: input.trim() ? C.greenDark : '#ccc',
              color: '#fff',
              border: 'none',
              borderRadius: 10,
              padding: '10px 14px',
              cursor: input.trim() ? 'pointer' : 'default',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.15s',
            }}
          >
            <Send size={16} strokeWidth={2} />
          </button>
        </div>
      </div>
    </div>
  )
}
