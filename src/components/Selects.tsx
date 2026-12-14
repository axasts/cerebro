import { useStore } from '../store/store'
import { useActiveProjects } from '../store/hooks'

export function ProjectSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const areas = useStore((s) => s.areas)
  const proyectos = useActiveProjects()
  const sinArea = proyectos.filter((p) => !p.area_id || !areas.some((a) => a.id === p.area_id))
  return (
    <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Sense projecte</option>
      {areas.map((a) => {
        const ps = proyectos.filter((p) => p.area_id === a.id)
        if (!ps.length) return null
        return (
          <optgroup key={a.id} label={`${a.icono ?? ''} ${a.nombre}`}>
            {ps.map((p) => (
              <option key={p.id} value={p.id}>
                {p.icono} {p.nombre}
              </option>
            ))}
          </optgroup>
        )
      })}
      {sinArea.map((p) => (
        <option key={p.id} value={p.id}>
          {p.icono} {p.nombre}
        </option>
      ))}
    </select>
  )
}

export function AreaSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const areas = useStore((s) => s.areas)
  return (
    <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Sense àrea</option>
      {areas.map((a) => (
        <option key={a.id} value={a.id}>
          {a.icono} {a.nombre}
        </option>
      ))}
    </select>
  )
}
