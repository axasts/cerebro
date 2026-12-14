import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useStore } from '../store/store'
import type { Bloque } from '../lib/types'
import { Field, Modal } from './ui'
import { fromMinutes, toMinutes } from '../lib/date'
import { ProjectSelect } from './Selects'

export type BlockDraft = Partial<Pick<Bloque, 'titulo' | 'fecha' | 'hora_inicio' | 'hora_fin' | 'tarea_id' | 'proyecto_id'>>

export function BlockEditor({ bloque, draft, onClose }: { bloque?: Bloque; draft?: BlockDraft; onClose: () => void }) {
  const { insert, update, remove } = useStore()
  const src = bloque ?? draft ?? {}
  const start0 = src.hora_inicio?.slice(0, 5) ?? '09:00'
  const [titulo, setTitulo] = useState(src.titulo ?? '')
  const [fecha, setFecha] = useState(src.fecha ?? '')
  const [inicio, setInicio] = useState(start0)
  const [fin, setFin] = useState(src.hora_fin?.slice(0, 5) ?? fromMinutes(toMinutes(start0) + 60))
  const [proyecto, setProyecto] = useState(src.proyecto_id ?? '')

  const valid = titulo.trim() && fecha && toMinutes(fin) > toMinutes(inicio)
  const save = () => {
    if (!valid) return
    const data = { titulo: titulo.trim(), fecha, hora_inicio: inicio, hora_fin: fin, proyecto_id: proyecto || null }
    if (bloque) void update('bloques', bloque.id, data)
    else void insert('bloques', { ...data, tarea_id: src.tarea_id ?? null })
    onClose()
  }

  return (
    <Modal
      title={bloque ? 'Editar bloque' : 'Reservar tiempo'}
      onClose={onClose}
      footer={
        <>
          {bloque && (
            <button
              className="btn-ghost text-danger"
              onClick={() => {
                void remove('bloques', bloque.id, bloque.titulo)
                onClose()
              }}
            >
              <Trash2 size={15} />
            </button>
          )}
          <div className="flex-1" />
          <button className="btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn-primary" onClick={save} disabled={!valid}>
            Guardar
          </button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <input
          className="w-full bg-transparent py-1 text-lg font-medium outline-none placeholder:text-faint"
          placeholder="Título del bloque"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
        />
        <Field label="Día">
          <input type="date" className="input" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Empieza">
            <input
              type="time"
              className="input"
              value={inicio}
              onChange={(e) => {
                const dur = toMinutes(fin) - toMinutes(inicio)
                setInicio(e.target.value)
                setFin(fromMinutes(toMinutes(e.target.value) + Math.max(15, dur)))
              }}
            />
          </Field>
          <Field label="Termina">
            <input type="time" className="input" value={fin} onChange={(e) => setFin(e.target.value)} />
          </Field>
        </div>
        <Field label="Proyecto">
          <ProjectSelect value={proyecto} onChange={setProyecto} />
        </Field>
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
