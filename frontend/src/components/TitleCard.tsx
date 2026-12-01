import { Play } from "lucide-react";
import { Link } from "react-router-dom";

import type { TitleCard as TitleCardType } from "../types";
import { formatRating, formatRuntime } from "../utils/format";

interface TitleCardProps {
  title: TitleCardType;
  variant?: "poster" | "wide";
}

export default function TitleCard({ title, variant = "poster" }: TitleCardProps) {
  const image =
    variant === "wide"
      ? (title.backdrop_url ?? title.poster_url)
      : title.poster_url;

  return (
    <Link
      to={`/title/${title.slug}`}
      className={`title-card${variant === "wide" ? " title-card--wide" : ""}`}
      aria-label={`Ver ${title.name}`}
    >
      <div className="title-card-media">
        <img src={image} alt="" loading="lazy" />
        <div className="title-card-overlay">
          <span className="card-play">
            <Play size={18} fill="currentColor" aria-hidden="true" />
          </span>
          <span className="card-title">{title.name}</span>
          <span className="card-meta">
            {title.release_year}
            {title.type === "movie" && title.runtime_minutes
              ? ` · ${formatRuntime(title.runtime_minutes)}`
              : " · Serie"}
          </span>
        </div>
      </div>
      <div className="title-card-caption">
        <span className="title-card-name">{title.name}</span>
        <span className="title-card-sub">
          {title.imdb_rating != null
            ? `★ ${formatRating(title.imdb_rating)}`
            : title.type === "movie"
              ? "Película"
              : "Serie"}
        </span>
      </div>
    </Link>
  );
}
