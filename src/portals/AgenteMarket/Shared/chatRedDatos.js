// Chat flotante de la Red: datos.
// Son las MISMAS conversaciones de cada cotización (/network-quotes/{id}/chat) que se ven en la
// publicación del cliente y en el Mapa del técnico; aquí solo se juntan para llegar más rápido.
//   Cliente: GET /mercado-trabajos?only_mine=1&con_terminados=1 (igual que su Mercado)
//   Técnico: GET /mercado-trabajos (igual que su Mapa), solo los trabajos donde tiene cotización o chat
import axios from 'axios';
import { armarTrabajoMercado, esPublicacionDelUsuario, ESTADOS_TERMINADO } from '../Cliente/trabajoMercado';
import { esMensajeCotizacionActualizada, limpiarPropuesta } from './versionesCotizacionChat';

const API = import.meta.env.VITE_API_BASE_URL;

export const encabezados = () => {
  const token = localStorage.getItem('agente_token') || localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// ── Fechas ──
// ISO con zona (created_at de Laravel) o 'YYYY-MM-DD HH:MM[:SS]' en hora local (arrived_at, etc.)
export const aMs = (valor) => {
  if (!valor) return null;
  const s = String(valor);
  if (/T.*(Z|[+-]\d{2}:?\d{2})$/.test(s)) {
    const t = Date.parse(s);
    return isNaN(t) ? null : t;
  }
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] || 0)).getTime();
  const t = Date.parse(s);
  return isNaN(t) ? null : t;
};

export const dinero = (n) => `$${Number(n || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Quita emojis de textos automáticos guardados (ej. "🔄 Actualicé mi cotización")
export const sinEmojis = (texto) => String(texto || '').replace(/[\p{Extended_Pictographic}️]\s*/gu, '').trim();

const nombreDe = (u) => (u ? (u.first_name ? `${u.first_name} ${u.last_name || ''}`.trim() : (u.name || '')) : '');
const tituloDe = (order) => (order.type ? `${order.type}${order.equipment ? ` - ${order.equipment}` : ''}` : (order.titulo || 'Servicio solicitado'));
const esCancelado = (status) => String(status || '').startsWith('Cancelado');

// ¿El mensaje lo mandé yo?
export const esMio = (msg, user, rol) => {
  if (Number(msg?.sender_id) === Number(user?.id)) return true;
  const r = msg?.sender_role;
  return rol === 'cliente' ? (r === 'Cliente' || r === 'Usuario') : (r === 'Técnico de la Red' || r === 'Técnico');
};

// Estado de la conversación (para la etiqueta y los botones)
//   abierta (solo chat) · cotizada · aceptada · rechazada · retirada · vencida · otro (asignado a otro) · terminada · cancelada
const estadoConversacion = ({ quote, aceptada, trabajoAsignado, status }) => {
  if (esCancelado(status)) return 'cancelada';
  if (aceptada) return ESTADOS_TERMINADO.includes(status) ? 'terminada' : 'aceptada';
  if (trabajoAsignado) return 'otro';
  if (quote?.retirada_at) return 'retirada';
  if (quote?.status === 'rejected') return 'rechazada';
  if (quote?.vencida || quote?.vencida_at) return 'vencida';
  return Number(quote?.price) > 0 ? 'cotizada' : 'abierta';
};

export const ETIQUETA_ESTADO = {
  abierta: 'Sin cotizar',
  cotizada: 'Cotizado',
  aceptada: 'Asignado',
  rechazada: 'Rechazada',
  retirada: 'Retirada',
  vencida: 'Vencida',
  otro: 'Asignado a otro',
  terminada: 'Terminado',
  cancelada: 'Cancelado',
};
const INACTIVOS = ['terminada', 'cancelada', 'otro', 'retirada'];

const armarConversacion = (base) => {
  const chat = base.quote?.chat_history || [];
  const ultimo = chat.length ? chat[chat.length - 1] : null;
  const estado = estadoConversacion(base);
  return {
    ...base,
    chat,
    ultimo,
    estado,
    activa: !INACTIVOS.includes(estado),
    fechaUltima: aMs(ultimo?.created_at) || aMs(base.quote?.updated_at) || aMs(base.orden?.created_at) || 0,
  };
};

// ── Cliente ──
const conversacionesCliente = (ordenes, user) => {
  const lista = [];
  ordenes.filter((o) => esPublicacionDelUsuario(o, user)).forEach((orden) => {
    const job = armarTrabajoMercado(orden, user);
    const propiedadId = String(orden.property_id ?? orden.property?.id ?? 'sin');
    const propiedadNombre = orden.property?.property_name || orden.property?.name || job.lugar || 'Mi propiedad';
    (job.cotizaciones_list || []).forEach((q) => {
      const aceptada = Boolean(q.is_assigned || q.status === 'accepted');
      lista.push(armarConversacion({
        id: q.id,
        jobId: job.id,
        job,
        orden,
        quote: q,
        titulo: job.titulo,
        lugar: job.zona,
        propiedadId,
        propiedadNombre,
        contraparte: q.technicianName || 'Técnico',
        precio: Number(q.price) || 0,
        aceptada,
        trabajoAsignado: Boolean(job.is_accepted),
        status: orden.status,
      }));
    });
  });
  return lista;
};

// ── Técnico ──
const conversacionesTecnico = (data, user) => {
  const porTrabajo = new Map();
  const agregar = (orden, myQuote, aceptadoPorMi) => {
    if (!myQuote?.id) return;
    const previo = porTrabajo.get(orden.id);
    if (previo && !aceptadoPorMi) return;
    const job = { ...orden, myQuote, is_accepted: aceptadoPorMi, descripcion: orden.description };
    porTrabajo.set(orden.id, armarConversacion({
      id: myQuote.id,
      jobId: orden.id,
      job,
      orden,
      quote: myQuote,
      titulo: tituloDe(orden),
      lugar: orden.colonia_cercana || orden.zona_colonia || orden.zona || orden.zone || '',
      contraparte: orden.client_name || orden.property?.client?.name || nombreDe(orden.creator) || orden.owner_name || 'Cliente',
      precio: Number(myQuote.price) || 0,
      aceptada: aceptadoPorMi,
      trabajoAsignado: Boolean(orden.tecnico_id) && !aceptadoPorMi,
      status: orden.status,
    }));
  };

  (data.data || []).forEach((orden) => {
    const mias = (orden.network_quotes || []).filter((q) => Number(q.technician_id) === Number(user.id)).sort((a, b) => b.id - a.id);
    const myQuote = mias[0];
    const aceptado = Number(orden.tecnico_id) === Number(user.id) || myQuote?.status === 'accepted';
    agregar(orden, myQuote, aceptado);
  });
  (data.accepted_jobs || []).forEach((orden) => {
    const myQuote = orden.myQuote || (orden.network_quotes || []).find((q) => Number(q.technician_id) === Number(user.id));
    agregar(orden, myQuote, true);
  });
  return Array.from(porTrabajo.values());
};

/** La misma conversación con el chat recién leído del servidor (o el enviado). */
export const conChat = (conv, chat) => {
  const ultimo = chat.length ? chat[chat.length - 1] : null;
  return { ...conv, chat, ultimo, fechaUltima: aMs(ultimo?.created_at) || conv.fechaUltima };
};

/** Todas las conversaciones del usuario, la de actividad más reciente primero. */
export const cargarConversaciones = async (user, rol) => {
  const url = rol === 'cliente' ? `${API}/mercado-trabajos?only_mine=1&con_terminados=1` : `${API}/mercado-trabajos`;
  const res = await axios.get(url, { headers: encabezados() });
  if (!res.data?.success) return [];
  const lista = rol === 'cliente'
    ? conversacionesCliente(res.data.data || [], user)
    : conversacionesTecnico(res.data, user);
  return lista.sort((a, b) => b.fechaUltima - a.fechaUltima);
};

export const cargarChat = async (quoteId) => {
  const res = await axios.get(`${API}/network-quotes/${quoteId}/chat`, { headers: encabezados() });
  return res.data?.success ? (res.data.chat_history || []) : null;
};

export const enviarMensaje = async (quoteId, message) => {
  const res = await axios.post(`${API}/network-quotes/${quoteId}/chat`, { message }, { headers: encabezados() });
  return res.data?.chat_history || null;
};

// ── Leídos (por dispositivo): cuántos mensajes de cada conversación ya se vieron ──
const claveVistos = (user) => `chat_red_vistos_${user?.id}`;
export const leerVistos = (user) => {
  try { return JSON.parse(localStorage.getItem(claveVistos(user)) || '{}'); } catch { return {}; }
};
export const guardarVistos = (user, vistos) => {
  try { localStorage.setItem(claveVistos(user), JSON.stringify(vistos)); } catch { /* sin almacenamiento */ }
};
/** Hay mensajes nuevos: el último es de la otra persona y no se ha visto. */
export const tieneNuevos = (conv, user, rol, vistos) => Boolean(
  conv.ultimo && !esMio(conv.ultimo, user, rol) && (vistos[conv.id] || 0) < conv.chat.length
);

// ── Abrir el chat flotante desde otra pantalla (p. ej. el detalle del trabajo del técnico) ──
export const EVENTO_ABRIR_CHAT = 'abrir-chat-red';
/** { quoteId?, jobId? }: abre el chat flotante en esa conversación. */
export const abrirChatDeLaRed = (destino = {}) => window.dispatchEvent(new CustomEvent(EVENTO_ABRIR_CHAT, { detail: destino }));

// ── Trabajo que se está viendo (p. ej. el detalle de la publicación del cliente) ──
// Mientras haya uno, el botón flotante abre solo los chats de ese trabajo; fuera, el chat "global".
export const EVENTO_TRABAJO_CHAT = 'trabajo-chat-red';
let trabajoDelChat = null;
export const leerTrabajoDelChat = () => trabajoDelChat;
/** jobId del trabajo en pantalla, o null al salir de él. */
export const fijarTrabajoDelChat = (jobId) => {
  const nuevo = jobId ?? null;
  if (nuevo === trabajoDelChat) return;
  trabajoDelChat = nuevo;
  window.dispatchEvent(new CustomEvent(EVENTO_TRABAJO_CHAT, { detail: nuevo }));
};

// ── En qué paso se quedó cada conversación (etiqueta de la lista y filtros) ──
// tono: accion (te toca: naranja) · espera (esperas a la otra persona: azul) · trabajo · ok · alerta · neutro
// grupo (filtro): tetoca · esperando · trabajo · terminados
export const FILTROS = [
  { id: 'todos', texto: 'Todos' },
  { id: 'tetoca', texto: 'Pendientes' },
  { id: 'esperando', texto: 'Esperando' },
  { id: 'trabajo', texto: 'En trabajo' },
  { id: 'terminados', texto: 'Terminados' },
];

const esHoy = (ms) => ms && new Date(ms).toDateString() === new Date().toDateString();
const textoCita = (valor) => {
  const ms = aMs(valor);
  if (!ms) return '';
  const hora = new Date(ms).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit', hour12: true });
  if (esHoy(ms)) return `hoy · ${hora}`;
  return `${new Date(ms).toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '')} · ${hora}`;
};

// Última propuesta de horario y su respuesta (mensajes is_schedule / is_schedule_response del chat)
const horarioDelChat = (chat) => {
  let propuesta = null;
  let respuesta = null;
  chat.forEach((m) => {
    if (m.is_schedule) { propuesta = m; respuesta = null; }
    else if (m.is_schedule_response) respuesta = m;
  });
  return {
    porConfirmar: Boolean(propuesta && !respuesta),
    pidioOtro: Boolean(respuesta && respuesta.schedule_confirmed === false),
  };
};

/** { texto, tono, grupo }: en qué paso se quedó la conversación, dicho para quien la ve. */
export const etapaConversacion = (conv, rol) => {
  const o = conv.orden || {};
  const q = conv.quote || {};
  const tec = rol === 'tecnico';
  const e = (texto, tono, grupo) => ({ texto, tono, grupo });

  if (conv.estado === 'cancelada') return e('Cancelado', 'alerta', 'terminados');
  if (conv.estado === 'otro') return e(tec ? 'El cliente eligió a otro técnico' : 'Asignado a otro técnico', 'neutro', 'terminados');
  if (conv.estado === 'retirada') return e(tec ? 'Retiraste tu cotización' : 'El técnico retiró su cotización', 'neutro', 'terminados');

  if (conv.aceptada) {
    if (o.client_confirmed_at || ['Finalizado', 'Terminado', 'Completado'].includes(o.status)) return e('Terminado', 'ok', 'terminados');
    if (o.report_sent_at || ESTADOS_TERMINADO.includes(o.status)) {
      return tec ? e('Reporte enviado: falta que el cliente lo confirme', 'espera', 'esperando') : e('Revisa y confirma el reporte', 'accion', 'tetoca');
    }
    if (o.ajuste_por_decidir) return tec ? e('Decide qué hacer con tu ajuste', 'accion', 'tetoca') : e('Esperando al técnico por el ajuste', 'espera', 'esperando');
    if (o.ajuste_pendiente) return tec ? e('Ajuste de precio: esperando al cliente', 'espera', 'esperando') : e('Revisa el ajuste de precio', 'accion', 'tetoca');
    if (o.status === 'En Progreso' || o.arrival_confirmed_at) return e('Trabajo en curso', 'trabajo', 'trabajo');
    if (o.arrived_at) return tec ? e('Esperando que confirme tu llegada', 'espera', 'esperando') : e('Confirma la llegada del técnico', 'accion', 'tetoca');
    if (o.ruta_iniciada_at) return e(tec ? 'En camino' : 'El técnico va en camino', 'trabajo', 'trabajo');
    const horario = horarioDelChat(conv.chat);
    if (horario.pidioOtro) return tec ? e('El cliente pidió otro horario', 'accion', 'tetoca') : e('Pediste otro horario', 'espera', 'esperando');
    if (horario.porConfirmar && !o.flujo_horario) return tec ? e('Esperando que confirme el horario', 'espera', 'esperando') : e('Confirma el horario de la visita', 'accion', 'tetoca');
    if (o.scheduled_at) {
      const hoy = esHoy(aMs(o.scheduled_at));
      return e(`Cita ${textoCita(o.scheduled_at)}`, tec && hoy ? 'accion' : 'trabajo', tec && hoy ? 'tetoca' : 'trabajo');
    }
    return tec ? e('Sin horario: agenda tu llegada', 'accion', 'tetoca') : e('Esperando el horario del técnico', 'espera', 'esperando');
  }

  if (conv.estado === 'rechazada') return tec ? e('Rechazada: puedes mejorarla', 'alerta', 'tetoca') : e('Rechazaste esta cotización', 'neutro', 'esperando');
  if (conv.estado === 'vencida') return tec ? e('Vencida: envía otro horario', 'alerta', 'tetoca') : e('La cotización venció', 'neutro', 'esperando');
  if (conv.estado === 'cotizada') {
    if (q.confirmacion_pedida_at) return tec ? e('¿Sigues disponible? Confirma', 'accion', 'tetoca') : e('Esperando que el técnico confirme', 'espera', 'esperando');
    return tec ? e(`Esperando aceptación · ${dinero(conv.precio)}`, 'espera', 'esperando') : e(`Cotización por aceptar · ${dinero(conv.precio)}`, 'accion', 'tetoca');
  }
  return tec ? e('Sin cotizar', 'accion', 'tetoca') : e('Conversando, aún sin precio', 'neutro', 'esperando');
};

/** ¿La conversación entra en el filtro? "Te toca" también incluye los mensajes sin leer. */
export const pasaFiltro = (conv, filtro, nuevo) => {
  if (filtro === 'todos') return true;
  if (filtro === 'tetoca') return conv.etapa.grupo === 'tetoca' || nuevo;
  return conv.etapa.grupo === filtro;
};

// ── Avances del trabajo dentro del chat ──
// Pasos de la barra de progreso
export const PASOS = ['Cotizado', 'Asignado', 'En camino', 'En sitio', 'Reporte', 'Terminado'];
export const pasoActual = (conv) => {
  const o = conv.orden || {};
  if (!(conv.precio > 0) && !conv.aceptada) return -1;
  if (!conv.aceptada) return 0;
  if (o.client_confirmed_at || ['Finalizado', 'Terminado', 'Completado'].includes(o.status)) return 5;
  if (o.report_sent_at || ESTADOS_TERMINADO.includes(o.status)) return 4;
  if (o.arrived_at) return 3;
  if (o.ruta_iniciada_at || o.status === 'En Progreso') return 2;
  return 1;
};

/**
 * Línea de tiempo: mensajes y avances juntos, en orden.
 * Cada elemento: { tipo: 'mensaje', msg } | { tipo: 'avance', clase, icono, texto, nota, at }
 */
export const lineaDeTiempo = (conv, user, rol) => {
  const q = conv.quote || {};
  const o = conv.orden || {};
  const otro = conv.contraparte;
  const yo = rol === 'tecnico';
  const items = [];
  const avance = (at, icono, texto, clase = '', nota = '') => {
    const ms = aMs(at);
    if (ms) items.push({ tipo: 'avance', at: ms, icono, texto, clase, nota });
  };

  conv.chat.forEach((msg, i) => {
    const at = aMs(msg.created_at) || 0;
    if (msg.is_schedule || msg.is_schedule_response) {
      const fechaVisita = msg.scheduled_at ? new Date(aMs(msg.scheduled_at)).toLocaleString('es-MX', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
      if (msg.is_schedule) {
        items.push({ tipo: 'avance', at, icono: 'calendario', texto: `${esMio(msg, user, rol) ? 'Propusiste' : `${msg.sender_name || otro} propuso`} visita${fechaVisita ? `: ${fechaVisita}` : ''}`, clase: '', nota: '', orden: i });
      } else {
        const nota = msg.schedule_confirmed ? '' : (msg.note || String(msg.message || '').replace(/^.*?horario de visita:\s*/i, '').replace(/^"|"$/g, ''));
        items.push({ tipo: 'avance', at, icono: msg.schedule_confirmed ? 'ok' : 'alerta', texto: msg.schedule_confirmed ? 'Horario de visita confirmado' : 'Se pidió otro horario', clase: msg.schedule_confirmed ? 'ok' : 'alerta', nota, orden: i });
      }
      return;
    }
    if (esMensajeCotizacionActualizada(msg)) {
      const m = String(msg.message).match(/de (\$[\d,.]+) a (\$[\d,.]+)/);
      items.push({ tipo: 'avance', at, icono: 'precio', texto: m ? `Cotización actualizada: de ${m[1]} a ${m[2]}` : 'Cotización actualizada', clase: '', nota: '', orden: i });
      return;
    }
    items.push({ tipo: 'mensaje', at, msg, orden: i });
  });

  avance(o.created_at, 'publicado', 'Solicitud publicada');
  if (conv.precio > 0) {
    const horario = q.horario_propuesto ? ` · visita ${new Date(aMs(q.horario_propuesto)).toLocaleString('es-MX', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}` : '';
    avance(q.cotizada_at || q.created_at, 'precio', `${yo ? 'Cotizaste' : `${otro} cotizó`} ${dinero(conv.precio)}${horario}`, '', limpiarPropuesta(q.message));
  }
  if (q.retirada_at) avance(q.retirada_at, 'alerta', `${yo ? 'Retiraste' : `${otro} retiró`} la cotización`, 'alerta');
  else if (q.status === 'rejected') avance(q.rechazada_at || q.updated_at, 'alerta', 'Cotización rechazada', 'alerta', q.motivo_rechazo || '');
  if (q.vencida_at) avance(q.vencida_at, 'reloj', 'La cotización venció', 'alerta');
  if (o.reabierta_at) avance(o.reabierta_at, 'publicado', 'La solicitud se volvió a publicar en la Red');

  if (conv.aceptada) {
    avance(q.aceptada_at || q.accepted_at || o.asignado_at || q.updated_at, 'ok', 'Cotización aceptada · trabajo asignado', 'ok');
    avance(o.ruta_iniciada_at, 'ruta', yo ? 'Saliste en camino' : `${otro} va en camino`);
    avance(o.arrived_at, 'llegada', yo ? 'Llegaste al domicilio' : `${otro} llegó al domicilio`);
    avance(o.arrival_confirmed_at, 'ok', 'Llegada confirmada por el cliente', 'ok');
    avance(o.report_sent_at, 'reporte', 'Reporte del trabajo enviado');
    avance(o.client_confirmed_at, 'ok', 'El cliente confirmó el trabajo', 'ok');
  }
  if (esCancelado(o.status)) avance(o.cancelado_at || o.cancelled_at || o.updated_at, 'alerta', 'Servicio cancelado', 'alerta', o.cancellation_reason || '');

  // Por fecha; con la misma fecha, los mensajes conservan su orden
  return items.sort((a, b) => (a.at - b.at) || ((a.orden ?? -1) - (b.orden ?? -1)));
};
