// Mercado: segunda cotización (hija de la aceptada) y su reporte 2.
// Se habilita cuando el cliente confirma el reporte 1; técnico y cliente ya la acordaron en persona.
import axios from 'axios';

const API = import.meta.env.VITE_API_BASE_URL;

const headers = () => {
  const token = localStorage.getItem('agente_token') || localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/**
 * { habilitada, puede_enviar, puede_responder, precio_primera, total,
 *   aceptada, pendiente, versiones[], reporte: { abierto, enviado_at, confirmado_at, confirma_solo_at } | null }
 */
export const obtenerSegunda = async (workOrderId) =>
  (await axios.get(`${API}/mercado-trabajos/${workOrderId}/segunda-cotizacion`, { headers: headers() })).data;

// datos: { descripcion, descuento, desglose | null, archivo | null, precio (solo con archivo), conIva, fotos: File[] }
export const enviarSegunda = async (workOrderId, { descripcion, descuento, desglose, archivo, precio, conIva, fotos }) => {
  const form = new FormData();
  form.append('descripcion', descripcion);
  form.append('descuento', String(Number(descuento) || 0));
  if (desglose) form.append('desglose', JSON.stringify(desglose));
  if (archivo) {
    form.append('archivo', archivo);
    form.append('precio', String(precio));
  }
  form.append('con_iva', conIva ? '1' : '0');
  (fotos || []).forEach((f) => form.append('fotos[]', f));
  return (await axios.post(`${API}/mercado-trabajos/${workOrderId}/segunda-cotizacion`, form, { headers: headers() })).data;
};

export const responderSegunda = async (segundaId, accion, motivo = '') =>
  (await axios.post(`${API}/segundas-cotizaciones/${segundaId}/responder`, { accion, motivo: motivo || null }, { headers: headers() })).data;

export const retirarSegunda = async (segundaId) =>
  (await axios.post(`${API}/segundas-cotizaciones/${segundaId}/retirar`, {}, { headers: headers() })).data;

export const enviarReporteDos = async (workOrderId) =>
  (await axios.post(`${API}/mercado-trabajos/${workOrderId}/segunda-cotizacion/enviar-reporte`, {}, { headers: headers() })).data;

export const confirmarReporteDos = async (workOrderId) =>
  (await axios.post(`${API}/mercado-trabajos/${workOrderId}/segunda-cotizacion/confirmar-reporte`, {}, { headers: headers() })).data;

// Foto del reporte 2 (antes o después): crea o reemplaza la de esa etapa
export const guardarFotoReporteDos = async (workOrderId, { etapa, descripcion, archivo, existente }) => {
  const form = new FormData();
  form.append('description', `[${etapa === 'antes' ? 'ANTES' : 'DESPUÉS'}] ${descripcion}`);
  form.append('stage', etapa);
  form.append('fase', '2');
  if (archivo) form.append('image', archivo);
  if (existente?.id) {
    form.append('_method', 'PUT');
    return (await axios.post(`${API}/reportes/${existente.id}`, form, { headers: headers() })).data;
  }
  return (await axios.post(`${API}/servicios/work_order-${workOrderId}/reportes`, form, { headers: headers() })).data;
};

export const borrarFotoReporteDos = async (reporteId) =>
  (await axios.delete(`${API}/reportes/${reporteId}`, { headers: headers() })).data;

// Evidencias de cada reporte: las viejas no traen `fase` y son del reporte 1
export const esFaseDos = (r) => Number(r?.fase) === 2;

// Mensaje de error legible del backend
export const errorDeSegunda = (e, porDefecto = 'No se pudo completar. Inténtalo de nuevo.') => {
  const d = e?.response?.data;
  if (d?.errors) return Object.values(d.errors).flat()[0] || porDefecto;
  return d?.message || d?.error || porDefecto;
};

export const dinero = (valor) =>
  `$${Number(valor || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const IVA = 0.16;

export const totalFilas = (filas) =>
  (filas || []).reduce((acc, f) => acc + (Number(f.cantidad) || 0) * (Number(f.precio) || 0), 0);

export const ESTADO_SEGUNDA = {
  pending: { texto: 'Esperando al cliente', tono: 'pendiente' },
  accepted: { texto: 'Aceptada', tono: 'aceptado' },
  rejected: { texto: 'Rechazada', tono: 'rechazado' },
  retirado: { texto: 'Retirada', tono: 'retirado' },
};

// Cierra la frase con punto sin duplicarlo cuando la fecha ya termina en "a.m." / "p.m."
export const conPunto = (texto) => (/[.!?]$/.test(String(texto)) ? String(texto) : `${texto}.`);

export const fechaCorta = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? '' : d.toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
};
