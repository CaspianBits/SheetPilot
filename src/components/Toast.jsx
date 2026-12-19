import { createContext, useCallback, useContext, useState } from 'react'

const ToastContext = createContext(() => {})

let toastId = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const push = useCallback((message, tone = 'neutral') => {
    const id = ++toastId
    setToasts((list) => [...list.slice(-3), { id, message, tone, leaving: false }])
    setTimeout(() => setToasts((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t))), 3200)
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3550)
  }, [])

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.tone} ${t.leaving ? 'is-leaving' : ''}`}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
