import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// The kit first: it loads the three faces and the radius constants, and its
// BASE section is deliberately overridable. index.css comes after and wins
// wherever the two disagree (canvas colour, type scale, the non-scrolling
// shell), which is the arrangement ui-kit/README.md describes.
import './ui-kit/tokens.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
