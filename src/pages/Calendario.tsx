import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, GripVertical } from 'lucide-react'
import { useStore } from '../store/store'
import { useLookup } from '../store/hooks'
import type { Bloque, Tarea } from '../lib/types'
import { BlockEditor, type BlockDraft } from '../components/BlockEditor'
import { sortTasks } from '../components/TaskRow'
import { DateChip, PageHeader, cx } from '../components/ui'
import { addDays, fromMinutes, iso, monthYear, parseISO, startOfWeek, toMinutes, today, weekdayShort } from '../lib/date'

const HOUR = 52 // px per hour
const SNAP = 15 // minutes

function useNarrow() {
  const [n, setN] = useState(() => matchMedia('(max-width: 767px)').matches)
  useEffect(() => {
    const m = matchMedia('(max-width: 767px)')
    const h = () => setN(m.matches)
    m.addEventListener('change', h)
    return () => m.removeEventListener('change', h)
  }, [])
  return n
}

/** Lay out overlapping blocks side by side. */
function layout(bs: Bloque[]) {
  const sorted = [...bs].sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio))
  const out = new Map<string, { col: number; cols: number }>()
  let cluster: Bloque[] = []
  let clusterEnd = -1
  const flush = () => {
    const colsEnd: number[] = []
    const assigned = cluster.map((b) => {
      let c = colsEnd.findIndex((end) => end <= toMinutes(b.hora_inicio))
      if (c === -1) c = colsEnd.length
      colsEnd[c] = toMinutes(b.hora_fin)
      return { b, c }
    })
    assigned.forEach(({ b, c }) => out.set(b.id, { col: c, cols: colsEnd.length }))
    cluster = []
  }
  for (const b of sorted) {
    if (toMinutes(b.hora_inicio) >= clusterEnd && cluster.length) flush()
    cluster.push(b)
    clusterEnd = Math.max(clusterEnd, toMinutes(b.hora_fin))
  }
  if (cluster.length) flush()
  return out
}

type Drag = { id: string; kind: 'move' | 'resize'; x0: number; y0: number; start: number; end: number; day: number; dMin: number; dDay: number; moved: boolean }

export default function Calendario() {
  const narrow = useNarrow()
  const nDays = narrow ? 1 : 7
  const [anchor, setAnchor] = useState(today())
  const first = narrow ? anchor : startOfWeek(anchor)
  const days = Array.from({ length: nDays }, (_, i) => addDays(first, i))
  const bloques = useStore((s) => s.bloques)
  const tareas = useStore((s) => s.tareas)
  const { update, insert } = useStore()
  const { proyecto } = useLookup()
  const [editing, setEditing] = useState<{ bloque?: Bloque; draft?: BlockDraft } | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const grid = useRef<HTMLDivElement>(null)
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    scroller.current?.scrollTo({ top: HOUR * 7.5 })
    const t = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(t)
  }, [])

  const unscheduled = useMemo(() => {
    const planned = new Set(bloques.filter((b) => b.fecha >= today()).map((b) => b.tarea_id))
    return tareas.filter((t) => !t.completada && !planned.has(t.id)).sort(sortTasks).slice(0, 30)
  }, [tareas, bloques])

  const colWidth = () => (grid.current ? grid.current.getBoundingClientRect().width / nDays : 1)
  const minutesAt = (clientY: number, el: HTMLElement) => {
    const y = clientY - el.getBoundingClientRect().top
    return Math.max(0, Math.min(24 * 60 - 30, Math.floor((y / HOUR) * 60 / 30) * 30))
  }

  const onPointerDown = (e: React.PointerEvent, b: Bloque, kind: Drag['kind']) => {
    e.stopPropagation()
    if (e.button !== 0) return
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    setDrag({ id: b.id, kind, x0: e.clientX, y0: e.clientY, start: toMinutes(b.hora_inicio), end: toMinutes(b.hora_fin), day: days.indexOf(b.fecha), dMin: 0, dDay: 0, moved: false })
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag) return
    const dMin = Math.round(((e.clientY - drag.y0) / HOUR) * 60 / SNAP) * SNAP
    const dDay = drag.kind === 'move' ? Math.round((e.clientX - drag.x0) / colWidth()) : 0
    const moved = drag.moved || Math.abs(e.clientY - drag.y0) > 4 || Math.abs(e.clientX - drag.x0) > 4
    if (dMin !== drag.dMin || dDay !== drag.dDay || moved !== drag.moved) setDrag({ ...drag, dMin, dDay, moved })
  }
  const preview = (b: Bloque) => {
    if (!drag || drag.id !== b.id || !drag.moved) return null
    if (drag.kind === 'resize') return { day: drag.day, start: drag.start, end: Math.max(drag.start + SNAP, drag.end + drag.dMin) }
    const dur = drag.end - drag.start
    const start = Math.max(0, Math.min(24 * 60 - dur, drag.start + drag.dMin))
    return { day: Math.max(0, Math.min(nDays - 1, drag.day + drag.dDay)), start, end: start + dur }
  }
  const onPointerUp = (b: Bloque) => {
    if (!drag) return
    const p = preview(b)
    setDrag(null)
    if (!p) return setEditing({ bloque: b })
    void update('bloques', b.id, { fecha: days[p.day], hora_inicio: fromMinutes(p.start), hora_fin: fromMinutes(p.end) })
  }

  const dropTask = (e: React.DragEvent, fecha: string) => {
    e.preventDefault()
    const id = e.dataTransfer.getData('text/tarea')
    const t = tareas.find((x) => x.id === id)
    if (!t) return
    const start = minutesAt(e.clientY, e.currentTarget as HTMLElement)
    void insert('bloques', { titulo: t.titulo, fecha, hora_inicio: fromMinutes(start), hora_fin: fromMinutes(start + 60), tarea_id: t.id, proyecto_id: t.proyecto_id })
  }

  const nowMin = now.getHours() * 60 + now.getMinutes()
  const step = narrow ? 1 : 7

  return (
    <div className="flex h-[calc(100dvh-8.5rem)] flex-col sm:h-[calc(100dvh-9.5rem)] md:h-[calc(100dvh-4rem)]">
      <PageHeader
        title={monthYear(first)}
        actions={
          <>
            <button className="btn-outline px-3" onClick={() => setAnchor(today())}>Hoy</button>
            <button className="btn-ghost p-2" aria-label="Anterior" onClick={() => setAnchor(addDays(anchor, -step))}><ChevronLeft size={16} /></button>
            <button className="btn-ghost p-2" aria-label="Siguiente" onClick={() => setAnchor(addDays(anchor, step))}><ChevronRight size={16} /></button>
          </>
        }
      />
      <div className="flex min-h-0 flex-1 gap-4">
        <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* Day headers */}
          <div className="flex border-b border-line pr-2">
            <div className="w-12 shrink-0" />
            {days.map((d) => (
              <div key={d} className="flex-1 py-2 text-center">
                <div className="text-[11px] text-muted uppercase">{weekdayShort(d)}</div>
                <div className={cx('mx-auto mt-0.5 grid size-7 place-items-center rounded-full text-sm font-medium tabular-nums', d === today() && 'bg-accent text-accent-fg')}>
                  {parseISO(d).getDate()}
                </div>
              </div>
            ))}
          </div>
          {/* Grid */}
          <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto" onPointerMove={onPointerMove}>
            <div className="relative flex" style={{ height: HOUR * 24 }}>
              <div className="w-12 shrink-0">
                {Array.from({ length: 24 }, (_, h) => (
                  <div key={h} className="relative text-right text-[10px] text-faint tabular-nums" style={{ height: HOUR }}>
                    {h > 0 && <span className="absolute -top-1.5 right-2">{String(h).padStart(2, '0')}:00</span>}
                  </div>
                ))}
              </div>
              <div ref={grid} className="relative flex flex-1">
                {days.map((d, di) => {
                  const dayBlocks = bloques.filter((b) => b.fecha === d || preview(b)?.day === di)
                  const lay = layout(dayBlocks.filter((b) => !preview(b)))
                  return (
                    <div
                      key={d}
                      className={cx('relative flex-1 border-l border-line', d === today() && 'bg-accent-soft/25')}
                      style={{ backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${HOUR - 1}px, var(--line) ${HOUR - 1}px ${HOUR}px)` }}
                      onClick={(e) => setEditing({ draft: { fecha: d, hora_inicio: fromMinutes(minutesAt(e.clientY, e.currentTarget)) } })}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => dropTask(e, d)}
                    >
                      {dayBlocks.map((b) => {
                        const p = preview(b)
                        if (p && p.day !== di) return null
                        if (!p && b.fecha !== d) return null
                        const start = p?.start ?? toMinutes(b.hora_inicio)
                        const end = p?.end ?? toMinutes(b.hora_fin)
                        const l = lay.get(b.id) ?? { col: 0, cols: 1 }
                        const proj = proyecto(b.proyecto_id)
                        const short = end - start < 45
                        return (
                          <div
                            key={b.id}
                            onPointerDown={(e) => onPointerDown(e, b, 'move')}
                            onPointerUp={() => onPointerUp(b)}
                            onClick={(e) => e.stopPropagation()}
                            className={cx(
                              'absolute cursor-grab touch-none overflow-hidden rounded-lg border-l-[3px] border-accent bg-accent-soft px-2 py-1 text-xs select-none',
                              p && 'z-20 cursor-grabbing opacity-90 shadow-lg ring-1 ring-accent/40',
                            )}
                            style={{
                              top: (start / 60) * HOUR + 1,
                              height: Math.max(18, ((end - start) / 60) * HOUR - 2),
                              left: `calc(${(l.col / l.cols) * 100}% + 2px)`,
                              width: `calc(${100 / l.cols}% - 4px)`,
                            }}
                          >
                            <div className={cx('leading-tight font-medium text-fg [overflow-wrap:anywhere]', short ? 'truncate' : 'line-clamp-2')}>
                              {short && <span className="mr-1 font-normal text-muted tabular-nums">{fromMinutes(start)}</span>}
                              {b.titulo}
                            </div>
                            {!short && (
                              <div className="truncate text-[10px] text-muted tabular-nums">
                                {fromMinutes(start)}–{fromMinutes(end)}
                                {proj && ` · ${proj.nombre}`}
                              </div>
                            )}
                            <div
                              className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize"
                              onPointerDown={(e) => onPointerDown(e, b, 'resize')}
                              onPointerUp={(e) => {
                                e.stopPropagation()
                                onPointerUp(b)
                              }}
                            />
                          </div>
                        )
                      })}
                      {d === iso(now) && (
                        <div className="pointer-events-none absolute inset-x-0 z-10 flex items-center" style={{ top: (nowMin / 60) * HOUR }}>
                          <div className="-ml-1 size-2 rounded-full bg-danger" />
                          <div className="h-px flex-1 bg-danger" />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Unscheduled tasks (desktop) */}
        <aside className="hidden w-60 shrink-0 flex-col lg:flex">
          <h2 className="mb-1 px-1 text-xs font-semibold tracking-wide text-muted uppercase">Sin planificar</h2>
          <p className="mb-2 px-1 text-[11px] text-faint">Arrastra una tarea al calendario para reservarle tiempo.</p>
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto">
            {unscheduled.map((t) => (
              <DraggableTask key={t.id} t={t} />
            ))}
            {unscheduled.length === 0 && <p className="px-1 text-xs text-muted">Todo planificado 👌</p>}
          </div>
        </aside>
      </div>

      {editing && <BlockEditor bloque={editing.bloque} draft={editing.draft} onClose={() => setEditing(null)} />}
    </div>
  )
}

function DraggableTask({ t }: { t: Tarea }) {
  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/tarea', t.id)
        e.dataTransfer.effectAllowed = 'copy'
      }}
      className="group flex cursor-grab items-center gap-1.5 rounded-lg border border-line bg-surface px-2 py-1.5 text-xs transition hover:border-accent/50 active:cursor-grabbing"
    >
      <GripVertical size={12} className="shrink-0 text-faint" />
      <span className="flex-1 truncate">{t.titulo}</span>
      {t.fecha_limite && <DateChip date={t.fecha_limite} />}
    </div>
  )
}
