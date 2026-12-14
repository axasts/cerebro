import { useEffect, useRef, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { CalendarDays, CheckSquare, Command, Inbox, Layers, LogOut, Moon, Plus, StickyNote, Sun } from 'lucide-react'
import { useStore } from '../store/store'
import { QuickCapture } from './QuickCapture'
import { CommandPalette } from './CommandPalette'
import { cx } from './ui'
import { toggleTheme } from '../lib/theme'
import { today } from '../lib/date'

const NAV = [
  { to: '/', label: 'Hoy', icon: Sun, key: 'h' },
  { to: '/inbox', label: 'Inbox', icon: Inbox, key: 'i' },
  { to: '/tareas', label: 'Tareas', icon: CheckSquare, key: 't' },
  { to: '/proyectos', label: 'Proyectos', icon: Layers, key: 'p' },
  { to: '/notas', label: 'Notas', icon: StickyNote, key: 'n' },
  { to: '/calendario', label: 'Calendario', icon: CalendarDays, key: 'c' },
]

function useShortcuts() {
  const navigate = useNavigate()
  const pendingG = useRef(0)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useStore.getState()
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        s.setPalette(!s.paletteOpen)
        return
      }
      const t = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest('input, textarea, select, [contenteditable], [role=dialog]')) return
      if (s.captureOpen || s.paletteOpen) return
      const k = e.key.toLowerCase()
      if (Date.now() - pendingG.current < 1000) {
        pendingG.current = 0
        const item = NAV.find((n) => n.key === k)
        if (item) navigate(item.to)
        return
      }
      if (k === 'g') pendingG.current = Date.now()
      else if (k === 'n' || k === 'c') {
        e.preventDefault()
        s.setCapture(true)
      } else if (k === '/') {
        e.preventDefault()
        s.setPalette(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])
}

function Badge({ n, tone }: { n: number; tone?: 'danger' }) {
  if (!n) return null
  return (
    <span className={cx('ml-auto text-[11px] font-medium tabular-nums', tone === 'danger' ? 'text-danger' : 'text-faint')}>{n}</span>
  )
}

export function Layout({ onLogout }: { onLogout: () => void }) {
  useShortcuts()
  const wide = useLocation().pathname.startsWith('/calendario')
  const { captureOpen, paletteOpen, setCapture, setPalette, toasts, dismiss, email, backend } = useStore()
  const inboxN = useStore((s) => s.inbox.filter((i) => !i.procesado).length)
  const overdue = useStore((s) => s.tareas.filter((t) => !t.completada && t.fecha_limite && t.fecha_limite <= today()).length)
  const badges: Record<string, ReactNode> = {
    '/': <Badge n={overdue} tone="danger" />,
    '/inbox': <Badge n={inboxN} />,
  }

  return (
    <div className="flex h-full">
      {/* Sidebar (desktop) */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-surface/60 px-3 py-4 md:flex">
        <div className="mb-5 flex items-center gap-2 px-2">
          <img src="/icon.svg" alt="" className="size-7" />
          <span className="text-[15px] font-semibold tracking-tight">Cerebro</span>
        </div>
        <button className="btn-primary mb-2 w-full justify-start" onClick={() => setCapture(true)}>
          <Plus size={16} /> Capturar <span className="kbd ml-auto border-white/20 bg-white/15 text-current">N</span>
        </button>
        <button className="btn-outline mb-4 w-full justify-start text-muted" onClick={() => setPalette(true)}>
          <Command size={15} /> Buscar… <span className="kbd ml-auto">⌘K</span>
        </button>
        <nav className="flex flex-col gap-0.5">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cx(
                  'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition',
                  isActive ? 'bg-accent-soft font-medium text-fg' : 'text-muted hover:bg-surface-2 hover:text-fg',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={16} className={isActive ? 'text-accent' : ''} />
                  {label}
                  {badges[to]}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-1 border-t border-line pt-3">
          <div className="truncate px-2.5 text-[11px] text-faint">
            {backend?.kind === 'local' ? 'Modo local · datos en este navegador' : email}
          </div>
          <div className="flex gap-1">
            <button className="btn-ghost flex-1 justify-start text-xs" onClick={toggleTheme}>
              <Moon size={14} className="dark:hidden" />
              <Sun size={14} className="hidden dark:block" /> Tema
            </button>
            <button className="btn-ghost flex-1 justify-start text-xs" onClick={onLogout}>
              <LogOut size={14} /> Salir
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <div className={cx('mx-auto px-4 pt-6 pb-28 sm:px-8 sm:pt-10 md:pb-12', wide ? 'max-w-7xl md:pb-6' : 'max-w-4xl')}>
          <Outlet />
        </div>
      </main>

      {/* Bottom nav (mobile) */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/90 backdrop-blur-lg md:hidden">
        <div className="relative grid grid-cols-6">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cx('flex flex-col items-center gap-0.5 py-2 text-[10px]', isActive ? 'text-accent' : 'text-faint')
              }
            >
              <span className="relative">
                <Icon size={20} />
                {to === '/inbox' && inboxN > 0 && (
                  <span className="absolute -top-1 -right-2 rounded-full bg-accent px-1 text-[9px] leading-[14px] font-semibold text-accent-fg">
                    {inboxN}
                  </span>
                )}
              </span>
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
      <button
        aria-label="Capturar"
        onClick={() => setCapture(true)}
        className="fixed right-4 bottom-20 z-40 grid size-14 cursor-pointer place-items-center rounded-full bg-accent text-accent-fg shadow-lg shadow-accent/30 transition active:scale-95 md:hidden"
      >
        <Plus size={24} />
      </button>

      {captureOpen && <QuickCapture />}
      {paletteOpen && <CommandPalette />}

      <div className="fixed bottom-24 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2 md:bottom-6">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animate-pop flex items-center gap-3 rounded-xl bg-fg py-2 pr-2 pl-4 text-sm text-bg shadow-xl"
          >
            {t.text}
            {t.action ? (
              <button
                className="cursor-pointer rounded-md px-2 py-1 font-medium text-accent hover:bg-white/10"
                onClick={() => {
                  t.action!.run()
                  dismiss(t.id)
                }}
              >
                {t.action.label}
              </button>
            ) : (
              <span className="w-1" />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
