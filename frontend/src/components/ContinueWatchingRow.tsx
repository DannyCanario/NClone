import { Play } from "lucide-react";
import { Link } from "react-router-dom";

import type { ContinueWatchingItem } from "../types";
import { formatTime } from "../utils/format";

interface ContinueWatchingRowProps {
  items: ContinueWatchingItem[];
}

export default function ContinueWatchingRow({ items }: ContinueWatchingRowProps) {
  if (items.length === 0) return null;

  return (
    <section className="row-section">
      <div className="row-header">
        <h2>Continuar viendo</h2>
      </div>
      <div className="row-wrapper">
        <div className="row-scroller row-scroller--wide">
          {items.map((item) => {
            const target = item.episode
              ? `/watch/${item.title.slug}?ep=${item.episode.id}`
              : `/watch/${item.title.slug}`;
            return (
              <Link key={`${item.title.id}-${item.episode?.id ?? "movie"}`} to={target} className="continue-card">
                <div className="continue-media">
                  <img
                    src={item.episode?.still_url ?? item.title.backdrop_url ?? item.title.poster_url}
                    alt=""
                    loading="lazy"
                  />
                  <span className="continue-play">
                    <Play size={20} fill="currentColor" aria-hidden="true" />
                  </span>
                  <span className="continue-time">
                    {formatTime(item.position_seconds)} / {formatTime(item.duration_seconds)}
                  </span>
                </div>
                <div className="continue-body">
                  <div className="continue-heading">
                    <strong>{item.title.name}</strong>
                    <span>{Math.round(item.percent)}%</span>
                  </div>
                  {item.episode && (
                    <span className="continue-subtitle">
                      E{item.episode.number}. {item.episode.name}
                    </span>
                  )}
                  <div className="progress-bar">
                    <span style={{ width: `${Math.min(100, item.percent)}%` }} />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
