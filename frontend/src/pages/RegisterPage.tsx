import { Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { getErrorMessage } from "../api/client";
import Brand from "../components/Brand";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setLoading(true);
    try {
      await register({
        email,
        password,
        full_name: fullName.trim() || null,
      });
      navigate("/profiles");
    } catch (err) {
      setError(getErrorMessage(err, "No se pudo crear la cuenta."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <aside className="auth-aside auth-aside--register">
        <Brand to="/register" />
        <div className="auth-copy">
          <span className="eyebrow">Tu cine personal</span>
          <h1>Crea tu cuenta y empieza a ver.</h1>
          <p>
            Un perfil principal se crea automáticamente. Después podrás añadir perfiles
            infantiles o temáticos para cada persona de la casa.
          </p>
          <ul className="auth-features">
            <li>
              <Sparkles size={16} aria-hidden="true" /> Catálogo curado de películas y series
            </li>
            <li>
              <Sparkles size={16} aria-hidden="true" /> Sin anuncios, sin ruido
            </li>
            <li>
              <Sparkles size={16} aria-hidden="true" /> Progreso guardado automáticamente
            </li>
          </ul>
        </div>
        <p className="auth-aside-footer">NClone · Demo funcional autohospedada</p>
      </aside>

      <section className="auth-panel">
        <div className="auth-card">
          <h2>Crear cuenta</h2>
          <p className="auth-subtitle">Solo necesitas un email y una contraseña.</p>

          {error && <div className="alert alert--error">{error}</div>}

          <form onSubmit={handleSubmit} className="form">
            <label className="field">
              <span>Nombre (opcional)</span>
              <input
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                autoComplete="name"
                placeholder="Tu nombre"
                maxLength={120}
              />
            </label>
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
            <div className="field-row">
              <label className="field">
                <span>Contraseña</span>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  placeholder="Mínimo 8 caracteres"
                  minLength={8}
                  required
                />
              </label>
              <label className="field">
                <span>Repetir contraseña</span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  placeholder="Repite la contraseña"
                  minLength={8}
                  required
                />
              </label>
            </div>
            <button type="submit" className="btn btn--primary btn--block" disabled={loading}>
              {loading ? "Creando cuenta…" : "Crear cuenta"}
            </button>
          </form>

          <p className="auth-switch">
            ¿Ya tienes cuenta? <Link to="/login">Iniciar sesión</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
