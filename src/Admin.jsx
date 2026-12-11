import { useEffect, useState } from 'react'
import { BASE, CATEGORIES, PARTICIPANTS } from './data'
import { watchTallies, watchPresented } from './firebase'

// shortcut: clave en el cliente, cualquiera que lea el JS la ve; usar Firebase Auth si se necesita seguridad real.
const ADMIN_KEY = 'caipi123'
// Paleta categórica validada (modo oscuro); el color sigue al nominado, no a su posición.
const COLORS = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263']
const OTHER = '#6b665c'

// localStorage (no sessionStorage) para que la presentación en otra pestaña no pida la clave otra vez.
const session = {
  get: () => { try { return localStorage.getItem('admin') === '1' } catch { return false } },
  set: () => { try { localStorage.setItem('admin', '1') } catch { /* sin storage: pedirá la clave otra vez */ } },
  clear: () => { try { localStorage.removeItem('admin') } catch { /* nada que borrar */ } },
}

// Slices en orden fijo de nominados; más de 8 con votos -> los menores se agrupan en "Otros".
export function buildSlices(nominees, counts) {
  const voted = nominees.filter((n) => counts[n.id] > 0)
  const keep = voted.length > COLORS.length
    ? new Set([...voted].sort((a, b) => counts[b.id] - counts[a.id]).slice(0, COLORS.length - 1).map((n) => n.id))
    : new Set(voted.map((n) => n.id))
  const slices = voted.filter((n) => keep.has(n.id))
    .map((n, i) => ({ id: n.id, name: n.name, value: counts[n.id], color: COLORS[i] }))
  const rest = voted.filter((n) => !keep.has(n.id)).reduce((s, n) => s + counts[n.id], 0)
  if (rest) slices.push({ id: '_otros', name: 'Otros', value: rest, color: OTHER })
  return slices
}

function Pie({ slices, total }) {
  const [hover, setHover] = useState(null)
  let offset = 0
  const shown = hover ?? slices[0]
  return (
    <div className="pie">
      <svg viewBox="0 0 42 42" role="img" aria-label="Gráfica de pastel">
        <circle cx="21" cy="21" r="15.915" fill="none" stroke="#221f1a" strokeWidth="6" />
        {slices.map((s) => {
          const pct = (s.value / total) * 100
          const gap = slices.length > 1 ? 0.8 : 0 // separación entre rebanadas
          const el = (
            <circle
              key={s.id} cx="21" cy="21" r="15.915" fill="none"
              stroke={s.color} strokeWidth={hover?.id === s.id ? 7.5 : 6}
              strokeDasharray={`${Math.max(pct - gap, 0)} ${100 - pct + gap}`}
              strokeDashoffset={25 - offset}
              className="slice"
              onMouseEnter={() => setHover(s)} onMouseLeave={() => setHover(null)}
            >
              <title>{`${s.name}: ${s.value} (${Math.round(pct)}%)`}</title>
            </circle>
          )
          offset += pct
          return el
        })}
      </svg>
      <div className="pie-center">
        {shown && <>
          <strong>{Math.round((shown.value / total) * 100)}%</strong>
          <span>{shown.name}</span>
        </>}
      </div>
    </div>
  )
}

function CategoryCard({ category, counts, index, isFinal }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  const slices = buildSlices(category.nominees, counts)
  const colorOf = Object.fromEntries(slices.map((s) => [s.id, s.color]))
  const rows = [...category.nominees].sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0))
  const max = Math.max(1, ...rows.map((n) => counts[n.id] || 0))

  return (
    <article className={`card admin-card fade ${isFinal ? 'final-card' : ''}`} style={{ animationDelay: `${index * 80}ms` }}>
      <header>
        <h3>{category.name}</h3>
        <span className="muted">{total} {total === 1 ? 'voto' : 'votos'}</span>
      </header>
      {total === 0 ? <p className="muted empty">Aún no hay votos.</p> : (
        <div className="admin-body">
          <Pie slices={slices} total={total} />
          <ul className="bars">
            {rows.map((n) => {
              const v = counts[n.id] || 0
              return (
                <li key={n.id} title={`${n.name}: ${v}`}>
                  <img src={n.photo} alt="" />
                  <span className="bar-name">
                    <i style={{ background: colorOf[n.id] || (v ? OTHER : 'transparent') }} />{n.name}
                  </span>
                  <span className="bar-track"><span className="bar" style={{ width: `${(v / max) * 100}%`, background: colorOf[n.id] || OTHER }} /></span>
                  <span className="bar-value">{v} · {Math.round((v / total) * 100)}%</span>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </article>
  )
}

function Dashboard() {
  const [tallies, setTallies] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => watchTallies(setTallies, (e) => { console.error(e); setError('No se pudo leer la base de datos.') }), [])

  if (error) return <p className="error">{error}</p>
  if (!tallies) return <p className="muted">Cargando resultados…</p>

  // Cada votante vota en todas las categorías: el máximo de votos de una categoría = votantes.
  const voters = Math.max(0, ...CATEGORIES.map((c) => Object.values(tallies[c.id] || {}).reduce((a, b) => a + b, 0)))
  return (
    <>
      <div className="stat fade">
        <strong>{voters}<small> / {PARTICIPANTS.length}</small></strong>
        <span>votaciones recibidas · en vivo</span>
      </div>
      <div className="admin-list">
        {CATEGORIES.map((c, i) => (
          <CategoryCard key={c.id} category={c} counts={tallies[c.id] || {}} index={i} isFinal={i === CATEGORIES.length - 1} />
        ))}
      </div>
    </>
  )
}

export function AdminGate({ children }) {
  const [ok, setOk] = useState(session.get)
  const [key, setKey] = useState('')
  const [error, setError] = useState('')

  const submit = (e) => {
    e.preventDefault()
    if (key === ADMIN_KEY) { session.set(); setOk(true) } else setError('Clave incorrecta')
  }

  if (ok) return children
  return (
    <main className="screen admin">
      <p className="eyebrow">Panel de administración</p>
      <form className="card login fade" onSubmit={submit}>
          <label htmlFor="key">Clave de administrador</label>
          <input id="key" type="password" autoFocus value={key} onChange={(e) => { setKey(e.target.value); setError('') }} />
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn" disabled={!key}>Entrar</button>
      </form>
    </main>
  )
}

export default function Admin() {
  const [presented, setPresented] = useState(null) // null = cargando
  useEffect(() => watchPresented(setPresented, (e) => { console.error(e); setPresented(false) }), [])

  return (
    <AdminGate>
      <main className="screen admin">
        <p className="eyebrow">Panel de administración</p>
        <h1 className="title admin-title">Resultados <span className="shine">Caipirinhos</span></h1>
        <nav className="tabs">
          {presented && <span className="tab active">Resultados</span>}
          <a className="tab" href={`${BASE}admin/presentacion`} target="_blank" rel="noopener">Presentación ↗</a>
          <button className="tab logout" onClick={() => { session.clear(); location.assign(`${BASE}admin`) }}>Cerrar sesión</button>
        </nav>
        {presented === null ? <p className="muted">Cargando…</p>
          : presented ? <Dashboard />
          : <p className="card muted fade locked">Los resultados se mostrarán cuando la presentación se haya reproducido completa al menos una vez.</p>}
      </main>
    </AdminGate>
  )
}
