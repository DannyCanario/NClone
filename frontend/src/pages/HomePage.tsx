import { useHome } from "../hooks/queries";
import { getErrorMessage } from "../api/client";
import ContinueWatchingRow from "../components/ContinueWatchingRow";
import Hero from "../components/Hero";
import Loading from "../components/Loading";
import TitleRow from "../components/TitleRow";

function rowLink(key: string): string | undefined {
  if (key.startsWith("genre-")) return `/browse?genre=${key.replace("genre-", "")}`;
  if (key === "movies") return "/browse?type=movie";
  if (key === "series") return "/browse?type=series";
  if (key === "new") return "/browse?sort=recent";
  if (key === "trending") return "/browse?sort=rating";
  return undefined;
}

export default function HomePage() {
  const { data, isLoading, isError, error, refetch } = useHome();

  if (isLoading) return <Loading fullScreen label="Cargando tu catálogo…" />;

  if (isError || !data) {
    return (
      <div className="state-page">
        <h1>No se pudo cargar el catálogo</h1>
        <p>{getErrorMessage(error)}</p>
        <button type="button" className="btn btn--primary" onClick={() => void refetch()}>
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="home-page">
      <Hero featured={data.featured} />
      <div className="home-rows">
        <ContinueWatchingRow items={data.continue_watching} />
        {data.rows.map((row) => (
          <TitleRow
            key={row.key}
            title={row.title}
            items={row.items}
            seeAllHref={rowLink(row.key)}
          />
        ))}
      </div>
    </div>
  );
}
