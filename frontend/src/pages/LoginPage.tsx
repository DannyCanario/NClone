import { Play } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { getErrorMessage } from "../api/client";
import Brand from "../components/Brand";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(getErrorMessage(err, "Email o contraseña incorrectos."));
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setEmail("demo@nclone.dev");
    setPassword("Demo1234!");
  };

  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <Brand to="/login" />
        <div className="auth-copy">
          <span className="eyebrow">Streaming, sin ruido</span>
          <h1>Todo tu entretenimiento. Solo tuyo.</h1>
          <p>
            Películas, series y perfiles independientes en una experiencia rápida,
            oscura y pensada para maratonear.
          </p>
          <ul className="auth-features">
            <li>
              <Play size={16} fill="currentColor" aria-hidden="true" /> Continuar viendo en
              cualquier dispositivo
            </li>
            <li>
              <Play size={16} fill="currentColor" aria-hidden="true" /> Hasta 5 perfiles por
              cuenta
            </li>
            <li>
              <Play size={16} fill="currentColor" aria-hidden="true" /> Mi lista e historial
              sincronizados
            </li>
          </ul>
        </div>
        <p className="auth-aside-footer">NClone · FastAPI + React + PostgreSQL</p>
      </aside>

      <section className="auth-panel">
        <div className="auth-card">
          <h2>Iniciar sesión</h2>
          <p className="auth-subtitle">Bienvenido de nuevo. ¿Seguimos donde lo dejaste?</p>

          {error && <div className="alert alert--error">{error}</div>}

          <form onSubmit={handleSubmit} className="form">
            <label className="field">
              <span>Email</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                placeholder="tu@email.com"
                required
              />
            </label>
            <label className="field">
              <span>Contraseña</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                placeholder="••••••••"
                required
              />
            </label>
            <button type="submit" className="btn btn--primary btn--block" disabled={loading}>
              {loading ? "Entrando…" : "Entrar"}
            </button>
          </form>

          <div className="auth-demo">
            <div>
              <strong>Cuenta de prueba</strong>
              <span>demo@nclone.dev · Demo1234!</span>
            </div>
            <button type="button" className="btn btn--ghost btn--sm" onClick={fillDemo}>
              Rellenar
            </button>
          </div>

          <p className="auth-switch">
            ¿Todavía no tienes cuenta? <Link to="/register">Crear una gratis</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
