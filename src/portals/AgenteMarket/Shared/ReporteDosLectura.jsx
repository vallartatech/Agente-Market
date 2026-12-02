// Mercado: el segundo reporte (de la segunda cotización) en la galería de reportes.
// El cliente lo ve cuando el técnico lo envía y lo confirma ahí; el técnico lo edita en su galería.
import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { ClipboardList, CheckCircle2, ShieldCheck, Hourglass } from 'lucide-react';
import { obtenerSegunda, confirmarReporteDos, errorDeSegunda, conPunto } from './segundaCotizacionApi';
import { TotalesSegunda } from './DetalleSegundaCotizacion';
import { limpiarEtiqueta } from './etapasEvidencia';
import { fechaConfirmacionAuto } from '../../../utils/confirmacionReporte';
import '../../../styles/AgenteMarket/Shared/SegundaCotizacion.css';

const ETAPAS = [
  { stage: 'antes', titulo: 'ANTES', tono: '#c8607a' },
  { stage: 'despues', titulo: 'DESPUÉS', tono: '#3f9a72' },
];

/** reportes: evidencias de fase 2 del trabajo. onConfirmado(resumenDelTrabajo): para calificar o actualizar la calificación. */
const ReporteDosLectura = ({ workOrderId, reportes, esTecnico, onVerFoto, onConfirmado }) => {
  const [datos, setDatos] = useState(null);
  const [confirmando, setConfirmando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setDatos(await obtenerSegunda(workOrderId));
    } catch {
      setDatos(null);
    }
  }, [workOrderId]);

  useEffect(() => { cargar(); }, [cargar]);

  const aceptada = datos?.aceptada;
  const reporte = datos?.reporte;
  // El cliente lo ve ya enviado; el técnico, mientras lo arma
  if (!aceptada || (!esTecnico && !reporte?.enviado_at)) return null;

  const confirmar = async () => {
    const r = await Swal.fire({
      title: '¿El segundo reporte está correcto?',
      text: 'Confirma que revisaste las fotos y que el segundo trabajo quedó bien.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#16a34a',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, todo está correcto',
      cancelButtonText: 'Seguir revisando',
    });
    if (!r.isConfirmed) return;
    setConfirmando(true);
    try {
      const res = await confirmarReporteDos(workOrderId);
      setDatos(res);
      onConfirmado?.(res.trabajo);
    } catch (e) {
      Swal.fire('No se pudo confirmar', errorDeSegunda(e), 'error');
    } finally {
      setConfirmando(false);
    }
  };

  const fechaSolo = fechaConfirmacionAuto(reporte?.confirma_solo_at);

  return (
    <section className="sgc-panel tarjeta" aria-labelledby={`sgc-rep2-${workOrderId}`} style={{ marginTop: 16 }}>
      <h3 className="sgc-titulo" id={`sgc-rep2-${workOrderId}`}><ClipboardList size={18} /> Segundo reporte · segunda cotización</h3>
      <TotalesSegunda primera={datos.precio_primera} segunda={aceptada.precio} />

      {!esTecnico && reporte?.confirmado_at && (
        <div className="sgc-aviso aceptado"><CheckCircle2 size={16} /><div><strong>Confirmaste el segundo reporte</strong></div></div>
      )}
      {!esTecnico && !reporte?.confirmado_at && !datos.puede_confirmar && (
        <div className="sgc-aviso info"><Hourglass size={16} /><div><strong>Esperando que el dueño confirme el segundo reporte</strong></div></div>
      )}
      {!esTecnico && !reporte?.confirmado_at && datos.puede_confirmar && (
        <div className="sgc-aviso pendiente">
          <ShieldCheck size={16} />
          <div>
            <strong>Revisa el segundo reporte</strong>
            <span>Si las fotos y el trabajo están correctos, confírmalo.{fechaSolo && ` ${conPunto(`Si no lo confirmas, se confirmará solo el ${fechaSolo}`)}`}</span>
            <div className="sgc-aviso-acciones">
              <button type="button" className="sgc-btn exito" onClick={confirmar} disabled={confirmando}>
                <CheckCircle2 size={15} /> {confirmando ? 'Confirmando…' : 'Confirmar segundo reporte'}
              </button>
            </div>
          </div>
        </div>
      )}
      {esTecnico && reporte?.abierto && (
        <div className="sgc-aviso info"><Hourglass size={16} /><div><strong>Aún no lo envías al cliente</strong><span>Súbelo y envíalo desde la galería del trabajo.</span></div></div>
      )}

      <div className="sgc-etapas">
        {ETAPAS.map((etapa) => {
          const r = reportes.find((x) => x.stage === etapa.stage);
          return (
            <div key={etapa.stage} className="sgc-etapa" style={{ '--etapa': etapa.tono }}>
              <div className="sgc-etapa-cab"><strong>{etapa.titulo}</strong>{r && <CheckCircle2 size={16} color="#16a34a" />}</div>
              <button type="button" className={`sgc-foto ${r ? 'llena' : ''}`} onClick={() => r && onVerFoto?.(r.image_url)} disabled={!r}>
                {r ? <img src={r.image_url} alt={etapa.titulo} /> : 'Sin evidencia'}
              </button>
              {r && <p className="sgc-desc">{limpiarEtiqueta(r.description) || 'Sin descripción.'}</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default ReporteDosLectura;
