// main.jsx — The entry point for the React application.
// Vite picks this up via index.html's <script type="module"> tag.
// StrictMode is enabled: it double-invokes renders in development
// to help surface side effects. Has zero effect in production.

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
