import { useEffect, useState } from 'react'
import { Route, Routes } from 'react-router'
import { Loader2 } from 'lucide-react'
import type { Session } from '@supabase/supabase-js'
import { hasLocalData, localBackend, supabase, supabaseBackend } from './lib/backend'
import { seedLocal } from './lib/seed'
import { useStore } from './store/store'
import { Layout } from './components/Layout'
import { Login } from './components/Login'
import Hoy from './pages/Hoy'
import InboxPage from './pages/Inbox'
import Tareas from './pages/Tareas'
import Proyectos from './pages/Proyectos'
import ProyectoPage from './pages/Proyecto'
import Notas from './pages/Notas'
import Calendario from './pages/Calendario'

const MODE_KEY = 'cerebro:mode'

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [local, setLocal] = useState(() => localStorage.getItem(MODE_KEY) === 'local')
  const { status, error, connect, disconnect } = useStore()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id
  useEffect(() => {
    if (local) {
      const b = localBackend()
      const seeded = hasLocalData()
      void (seeded ? Promise.resolve() : seedLocal(b)).then(() => connect(b, null))
    } else if (userId) {
      void connect(supabaseBackend(userId), session?.user.email ?? null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local, userId])

  const logout = async () => {
    disconnect()
    if (local) {
      localStorage.removeItem(MODE_KEY)
      setLocal(false)
    } else await supabase.auth.signOut()
  }

  if (!local && session === undefined) return <Splash />
  if (!local && !session)
    return (
      <Login
        onLocal={() => {
          localStorage.setItem(MODE_KEY, 'local')
          setLocal(true)
        }}
      />
    )
  if (status === 'error')
    return (
      <div className="grid h-full place-items-center p-6 text-center">
        <div>
          <p className="font-medium">No se han podido cargar los datos</p>
          <p className="mt-1 text-sm text-muted">{error}</p>
          <button className="btn-outline mt-4" onClick={logout}>
            Volver
          </button>
        </div>
      </div>
    )
  if (status !== 'ready') return <Splash />

  return (
    <Routes>
      <Route element={<Layout onLogout={logout} />}>
        <Route index element={<Hoy />} />
        <Route path="inbox" element={<InboxPage />} />
        <Route path="tareas" element={<Tareas />} />
        <Route path="proyectos" element={<Proyectos />} />
        <Route path="proyectos/:id" element={<ProyectoPage />} />
        <Route path="notas" element={<Notas />} />
        <Route path="calendario" element={<Calendario />} />
        <Route path="*" element={<Hoy />} />
      </Route>
    </Routes>
  )
}

function Splash() {
  return (
    <div className="grid h-full place-items-center">
      <Loader2 className="animate-spin text-faint" />
    </div>
  )
}
