import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import {
  CalendarDays, CheckSquare, FileText, FolderKanban, Inbox, Layers, Moon, Plus, Search, StickyNote, Sun,
} from 'lucide-react'
import { useStore } from '../store/store'
import type { Nota, Tarea } from '../lib/types'
import { TaskEditor } from './TaskEditor'
import { NoteEditor } from './NoteEditor'
import { cx } from './ui'
import { toggleTheme } from '../lib/theme'

interface Item {
  id: string
  group: string
  label: string
  hint?: string
  icon: ReactNode
  run: () => void
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function CommandPalette() {
  const navigate = useNavigate()
  const { setPalette, setCapture, tareas, notas, proyectos, areas } = useStore()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const [task, setTask] = useState<Tarea | null>(null)
  const [note, setNote] = useState<Nota | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const close = () => setPalette(false)
  const go = (path: string) => () => {
    navigate(path)
    close()
  }

  const items = useMemo<Item[]>(() => {
    const nq = norm(q.trim())
    const match = (s: string) => !nq || norm(s).includes(nq)
    const actions: Item[] = [
      { id: 'a-new', group: 'Accions', label: 'Captura alguna cosa nova', hint: 'N', icon: <Plus size={15} />, run: () => setCapture(true) },
      { id: 'a-theme', group: 'Accions', label: 'Canvia el tema clar/fosc', icon: document.documentElement.classList.contains('dark') ? <Sun size={15} /> : <Moon size={15} />, run: () => { toggleTheme(); close() } },
      { id: 'n-hoy', group: 'Ves a', label: 'Avui', hint: 'G A', icon: <Sun size={15} />, run: go('/') },
      { id: 'n-inbox', group: 'Ves a', label: 'Inbox', hint: 'G I', icon: <Inbox size={15} />, run: go('/inbox') },
      { id: 'n-tareas', group: 'Ves a', label: 'Tasques', hint: 'G T', icon: <CheckSquare size={15} />, run: go('/tasques') },
      { id: 'n-proy', group: 'Ves a', label: 'Projectes i àrees', hint: 'G P', icon: <Layers size={15} />, run: go('/projectes') },
      { id: 'n-notas', group: 'Ves a', label: 'Notes', hint: 'G N', icon: <StickyNote size={15} />, run: go('/notes') },
      { id: 'n-cal', group: 'Ves a', label: 'Calendari', hint: 'G C', icon: <CalendarDays size={15} />, run: go('/calendari') },
    ].filter((i) => match(i.label))
    if (!nq) return actions
    const lim = <T,>(xs: T[]) => xs.slice(0, 6)
    return [
      ...actions,
      ...lim(proyectos.filter((p) => match(p.nombre))).map((p) => ({
        id: p.id, group: 'Projectes', label: `${p.icono ?? ''} ${p.nombre}`, hint: p.estado === 'cerrado' ? 'arxivat' : undefined,
        icon: <FolderKanban size={15} />, run: go(`/projectes/${p.id}`),
      })),
      ...lim(areas.filter((a) => match(a.nombre))).map((a) => ({
        id: a.id, group: 'Àrees', label: `${a.icono ?? ''} ${a.nombre}`, icon: <Layers size={15} />, run: go(`/projectes?area=${a.id}`),
      })),
      ...lim(tareas.filter((t) => match(t.titulo) || match(t.descripcion ?? ''))).map((t) => ({
        id: t.id, group: 'Tasques', label: t.titulo, hint: t.completada ? 'feta' : undefined,
        icon: <CheckSquare size={15} />, run: () => setTask(t),
      })),
      ...lim(notas.filter((n) => match(n.titulo) || match(n.contenido ?? '') || (n.etiquetas ?? []).some(match))).map((n) => ({
        id: n.id, group: 'Notes', label: n.titulo, icon: <FileText size={15} />, run: () => setNote(n),
      })),
    ]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, tareas, notas, proyectos, areas])

  useEffect(() => setSel(0), [q])
  useEffect(() => {
    listRef.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [sel])

  if (task) return <TaskEditor tarea={task} onClose={close} />
  if (note) return <NoteEditor nota={note} onClose={close} />

  let lastGroup = ''
  return (
    <div
      className="animate-fade fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-3 pt-[10vh] backdrop-blur-[2px]"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div className="animate-pop w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={16} className="text-faint" />
          <input
            autoFocus
            className="h-12 flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint"
            placeholder="Cerca tasques, notes, projectes… o escriu una ordre"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') close()
              else if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(items.length - 1, s + 1)) }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)) }
              else if (e.key === 'Enter') items[sel]?.run()
            }}
          />
          <span className="kbd">Esc</span>
        </div>
        <div ref={listRef} className="max-h-[55vh] overflow-y-auto p-2">
          {items.length === 0 && <p className="px-3 py-8 text-center text-sm text-muted">No s’ha trobat res per a «{q}»</p>}
          {items.map((it, i) => {
            const header = it.group !== lastGroup ? (lastGroup = it.group) : null
            return (
              <div key={it.id}>
                {header && <div className="px-3 pt-2 pb-1 text-[11px] font-medium text-faint">{header}</div>}
                <button
                  data-i={i}
                  onMouseMove={() => setSel(i)}
                  onClick={it.run}
                  className={cx(
                    'flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm',
                    i === sel ? 'bg-accent-soft text-fg' : 'text-fg',
                  )}
                >
                  <span className={i === sel ? 'text-accent' : 'text-faint'}>{it.icon}</span>
                  <span className="flex-1 truncate">{it.label}</span>
                  {it.hint && <span className="text-[11px] text-faint">{it.hint}</span>}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
