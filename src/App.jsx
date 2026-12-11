import { useState } from 'react'
import { PARTICIPANTS, CATEGORIES } from './data'
import { hasVoted, submitVotes } from './firebase'
import Countdown, { ShowButton } from './Countdown'

const YEAR = new Date().getFullYear()
const RULES = [
  'Cada participante vota una sola vez.',
  `Elige a tu preferido en cada una de las ${CATEGORIES.length} categorías.`,
  'Una vez que votas en una categoría, no hay vuelta atrás.',
  'Puedes votar por cualquier participante, incluso por ti mismo.',
  'Al final pulsa “Enviar votación” para que cuente tu voto.',
  'Lo que pasa en los Caipirinhos, se queda en los Caipirinhos.',
]

function Trophy({ size = 90 }) {
  return (
    <svg className="trophy" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f7e08a" />
          <stop offset=".5" stopColor="#d4af37" />
          <stop offset="1" stopColor="#8a6d1d" />
        </linearGradient>
      </defs>
      <path fill="url(#g)" d="M18 6h28v10c0 9-6 16-14 16S18 25 18 16zM10 9h8v5h-4c0 5 2 8 5 9l-1 4c-5-2-8-7-8-13zm44 0h-8v5h4c0 5-2 8-5 9l1 4c5-2 8-7 8-13zM29 32h6v10h-6zM22 44h20l2 8H20zM16 54h32v4H16z" />
    </svg>
  )
}

function Hero({ onStart }) {
  return (
    <section className="screen hero">
      <div className="rays" />
      <Trophy size={110} />
      <p className="eyebrow fade d1">Club de Fútbol · Edición {YEAR}</p>
      <h1 className="title fade d2">
        Premios <span className="shine">Caipirinhos</span>
      </h1>
      <p className="lead fade d3">La noche donde se reconoce lo mejor… y lo peor del equipo.</p>
      <button className="btn fade d4" onClick={onStart}>Votar</button>
      <Countdown><ShowButton /></Countdown>
    </section>
  )
}

function Login({ onLogin }) {
  const [who, setWho] = useState(null)
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')

  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (await hasVoted(who.id)) setError(`${who.name}, ya enviaste tu votación.`)
      else onLogin({ ...who, email: email.trim() })
    } catch (err) {
      console.error(err)
      setError('No se pudo conectar. Intenta de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="screen">
      <div className="card rules fade">
        <h2>Reglas</h2>
        <ol>{RULES.map((r) => <li key={r}>{r}</li>)}</ol>
      </div>

      <h2 className="section-title fade d1">¿Quién eres?</h2>
      <div className="grid">
        {PARTICIPANTS.map((p, i) => (
          <button
            key={p.id}
            className={`person pop ${who?.id === p.id ? 'selected' : ''}`}
            style={{ animationDelay: `${i * 60}ms` }}
            onClick={() => { setWho(p); setEmail(''); setError('') }}
          >
            <img src={p.photo} alt={p.name} />
            <span>{p.name}</span>
          </button>
        ))}
      </div>

      {who && (
        <form className="card login fade" onSubmit={submit} key={who.id}>
          <label htmlFor="email">Hola {who.name}, ingresa tu correo electrónico</label>
          <p className="hint">Lo usaremos para enviarte tu premio en caso de que ganes.</p>
          <input
            id="email" type="email" inputMode="email" autoFocus autoComplete="email" required
            value={email} onChange={(e) => { setEmail(e.target.value); setError('') }}
            placeholder="tucorreo@ejemplo.com"
          />
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn" disabled={!email.trim() || loading}>{loading ? 'Verificando…' : 'Entrar'}</button>
        </form>
      )}
    </section>
  )
}

function Voting({ voter, onDone }) {
  const [index, setIndex] = useState(0)
  const [votes, setVotes] = useState({})
  const [picked, setPicked] = useState(null)
  const { id: category, name: categoryName, nominees } = CATEGORIES[index]
  const isFinal = index === CATEGORIES.length - 1

  const confirm = () => {
    const next = { ...votes, [category]: picked }
    setVotes(next)
    setPicked(null)
    if (isFinal) onDone(next)
    else setIndex(index + 1)
  }

  return (
    <section className={`screen ${isFinal ? 'final' : ''}`}>
      <p className="eyebrow">Votante: {voter.name}</p>
      <div className="progress" aria-label={`Categoría ${index + 1} de ${CATEGORIES.length}`}>
        <div style={{ width: `${(index / CATEGORIES.length) * 100}%` }} />
      </div>
      <p className="counter">Categoría {index + 1} / {CATEGORIES.length}</p>

      <div key={category} className="slide">
        {isFinal && <p className="badge">★ La categoría estelar ★</p>}
        <h2 className="category">{categoryName}</h2>
        <div className="grid">
          {nominees.map((p, i) => (
            <button
              key={p.id}
              className={`person pop ${picked === p.id ? 'selected' : ''}`}
              style={{ animationDelay: `${i * 50}ms` }}
              onClick={() => setPicked(p.id)}
              aria-pressed={picked === p.id}
            >
              <img src={p.photo} alt={p.name} />
              <span>{p.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="actions">
        <p className="hint">Al confirmar ya no podrás cambiar tu voto.</p>
        <button className="btn" disabled={!picked} onClick={confirm}>
          {isFinal ? 'Confirmar y ver resumen' : 'Confirmar voto'}
        </button>
      </div>
    </section>
  )
}

function Summary({ voter, votes, onSent }) {
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const send = async () => {
    setSending(true)
    setError('')
    try {
      await submitVotes(voter.id, votes, voter.email)
      onSent()
    } catch (err) {
      console.error(err)
      // Las reglas rechazan un segundo envío del mismo votante.
      setError('No se pudo enviar la votación (¿ya votaste o no hay conexión?).')
      setSending(false)
    }
  }
  return (
    <section className="screen">
      <h2 className="section-title fade">Tu votación, {voter.name}</h2>
      <ul className="summary">
        {CATEGORIES.map((c, i) => {
          const p = c.nominees.find((n) => n.id === votes[c.id])
          return (
            <li key={c.id} className={`fade ${i === CATEGORIES.length - 1 ? 'final-row' : ''}`} style={{ animationDelay: `${i * 70}ms` }}>
              <span>{c.name}</span>
              <span className="winner"><img src={p.photo} alt="" />{p.name}</span>
            </li>
          )
        })}
      </ul>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn big fade" onClick={send} disabled={sending}>
        {sending ? 'Enviando…' : 'Enviar votación'}
      </button>
    </section>
  )
}

function Thanks({ voter }) {
  return (
    <section className="screen hero">
      <div className="rays" />
      <Trophy size={120} />
      <h1 className="title fade">¡Gracias, <span className="shine">{voter.name}</span>!</h1>
      <p className="lead fade d1">Tu votación fue registrada. Nos vemos en la premiación.</p>
    </section>
  )
}

export default function App() {
  const [step, setStep] = useState('hero')
  const [voter, setVoter] = useState(null)
  const [votes, setVotes] = useState(null)

  return (
    <main>
      {step === 'hero' && <Hero onStart={() => setStep('login')} />}
      {step === 'login' && <Login onLogin={(v) => { setVoter(v); setStep('vote') }} />}
      {step === 'vote' && <Voting voter={voter} onDone={(v) => { setVotes(v); setStep('summary') }} />}
      {step === 'summary' && <Summary voter={voter} votes={votes} onSent={() => setStep('thanks')} />}
      {step === 'thanks' && <Thanks voter={voter} />}
    </main>
  )
}
