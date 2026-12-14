import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useStore } from '../store/store'
import type { Area, Proyecto } from '../lib/types'
import { Field, Modal, cx } from './ui'
import { AreaSelect } from './Selects'

const EMOJIS = ['📁', '💼', '🌱', '🏠', '💪', '💰', '📚', '🎨', '🚀', '📦', '🧠', '✈️', '❤️', '🎯', '🛠️', '🎓', '🍳', '⚽', '🎵', '📋']

function EmojiPick({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1">
      {EMOJIS.map((e) => (
        <button
          key={e}
          type="button"
          onClick={() => onChange(e)}
          className={cx('grid size-8 cursor-pointer place-items-center rounded-lg text-base transition', value === e ? 'bg-accent-soft ring-1 ring-accent' : 'hover:bg-surface-2')}
        >
          {e}
        </button>
      ))}
      <input
        className="input h-8 w-14 px-2 text-center"
        value={EMOJIS.includes(value) ? '' : value}
        placeholder="altre"
        onChange={(e) => onChange([...e.target.value].slice(-1).join('') || '📁')}
      />
    </div>
  )
}

export function AreaEditor({ area, onClose }: { area?: Area; onClose: () => void }) {
  const { insert, update, remove } = useStore()
  const [nombre, setNombre] = useState(area?.nombre ?? '')
  const [icono, setIcono] = useState(area?.icono ?? '📁')
  const save = () => {
    if (!nombre.trim()) return
    if (area) void update('areas', area.id, { nombre: nombre.trim(), icono })
    else void insert('areas', { nombre: nombre.trim(), icono })
    onClose()
  }
  return (
    <Modal
      title={area ? 'Edita l’àrea' : 'Nova àrea'}
      onClose={onClose}
      footer={
        <>
          {area && (
            <button
              className="btn-ghost text-danger"
              onClick={() => {
                if (confirm(`Vols eliminar l’àrea «${area.nombre}»? Els seus projectes es quedaran sense àrea.`)) {
                  void remove('areas', area.id, area.nombre)
                  onClose()
                }
              }}
            >
              <Trash2 size={15} />
            </button>
          )}
          <div className="flex-1" />
          <button className="btn-ghost" onClick={onClose}>Cancel·la</button>
          <button className="btn-primary" onClick={save} disabled={!nombre.trim()}>Desa</button>
        </>
      }
    >
      <p className="mb-2 text-xs text-muted">Una àrea és una responsabilitat contínua, sense data de fi: Salut, Feina, Casa…</p>
      <form onSubmit={(e) => { e.preventDefault(); save() }}>
        <input className="input" placeholder="Nom de l’àrea" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <Field label="Icona"><EmojiPick value={icono} onChange={setIcono} /></Field>
      </form>
    </Modal>
  )
}

export function ProjectEditor({ proyecto, areaId, onClose }: { proyecto?: Proyecto; areaId?: string; onClose: () => void }) {
  const { insert, update } = useStore()
  const [nombre, setNombre] = useState(proyecto?.nombre ?? '')
  const [icono, setIcono] = useState(proyecto?.icono ?? '📋')
  const [descripcion, setDescripcion] = useState(proyecto?.descripcion ?? '')
  const [area, setArea] = useState(proyecto?.area_id ?? areaId ?? '')
  const save = () => {
    if (!nombre.trim()) return
    const data = { nombre: nombre.trim(), icono, descripcion: descripcion.trim() || null, area_id: area || null }
    if (proyecto) void update('proyectos', proyecto.id, data)
    else void insert('proyectos', { ...data, estado: 'activo' })
    onClose()
  }
  return (
    <Modal
      title={proyecto ? 'Edita el projecte' : 'Nou projecte'}
      onClose={onClose}
      footer={
        <>
          <div className="flex-1" />
          <button className="btn-ghost" onClick={onClose}>Cancel·la</button>
          <button className="btn-primary" onClick={save} disabled={!nombre.trim()}>Desa</button>
        </>
      }
    >
      <p className="mb-2 text-xs text-muted">Un projecte té un objectiu clar i un final. Quan l’acabis, arxiva’l.</p>
      <form onSubmit={(e) => { e.preventDefault(); save() }}>
        <input className="input" placeholder="Nom del projecte" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <Field label="Objectiu / descripció">
          <textarea className="input min-h-16" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Com sabràs que està acabat?" />
        </Field>
        <Field label="Àrea"><AreaSelect value={area} onChange={setArea} /></Field>
        <Field label="Icona"><EmojiPick value={icono} onChange={setIcono} /></Field>
      </form>
    </Modal>
  )
}
