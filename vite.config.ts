import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    // @playcanvas/react carga sync-ammo con un import() dinámico interno;
    // sin pre-empaquetarlo, la física no arranca en modo desarrollo.
    include: ['sync-ammo'],
  },
})
