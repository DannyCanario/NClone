import { Play } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import type { TitleDetail } from "../types";
import { formatRuntime } from "../utils/format";

interface EpisodeListProps {
  title: TitleDetail;
  activeEpisodeId?: string | null;
}

export default function EpisodeList({ title, activeEpisodeId }: EpisodeListProps) {
  const [seasonId, setSeasonId] = useState<string | null>(
    title.seasons[0]?.id ?? null,
  );

  useEffect(() => {
    if (title.seasons.length && !title.seasons.some((season) => season.id === seasonId)) {
      setSeasonId(title.seasons[0].id);
    }
  }, [title.seasons, seasonId]);

  if (title.seasons.length === 0) {
    return (
      <div className="empty-state empty-state--inline">
        <p>Esta serie todavía no tiene episodios publicados.</p>
      </div>
    );
  }

  const season = title.seasons.find((item) => item.id === seasonId) ?? title.seasons[0];

  return (
    <section className="episodes-section">
      <div className="episodes-header">
        <h2>Episodios</h2>
        <div className="season-tabs" role="tablist" aria-label="Temporadas">
          {title.seasons.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === season.id}
              className={item.id === season.id ? "season-tab active" : "season-tab"}
              onClick={() => setSeasonId(item.id)}
            >
              T{item.number}
            </button>
          ))}
        </div>
      </div>
      <ul className="episode-list">
        {season.episodes.map((episode) => {
          const isActive = episode.id === activeEpisodeId;
          return (
            <li key={episode.id} className={isActive ? "episode-item active" : "episode-item"}>
              <Link to={`/watch/${title.slug}?ep=${episode.id}`} className="episode-link">
                <span className="episode-number">{episode.number}</span>
                <div className="episode-thumb">
                  <img
                    src={episode.still_url ?? title.backdrop_url ?? title.poster_url}
                    alt=""
                    loading="lazy"
                  />
                  <span className="episode-play">
                    <Play size={18} fill="currentColor" aria-hidden="true" />
                  </span>
                </div>
                <div className="episode-body">
                  <div className="episode-heading">
                    <strong>{episode.name}</strong>
                    <span>{formatRuntime(episode.runtime_minutes)}</span>
                  </div>
                  <p>{episode.synopsis || "Sin sinopsis disponible."}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
