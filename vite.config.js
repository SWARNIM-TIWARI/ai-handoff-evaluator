import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vite config — minimal setup for a single-page React app.
// No special aliases or plugins needed beyond the React transform.
export default defineConfig({
  plugins: [react()],
})
