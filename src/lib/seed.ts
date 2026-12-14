import type { Backend } from './backend'
import { addDays, today } from './date'

/** A small example workspace for the first time someone uses local mode. */
export async function seedLocal(b: Backend) {
  const t = today()
  const personal = await b.insert('areas', { nombre: 'Personal', icono: '🌱' })
  const trabajo = await b.insert('areas', { nombre: 'Trabajo', icono: '💼' })
  const casa = await b.insert('proyectos', { nombre: 'Mudanza', icono: '📦', area_id: personal.id, estado: 'activo', descripcion: 'Cambiar de piso antes de febrero' })
  const web = await b.insert('proyectos', { nombre: 'Nueva web', icono: '🚀', area_id: trabajo.id, estado: 'activo', descripcion: null })
  const tasks: [string, string | null, 'alta' | 'normal' | 'baja', string | null, boolean][] = [
    ['Pedir presupuesto a dos empresas de mudanzas', casa.id, 'alta', addDays(t, -1), false],
    ['Dar de baja la fibra del piso actual', casa.id, 'normal', t, false],
    ['Revisar el contrato de alquiler', casa.id, 'normal', addDays(t, 3), false],
    ['Buscar piso en Idealista', casa.id, 'normal', null, true],
    ['Definir la arquitectura de la home', web.id, 'alta', t, false],
    ['Escribir textos de la página de precios', web.id, 'normal', addDays(t, 5), false],
    ['Comprar regalo para Laura', null, 'baja', addDays(t, 9), false],
  ]
  for (const [titulo, proyecto_id, prioridad, fecha_limite, completada] of tasks)
    await b.insert('tareas', { titulo, proyecto_id, prioridad, fecha_limite, completada, descripcion: null })
  await b.insert('inbox', { contenido: 'Idea: newsletter mensual con lo que aprendo', descripcion: null, procesado: false })
  await b.insert('inbox', { contenido: 'Libro recomendado: «Building a Second Brain»', descripcion: 'Me lo recomendó Marc', procesado: false })
  await b.insert('notas', {
    titulo: 'Cómo uso Cerebro',
    contenido:
      '## El flujo\n1. **Captura** todo con `N` (o el botón +). Sin pensar.\n2. **Procesa** el inbox: cada cosa pasa a ser tarea, nota o se borra.\n3. **Planifica** el día en *Hoy* y reserva tiempo en el calendario.\n\n## Atajos\n- `N` capturar · `⌘K` buscar\n- `G` + `H/I/T/P/N/C` para navegar\n\n- [x] Probar la captura con *mañana !alta +mudanza*\n- [ ] Borrar estos ejemplos',
    etiquetas: ['guía'],
    area_id: null,
    proyecto_id: null,
    url: null,
  })
  await b.insert('notas', { titulo: 'Checklist de la mudanza', contenido: '- [ ] Cajas\n- [ ] Cambio de dirección en el banco\n- [ ] Empadronamiento', etiquetas: ['checklist'], area_id: personal.id, proyecto_id: casa.id, url: null })
  await b.insert('bloques', { titulo: 'Arquitectura de la home', fecha: t, hora_inicio: '10:00', hora_fin: '11:30', tarea_id: null, proyecto_id: web.id })
  await b.insert('bloques', { titulo: 'Llamadas mudanza', fecha: t, hora_inicio: '16:00', hora_fin: '16:45', tarea_id: null, proyecto_id: casa.id })
}
