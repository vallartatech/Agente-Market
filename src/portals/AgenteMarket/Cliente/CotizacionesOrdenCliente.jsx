// Red (cliente): cotizaciones del módulo de Cotizaciones ligadas a este trabajo (las que el técnico
// crea desde "Cotizaciones" después de revisar la propiedad). Antes solo se veían en /vista-cotizaciones;
// aquí el cliente las acepta o las rechaza sin salir del trabajo.
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Swal from 'sweetalert2';
import { Check, X, FileText, CheckCircle2, XCircle, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';
import { dinero } from '../Shared/segundaCotizacionApi';
import '../../../styles/AgenteMarket/Shared/SegundaCotizacion.css';

const API = import.meta.env.VITE_API_BASE_URL;
const headers = () => {
  const token = localStorage.getItem('agente_token') || localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const APROBADAS = ['aprobado', 'aceptada', 'pagado', 'pago en revisión', 'pago en revision'];
const estadoDe = (c) => {
  const s = String(c.status || '').trim().toLowerCase();
  if (s === 'rechazado') return 'rechazada';
  if (APROBADAS.includes(s)) return 'aceptada';
  return 'pendiente'; // Pendiente, En proceso, ... Admin
};

// Conceptos y materiales de una cotización manual (concept guarda JSON)
const filasDe = (c) => {
  let concepto = c.concept;
  if (typeof concepto === 'string') {
    try { concepto = JSON.parse(concepto); } catch { return []; }
  }
  if (!concepto || typeof concepto !== 'object') return [];
  return [...(concepto.conceptos || []), ...(concepto.materiales || [])]
    .map((f) => ({
      texto: f.descripcion || f.titulo || f.nombre || f.concepto || '',
      cantidad: f.cantidad,
      unidad: f.unidad,
    }))
    .filter((f) => f.texto);
};

// Quita del texto visible el motivo de rechazo que el backend agrega al final
const notasDe = (c) => String(c.observations || '').split('[MOTIVO RECHAZO]:')[0].trim();

const CotizacionesOrdenCliente = ({ workOrderId, onCambio }) => {
  const [cotizaciones, setCotizaciones] = useState([]);
  const [ocupado, setOcupado] = useState(null);
  // Las ya respondidas se muestran plegadas (como el historial de cotizaciones): id -> abierta
  const [abiertas, setAbiertas] = useState({});
  const navigate = useNavigate();

  const cargar = useCallback(async () => {
    if (!workOrderId) return;
    try {
      const res = await axios.get(`${API}/cotizaciones`, { headers: headers() });
      const todas = res.data?.data || res.data || [];
      setCotizaciones((Array.isArray(todas) ? todas : [])
        .filter((c) => Number(c.work_order_id) === Number(workOrderId))
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
    } catch {
      setCotizaciones([]);
    }
  }, [workOrderId]);

  useEffect(() => {
    setCotizaciones([]);
    cargar();
  }, [cargar]);

  if (!cotizaciones.length) return null;

  const responder = async (cot, aceptar) => {
    let motivo = '';
    if (aceptar) {
      const { isConfirmed } = await Swal.fire({
        title: '¿Aceptar la cotización?',
        html: `El técnico cotizó <b>${dinero(cot.total)}</b> por este trabajo.`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Aceptar',
        cancelButtonText: 'Volver',
        confirmButtonColor: '#16a34a',
        cancelButtonColor: '#64748b',
      });
      if (!isConfirmed) return;
    } else {
      const r = await Swal.fire({
        title: '¿Rechazar la cotización?',
        text: 'Si quieres, escribe por qué:',
        input: 'text',
        inputPlaceholder: 'Ej. Quedamos en otro precio (opcional)',
        inputAttributes: { maxlength: '500' },
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Rechazar',
        cancelButtonText: 'Volver',
        confirmButtonColor: '#dc2626',
        cancelButtonColor: '#64748b',
      });
      if (!r.isConfirmed) return;
      motivo = (r.value || '').trim();
    }

    setOcupado(cot.id);
    try {
      const payload = { status: aceptar ? 'Aprobado' : 'Rechazado' };
      if (motivo) payload.rejection_reason = motivo;
      await axios.put(`${API}/cotizaciones/${cot.id}/status`, payload, { headers: headers() });
      await cargar();
      onCambio?.();
      Swal.fire({
        icon: 'success',
        title: aceptar ? 'Cotización aceptada' : 'Cotización rechazada',
        text: aceptar ? 'Puedes ver el detalle y el pago en Cotizaciones.' : 'Puedes decirle al técnico qué cambiar por el chat.',
        confirmButtonColor: '#f26522',
      });
    } catch (e) {
      Swal.fire('No se pudo responder', e.response?.data?.message || e.response?.data?.error || 'Inténtalo de nuevo.', 'error');
    } finally {
      setOcupado(null);
    }
  };

  const pendientes = cotizaciones.filter((c) => estadoDe(c) === 'pendiente');
  const respondidas = cotizaciones.filter((c) => estadoDe(c) !== 'pendiente');
  const varias = cotizaciones.length > 1;

  const textoEstado = (estado) => (estado === 'aceptada' ? 'Aceptada' : estado === 'rechazada' ? 'Rechazada' : 'Por responder');
  const claseEstado = (estado) => (estado === 'aceptada' ? 'aceptado' : estado === 'rechazada' ? 'rechazado' : 'pendiente');

  const detalle = (cot, estado, conCabecera) => {
    const filas = filasDe(cot);
    const notas = notasDe(cot);
    return (
      <>
        {conCabecera && (
          <>
            <div className="sgc-detalle-cab">
              <strong>{cot.folio || `Cotización #${cot.id}`}</strong>
              <span className={`sgc-estado ${claseEstado(estado)}`}>{textoEstado(estado)}</span>
            </div>
            <span className="sgc-precio">{dinero(cot.total)}</span>
          </>
        )}

        {filas.length > 0 && (
          <table className="sgc-tabla">
            <thead><tr><th>Concepto</th><th className="num">Cant.</th></tr></thead>
            <tbody>
              {filas.map((f, i) => (
                <tr key={i}>
                  <td>{f.texto}</td>
                  <td className="num">{f.cantidad ? `${f.cantidad} ${f.unidad || ''}`.trim() : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {notas && <p className="sgc-descripcion">{notas}</p>}
        {cot.archivo_url && (
          <a className="sgc-archivo" href={cot.archivo_url} target="_blank" rel="noopener noreferrer">
            <FileText size={15} /> Ver archivo de la cotización
          </a>
        )}

        {estado === 'pendiente' && (
          <div className="sgc-acciones">
            <button type="button" className="sgc-btn exito" onClick={() => responder(cot, true)} disabled={ocupado === cot.id}>
              <Check size={16} /> Aceptar
            </button>
            <button type="button" className="sgc-btn secundario" onClick={() => responder(cot, false)} disabled={ocupado === cot.id}>
              <X size={16} /> Rechazar
            </button>
          </div>
        )}
        {estado === 'aceptada' && (
          <div className="sgc-aviso aceptado">
            <CheckCircle2 size={16} />
            <div>
              <strong>Aceptaste esta cotización</strong>
              <div className="sgc-aviso-acciones">
                <button type="button" className="sgc-btn secundario" onClick={() => navigate(`/vista-cotizaciones?quoteId=${cot.id}`)}>
                  <ExternalLink size={15} /> Ver en Cotizaciones
                </button>
              </div>
            </div>
          </div>
        )}
        {estado === 'rechazada' && (
          <div className="sgc-aviso rechazado">
            <XCircle size={16} />
            <div>
              <strong>Rechazaste esta cotización</strong>
              <span>Si el técnico hace una nueva, te aparecerá aquí.</span>
            </div>
          </div>
        )}
      </>
    );
  };

  return (
    <section className="sgc-panel tarjeta" aria-labelledby={`coc-titulo-${workOrderId}`}>
      <h3 className="sgc-titulo" id={`coc-titulo-${workOrderId}`}>
        <FileText size={18} /> {varias ? 'Cotizaciones formales del técnico' : 'Cotización formal del técnico'}
      </h3>
      <p className="sgc-sub">
        {pendientes.length
          ? 'El técnico preparó este documento desde Cotizaciones para este trabajo. Revísalo y respóndelo aquí.'
          : `Es el documento que el técnico preparó desde Cotizaciones para este trabajo. Ya ${varias ? 'las' : 'la'} respondiste; ábrela${varias ? 's' : ''} si quieres ver el detalle.`}
      </p>

      {/* Por responder: abiertas, con sus botones */}
      {pendientes.map((cot) => (
        <div key={cot.id} className="sgc-detalle">
          {detalle(cot, 'pendiente', true)}
        </div>
      ))}

      {/* Ya respondidas: plegadas, se abren con la flecha */}
      {respondidas.map((cot) => {
        const estado = estadoDe(cot);
        const abierta = Boolean(abiertas[cot.id]);
        return (
          <div key={cot.id} className="sgc-detalle neutro coc-plegable">
            <button
              type="button"
              className="coc-plegable-cab"
              onClick={() => setAbiertas((prev) => ({ ...prev, [cot.id]: !prev[cot.id] }))}
              aria-expanded={abierta}
            >
              <strong>{cot.folio || `Cotización #${cot.id}`}</strong>
              <span className="coc-plegable-precio">{dinero(cot.total)}</span>
              <span className={`sgc-estado ${claseEstado(estado)}`}>{textoEstado(estado)}</span>
              <span className="coc-plegable-flecha" aria-hidden="true">
                {abierta ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </span>
            </button>
            {abierta && detalle(cot, estado, false)}
          </div>
        );
      })}
    </section>
  );
};

export default CotizacionesOrdenCliente;
