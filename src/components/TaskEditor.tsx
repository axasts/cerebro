import { useState } from 'react'
import { CalendarClock, Trash2 } from 'lucide-react'
import { useStore } from '../store/store'
import type { Prioridad, Tarea } from '../lib/types'
import { Field, Modal, Segmented } from './ui'
import { ProjectSelect } from './Selects'
import { BlockEditor } from './BlockEditor'
import { addDays, today } from '../lib/date'

export interface TaskDraft {
  titulo?: string
  descripcion?: string | null
  prioridad?: Prioridad
  fecha_limite?: string | null
  proyecto_id?: string | null
}

/** Create (no `tarea`) or edit a task. `onCreated` lets the inbox mark its item as processed. */
export function TaskEditor({
  tarea,
  draft,
  onClose,
  onCreated,
}: {
  tarea?: Tarea
  draft?: TaskDraft
  onClose: () => void
  onCreated?: (t: Tarea) => void
}) {
  const { insert, update, remove } = useStore()
  const src = tarea ?? draft ?? {}
  const [titulo, setTitulo] = useState(src.titulo ?? '')
  const [descripcion, setDescripcion] = useState(src.descripcion ?? '')
  const [prioridad, setPrioridad] = useState<Prioridad>(src.prioridad ?? 'normal')
  const [fecha, setFecha] = useState(src.fecha_limite ?? '')
  const [proyecto, setProyecto] = useState(src.proyecto_id ?? '')
  const [scheduling, setScheduling] = useState(false)

  const save = async () => {
    if (!titulo.trim()) return
    const data = {
      titulo: titulo.trim(),
      descripcion: descripcion.trim() || null,
      prioridad,
      fecha_limite: fecha || null,
      proyecto_id: proyecto || null,
    }
    if (tarea) {
      void update('tareas', tarea.id, data)
      onClose()
    } else {
      onClose()
      const t = await insert('tareas', { ...data, completada: false })
      if (t) onCreated?.(t)
    }
  }

  if (scheduling && tarea)
    return (
      <BlockEditor
        draft={{ titulo: tarea.titulo, tarea_id: tarea.id, proyecto_id: tarea.proyecto_id, fecha: tarea.fecha_limite ?? today() }}
        onClose={onClose}
      />
    )

  return (
    <Modal
      title={tarea ? 'Editar tarea' : 'Nueva tarea'}
      onClose={onClose}
      footer={
        <>
          {tarea && (
            <>
              <button
                className="btn-ghost text-danger"
                onClick={() => {
                  void remove('tareas', tarea.id, tarea.titulo)
                  onClose()
                }}
              >
                <Trash2 size={15} />
              </button>
              <button className="btn-ghost" onClick={() => setScheduling(true)} title="Reservar tiempo en el calendario">
                <CalendarClock size={15} /> Planificar
              </button>
            </>
          )}
          <div className="flex-1" />
          <button className="btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn-primary" onClick={save} disabled={!titulo.trim()}>
            Guardar
          </button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        <input
          className="w-full bg-transparent py-1 text-lg font-medium outline-none placeholder:text-faint"
          placeholder="¿Qué hay que hacer?"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
        />
        <textarea
          className="input mt-2 min-h-20 resize-y"
          placeholder="Notas, enlaces, contexto…"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
        />
        <Field label="Prioridad">
          <Segmented
            value={prioridad}
            onChange={setPrioridad}
            options={[
              { value: 'baja', label: 'Baja' },
              { value: 'normal', label: 'Normal' },
              { value: 'alta', label: 'Alta' },
            ]}
          />
        </Field>
        <Field label="Fecha límite">
          <div className="flex flex-wrap items-center gap-2">
            <input type="date" className="input w-auto" value={fecha} onChange={(e) => setFecha(e.target.value)} />
            {[
              ['Hoy', today()],
              ['Mañana', addDays(today(), 1)],
              ['+1 sem', addDays(today(), 7)],
            ].map(([l, v]) => (
              <button key={l} type="button" className="btn-outline px-2 py-1 text-xs" onClick={() => setFecha(v)}>
                {l}
              </button>
            ))}
            {fecha && (
              <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => setFecha('')}>
                Quitar
              </button>
            )}
          </div>
        </Field>
        <Field label="Proyecto">
          <ProjectSelect value={proyecto} onChange={setProyecto} />
        </Field>
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
