import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, CalendarPlus, Coffee, Inbox, PartyPopper } from 'lucide-react'
import { recentlyDone, useStore } from '../store/store'
import { useActiveProjects, useLookup } from '../store/hooks'
import { TaskList, sortTasks } from '../components/TaskRow'
import { BlockEditor } from '../components/BlockEditor'
import { Empty, Section, cx } from '../components/ui'
import { addDays, greeting, longDate, relativeLabel, toMinutes, today } from '../lib/date'
import type { Bloque } from '../lib/types'

export default function Hoy() {
  const tareas = useStore((s) => s.tareas)
  const bloques = useStore((s) => s.bloques)
  const inboxN = useStore((s) => s.inbox.filter((i) => !i.procesado).length)
  const t = today()

  const { vencidas, hoy, proximas } = useMemo(() => {
    const visible = tareas.filter((x) => !x.completada || recentlyDone.has(x.id))
    const withDate = visible.filter((x) => x.fecha_limite).sort(sortTasks)
    return {
      vencidas: withDate.filter((x) => x.fecha_limite! < t),
      hoy: withDate.filter((x) => x.fecha_limite === t),
      proximas: withDate.filter((x) => x.fecha_limite! > t && x.fecha_limite! <= addDays(t, 7)),
    }
  }, [tareas, t])

  const pendingToday = vencidas.length + hoy.filter((x) => !x.completada).length
  const agenda = bloques.filter((b) => b.fecha === t).sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio))

  return (
    <div>
      <header className="mb-8">
        <p className="text-sm text-muted">{longDate(t)}</p>
        <h1 className="mt-0.5 text-3xl font-semibold tracking-tight">{greeting()}</h1>
        <p className="mt-2 text-sm text-muted">
          {pendingToday === 0
            ? 'No tens res pendent per avui.'
            : `Tens ${pendingToday} ${pendingToday === 1 ? 'tasca' : 'tasques'} per avui${agenda.length ? ` i ${agenda.length} ${agenda.length === 1 ? 'bloc' : 'blocs'} a l’agenda` : ''}.`}
        </p>
      </header>

      {inboxN > 0 && (
        <Link
          to="/inbox"
          className="card mb-6 flex items-center gap-3 px-4 py-3 transition hover:border-accent/50"
        >
          <div className="grid size-9 place-items-center rounded-xl bg-accent-soft text-accent">
            <Inbox size={17} />
          </div>
          <div className="flex-1">
            <div className="text-sm font-medium">
              {inboxN} {inboxN === 1 ? 'cosa' : 'coses'} per processar a l’inbox
            </div>
            <div className="text-xs text-muted">Decideix què és cadascuna: tasca, nota o a la paperera.</div>
          </div>
          <ArrowRight size={16} className="text-faint" />
        </Link>
      )}

      <div className="grid gap-x-8 lg:grid-cols-[1fr_280px]">
        <div>
          {vencidas.length > 0 && (
            <Section title="Endarrerides" count={vencidas.length}>
              <TaskList tareas={vencidas} />
            </Section>
          )}
          <Section title="Avui" count={hoy.filter((x) => !x.completada).length}>
            {hoy.length ? (
              <TaskList tareas={hoy} />
            ) : (
              <div className="card">
                <Empty
                  icon={vencidas.length ? <Coffee size={20} /> : <PartyPopper size={20} />}
                  title="No hi ha res amb data d’avui"
                  hint={<>Prem <span className="kbd">N</span> i escriu «… avui» per afegir-hi alguna cosa.</>}
                />
              </div>
            )}
          </Section>
          {proximas.length > 0 && (
            <Section title="Pròxims 7 dies" count={proximas.length}>
              <TaskList tareas={proximas} />
            </Section>
          )}
        </div>

        <aside>
          <Agenda bloques={agenda} />
          <ProjectsProgress />
        </aside>
      </div>
    </div>
  )
}

function Agenda({ bloques }: { bloques: Bloque[] }) {
  const [editing, setEditing] = useState<Bloque | 'new' | null>(null)
  const { proyecto } = useLookup()
  const now = new Date()
  const nowMin = now.getHours() * 60 + now.getMinutes()
  return (
    <Section
      title="Agenda"
      action={
        <button className="btn-ghost -my-1 p-1" title="Reserva temps" onClick={() => setEditing('new')}>
          <CalendarPlus size={14} />
        </button>
      }
    >
      <div className="card p-2">
        {bloques.length === 0 ? (
          <p className="px-2 py-3 text-xs text-muted">
            Sense blocs. <Link to="/calendari" className="text-accent">Planifica el dia →</Link>
          </p>
        ) : (
          bloques.map((b) => {
            const past = toMinutes(b.hora_fin) < nowMin
            const live = toMinutes(b.hora_inicio) <= nowMin && !past
            const p = proyecto(b.proyecto_id)
            return (
              <button
                key={b.id}
                onClick={() => setEditing(b)}
                className={cx(
                  'flex w-full cursor-pointer items-stretch gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-surface-2',
                  past && 'opacity-50',
                )}
              >
                <div className={cx('w-1 rounded-full', live ? 'bg-accent' : 'bg-line')} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{b.titulo}</div>
                  <div className="text-[11px] text-muted tabular-nums">
                    {b.hora_inicio.slice(0, 5)}–{b.hora_fin.slice(0, 5)}
                    {p && ` · ${p.nombre}`}
                    {live && <span className="ml-1 font-medium text-accent">· ara</span>}
                  </div>
                </div>
              </button>
            )
          })
        )}
      </div>
      {editing && (
        <BlockEditor
          bloque={editing === 'new' ? undefined : editing}
          draft={{ fecha: today(), hora_inicio: `${String(Math.min(22, now.getHours() + 1)).padStart(2, '0')}:00` }}
          onClose={() => setEditing(null)}
        />
      )}
    </Section>
  )
}

function ProjectsProgress() {
  const proyectos = useActiveProjects()
  const tareas = useStore((s) => s.tareas)
  const rows = proyectos
    .map((p) => {
      const ts = tareas.filter((t) => t.proyecto_id === p.id)
      const next = ts.filter((t) => !t.completada && t.fecha_limite).sort(sortTasks)[0]
      return { p, total: ts.length, done: ts.filter((t) => t.completada).length, next }
    })
    .filter((r) => r.total > r.done)
    .sort((a, b) => (a.next?.fecha_limite ?? '9').localeCompare(b.next?.fecha_limite ?? '9'))
    .slice(0, 5)
  if (!rows.length) return null
  return (
    <Section title="En marxa" action={<Link to="/projectes" className="text-[11px] text-muted hover:text-fg">Mostra’ls tots</Link>}>
      <div className="card divide-y divide-line">
        {rows.map(({ p, total, done, next }) => (
          <Link key={p.id} to={`/projectes/${p.id}`} className="block px-3 py-2.5 transition hover:bg-surface-2">
            <div className="flex items-center gap-2 text-sm">
              <span>{p.icono}</span>
              <span className="flex-1 truncate">{p.nombre}</span>
              <span className="text-[11px] text-faint tabular-nums">
                {done}/{total}
              </span>
            </div>
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full bg-accent" style={{ width: `${(done / total) * 100}%` }} />
            </div>
            {next && (
              <div className="mt-1 truncate text-[11px] text-muted">
                Següent: {next.titulo} · {relativeLabel(next.fecha_limite!)}
              </div>
            )}
          </Link>
        ))}
      </div>
    </Section>
  )
}
