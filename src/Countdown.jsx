import { useEffect, useState } from 'react'
import { BASE } from './data'
import { watchServerOffset } from './firebase'

// 12/12/2026 7:00 pm, hora del centro de México (UTC-6, sin horario de verano).
export const SHOW_AT = Date.parse('2026-12-12T19:00:00-06:00')

// Hora del servidor de Firebase (no la del dispositivo), actualizada cada segundo.
function useServerNow() {
  const [offset, setOffset] = useState(0)
  const [now, setNow] = useState(Date.now)
  useEffect(() => watchServerOffset(setOffset), [])
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  return now + offset
}

export function splitTime(ms) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return { días: Math.floor(s / 86400), horas: Math.floor(s / 3600) % 24, min: Math.floor(s / 60) % 60, seg: s % 60 }
}

// Muestra la cuenta regresiva hasta SHOW_AT; al llegar a cero muestra `children`.
export default function Countdown({ label = 'La presentación comienza en', children }) {
  const left = SHOW_AT - useServerNow()
  if (left <= 0) return children
  return (
    <div className="countdown fade d4" role="timer" aria-label={label}>
      <p className="countdown-label">{label}</p>
      <div className="countdown-units">
        {Object.entries(splitTime(left)).map(([unit, value]) => (
          <div key={unit} className="countdown-unit">
            <strong key={value}>{String(value).padStart(2, '0')}</strong>
            <span>{unit}</span>
          </div>
        ))}
      </div>
      <p className="countdown-date">12 de diciembre · 7:00 pm</p>
    </div>
  )
}

// Botón que aparece al terminar la cuenta: lleva al login de admin y de ahí a la presentación.
export function ShowButton() {
  return <a className="btn fade" href={`${BASE}admin/presentacion`}>Ver presentación</a>
}

// Página /presentacion: cuenta regresiva a pantalla completa hasta la hora; luego la presentación.
export function PublicShowGate({ children }) {
  const left = SHOW_AT - useServerNow()
  if (left <= 0) return children
  return (
    <main className="screen hero">
      <div className="rays" />
      <p className="eyebrow">Premios Caipirinhos</p>
      <Countdown />
      <a className="link-home" href={BASE}>← Volver al inicio</a>
    </main>
  )
}
