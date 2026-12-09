import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) { return { error } }

  componentDidCatch(error, info) {
    console.error('LEYCORE crash:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children
    const e = this.state.error
    return (
      <div style={{
        minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24,
        background: '#0A0710', color: '#ECE6F2', fontFamily: 'Inter, system-ui, sans-serif',
      }}>
        <div style={{
          maxWidth: 620, width: '100%', padding: 24, borderRadius: 16,
          border: '1px solid #93273A', background: '#17101F',
        }}>
          <div style={{ fontFamily: 'monospace', fontSize: 11, letterSpacing: '.16em', color: '#B03A4C', textTransform: 'uppercase' }}>
            сбой рендера
          </div>
          <h2 style={{ margin: '10px 0 0', fontSize: 20, fontWeight: 800 }}>
            Раздел упал, но сайт жив
          </h2>
          <pre style={{
            marginTop: 14, padding: 12, borderRadius: 10, overflowX: 'auto',
            background: '#0A0710', border: '1px solid #2C2238',
            fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: '#C8628A', whiteSpace: 'pre-wrap',
          }}>
            {String(e?.message || e)}
          </pre>
          <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
            <button
              onClick={() => this.setState({ error: null })}
              style={{
                padding: '10px 16px', borderRadius: 10, cursor: 'pointer', fontWeight: 700,
                border: '1px solid #4A2A73', color: '#fff',
                background: 'linear-gradient(180deg,#8257BE,#6C3FA3)',
              }}
            >
              Попробовать снова
            </button>
            <button
              onClick={() => { window.location.href = import.meta.env.BASE_URL || '/' }}
              style={{
                padding: '10px 16px', borderRadius: 10, cursor: 'pointer', fontWeight: 700,
                border: '1px solid #2C2238', color: '#ECE6F2', background: '#1F1729',
              }}
            >
              На главную
            </button>
          </div>
        </div>
      </div>
    )
  }
}