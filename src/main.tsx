import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './tokens/tokens.css'
import './tokens/typography.css'
import './index.css'
import App from './App'
// Agentation: dev-only toolbar (bottom right) to click elements, add notes and copy them for the AI agent.
import { Agentation } from 'agentation'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    {import.meta.env.DEV && <Agentation endpoint="http://localhost:4747" />}
  </StrictMode>,
)
