import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

/*
 * Служебный сценарий приложения включаем только там, где браузер это
 * разрешает: по HTTPS и на localhost. Сейчас сайт работает по обычному
 * HTTP, поэтому строка ничего не делает — но как только появится домен
 * с сертификатом, ускорение и работа без связи включатся сами.
 */
if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.warn('Служебный сценарий не зарегистрирован:', error)
    })
  })
}
