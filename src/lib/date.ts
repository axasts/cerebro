// All dates are handled as local "YYYY-MM-DD" strings (v1 used UTC, which
// showed the wrong day late in the evening).

export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const today = () => iso(new Date())

export const parseISO = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDays = (s: string, n: number) => {
  const d = parseISO(s)
  d.setDate(d.getDate() + n)
  return iso(d)
}

export const startOfWeek = (s: string) => {
  const d = parseISO(s)
  const dow = (d.getDay() + 6) % 7 // monday = 0
  return addDays(s, -dow)
}

export const diffDays = (a: string, b: string) =>
  Math.round((parseISO(a).getTime() - parseISO(b).getTime()) / 86_400_000)

const fmt = (s: string, o: Intl.DateTimeFormatOptions) => parseISO(s).toLocaleDateString('ca-ES', o)

/** "Avui", "Demà", "Ahir", "dl. 16", "3 de gen." */
export function relativeLabel(s: string) {
  const d = diffDays(s, today())
  if (d === 0) return 'Avui'
  if (d === 1) return 'Demà'
  if (d === -1) return 'Ahir'
  if (d > 1 && d < 7) return fmt(s, { weekday: 'short', day: 'numeric' })
  return fmt(s, { day: 'numeric', month: 'short' })
}

export const longDate = (s: string) => {
  const t = fmt(s, { weekday: 'long', day: 'numeric', month: 'long' })
  return t.charAt(0).toUpperCase() + t.slice(1)
}

export const weekdayShort = (s: string) => fmt(s, { weekday: 'short' })
export const monthYear = (s: string) => {
  const t = fmt(s, { month: 'long', year: 'numeric' })
  return t.charAt(0).toUpperCase() + t.slice(1)
}

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + (m || 0)
}
export const fromMinutes = (m: number) => {
  const c = Math.max(0, Math.min(24 * 60 - 1, m))
  return `${String(Math.floor(c / 60)).padStart(2, '0')}:${String(c % 60).padStart(2, '0')}`
}

export function greeting() {
  const h = new Date().getHours()
  if (h < 6) return 'Bona nit'
  if (h < 14) return 'Bon dia'
  if (h < 21) return 'Bona tarda'
  return 'Bona nit'
}
