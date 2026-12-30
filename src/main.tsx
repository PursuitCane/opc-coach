import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import FullApp from './App.tsx'
import Guest from './guest/Guest'

const App = import.meta.env.MODE === 'guest' ? Guest : FullApp

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
