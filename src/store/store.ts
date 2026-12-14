import { create } from 'zustand'
import type { Backend } from '../lib/backend'
import { TABLES, type TableName, type Tables } from '../lib/types'

type Data = { [K in TableName]: Tables[K][] }

export interface Toast {
  id: number
  text: string
  action?: { label: string; run: () => void }
}

interface State extends Data {
  backend: Backend | null
  email: string | null
  status: 'idle' | 'loading' | 'ready' | 'error'
  error: string | null
  toasts: Toast[]
  captureOpen: boolean
  paletteOpen: boolean

  connect(backend: Backend, email: string | null): Promise<void>
  disconnect(): void
  insert<T extends TableName>(table: T, row: Partial<Tables[T]>): Promise<Tables[T] | null>
  update<T extends TableName>(table: T, id: string, patch: Partial<Tables[T]>): Promise<void>
  remove(table: TableName, id: string, label?: string): Promise<void>
  toast(text: string, action?: Toast['action']): void
  dismiss(id: number): void
  setCapture(open: boolean): void
  setPalette(open: boolean): void
}

const empty = (): Data => ({ inbox: [], areas: [], proyectos: [], tareas: [], notas: [], bloques: [] })
let toastSeq = 0

/** Tasks ticked during this session stay visible (struck through) instead of vanishing. */
export const recentlyDone = new Set<string>()

export const useStore = create<State>((set, get) => {
  const fail = (e: unknown) => {
    get().toast(`Error: ${e instanceof Error ? e.message : String(e)}`)
  }
  const replace = <T extends TableName>(table: T, rows: Tables[T][]) =>
    set({ [table]: rows } as unknown as Partial<State>)

  return {
    ...empty(),
    backend: null,
    email: null,
    status: 'idle',
    error: null,
    toasts: [],
    captureOpen: false,
    paletteOpen: false,

    async connect(backend, email) {
      set({ backend, email, status: 'loading', error: null })
      try {
        const results = await Promise.all(TABLES.map((t) => backend.list(t)))
        const data = empty()
        TABLES.forEach((t, i) => ((data as Record<string, unknown>)[t] = results[i]))
        set({ ...data, status: 'ready' })
      } catch (e) {
        set({ status: 'error', error: e instanceof Error ? e.message : String(e) })
      }
    },

    disconnect() {
      set({ ...empty(), backend: null, email: null, status: 'idle' })
    },

    async insert(table, row) {
      const { backend } = get()
      if (!backend) return null
      const tempId = `tmp-${crypto.randomUUID()}`
      const optimistic = { id: tempId, creado_at: new Date().toISOString(), ...row } as Tables[typeof table]
      replace(table, [...get()[table], optimistic] as never)
      try {
        const saved = await backend.insert(table, row)
        replace(table, get()[table].map((r) => (r.id === tempId ? saved : r)) as never)
        return saved
      } catch (e) {
        replace(table, get()[table].filter((r) => r.id !== tempId) as Tables[typeof table][])
        fail(e)
        return null
      }
    },

    async update(table, id, patch) {
      const { backend } = get()
      if (!backend) return
      const before = get()[table]
      if (table === 'tareas' && (patch as { completada?: boolean }).completada) recentlyDone.add(id)
      replace(table, before.map((r) => (r.id === id ? { ...r, ...patch } : r)) as Tables[typeof table][])
      try {
        await backend.update(table, id, patch)
      } catch (e) {
        replace(table, before as never)
        fail(e)
      }
    },

    async remove(table, id, label) {
      const { backend } = get()
      if (!backend) return
      const row = get()[table].find((r) => r.id === id)
      if (!row) return
      replace(table, get()[table].filter((r) => r.id !== id) as never)
      try {
        await backend.remove(table, id)
        get().toast(label ? `«${label}» eliminado` : 'Eliminado', {
          label: 'Deshacer',
          run: () => {
            const { user_id: _u, ...rest } = row as Tables[typeof table]
            void get().insert(table, rest as never)
          },
        })
      } catch (e) {
        replace(table, [...get()[table], row] as never)
        fail(e)
      }
    },

    toast(text, action) {
      const id = ++toastSeq
      set({ toasts: [...get().toasts, { id, text, action }] })
      setTimeout(() => get().dismiss(id), 5000)
    },
    dismiss(id) {
      set({ toasts: get().toasts.filter((t) => t.id !== id) })
    },
    setCapture(open) {
      set({ captureOpen: open, paletteOpen: false })
    },
    setPalette(open) {
      set({ paletteOpen: open, captureOpen: false })
    },
  }
})
