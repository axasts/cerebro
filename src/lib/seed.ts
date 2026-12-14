import type { Backend } from './backend'
import { addDays, today } from './date'

/** A small example workspace for the first time someone uses local mode. */
export async function seedLocal(b: Backend) {
  const t = today()
  const personal = await b.insert('areas', { nombre: 'Personal', icono: '🌱' })
  const trabajo = await b.insert('areas', { nombre: 'Feina', icono: '💼' })
  const casa = await b.insert('proyectos', { nombre: 'Mudança', icono: '📦', area_id: personal.id, estado: 'activo', descripcion: 'Canviar de pis abans del febrer' })
  const web = await b.insert('proyectos', { nombre: 'Web nova', icono: '🚀', area_id: trabajo.id, estado: 'activo', descripcion: null })
  const tasks: [string, string | null, 'alta' | 'normal' | 'baja', string | null, boolean][] = [
    ['Demanar pressupost a dues empreses de mudances', casa.id, 'alta', addDays(t, -1), false],
    ['Donar de baixa la fibra del pis actual', casa.id, 'normal', t, false],
    ['Revisar el contracte de lloguer', casa.id, 'normal', addDays(t, 3), false],
    ['Buscar pis a Idealista', casa.id, 'normal', null, true],
    ['Definir l’arquitectura de la home', web.id, 'alta', t, false],
    ['Escriure els textos de la pàgina de preus', web.id, 'normal', addDays(t, 5), false],
    ['Comprar el regal de la Laura', null, 'baja', addDays(t, 9), false],
  ]
  for (const [titulo, proyecto_id, prioridad, fecha_limite, completada] of tasks)
    await b.insert('tareas', { titulo, proyecto_id, prioridad, fecha_limite, completada, descripcion: null })
  await b.insert('inbox', { contenido: 'Idea: newsletter mensual amb el que aprenc', descripcion: null, procesado: false })
  await b.insert('inbox', { contenido: 'Llibre recomanat: «Building a Second Brain»', descripcion: 'Me’l va recomanar en Marc', procesado: false })
  await b.insert('notas', {
    titulo: 'Com faig servir Cerebro',
    contenido:
      '## El flux\n1. **Captura** tot amb `N` (o el botó +). Sense pensar.\n2. **Processa** l’inbox: cada cosa passa a ser tasca, nota o s’esborra.\n3. **Planifica** el dia a *Avui* i reserva temps al calendari.\n\n## Dreceres\n- `N` capturar · `⌘K` cercar\n- `G` + `A/I/T/P/N/C` per navegar\n\n- [x] Provar la captura amb *demà !alta +mudança*\n- [ ] Esborrar aquests exemples',
    etiquetas: ['guia'],
    area_id: null,
    proyecto_id: null,
    url: null,
  })
  await b.insert('notas', { titulo: 'Checklist de la mudança', contenido: '- [ ] Capses\n- [ ] Canvi d’adreça al banc\n- [ ] Empadronament', etiquetas: ['checklist'], area_id: personal.id, proyecto_id: casa.id, url: null })
  await b.insert('bloques', { titulo: 'Arquitectura de la home', fecha: t, hora_inicio: '10:00', hora_fin: '11:30', tarea_id: null, proyecto_id: web.id })
  await b.insert('bloques', { titulo: 'Trucades mudança', fecha: t, hora_inicio: '16:00', hora_fin: '16:45', tarea_id: null, proyecto_id: casa.id })
}
