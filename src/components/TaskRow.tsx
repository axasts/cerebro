import { useState } from 'react'
import { AlignLeft } from 'lucide-react'
import type { Tarea } from '../lib/types'
import { useStore } from '../store/store'
import { useLookup } from '../store/hooks'
import { Checkbox, DateChip, PrioChip, cx } from './ui'
import { TaskEditor } from './TaskEditor'

export function TaskRow({ tarea, hideProject }: { tarea: Tarea; hideProject?: boolean }) {
  const update = useStore((s) => s.update)
  const { proyecto } = useLookup()
  const [open, setOpen] = useState(false)
  const p = proyecto(tarea.proyecto_id)
  return (
    <>
      <div
        onClick={() => setOpen(true)}
        className="group flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 transition hover:bg-surface-2"
      >
        <div className="pt-px">
          <Checkbox
            checked={tarea.completada}
            prio={tarea.prioridad}
            onChange={() => update('tareas', tarea.id, { completada: !tarea.completada })}
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className={cx('text-sm leading-5', tarea.completada && 'text-faint line-through')}>{tarea.titulo}</div>
          {(p && !hideProject) || tarea.descripcion ? (
            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted">
              {tarea.descripcion && <AlignLeft size={11} className="text-faint" />}
              {p && !hideProject && (
                <span className="truncate">
                  {p.icono} {p.nombre}
                </span>
              )}
            </div>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-2 pt-0.5">
          <PrioChip p={tarea.prioridad} />
          {tarea.fecha_limite && <DateChip date={tarea.fecha_limite} done={tarea.completada} />}
        </div>
      </div>
      {open && <TaskEditor tarea={tarea} onClose={() => setOpen(false)} />}
    </>
  )
}

export function TaskList({ tareas, hideProject }: { tareas: Tarea[]; hideProject?: boolean }) {
  return (
    <div className="card p-1">
      {tareas.map((t) => (
        <TaskRow key={t.id} tarea={t} hideProject={hideProject} />
      ))}
    </div>
  )
}

const prioRank = { alta: 0, normal: 1, baja: 2 }
export const sortTasks = (a: Tarea, b: Tarea) =>
  (a.fecha_limite ?? '9999').localeCompare(b.fecha_limite ?? '9999') ||
  prioRank[a.prioridad] - prioRank[b.prioridad] ||
  (a.creado_at ?? '').localeCompare(b.creado_at ?? '')
