import { Link } from "react-router-dom";

import Brand from "../components/Brand";

export default function NotFoundPage() {
  return (
    <div className="not-found">
      <Brand to="/" />
      <p className="not-found-code">404</p>
      <h1>Esta página se perdió en el catálogo.</h1>
      <p>Vuelve al inicio para seguir viendo películas y series.</p>
      <Link to="/" className="btn btn--primary">
        Volver al inicio
      </Link>
    </div>
  );
}
