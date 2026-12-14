import { useMemo, useState } from 'react'
import { Link2, Plus, Search, StickyNote } from 'lucide-react'
import { useStore } from '../store/store'
import { useLookup } from '../store/hooks'
import type { Nota } from '../lib/types'
import { NoteEditor } from '../components/NoteEditor'
import { AreaSelect } from '../components/Selects'
import { Empty, PageHeader, cx } from '../components/ui'
import { relativeLabel } from '../lib/date'

const plain = (md: string) =>
  md
    .replace(/```[\s\S]*?```/g, '')
    .replace(/[#>*_`~-]|\[[ x]\]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()

export function NoteCard({ n, onOpen, compact }: { n: Nota; onOpen: () => void; compact?: boolean }) {
  const { proyecto, area } = useLookup()
  const ctx = proyecto(n.proyecto_id) ?? area(n.area_id)
  const body = plain(n.contenido ?? '')
  return (
    <button onClick={onOpen} className="card group flex w-full cursor-pointer flex-col p-4 text-left transition hover:border-accent/40 hover:shadow-sm">
      <div className="flex items-start gap-2">
        <div className="flex-1 font-medium leading-snug">{n.titulo}</div>
        {n.url && <Link2 size={13} className="mt-1 shrink-0 text-faint" />}
      </div>
      {body && <p className={cx('mt-1.5 text-xs leading-relaxed text-muted', compact ? 'line-clamp-2' : 'line-clamp-4')}>{body}</p>}
      {!compact && (
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3 text-[11px]">
          {ctx && (
            <span className="chip bg-surface-2 text-muted">
              {'icono' in ctx && ctx.icono} {'nombre' in ctx && ctx.nombre}
            </span>
          )}
          {(n.etiquetas ?? []).slice(0, 3).map((t) => (
            <span key={t} className="text-accent">
              #{t}
            </span>
          ))}
          {n.creado_at && <span className="ml-auto text-faint">{relativeLabel(n.creado_at.slice(0, 10))}</span>}
        </div>
      )}
    </button>
  )
}

export default function Notas() {
  const notas = useStore((s) => s.notas)
  const [q, setQ] = useState('')
  const [area, setArea] = useState('')
  const [tag, setTag] = useState('')
  const [open, setOpen] = useState<Nota | 'new' | null>(null)

  const tags = useMemo(() => {
    const c = new Map<string, number>()
    notas.forEach((n) => (n.etiquetas ?? []).forEach((t) => c.set(t, (c.get(t) ?? 0) + 1)))
    return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14)
  }, [notas])

  const list = useMemo(() => {
    const nq = q.toLowerCase()
    return notas
      .filter((n) => !area || n.area_id === area)
      .filter((n) => !tag || (n.etiquetas ?? []).includes(tag))
      .filter((n) => !nq || n.titulo.toLowerCase().includes(nq) || (n.contenido ?? '').toLowerCase().includes(nq))
      .sort((a, b) => (b.creado_at ?? '').localeCompare(a.creado_at ?? ''))
  }, [notas, q, area, tag])

  return (
    <div>
      <PageHeader
        title="Notes"
        subtitle="La teva biblioteca de coneixement"
        actions={
          <button className="btn-primary" onClick={() => setOpen('new')}>
            <Plus size={15} /> Nota
          </button>
        }
      />
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-48 flex-1">
          <Search size={14} className="absolute top-1/2 left-3 -translate-y-1/2 text-faint" />
          <input className="input pl-8" placeholder="Cerca en títols i contingut…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="w-full sm:w-48">
          <AreaSelect value={area} onChange={setArea} />
        </div>
      </div>
      {tags.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-1.5">
          {tags.map(([t, c]) => (
            <button
              key={t}
              onClick={() => setTag(tag === t ? '' : t)}
              className={cx('chip cursor-pointer transition', tag === t ? 'bg-accent text-accent-fg' : 'bg-surface-2 text-muted hover:text-fg')}
            >
              #{t} <span className="opacity-60">{c}</span>
            </button>
          ))}
        </div>
      )}
      {list.length === 0 ? (
        <div className="card">
          <Empty icon={<StickyNote size={20} />} title={notas.length ? 'Cap nota no coincideix' : 'Encara no hi ha notes'} hint="Idees, referències, aprenentatges… tot el que vulguis recordar." />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((n) => (
            <NoteCard key={n.id} n={n} onOpen={() => setOpen(n)} />
          ))}
        </div>
      )}
      {open && <NoteEditor nota={open === 'new' ? undefined : open} draft={{ area_id: area || null }} onClose={() => setOpen(null)} />}
    </div>
  )
}
