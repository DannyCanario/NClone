import { Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";

import { getErrorMessage } from "../api/client";
import Loading from "../components/Loading";
import TitleCard from "../components/TitleCard";
import { useGenres, useTitles } from "../hooks/queries";
import type { SortOption, TitleType } from "../types";

export default function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const type = (searchParams.get("type") as TitleType | null) ?? undefined;
  const genre = searchParams.get("genre") ?? undefined;
  const sort = (searchParams.get("sort") as SortOption | null) ?? "recent";
  const page = Number(searchParams.get("page") ?? "1") || 1;

  const [searchInput, setSearchInput] = useState(query);
  const { data: genres = [] } = useGenres();
  const { data, isLoading, isError, error, refetch } = useTitles({
    query: query || undefined,
    type,
    genre,
    sort,
    page,
    page_size: 24,
  });

  useEffect(() => {
    setSearchInput(query);
  }, [query]);

  const updateParams = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    setSearchParams(next);
  };

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    updateParams({ q: searchInput.trim() || undefined, page: undefined });
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;
  const heading = query
    ? `Resultados para “${query}”`
    : type === "movie"
      ? "Películas"
      : type === "series"
        ? "Series"
        : "Explorar catálogo";

  return (
    <div className="browse-page content-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Catálogo NClone</span>
          <h1>{heading}</h1>
          {data && (
            <p className="page-subtitle">
              {data.total} {data.total === 1 ? "título" : "títulos"} disponibles
            </p>
          )}
        </div>
      </div>

      <div className="browse-toolbar">
        <form className="search-box" onSubmit={handleSearch} role="search">
          <Search size={18} aria-hidden="true" />
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Buscar por nombre…"
            aria-label="Buscar títulos"
          />
          <button type="submit" className="btn btn--primary btn--sm">
            Buscar
          </button>
        </form>

        <div className="filter-row">
          <label className="select-field">
            <span>Tipo</span>
            <select
              value={type ?? ""}
              onChange={(event) =>
                updateParams({ type: event.target.value || undefined, page: undefined })
              }
            >
              <option value="">Todo</option>
              <option value="movie">Películas</option>
              <option value="series">Series</option>
            </select>
          </label>
          <label className="select-field">
            <span>Género</span>
            <select
              value={genre ?? ""}
              onChange={(event) =>
                updateParams({ genre: event.target.value || undefined, page: undefined })
              }
            >
              <option value="">Todos</option>
              {genres.map((item) => (
                <option key={item.id} value={item.slug}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="select-field">
            <span>Ordenar</span>
            <select
              value={sort}
              onChange={(event) =>
                updateParams({ sort: event.target.value, page: undefined })
              }
            >
              <option value="recent">Más recientes</option>
              <option value="rating">Mejor valoradas</option>
              <option value="az">A – Z</option>
            </select>
          </label>
        </div>
      </div>

      {isLoading && <Loading label="Buscando títulos…" />}

      {isError && (
        <div className="state-page state-page--inline">
          <p>{getErrorMessage(error)}</p>
          <button type="button" className="btn btn--ghost" onClick={() => void refetch()}>
            Reintentar
          </button>
        </div>
      )}

      {data && data.items.length === 0 && (
        <div className="empty-state">
          <h2>Sin resultados</h2>
          <p>Prueba con otro término, género o tipo de contenido.</p>
        </div>
      )}

      {data && data.items.length > 0 && (
        <>
          <div className="title-grid">
            {data.items.map((title) => (
              <TitleCard key={title.id} title={title} />
            ))}
          </div>
          {totalPages > 1 && (
            <div className="pagination">
              <button
                type="button"
                className="btn btn--ghost"
                disabled={page <= 1}
                onClick={() => updateParams({ page: String(page - 1) })}
              >
                Anterior
              </button>
              <span>
                Página {page} de {totalPages}
              </span>
              <button
                type="button"
                className="btn btn--ghost"
                disabled={page >= totalPages}
                onClick={() => updateParams({ page: String(page + 1) })}
              >
                Siguiente
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
