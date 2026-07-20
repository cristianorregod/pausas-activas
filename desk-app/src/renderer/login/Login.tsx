import { useState } from 'react'
import type { FormEvent } from 'react'
import logoIdico from '../../assets/logo_idico.png'
import './Login.css'

export function Login() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await window.electronAPI.login(email.trim())
    } catch {
      setError('No pudimos verificar el email. Revisalo e intentá de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login">
      <header className="login__header">
        <div className="login__decor login__decor--big" />
        <div className="login__decor login__decor--small" />
        <img className="login__logo" src={logoIdico} alt="IDICO" />
        <div className="login__subtitle">{'// PAUSAS ACTIVAS'}</div>
      </header>

      <form className="login__body" onSubmit={handleSubmit}>
        <label className="login__field">
          <span className="login__label">Email corporativo</span>
          <input
            className={`login__input ${error ? 'login__input--error' : ''}`}
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="nombre@empresa.com"
            autoFocus
            required
          />
        </label>

        {error && <div className="login__error">⚠ {error}</div>}

        <button className="login__submit" type="submit" disabled={loading || !email}>
          {loading ? 'Ingresando…' : 'Ingresar →'}
        </button>

        <div className="login__footer">v1.0.0</div>
      </form>
    </div>
  )
}
