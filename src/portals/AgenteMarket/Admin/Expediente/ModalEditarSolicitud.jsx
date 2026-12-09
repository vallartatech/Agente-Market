import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../../../../api';
import { X, FileText, Home, Wrench, MessageSquare, Lock, Save } from 'lucide-react';
import { API, authHeaders } from './flujoTrabajo';
import { mostrarAviso } from '../../../../utils/dialogos';
import '../../../../styles/AgenteMarket/Admin/VistaPropiedades.css';
import '../../../../styles/AgenteMarket/Admin/ExpedientePropiedad.css';

// Mismos tipos que el formulario de solicitud (ModalServicioAutonomo)
const TIPOS = [
  { value: 'Mantenimiento', label: 'Mantenimiento Preventivo' },
  { value: 'Problema', label: 'Problema / Reparación Correctiva' },
  { value: 'Instalacion', label: 'Instalación Nueva / Mejora' },
  { value: 'Inspeccion', label: 'Inspección / Diagnóstico' },
];

export const AVISO_EDICION =
  'Puedes editar o borrar esta solicitud mientras no aceptes la cotización de un técnico. '
  + 'Cuando haya un trabajo en curso, la información ya no se podrá cambiar.';

// Nombres de las zonas de la propiedad, como se guardan en la orden ("Zona" o "Zona - Subzona")
const nombresZonas = (zonas) => zonas.flatMap((z) => [
  z.name,
  ...(z.sub_areas || z.subAreas || []).map((s) => `${z.name} - ${s.name}`),
]).filter(Boolean);

// El cliente corrige su solicitud mientras nadie la ha tomado
const ModalEditarSolicitud = ({ trabajo, propertyId, onClose, onGuardado }) => {
  const [form, setForm] = useState({
    type: trabajo.tipo || '',
    zone: trabajo.zona || '',
    equipment: trabajo.equipo || '',
    description: trabajo.descripcion_cliente ?? trabajo.descripcion ?? '',
  });
  const [zonas, setZonas] = useState([]);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    api.get(`${API}/properties/${propertyId}/areas`, { headers: authHeaders() })
      .then((res) => setZonas(nombresZonas(res.data || [])))
      .catch(() => setZonas([]));
  }, [propertyId]);

  // La zona guardada siempre aparece, aunque ya no esté en el levantamiento
  const opcionesZona = useMemo(() => {
    const lista = [...new Set(zonas)];
    if (form.zone && !lista.includes(form.zone)) lista.unshift(form.zone);
    return lista;
  }, [zonas, form.zone]);

  const cambiar = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));

  const guardar = async (e) => {
    e.preventDefault();
    if (!form.type || !form.zone || !form.description.trim()) {
      mostrarAviso('Completa el tipo de servicio, la zona y la descripción.');
      return;
    }
    setGuardando(true);
    try {
      await api.put(`${API}/work-orders/${trabajo.id}/solicitud`, form, { headers: authHeaders() });
      mostrarAviso('✅ Solicitud actualizada.');
      onGuardado?.();
    } catch (err) {
      mostrarAviso(err.response?.data?.message || 'No se pudo guardar la solicitud.');
      // 409: ya hay un trabajo en curso; se recarga para quitar los botones
      if (err.response?.status === 409) onGuardado?.();
    } finally {
      setGuardando(false);
    }
  };

  return createPortal(
    <div className="rp-overlay" onClick={onClose}>
      <div className="rp-modal xp-editar-modal" role="dialog" aria-modal="true" aria-label="Editar solicitud" onClick={(e) => e.stopPropagation()}>
        <div className="rp-header">
          <div className="rp-header-text">
            <span className="rp-tag">EDITAR SOLICITUD</span>
            <h2 className="rp-title">{trabajo.titulo || 'Solicitud'}</h2>
          </div>
          <button type="button" className="rp-close" onClick={onClose} aria-label="Cerrar">
            <X size={18} color="#ffffff" strokeWidth={2.6} />
          </button>
        </div>

        <form className="rp-form" onSubmit={guardar}>
          <p className="xp-editar-aviso"><Lock size={16} /> <span>{AVISO_EDICION}</span></p>

          <div className="rp-group">
            <label className="rp-label" htmlFor="xp-ed-tipo"><FileText size={16} color="#ff8c42" /> Tipo de servicio *</label>
            <select id="xp-ed-tipo" required value={form.type} onChange={cambiar('type')}>
              <option value="">Selecciona el tipo...</option>
              {TIPOS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>

          <div className="rp-group">
            <label className="rp-label" htmlFor="xp-ed-zona"><Home size={16} color="#ff8c42" /> Zona de la propiedad *</label>
            <select id="xp-ed-zona" required value={form.zone} onChange={cambiar('zone')}>
              <option value="">Seleccionar zona...</option>
              {opcionesZona.map((z) => <option key={z} value={z}>{z}</option>)}
              {!opcionesZona.includes('Otro') && <option value="Otro">Otro (No listado)</option>}
            </select>
          </div>

          <div className="rp-group">
            <label className="rp-label" htmlFor="xp-ed-equipo"><Wrench size={16} color="#ff8c42" /> Equipo afectado (opcional)</label>
            <input id="xp-ed-equipo" type="text" maxLength={150} value={form.equipment} onChange={cambiar('equipment')} placeholder="Ej. Minisplit de la recámara" />
          </div>

          <div className="rp-group">
            <label className="rp-label" htmlFor="xp-ed-desc"><MessageSquare size={16} color="#ff8c42" /> Descripción *</label>
            <textarea id="xp-ed-desc" required maxLength={5000} value={form.description} onChange={cambiar('description')} placeholder="Describe detalladamente el problema..." />
          </div>

          <div className="rp-footer">
            <button type="submit" className="xp-btn-primary xp-editar-guardar" disabled={guardando}>
              <Save size={17} /> {guardando ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default ModalEditarSolicitud;
