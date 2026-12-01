import { ChevronDown, LogOut, Search, Settings, Shield, Users } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import Brand from "./Brand";

export default function Navbar() {
  const { activeProfile, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [menuOpen]);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/browse?q=${encodeURIComponent(trimmed)}` : "/browse");
    setQuery("");
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `nav-link${isActive ? " active" : ""}`;

  return (
    <header className={`navbar${scrolled ? " navbar--solid" : ""}`}>
      <div className="navbar-inner">
        <Brand />
        <nav className="nav-links" aria-label="Navegación principal">
          <NavLink to="/" end className={navClass}>
            Inicio
          </NavLink>
          <Link to="/browse?type=movie" className="nav-link">
            Películas
          </Link>
          <Link to="/browse?type=series" className="nav-link">
            Series
          </Link>
          <NavLink to="/my-list" className={navClass}>
            Mi lista
          </NavLink>
        </nav>
        <div className="nav-actions">
          <form className="nav-search" onSubmit={submitSearch} role="search">
            <Search size={17} aria-hidden="true" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar títulos…"
              aria-label="Buscar títulos"
            />
          </form>
          <div className="profile-menu" ref={menuRef}>
            <button
              type="button"
              className="profile-trigger"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-label="Abrir menú de perfil"
            >
              <span
                className="avatar avatar--sm"
                style={{ background: activeProfile?.avatar_color ?? "#e50914" }}
              >
                {activeProfile?.name.charAt(0).toUpperCase() ?? "?"}
              </span>
              <ChevronDown size={16} aria-hidden="true" />
            </button>
            {menuOpen && (
              <div className="profile-dropdown">
                <div className="profile-dropdown-header">
                  <strong>{activeProfile?.name}</strong>
                  <span>{user?.email}</span>
                </div>
                <Link to="/profiles" className="dropdown-item">
                  <Users size={16} aria-hidden="true" /> Cambiar de perfil
                </Link>
                <Link to="/account" className="dropdown-item">
                  <Settings size={16} aria-hidden="true" /> Mi cuenta
                </Link>
                {user?.is_superuser && (
                  <Link to="/admin" className="dropdown-item">
                    <Shield size={16} aria-hidden="true" /> Administración
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="dropdown-item dropdown-item--danger"
                >
                  <LogOut size={16} aria-hidden="true" /> Cerrar sesión
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
