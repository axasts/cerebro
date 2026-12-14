import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Archive, ArchiveRestore, ArrowLeft, CalendarDays, FileText, Pencil, Plus, Trash2 } from 'lucide-react'
import { recentlyDone, useStore } from '../store/store'
import { useLookup } from '../store/hooks'
import { TaskList, sortTasks } from '../components/TaskRow'
import { ProjectEditor } from '../components/ParaEditors'
import { NoteEditor } from '../components/NoteEditor'
import { NoteCard } from './Notas'
import { Empty, Section } from '../components/ui'
import { parseCapture } from '../lib/parse'
import { relativeLabel, today } from '../lib/date'
import type { Nota } from '../lib/types'

export default function ProyectoPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { update, remove, insert } = useStore()
  const p = useStore((s) => s.proyectos.find((x) => x.id === id))
  const tareas = useStore((s) => s.tareas)
  const notas = useStore((s) => s.notas)
  const bloques = useStore((s) => s.bloques)
  const { area } = useLookup()
  const [editing, setEditing] = useState(false)
  const [showDone, setShowDone] = useState(false)
  const [note, setNote] = useState<Nota | 'new' | null>(null)
  const [text, setText] = useState('')

  const ts = useMemo(() => tareas.filter((t) => t.proyecto_id === id).sort(sortTasks), [tareas, id])
  const open = ts.filter((t) => !t.completada || recentlyDone.has(t.id))
  const done = ts.filter((t) => t.completada && !recentlyDone.has(t.id))
  const ns = notas.filter((n) => n.proyecto_id === id)
  const upcoming = bloques
    .filter((b) => b.proyecto_id === id && b.fecha >= today())
    .sort((a, b) => (a.fecha + a.hora_inicio).localeCompare(b.fecha + b.hora_inicio))
    .slice(0, 4)

  if (!p)
    return (
      <div className="card">
        <Empty icon={<FileText size={20} />} title="No s’ha trobat el projecte" hint={<Link className="text-accent" to="/projectes">Torna als projectes</Link>} />
      </div>
    )

  const a = area(p.area_id)
  const archived = p.estado === 'cerrado'
  const pct = ts.length ? Math.round(((ts.length - ts.filter((t) => !t.completada).length) / ts.length) * 100) : 0

  const addTask = (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = parseCapture(text, [])
    if (!parsed.titulo) return
    void insert('tareas', {
      titulo: parsed.titulo,
      prioridad: parsed.prioridad ?? 'normal',
      fecha_limite: parsed.fecha,
      proyecto_id: p.id,
      descripcion: null,
      completada: false,
    })
    setText('')
  }

  return (
    <div>
      <Link to={a ? `/projectes?area=${a.id}` : '/projectes'} className="mb-4 inline-flex items-center gap-1 text-xs text-muted hover:text-fg">
        <ArrowLeft size={13} /> {a ? `${a.icono} ${a.nombre}` : 'Projectes'}
      </Link>
      <header className="mb-6 flex flex-wrap items-start gap-4">
        <span className="text-4xl leading-none">{p.icono ?? '📋'}</span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {p.nombre}
            {archived && <span className="chip ml-2 bg-surface-2 align-middle text-muted">Arxivat</span>}
          </h1>
          {p.descripcion && <p className="mt-1 text-sm text-muted">{p.descripcion}</p>}
          <div className="mt-3 flex items-center gap-3">
            <div className="h-1.5 w-40 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-xs text-muted tabular-nums">{pct}%</span>
          </div>
        </div>
        <div className="flex gap-1">
          <button className="btn-ghost p-2" title="Edita" onClick={() => setEditing(true)}>
            <Pencil size={15} />
          </button>
          <button
            className="btn-ghost p-2"
            title={archived ? 'Reobre' : 'Arxiva (projecte acabat)'}
            onClick={() => update('proyectos', p.id, { estado: archived ? 'activo' : 'cerrado' })}
          >
            {archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
          </button>
          <button
            className="btn-ghost p-2 hover:text-danger"
            title="Elimina"
            onClick={() => {
              if (confirm(`Vols eliminar «${p.nombre}»?`)) {
                void remove('proyectos', p.id, p.nombre)
                navigate('/projectes')
              }
            }}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </header>

      <div className="grid gap-x-8 lg:grid-cols-[1fr_260px]">
        <div>
          <Section title="Tasques" count={open.filter((t) => !t.completada).length}>
            <form onSubmit={addTask} className="mb-2">
              <input className="input" placeholder="Afegeix una tasca… (admet «demà», «!alta»)" value={text} onChange={(e) => setText(e.target.value)} />
            </form>
            {open.length > 0 ? (
              <TaskList tareas={open} hideProject />
            ) : (
              <p className="px-1 py-2 text-xs text-muted">No hi ha tasques pendents. Quin és el següent pas?</p>
            )}
            {done.length > 0 && (
              <>
                <button className="btn-ghost mt-2 px-2 py-1 text-xs" onClick={() => setShowDone(!showDone)}>
                  {showDone ? 'Amaga' : 'Mostra'} {done.length} completades
                </button>
                {showDone && <TaskList tareas={done} hideProject />}
              </>
            )}
          </Section>
        </div>
        <aside>
          {upcoming.length > 0 && (
            <Section title="Temps reservat">
              <div className="card divide-y divide-line">
                {upcoming.map((b) => (
                  <Link key={b.id} to="/calendari" className="flex items-center gap-2 px-3 py-2 text-xs hover:bg-surface-2">
                    <CalendarDays size={13} className="text-faint" />
                    <span className="flex-1 truncate">{b.titulo}</span>
                    <span className="text-muted tabular-nums">
                      {relativeLabel(b.fecha)} {b.hora_inicio.slice(0, 5)}
                    </span>
                  </Link>
                ))}
              </div>
            </Section>
          )}
          <Section
            title="Notes"
            count={ns.length}
            action={
              <button className="btn-ghost -my-1 p-1" onClick={() => setNote('new')} title="Nova nota">
                <Plus size={14} />
              </button>
            }
          >
            <div className="grid gap-2">
              {ns.map((n) => (
                <NoteCard key={n.id} n={n} onOpen={() => setNote(n)} compact />
              ))}
              {ns.length === 0 && <p className="px-1 text-xs text-muted">Encara no hi ha notes.</p>}
            </div>
          </Section>
        </aside>
      </div>

      {editing && <ProjectEditor proyecto={p} onClose={() => setEditing(false)} />}
      {note && (
        <NoteEditor
          nota={note === 'new' ? undefined : note}
          draft={{ proyecto_id: p.id, area_id: p.area_id }}
          onClose={() => setNote(null)}
        />
      )}
    </div>
  )
}
