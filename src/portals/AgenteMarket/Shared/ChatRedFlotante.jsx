// Chat de la Red en un botón flotante: el acceso rápido a las mismas conversaciones de cada
// cotización (las de la publicación del cliente y las del Mapa del técnico).
//   Cliente (4, 5):  Propiedad → Trabajo → Técnico → Conversación
//   Técnico (6, 7, 9): Trabajo → Conversación
// Dentro de la conversación están los avances del trabajo y los botones para cotizar, aceptar,
// rechazar o ir al trabajo. Todo usa los mismos endpoints que el flujo normal, así que lo que se
// hace aquí aparece igual en el Mapa / la publicación, y al revés.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api, { API_URL } from '../../../api';
import Swal from 'sweetalert2';
import {
  MessageCircle, X, ChevronLeft, ChevronRight, Home, Send, DollarSign, Map as MapaIcono, ArrowUpRight,
  Check, XCircle, Calendar, CheckCircle2, AlertCircle, RefreshCw, Car, MapPin, FileText, Megaphone, Clock, Wrench,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { usaSelectorRed, cotizaEnRed } from '../../../utils/entorno';
import useBotonArrastrable from '../../../components/Shared/useBotonArrastrable';
import useScrollHorizontal from '../../../components/Shared/useScrollHorizontal';
import EntradaMensaje from '../../../components/Shared/EntradaMensaje';
import { PestanaFlotante, FlechaOcultar } from '../../../components/Shared/PestanaFlotante';
import CampoFechaHora from '../../../components/Shared/CampoFechaHora';
import { mostrarAviso, confirmarAccion } from '../../../utils/dialogos';
import {
  cargarConversaciones, cargarChat, enviarMensaje, conChat, leerVistos, guardarVistos, tieneNuevos,
  lineaDeTiempo, pasoActual, PASOS, esMio, dinero, encabezados,
  etapaConversacion, pasaFiltro, FILTROS, EVENTO_ABRIR_CHAT, EVENTO_TRABAJO_CHAT, leerTrabajoDelChat,
} from './chatRedDatos';
import { validarCotizacion, enviarCotizacionRed } from './cotizarRed';
import { pideConfirmacion } from './redCancelacionApi';
import { limpiarPropuesta } from './versionesCotizacionChat';
import { cotizacionAceptable } from '../Cliente/EstadoCotizacionRed';
import { marcarSinAcceso } from '../Cliente/AccesoPropiedadCliente';
import {
  horarioInicialCotizacion, horarioCuentaCambio, textoHorarioCliente, MAX_CAMBIOS_HORARIO, textoFechaHora, leerFechaHora,
} from '../Tecnico/MercadoTrabajos';
import '../../../styles/AgenteMarket/Shared/ChatRedFlotante.css';

const API = API_URL;
const RUTAS_SIN_CHAT = ['/', '/completar-perfil', '/sin-cuadrilla', '/registro', '/registro-cliente'];
const CADA_CERRADO = 25000; // contador del botón
const CADA_ABIERTO = 8000;  // listas
const CADA_CHAT = 2000;     // conversación abierta

const ICONOS_AVANCE = {
  publicado: Megaphone, precio: DollarSign, ok: CheckCircle2, alerta: AlertCircle, calendario: Calendar,
  ruta: Car, llegada: MapPin, reporte: FileText, reloj: Clock, actualizada: RefreshCw,
};

const pad2 = (n) => String(n).padStart(2, '0');
const aCampo = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
const limpiarPrecio = (valor) => {
  const soloNumeros = String(valor).replace(/[^\d.]/g, '');
  const [entero, ...resto] = soloNumeros.split('.');
  return resto.length ? `${entero}.${resto.join('').slice(0, 2)}` : entero;
};
const horaCorta = (ms) => {
  if (!ms) return '';
  const d = new Date(ms);
  const hoy = new Date();
  return d.toDateString() === hoy.toDateString()
    ? d.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit', hour12: true })
    : d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
};
const inicial = (t) => String(t || '?').trim().charAt(0).toUpperCase();
const vistaPrevia = (conv, user, rol) => {
  const m = conv.ultimo;
  if (!m) return conv.precio > 0 ? `Cotización: ${dinero(conv.precio)}` : 'Sin mensajes todavía';
  if (m.is_schedule) return 'Propuesta de horario de visita';
  if (m.is_schedule_response) return m.schedule_confirmed ? 'Horario confirmado' : 'Se pidió otro horario';
  const texto = String(m.message || '').replace(/[\p{Extended_Pictographic}️]/gu, '').replace(/\s+/g, ' ').trim();
  return `${esMio(m, user, rol) ? 'Tú: ' : ''}${texto}`;
};

// Separa en "En curso" y "Anteriores"
const Secciones = ({ items, render, vacio }) => {
  const activos = items.filter((i) => i.activa);
  const anteriores = items.filter((i) => !i.activa);
  if (!items.length) return <p className="chr-vacio">{vacio}</p>;
  return (
    <>
      {activos.length > 0 && <div className="chr-seccion">En curso</div>}
      {activos.map(render)}
      {anteriores.length > 0 && <div className="chr-seccion">Anteriores</div>}
      {anteriores.map(render)}
    </>
  );
};

const Punto = ({ n }) => (n > 0 ? <span className="chr-nuevos">{n > 9 ? '9+' : n}</span> : null);

// En qué paso se quedó: etiqueta de color + barrita de 6 puntos
const Etapa = ({ conv }) => {
  const paso = pasoActual(conv);
  const conBarra = paso >= 0 && !['cancelada', 'otro', 'retirada'].includes(conv.estado);
  return (
    <span className="chr-etapa-fila">
      <span className={`chr-etapa t-${conv.etapa.tono}`}><i />{conv.etapa.texto}</span>
      {conBarra && (
        <span className="chr-mini-barra" aria-label={`Paso ${paso + 1} de ${PASOS.length}: ${PASOS[paso]}`}>
          {PASOS.map((p, i) => <b key={p} className={i < paso ? 'hecho' : (i === paso ? 'actual' : '')} />)}
        </span>
      )}
    </span>
  );
};

const ChatRedFlotante = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const rol = usaSelectorRed(user) ? 'cliente' : (cotizaEnRed(user) ? 'tecnico' : null);
  const visible = Boolean(rol) && !RUTAS_SIN_CHAT.includes(location.pathname) && !location.pathname.startsWith('/t/');

  const arrastre = useBotonArrastrable('chat_red_boton_posicion');
  // Los filtros se mueven de lado en PC con la rueda o arrastrando (en celular, con el dedo)
  const filtrosRef = useScrollHorizontal();
  const [abierto, setAbierto] = useState(false);
  const [convs, setConvs] = useState([]);
  const [cargado, setCargado] = useState(false);
  const [vistos, setVistos] = useState(() => leerVistos(user));
  // { vista: 'propiedades' | 'trabajos' | 'tecnicos' | 'chat', propiedadId, jobId, convId }
  const [nivel, setNivel] = useState({ vista: 'trabajos' });
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [cotizando, setCotizando] = useState(false);
  const [filtro, setFiltro] = useState('todos');
  // Trabajo que se está viendo (detalle de la publicación): el chat se limita a ese trabajo
  const [trabajoCtx, setTrabajoCtx] = useState(leerTrabajoDelChat);
  const finRef = useRef(null);
  // Conversación que pidió abrir otra pantalla ({ quoteId, jobId }); se abre en cuanto aparezca
  const destinoRef = useRef(null);

  useEffect(() => { setVistos(leerVistos(user)); }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const alCambiar = (ev) => {
      setTrabajoCtx(ev.detail ?? null);
      // Al entrar o salir de un trabajo, el panel abierto ya no corresponde
      setAbierto(false);
      setCotizando(false);
    };
    window.addEventListener(EVENTO_TRABAJO_CHAT, alCambiar);
    return () => window.removeEventListener(EVENTO_TRABAJO_CHAT, alCambiar);
  }, []);
  const enTrabajo = trabajoCtx != null;
  const mismoTrabajo = useCallback((c) => String(c.jobId) === String(trabajoCtx), [trabajoCtx]);

  // ── Carga de conversaciones ──
  const refrescar = useCallback(async () => {
    if (!user || !rol) return;
    try {
      const nuevas = await cargarConversaciones(user, rol);
      // Si la conversación abierta ya tiene mensajes más nuevos (sondeo del chat), se conservan
      setConvs((prev) => nuevas.map((c) => {
        const antes = prev.find((p) => p.id === c.id);
        return antes && antes.chat.length > c.chat.length ? conChat(c, antes.chat) : c;
      }));
      setCargado(true);
    } catch {
      /* sin conexión: se queda lo último */
    }
  }, [user, rol]);

  useEffect(() => {
    if (!visible) return undefined;
    refrescar();
    const t = setInterval(() => { if (!document.hidden) refrescar(); }, abierto ? CADA_ABIERTO : CADA_CERRADO);
    return () => clearInterval(t);
  }, [visible, abierto, refrescar]);

  // Cada conversación con el paso en que se quedó, y las que pasan el filtro elegido
  const convsVista = useMemo(() => convs.map((c) => ({ ...c, etapa: etapaConversacion(c, rol) })), [convs, rol]);
  const convsFiltradas = useMemo(
    () => convsVista.filter((c) => pasaFiltro(c, filtro, tieneNuevos(c, user, rol, vistos))),
    [convsVista, filtro, user, rol, vistos]
  );
  const numPropiedades = useMemo(() => new Set(convsVista.map((c) => c.propiedadId)).size, [convsVista]);

  const convAbierta = nivel.vista === 'chat' ? convsVista.find((c) => c.id === nivel.convId) : null;

  // Conversación abierta: sondeo rápido
  useEffect(() => {
    if (!abierto || !nivel.convId || nivel.vista !== 'chat') return undefined;
    const id = nivel.convId;
    const sondear = async () => {
      if (document.hidden) return;
      try {
        const chat = await cargarChat(id);
        if (!chat) return;
        setConvs((prev) => prev.map((c) => (c.id === id && JSON.stringify(c.chat) !== JSON.stringify(chat) ? conChat(c, chat) : c)));
      } catch { /* sondeo silencioso */ }
    };
    sondear();
    const t = setInterval(sondear, CADA_CHAT);
    return () => clearInterval(t);
  }, [abierto, nivel.vista, nivel.convId]);

  // Lo que se ve en la conversación abierta cuenta como leído
  useEffect(() => {
    if (!abierto || !convAbierta) return;
    if ((vistos[convAbierta.id] || 0) === convAbierta.chat.length) return;
    const nuevos = { ...vistos, [convAbierta.id]: convAbierta.chat.length };
    setVistos(nuevos);
    guardarVistos(user, nuevos);
  }, [abierto, convAbierta, vistos, user]);

  useEffect(() => {
    if (convAbierta) finRef.current?.scrollIntoView({ block: 'end' });
  }, [convAbierta?.chat.length, convAbierta?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Agrupaciones ──
  const nuevosDe = useCallback((lista) => lista.filter((c) => tieneNuevos(c, user, rol, vistos)).length, [user, rol, vistos]);
  // Dentro de un trabajo, el contador del botón es solo de ese trabajo
  const totalNuevos = useMemo(() => nuevosDe(enTrabajo ? convs.filter(mismoTrabajo) : convs), [convs, nuevosDe, enTrabajo, mismoTrabajo]);

  const propiedades = useMemo(() => {
    const m = new Map();
    convsFiltradas.forEach((c) => {
      const p = m.get(c.propiedadId) || { id: c.propiedadId, nombre: c.propiedadNombre, convs: [] };
      p.convs.push(c);
      m.set(c.propiedadId, p);
    });
    return Array.from(m.values()).map((p) => ({
      ...p,
      trabajos: new Set(p.convs.map((c) => c.jobId)).size,
      teTocan: new Set(p.convs.filter((c) => c.etapa.grupo === 'tetoca').map((c) => c.jobId)).size,
      activa: p.convs.some((c) => c.activa),
      ultima: Math.max(...p.convs.map((c) => c.fechaUltima)),
    })).sort((a, b) => b.ultima - a.ultima);
  }, [convsFiltradas]);

  const trabajosCliente = useMemo(() => {
    const m = new Map();
    convsFiltradas.filter((c) => !nivel.propiedadId || c.propiedadId === nivel.propiedadId).forEach((c) => {
      const t = m.get(c.jobId) || { jobId: c.jobId, titulo: c.titulo, lugar: c.lugar, convs: [] };
      t.convs.push(c);
      m.set(c.jobId, t);
    });
    return Array.from(m.values()).map((t) => {
      const asignada = t.convs.find((c) => c.aceptada);
      // La etiqueta del trabajo: la del técnico asignado, si no la que pide algo al cliente
      const principal = asignada || t.convs.find((c) => c.etapa.grupo === 'tetoca') || t.convs[0];
      return {
        ...t,
        principal,
        asignadoA: asignada?.contraparte || null,
        activa: t.convs.some((c) => c.activa),
        ultima: Math.max(...t.convs.map((c) => c.fechaUltima)),
      };
    }).sort((a, b) => b.ultima - a.ultima);
  }, [convsFiltradas, nivel.propiedadId]);

  // Conteo de cada filtro: en el cliente, dentro de la propiedad que está viendo
  const conteoFiltros = useMemo(() => {
    const base = rol === 'cliente' && nivel.vista !== 'propiedades' && nivel.propiedadId
      ? convsVista.filter((c) => c.propiedadId === nivel.propiedadId)
      : convsVista;
    // Por trabajo en el cliente (un trabajo con 3 técnicos cuenta 1); por conversación en el técnico
    const contar = (f) => new Set(base.filter((c) => pasaFiltro(c, f, tieneNuevos(c, user, rol, vistos))).map((c) => c.jobId)).size;
    return Object.fromEntries(FILTROS.map((f) => [f.id, contar(f.id)]));
  }, [convsVista, rol, nivel.vista, nivel.propiedadId, user, vistos]);

  // ── Navegación dentro del panel ──
  const inicio = useCallback(() => {
    if (rol === 'cliente' && numPropiedades > 1) return { vista: 'propiedades' };
    return { vista: 'trabajos', propiedadId: rol === 'cliente' ? convsVista[0]?.propiedadId : undefined };
  }, [rol, numPropiedades, convsVista]);

  // Dentro de un trabajo: su única conversación, o la lista de técnicos que le escribieron
  const inicioTrabajo = useCallback(() => {
    const delTrabajo = convsVista.filter(mismoTrabajo);
    if (delTrabajo.length === 1) {
      const c = delTrabajo[0];
      return { vista: 'chat', convId: c.id, jobId: c.jobId, propiedadId: c.propiedadId };
    }
    return { vista: 'tecnicos', jobId: delTrabajo[0]?.jobId ?? trabajoCtx, propiedadId: delTrabajo[0]?.propiedadId };
  }, [convsVista, mismoTrabajo, trabajoCtx]);

  const abrir = () => {
    setFiltro('todos');
    setTexto('');
    setNivel(enTrabajo ? inicioTrabajo() : inicio());
    setCotizando(false);
    setAbierto(true);
  };
  // Si al abrir todavía no cargaban las propiedades, se acomoda al primer resultado
  useEffect(() => {
    if (!abierto || !cargado || destinoRef.current) return;
    if (enTrabajo) {
      if (nivel.vista === 'tecnicos') setNivel(inicioTrabajo());
      return;
    }
    if (rol === 'cliente' && nivel.vista === 'trabajos' && !nivel.propiedadId && numPropiedades) {
      setNivel(inicio());
    }
  }, [abierto, cargado]); // eslint-disable-line react-hooks/exhaustive-deps

  // Otra pantalla pide abrir una conversación (el detalle del trabajo del técnico): se abre el
  // panel, se recarga la lista (la conversación pudo crearse en ese momento) y se entra a ella
  useEffect(() => {
    if (!visible) return undefined;
    const alPedir = (ev) => {
      destinoRef.current = ev.detail || {};
      setFiltro('todos');
      setCotizando(false);
      setAbierto(true);
      refrescar();
    };
    window.addEventListener(EVENTO_ABRIR_CHAT, alPedir);
    return () => window.removeEventListener(EVENTO_ABRIR_CHAT, alPedir);
  }, [visible, refrescar]);
  useEffect(() => {
    const destino = destinoRef.current;
    if (!destino || !convs.length) return;
    const conv = convs.find((c) => (destino.quoteId && c.id === destino.quoteId) || (!destino.quoteId && c.jobId === destino.jobId))
      || convs.find((c) => c.jobId === destino.jobId);
    if (!conv) return;
    destinoRef.current = null;
    setTexto('');
    setNivel({ vista: 'chat', convId: conv.id, jobId: conv.jobId, propiedadId: conv.propiedadId });
  }, [convs]);

  const abrirChat = (conv) => {
    setTexto('');
    setCotizando(false);
    setNivel((n) => ({ ...n, vista: 'chat', convId: conv.id, jobId: conv.jobId, propiedadId: conv.propiedadId ?? n.propiedadId }));
  };
  const abrirTrabajo = (t) => {
    if (t.convs.length === 1) abrirChat(t.convs[0]);
    else setNivel((n) => ({ ...n, vista: 'tecnicos', jobId: t.jobId }));
  };
  const tecnicosDelTrabajo = convsFiltradas.filter((c) => String(c.jobId) === String(nivel.jobId)).length;
  const regresar = () => {
    setCotizando(false);
    setNivel((n) => {
      // Dentro de un trabajo no se sale de él: solo de la conversación a sus técnicos
      if (enTrabajo) return n.vista === 'chat' && tecnicosDelTrabajo > 1 ? { ...n, vista: 'tecnicos' } : n;
      if (n.vista === 'chat') {
        if (rol === 'cliente' && convsFiltradas.filter((c) => c.jobId === n.jobId).length > 1) return { ...n, vista: 'tecnicos' };
        if (rol === 'cliente' && !n.propiedadId && numPropiedades > 1) return { vista: 'propiedades' };
        return { ...n, vista: 'trabajos' };
      }
      if (n.vista === 'tecnicos') return { ...n, vista: 'trabajos' };
      if (n.vista === 'trabajos' && rol === 'cliente' && numPropiedades > 1) return { vista: 'propiedades' };
      return n;
    });
  };
  const puedeRegresar = enTrabajo ? (nivel.vista === 'chat' && tecnicosDelTrabajo > 1) : nivel.vista === 'chat' || nivel.vista === 'tecnicos' || (nivel.vista === 'trabajos' && rol === 'cliente' && numPropiedades > 1);

  const irA = (ruta, state) => {
    setAbierto(false);
    navigate(ruta, state ? { state } : undefined);
  };

  // ── Enviar mensaje ──
  const enviar = async (e) => {
    e?.preventDefault();
    const conv = convAbierta;
    const mensaje = texto.trim();
    if (!conv || !mensaje || enviando) return;
    setTexto('');
    setEnviando(true);
    const optimista = {
      sender_id: user?.id,
      sender_name: user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : (user?.name || 'Tú'),
      sender_role: rol === 'cliente' ? 'Cliente' : 'Técnico de la Red',
      message: mensaje,
      created_at: new Date().toISOString(),
    };
    setConvs((prev) => prev.map((c) => (c.id === conv.id ? conChat(c, [...c.chat, optimista]) : c)));
    try {
      const chat = await enviarMensaje(conv.id, mensaje);
      if (chat) setConvs((prev) => prev.map((c) => (c.id === conv.id ? conChat(c, chat) : c)));
    } catch (err) {
      setConvs((prev) => prev.map((c) => (c.id === conv.id ? conChat(c, c.chat.filter((m) => m !== optimista)) : c)));
      setTexto(mensaje);
      mostrarAviso(err?.response?.data?.message || 'No se pudo enviar el mensaje. Intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  // ── Cliente: aceptar / rechazar (mismo flujo que la publicación) ──
  const aceptar = async (conv) => {
    const q = conv.quote;
    const job = conv.job;
    const tecnico = conv.contraparte;
    const conConfirmacion = pideConfirmacion(q, job);
    const horario = q.horario_propuesto ? `, con la visita el ${textoFechaHora(leerFechaHora(q.horario_propuesto))}` : '';
    if (!await confirmarAccion(conConfirmacion
      ? `Le pediremos a ${tecnico} que confirme que sigue disponible con su cotización de ${dinero(q.price)}. Cuando confirme, el trabajo quedará asignado. ¿Continuar?`
      : `¿Confirmas que deseas ACEPTAR la cotización de ${dinero(q.price)} de ${tecnico}${horario}? El trabajo le será asignado de inmediato.`)) return;
    try {
      const res = await api.post(`${API}/network-quotes/${q.id}/accept`, {}, { headers: encabezados() });
      if (res.data?.success && res.data.requiere_confirmacion) {
        mostrarAviso(res.data.message);
        refrescar();
        return;
      }
      if (res.data?.success) {
        refrescar();
        // Ya hay técnico asignado: momento de pedir el QR o código de acceso (se agrega desde el trabajo)
        const r = await Swal.fire({
          icon: 'success',
          title: '¡Cotización aceptada!',
          html: `${String(res.data.message || '').replace(/</g, '&lt;')}<br><br><strong>¿Tu propiedad tiene algún QR o código de acceso?</strong> `
            + 'Puedes agregarlo desde el trabajo.',
          showCancelButton: true,
          confirmButtonText: 'Ir al trabajo',
          cancelButtonText: 'No tiene',
          confirmButtonColor: '#f26522',
          cancelButtonColor: '#64748b',
        });
        if (r.isConfirmed) irA(`/red-autonomos?trabajo=${conv.jobId}`);
        else if (r.dismiss === Swal.DismissReason.cancel) marcarSinAcceso(conv.jobId);
      }
    } catch (err) {
      mostrarAviso(err?.response?.data?.message || 'Hubo un error al aceptar la cotización. Intenta de nuevo.');
    }
  };

  const rechazar = async (conv) => {
    const r = await Swal.fire({
      title: 'Rechazar cotización',
      text: '¿Por qué la rechazas? El técnico verá tu respuesta.',
      input: 'textarea',
      inputPlaceholder: 'Ej. El precio es muy alto, necesito que incluya material…',
      inputAttributes: { maxlength: '500' },
      showCancelButton: true,
      confirmButtonText: 'Rechazar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#64748b',
      reverseButtons: true,
      inputValidator: (v) => (String(v || '').trim().length < 3 ? 'Escribe el motivo del rechazo.' : undefined),
    });
    if (!r.isConfirmed) return;
    try {
      const res = await api.post(`${API}/network-quotes/${conv.quote.id}/reject`, { motivo: String(r.value).trim() }, { headers: encabezados() });
      if (res.data?.success) {
        mostrarAviso('Cotización rechazada. El técnico ha sido notificado para mejorar su oferta.');
        refrescar();
      }
    } catch {
      mostrarAviso('Hubo un error al rechazar la cotización.');
    }
  };

  if (!visible) return null;

  // ── Vistas ──
  // Sin resultados: si es por el filtro, se dice así (no que no haya conversaciones)
  const vacioCon = (texto) => (filtro === 'todos' ? texto : 'Nada en este filtro por ahora.');

  const renderPropiedades = () => (
    <Secciones
      items={propiedades}
      vacio={vacioCon('Todavía no tienes conversaciones. Cuando un técnico cotice o te escriba sobre una solicitud, aparecerá aquí.')}
      render={(p) => (
        <button key={p.id} type="button" className="chr-item" onClick={() => setNivel({ vista: 'trabajos', propiedadId: p.id })}>
          <span className="chr-ico"><Home size={18} /></span>
          <span className="chr-item-texto">
            <strong>{p.nombre}</strong>
            <small>{p.trabajos} {p.trabajos === 1 ? 'trabajo' : 'trabajos'} con conversación</small>
            {p.teTocan > 0 && (
              <span className="chr-etapa t-accion"><i />{p.teTocan === 1 ? '1 trabajo te necesita' : `${p.teTocan} trabajos te necesitan`}</span>
            )}
          </span>
          <Punto n={nuevosDe(p.convs)} />
          <ChevronRight size={16} className="chr-flecha" />
        </button>
      )}
    />
  );

  const renderTrabajos = () => {
    if (rol === 'cliente') {
      return (
        <Secciones
          items={trabajosCliente}
          vacio={vacioCon('Aún no hay técnicos conversando en tus solicitudes.')}
          render={(t) => (
            <button key={t.jobId} type="button" className="chr-item" onClick={() => abrirTrabajo(t)}>
              <span className="chr-ico"><Wrench size={17} /></span>
              <span className="chr-item-texto">
                <strong>{t.titulo}</strong>
                <small>{t.asignadoA || `${t.convs.length} ${t.convs.length === 1 ? 'técnico' : 'técnicos'}`}</small>
                <Etapa conv={t.principal} />
              </span>
              <span className="chr-item-lado">
                <small>{horaCorta(t.ultima)}</small>
                <Punto n={nuevosDe(t.convs)} />
              </span>
            </button>
          )}
        />
      );
    }
    return (
      <Secciones
        items={convsFiltradas}
        vacio={vacioCon('Aún no tienes conversaciones. Cuando cotices o escribas en un trabajo del Mapa, aparecerá aquí.')}
        render={(c) => renderConvItem(c, true)}
      />
    );
  };

  const renderConvItem = (c, conTitulo) => (
    <button key={c.id} type="button" className="chr-item" onClick={() => abrirChat(c)}>
      <span className="chr-avatar">{inicial(conTitulo ? c.titulo : c.contraparte)}</span>
      <span className="chr-item-texto">
        <strong>{conTitulo ? c.titulo : c.contraparte}</strong>
        <small>{conTitulo ? c.contraparte : (c.precio > 0 ? dinero(c.precio) : 'Sin precio todavía')}</small>
        <Etapa conv={c} />
        <small className="chr-preview">{vistaPrevia(c, user, rol)}</small>
      </span>
      <span className="chr-item-lado">
        <small>{horaCorta(c.fechaUltima)}</small>
        {tieneNuevos(c, user, rol, vistos) && <span className="chr-punto" />}
      </span>
    </button>
  );

  const renderTecnicos = () => (
    <Secciones
      items={convsFiltradas.filter((c) => String(c.jobId) === String(nivel.jobId))}
      vacio={vacioCon(enTrabajo
        ? 'Aún no hay técnicos conversando en este trabajo. Cuando un técnico cotice o te escriba, aparecerá aquí.'
        : 'Sin técnicos en este trabajo.')}
      render={(c) => renderConvItem(c, false)}
    />
  );

  // Chips de filtro (en las listas): cuántos trabajos hay en cada uno
  const renderFiltros = () => (
    <div className="chr-filtros" ref={filtrosRef} role="tablist" aria-label="Filtrar conversaciones">
      {FILTROS.map((f) => (
        <button
          key={f.id}
          type="button"
          role="tab"
          aria-selected={filtro === f.id}
          className={`chr-filtro ${filtro === f.id ? 'activo' : ''} ${f.id === 'tetoca' && conteoFiltros.tetoca > 0 ? 'urgente' : ''}`}
          onClick={() => setFiltro(f.id)}
        >
          {f.texto}
          {f.id !== 'terminados' && <span>{conteoFiltros[f.id]}</span>}
        </button>
      ))}
    </div>
  );

  const titulos = () => {
    if (nivel.vista === 'propiedades') return ['Chats de la Red', 'Elige una propiedad'];
    if (nivel.vista === 'trabajos') {
      if (rol === 'cliente') return [convsVista.find((c) => c.propiedadId === nivel.propiedadId)?.propiedadNombre || 'Chats de la Red', 'Tus trabajos'];
      return ['Chats de la Red', 'Tus trabajos'];
    }
    if (nivel.vista === 'tecnicos') return [convsVista.find((c) => String(c.jobId) === String(nivel.jobId))?.titulo || 'Chats del trabajo', 'Técnicos que cotizaron'];
    if (convAbierta) return [convAbierta.contraparte, convAbierta.titulo];
    return ['Chats de la Red', ''];
  };
  const [titulo, subtitulo] = titulos();

  return (
    <>
      {!abierto && arrastre.oculto && (
        <PestanaFlotante
          arrastre={arrastre}
          icono={<MessageCircle />}
          aviso={totalNuevos}
          etiqueta="el chat"
          clase={enTrabajo ? 'en-trabajo' : ''}
        />
      )}

      {!abierto && !arrastre.oculto && (
        <button
          type="button"
          ref={arrastre.ref}
          className={`chr-boton ${arrastre.moviendo ? 'is-moviendo' : ''} ${enTrabajo ? 'en-trabajo' : ''}`}
          style={arrastre.style}
          onPointerDown={arrastre.onPointerDown}
          onClickCapture={arrastre.onClickCapture}
          onClick={abrir}
          aria-label={totalNuevos ? `Chats: ${totalNuevos} con mensajes nuevos` : 'Chats de la Red'}
          title={enTrabajo ? 'Chats de este trabajo' : 'Chats de la Red'}
        >
          <MessageCircle size={22} strokeWidth={2.3} />
          {totalNuevos > 0 && <span className="chr-boton-badge">{totalNuevos > 9 ? '9+' : totalNuevos}</span>}
          <FlechaOcultar arrastre={arrastre} etiqueta="el chat" />
        </button>
      )}

      {abierto && (
        <div className={`chr-panel ${enTrabajo ? 'en-trabajo' : ''}`} role="dialog" aria-label={enTrabajo ? 'Chats de este trabajo' : 'Chats de la Red'}>
          <div className="chr-encabezado">
            {puedeRegresar ? (
              <button type="button" className="chr-icono-btn" onClick={regresar} aria-label="Regresar" title="Regresar"><ChevronLeft size={19} /></button>
            ) : (
              <span className="chr-ico is-naranja"><MessageCircle size={18} /></span>
            )}
            <div className="chr-titulos">
              <span className="chr-titulo">{titulo}</span>
              {subtitulo && <span className="chr-subtitulo">{subtitulo}</span>}
            </div>
            <button type="button" className="chr-icono-btn" onClick={() => setAbierto(false)} aria-label="Cerrar" title="Cerrar"><X size={18} /></button>
          </div>

          {nivel.vista === 'chat' && convAbierta ? (
            <Conversacion
              conv={convAbierta}
              user={user}
              rol={rol}
              finRef={finRef}
              texto={texto}
              setTexto={setTexto}
              enviando={enviando}
              onEnviar={enviar}
              cotizando={cotizando}
              setCotizando={setCotizando}
              onCotizado={refrescar}
              onAceptar={aceptar}
              onRechazar={rechazar}
              irA={irA}
            />
          ) : (
            <>
            {cargado && convsVista.length > 0 && !enTrabajo && renderFiltros()}
            <div className="chr-lista">
              {!cargado ? <p className="chr-vacio">Cargando conversaciones…</p> : (
                nivel.vista === 'propiedades' ? renderPropiedades()
                  : nivel.vista === 'tecnicos' ? renderTecnicos()
                    : renderTrabajos()
              )}
            </div>
            </>
          )}
        </div>
      )}
    </>
  );
};

// ── Conversación: avances, mensajes, botones y caja de texto ──
const Conversacion = ({ conv, user, rol, finRef, texto, setTexto, enviando, onEnviar, cotizando, setCotizando, onCotizado, onAceptar, onRechazar, irA }) => {
  const items = useMemo(() => lineaDeTiempo(conv, user, rol), [conv, user, rol]);
  const paso = pasoActual(conv);
  const cancelada = conv.estado === 'cancelada';
  const accionesRef = useScrollHorizontal();

  const acciones = [];
  if (rol === 'tecnico') {
    if (['abierta', 'cotizada', 'rechazada', 'vencida', 'retirada'].includes(conv.estado)) {
      acciones.push({ id: 'cotizar', principal: true, Icono: DollarSign, texto: conv.precio > 0 && conv.estado !== 'retirada' ? 'Actualizar cotización' : 'Cotizar', fn: () => setCotizando(true) });
      acciones.push({ id: 'mapa', Icono: MapaIcono, texto: 'Ver en mapa', fn: () => irA('/mercado-trabajos', { view: 'mercado', abrirTrabajoId: conv.jobId }) });
    } else if (['aceptada', 'terminada'].includes(conv.estado)) {
      acciones.push({ id: 'ir', principal: true, Icono: ArrowUpRight, texto: 'Ir al trabajo', fn: () => irA('/mercado-trabajos', { trabajoId: conv.jobId }) });
    }
  } else {
    if (conv.estado === 'cotizada' && cotizacionAceptable(conv.quote)) {
      acciones.push({ id: 'aceptar', principal: true, Icono: Check, texto: `Aceptar ${dinero(conv.precio)}`, fn: () => onAceptar(conv) });
      acciones.push({ id: 'rechazar', peligro: true, Icono: XCircle, texto: 'Rechazar', fn: () => onRechazar(conv) });
    }
    acciones.push({
      id: 'ir',
      principal: acciones.length === 0 && conv.aceptada,
      Icono: ArrowUpRight,
      texto: conv.aceptada ? 'Ir al trabajo' : 'Ver publicación',
      fn: () => irA(`/red-autonomos?trabajo=${conv.jobId}`),
    });
  }

  return (
    <div className="chr-conv">
      {paso >= 0 && !cancelada && (
        <div className="chr-progreso" aria-label={`Avance: ${PASOS[paso]}`}>
          {PASOS.map((p, i) => (
            <div key={p} className={`chr-paso ${i < paso ? 'hecho' : ''} ${i === paso ? 'actual' : ''}`}>
              <span className="chr-paso-punto">{i < paso ? <Check size={10} strokeWidth={3.4} /> : null}</span>
              <span className="chr-paso-txt">{p}</span>
            </div>
          ))}
        </div>
      )}
      {conv.estado === 'otro' ? (
        <div className="chr-aviso">{rol === 'cliente' ? 'Este trabajo se asignó a otro técnico.' : 'El cliente eligió otra cotización.'}</div>
      ) : conv.etapa && ['accion', 'espera', 'alerta'].includes(conv.etapa.tono) && (
        <div className={`chr-etapa-aviso t-${conv.etapa.tono}`}>
          <strong>{conv.etapa.tono === 'espera' ? 'En espera' : 'Pendiente'}</strong> {conv.etapa.texto}
        </div>
      )}

      <div className="chr-mensajes">
        {items.length === 0 && (
          <div className="chr-vacio-chat">
            <MessageCircle size={24} />
            <span>Escribe a {conv.contraparte} para acordar precio, horario o dudas del servicio.</span>
          </div>
        )}
        {items.map((it, i) => {
          if (it.tipo === 'avance') {
            const Icono = ICONOS_AVANCE[it.icono] || AlertCircle;
            return (
              <div key={`a${i}`} className={`chr-avance ${it.clase}`}>
                <Icono size={13} />
                <span>
                  {it.texto}
                  {it.nota && <em> · “{it.nota}”</em>}
                </span>
                <small>{horaCorta(it.at)}</small>
              </div>
            );
          }
          const mio = esMio(it.msg, user, rol);
          return (
            <div key={`m${i}`} className={`chr-msg ${mio ? 'mio' : 'suyo'}`}>
              <div className="chr-burbuja">{it.msg.message}</div>
              <span className="chr-msg-hora">{horaCorta(it.at)}</span>
            </div>
          );
        })}
        <div ref={finRef} />
      </div>

      {acciones.length > 0 && !cotizando && (
        <div className="chr-acciones" ref={accionesRef}>
          {acciones.map(({ id, Icono, texto: t, fn, principal, peligro }) => (
            <button key={id} type="button" className={`chr-accion ${principal ? 'principal' : ''} ${peligro ? 'peligro' : ''}`} onClick={fn}>
              <Icono size={14} strokeWidth={2.4} /> {t}
            </button>
          ))}
        </div>
      )}

      {cotizando ? (
        <FormularioCotizar conv={conv} onCerrar={() => setCotizando(false)} onListo={() => { setCotizando(false); onCotizado(); }} />
      ) : (
        <form className="chr-entrada" onSubmit={onEnviar}>
          <EntradaMensaje
            className="chr-caja"
            placeholder={`Mensaje para ${conv.contraparte}…`}
            value={texto}
            onChange={setTexto}
            disabled={enviando}
          />
          <button type="submit" className="chr-enviar" onMouseDown={(e) => e.preventDefault()} disabled={enviando || !texto.trim()} aria-label="Enviar">
            <Send size={16} />
          </button>
        </form>
      )}
    </div>
  );
};

// ── Técnico: cotizar desde el chat (mismo envío y reglas que el Mapa) ──
const FormularioCotizar = ({ conv, onCerrar, onListo }) => {
  const job = conv.job;
  const q = job.myQuote;
  const [precio, setPrecio] = useState(q && Number(q.price) > 0 && !q.retirada_at ? String(q.price) : '');
  const [mensaje, setMensaje] = useState(q ? limpiarPropuesta(q.message) : '');
  const [horario, setHorario] = useState(job.flujo_horario ? horarioInicialCotizacion(job) : '');
  const [enviando, setEnviando] = useState(false);

  const usados = Number(q?.cambios_horario) || 0;
  const cuenta = job.flujo_horario && horarioCuentaCambio(job, horario);
  const sinCambios = usados >= MAX_CAMBIOS_HORARIO;
  const delCliente = job.flujo_horario ? textoHorarioCliente(job) : '';

  const enviar = async (e) => {
    e.preventDefault();
    const datos = { precio, mensaje, horario };
    const faltante = validarCotizacion(job, datos);
    if (faltante) { mostrarAviso(faltante); return; }
    setEnviando(true);
    try {
      const data = await enviarCotizacionRed(job, datos);
      if (data?.success) {
        mostrarAviso(data.message || 'Cotización enviada.', 'success');
        onListo();
      }
    } catch (err) {
      mostrarAviso(err?.response?.data?.message || 'Hubo un error al enviar tu cotización. Intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form className="chr-cotizar" onSubmit={enviar}>
      <div className="chr-cotizar-head">
        <strong><DollarSign size={15} /> {Number(q?.price) > 0 && !q?.retirada_at ? 'Actualizar cotización' : 'Enviar cotización'}</strong>
        <button type="button" className="chr-icono-btn is-chico" onClick={onCerrar} aria-label="Cancelar"><X size={15} /></button>
      </div>
      {q?.status === 'rejected' && !q.retirada_at && (
        <div className="chr-aviso alerta">
          Tu oferta de {dinero(q.price)} fue rechazada{q.motivo_rechazo ? `: “${q.motivo_rechazo}”` : '.'}
        </div>
      )}
      <label className="chr-label" htmlFor="chr-precio">Precio del servicio</label>
      <div className="chr-precio">
        <span>$</span>
        <input id="chr-precio" type="text" inputMode="decimal" autoComplete="off" placeholder="0.00" value={precio} onChange={(e) => setPrecio(limpiarPrecio(e.target.value))} autoFocus />
        <span>MXN</span>
      </div>
      {job.flujo_horario && (
        <>
          <label className="chr-label" htmlFor="chr-horario">Horario de la visita</label>
          <CampoFechaHora
            id="chr-horario"
            type="datetime-local"
            className="chr-campo"
            value={horario}
            onChange={(e) => setHorario(e.target.value)}
            min={aCampo(new Date(Date.now() + 15 * 60000))}
            required
          />
          <div className={`chr-ayuda ${cuenta && sinCambios ? 'error' : ''}`}>
            {delCliente && <span>El cliente lo pidió: <strong>{delCliente}</strong></span>}
            <span>
              {cuenta
                ? (sinCambios
                  ? `Ya usaste tus ${MAX_CAMBIOS_HORARIO} cambios de horario: envía el del cliente o el último que propusiste.`
                  : `Este horario es distinto al del cliente: usarás 1 de tus ${MAX_CAMBIOS_HORARIO - usados} cambios restantes.`)
                : `Cambios de horario usados: ${usados} de ${MAX_CAMBIOS_HORARIO}.`}
            </span>
          </div>
        </>
      )}
      <label className="chr-label" htmlFor="chr-mensaje">Mensaje para el cliente <span>(opcional)</span></label>
      <textarea id="chr-mensaje" className="chr-campo" rows={2} value={mensaje} onChange={(e) => setMensaje(e.target.value)} placeholder="Qué incluye tu precio, materiales, garantía…" />
      <button type="submit" className="chr-accion principal is-ancho" disabled={enviando}>
        <Send size={14} /> {enviando ? 'Enviando…' : (Number(q?.price) > 0 && !q?.retirada_at ? 'Actualizar oferta' : 'Enviar cotización')}
      </button>
    </form>
  );
};

export default ChatRedFlotante;
