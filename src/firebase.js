import { initializeApp } from 'firebase/app'
import { getDatabase, ref, get, update, increment, serverTimestamp, onValue, set } from 'firebase/database'

const db = getDatabase(initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}))

export const hasVoted = async (voterId) => (await get(ref(db, `votes/${voterId}`))).exists()

// Estructura:
//   votes/{votante}          -> { votes: { categoria: participante }, submittedAt }
//   emails/{votante}         -> correo para enviar el premio (privado)
//   tallies/{categoria}/{participante} -> conteo (listo para gráficas de pastel)
// Una sola escritura multi-ruta: o se guarda todo o nada.
export async function submitVotes(voterId, votes, email) {
  const updates = {
    [`votes/${voterId}`]: { votes, submittedAt: serverTimestamp() },
    // emails/ es privado (sin lectura pública): solo se ve desde la consola de Firebase.
    [`emails/${voterId}`]: email,
  }
  for (const [category, participant] of Object.entries(votes)) {
    updates[`tallies/${category}/${participant}`] = increment(1)
  }
  await update(ref(db), updates)
}

// Escucha los conteos en vivo; devuelve la función para dejar de escuchar.
export const watchTallies = (onData, onError) =>
  onValue(ref(db, 'tallies'), (snap) => onData(snap.val() || {}), onError)

// Foto fija de los conteos al momento de correr la presentación.
// meta/presented: la presentación ya llegó al final al menos una vez (desbloquea Resultados en /admin).
export const markPresented = () => set(ref(db, 'meta/presented'), true)
export const watchPresented = (onData, onError) =>
  onValue(ref(db, 'meta/presented'), (snap) => onData(snap.val() === true), onError)

export const getTallies = async () => (await get(ref(db, 'tallies'))).val() || {}

// Diferencia entre el reloj del dispositivo y el del servidor (ms), para no depender de la hora del celular.
export const watchServerOffset = (onData) =>
  onValue(ref(db, '.info/serverTimeOffset'), (snap) => onData(snap.val() || 0))
