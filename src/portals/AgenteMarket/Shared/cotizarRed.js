// Red: enviar o actualizar la cotización del técnico.
// Lo usan el formulario del Mapa (MercadoTrabajos) y el chat flotante (ChatRedFlotante),
// así los dos siguen exactamente el mismo flujo: misma validación, mismo endpoint y mismo
// mensaje de "versión anterior" en el chat. Lo que se cotiza en uno aparece en el otro.
import axios from 'axios';
import { mensajeCotizacionActualizada, limpiarPropuesta } from './versionesCotizacionChat';

const API = import.meta.env.VITE_API_BASE_URL;

const encabezados = () => {
  const token = localStorage.getItem('agente_token') || localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// 'YYYY-MM-DD HH:MM' o 'YYYY-MM-DDTHH:MM' válido
const horarioValido = (valor) => /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(String(valor || ''));

/** Mensaje de error si la cotización no se puede enviar, o null si está completa. */
export const validarCotizacion = (job, { precio, horario }) => {
  if (!(Number(precio) > 0)) return 'Por favor ingresa un precio mayor a cero.';
  if (job?.flujo_horario && !horarioValido(horario)) return 'Elige el día y la hora en que puedes hacer el trabajo.';
  return null;
};

/**
 * Envía la cotización. job necesita { id, flujo_horario, myQuote }.
 * Devuelve la respuesta del servidor ({ success, message, quote... }); los errores se lanzan tal cual
 * (409 calificacion_cliente_pendiente, horario inválido, trabajo no disponible…).
 */
export const enviarCotizacionRed = async (job, { precio, mensaje, horario }) => {
  const res = await axios.post(
    `${API}/mercado-trabajos/${job.id}/cotizar`,
    { price: precio, message: mensaje, ...(job.flujo_horario ? { horario } : {}) },
    { headers: encabezados() }
  );
  if (res.data?.success) {
    // Oferta modificada: dejar la versión anterior en el chat para que el cliente vea el historial
    const anterior = job.myQuote;
    const precioAnterior = Number(anterior?.price) || 0;
    const mensajeAnterior = limpiarPropuesta(anterior?.message);
    const cambio = precioAnterior > 0 && (
      Math.abs(precioAnterior - Number(precio)) >= 0.01 || mensajeAnterior !== String(mensaje || '').trim()
    );
    const quoteIdChat = res.data.quote?.id || res.data.data?.id || anterior?.id;
    if (cambio && quoteIdChat) {
      try {
        await axios.post(
          `${API}/network-quotes/${quoteIdChat}/chat`,
          { message: mensajeCotizacionActualizada(precioAnterior, Number(precio), mensajeAnterior) },
          { headers: encabezados() }
        );
      } catch (errChat) {
        console.error('No se pudo registrar la versión anterior en el chat', errChat);
      }
    }
  }
  return res.data;
};
