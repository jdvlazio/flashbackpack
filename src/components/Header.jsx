import { PROFILE } from '../data/countries.js'

const word = { fontFamily: 'var(--font-display)', fontSize: 'clamp(1.8rem,5vw,3.2rem)', fontWeight: 900, letterSpacing: '-0.02em', lineHeight: 1 }

export default function Header() {
  return (
    <header style={{ padding: '32px 24px 8px', textAlign: 'center' }}>
      <div style={{ display: 'inline-block', marginBottom: '0.5rem' }}>
        <span style={{ ...word, color: 'var(--fg)' }}>FLASH</span>
        <span style={{ ...word, color: 'var(--accent)' }}>BACK</span>
        <span style={{ ...word, color: 'var(--fg)' }}>PACK</span>
      </div>
      <p style={{ fontSize: '15px', lineHeight: 1.4, color: 'var(--c-muted-2)', letterSpacing: '0.02em', margin: '8px 0 0' }}>
        {PROFILE.name}
      </p>
    </header>
  )
}
