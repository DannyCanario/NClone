import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, SkipForward } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { getErrorMessage } from "../api/client";
import { progressApi } from "../api/endpoints";
import Loading from "../components/Loading";
import VideoPlayer from "../components/VideoPlayer";
import { useProgress, useTitle } from "../hooks/queries";

const SAVE_INTERVAL_MS = 10_000;

export default function WatchPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const episodeId = searchParams.get("ep");

  const { data: title, isLoading, isError, error } = useTitle(slug);

  const episodes = useMemo(() => {
    if (!title) return [];
    return title.seasons.flatMap((season) =>
      season.episodes.map((episode) => ({
        ...episode,
        seasonNumber: season.number,
      })),
    );
  }, [title]);

  const episode = episodeId ? episodes.find((item) => item.id === episodeId) : undefined;
  const episodeIndex = episode ? episodes.findIndex((item) => item.id === episode.id) : -1;
  const nextEpisode = episodeIndex >= 0 ? episodes[episodeIndex + 1] : undefined;

  const { data: progress, isLoading: progressLoading } = useProgress(
    title?.id,
    episode?.id ?? null,
  );

  const lastSavedRef = useRef(0);
  const latestPositionRef = useRef({ position: 0, duration: 0 });
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    setEnded(false);
    lastSavedRef.current = 0;
    latestPositionRef.current = { position: 0, duration: 0 };
  }, [title?.id, episode?.id]);

  // Si es una serie y no hay episodio válido, abrimos el primero.
  useEffect(() => {
    if (!title || title.type !== "series" || episode) return;
    const firstEpisode = title.seasons[0]?.episodes[0];
    if (firstEpisode) {
      navigate(`/watch/${title.slug}?ep=${firstEpisode.id}`, { replace: true });
    }
  }, [title, episode, navigate]);

  const saveMutation = useMutation({
    mutationFn: progressApi.save,
    onSuccess: () => {
      // Marca la home como stale para que «Continuar viendo» esté al día.
      void queryClient.invalidateQueries({ queryKey: ["home"] });
    },
  });

  const saveProgress = useCallback(
    (position: number, duration: number, force = false) => {
      if (!title) return;
      latestPositionRef.current = { position, duration };
      const now = Date.now();
      if (!force && now - lastSavedRef.current < SAVE_INTERVAL_MS) return;
      if (!duration || duration <= 0) return;
      lastSavedRef.current = now;
      saveMutation.mutate({
        title_id: title.id,
        episode_id: episode?.id ?? null,
        position_seconds: position,
        duration_seconds: duration,
      });
    },
    [title, episode?.id, saveMutation],
  );

  const handleEnded = () => {
    setEnded(true);
    const { duration } = latestPositionRef.current;
    if (title && duration > 0) {
      saveMutation.mutate({
        title_id: title.id,
        episode_id: episode?.id ?? null,
        position_seconds: duration,
        duration_seconds: duration,
      });
    }
    void queryClient.invalidateQueries({ queryKey: ["home"] });
  };

  if (isLoading) return <Loading fullScreen label="Preparando reproducción…" />;

  if (isError || !title) {
    return (
      <div className="player-page">
        <div className="state-page">
          <h1>No se puede reproducir este título</h1>
          <p>{getErrorMessage(error, "El título no existe o no está disponible.")}</p>
          <Link to="/" className="btn btn--primary">
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  if (title.type === "series" && !episode) {
    return <Loading fullScreen label="Abriendo el primer episodio…" />;
  }

  if (progressLoading) {
    return <Loading fullScreen label="Recuperando tu progreso…" />;
  }

  const src = episode?.video_url ?? title.video_url ?? "";
  const resumeAt = progress && !progress.completed ? progress.position_seconds : 0;
  const poster = episode?.still_url ?? title.backdrop_url ?? title.poster_url;
  const nextHref = nextEpisode ? `/watch/${title.slug}?ep=${nextEpisode.id}` : null;

  return (
    <div className="player-page">
      <header className="player-topbar">
        <Link to={`/title/${title.slug}`} className="player-back">
          <ArrowLeft size={20} aria-hidden="true" /> Volver al título
        </Link>
        <div className="player-heading">
          <strong>{title.name}</strong>
          {episode && (
            <span>
              T{episode.seasonNumber} · E{episode.number} — {episode.name}
            </span>
          )}
        </div>
        <span className="player-saved">
          {saveMutation.isPending ? "Guardando…" : "Progreso automático"}
        </span>
      </header>

      <div className="player-shell">
        <VideoPlayer
          src={src}
          poster={poster}
          startAt={resumeAt}
          onProgress={(position, duration) => saveProgress(position, duration)}
          onPause={(position, duration) => saveProgress(position, duration, true)}
          onEnded={handleEnded}
        />
      </div>

      {ended && nextEpisode && nextHref && (
        <div className="next-episode">
          <div className="next-episode-copy">
            <span className="eyebrow">
              <CheckCircle2 size={15} aria-hidden="true" /> Episodio completado
            </span>
            <h2>Siguiente: {nextEpisode.name}</h2>
            <p>
              T{nextEpisode.seasonNumber} · E{nextEpisode.number} ·{" "}
              {nextEpisode.runtime_minutes ?? "?"} min
            </p>
          </div>
          <Link to={nextHref} className="btn btn--primary btn--lg">
            <SkipForward size={18} aria-hidden="true" /> Ver siguiente episodio
          </Link>
        </div>
      )}

      <section className="player-info">
        <div>
          <h1>
            {title.name}
            {episode ? ` — ${episode.name}` : ""}
          </h1>
          <p>{episode?.synopsis || title.synopsis}</p>
        </div>
        <div className="player-meta">
          <span className="maturity">{title.maturity_rating}</span>
          <span>{title.release_year}</span>
          {title.genres.map((genre) => (
            <Link key={genre.id} to={`/browse?genre=${genre.slug}`} className="chip">
              {genre.name}
            </Link>
          ))}
        </div>
      </section>

      {title.type === "series" && (
        <section className="player-episode-nav">
          <h2>Episodios</h2>
          <div className="episode-pills">
            {episodes.map((item) => (
              <Link
                key={item.id}
                to={`/watch/${title.slug}?ep=${item.id}`}
                className={`episode-pill${
                  item.id === episode?.id ? " active" : ""
                }`}
                title={item.name}
              >
                T{item.seasonNumber}E{item.number}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
