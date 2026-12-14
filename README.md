# Cerebro 2.0

El teu segon cervell: captura, organitza (mètode PARA) i executa. Reescriptura completa de la v1 (Create React App), mantenint **les mateixes taules de Supabase**, així que totes les dades antigues segueixen funcionant.

## Què hi ha de nou

- **Interfície en català.**
- **Avui** com a pantalla principal: tasques atrasades, d'avui i dels propers 7 dies, agenda del dia i projectes en marxa amb progrés.
- **Captura ràpida global** (`N` o botó `+`) amb llenguatge natural:
  `Trucar al propietari demà !alta +mudança #pis` → tasca per demà, prioritat alta, al projecte Mudança.
  Entén `avui`, `demà`, `demà passat`, dies de la setmana (`divendres`), `d'aquí a 3 dies`, `25/12`, `!alta`/`!baixa`, `+projecte`, `#etiqueta` (també les paraules en castellà).
- **Paleta d'ordres** (`⌘K` / `Ctrl+K`): cerca a tasques, notes, projectes i àrees, i navegació. Dreceres `G` + `A/I/T/P/N/C` per anar a cada secció.
- **Inbox per teclat**: `↑/↓` per moure't, `T` tasca, `O` nota, `E` arxivar, `X` eliminar.
- **Calendari** setmanal (vista de dia al mòbil): arrossega blocs per moure'ls, estira'ls per canviar la durada, i arrossega tasques "sense planificar" al calendari per reservar-hi temps.
- **Notes en Markdown** amb checklists, enllaços i vista prèvia.
- **Desfer** després d'eliminar (adéu als modals de confirmació).
- **Tema clar/fosc** (segueix el del sistema), disseny responsive i instal·lable com a app (PWA).
- **Mode local** sense compte: les dades es guarden al navegador (ve amb un exemple per provar-ho).
- URLs reals per a cada secció i projecte (`/projectes/:id`), botó enrere del navegador inclòs.
- Dates en hora local (la v1 feia servir UTC i a la nit mostrava el dia equivocat).

## Stack

Vite · React 19 · TypeScript · Tailwind CSS 4 · React Router · Zustand · Supabase

Totes les dades es carreguen un cop en un store central amb actualitzacions optimistes (la v1 tornava a demanar-ho tot a cada pàgina).

## Desenvolupament

```bash
npm install
npm run dev
```

Per defecte es connecta al projecte de Supabase de la v1. Per fer servir un altre projecte, copia `.env.example` a `.env` i omple `VITE_SUPABASE_URL` i `VITE_SUPABASE_ANON_KEY`.

```bash
npm run build   # comprova tipus i genera dist/
```

### Taules de Supabase

`inbox`, `areas`, `proyectos`, `tareas`, `notas`, `bloques` (cap canvi d'esquema respecte la v1). Cada fila té `user_id`; cal tenir Row Level Security activat perquè cada usuari només vegi les seves dades.

## Estructura

```
src/
  lib/         tipus, backend (Supabase / local), dates, parser de llenguatge natural, markdown
  store/       store central (Zustand) i hooks
  components/  layout, captura ràpida, paleta, editors (tasca, nota, bloc, àrea, projecte), UI
  pages/       Avui, Inbox, Tasques, Projectes, Projecte, Notes, Calendari
```
