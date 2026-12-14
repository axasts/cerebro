// Mirrors the existing Supabase tables, so data from v1 keeps working.

export type Prioridad = 'alta' | 'normal' | 'baja'

export interface Base {
  id: string
  user_id?: string
  creado_at?: string
}

export interface InboxItem extends Base {
  contenido: string
  descripcion: string | null
  procesado: boolean
}

export interface Area extends Base {
  nombre: string
  icono: string | null
}

export interface Proyecto extends Base {
  nombre: string
  area_id: string | null
  descripcion: string | null
  icono: string | null
  estado: 'activo' | 'cerrado'
}

export interface Tarea extends Base {
  titulo: string
  descripcion: string | null
  prioridad: Prioridad
  fecha_limite: string | null
  proyecto_id: string | null
  completada: boolean
}

export interface Nota extends Base {
  titulo: string
  contenido: string | null
  area_id: string | null
  proyecto_id: string | null
  etiquetas: string[] | null
  url: string | null
}

export interface Bloque extends Base {
  titulo: string
  fecha: string
  hora_inicio: string
  hora_fin: string
  tarea_id: string | null
  proyecto_id: string | null
}

export interface Tables {
  inbox: InboxItem
  areas: Area
  proyectos: Proyecto
  tareas: Tarea
  notas: Nota
  bloques: Bloque
}

export type TableName = keyof Tables
export const TABLES: TableName[] = ['inbox', 'areas', 'proyectos', 'tareas', 'notas', 'bloques']
