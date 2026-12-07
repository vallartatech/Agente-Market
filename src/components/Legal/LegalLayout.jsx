// src/components/Legal/LegalLayout.jsx
// Marco común de las páginas públicas (Aviso de privacidad, Eliminar cuenta y Soporte):
// encabezado con logo, pestañas entre las 3 páginas, contenido y pie.

import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, ShieldCheck, Trash2, LifeBuoy } from "lucide-react";
import Logo from "../../assets/Logo4.png";
import "../../styles/Legal/Legal.css";

const PAGINAS = [
  { to: "/privacidad", label: "Aviso de privacidad", Icono: ShieldCheck },
  { to: "/eliminar-cuenta", label: "Eliminar cuenta", Icono: Trash2 },
  { to: "/soporte", label: "Soporte", Icono: LifeBuoy },
];

export default function LegalLayout({ eyebrow, titulo, subtitulo, meta, children }) {
  const { pathname, hash } = useLocation();

  // Al cambiar de página se sube al inicio; si la URL trae #seccion (p. ej. /privacidad#s8), se va a ella.
  useEffect(() => {
    const destino = hash && document.getElementById(hash.slice(1));
    if (destino) destino.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  // index.css pone overflow hidden/auto en html y body, lo que rompe position: sticky (el índice).
  // Mientras estas páginas están abiertas se cambia por overflow-x: clip, que no crea contenedor de scroll.
  useEffect(() => {
    const raiz = document.documentElement;
    raiz.classList.add("lg-doc");
    return () => raiz.classList.remove("lg-doc");
  }, []);

  return (
    <div className="lg">
      <header className="lg-hero">
        <div className="lg-top">
          <Link to="/" className="lg-logo" aria-label="Ir al inicio">
            <img src={Logo} alt="Agente Solutions" />
          </Link>
          <Link to="/" className="lg-volver-top">
            <ArrowLeft size={16} />
            <span>Volver a la app</span>
          </Link>
        </div>

        <div className="lg-hero-body">
          {eyebrow && <span className="lg-eyebrow">{eyebrow}</span>}
          <h1 className="lg-title">{titulo}</h1>
          {subtitulo && <p className="lg-sub">{subtitulo}</p>}
          {meta && <p className="lg-meta">{meta}</p>}

          <nav className="lg-tabs" aria-label="Páginas de información">
            {PAGINAS.map(({ to, label, Icono }) => (
              <Link
                key={to}
                to={to}
                className={`lg-tab${pathname === to ? " is-activa" : ""}`}
                aria-current={pathname === to ? "page" : undefined}
              >
                <Icono size={15} />
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="lg-main">{children}</main>

      <footer className="lg-footer">
        <div className="lg-footer-in">
          <span>© {new Date().getFullYear()} Agente Solutions · Mérida, Yucatán</span>
          <div className="lg-footer-links">
            {PAGINAS.map(({ to, label }) => (
              <Link key={to} to={to}>
                {label}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
