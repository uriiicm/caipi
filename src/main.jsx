import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import Admin, { AdminGate } from './Admin.jsx'
import Show from './Show.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {location.pathname.startsWith('/admin/presentacion') ? <AdminGate><Show /></AdminGate>
      : location.pathname.startsWith('/admin') ? <Admin /> : <App />}
  </StrictMode>,
)
