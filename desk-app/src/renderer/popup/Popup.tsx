import { useEffect, useState } from 'react'
import './Popup.css'

export function Popup() {
  const [message, setMessage] = useState('')
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)

  useEffect(() => {
    window.electronAPI.getPopupData().then((data) => {
      if (!data) return
      setMessage(data.message)
      setSecondsLeft(data.duration)
    })
  }, [])

  useEffect(() => {
    if (secondsLeft === null) return
    if (secondsLeft <= 0) {
      window.electronAPI.countdownDone()
      return
    }
    const id = setTimeout(() => setSecondsLeft((current) => (current ?? 1) - 1), 1000)
    return () => clearTimeout(id)
  }, [secondsLeft])

  return (
    <div className="popup">
      <div className="popup__decor popup__decor--ring" />
      <div className="popup__decor popup__decor--dot" />

      <button
        className="popup__minimize"
        onClick={() => window.electronAPI.minimizePopup()}
        aria-label="Minimizar"
      >
        —
      </button>

      <div className="popup__content">
        <div className="popup__title">🧘 Pausa activa</div>
        <div className="popup__message">&ldquo;{message}&rdquo;</div>
        <div className="popup__countdown">
          <span className="popup__countdown-label">Cerrando en</span>
          <span className="popup__countdown-circle">{secondsLeft ?? '—'}</span>
          <span className="popup__countdown-label">s</span>
        </div>
      </div>
    </div>
  )
}
