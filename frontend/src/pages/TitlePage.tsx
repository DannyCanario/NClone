import { CalendarDays, Clock3, Play, Star, Tv } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { getErrorMessage } from "../api/client";
import EpisodeList from "../components/EpisodeList";
import Loading from "../components/Loading";
import TitleRow from "../components/TitleRow";
import WatchlistButton from "../components/WatchlistButton";
import { useTitle, useTitles } from "../hooks/queries";
import type { TitleDetail } from "../types";
import { formatRating, formatRuntime, formatType } from "../utils/format";

function SimilarTitles({ title }: { title: TitleDetail }) {
  const genreSlug = title.genres[0]?.slug;
  const { data } = useTitles({
    genre: genreSlug,
    sort: "rating",
    page_size: 12,
  });
  const items = (data?.items ?? []).filter((item) => item.slug !== title.slug);
  if (items.length === 0) return null;
  return <TitleRow title="También te puede gustar" items={items} />;
}

export default function TitlePage() {
  const { slug } = useParams();
  const { data: title, isLoading, isError, error } = useTitle(slug);

  if (isLoading) return <Loading fullScreen label="Cargando título…" />;

  if (isError || !title) {
    return (
      <div className="state-page">
        <h1>Título no encontrado</h1>
        <p>{getErrorMessage(error, "El título que buscas no existe en el catálogo.")}</p>
        <Link to="/browse" className="btn btn--primary">
          Volver al catálogo
        </Link>
      </div>
    );
  }

  const firstEpisode = title.seasons[0]?.episodes[0];
  const playHref =
    title.type === "series" && firstEpisode
      ? `/watch/${title.slug}?ep=${firstEpisode.id}`
      : `/watch/${title.slug}`;

  return (
    <div className="detail-page">
      <section
        className="detail-hero"
        style={{
          backgroundImage: `url(${title.backdrop_url ?? title.poster_url})`,
        }}
      >
        <div className="detail-scrim" />
        <div className="detail-content">
          <span className="eyebrow">{formatType(title.type)} NClone</span>
          <h1>{title.name}</h1>
          {title.original_name && title.original_name !== title.name && (
            <p className="detail-original">{title.original_name}</p>
          )}
          <div className="hero-meta">
            {title.imdb_rating != null && (
              <span className="rating">
                <Star size={14} fill="currentColor" aria-hidden="true" />{" "}
                {formatRating(title.imdb_rating)}
              </span>
            )}
            <span>
              <CalendarDays size={14} aria-hidden="true" /> {title.release_year}
            </span>
            <span className="maturity">{title.maturity_rating}</span>
            {title.type === "movie" ? (
              <span>
                <Clock3 size={14} aria-hidden="true" />{" "}
                {formatRuntime(title.runtime_minutes)}
              </span>
            ) : (
              <span>
                <Tv size={14} aria-hidden="true" /> {title.seasons.length}{" "}
                {title.seasons.length === 1 ? "temporada" : "temporadas"}
              </span>
            )}
          </div>
          <p className="detail-synopsis">{title.synopsis}</p>
          <div className="hero-actions">
            <Link to={playHref} className="btn btn--primary btn--lg">
              <Play size={20} fill="currentColor" aria-hidden="true" />{" "}
              {title.type === "series" ? "Ver temporada 1" : "Reproducir"}
            </Link>
            <WatchlistButton titleId={title.id} labeled />
            {title.trailer_url && (
              <a
                href={title.trailer_url}
                target="_blank"
                rel="noreferrer"
                className="btn btn--glass btn--lg"
              >
                Ver tráiler
              </a>
            )}
          </div>
        </div>
      </section>

      <div className="detail-body">
        <div className="detail-grid">
          <div className="detail-main">
            <div className="chip-row">
              {title.genres.map((genre) => (
                <Link
                  key={genre.id}
                  to={`/browse?genre=${genre.slug}`}
                  className="chip"
                >
                  {genre.name}
                </Link>
              ))}
            </div>
            <dl className="facts">
              <div>
                <dt>Dirección</dt>
                <dd>{title.director || "—"}</dd>
              </div>
              <div>
                <dt>Reparto</dt>
                <dd>{title.cast.length ? title.cast.join(", ") : "—"}</dd>
              </div>
              <div>
                <dt>País</dt>
                <dd>{title.country || "—"}</dd>
              </div>
            </dl>
          </div>
        </div>

        {title.type === "series" && <EpisodeList title={title} />}
        <SimilarTitles title={title} />
      </div>
    </div>
  );
}
