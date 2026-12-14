import { useState } from 'react'
import { HardDrive, Loader2 } from 'lucide-react'
import { supabase } from '../lib/backend'

export function Login({ onLocal }: { onLocal: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMsg(null)
    const { error } =
      mode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password })
    setLoading(false)
    if (error) setMsg({ ok: false, text: error.message })
    else if (mode === 'signup') setMsg({ ok: true, text: 'Revisa el correu per confirmar el compte.' })
  }

  return (
    <div className="grid min-h-full place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <img src="/icon.svg" alt="" className="mb-6 size-12" />
        <h1 className="text-2xl font-semibold tracking-tight">El teu segon cervell</h1>
        <p className="mt-1 mb-6 text-sm text-muted">Captura, organitza i executa. Tot en un sol lloc.</p>
        <form onSubmit={submit} className="space-y-2">
          <input className="input" type="email" placeholder="Correu electrònic" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input
            className="input"
            type="password"
            placeholder="Contrasenya"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
          {msg && <p className={msg.ok ? 'text-xs text-ok' : 'text-xs text-danger'}>{msg.text}</p>}
          <button className="btn-primary w-full" disabled={loading}>
            {loading && <Loader2 size={15} className="animate-spin" />}
            {mode === 'login' ? 'Entra' : 'Crea un compte'}
          </button>
        </form>
        <button className="btn-ghost mt-1 w-full text-xs" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
          {mode === 'login' ? 'No tens compte? Registra’t' : 'Ja tens compte? Entra'}
        </button>
        <div className="my-5 flex items-center gap-3 text-[11px] text-faint">
          <div className="h-px flex-1 bg-line" /> o <div className="h-px flex-1 bg-line" />
        </div>
        <button className="btn-outline w-full" onClick={onLocal}>
          <HardDrive size={15} /> Fes-la servir sense compte (mode local)
        </button>
        <p className="mt-2 text-center text-[11px] text-faint">Les dades només es desen en aquest navegador.</p>
      </div>
    </div>
  )
}
