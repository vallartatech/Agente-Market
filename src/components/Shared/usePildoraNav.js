// Menú superior de PC: la píldora naranja del botón activo se desliza de un botón a otro,
// igual que el brillo de la barra de abajo en celular (MobileBottomNav).
// Los botones miden distinto, así que se mide la posición y el ancho del activo
// y se pasan como variables CSS (--pil-x, --pil-y, --pil-w, --pil-h). Estilos en PildoraNav.css.
import { useEffect, useLayoutEffect, useRef } from 'react';
import '../../styles/Shared/PildoraNav.css';

// Cada pantalla monta su propio encabezado: aquí queda dónde estaba la píldora
// para que, al cambiar de página, salga desde ahí y se deslice al nuevo botón.
let ultimaPildora = null;

const medir = (nav, boton) => ({
  x: boton.offsetLeft,
  y: boton.offsetTop,
  w: boton.offsetWidth,
  h: boton.offsetHeight,
});

const poner = (nav, p) => {
  nav.style.setProperty('--pil-x', `${p.x}px`);
  nav.style.setProperty('--pil-y', `${p.y}px`);
  nav.style.setProperty('--pil-w', `${p.w}px`);
  nav.style.setProperty('--pil-h', `${p.h}px`);
};

const usePildoraNav = () => {
  const navRef = useRef(null);
  const timersRef = useRef({ raf1: 0, raf2: 0, fin: 0, pendiente: false });
  const activoRef = useRef(null);

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const activo = nav.querySelector(':scope > .vcp-nav-btn.active');
    if (!activo) {
      nav.classList.remove('con-pildora');
      activoRef.current = null;
      return;
    }
    const t = timersRef.current;
    const destino = medir(nav, activo);

    // Viaja al destino; mientras viaja se estira como gota (clase "moviendo")
    const deslizar = () => {
      t.pendiente = false;
      nav.classList.remove('pildora-quieta', 'moviendo');
      void nav.offsetWidth; // reinicia la animación de estirado
      nav.classList.add('moviendo');
      poner(nav, destino);
      clearTimeout(t.fin);
      t.fin = setTimeout(() => nav.classList.remove('moviendo'), 560);
    };

    const primeraVez = !nav.classList.contains('con-pildora');
    nav.classList.add('con-pildora');

    if (primeraVez) {
      // Encabezado recién montado (cambio de página): empezar donde estaba antes, sin animar,
      // y deslizar cuando el navegador ya la pintó ahí (dos cuadros después)
      const inicio = ultimaPildora || destino;
      nav.classList.add('pildora-quieta');
      poner(nav, inicio);
      if (inicio !== destino && (inicio.x !== destino.x || inicio.w !== destino.w)) {
        cancelAnimationFrame(t.raf1);
        cancelAnimationFrame(t.raf2);
        t.pendiente = true;
        t.raf1 = requestAnimationFrame(() => { t.raf2 = requestAnimationFrame(deslizar); });
      }
    } else if (activoRef.current !== activo) {
      // Misma página, otro botón activo
      deslizar();
    }
    activoRef.current = activo;
    ultimaPildora = destino;
  });

  // Si cambia el tamaño (ventana, fuente que termina de cargar), se reacomoda sin animar
  useEffect(() => {
    const nav = navRef.current;
    if (!nav || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => {
      const activo = nav.querySelector(':scope > .vcp-nav-btn.active');
      // Mientras va a deslizarse o se desliza no se toca (el primer aviso llega al montar)
      if (!activo || timersRef.current.pendiente || nav.classList.contains('moviendo')) return;
      nav.classList.add('pildora-quieta');
      const p = medir(nav, activo);
      poner(nav, p);
      ultimaPildora = p;
    });
    ro.observe(nav);
    nav.querySelectorAll(':scope > .vcp-nav-btn').forEach(b => ro.observe(b));
    const t = timersRef.current;
    return () => {
      ro.disconnect();
      cancelAnimationFrame(t.raf1);
      cancelAnimationFrame(t.raf2);
      clearTimeout(t.fin);
    };
  }, []);

  return navRef;
};

export default usePildoraNav;
