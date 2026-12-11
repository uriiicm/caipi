// Diploma en PDF (A4 horizontal) con el diseño de la página, renderizado con Chrome headless.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { YEAR } from '../src/guion.js'

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url))
const TROPHY = 'M18 6h28v10c0 9-6 16-14 16S18 25 18 16zM10 9h8v5h-4c0 5 2 8 5 9l-1 4c-5-2-8-7-8-13zm44 0h-8v5h4c0 5-2 8-5 9l1 4c5-2 8-7 8-13zM29 32h6v10h-6zM22 44h20l2 8H20zM16 54h32v4H16z'

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch])

export function diplomaHtml({ person, award, final = false }) {
  const accent = final ? '#ff6b6b' : '#d4af37'
  const light = final ? '#ffd0a0' : '#f7e08a'
  const photo = readFileSync(join(PUBLIC, 'participantes', `${person.id}.jpg`)).toString('base64')
  return `<!doctype html><html lang="es"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700;900&family=Inter:wght@300;400&display=swap" rel="stylesheet">
<style>
  @page { size: A4 landscape; margin: 0; }
  * { box-sizing: border-box; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { width: 297mm; height: 210mm; overflow: hidden; }
  /* Todo dentro de una hoja de tamaño exacto: si algo se sale, Chrome encoge la página y agrega otra. */
  .sheet {
    width: 297mm; height: 210mm; overflow: hidden; contain: paint;
    background: radial-gradient(ellipse at 50% 20%, ${final ? '#3d0a12' : '#2a210f'} 0%, #0a0a0a 70%) #0a0a0a;
    color: #ece6d6; font-family: Inter, sans-serif; display: grid; place-items: center; overflow: hidden; position: relative;
  }
  .rays { position: absolute; inset: -40%; background: repeating-conic-gradient(from 0deg, ${accent}14 0 5deg, transparent 5deg 15deg);
    -webkit-mask-image: radial-gradient(circle, #000 0%, transparent 45%); }
  .frame { position: absolute; inset: 10mm; border: 1.2mm solid ${accent}; }
  .frame::after { content: ''; position: absolute; inset: 2.5mm; border: .3mm solid ${accent}99; }
  .corner { position: absolute; width: 14mm; height: 14mm; border: .6mm solid ${light}; }
  .tl { top: 15mm; left: 15mm; border-right: 0; border-bottom: 0; } .tr { top: 15mm; right: 15mm; border-left: 0; border-bottom: 0; }
  .bl { bottom: 15mm; left: 15mm; border-right: 0; border-top: 0; } .br { bottom: 15mm; right: 15mm; border-left: 0; border-top: 0; }
  main { position: relative; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 3.2mm; width: 230mm; }
  .eyebrow { font-size: 10pt; letter-spacing: .45em; text-transform: uppercase; color: ${accent}; }
  h1 { font-family: Cinzel, serif; font-weight: 900; font-size: 30pt; color: ${light}; letter-spacing: .06em; }
  .lead { font-weight: 300; font-size: 12pt; color: #b9b09a; letter-spacing: .08em; }
  .photo { width: 30mm; height: 30mm; border-radius: 50%; padding: 1mm; background: conic-gradient(${light}, ${accent}, #8a6d1d, ${light}); }
  .photo img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; border: .8mm solid #0a0a0a; display: block; }
  .name { font-family: Cinzel, serif; font-weight: 900; font-size: 40pt; color: #fff; line-height: 1; text-shadow: 0 0 8mm ${accent}66; }
  .rule { width: 90mm; height: .4mm; background: linear-gradient(90deg, transparent, ${accent}, transparent); }
  .award { font-family: Cinzel, serif; font-weight: 700; font-size: 26pt; color: ${light}; }
  .meta { font-size: 9.5pt; color: #9b927d; letter-spacing: .2em; text-transform: uppercase; }
</style></head><body>
<div class="sheet">
  <div class="rays"></div><div class="frame"></div>
  <div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div>
  <main>
    <svg width="17mm" height="17mm" viewBox="0 0 64 64"><path fill="${light}" d="${TROPHY}"/></svg>
    <p class="eyebrow">Club de Fútbol · Temporada ${YEAR}</p>
    <h1>Premios Caipirinhos</h1>
    <p class="lead">Se otorga el presente reconocimiento a</p>
    <div class="photo"><img src="data:image/jpeg;base64,${photo}" alt=""></div>
    <p class="name">${esc(person.name)}</p>
    <div class="rule"></div>
    <p class="lead">por haber sido elegido por votación del club como</p>
    <p class="award">${esc(award.category)}</p>
    <p class="meta">${award.max} de ${award.total} votos${award.tie ? ' · empate' : ''} · ${YEAR}</p>
  </main>
</div>
</body></html>`
}

// Devuelve el PDF como Buffer.
export function diplomaPdf(args) {
  const dir = mkdtempSync(join(tmpdir(), 'diploma-'))
  try {
    const html = join(dir, 'diploma.html')
    const pdf = join(dir, 'diploma.pdf')
    writeFileSync(html, diplomaHtml(args))
    execFileSync(CHROME, [
      '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
      '--virtual-time-budget=8000', // da tiempo a cargar las fuentes de Google
      `--print-to-pdf=${pdf}`, `file://${html}`,
    ], { stdio: 'ignore', timeout: 60000 })
    return readFileSync(pdf)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
