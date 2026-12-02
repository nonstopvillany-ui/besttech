import { useEffect, useState } from 'react'
import { api } from '../api'
import { ErrorBox, Field, msg } from '../ui'

function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="brand-big">TŐZSDEROBOT <span>2.0</span></div>
        <div className="paper-badge">PAPER mód – valós kereskedés tiltva</div>
        <h2>{title}</h2>
        {subtitle && <p className="muted">{subtitle}</p>}
        {children}
      </div>
    </div>
  )
}

export function LoginPage({ onDone }: { onDone: (next: 'mfa' | 'setup') => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError(null)
    try {
      const r = await api.login(username.trim(), password)
      onDone(r.mfa_setup_required ? 'setup' : 'mfa')
    } catch (err) { setError(msg(err)) } finally { setBusy(false) }
  }
  return (
    <AuthShell title="Tulajdonosi bejelentkezés" subtitle="Vezérlőközpont – kizárólag a tulajdonos számára.">
      <form onSubmit={submit} className="stack">
        <Field label="Felhasználónév"><input autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} autoFocus required /></Field>
        <Field label="Jelszó"><input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required /></Field>
        <ErrorBox error={error} />
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Ellenőrzés…' : 'Tovább'}</button>
      </form>
    </AuthShell>
  )
}

export function MfaPage({ onDone, onBack }: { onDone: () => void; onBack: () => void }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError(null)
    try { await api.mfaVerify(code); onDone() } catch (err) { setError(msg(err)); setCode('') } finally { setBusy(false) }
  }
  return (
    <AuthShell title="Kétlépcsős azonosítás" subtitle="Írd be a hitelesítő alkalmazásban látható 6 számjegyű kódot.">
      <form onSubmit={submit} className="stack">
        <Field label="Hitelesítő kód">
          <input className="totp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus
            value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} />
        </Field>
        <ErrorBox error={error} />
        <button className="btn btn-primary btn-block" disabled={busy || code.length !== 6}>Belépés</button>
        <button type="button" className="btn btn-link" onClick={onBack}>Vissza a bejelentkezéshez</button>
      </form>
    </AuthShell>
  )
}

export function MfaSetupPage({ onDone }: { onDone: () => void }) {
  const [setup, setSetup] = useState<{ secret: string; qr_svg: string; otpauth_uri: string } | null>(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { api.mfaSetup().then(setSetup).catch(e => setError(msg(e))) }, [])
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError(null)
    try { await api.mfaEnable(code); onDone() } catch (err) { setError(msg(err)); setCode('') } finally { setBusy(false) }
  }
  return (
    <AuthShell title="Többtényezős hitelesítés beállítása" subtitle="Az MFA kötelező. Olvasd be a QR-kódot egy hitelesítő alkalmazással (pl. Google Authenticator, Aegis, 1Password).">
      {setup && (
        <div className="stack">
          {/* A QR-kód SVG-jét a szerver generálja (segno), felhasználói bemenetet nem tartalmaz. */}
          <div className="qr" dangerouslySetInnerHTML={{ __html: setup.qr_svg }} />
          <div className="muted small">Kézi megadás esetén a titkos kulcs:</div>
          <code className="secret" data-testid="mfa-secret">{setup.secret}</code>
        </div>
      )}
      <form onSubmit={submit} className="stack" style={{ marginTop: 16 }}>
        <Field label="Az alkalmazás által mutatott kód">
          <input className="totp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
            value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} />
        </Field>
        <ErrorBox error={error} />
        <button className="btn btn-primary btn-block" disabled={busy || code.length !== 6 || !setup}>MFA bekapcsolása</button>
      </form>
    </AuthShell>
  )
}
