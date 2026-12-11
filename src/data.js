// Prefijo de rutas ("/" en local, "/caipi/" en GitHub Pages); '/' fuera de Vite (scripts de node).
export const BASE = import.meta.env?.BASE_URL ?? '/'

// shortcut: teléfonos de prueba en el código, moverlos a la BD cuando se conecte.
export const PARTICIPANTS = [
  { id: 'alan', name: 'Alan', phone: '1234' },
  { id: 'arturo', name: 'Arturo', phone: '1234' },
  { id: 'daniel', name: 'Daniel', phone: '1234' },
  { id: 'eduardo', name: 'Eduardo', phone: '1234' },
  { id: 'enrique', name: 'Enrique', phone: '1234' },
  { id: 'marlom', name: 'Marlom', phone: '1234' },
  { id: 'nestor', name: 'Néstor', phone: '1234' },
  { id: 'noel', name: 'Noel', phone: '1234' },
  { id: 'uriel', name: 'Uriel', phone: '1234' },
  { id: 'vladi', name: 'Vladi', phone: '1234' },
].map((p) => ({ ...p, photo: `${BASE}participantes/${p.id}.png` }))

const people = (folder, names) =>
  names.map((name) => ({ id: slug(name), name, photo: `${BASE}${folder}/${slug(name)}.png` }))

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
