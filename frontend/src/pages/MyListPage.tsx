import { Link } from "react-router-dom";

import { getErrorMessage } from "../api/client";
import Loading from "../components/Loading";
import TitleCard from "../components/TitleCard";
import { useWatchlist } from "../hooks/queries";

export default function MyListPage() {
  const { data, isLoading, isError, error } = useWatchlist();

  return (
    <div className="content-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Guardado por ti</span>
          <h1>Mi lista</h1>
          {data && (
            <p className="page-subtitle">
              {data.length} {data.length === 1 ? "título" : "títulos"} para ver después
            </p>
          )}
        </div>
      </div>

      {isLoading && <Loading label="Cargando Mi lista…" />}

      {isError && (
        <div className="state-page state-page--inline">
          <p>{getErrorMessage(error)}</p>
        </div>
      )}

      {data && data.length === 0 && (
        <div className="empty-state">
          <h2>Tu lista está vacía</h2>
          <p>
            Pulsa el botón <strong>+ Mi lista</strong> en cualquier título para guardarlo
            aquí.
          </p>
          <Link to="/browse" className="btn btn--primary">
            Explorar catálogo
          </Link>
        </div>
      )}

      {data && data.length > 0 && (
        <div className="title-grid">
          {data.map((title) => (
            <TitleCard key={title.id} title={title} />
          ))}
        </div>
      )}
    </div>
  );
}
