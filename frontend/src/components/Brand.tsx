import { Link } from "react-router-dom";

interface BrandProps {
  to?: string;
  compact?: boolean;
}

export default function Brand({ to = "/", compact = false }: BrandProps) {
  const content = (
    <>
      <span className="brand-mark" aria-hidden="true">
        N
      </span>
      <span className="brand-name">
        NCLONE
        {!compact && <span className="brand-dot">.</span>}
      </span>
    </>
  );

  if (!to) return <span className="brand">{content}</span>;
  return (
    <Link to={to} className="brand" aria-label="NClone, ir al inicio">
      {content}
    </Link>
  );
}
