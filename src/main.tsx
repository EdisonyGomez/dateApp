// src/main.tsx  
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { languageSetting } from './lib/i18n'
import './index.css'

// el lector de pantalla y el traductor del navegador se guían por esto
const declareLanguage = () => (document.documentElement.lang = languageSetting.get())
declareLanguage()
languageSetting.subscribe(declareLanguage)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false, retry: false, staleTime: Infinity }
  }
})

// PWA: registra el Service Worker (habilita Web Push y "Add to Home Screen" en iOS)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  })
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {/* ← Aquí envolvemos TODO, incluyendo AuthProvider dentro de App */}
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>
)

