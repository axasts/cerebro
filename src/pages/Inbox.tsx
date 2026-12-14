import { useEffect, useMemo, useState } from 'react'
import { Archive, CheckSquare, Inbox as InboxIcon, StickyNote, Trash2 } from 'lucide-react'
import { useStore } from '../store/store'
import { byCreated } from '../store/hooks'
import type { InboxItem } from '../lib/types'
import { parseCapture } from '../lib/parse'
import { relativeLabel } from '../lib/date'
import { TaskEditor } from '../components/TaskEditor'
import { NoteEditor } from '../components/NoteEditor'
import { Empty, PageHeader, cx } from '../components/ui'

export default function InboxPage() {
  const { insert, update, remove } = useStore()
  const proyectos = useStore((s) => s.proyectos)
  const inbox = useStore((s) => s.inbox)
  const items = useMemo(() => inbox.filter((i) => !i.procesado).sort(byCreated).reverse(), [inbox])
  const [text, setText] = useState('')
  const [sel, setSel] = useState(0)
  const [processing, setProcessing] = useState<{ item: InboxItem; as: 'tarea' | 'nota' } | null>(null)

  const done = (item: InboxItem) => update('inbox', item.id, { procesado: true })
  const current = items[Math.min(sel, items.length - 1)]

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (processing || !current) return
      if ((e.target as HTMLElement).closest('input, textarea, select, [role=dialog]') || e.metaKey || e.ctrlKey) return
      const k = e.key.toLowerCase()
      if (k === 'arrowdown' || k === 'j') setSel((s) => Math.min(items.length - 1, s + 1))
      else if (k === 'arrowup' || k === 'k') setSel((s) => Math.max(0, s - 1))
      else if (k === 't') setProcessing({ item: current, as: 'tarea' })
      else if (k === 'o') setProcessing({ item: current, as: 'nota' })
      else if (k === 'e') void done(current)
      else if (k === 'backspace' || k === 'delete' || k === 'x') void remove('inbox', current.id, current.contenido)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div>
      <PageHeader title="Inbox" subtitle="Todo lo que capturas llega aquí. Vacíalo a menudo." />
      <form
        className="mb-6"
        onSubmit={(e) => {
          e.preventDefault()
          if (!text.trim()) return
          void insert('inbox', { contenido: text.trim(), descripcion: null, procesado: false })
          setText('')
        }}
      >
        <input className="input h-11 text-[15px]" placeholder="Apunta algo y pulsa Enter…" value={text} onChange={(e) => setText(e.target.value)} />
      </form>

      {items.length === 0 ? (
        <div className="card">
          <Empty icon={<InboxIcon size={20} />} title="Inbox vacío" hint="Mente despejada. Todo está en su sitio." />
        </div>
      ) : (
        <>
          <div className="card divide-y divide-line">
            {items.map((item, i) => (
              <div
                key={item.id}
                onClick={() => setSel(i)}
                className={cx('group flex items-start gap-3 px-4 py-3 transition', i === sel ? 'bg-accent-soft/50' : 'hover:bg-surface-2')}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm">{item.contenido}</div>
                  {item.descripcion && <div className="mt-0.5 text-xs whitespace-pre-line text-muted">{item.descripcion}</div>}
                  {item.creado_at && <div className="mt-1 text-[11px] text-faint">{relativeLabel(item.creado_at.slice(0, 10))}</div>}
                </div>
                <div className={cx('flex shrink-0 gap-0.5 transition', i === sel ? 'opacity-100' : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100')}>
                  <Action label="Convertir en tarea" k="T" onClick={() => setProcessing({ item, as: 'tarea' })}>
                    <CheckSquare size={15} />
                  </Action>
                  <Action label="Convertir en nota" k="O" onClick={() => setProcessing({ item, as: 'nota' })}>
                    <StickyNote size={15} />
                  </Action>
                  <Action label="Hecho / archivar" k="E" onClick={() => done(item)}>
                    <Archive size={15} />
                  </Action>
                  <Action label="Eliminar" k="X" danger onClick={() => remove('inbox', item.id, item.contenido)}>
                    <Trash2 size={15} />
                  </Action>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 hidden text-center text-[11px] text-faint sm:block">
            <span className="kbd">↑</span> <span className="kbd">↓</span> moverse · <span className="kbd">T</span> tarea ·{' '}
            <span className="kbd">O</span> nota · <span className="kbd">E</span> archivar · <span className="kbd">X</span> eliminar
          </p>
        </>
      )}

      {processing?.as === 'tarea' &&
        (() => {
          const p = parseCapture(processing.item.contenido, proyectos)
          return (
            <TaskEditor
              draft={{
                titulo: p.titulo || processing.item.contenido,
                descripcion: processing.item.descripcion,
                fecha_limite: p.fecha,
                prioridad: p.prioridad ?? 'normal',
                proyecto_id: p.proyecto?.id,
              }}
              onClose={() => setProcessing(null)}
              onCreated={() => done(processing.item)}
            />
          )
        })()}
      {processing?.as === 'nota' && (
        <NoteEditor
          draft={{ titulo: processing.item.contenido, contenido: processing.item.descripcion ?? '' }}
          onClose={() => setProcessing(null)}
          onCreated={() => done(processing.item)}
        />
      )}
    </div>
  )
}

function Action({ children, label, k, onClick, danger }: { children: React.ReactNode; label: string; k: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      title={`${label} (${k})`}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className={cx('btn-ghost p-2', danger && 'hover:text-danger')}
    >
      {children}
    </button>
  )
}
