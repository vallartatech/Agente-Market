import { useCallback, useRef } from 'react';

// Fila con scroll horizontal y barra oculta: en celular ya se desliza con el dedo,
// pero en PC no había cómo moverla. Con esto la rueda del mouse la mueve de lado
// y también se puede arrastrar con el mouse (sin disparar el clic al soltar).
// Uso: const ref = useScrollHorizontal(); <div ref={ref} ...>
const UMBRAL_ARRASTRE = 5;

export default function useScrollHorizontal() {
  const limpiarRef = useRef(null);

  return useCallback((el) => {
    limpiarRef.current?.();
    limpiarRef.current = null;
    if (!el) return;

    const alGirar = (e) => {
      if (el.scrollWidth <= el.clientWidth) return;
      // Touchpad con gesto lateral: ya se mueve solo
      if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      const max = el.scrollWidth - el.clientWidth;
      const yaEnBorde = (e.deltaY < 0 && el.scrollLeft <= 0) || (e.deltaY > 0 && el.scrollLeft >= max - 1);
      if (yaEnBorde) return; // deja que la página/lista siga desplazándose
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };

    let inicio = null;
    let arrastrado = false;
    const alPresionar = (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || el.scrollWidth <= el.clientWidth) return;
      inicio = { x: e.clientX, scroll: el.scrollLeft };
      arrastrado = false;
    };
    const alMover = (e) => {
      if (!inicio) return;
      const dx = e.clientX - inicio.x;
      if (!arrastrado && Math.abs(dx) < UMBRAL_ARRASTRE) return;
      arrastrado = true;
      el.style.cursor = 'grabbing';
      el.scrollLeft = inicio.scroll - dx;
    };
    const alSoltar = () => {
      inicio = null;
      el.style.cursor = '';
    };
    // Si fue arrastre, el clic de un botón al soltar no cuenta
    const alClic = (e) => {
      if (!arrastrado) return;
      arrastrado = false;
      e.preventDefault();
      e.stopPropagation();
    };

    el.addEventListener('wheel', alGirar, { passive: false });
    el.addEventListener('pointerdown', alPresionar);
    window.addEventListener('pointermove', alMover);
    window.addEventListener('pointerup', alSoltar);
    el.addEventListener('click', alClic, true);
    limpiarRef.current = () => {
      el.removeEventListener('wheel', alGirar);
      el.removeEventListener('pointerdown', alPresionar);
      window.removeEventListener('pointermove', alMover);
      window.removeEventListener('pointerup', alSoltar);
      el.removeEventListener('click', alClic, true);
    };
  }, []);
}
