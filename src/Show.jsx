import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BASE, CATEGORIES, winnersOf } from './data'
import { getTallies, markPresented } from './firebase'
import { YEAR, INTRO, CONTEXT, NOMINEES, SUSPENSE, OUTRO } from './guion'
import './show.css'

const MUSIC_VOLUME = 0.15 // tenue
const MUSIC_DUCKED = 0.05 // aún más bajo mientras suena la voz

const STEPS = ['title', 'nominees', 'suspense', 'reveal']
// id estable por diapositiva: servirá para enlazar el audio (/audio/{id}.mp3) más adelante.
const SLIDES = [
  { id: 'intro', type: 'intro' },
  ...CATEGORIES.flatMap((category, i) => STEPS.map((type) => ({
    id: `${category.id}-${type}`, type, category, n: i + 1, final: i === CATEGORIES.length - 1,
  }))),
  { id: 'outro', type: 'outro' },
]

const rand = (i, salt) => ((Math.sin(i * 9301 + salt * 49297) + 1) / 2) // pseudoaleatorio estable entre renders

function Particles() {
  return (
    <div className="particles" aria-hidden="true">
      {Array.from({ length: 40 }, (_, i) => (
        <span key={i} style={{
          left: `${rand(i, 1) * 100}%`, animationDelay: `${-rand(i, 2) * 14}s`,
          animationDuration: `${8 + rand(i, 3) * 10}s`, width: 2 + rand(i, 4) * 4, height: 2 + rand(i, 4) * 4,
        }} />
      ))}
    </div>
  )
}

function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 90 }, (_, i) => (
        <span key={i} style={{
          left: `${rand(i, 5) * 100}%`, animationDelay: `${rand(i, 6) * 1.2}s`,
          animationDuration: `${2.5 + rand(i, 7) * 2.5}s`, background: ['#f7e08a', '#d4af37', '#fff', '#8a6d1d'][i % 4],
          '--drift': `${(rand(i, 8) - 0.5) * 200}px`, '--spin': `${rand(i, 9) * 1440}deg`,
        }} />
      ))}
    </div>
  )
}

// Texto que entra letra por letra.
// Texto que entra letra por letra. Cada palabra va junta (sin cortes) y el salto de línea
// ocurre solo entre palabras, para que en celular el título no se salga de la pantalla.
function Letters({ text, delay = 0, step = 40 }) {
  let n = 0
  return text.split(' ').map((word, w) => (
    <Fragment key={w}>
      {w > 0 && ' '}
      <span className="word">
        {[...word].map((ch) => (
          <span key={n} className="letter" style={{ animationDelay: `${delay + n++ * step}ms` }}>{ch}</span>
        ))}
      </span>
    </Fragment>
  ))
}

function Caption({ text }) {
  return text ? <p className="caption" key={text}>{text}</p> : null
}

function Nominees({ nominees, mode, highlight }) {
  return (
    <div className={`nominees ${mode}`}>
      {nominees.map((n, i) => (
        <figure key={n.id} className={highlight === i ? 'lit' : ''} style={{ animationDelay: `${300 + i * 180}ms` }}>
          <img src={n.photo} alt={n.name} />
          <figcaption>{n.name}</figcaption>
        </figure>
      ))}
    </div>
  )
}

function Suspense({ slide, onDone }) {
  const nominees = slide.category.nominees
  const [hl, setHl] = useState(0)
  const [count, setCount] = useState(3)
  const duration = slide.final ? 7000 : 4500

  useEffect(() => {
    // La ruleta recorre a todos por igual; no se detiene en el ganador.
    const spin = setInterval(() => setHl((h) => (h + 1) % nominees.length), slide.final ? 160 : 220)
    const tick = setInterval(() => setCount((c) => Math.max(1, c - 1)), duration / 3)
    const done = setTimeout(onDone, duration)
    return () => { clearInterval(spin); clearInterval(tick); clearTimeout(done) }
  }, [nominees.length, duration, slide.final, onDone])

  return (
    <>
      <div className="drum" aria-hidden="true"><span key={count}>{count}</span></div>
      <Nominees nominees={nominees} mode="small" highlight={hl} />
      <Caption text={SUSPENSE(slide.category.name)} />
    </>
  )
}

function Reveal({ slide, tallies }) {
  const { winners, max, total } = winnersOf(slide.category, tallies[slide.category.id])
  if (!winners.length) {
    return <h2 className="headline">Sin votos en esta categoría</h2>
  }
  return (
    <>
      <div className="flash" aria-hidden="true" />
      <div className="burst" aria-hidden="true" />
      <Confetti />
      <p className="kicker">{winners.length > 1 ? '¡Empate!' : `${slide.category.name} ${YEAR}`}</p>
      <div className="winners">
        {winners.map((w, i) => (
          <figure key={w.id} className="winner-card" style={{ animationDelay: `${i * 250}ms` }}>
            <div className="ring"><img src={w.photo} alt={w.name} /></div>
            <figcaption><Letters text={w.name} delay={900 + i * 250} step={70} /></figcaption>
          </figure>
        ))}
      </div>
      <p className="votes">{max} de {total} {total === 1 ? 'voto' : 'votos'} · {Math.round((max / total) * 100)}%</p>
    </>
  )
}

function Slide({ slide, tallies, next }) {
  const c = slide.category
  switch (slide.type) {
    case 'intro':
      return (
        <>
          <p className="kicker">Club de Fútbol · Temporada {YEAR}</p>
          <h1 className="mega"><Letters text="Premios" /><br /><span className="gold"><Letters text="Caipirinhos" delay={400} /></span></h1>
          <p className="year">{YEAR}</p>
          <Caption text={INTRO} />
        </>
      )
    case 'title':
      return (
        <>
          {slide.final && <p className="badge">★ La categoría estelar ★</p>}
          <p className="kicker">Categoría {String(slide.n).padStart(2, '0')} / {CATEGORIES.length}</p>
          <h2 className="headline"><Letters text={c.name} step={50} /></h2>
          <div className="rule" />
          <p className="context">{CONTEXT[c.id]}</p>
        </>
      )
    case 'nominees':
      return (
        <>
          <p className="kicker">{c.name}</p>
          <h2 className="headline small">{NOMINEES}</h2>
          <Nominees nominees={c.nominees} mode="big" />
        </>
      )
    case 'suspense':
      return <Suspense slide={slide} onDone={next} />
    case 'reveal':
      return <Reveal slide={slide} tallies={tallies} />
    default:
      return (
        <>
          <h1 className="mega gold"><Letters text="¡Salud!" step={90} /></h1>
          <Caption text={OUTRO} />
        </>
      )
  }
}

export default function Show({ exitTo = `${BASE}admin` }) {
  const [tallies, setTallies] = useState(null)
  const [error, setError] = useState('')
  // El hash guarda la diapositiva: si recargas, sigues donde ibas.
  const [index, setIndex] = useState(() => Math.min(SLIDES.length - 1, Math.max(0, parseInt(location.hash.slice(1)) || 0)))

  // Música de fondo en bucle; el navegador exige un clic antes de reproducir audio.
  const music = useRef(null)
  const [started, setStarted] = useState(false)
  const start = (e) => {
    e.stopPropagation()
    music.current ??= Object.assign(new Audio(`${BASE}audio/fondo.mp3`), { loop: true, volume: MUSIC_VOLUME })
    music.current.play().catch(console.error)
    setStarted(true)
  }
  useEffect(() => () => music.current?.pause(), [])

  const slide = SLIDES[index]

  // Narración de la categoría en su diapositiva de título; baja la música mientras habla.
  useEffect(() => {
    if (!started || slide.type !== 'title') return
    const voice = new Audio(`${BASE}audio/${slide.category.id}.mp3`)
    const duck = (on) => { if (music.current) music.current.volume = on ? MUSIC_DUCKED : MUSIC_VOLUME }
    voice.onplay = () => duck(true)
    voice.onended = () => duck(false)
    voice.play().catch(console.error)
    return () => { voice.pause(); duck(false) }
  }, [started, slide])

  useEffect(() => { if (slide.type === 'outro') markPresented().catch(console.error) }, [slide.type])

  // Precarga todas las fotos al abrir, para que estén listas cuando aparezca cada categoría.
  useEffect(() => {
    for (const c of CATEGORIES) for (const n of c.nominees) new Image().src = n.photo
  }, [])

  useEffect(() => { getTallies().then(setTallies, (e) => { console.error(e); setError('No se pudieron cargar los resultados.') }) }, [])
  useEffect(() => { history.replaceState(null, '', `#${index}`) }, [index])

  const go = useCallback((d) => setIndex((i) => Math.min(SLIDES.length - 1, Math.max(0, i + d))), [])
  const next = useCallback(() => go(1), [go])

  useEffect(() => {
    const onKey = (e) => {
      if (['ArrowRight', ' ', 'Enter', 'PageDown'].includes(e.key)) { e.preventDefault(); go(1) }
      else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); go(-1) }
      else if (e.key === 'f' || e.key === 'F') {
        if (document.fullscreenElement) document.exitFullscreen()
        else document.documentElement.requestFullscreen?.()
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [go])

  const final = slide.final
  const body = useMemo(() => {
    if (error) return <p className="caption">{error}</p>
    if (!tallies) return <p className="kicker">Cargando resultados…</p>
    return <Slide slide={slide} tallies={tallies} next={next} />
  }, [error, tallies, slide, next])

  return (
    <div className={`show ${final ? 'show-final' : ''} type-${slide.type}`} onClick={() => go(1)}>
      <div className="beams" aria-hidden="true"><i /><i /></div>
      <Particles />
      <div className="vignette" aria-hidden="true" />
      <section className="stage" key={slide.id}>{body}</section>
      <div className="show-progress" aria-hidden="true"><div style={{ width: `${(index / (SLIDES.length - 1)) * 100}%` }} /></div>
      {!started && (
        <button className="start-overlay" onClick={start}>
          <span className="btn">▶ Comenzar presentación</span>
        </button>
      )}
      <a className="exit" href={exitTo} onClick={(e) => e.stopPropagation()}>✕ Salir</a>
      <p className="hint-keys">→ / espacio: avanzar · ←: regresar · F: pantalla completa</p>
    </div>
  )
}
