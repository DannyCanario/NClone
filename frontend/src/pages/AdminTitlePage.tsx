import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { getErrorMessage } from "../api/client";
import { adminApi } from "../api/endpoints";
import Loading from "../components/Loading";
import { useGenres, useTitle } from "../hooks/queries";
import type { TitleInput, TitleType } from "../types";

interface TitleFormState {
  name: string;
  original_name: string;
  synopsis: string;
  type: TitleType;
  release_year: string;
  maturity_rating: string;
  runtime_minutes: string;
  poster_url: string;
  backdrop_url: string;
  trailer_url: string;
  video_url: string;
  imdb_rating: string;
  director: string;
  country: string;
  cast: string;
  is_featured: boolean;
  genre_ids: string[];
}

const EMPTY_FORM: TitleFormState = {
  name: "",
  original_name: "",
  synopsis: "",
  type: "movie",
  release_year: String(new Date().getFullYear()),
  maturity_rating: "16+",
  runtime_minutes: "",
  poster_url: "",
  backdrop_url: "",
  trailer_url: "",
  video_url: "",
  imdb_rating: "",
  director: "",
  country: "",
  cast: "",
  is_featured: false,
  genre_ids: [],
};

export default function AdminTitlePage() {
  const { slug } = useParams();
  const isNew = slug === "new";
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: genres = [] } = useGenres();
  const {
    data: title,
    isLoading,
    isError,
    error,
  } = useTitle(isNew ? undefined : slug);

  const [form, setForm] = useState<TitleFormState>(EMPTY_FORM);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [seasonNumber, setSeasonNumber] = useState("");
  const [seasonName, setSeasonName] = useState("");
  const [episodeSeasonId, setEpisodeSeasonId] = useState<string | null>(null);
  const [episodeNumber, setEpisodeNumber] = useState("");
  const [episodeName, setEpisodeName] = useState("");
  const [episodeVideo, setEpisodeVideo] = useState("");
  const initializedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!title || initializedRef.current === title.slug) return;
    initializedRef.current = title.slug;
    setForm({
      name: title.name,
      original_name: title.original_name ?? "",
      synopsis: title.synopsis,
      type: title.type,
      release_year: String(title.release_year),
      maturity_rating: title.maturity_rating,
      runtime_minutes: title.runtime_minutes ? String(title.runtime_minutes) : "",
      poster_url: title.poster_url,
      backdrop_url: title.backdrop_url ?? "",
      trailer_url: title.trailer_url ?? "",
      video_url: title.video_url ?? "",
      imdb_rating: title.imdb_rating != null ? String(title.imdb_rating) : "",
      director: title.director ?? "",
      country: title.country ?? "",
      cast: title.cast.join(", "),
      is_featured: title.is_featured,
      genre_ids: title.genres.map((genre) => genre.id),
    });
  }, [title]);

  const update = <K extends keyof TitleFormState>(key: K, value: TitleFormState[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const refreshTitle = () => {
    if (slug) void queryClient.invalidateQueries({ queryKey: ["title", slug] });
    void queryClient.invalidateQueries({ queryKey: ["titles"] });
    void queryClient.invalidateQueries({ queryKey: ["home"] });
  };

  const toPayload = (): TitleInput => ({
    name: form.name.trim(),
    original_name: form.original_name.trim() || null,
    synopsis: form.synopsis.trim(),
    type: form.type,
    release_year: Number(form.release_year),
    maturity_rating: form.maturity_rating.trim() || "TP",
    runtime_minutes: form.runtime_minutes ? Number(form.runtime_minutes) : null,
    poster_url: form.poster_url.trim(),
    backdrop_url: form.backdrop_url.trim() || null,
    trailer_url: form.trailer_url.trim() || null,
    video_url: form.video_url.trim() || null,
    imdb_rating: form.imdb_rating.trim() ? Number(form.imdb_rating) : null,
    director: form.director.trim() || null,
    cast: form.cast
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    country: form.country.trim() || null,
    is_featured: form.is_featured,
    genre_ids: form.genre_ids,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = toPayload();
      if (!payload.name || !payload.poster_url) {
        throw new Error("El nombre y el póster son obligatorios.");
      }
      if (isNew || !title) {
        return adminApi.createTitle(payload);
      }
      return adminApi.updateTitle(title.id, payload);
    },
    onSuccess: (saved) => {
      setActionError(null);
      setMessage("Cambios guardados correctamente.");
      refreshTitle();
      if (isNew || saved.slug !== slug) {
        navigate(`/admin/titles/${saved.slug}`);
      }
    },
    onError: (mutationError) => {
      setMessage(null);
      setActionError(getErrorMessage(mutationError));
    },
  });

  const createSeason = useMutation({
    mutationFn: () =>
      adminApi.createSeason(title!.id, {
        number: Number(seasonNumber),
        name: seasonName.trim() || undefined,
      }),
    onSuccess: () => {
      setSeasonNumber("");
      setSeasonName("");
      setActionError(null);
      refreshTitle();
    },
    onError: (mutationError) => setActionError(getErrorMessage(mutationError)),
  });

  const deleteSeason = useMutation({
    mutationFn: adminApi.deleteSeason,
    onSuccess: () => refreshTitle(),
    onError: (mutationError) => setActionError(getErrorMessage(mutationError)),
  });

  const createEpisode = useMutation({
    mutationFn: (seasonId: string) =>
      adminApi.createEpisode(seasonId, {
        number: Number(episodeNumber),
        name: episodeName.trim(),
        video_url: episodeVideo.trim() || null,
      }),
    onSuccess: () => {
      setEpisodeNumber("");
      setEpisodeName("");
      setEpisodeVideo("");
      setEpisodeSeasonId(null);
      setActionError(null);
      refreshTitle();
    },
    onError: (mutationError) => setActionError(getErrorMessage(mutationError)),
  });

  const deleteEpisode = useMutation({
    mutationFn: adminApi.deleteEpisode,
    onSuccess: () => refreshTitle(),
    onError: (mutationError) => setActionError(getErrorMessage(mutationError)),
  });

  const handleSave = (event: FormEvent) => {
    event.preventDefault();
    setActionError(null);
    setMessage(null);
    saveMutation.mutate();
  };

  const handleCreateSeason = (event: FormEvent) => {
    event.preventDefault();
    if (!seasonNumber || Number(seasonNumber) < 1) {
      setActionError("Indica un número de temporada válido.");
      return;
    }
    createSeason.mutate();
  };

  const handleCreateEpisode = (event: FormEvent, seasonId: string) => {
    event.preventDefault();
    if (!episodeNumber || !episodeName.trim()) {
      setActionError("El episodio necesita número y nombre.");
      return;
    }
    createEpisode.mutate(seasonId);
  };

  if (!isNew && isLoading) return <Loading fullScreen label="Cargando título…" />;

  if (!isNew && (isError || !title)) {
    return (
      <div className="admin-page">
        <div className="state-page">
          <h1>Título no encontrado</h1>
          <p>{getErrorMessage(error)}</p>
          <Link to="/admin" className="btn btn--primary">
            Volver al panel
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-topbar">
        <Link to="/admin" className="player-back">
          <ArrowLeft size={18} /> Volver al catálogo
        </Link>
        <span className="badge badge--admin">
          {isNew ? "Nuevo título" : `Editando: ${title?.name}`}
        </span>
      </header>

      <div className="admin-layout admin-layout--single">
        <form className="panel" onSubmit={handleSave}>
          <div className="panel-heading">
            <div>
              <h1>{isNew ? "Crear título" : "Editar título"}</h1>
              <p>Los cambios se aplican al instante en el catálogo.</p>
            </div>
            <button
              type="submit"
              className="btn btn--primary"
              disabled={saveMutation.isPending}
            >
              <Save size={16} /> {saveMutation.isPending ? "Guardando…" : "Guardar"}
            </button>
          </div>

          {actionError && <div className="alert alert--error">{actionError}</div>}
          {message && <div className="alert alert--success">{message}</div>}

          <div className="form-grid">
            <label className="field">
              <span>Nombre *</span>
              <input
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Nombre original</span>
              <input
                value={form.original_name}
                onChange={(event) => update("original_name", event.target.value)}
              />
            </label>
            <label className="field">
              <span>Tipo *</span>
              <select
                value={form.type}
                onChange={(event) => update("type", event.target.value as TitleType)}
              >
                <option value="movie">Película</option>
                <option value="series">Serie</option>
              </select>
            </label>
            <label className="field">
              <span>Año *</span>
              <input
                type="number"
                min={1888}
                max={2100}
                value={form.release_year}
                onChange={(event) => update("release_year", event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Clasificación</span>
              <input
                value={form.maturity_rating}
                onChange={(event) => update("maturity_rating", event.target.value)}
                placeholder="TP, 7+, 12+, 16+, 18+"
              />
            </label>
            <label className="field">
              <span>Duración (min)</span>
              <input
                type="number"
                min={1}
                value={form.runtime_minutes}
                onChange={(event) => update("runtime_minutes", event.target.value)}
              />
            </label>
            <label className="field">
              <span>Valoración (0–10)</span>
              <input
                type="number"
                step="0.1"
                min={0}
                max={10}
                value={form.imdb_rating}
                onChange={(event) => update("imdb_rating", event.target.value)}
              />
            </label>
            <label className="field">
              <span>Dirección</span>
              <input
                value={form.director}
                onChange={(event) => update("director", event.target.value)}
              />
            </label>
            <label className="field">
              <span>País</span>
              <input
                value={form.country}
                onChange={(event) => update("country", event.target.value)}
              />
            </label>
            <label className="field">
              <span>Reparto (separado por comas)</span>
              <input
                value={form.cast}
                onChange={(event) => update("cast", event.target.value)}
              />
            </label>
            <label className="field field--full">
              <span>Sinopsis</span>
              <textarea
                rows={4}
                value={form.synopsis}
                onChange={(event) => update("synopsis", event.target.value)}
              />
            </label>
            <label className="field">
              <span>Póster (URL) *</span>
              <input
                value={form.poster_url}
                onChange={(event) => update("poster_url", event.target.value)}
                placeholder="/media/posters/mi-titulo.svg"
                required
              />
            </label>
            <label className="field">
              <span>Backdrop (URL)</span>
              <input
                value={form.backdrop_url}
                onChange={(event) => update("backdrop_url", event.target.value)}
                placeholder="/media/backdrops/mi-titulo.svg"
              />
            </label>
            <label className="field">
              <span>Vídeo de la película (URL)</span>
              <input
                value={form.video_url}
                onChange={(event) => update("video_url", event.target.value)}
                placeholder="https://…/video.m3u8 o .mp4"
              />
            </label>
            <label className="field">
              <span>Tráiler (URL)</span>
              <input
                value={form.trailer_url}
                onChange={(event) => update("trailer_url", event.target.value)}
              />
            </label>
            <label className="checkbox-row field--full">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(event) => update("is_featured", event.target.checked)}
              />
              <span>Destacar en la cabecera de la home</span>
            </label>
            <div className="field field--full">
              <span>Géneros</span>
              <div className="checkbox-grid">
                {genres.map((genre) => {
                  const checked = form.genre_ids.includes(genre.id);
                  return (
                    <label key={genre.id} className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(event) =>
                          update(
                            "genre_ids",
                            event.target.checked
                              ? [...form.genre_ids, genre.id]
                              : form.genre_ids.filter((id) => id !== genre.id),
                          )
                        }
                      />
                      <span>{genre.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </form>

        {!isNew && title?.type === "series" && (
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Temporadas y episodios</h2>
                <p>Añade o elimina el contenido de la serie.</p>
              </div>
            </div>

            <form className="inline-form" onSubmit={handleCreateSeason}>
              <input
                type="number"
                min={1}
                placeholder="Nº temporada"
                value={seasonNumber}
                onChange={(event) => setSeasonNumber(event.target.value)}
              />
              <input
                placeholder="Nombre (opcional)"
                value={seasonName}
                onChange={(event) => setSeasonName(event.target.value)}
              />
              <button
                type="submit"
                className="btn btn--primary"
                disabled={createSeason.isPending}
              >
                <Plus size={15} /> Añadir temporada
              </button>
            </form>

            <div className="season-admin-list">
              {title?.seasons.map((season) => (
                <div key={season.id} className="season-admin">
                  <div className="season-admin-header">
                    <div>
                      <strong>
                        T{season.number} · {season.name}
                      </strong>
                      <span>
                        {season.episodes.length}{" "}
                        {season.episodes.length === 1 ? "episodio" : "episodios"}
                      </span>
                    </div>
                    <div className="admin-actions">
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => {
                          setEpisodeSeasonId(season.id);
                          setEpisodeNumber(String(season.episodes.length + 1));
                          setEpisodeName("");
                          setEpisodeVideo("");
                        }}
                      >
                        <Plus size={14} /> Episodio
                      </button>
                      <button
                        type="button"
                        className="btn btn--icon btn--danger"
                        onClick={() => {
                          if (
                            window.confirm(
                              `¿Eliminar la temporada ${season.number} y sus episodios?`,
                            )
                          ) {
                            deleteSeason.mutate(season.id);
                          }
                        }}
                        aria-label="Eliminar temporada"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <ul className="episode-admin-list">
                    {season.episodes.map((episode) => (
                      <li key={episode.id}>
                        <span>
                          E{episode.number} · {episode.name}
                        </span>
                        <button
                          type="button"
                          className="btn btn--icon btn--danger"
                          onClick={() => {
                            if (window.confirm(`¿Eliminar "${episode.name}"?`)) {
                              deleteEpisode.mutate(episode.id);
                            }
                          }}
                          aria-label={`Eliminar ${episode.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>

                  {episodeSeasonId === season.id && (
                    <form
                      className="inline-form inline-form--wrap"
                      onSubmit={(event) => handleCreateEpisode(event, season.id)}
                    >
                      <input
                        type="number"
                        min={1}
                        placeholder="Nº"
                        value={episodeNumber}
                        onChange={(event) => setEpisodeNumber(event.target.value)}
                        required
                      />
                      <input
                        placeholder="Nombre del episodio"
                        value={episodeName}
                        onChange={(event) => setEpisodeName(event.target.value)}
                        required
                      />
                      <input
                        placeholder="URL del vídeo (opcional)"
                        value={episodeVideo}
                        onChange={(event) => setEpisodeVideo(event.target.value)}
                      />
                      <button
                        type="submit"
                        className="btn btn--primary btn--sm"
                        disabled={createEpisode.isPending}
                      >
                        Crear
                      </button>
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => setEpisodeSeasonId(null)}
                      >
                        Cancelar
                      </button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
