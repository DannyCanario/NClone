import { LogOut, Plus, Shield, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import { getErrorMessage } from "../api/client";
import Brand from "../components/Brand";
import Loading from "../components/Loading";
import { useAuth } from "../context/AuthContext";

const COLORS = ["#e50914", "#2563eb", "#16a34a", "#f59e0b", "#8b5cf6", "#ec4899"];

export default function ProfilesPage() {
  const {
    profiles,
    user,
    selectProfile,
    createProfile,
    deleteProfile,
    logout,
  } = useAuth();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [isKids, setIsKids] = useState(false);
  const [color, setColor] = useState(COLORS[1]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSelect = (profileId: string) => {
    selectProfile(profileId);
    navigate("/");
  };

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const profile = await createProfile({
        name: name.trim(),
        avatar_color: color,
        is_kids: isKids,
        language: "es",
      });
      setAdding(false);
      setName("");
      setIsKids(false);
      handleSelect(profile.id);
    } catch (err) {
      setError(getErrorMessage(err, "No se pudo crear el perfil."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (profileId: string, profileName: string) => {
    if (!window.confirm(`¿Eliminar el perfil "${profileName}" y todo su historial?`)) return;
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

  if (!user) return <Loading fullScreen label="Cargando perfiles…" />;

  return (
    <div className="profiles-page">
      <header className="profiles-header">
        <Brand to="/profiles" />
        {user.is_superuser && (
          <span className="badge badge--admin">
            <Shield size={13} aria-hidden="true" /> Administrador
          </span>
        )}
      </header>

      <main className="profiles-main">
        <h1>¿Quién está viendo?</h1>
        <p className="profiles-subtitle">Elige un perfil para continuar.</p>

        {error && <div className="alert alert--error">{error}</div>}

        <div className="profile-grid">
          {profiles.map((profile) => (
            <div key={profile.id} className="profile-card">
              <button
                type="button"
                className="profile-avatar-button"
                onClick={() => handleSelect(profile.id)}
                aria-label={`Entrar como ${profile.name}`}
              >
                <span
                  className="avatar avatar--xl"
                  style={{ background: profile.avatar_color }}
                >
                  {profile.name.charAt(0).toUpperCase()}
                </span>
                <span className="profile-name">{profile.name}</span>
                {profile.is_kids && <span className="badge badge--kids">Infantil</span>}
              </button>
              {profiles.length > 1 && (
                <button
                  type="button"
                  className="profile-delete"
                  onClick={() => handleDelete(profile.id, profile.name)}
                  aria-label={`Eliminar perfil ${profile.name}`}
                  title="Eliminar perfil"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          ))}

          {profiles.length < 5 && (
            <div className="profile-card">
              <button
                type="button"
                className="profile-avatar-button profile-avatar-button--add"
                onClick={() => setAdding(true)}
              >
                <span className="avatar avatar--xl avatar--add">
                  <Plus size={34} />
                </span>
                <span className="profile-name">Añadir perfil</span>
              </button>
            </div>
          )}
        </div>

        {adding && (
          <div className="modal-backdrop" role="dialog" aria-modal="true">
            <form className="modal-card" onSubmit={handleCreate}>
              <div className="modal-header">
                <h2>Nuevo perfil</h2>
                <button
                  type="button"
                  className="btn btn--icon"
                  onClick={() => setAdding(false)}
                  aria-label="Cerrar"
                >
                  <X size={18} />
                </button>
              </div>
              <label className="field">
                <span>Nombre del perfil</span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Ej. Ana, Infantil, Invitados…"
                  maxLength={60}
                  required
                  autoFocus
                />
              </label>
              <div className="field">
                <span>Color</span>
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
              </div>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={isKids}
                  onChange={(event) => setIsKids(event.target.checked)}
                />
                <span>Perfil infantil (contenido adaptado)</span>
              </label>
              <button type="submit" className="btn btn--primary btn--block" disabled={saving}>
                {saving ? "Creando…" : "Crear perfil"}
              </button>
            </form>
          </div>
        )}
      </main>

      <footer className="profiles-footer">
        <span>{user.email}</span>
        {user.is_superuser && (
          <button
            type="button"
            className="link-button"
            onClick={() => navigate("/admin")}
          >
            <Shield size={14} /> Administración
          </button>
        )}
        <button type="button" className="link-button" onClick={handleLogout}>
          <LogOut size={14} /> Cerrar sesión
        </button>
      </footer>
    </div>
  );
}
