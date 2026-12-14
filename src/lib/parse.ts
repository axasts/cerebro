import { addDays, today } from './date'
import type { Prioridad, Proyecto } from './types'

export interface Parsed {
  titulo: string
  fecha: string | null
  prioridad: Prioridad | null
  proyecto: Proyecto | null
  etiquetas: string[]
}

// Index = Date.getDay() (0 = Sunday). Catalan first, Spanish also accepted.
const WEEKDAYS: string[][] = [
  ['diumenge', 'domingo'],
  ['dilluns', 'lunes'],
  ['dimarts', 'martes'],
  ['dimecres', 'miercoles'],
  ['dijous', 'jueves'],
  ['divendres', 'viernes'],
  ['dissabte', 'sabado'],
]
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/**
 * Natural-language quick capture:
 *   "Trucar al gestor demà !alta +Casa #papers"
 *   → data = demà, prioritat = alta, projecte = Casa, etiquetes = [papers]
 * Supports: avui, demà, demà passat, dilluns…diumenge, "d'aquí a 3 dies", 25/12,
 * !alta/!baixa/!!, +projecte, #etiqueta (Spanish equivalents also work).
 */
export function parseCapture(input: string, proyectos: Proyecto[]): Parsed {
  let text = ` ${input} `
  let fecha: string | null = null
  let prioridad: Prioridad | null = null
  let proyecto: Proyecto | null = null
  const etiquetas: string[] = []
  const t = today()

  const take = (re: RegExp, fn: (m: RegExpMatchArray) => boolean | void) => {
    const m = text.match(re)
    if (m && fn(m) !== false) text = text.replace(m[0], ' ')
  }

  take(/\s(!!|!alta|!urgent|!urgente)(?=\s)/i, () => void (prioridad = 'alta'))
  take(/\s!(baixa|baja)(?=\s)/i, () => void (prioridad = 'baja'))
  take(/\s!normal(?=\s)/i, () => void (prioridad = 'normal'))

  take(/\s(dem[aà] passat|passat dem[aà]|pasado ma[ñn]ana)(?=\s)/i, () => void (fecha = addDays(t, 2)))
  if (!fecha) take(/\s(dem[aà]|ma[ñn]ana)(?=\s)/i, () => void (fecha = addDays(t, 1)))
  if (!fecha) take(/\s(avui|hoy)(?=\s)/i, () => void (fecha = t))
  if (!fecha)
    take(/\s(?:d'aqu[ií] a|en) (\d{1,2}) (?:dies|dia|d[ií]as?)(?=\s)/i, (m) => void (fecha = addDays(t, Number(m[1]))))
  if (!fecha)
    take(
      /\s(?:el |aquest )?(dilluns|dimarts|dimecres|dijous|divendres|dissabte|diumenge|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)(?=\s)/i,
      (m) => {
        const target = WEEKDAYS.findIndex((names) => names.includes(norm(m[1])))
        const now = new Date().getDay()
        fecha = addDays(t, ((target - now + 7) % 7) || 7)
      },
    )
  if (!fecha)
    take(/\s(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?=\s)/, (m) => {
      const now = new Date()
      let y = m[3] ? Number(m[3].length === 2 ? `20${m[3]}` : m[3]) : now.getFullYear()
      const mo = Number(m[2])
      const d = Number(m[1])
      if (mo < 1 || mo > 12 || d < 1 || d > 31) return false
      const candidate = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      if (!m[3] && candidate < t) y += 1
      fecha = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    })

  take(/\s\+([^\s]+)(?=\s)/, (m) => {
    const q = norm(m[1])
    const found =
      proyectos.find((p) => norm(p.nombre).replace(/\s+/g, '') === q) ??
      proyectos.find((p) => norm(p.nombre).replace(/\s+/g, '').startsWith(q))
    if (!found) return false
    proyecto = found
  })

  let tag: RegExpMatchArray | null
  while ((tag = text.match(/\s#([\p{L}\p{N}_·-]+)(?=\s)/u))) {
    etiquetas.push(tag[1])
    text = text.replace(tag[0], ' ')
  }

  return { titulo: text.replace(/\s+/g, ' ').trim(), fecha, prioridad, proyecto, etiquetas }
}
