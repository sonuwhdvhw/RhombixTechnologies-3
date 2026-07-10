import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#14171F',
            color: '#F0EAD6',
            border: '1px solid rgba(201,162,75,0.25)',
            borderRadius: '14px',
            backdropFilter: 'blur(12px)',
            fontSize: '14px',
            fontWeight: '500',
            boxShadow: '0 8px 32px rgba(0,0,0,0.6), 0 0 20px rgba(201,162,75,0.08)',
          },
          success: {
            iconTheme: { primary: '#C9A24B', secondary: '#0B0D14' },
          },
          error: {
            iconTheme: { primary: '#A6304C', secondary: '#fff' },
          },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
)
