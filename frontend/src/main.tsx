import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import { applyTheme } from './theme'
import App from './App'
import { ZitereToaster } from './notify'

applyTheme()
document.documentElement.classList.add('dark')

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  applyTheme()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/pay/:saleId" element={<App />} />
        <Route path="/*" element={<App />} />
      </Routes>
      <ZitereToaster />
    </BrowserRouter>
  </StrictMode>,
)
