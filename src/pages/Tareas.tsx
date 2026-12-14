import { useMemo, useState } from 'react'
import { CheckSquare, Search } from 'lucide-react'
import { recentlyDone, useStore } from '../store/store'
import { useActiveProjects } from '../store/hooks'
import { TaskList, sortTasks } from '../components/TaskRow'
import { ProjectSelect } from '../components/Selects'
import { Empty, PageHeader, Section, Segmented, prioLabel } from '../components/ui'
import { parseCapture } from '../lib/parse'
import { addDays, relativeLabel, startOfWeek, today } from '../lib/date'
import type { Prioridad, Tarea } from '../lib/types'

type View = 'pendientes' | 'hechas'

export default function Tareas() {
  const tareas = useStore((s) => s.tareas)
  const insert = useStore((s) => s.insert)
  const proyectos = useActiveProjects()
  const [view, setView] = useState<View>('pendientes')
  const [q, setQ] = useState('')
  const [proyecto, setProyecto] = useState('')
  const [prio, setPrio] = useState<'' | Prioridad>('')
  const [text, setText] = useState('')
  const parsed = useMemo(() => parseCapture(text, proyectos), [text, proyectos])

  const filtered = useMemo(() => {
    const nq = q.toLowerCase()
    return tareas
      .filter((t) => (view === 'hechas' ? t.completada : !t.completada || recentlyDone.has(t.id)))
      .filter((t) => !proyecto || t.proyecto_id === proyecto)
      .filter((t) => !prio || t.prioridad === prio)
      .filter((t) => !nq || t.titulo.toLowerCase().includes(nq) || (t.descripcion ?? '').toLowerCase().includes(nq))
      .sort(sortTasks)
  }, [tareas, view, q, proyecto, prio])

  const groups = useMemo(() => {
    if (view === 'hechas') return [{ title: 'Completades', items: filtered.slice().reverse() }]
    const t = today()
    const endWeek = addDays(startOfWeek(t), 6)
    const g: Record<string, Tarea[]> = { Endarrerides: [], Avui: [], Demà: [], 'Aquesta setmana': [], 'Més endavant': [], 'Sense data': [] }
    for (const x of filtered) {
      const f = x.fecha_limite
      if (!f) g['Sense data'].push(x)
      else if (f < t) g.Endarrerides.push(x)
      else if (f === t) g.Avui.push(x)
      else if (f === addDays(t, 1)) g['Demà'].push(x)
      else if (f <= endWeek) g['Aquesta setmana'].push(x)
      else g['Més endavant'].push(x)
    }
    return Object.entries(g).filter(([, v]) => v.length).map(([title, items]) => ({ title, items }))
  }, [filtered, view])

  const add = (e: React.FormEvent) => {
    e.preventDefault()
    if (!parsed.titulo) return
    void insert('tareas', {
      titulo: parsed.titulo,
      prioridad: parsed.prioridad ?? 'normal',
      fecha_limite: parsed.fecha,
      proyecto_id: parsed.proyecto?.id ?? (proyecto || null),
      descripcion: null,
      completada: false,
    })
    setText('')
  }

  const pending = tareas.filter((t) => !t.completada).length

  return (
    <div>
      <PageHeader
        title="Tasques"
        subtitle={`${pending} pendents`}
        actions={
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: 'pendientes', label: 'Pendents' },
              { value: 'hechas', label: 'Fetes' },
            ]}
          />
        }
      />

      <form onSubmit={add} className="mb-3">
        <input
          className="input h-11 text-[15px]"
          placeholder="Nova tasca… (p. ex.: «Enviar factura divendres !alta +web»)"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {text && (parsed.fecha || parsed.proyecto || parsed.prioridad) && (
          <p className="mt-1.5 px-1 text-[11px] text-muted">
            → <b className="font-medium text-fg">{parsed.titulo}</b>
            {parsed.fecha && ` · ${relativeLabel(parsed.fecha)}`}
            {parsed.prioridad && ` · ${prioLabel(parsed.prioridad)}`}
            {parsed.proyecto && ` · ${parsed.proyecto.nombre}`}
          </p>
        )}
      </form>

      <div className="mb-6 flex flex-wrap gap-2">
        <div className="relative min-w-40 flex-1">
          <Search size={14} className="absolute top-1/2 left-3 -translate-y-1/2 text-faint" />
          <input className="input pl-8" placeholder="Filtra…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="w-full sm:w-52">
          <ProjectSelect value={proyecto} onChange={setProyecto} />
        </div>
        <select className="input w-auto" value={prio} onChange={(e) => setPrio(e.target.value as Prioridad | '')}>
          <option value="">Qualsevol prioritat</option>
          <option value="alta">Alta</option>
          <option value="normal">Normal</option>
          <option value="baja">Baixa</option>
        </select>
      </div>

      {groups.length === 0 ? (
        <div className="card">
          <Empty
            icon={<CheckSquare size={20} />}
            title={view === 'hechas' ? 'Encara no has completat res' : 'No hi ha tasques pendents'}
            hint={q || proyecto || prio ? 'Prova de treure els filtres.' : undefined}
          />
        </div>
      ) : (
        groups.map((g) => (
          <Section key={g.title} title={g.title} count={g.items.length}>
            <TaskList tareas={g.items} hideProject={!!proyecto} />
          </Section>
        ))
      )}
    </div>
  )
}
