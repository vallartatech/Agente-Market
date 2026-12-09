// Menú superior de PC: la píldora naranja del botón activo se desliza de un botón a otro,
// igual que el brillo de la barra de abajo en celular (MobileBottomNav).
// Los botones miden distinto, así que se mide la posición y el ancho del activo
// y se pasan como variables CSS (--pil-x, --pil-y, --pil-w, --pil-h). Estilos en PildoraNav.css.
import { useEffect, useLayoutEffect, useRef } from 'react';
import '../../styles/Shared/PildoraNav.css';

// Cada pantalla monta su propio encabezado: aquí queda dónde estaba la píldora
// para que, al cambiar de página, salga desde ahí y se deslice al nuevo botón.
let ultimaPildora = null;

const SELECTOR_ACTIVO = ':scope > .vcp-nav-btn.active';

const medir = (boton) => ({
  x: boton.offsetLeft,
  y: boton.offsetTop,
  w: boton.offsetWidth,
  h: boton.offsetHeight,
});

const mismaPosicion = (a, b) => Boolean(a && b) && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;

const poner = (nav, p) => {
  nav.style.setProperty('--pil-x', `${p.x}px`);
  nav.style.setProperty('--pil-y', `${p.y}px`);
  nav.style.setProperty('--pil-w', `${p.w}px`);
  nav.style.setProperty('--pil-h', `${p.h}px`);
};

const usePildoraNav = () => {
  const navRef = useRef(null);
  // pos: dónde está pintada la píldora ahora; pendiente: hay un deslizamiento programado
  const estadoRef = useRef({ raf1: 0, raf2: 0, fin: 0, pendiente: false, pos: null });

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return undefined;
    const t = estadoRef.current;
    const activo = nav.querySelector(SELECTOR_ACTIVO);
    if (!activo) {
      nav.classList.remove('con-pildora');
      t.pos = null;
      return undefined;
    }
    const destino = medir(activo);

    if (!nav.classList.contains('con-pildora')) {
      // Encabezado recién montado (cambio de página): empieza donde estaba antes, sin animar
      nav.classList.add('con-pildora', 'pildora-quieta');
      t.pos = ultimaPildora || destino;
      poner(nav, t.pos);
    }

    // Viaja al botón activo (medido justo antes, por si la fuente o el tamaño cambiaron);
    // mientras viaja se estira como gota (clase "moviendo")
    const deslizar = () => {
      t.pendiente = false;
      const boton = nav.querySelector(SELECTOR_ACTIVO);
      if (!boton) return;
      const p = medir(boton);
      nav.classList.remove('pildora-quieta', 'moviendo');
      void nav.offsetWidth; // reinicia la animación de estirado
      nav.classList.add('moviendo');
      poner(nav, p);
      t.pos = p;
      ultimaPildora = p;
      clearTimeout(t.fin);
      t.fin = setTimeout(() => nav.classList.remove('moviendo'), 560);
    };

    if (!mismaPosicion(t.pos, destino)) {
      // Dos cuadros después: el navegador ya pintó la posición de salida y la transición se ve
      t.pendiente = true;
      t.raf1 = requestAnimationFrame(() => { t.raf2 = requestAnimationFrame(deslizar); });
    } else {
      ultimaPildora = destino;
    }

    // Si React desmonta o vuelve a pintar antes de que se deslice (en desarrollo monta dos veces),
    // se cancela y el siguiente pintado lo vuelve a programar: nunca se queda a medio camino
    return () => {
      cancelAnimationFrame(t.raf1);
      cancelAnimationFrame(t.raf2);
      t.pendiente = false;
    };
  });

  // Si cambia el tamaño (ventana, fuente que termina de cargar), se reacomoda sin animar
  useEffect(() => {
    const nav = navRef.current;
    if (!nav || typeof ResizeObserver === 'undefined') return undefined;
    const t = estadoRef.current;
    const ro = new ResizeObserver(() => {
      const activo = nav.querySelector(SELECTOR_ACTIVO);
      // Mientras va a deslizarse o se desliza no se toca
      if (!activo || t.pendiente || nav.classList.contains('moviendo')) return;
      const p = medir(activo);
      if (mismaPosicion(t.pos, p)) return;
      nav.classList.add('pildora-quieta');
      poner(nav, p);
      t.pos = p;
      ultimaPildora = p;
    });
    ro.observe(nav);
    nav.querySelectorAll(':scope > .vcp-nav-btn').forEach(b => ro.observe(b));
    return () => {
      ro.disconnect();
      clearTimeout(t.fin);
    };
  }, []);

  return navRef;
};

export default usePildoraNav;
