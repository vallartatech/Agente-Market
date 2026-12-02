// Mercado: el cliente ve la segunda cotización que acordó con el técnico y la acepta o la rechaza.
// Aceptada: muestra el total (primera + segunda) y en qué va el segundo reporte.
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { Check, X, ClipboardList, Hourglass, CheckCircle2, XCircle, FileText } from 'lucide-react';
import { obtenerSegunda, responderSegunda, errorDeSegunda, dinero, conPunto } from '../Shared/segundaCotizacionApi';
import DetalleSegundaCotizacion, { TotalesSegunda } from '../Shared/DetalleSegundaCotizacion';
import { fechaConfirmacionAuto } from '../../../utils/confirmacionReporte';
import '../../../styles/AgenteMarket/Shared/SegundaCotizacion.css';

const SegundaCotizacionCliente = ({ workOrderId, onCambio, onVerFoto }) => {
  const [datos, setDatos] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const navigate = useNavigate();

  const cargar = useCallback(async () => {
    if (!workOrderId) return;
    try {
      setDatos(await obtenerSegunda(workOrderId));
    } catch {
      setDatos(null);
    }
  }, [workOrderId]);

  useEffect(() => {
    setDatos(null);
    cargar();
  }, [cargar]);

  if (!datos?.versiones?.length) return null;

  const { pendiente, aceptada, reporte } = datos;
  const ultima = datos.versiones[datos.versiones.length - 1];
  const rechazada = !pendiente && !aceptada && ultima?.status === 'rejected';
  if (!pendiente && !aceptada && !rechazada) return null; // solo retiradas: no hay nada que mostrar

  const responder = async (accion) => {
    const acepta = accion === 'aceptar';
    let motivo = '';
    if (acepta) {
      const { isConfirmed } = await Swal.fire({
        title: '¿Aceptar la segunda cotización?',
        html: `Pagarás <b>${dinero(pendiente.precio)}</b> por este segundo trabajo.<br>Con la primera, el total queda en <b>${dinero(Number(datos.precio_primera) + Number(pendiente.precio))}</b>.`,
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
        title: '¿Rechazar la segunda cotización?',
        text: 'El técnico podrá corregirla y enviártela de nuevo. Si quieres, dile por qué:',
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

    setOcupado(true);
    try {
      const res = await responderSegunda(pendiente.id, accion, motivo);
      setDatos(res);
      onCambio?.(res);
      Swal.fire({ icon: 'success', title: acepta ? 'Segunda cotización aceptada' : 'Segunda cotización rechazada', text: res.message, confirmButtonColor: '#f26522' });
    } catch (e) {
      Swal.fire('No se pudo responder', errorDeSegunda(e), 'error');
    } finally {
      setOcupado(false);
    }
  };

  const fechaSolo = fechaConfirmacionAuto(reporte?.confirma_solo_at);

  return (
    <section className="sgc-panel tarjeta" aria-labelledby="sgc-cli-titulo">
      <h3 className="sgc-titulo" id="sgc-cli-titulo"><ClipboardList size={18} /> Segunda cotización</h3>

      {pendiente && (
        <>
          <p className="sgc-sub">El técnico te envió la cotización del trabajo adicional que acordaron. La primera cotización ({dinero(datos.precio_primera)}) no cambia.</p>
          <DetalleSegundaCotizacion segunda={pendiente} onVerFoto={onVerFoto} />
          {datos.puede_responder && (
            <div className="sgc-acciones">
              <button type="button" className="sgc-btn exito" onClick={() => responder('aceptar')} disabled={ocupado}>
                <Check size={16} /> Aceptar
              </button>
              <button type="button" className="sgc-btn secundario" onClick={() => responder('rechazar')} disabled={ocupado}>
                <X size={16} /> Rechazar
              </button>
            </div>
          )}
        </>
      )}

      {rechazada && (
        <div className="sgc-aviso rechazado">
          <XCircle size={16} />
          <div>
            <strong>Rechazaste la segunda cotización de {dinero(ultima.precio)}</strong>
            <span>Si el técnico la corrige, te llegará de nuevo para que la revises.</span>
          </div>
        </div>
      )}

      {aceptada && (
        <>
          <TotalesSegunda primera={datos.precio_primera} segunda={aceptada.precio} />
          <DetalleSegundaCotizacion segunda={aceptada} neutro onVerFoto={onVerFoto} />
          {reporte?.confirmado_at ? (
            <div className="sgc-aviso aceptado">
              <CheckCircle2 size={16} />
              <div><strong>Confirmaste el segundo reporte</strong></div>
            </div>
          ) : reporte?.enviado_at ? (
            <div className="sgc-aviso pendiente">
              <Hourglass size={16} />
              <div>
                <strong>Te llegó el segundo reporte</strong>
                <span>Revísalo y confírmalo.{fechaSolo && ` ${conPunto(`Si no lo confirmas, se confirmará solo el ${fechaSolo}`)}`}</span>
                <div className="sgc-aviso-acciones">
                  <button type="button" className="sgc-btn exito" onClick={() => navigate(`/reportes-globales?trabajo=${workOrderId}`)}>
                    <FileText size={15} /> Revisar el segundo reporte
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="sgc-aviso info">
              <Hourglass size={16} />
              <div><strong>El técnico está haciendo el segundo trabajo</strong><span>Te avisaremos cuando envíe el segundo reporte.</span></div>
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default SegundaCotizacionCliente;
