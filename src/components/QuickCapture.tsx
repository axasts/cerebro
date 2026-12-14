import { useMemo, useState } from 'react'
import { CalendarDays, CheckSquare, Flag, FolderKanban, Hash, Inbox, StickyNote } from 'lucide-react'
import { useStore } from '../store/store'
import { useActiveProjects } from '../store/hooks'
import { parseCapture } from '../lib/parse'
import { relativeLabel } from '../lib/date'
import { Modal, Segmented, cx, prioLabel } from './ui'

type Mode = 'inbox' | 'tarea' | 'nota'

/** Global capture (press N anywhere). Parses natural language for tasks. */
export function QuickCapture() {
  const { insert, setCapture, toast } = useStore()
  const proyectos = useActiveProjects()
  const [text, setText] = useState('')
  const [detail, setDetail] = useState('')
  const [mode, setMode] = useState<Mode>('inbox')
  const parsed = useMemo(() => parseCapture(text, proyectos), [text, proyectos])
  const hasMeta = !!(parsed.fecha || parsed.prioridad || parsed.proyecto || parsed.etiquetas.length)
  const effective: Mode = mode === 'inbox' && hasMeta ? 'tarea' : mode

  const close = () => setCapture(false)
  const save = async () => {
    if (!text.trim()) return
    close()
    if (effective === 'inbox') {
      await insert('inbox', { contenido: text.trim(), descripcion: detail.trim() || null, procesado: false })
      toast('Desat a l’inbox')
    } else if (effective === 'tarea') {
      await insert('tareas', {
        titulo: parsed.titulo || text.trim(),
        descripcion: detail.trim() || null,
        prioridad: parsed.prioridad ?? 'normal',
        fecha_limite: parsed.fecha,
        proyecto_id: parsed.proyecto?.id ?? null,
        completada: false,
      })
      toast('Tasca creada')
    } else {
      await insert('notas', {
        titulo: parsed.titulo || text.trim(),
        contenido: detail,
        etiquetas: parsed.etiquetas,
        proyecto_id: parsed.proyecto?.id ?? null,
        area_id: parsed.proyecto?.area_id ?? null,
        url: null,
      })
      toast('Nota creada')
    }
  }

  return (
    <Modal onClose={close}>
      <form
        className="pt-4"
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Tab' && !e.shiftKey && e.target instanceof HTMLInputElement) {
            e.preventDefault()
            setMode((m) => (m === 'inbox' ? 'tarea' : m === 'tarea' ? 'nota' : 'inbox'))
          }
        }}
      >
        <div className="mb-3 flex items-center justify-between">
          <Segmented
            value={effective}
            onChange={setMode}
            options={[
              { value: 'inbox', label: <span className="flex items-center gap-1"><Inbox size={12} /> Inbox</span> },
              { value: 'tarea', label: <span className="flex items-center gap-1"><CheckSquare size={12} /> Tasca</span> },
              { value: 'nota', label: <span className="flex items-center gap-1"><StickyNote size={12} /> Nota</span> },
            ]}
          />
          <span className="hidden text-[11px] text-faint sm:inline">
            <span className="kbd">Tab</span> canvia el tipus
          </span>
        </div>
        <input
          className="w-full bg-transparent py-1 text-lg outline-none placeholder:text-faint"
          placeholder="Què et ronda pel cap?"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <textarea
          className="mt-1 w-full resize-none bg-transparent text-sm text-muted outline-none placeholder:text-faint"
          rows={2}
          placeholder="Detalls (opcional)"
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
        />
        <div className="mt-2 flex min-h-6 flex-wrap items-center gap-1.5">
          {effective !== 'inbox' && hasMeta ? (
            <>
              {parsed.fecha && (
                <span className="chip bg-warn/12 text-warn">
                  <CalendarDays size={11} /> {relativeLabel(parsed.fecha)}
                </span>
              )}
              {parsed.prioridad && (
                <span className={cx('chip', parsed.prioridad === 'alta' ? 'bg-danger/12 text-danger' : 'bg-surface-2 text-muted')}>
                  <Flag size={11} /> {prioLabel(parsed.prioridad)}
                </span>
              )}
              {parsed.proyecto && (
                <span className="chip bg-accent-soft text-accent">
                  <FolderKanban size={11} /> {parsed.proyecto.nombre}
                </span>
              )}
              {parsed.etiquetas.map((t) => (
                <span key={t} className="chip bg-surface-2 text-muted">
                  <Hash size={11} /> {t}
                </span>
              ))}
            </>
          ) : (
            <span className="text-[11px] text-faint">
              Prova: <i>demà</i>, <i>divendres</i>, <i>25/12</i>, <i>!alta</i>, <i>+projecte</i>, <i>#etiqueta</i>
            </span>
          )}
        </div>
        <div className="mt-4 flex items-center justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={close}>
            Cancel·la
          </button>
          <button type="submit" className="btn-primary" disabled={!text.trim()}>
            Desa <span className="kbd border-white/20 bg-white/15 text-current">↵</span>
          </button>
        </div>
      </form>
    </Modal>
  )
}
