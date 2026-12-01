interface LoadingProps {
  label?: string;
  fullScreen?: boolean;
  small?: boolean;
}

export default function Loading({
  label = "Cargando…",
  fullScreen = false,
  small = false,
}: LoadingProps) {
  if (small) {
    return <span className="spinner spinner--small" aria-label={label} />;
  }
  return (
    <div className={fullScreen ? "loading-screen" : "loading-block"}>
      <span className="spinner" />
      <p>{label}</p>
    </div>
  );
}
