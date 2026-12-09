// Mercado: debajo del reporte 1, en la galería del técnico.
// 1. Con el reporte 1 confirmado por el cliente, el técnico envía la segunda cotización que acordaron.
// 2. Si el cliente la rechaza, la corrige y la reenvía. Aceptada, se abre el reporte 2 (antes y después).
// 3. Con las dos fotos, envía el reporte 2; el cliente lo confirma (o se confirma solo a las 48 h).
import { useCallback, useEffect, useRef, useState } from 'react';
import Swal from 'sweetalert2';
import {
  FilePlus2, Hourglass, XCircle, CheckCircle2, Undo2, Camera, Loader2, Send, Edit3, Trash2, Lock, ClipboardList,
  ChevronDown, ChevronUp, AlertCircle, Maximize2, ImageOff, Upload,
} from 'lucide-react';
import {
  obtenerSegunda, retirarSegunda, enviarReporteDos, guardarFotoReporteDos, borrarFotoReporteDos,
  errorDeSegunda, fechaCorta, conPunto, dinero,
} from '../Shared/segundaCotizacionApi';
import DetalleSegundaCotizacion, { TotalesSegunda } from '../Shared/DetalleSegundaCotizacion';
import ModalSegundaCotizacion from './ModalSegundaCotizacion';
import CarruselEtapas from '../Shared/CarruselEtapas';
import { limpiarEtiqueta } from '../Shared/etapasEvidencia';
import { fechaConfirmacionAuto } from '../../../utils/confirmacionReporte';
import '../../../styles/AgenteMarket/Shared/SegundaCotizacion.css';

const ETAPAS = [
  { stage: 'antes', numero: 1, titulo: 'ANTES', tono: '#c8607a', placeholder: 'Describe cómo estaba antes de este segundo trabajo...' },
  { stage: 'despues', numero: 2, titulo: 'DESPUÉS', tono: '#3f9a72', placeholder: 'Describe el resultado del segundo trabajo...' },
];
const VACIO = { file: null, preview: null, desc: '', editando: false };

const confirmar = async (titulo, texto, boton) => (await Swal.fire({
  title: titulo,
  text: texto,
  icon: 'question',
  showCancelButton: true,
  confirmButtonText: boton,
  cancelButtonText: 'Volver',
  confirmButtonColor: '#f26522',
  cancelButtonColor: '#64748b',
})).isConfirmed;

// Misma tarjeta que las etapas del reporte 1 (clases ge-* de EvidenciasTrabajo.css y GaleriaReportesRed.css)
const TarjetaEtapa = ({ etapa, reporte, abierto, local, guardando, onElegir, onDesc, onGuardar, onEditar, onCancelar, onBorrar, onVerFoto }) => {
  const entrada = useRef(null);
  const listo = Boolean(reporte) && !local.editando;
  const imagen = local.preview || reporte?.image_url;
  const puedeCambiarFoto = abierto && (!reporte || local.editando);
  const sinEvidencia = !abierto && !reporte;
  const nombre = etapa.titulo.toLowerCase();

  const tocarFoto = () => {
    if (puedeCambiarFoto) entrada.current?.click();
    else if (reporte?.image_url) onVerFoto?.(reporte.image_url);
  };

  return (
    <div className={`ge-etapa ${listo ? 'completa' : ''}`} style={{ '--etapa': etapa.tono }}>
      <div className="ge-etapa-head">
        <span className="ge-etapa-nombre">
          <span className="ge-etapa-num">{etapa.numero}</span>
          {etapa.titulo}
        </span>
        <span className={`ge-estado ${listo ? 'completado' : 'requerido'}`}>
          {listo ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
          {listo ? 'Listo' : 'Requerido'}
        </span>
      </div>

      <div
        className={`ge-foto ${imagen ? '' : 'vacia'} ${sinEvidencia ? 'bloqueada' : ''}`}
        role={sinEvidencia ? undefined : 'button'}
        tabIndex={sinEvidencia ? undefined : 0}
        aria-label={sinEvidencia ? undefined : (puedeCambiarFoto ? `Elegir foto de ${nombre}` : 'Ver foto')}
        onClick={tocarFoto}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tocarFoto(); } }}
      >
        {imagen ? (
          <>
            <img src={imagen} alt={etapa.titulo} />
            {listo && <span className="ge-foto-ampliar"><Maximize2 size={12} /> Ampliar</span>}
          </>
        ) : sinEvidencia ? (
          <>
            <span className="ge-foto-icono gris"><ImageOff size={22} /></span>
            <strong>Sin evidencia</strong>
            <small>No se registró en esta etapa</small>
          </>
        ) : (
          <>
            <span className="ge-foto-icono"><Camera size={22} /></span>
            <strong>Subir foto</strong>
            <small>Cámara o galería</small>
          </>
        )}
      </div>
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => { onElegir(e.target.files?.[0]); e.target.value = ''; }}
      />

      {listo || !abierto ? (
        <div className="ge-registrada">
          <small>Descripción</small>
          <p>{limpiarEtiqueta(reporte?.description) || 'Sin descripción.'}</p>
        </div>
      ) : (
        <div className="ge-campo">
          <label htmlFor={`sgc-desc-${etapa.stage}`}>Descripción <em>*</em></label>
          <textarea
            id={`sgc-desc-${etapa.stage}`}
            className="ge-textarea"
            rows={4}
            maxLength={1000}
            placeholder={etapa.placeholder}
            value={local.desc}
            onChange={(e) => onDesc(e.target.value)}
          />
        </div>
      )}

      {abierto && (
        <div className="ge-acciones">
          {listo ? (
            <>
              <button type="button" className="ge-btn ge-btn-suave ge-crece" onClick={onEditar}><Edit3 size={15} /> Editar</button>
              <button type="button" className="ge-btn ge-btn-peligro" onClick={onBorrar} aria-label={`Borrar foto de ${nombre}`}><Trash2 size={15} /></button>
            </>
          ) : (
            <>
              {local.editando && <button type="button" className="ge-btn ge-btn-suave" onClick={onCancelar}>Cancelar</button>}
              <button type="button" className="ge-btn ge-btn-primario ge-crece" onClick={onGuardar} disabled={guardando}>
                {guardando
                  ? <><Loader2 size={16} className="ge-girar" /> Guardando...</>
                  : <><Upload size={16} /> Guardar {nombre}</>}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

/** reportes: las evidencias de fase 2 de este trabajo. onRecargarReportes: vuelve a pedirlas. */
const SegundaCotizacionTecnico = ({ workOrderId, reportes, onRecargarReportes, onVerFoto }) => {
  const [datos, setDatos] = useState(null);
  const [abrirModal, setAbrirModal] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [local, setLocal] = useState({ antes: VACIO, despues: VACIO });
  const [guardando, setGuardando] = useState(null);
  // Con el segundo reporte confirmado el panel arranca plegado; el técnico lo abre con la flecha
  const [desplegado, setDesplegado] = useState(false);

  const cargar = useCallback(async () => {
    if (!workOrderId) return;
    try {
      setDatos(await obtenerSegunda(workOrderId));
    } catch {
      setDatos(null); // sin la tabla, sin cotización del Mercado o sin acceso: el panel no se muestra
    }
  }, [workOrderId]);

  useEffect(() => { cargar(); }, [cargar]);

  // Liberar vistas previas
  useEffect(() => () => Object.values(local).forEach((l) => l.preview && URL.revokeObjectURL(l.preview)), []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!datos) return null;

  const { aceptada, pendiente, reporte } = datos;
  const versiones = datos.versiones || [];
  const ultima = versiones[versiones.length - 1];
  const rechazada = !pendiente && !aceptada && ultima?.status === 'rejected' ? ultima : null;
  const fotoDe = (stage) => reportes.find((r) => r.stage === stage) || null;
  const abierto = Boolean(reporte?.abierto);
  const completas = ETAPAS.every((e) => fotoDe(e.stage));
  // Todo cerrado: el cliente aceptó la segunda cotización y confirmó el segundo reporte
  const confirmado = Boolean(aceptada && reporte?.confirmado_at);
  const plegado = confirmado && !desplegado;

  const cambiar = (stage, cambios) => setLocal((prev) => ({ ...prev, [stage]: { ...prev[stage], ...cambios } }));

  const elegir = (stage, file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return Swal.fire('Foto no válida', 'Elige una imagen.', 'warning');
    cambiar(stage, { file, preview: URL.createObjectURL(file) });
  };

  const guardar = async (etapa) => {
    const l = local[etapa.stage];
    const existente = fotoDe(etapa.stage);
    const desc = l.desc.trim();
    if (!desc) return Swal.fire('Descripción obligatoria', `Describe la foto de ${etapa.titulo.toLowerCase()}.`, 'warning');
    if (!l.file && !existente) return Swal.fire('Foto obligatoria', `Toma o elige la foto de ${etapa.titulo.toLowerCase()}.`, 'warning');
    setGuardando(etapa.stage);
    try {
      await guardarFotoReporteDos(workOrderId, { etapa: etapa.stage, descripcion: desc, archivo: l.file, existente });
      setLocal((prev) => ({ ...prev, [etapa.stage]: VACIO }));
      await onRecargarReportes?.();
    } catch (e) {
      Swal.fire('No se pudo guardar', errorDeSegunda(e, 'No se pudo subir la foto. Inténtalo de nuevo.'), 'error');
    } finally {
      setGuardando(null);
    }
  };

  const borrar = async (etapa) => {
    if (!await confirmar('¿Borrar la foto?', `Se borra la foto de ${etapa.titulo.toLowerCase()} del segundo reporte.`, 'Borrar')) return;
    try {
      await borrarFotoReporteDos(fotoDe(etapa.stage).id);
      await onRecargarReportes?.();
    } catch (e) {
      Swal.fire('No se pudo borrar', errorDeSegunda(e), 'error');
    }
  };

  const retirar = async () => {
    if (!await confirmar('¿Retirar la segunda cotización?', 'El cliente ya no podrá aceptarla. Podrás enviar otra.', 'Retirar')) return;
    setOcupado(true);
    try {
      setDatos(await retirarSegunda(pendiente.id));
    } catch (e) {
      Swal.fire('No se pudo retirar', errorDeSegunda(e), 'error');
    } finally {
      setOcupado(false);
    }
  };

  const enviarReporte = async () => {
    if (!await confirmar('¿Enviar el segundo reporte al cliente?', 'El cliente tendrá 48 horas para confirmarlo (si no, se confirma solo). Después ya no se podrá modificar.', 'Sí, enviar')) return;
    setOcupado(true);
    try {
      setDatos(await enviarReporteDos(workOrderId));
      Swal.fire({ icon: 'success', title: '¡Segundo reporte enviado!', text: 'Te avisaremos cuando el cliente lo confirme.', timer: 2400, showConfirmButton: false });
    } catch (e) {
      Swal.fire('No se pudo enviar', errorDeSegunda(e), 'error');
    } finally {
      setOcupado(false);
    }
  };

  // Historial: versiones que no se muestran arriba
  const visibles = new Set([aceptada?.id, pendiente?.id, rechazada?.id].filter(Boolean));
  const anteriores = versiones.filter((v) => !visibles.has(v.id)).reverse();

  return (
    <section className="sgc-panel" aria-labelledby="sgc-tec-titulo">
      <h3 className="sgc-titulo" id="sgc-tec-titulo">
        {confirmado ? (
          <button
            type="button"
            className="coc-plegable-cab"
            onClick={() => setDesplegado((v) => !v)}
            aria-expanded={!plegado}
            aria-controls="sgc-tec-cuerpo"
          >
            <ClipboardList size={18} />
            <strong>Segunda cotización</strong>
            <span className="coc-plegable-precio">{dinero(Number(datos.precio_primera || 0) + Number(aceptada.precio || 0))}</span>
            <span className="sgc-estado aceptado">Reporte confirmado</span>
            <span className="coc-plegable-flecha" aria-hidden="true">
              {plegado ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
            </span>
          </button>
        ) : (
          <><ClipboardList size={18} /> Segunda cotización</>
        )}
      </h3>

      {!plegado && (
        <div className="sgc-cuerpo" id="sgc-tec-cuerpo">
          {!datos.habilitada && (
            <div className="sgc-aviso info">
              <Lock size={16} />
              <div>
                <strong>Se habilita cuando el cliente confirme este reporte</strong>
                <span>Si acordaron más trabajo, entonces podrás enviarle la segunda cotización.</span>
              </div>
            </div>
          )}

          {pendiente && (
            <>
              <div className="sgc-aviso pendiente">
                <Hourglass size={16} />
                <div>
                  <strong>Esperando que el cliente la acepte</strong>
                  <span>{conPunto(`Enviada ${fechaCorta(pendiente.created_at)}`)}</span>
                </div>
                <button type="button" className="sgc-link" onClick={retirar} disabled={ocupado}><Undo2 size={14} /> Retirar</button>
              </div>
              <DetalleSegundaCotizacion segunda={pendiente} onVerFoto={onVerFoto} />
            </>
          )}

          {rechazada && (
            <div className="sgc-aviso rechazado">
              <XCircle size={16} />
              <div>
                <strong>El cliente rechazó la segunda cotización{rechazada.version > 1 ? ` v${rechazada.version}` : ''}</strong>
                {rechazada.motivo_rechazo && <span>Motivo: "{rechazada.motivo_rechazo}"</span>}
                <span>Puedes corregirla y enviarla de nuevo.</span>
              </div>
            </div>
          )}

          {datos.puede_enviar && (
            <button type="button" className="sgc-btn-enviar" onClick={() => setAbrirModal(true)}>
              <FilePlus2 size={20} />
              <span>
                <strong>{rechazada ? 'Corregir y reenviar la segunda cotización' : 'Enviar segunda cotización'}</strong>
                <small>¿Acordaron con el cliente más trabajo? Mándale la cotización para que la acepte.</small>
              </span>
            </button>
          )}

          {aceptada && (
            <>
              <TotalesSegunda primera={datos.precio_primera} segunda={aceptada.precio} />
              <DetalleSegundaCotizacion segunda={aceptada} neutro onVerFoto={onVerFoto} />

              <h4 className="sgc-titulo"><Camera size={17} /> Segundo reporte</h4>
              {abierto ? (
                <p className="sgc-sub">El cliente aceptó. Sube la foto de antes y la de después del segundo trabajo y envía el reporte.</p>
              ) : reporte?.confirmado_at ? (
                <div className="sgc-aviso aceptado">
                  <CheckCircle2 size={16} />
                  <div><strong>El cliente confirmó el segundo reporte</strong><span>{fechaCorta(reporte.confirmado_at)}</span></div>
                </div>
              ) : (
                <div className="sgc-aviso pendiente">
                  <Hourglass size={16} />
                  <div>
                    <strong>Segundo reporte enviado al cliente</strong>
                    {fechaConfirmacionAuto(reporte?.confirma_solo_at) && <span>{conPunto(`Si no lo confirma, se confirmará solo el ${fechaConfirmacionAuto(reporte.confirma_solo_at)}`)}</span>}
                  </div>
                </div>
              )}

              <CarruselEtapas className="gr-etapas ce-flechas-solas sgc-carrusel">
                {ETAPAS.map((etapa) => (
                  <TarjetaEtapa
                    key={etapa.stage}
                    etapa={etapa}
                    reporte={fotoDe(etapa.stage)}
                    abierto={abierto}
                    local={local[etapa.stage]}
                    guardando={guardando === etapa.stage}
                    onElegir={(file) => elegir(etapa.stage, file)}
                    onDesc={(desc) => cambiar(etapa.stage, { desc })}
                    onGuardar={() => guardar(etapa)}
                    onEditar={() => cambiar(etapa.stage, { editando: true, desc: limpiarEtiqueta(fotoDe(etapa.stage)?.description) })}
                    onCancelar={() => setLocal((prev) => ({ ...prev, [etapa.stage]: VACIO }))}
                    onBorrar={() => borrar(etapa)}
                    onVerFoto={onVerFoto}
                  />
                ))}
              </CarruselEtapas>

              {abierto && (
                <button type="button" className="sgc-btn exito ancho" onClick={enviarReporte} disabled={!completas || ocupado}>
                  {ocupado ? <Loader2 size={17} className="sgc-girar" /> : <Send size={17} />}
                  {completas ? 'Enviar segundo reporte al cliente' : 'Faltan fotos para enviar el segundo reporte'}
                </button>
              )}
            </>
          )}

          {anteriores.length > 0 && (
            <details className="sgc-historial">
              <summary>Versiones anteriores ({anteriores.length})</summary>
              <div>
                {anteriores.map((v) => <DetalleSegundaCotizacion key={v.id} segunda={v} neutro mostrarEstado onVerFoto={onVerFoto} />)}
              </div>
            </details>
          )}
        </div>
      )}

      {abrirModal && (
        <ModalSegundaCotizacion
          workOrderId={workOrderId}
          precioPrimera={datos.precio_primera}
          version={(ultima?.version || 0) + 1}
          anterior={rechazada}
          onClose={() => setAbrirModal(false)}
          onEnviado={(res) => {
            setAbrirModal(false);
            setDatos(res);
            Swal.fire({ icon: 'success', title: 'Segunda cotización enviada', text: res.message, confirmButtonColor: '#f26522' });
          }}
        />
      )}
    </section>
  );
};

export default SegundaCotizacionTecnico;
