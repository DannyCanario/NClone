import { LogOut, Plus, Shield, Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { formatDate } from "../utils/format";

const COLORS = ["#e50914", "#2563eb", "#16a34a", "#f59e0b", "#8b5cf6", "#ec4899"];

export default function AccountPage() {
  const { user, profiles, activeProfile, createProfile, deleteProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [isKids, setIsKids] = useState(false);
  const [color, setColor] = useState(COLORS[2]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await createProfile({
        name: name.trim(),
        avatar_color: color,
        is_kids: isKids,
        language: "es",
      });
      setName("");
      setIsKids(false);
      setAdding(false);
    } catch (err) {
      setError(getErrorMessage(err, "No se pudo crear el perfil."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (profileId: string, profileName: string) => {
    if (!window.confirm(`¿Eliminar el perfil "${profileName}"?`)) return;
    setError(null);
    try {
      await deleteProfile(profileId);
    } catch (err) {
      setError(getErrorMessage(err, "No se pudo eliminar el perfil."));
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="content-page account-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Configuración</span>
          <h1>Mi cuenta</h1>
        </div>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      <section className="panel">
        <h2>Datos de la cuenta</h2>
        <dl className="account-facts">
          <div>
            <dt>Nombre</dt>
            <dd>{user.full_name || "Sin nombre"}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Miembro desde</dt>
            <dd>{formatDate(user.created_at)}</dd>
          </div>
          <div>
            <dt>Rol</dt>
            <dd>{user.is_superuser ? "Administrador" : "Usuario"}</dd>
          </div>
        </dl>
        {user.is_superuser && (
          <Link to="/admin" className="btn btn--ghost">
            <Shield size={16} /> Ir al panel de administración
          </Link>
        )}
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Perfiles</h2>
            <p>Hasta 5 perfiles por cuenta, con historial independiente.</p>
          </div>
          {profiles.length < 5 && !adding && (
            <button type="button" className="btn btn--ghost" onClick={() => setAdding(true)}>
              <Plus size={16} /> Añadir perfil
            </button>
          )}
        </div>

        <ul className="profile-list">
          {profiles.map((profile) => (
            <li key={profile.id} className="profile-list-item">
              <span
                className="avatar avatar--md"
                style={{ background: profile.avatar_color }}
              >
                {profile.name.charAt(0).toUpperCase()}
              </span>
              <div>
                <strong>{profile.name}</strong>
                <span>
                  {profile.is_kids ? "Perfil infantil" : "Perfil estándar"}
                  {profile.id === activeProfile?.id ? " · activo" : ""}
                </span>
              </div>
              {profiles.length > 1 && (
                <button
                  type="button"
                  className="btn btn--icon btn--danger"
                  onClick={() => handleDelete(profile.id, profile.name)}
                  aria-label={`Eliminar perfil ${profile.name}`}
                >
                  <Trash2 size={16} />
                </button>
              )}
            </li>
          ))}
        </ul>

        {adding && (
          <form onSubmit={handleCreate} className="inline-form">
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Nombre del perfil"
              maxLength={60}
              required
            />
            <div className="color-picker">
              {COLORS.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={option === color ? "color-dot active" : "color-dot"}
                  style={{ background: option }}
                  onClick={() => setColor(option)}
                  aria-label={`Color ${option}`}
                />
              ))}
            </div>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={isKids}
                onChange={(event) => setIsKids(event.target.checked)}
              />
              <span>Infantil</span>
            </label>
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? "Creando…" : "Crear"}
            </button>
            <button
              type="button"
              className="btn btn--icon"
              onClick={() => setAdding(false)}
              aria-label="Cancelar"
            >
              <X size={16} />
            </button>
          </form>
        )}
      </section>

      <section className="panel panel--row">
        <div>
          <h2>Sesión</h2>
          <p>Al cerrar sesión se eliminarán los tokens de este dispositivo.</p>
        </div>
        <button type="button" className="btn btn--danger" onClick={handleLogout}>
          <LogOut size={16} /> Cerrar sesión
        </button>
      </section>
    </div>
  );
}
