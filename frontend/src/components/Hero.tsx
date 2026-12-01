import { Info, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import type { TitleCard } from "../types";
import { formatRating, formatRuntime, formatType } from "../utils/format";
import WatchlistButton from "./WatchlistButton";

interface HeroProps {
  featured: TitleCard[];
}

export default function Hero({ featured }: HeroProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (featured.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % featured.length);
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [featured.length]);

  if (featured.length === 0) return null;
  const title = featured[Math.min(index, featured.length - 1)];

  return (
    <section className="hero" aria-label={`Destacado: ${title.name}`}>
      <div
        className="hero-backdrop"
        style={{
          backgroundImage: `url(${title.backdrop_url ?? title.poster_url})`,
        }}
      />
      <div className="hero-scrim" />
      <div className="hero-content">
        <span className="eyebrow">NClone Original</span>
        <h1 className="hero-title">{title.name}</h1>
        <div className="hero-meta">
          <span className="rating">★ {formatRating(title.imdb_rating)}</span>
          <span>{title.release_year}</span>
          <span className="maturity">{title.maturity_rating}</span>
          <span>{formatType(title.type)}</span>
          {title.type === "movie" && title.runtime_minutes && (
            <span>{formatRuntime(title.runtime_minutes)}</span>
          )}
        </div>
        <p className="hero-genres">{title.genres.map((genre) => genre.name).join(" · ")}</p>
        <div className="hero-actions">
          <Link to={`/watch/${title.slug}`} className="btn btn--primary btn--lg">
            <Play size={20} fill="currentColor" aria-hidden="true" /> Reproducir
          </Link>
          <Link to={`/title/${title.slug}`} className="btn btn--glass btn--lg">
            <Info size={20} aria-hidden="true" /> Más información
          </Link>
          <WatchlistButton titleId={title.id} />
        </div>
        {featured.length > 1 && (
          <div className="hero-dots" role="tablist" aria-label="Títulos destacados">
            {featured.map((item, dotIndex) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={dotIndex === index}
                aria-label={item.name}
                className={dotIndex === index ? "hero-dot active" : "hero-dot"}
                onClick={() => setIndex(dotIndex)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
