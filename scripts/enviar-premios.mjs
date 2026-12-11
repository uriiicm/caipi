// Envía por correo (Resend) los premios a cada ganador que dejó su correo al votar.
//
//   npm run premios            -> vista previa: muestra quién recibiría qué, NO envía nada
//   npm run premios -- --enviar -> envía los correos
//
// Requisitos: RESEND_API_KEY en .env.local y sesión iniciada en la CLI de Firebase
// (los correos en /emails son privados; se leen con tu cuenta de admin).
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { CATEGORIES, PARTICIPANTS, winnersOf } from '../src/data.js'
import { YEAR } from '../src/guion.js'
import { diplomaPdf } from './diploma.mjs'

const PROJECT = 'caipi-942af'
const FROM = 'Premios Caipirinhos <premios@nopalcode.com>'
const SITE = 'https://uriiicm.github.io/caipi/'

// Un correo por ganador, con todos sus premios. Solo participantes con correo registrado.
export function buildAwards(tallies, emails) {
  const byPerson = new Map()
  const noEmail = []
  for (const c of CATEGORIES) {
    const { winners, max, total } = winnersOf(c, tallies[c.id])
    for (const w of winners) {
      const person = PARTICIPANTS.find((p) => p.id === w.id)
      const email = person && emails[person.id]
      if (!email) { noEmail.push(`${c.name}: ${w.name}`); continue }
      const entry = byPerson.get(person.id) ?? { person, email, awards: [] }
      entry.awards.push({ id: c.id, category: c.name, max, total, tie: winners.length > 1, final: c === CATEGORIES.at(-1) })
      byPerson.set(person.id, entry)
    }
  }
  return { recipients: [...byPerson.values()], noEmail }
}

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch])

export function emailHtml({ person, awards }) {
  const rows = awards.map((a) => `
    <tr><td style="padding:14px 0;border-bottom:1px solid #3a2f12">
      <div style="font-family:Georgia,serif;font-size:20px;color:#f7e08a">🏆 ${esc(a.category)}${a.tie ? ' <span style="font-size:13px;color:#9b927d">(empate)</span>' : ''}</div>
      <div style="font-size:13px;color:#9b927d;margin-top:4px">${a.max} de ${a.total} votos</div>
    </td></tr>`).join('')
  return `<!doctype html><html><body style="margin:0;background:#0a0a0a;padding:32px 16px;font-family:Arial,sans-serif;color:#ece6d6">
  <table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#141210;border:1px solid #8a6d1d;border-radius:4px">
    <tr><td style="padding:32px 28px;text-align:center">
      <div style="letter-spacing:4px;font-size:12px;color:#d4af37;text-transform:uppercase">Premios Caipirinhos ${YEAR}</div>
      <h1 style="font-family:Georgia,serif;color:#f7e08a;font-size:30px;margin:12px 0 4px">¡Felicidades, ${esc(person.name)}!</h1>
      <p style="color:#9b927d;margin:0 0 20px">El club ha hablado y ${awards.length > 1 ? 'te llevas estos premios' : 'te llevas este premio'}:</p>
      <table role="presentation" width="100%" style="text-align:left">${rows}</table>
      <p style="margin:20px 0 0;color:#ece6d6;font-size:14px">📎 ${awards.length > 1 ? 'Tus diplomas van adjuntos' : 'Tu diploma va adjunto'} en PDF, listo para descargar e imprimir.</p>
      <p style="margin:24px 0 0;color:#9b927d;font-size:13px">Lo que pasa en los Caipirinhos, se queda en los Caipirinhos.<br><a href="${SITE}" style="color:#d4af37">${SITE}</a></p>
    </td></tr>
  </table></body></html>`
}

function dbGet(path) {
  const out = execFileSync('npx', ['-y', 'firebase-tools@latest', 'database:get', path, '--project', PROJECT], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
  return JSON.parse(out) ?? {}
}

function resendKey() {
  const line = readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split('\n').find((l) => l.startsWith('RESEND_API_KEY='))
  const key = line?.slice('RESEND_API_KEY='.length).trim()
  if (!key) throw new Error('Falta RESEND_API_KEY en .env.local')
  return key
}

async function main() {
  const send = process.argv.includes('--enviar')
  const key = send && resendKey()
  const { recipients, noEmail } = buildAwards(dbGet('/tallies'), dbGet('/emails'))

  console.log(`\n${send ? 'ENVIANDO' : 'VISTA PREVIA (no se envía nada; usa --enviar)'}\n`)
  for (const r of recipients) console.log(`• ${r.person.name} <${r.email}>: ${r.awards.map((a) => a.category).join(', ')}`)
  if (!recipients.length) console.log('Nadie a quien enviar todavía.')
  if (noEmail.length) console.log(`\nGanadores sin correo (no se les envía):\n  ${noEmail.join('\n  ')}`)
  if (!send) return

  let failed = 0
  for (const r of recipients) {
    const attachments = r.awards.map((a) => ({
      filename: `diploma-${a.id}.pdf`,
      content: diplomaPdf({ person: r.person, award: a, final: a.final }).toString('base64'),
    }))
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`, 'Content-Type': 'application/json',
        // Si corres el script dos veces en 24 h, Resend no duplica el correo.
        'Idempotency-Key': `caipirinhos-${YEAR}-${r.person.id}`,
      },
      body: JSON.stringify({ from: FROM, to: [r.email], subject: `🏆 ¡Ganaste en los Premios Caipirinhos ${YEAR}!`, html: emailHtml(r), attachments }),
    })
    const body = await res.json().catch(() => ({}))
    if (res.ok) console.log(`✔ ${r.person.name}: enviado (${body.id})`)
    else { failed++; console.error(`✘ ${r.person.name}: ${res.status} ${body.message ?? ''}`) }
  }
  if (failed) process.exitCode = 1
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e.message); process.exit(1) })
