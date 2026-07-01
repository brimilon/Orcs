import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Sin StrictMode: el reducer del juego tira dados (Math.random) y la doble
// invocación de desarrollo duplicaría tiradas y entradas de crónica.
createRoot(document.getElementById('root')!).render(<App />)
