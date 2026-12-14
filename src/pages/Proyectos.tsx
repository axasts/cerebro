import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Archive, ChevronRight, Layers, Pencil, Plus } from 'lucide-react'
import { useStore } from '../store/store'
import type { Area, Proyecto } from '../lib/types'
import { AreaEditor, ProjectEditor } from '../components/ParaEditors'
import { Empty, PageHeader, cx } from '../components/ui'
import { relativeLabel, today } from '../lib/date'
import { sortTasks } from '../components/TaskRow'

export default function Proyectos() {
  const areas = useStore((s) => s.areas)
  const proyectos = useStore((s) => s.proyectos)
  const [params] = useSearchParams()
  const focus = params.get('area')
  const [editArea, setEditArea] = useState<Area | 'new' | null>(null)
  const [newProject, setNewProject] = useState<string | null>(null)
  const [showArchived, setShowArchived] = useState(false)

  useEffect(() => {
    if (focus) document.getElementById(`area-${focus}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [focus])

  const activos = proyectos.filter((p) => p.estado !== 'cerrado')
  const archivados = proyectos.filter((p) => p.estado === 'cerrado')
  const huérfanos = activos.filter((p) => !p.area_id || !areas.some((a) => a.id === p.area_id))
  const groups: { area: Area | null; items: Proyecto[] }[] = [
    ...areas.map((a) => ({ area: a, items: activos.filter((p) => p.area_id === a.id) })),
    ...(huérfanos.length ? [{ area: null, items: huérfanos }] : []),
  ]

  return (
    <div>
      <PageHeader
        title="Projectes"
        subtitle={`${activos.length} actius en ${areas.length} àrees`}
        actions={
          <>
            <button className="btn-outline" onClick={() => setEditArea('new')}>
              <Plus size={15} /> Àrea
            </button>
            <button className="btn-primary" onClick={() => setNewProject('')}>
              <Plus size={15} /> Projecte
            </button>
          </>
        }
      />

      {groups.length === 0 && (
        <div className="card">
          <Empty
            icon={<Layers size={20} />}
            title="Comença creant una àrea"
            hint="Les àrees són les teves responsabilitats (Feina, Salut, Casa). A dins, els projectes amb un objectiu concret."
          />
        </div>
      )}

      {groups.map(({ area, items }) => (
        <section
          key={area?.id ?? 'none'}
          id={area ? `area-${area.id}` : undefined}
          className={cx('mb-8 scroll-mt-6 rounded-2xl', focus === area?.id && 'ring-2 ring-accent/40 ring-offset-8 ring-offset-bg')}
        >
          <div className="group mb-3 flex items-center gap-2">
            <span className="text-lg">{area?.icono ?? '🗂️'}</span>
            <h2 className="font-semibold">{area?.nombre ?? 'Sense àrea'}</h2>
            {area && (
              <button className="btn-ghost p-1 opacity-0 group-hover:opacity-100" onClick={() => setEditArea(area)} aria-label="Edita l’àrea">
                <Pencil size={13} />
              </button>
            )}
            <div className="flex-1" />
            {area && (
              <button className="btn-ghost px-2 py-1 text-xs" onClick={() => setNewProject(area.id)}>
                <Plus size={13} /> Projecte
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <button
              className="w-full cursor-pointer rounded-2xl border border-dashed border-line px-4 py-6 text-sm text-muted transition hover:border-accent/50 hover:text-fg"
              onClick={() => setNewProject(area?.id ?? '')}
            >
              No hi ha projectes actius en aquesta àrea. Crea’n un →
            </button>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {items.map((p) => (
                <ProjectCard key={p.id} p={p} />
              ))}
            </div>
          )}
        </section>
      ))}

      {archivados.length > 0 && (
        <section className="mt-10">
          <button className="btn-ghost -ml-3" onClick={() => setShowArchived(!showArchived)}>
            <ChevronRight size={15} className={cx('transition', showArchived && 'rotate-90')} />
            <Archive size={14} /> Arxivats ({archivados.length})
          </button>
          {showArchived && (
            <div className="mt-2 grid gap-3 opacity-70 sm:grid-cols-2">
              {archivados.map((p) => (
                <ProjectCard key={p.id} p={p} />
              ))}
            </div>
          )}
        </section>
      )}

      {editArea && <AreaEditor area={editArea === 'new' ? undefined : editArea} onClose={() => setEditArea(null)} />}
      {newProject !== null && <ProjectEditor areaId={newProject || undefined} onClose={() => setNewProject(null)} />}
    </div>
  )
}

function ProjectCard({ p }: { p: Proyecto }) {
  const tareas = useStore((s) => s.tareas)
  const notas = useStore((s) => s.notas)
  const stats = useMemo(() => {
    const ts = tareas.filter((t) => t.proyecto_id === p.id)
    const open = ts.filter((t) => !t.completada)
    return {
      total: ts.length,
      done: ts.length - open.length,
      overdue: open.filter((t) => t.fecha_limite && t.fecha_limite < today()).length,
      next: open.sort(sortTasks)[0],
      notes: notas.filter((n) => n.proyecto_id === p.id).length,
    }
  }, [tareas, notas, p.id])
  const pct = stats.total ? (stats.done / stats.total) * 100 : 0
  return (
    <Link to={`/projectes/${p.id}`} className="card group block p-4 transition hover:border-accent/40 hover:shadow-sm">
      <div className="flex items-start gap-3">
        <span className="text-2xl leading-none">{p.icono ?? '📋'}</span>
        <div className="min-w-0 flex-1">
          <div className="truncate font-medium">{p.nombre}</div>
          {p.descripcion && <div className="mt-0.5 line-clamp-1 text-xs text-muted">{p.descripcion}</div>}
        </div>
      </div>
      <div className="mt-4 h-1 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-2 flex items-center gap-3 text-[11px] text-muted">
        <span className="tabular-nums">
          {stats.done}/{stats.total} tasques
        </span>
        {stats.notes > 0 && <span>{stats.notes} notes</span>}
        {stats.overdue > 0 && <span className="text-danger">{stats.overdue} endarrerides</span>}
      </div>
      {stats.next && (
        <div className="mt-2 truncate border-t border-line pt-2 text-xs text-muted">
          <span className="text-faint">Següent:</span> {stats.next.titulo}
          {stats.next.fecha_limite && <span className="text-faint"> · {relativeLabel(stats.next.fecha_limite)}</span>}
        </div>
      )}
    </Link>
  )
}
