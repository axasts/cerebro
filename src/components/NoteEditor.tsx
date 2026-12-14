import { useState } from 'react'
import { ExternalLink, Eye, Pencil, Trash2 } from 'lucide-react'
import { useStore } from '../store/store'
import type { Nota } from '../lib/types'
import { Field, Modal, Segmented } from './ui'
import { AreaSelect, ProjectSelect } from './Selects'
import { renderMarkdown } from '../lib/markdown'

export type NoteDraft = Partial<Pick<Nota, 'titulo' | 'contenido' | 'area_id' | 'proyecto_id' | 'etiquetas' | 'url'>>

export function NoteEditor({
  nota,
  draft,
  onClose,
  onCreated,
}: {
  nota?: Nota
  draft?: NoteDraft
  onClose: () => void
  onCreated?: (n: Nota) => void
}) {
  const { insert, update, remove } = useStore()
  const proyectos = useStore((s) => s.proyectos)
  const src = nota ?? draft ?? {}
  const [titulo, setTitulo] = useState(src.titulo ?? '')
  const [contenido, setContenido] = useState(src.contenido ?? '')
  const [tags, setTags] = useState((src.etiquetas ?? []).join(', '))
  const [url, setUrl] = useState(src.url ?? '')
  const [area, setArea] = useState(src.area_id ?? '')
  const [proyecto, setProyecto] = useState(src.proyecto_id ?? '')
  const [mode, setMode] = useState<'edit' | 'view'>(nota && nota.contenido ? 'view' : 'edit')

  const save = async () => {
    if (!titulo.trim()) return
    const p = proyectos.find((x) => x.id === proyecto)
    const data = {
      titulo: titulo.trim(),
      contenido: contenido,
      etiquetas: tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean),
      url: url.trim() || null,
      proyecto_id: proyecto || null,
      area_id: area || p?.area_id || null,
    }
    onClose()
    if (nota) void update('notas', nota.id, data)
    else {
      const n = await insert('notas', data)
      if (n) onCreated?.(n)
    }
  }

  return (
    <Modal
      wide
      title={
        <div className="flex items-center gap-3">
          {nota ? 'Nota' : 'Nova nota'}
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'edit', label: <Pencil size={12} /> },
              { value: 'view', label: <Eye size={12} /> },
            ]}
          />
        </div>
      }
      onClose={onClose}
      footer={
        <>
          {nota && (
            <button
              className="btn-ghost text-danger"
              onClick={() => {
                void remove('notas', nota.id, nota.titulo)
                onClose()
              }}
            >
              <Trash2 size={15} />
            </button>
          )}
          <span className="hidden text-[11px] text-faint sm:inline">Admet Markdown · ⌘↵ per desar</span>
          <div className="flex-1" />
          <button className="btn-ghost" onClick={onClose}>
            Cancel·la
          </button>
          <button className="btn-primary" onClick={save} disabled={!titulo.trim()}>
            Desa
          </button>
        </>
      }
    >
      <div onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === 'Enter' && void save()}>
        <input
          className="w-full bg-transparent py-1 text-xl font-semibold outline-none placeholder:text-faint"
          placeholder="Títol"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
        />
        {mode === 'edit' ? (
          <textarea
            className="input mt-2 min-h-64 resize-y font-[inherit] leading-relaxed"
            placeholder={'Escriu lliurement…\n\n- llistes\n- [ ] checklists\n**negreta**, [enllaços](https://…)'}
            value={contenido}
            onChange={(e) => setContenido(e.target.value)}
          />
        ) : (
          <div
            className="prose-note mt-2 min-h-32 cursor-text rounded-lg"
            onDoubleClick={() => setMode('edit')}
            dangerouslySetInnerHTML={{ __html: contenido ? renderMarkdown(contenido) : '<p class="text-faint">Sense contingut</p>' }}
          />
        )}
        <div className="grid gap-x-3 sm:grid-cols-2">
          <Field label="Etiquetes (separades per comes)">
            <input className="input" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="idees, lectura" />
          </Field>
          <Field label="Enllaç">
            <div className="flex gap-1">
              <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />
              {url && (
                <a className="btn-outline px-2" href={url} target="_blank" rel="noreferrer">
                  <ExternalLink size={14} />
                </a>
              )}
            </div>
          </Field>
          <Field label="Àrea">
            <AreaSelect value={area} onChange={setArea} />
          </Field>
          <Field label="Projecte">
            <ProjectSelect value={proyecto} onChange={setProyecto} />
          </Field>
        </div>
      </div>
    </Modal>
  )
}
