// Botones flotantes (Ayuda, Chat) ocultos a un lado: pestañita en la orilla que los vuelve a mostrar,
// y la flechita del botón para ocultarlo. Estado en useBotonArrastrable.
import { ChevronLeft, ChevronRight } from 'lucide-react';
import '../../styles/Shared/PestanaFlotante.css';

/** Pestañita en la orilla. icono: el ícono del botón; aviso: número de pendientes (chat). */
export const PestanaFlotante = ({ arrastre, icono, aviso = 0, etiqueta, clase = '' }) => {
  const izq = arrastre.lado === 'izq';
  return (
    <button
      type="button"
      className={`flot-pestana ${izq ? 'izq' : 'der'} ${clase}`}
      style={arrastre.pestanaStyle}
      onClick={arrastre.mostrar}
      aria-label={`Mostrar ${etiqueta}`}
      title={`Mostrar ${etiqueta}`}
    >
      {izq ? <ChevronRight size={14} strokeWidth={2.6} /> : <ChevronLeft size={14} strokeWidth={2.6} />}
      <span className="flot-pestana-icono">{icono}</span>
      {aviso > 0 && <span className="flot-pestana-aviso">{aviso > 9 ? '9+' : aviso}</span>}
    </button>
  );
};

/**
 * Flechita dentro del botón flotante, en la esquina que da a su orilla: lo oculta a ese lado.
 * Es un span (no puede ir un botón dentro de otro); detiene el clic para no abrir el botón.
 */
export const FlechaOcultar = ({ arrastre, etiqueta }) => {
  const izq = arrastre.lado === 'izq';
  const ocultar = (e) => {
    e.preventDefault();
    e.stopPropagation();
    arrastre.ocultar();
  };
  return (
    <span
      role="button"
      tabIndex={0}
      className={`flot-ocultar ${izq ? 'izq' : 'der'}`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={ocultar}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') ocultar(e); }}
      aria-label={`Ocultar ${etiqueta} a un lado`}
      title={`Ocultar ${etiqueta} a un lado`}
    >
      {izq ? <ChevronLeft size={12} strokeWidth={3} /> : <ChevronRight size={12} strokeWidth={3} />}
    </span>
  );
};
