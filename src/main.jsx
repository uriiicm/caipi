import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import Admin, { AdminGate } from './Admin.jsx'
import Show from './Show.jsx'
import { BASE } from './data'
import { PublicShowGate } from './Countdown'

const path = '/' + location.pathname.slice(BASE.length)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* /presentacion y /admin/presentacion: login de admin y luego cuenta regresiva hasta la hora */}
    {path.startsWith('/admin/presentacion') || path.startsWith('/presentacion')
      ? <AdminGate><PublicShowGate><Show /></PublicShowGate></AdminGate>
      : path.startsWith('/admin') ? <Admin /> : <App />}
  </StrictMode>,
)
