import { useMemo } from 'react'
import { useStore } from './store'
import type { Area, Proyecto } from '../lib/types'

export function useLookup() {
  const proyectos = useStore((s) => s.proyectos)
  const areas = useStore((s) => s.areas)
  return useMemo(() => {
    const p = new Map<string, Proyecto>(proyectos.map((x) => [x.id, x]))
    const a = new Map<string, Area>(areas.map((x) => [x.id, x]))
    return { proyecto: (id?: string | null) => (id ? p.get(id) : undefined), area: (id?: string | null) => (id ? a.get(id) : undefined) }
  }, [proyectos, areas])
}

export function useActiveProjects() {
  const proyectos = useStore((s) => s.proyectos)
  return useMemo(() => proyectos.filter((p) => p.estado !== 'cerrado'), [proyectos])
}

export const byCreated = <T extends { creado_at?: string }>(a: T, b: T) =>
  (a.creado_at ?? '').localeCompare(b.creado_at ?? '')
