import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Edit3, Film, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { getErrorMessage } from "../api/client";
import { adminApi, catalogApi } from "../api/endpoints";
import Loading from "../components/Loading";
import { useGenres } from "../hooks/queries";

export default function AdminPage() {
  const queryClient = useQueryClient();
  const [genreName, setGenreName] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  const {
    data: catalog,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["titles", "admin"],
    queryFn: () => catalogApi.titles({ page_size: 100, sort: "recent" }),
  });

  const { data: genres = [] } = useGenres();

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["titles"] });
    void queryClient.invalidateQueries({ queryKey: ["genres"] });
    void queryClient.invalidateQueries({ queryKey: ["home"] });
  };

  const deleteTitle = useMutation({
    mutationFn: adminApi.deleteTitle,
    onSuccess: invalidate,
    onError: (mutationError) => setActionError(getErrorMessage(mutationError)),
  });

  const createGenre = useMutation({
    mutationFn: adminApi.createGenre,
    onSuccess: () => {
      setGenreName("");
      invalidate();
    },
    onError: (mutationError) => setActionError(getErrorMessage(mutationError)),
  });

  const deleteGenre = useMutation({
    mutationFn: adminApi.deleteGenre,
    onSuccess: invalidate,
    onError: (mutationError) => setActionError(getErrorMessage(mutationError)),
  });

  const handleCreateGenre = (event: FormEvent) => {
    event.preventDefault();
    if (!genreName.trim()) return;
    setActionError(null);
    createGenre.mutate(genreName.trim());
  };

  const handleDeleteTitle = (titleId: string, name: string) => {
    if (
      !window.confirm(
        `¿Eliminar "${name}"? Se borrarán también sus temporadas, episodios y progreso.`,
      )
    ) {
      return;
    }
    setActionError(null);
    deleteTitle.mutate(titleId);
  };

  return (
    <div className="admin-page">
      <header className="admin-topbar">
        <Link to="/" className="player-back">
          <ArrowLeft size={18} /> Volver a NClone
        </Link>
        <span className="badge badge--admin">Panel de administración</span>
      </header>

      <div className="admin-layout">
        <section className="panel admin-main">
          <div className="panel-heading">
            <div>
              <h1>Catálogo</h1>
              <p>Gestiona películas, series, temporadas y episodios.</p>
            </div>
            <Link to="/admin/titles/new" className="btn btn--primary">
              <Plus size={16} /> Nuevo título
            </Link>
          </div>

          {actionError && <div className="alert alert--error">{actionError}</div>}
          {isLoading && <Loading label="Cargando catálogo…" />}
          {isError && <div className="alert alert--error">{getErrorMessage(error)}</div>}

          {catalog && (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Título</th>
                    <th>Tipo</th>
                    <th>Año</th>
                    <th>Valoración</th>
                    <th aria-label="Acciones" />
                  </tr>
                </thead>
                <tbody>
                  {catalog.items.map((title) => (
                    <tr key={title.id}>
                      <td>
                        <div className="admin-title-cell">
                          <img src={title.poster_url} alt="" />
                          <div>
                            <strong>{title.name}</strong>
                            <span>{title.slug}</span>
                          </div>
                        </div>
                      </td>
                      <td>{title.type === "movie" ? "Película" : "Serie"}</td>
                      <td>{title.release_year}</td>
                      <td>{title.imdb_rating ?? "—"}</td>
                      <td>
                        <div className="admin-actions">
                          <Link
                            to={`/admin/titles/${title.slug}`}
                            className="btn btn--icon"
                            aria-label={`Editar ${title.name}`}
                          >
                            <Edit3 size={16} />
                          </Link>
                          <button
                            type="button"
                            className="btn btn--icon btn--danger"
                            onClick={() => handleDeleteTitle(title.id, title.name)}
                            aria-label={`Eliminar ${title.name}`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="panel admin-side">
          <h2>Géneros</h2>
          <p className="panel-subtitle">
            Los géneros alimentan los filtros y las filas de la home.
          </p>
          <form className="inline-form inline-form--compact" onSubmit={handleCreateGenre}>
            <input
              value={genreName}
              onChange={(event) => setGenreName(event.target.value)}
              placeholder="Nuevo género"
              maxLength={60}
            />
            <button
              type="submit"
              className="btn btn--primary btn--sm"
              disabled={createGenre.isPending}
            >
              <Plus size={15} />
            </button>
          </form>
          <ul className="genre-list">
            {genres.map((genre) => (
              <li key={genre.id}>
                <span>{genre.name}</span>
                <button
                  type="button"
                  className="btn btn--icon btn--danger"
                  onClick={() => {
                    if (window.confirm(`¿Eliminar el género "${genre.name}"?`)) {
                      setActionError(null);
                      deleteGenre.mutate(genre.id);
                    }
                  }}
                  aria-label={`Eliminar género ${genre.name}`}
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>

          <div className="admin-note">
            <Film size={18} aria-hidden="true" />
            <p>
              Los pósters y backdrops del seed son SVG locales. Puedes apuntar a
              cualquier URL de imagen en los campos del formulario.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
