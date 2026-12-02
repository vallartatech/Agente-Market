// Mercado: lo que se ve de una segunda cotización (técnico y cliente) y el total con la primera.

import { FileText } from 'lucide-react';
import { dinero, totalFilas, ESTADO_SEGUNDA, fechaCorta } from './segundaCotizacionApi';
import '../../../styles/AgenteMarket/Shared/SegundaCotizacion.css';

export const TotalesSegunda = ({ primera, segunda }) => (
  <div className="sgc-totales">
    <div><span>Primera cotización</span><strong>{dinero(primera)}</strong></div>
    <div><span>Segunda cotización</span><strong>{dinero(segunda)}</strong></div>
    <div className="total"><span>Total del trabajo</span><strong>{dinero(Number(primera || 0) + Number(segunda || 0))}</strong></div>
  </div>
);

const Filas = ({ titulo, filas }) => (filas?.length ? (
  <table className="sgc-tabla">
    <thead><tr><th>{titulo}</th><th className="num">Cant.</th><th className="num">Importe</th></tr></thead>
    <tbody>
      {filas.map((f, i) => (
        <tr key={i}>
          <td>{f.descripcion || '—'}</td>
          <td className="num">{f.cantidad}</td>
          <td className="num">{dinero(Number(f.cantidad) * Number(f.precio))}</td>
        </tr>
      ))}
    </tbody>
  </table>
) : null);

/** segunda: el formato del backend. neutro: sin el fondo naranja (historial). */
const DetalleSegundaCotizacion = ({ segunda, neutro = false, mostrarEstado = false, onVerFoto }) => {
  if (!segunda) return null;
  const estado = ESTADO_SEGUNDA[segunda.status];
  const d = segunda.desglose;
  const subtotal = totalFilas(d?.servicios) + totalFilas(d?.materiales);

  return (
    <div className={`sgc-detalle ${neutro ? 'neutro' : ''}`}>
      <div className="sgc-detalle-cab">
        <strong>Segunda cotización{segunda.version > 1 ? ` v${segunda.version}` : ''}</strong>
        {mostrarEstado && estado && <span className={`sgc-estado ${estado.tono}`}>{estado.texto}</span>}
        <span className="sgc-precio">{dinero(segunda.precio)}</span>
      </div>

      <p className="sgc-descripcion">{segunda.descripcion}</p>

      {d && (
        <>
          <Filas titulo="Servicios" filas={d.servicios} />
          <Filas titulo="Materiales" filas={d.materiales} />
          {segunda.con_iva && <div className="sgc-linea"><span>IVA (16%)</span><span>{dinero(subtotal * 0.16)}</span></div>}
        </>
      )}
      {segunda.archivo_url && (
        <a className="sgc-archivo" href={segunda.archivo_url} target="_blank" rel="noopener noreferrer">
          <FileText size={15} /> {segunda.archivo_nombre || 'Ver cotización'}
        </a>
      )}
      {Number(segunda.descuento) > 0 && (
        <div className="sgc-linea descuento"><span>Descuento</span><span>−{dinero(segunda.descuento)}</span></div>
      )}

      {segunda.fotos?.length > 0 && (
        <div className="sgc-fotos">
          {segunda.fotos.map((url) => (
            <button key={url} type="button" onClick={() => (onVerFoto ? onVerFoto(url) : window.open(url, '_blank', 'noopener'))} aria-label="Ver foto">
              <img src={url} alt="Foto de la cotización" />
            </button>
          ))}
        </div>
      )}

      {segunda.status === 'rejected' && segunda.motivo_rechazo && (
        <div className="sgc-linea"><span>Motivo del rechazo: "{segunda.motivo_rechazo}"</span></div>
      )}
      {mostrarEstado && segunda.created_at && (
        <small style={{ color: '#64748b' }}>Enviada {fechaCorta(segunda.created_at)}</small>
      )}
    </div>
  );
};

export default DetalleSegundaCotizacion;
