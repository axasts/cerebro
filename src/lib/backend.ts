import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { TableName, Tables } from './types'

/**
 * Two interchangeable storage backends:
 *  - Supabase (your account, synced across devices)
 *  - Local (browser storage, works offline and without an account)
 */
export interface Backend {
  kind: 'supabase' | 'local'
  list<T extends TableName>(table: T): Promise<Tables[T][]>
  insert<T extends TableName>(table: T, row: Partial<Tables[T]>): Promise<Tables[T]>
  update<T extends TableName>(table: T, id: string, patch: Partial<Tables[T]>): Promise<Tables[T]>
  remove(table: TableName, id: string): Promise<void>
}

const URL = import.meta.env.VITE_SUPABASE_URL ?? 'https://rbbibffzuiutqamlxdcq.supabase.co'
const KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJiYmliZmZ6dWl1dHFhbWx4ZGNxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE4NjczNDUsImV4cCI6MjA4NzQ0MzM0NX0.aZCtoTU6ENy2w_GtczWO22DbjCukQJADD7BWFmB8tcE'

export const supabase: SupabaseClient = createClient(URL, KEY)

export function supabaseBackend(userId: string): Backend {
  const check = <D>(res: { data: D; error: { message: string } | null }): D => {
    if (res.error) throw new Error(res.error.message)
    return res.data
  }
  return {
    kind: 'supabase',
    async list(table) {
      return check(await supabase.from(table).select('*').eq('user_id', userId)) ?? []
    },
    async insert(table, row) {
      return check(await supabase.from(table).insert([{ ...row, user_id: userId } as never]).select().single()) as never
    },
    async update(table, id, patch) {
      return check(await supabase.from(table).update(patch as never).eq('id', id).select().single()) as never
    },
    async remove(table, id) {
      check(await supabase.from(table).delete().eq('id', id))
    },
  }
}

const LS_KEY = 'cerebro:local-db'
type LocalDb = { [K in TableName]?: Tables[K][] }

export function localBackend(): Backend {
  const read = (): LocalDb => JSON.parse(localStorage.getItem(LS_KEY) || '{}')
  const write = (db: LocalDb) => localStorage.setItem(LS_KEY, JSON.stringify(db))
  return {
    kind: 'local',
    async list(table) {
      return (read()[table] ?? []) as never
    },
    async insert(table, row) {
      const db = read()
      const full = { id: crypto.randomUUID(), creado_at: new Date().toISOString(), ...row } as never
      db[table] = [...((db[table] ?? []) as never[]), full] as never
      write(db)
      return full
    },
    async update(table, id, patch) {
      const db = read()
      let out: never | undefined
      db[table] = ((db[table] ?? []) as { id: string }[]).map((r) =>
        r.id === id ? (out = { ...r, ...patch } as never) : r,
      ) as never
      write(db)
      if (!out) throw new Error('No s’ha trobat')
      return out
    },
    async remove(table, id) {
      const db = read()
      db[table] = ((db[table] ?? []) as { id: string }[]).filter((r) => r.id !== id) as never
      write(db)
    },
  }
}

export const hasLocalData = () => !!localStorage.getItem(LS_KEY)
