// Prefijo de rutas ("/" en local, "/caipi/" en GitHub Pages); '/' fuera de Vite (scripts de node).
export const BASE = import.meta.env?.BASE_URL ?? '/'

export const PARTICIPANTS = [
  { id: 'alan', name: 'Alan' },
  { id: 'arturo', name: 'Arturo' },
  { id: 'daniel', name: 'Daniel' },
  { id: 'eduardo', name: 'Eduardo' },
  { id: 'enrique', name: 'Enrique' },
  { id: 'marlom', name: 'Marlom' },
  { id: 'nestor', name: 'Néstor' },
  { id: 'noel', name: 'Noel' },
  { id: 'uriel', name: 'Uriel' },
  { id: 'vladi', name: 'Vladi' },
].map((p) => ({ ...p, photo: `${BASE}participantes/${p.id}.jpg` }))

const people = (folder, names) =>
  names.map((name) => ({ id: slug(name), name, photo: `${BASE}${folder}/${slug(name)}.jpg` }))

// Sin acentos ni espacios: es la clave en Firebase (tallies/{categoria}/{nominado}).
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '-')

// nominees: quiénes aparecen en esa categoría (por defecto, todos los participantes).
// La última es la categoría estelar.
export const CATEGORIES = [
  { name: 'Ausente del año', nominees: PARTICIPANTS.filter((p) => ['vladi', 'nestor', 'daniel'].includes(p.id)) },
  { name: 'Homosexual del año' },
  { name: 'El 10 del año', nominees: people('diez', ['Messi', 'Nico Paz', 'Uriel']) },
  { name: 'Mandilón del año' },
  { name: 'Pendejo revelación' },
  { name: 'Payasito del año' },
  { name: 'Machista del año' },
  { name: 'Gol del año' },
  { name: 'Cagada del año' },
  { name: 'Pobretón del año' },
  { name: 'Tetas del año', nominees: people('por', ['Ari', 'Mía', 'Noel']) },
  { name: 'Presidente del año', nominees: people('presidente', ['Cerezo', 'Enrique', 'Florentino', 'Laporta']) },
  { name: 'Pendejo del año' },
].map((c) => ({ id: slug(c.name), nominees: PARTICIPANTS, ...c }))

// Ganador(es) con más votos; empate -> varios; sin votos -> ninguno.
export function winnersOf(category, counts = {}) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  const max = Math.max(0, ...category.nominees.map((n) => counts[n.id] || 0))
  const winners = max ? category.nominees.filter((n) => (counts[n.id] || 0) === max) : []
  return { winners, max, total }
}
