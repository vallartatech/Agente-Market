import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleMap, useJsApiLoader, Marker, Circle, InfoWindow } from '@react-google-maps/api';
import { GOOGLE_MAPS_LOADER } from "../../../components/Shared/googleMapsConfig";
import Header from '../../../components/Shared/Header';
import { useAuth } from '../../../context/AuthContext';
import api, { API_URL, getToken } from '../../../api';
import { esMensajeCotizacionActualizada, versionesDesdeChat } from '../Shared/versionesCotizacionChat';
import { armarTrabajoMercado, esPublicacionDelUsuario } from '../Cliente/trabajoMercado';
import { useLocation, useNavigate } from 'react-router-dom';
import ModalServicioAutonomo from './ModalServicioAutonomo';
import DetallePublicacionRed, { getJobScheduleStatus } from '../Cliente/DetallePublicacionRed';
import '../../../styles/AgenteMarket/Admin/VistaRedAutonomo.css';
import '../../../styles/AgenteMarket/Tecnico/MercadoTrabajos.css';
import { Plus, MapPin, Clock, User, Calendar, List, Map as MapIcon, MessageCircle, Trash2, ChevronLeft, ChevronRight, Sun, Moon, Globe, Maximize, Minimize, Search, SlidersHorizontal, ChevronDown, ChevronUp, Zap, Wrench, X, SearchX, BadgeCheck, RefreshCw, BellRing, ArrowLeft, MoreHorizontal, CheckCircle2 } from 'lucide-react';
import { DARK_MAP_STYLES, getCategoryIcon, ICONOS_CATEGORIA, descripcionTarjeta, fechaDeseada, esUrgenteHoy } from '../Tecnico/MercadoTrabajos';
import { mostrarAviso, confirmarAccion } from '../../../utils/dialogos';

import AvisoCancelacionTecnico from '../Cliente/AvisoCancelacionTecnico';
import AvisoCalificarTecnico from '../Cliente/AvisoCalificarTecnico';
import AvisoCambioHorario from '../Cliente/AvisoCambioHorario';
import { usaSelectorRed } from '../../../utils/entorno';
import { useTecnicosEnCamino, MarcadorTecnicoEnCamino, TarjetasTecnicosEnCamino, destinoDe } from '../Cliente/TecnicosEnCamino';

const mapContainerStyle = {
  width: '100%',
  height: '100%',
};

const defaultCenter = { lat: 21.0181, lng: -89.6242 }; // Mérida, Yucatán

// Los mensajes automáticos traen emojis (✅...); en la tarjeta se muestran sin ellos
const sinEmojis = (texto) => String(texto || '').replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').replace(/\s{2,}/g, ' ').trim();


// Recotizaciones: el técnico actualizó su oferta (deja en el chat "Actualicé mi cotización: de $X a $Y").
// Solo cuentan las ofertas que siguen por revisar en publicaciones sin técnico asignado.
const CLAVE_RECOTIZACIONES_VISTAS = 'agente_recotizaciones_vistas';
const recotizacionesDe = (jobs) => jobs.flatMap(job => {
  if (job.is_accepted || job.terminado) return [];
  return (job.cotizaciones_list || []).map(q => {
    if (q.is_assigned || q.status === 'accepted' || q.status === 'rejected' || q.retirada_at) return null;
    const msg = [...(q.chat_history || [])].reverse()
      .find(m => esMensajeCotizacionActualizada(m) && m.sender_role !== 'Cliente' && m.sender_role !== 'Usuario');
    if (!msg) return null;
    const version = versionesDesdeChat([msg])[0];
    return {
      clave: `${q.id}-${msg.created_at || ''}`,
      job,
      tecnico: q.technicianName || 'Un técnico',
      precioAnterior: version?.precio ?? null,
      precioNuevo: version?.precioNuevo ?? (Number(q.price) || null),
    };
  }).filter(Boolean);
});
// Pasos de la barra de avance de cada tarjeta
const PASOS_TRABAJO = ['Publicado', 'Ofertas', 'Asignado', 'Listo'];
// "hace 4 días", "hace 3 h", "hace un momento"
const haceCuanto = (fecha) => {
  const ms = Date.now() - new Date(fecha).getTime();
  if (!Number.isFinite(ms)) return '';
  const min = Math.floor(ms / 60000);
  if (min < 1) return 'hace un momento';
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  if (d === 1) return 'hace 1 día';
  if (d < 30) return `hace ${d} días`;
  const m = Math.floor(d / 30);
  return m === 1 ? 'hace 1 mes' : `hace ${m} meses`;
};
const pesos = (n) => `$${Number(n || 0).toLocaleString('es-MX', { maximumFractionDigits: 2 })}`;

// Ofertas vigentes: técnicos que ya mandaron su cotización con precio (sin las rechazadas)
const ofertasDe = (job) => (job?.cotizaciones_list || [])
  .filter(q => q.status !== 'rejected' && (Number(q.price) > 0 || (q.allQuotes || []).some(x => Number(x.price) > 0 && x.status !== 'rejected')))
  .length;

const VistaRedAutonomo = () => {
  const { user } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [showQuotesModal, setShowQuotesModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [selectedJobForQuotes, setSelectedJobForQuotes] = useState(null);
  const [networkJobs, setNetworkJobs] = useState([]);
  // Recotizaciones ya vistas en el mapa (null = todavía no se registran las que ya existían)
  const [recotizacionesVistas, setRecotizacionesVistas] = useState(() => {
    try { const raw = localStorage.getItem(CLAVE_RECOTIZACIONES_VISTAS); return raw ? JSON.parse(raw) : null; } catch { return null; }
  });
  const marcarRecotizacionVista = (clave) => {
    setRecotizacionesVistas(prev => {
      const nuevo = { ...(prev || {}), [clave]: true };
      try { localStorage.setItem(CLAVE_RECOTIZACIONES_VISTAS, JSON.stringify(nuevo)); } catch { /* sin almacenamiento */ }
      return nuevo;
    });
  };
  // En celular la lista empieza abierta debajo del mapa (como Mapa en vivo); la barrita la oculta
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(true);
  // Abierta tiene dos niveles en celular: a la mitad (normal) y hasta arriba (hojaCompleta)
  const [hojaCompleta, setHojaCompleta] = useState(false);
  useEffect(() => { if (!mobileDrawerOpen) setHojaCompleta(false); }, [mobileDrawerOpen]);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Buscador y menú de filtro de la tarjeta lateral (mismo diseño que Mapa en vivo)
  const [busqueda, setBusqueda] = useState('');
  // Filtro del resumen de arriba: null (todos) | 'publicado' | 'ofertas' | 'asignado' | 'listo'
  const [filtroResumen, setFiltroResumen] = useState(null);
  const alternarFiltro = (f) => setFiltroResumen(actual => (actual === f ? null : f));
  // Filtro por fecha y hora: de publicación o de la visita
  const [campoFecha, setCampoFecha] = useState('publicacion'); // 'publicacion' | 'visita'
  const [filtroFecha, setFiltroFecha] = useState('');
  const [horaDesde, setHoraDesde] = useState('');
  const [horaHasta, setHoraHasta] = useState('');
  const filtroFechaActivo = Boolean(filtroFecha || horaDesde || horaHasta);
  const limpiarFiltroFecha = () => { setFiltroFecha(''); setHoraDesde(''); setHoraHasta(''); };
  const [filtroAbierto, setFiltroAbierto] = useState(false);
  const filtroRef = useRef(null);
  // El buscador se abre con la lupa del encabezado
  const [buscadorAbierto, setBuscadorAbierto] = useState(false);
  // Menú "⋯" de una tarjeta (id del trabajo abierto)
  const [menuTrabajo, setMenuTrabajo] = useState(null);
  useEffect(() => {
    if (menuTrabajo == null) return undefined;
    const cerrar = (e) => { if (!e.target.closest?.('.mtj-menu')) setMenuTrabajo(null); };
    const conTecla = (e) => { if (e.key === 'Escape') setMenuTrabajo(null); };
    document.addEventListener('pointerdown', cerrar);
    document.addEventListener('keydown', conTecla);
    return () => {
      document.removeEventListener('pointerdown', cerrar);
      document.removeEventListener('keydown', conTecla);
    };
  }, [menuTrabajo]);
  useEffect(() => {
    if (!filtroAbierto) return;
    const cerrar = (e) => { if (!filtroRef.current?.contains(e.target)) setFiltroAbierto(false); };
    const conTecla = (e) => { if (e.key === 'Escape') setFiltroAbierto(false); };
    document.addEventListener('pointerdown', cerrar);
    document.addEventListener('keydown', conTecla);
    return () => {
      document.removeEventListener('pointerdown', cerrar);
      document.removeEventListener('keydown', conTecla);
    };
  }, [filtroAbierto]);
  const [mapTheme, setMapTheme] = useState(() => localStorage.getItem('agente_map_theme') || 'dark');

  const alternarTemaMapa = () => {
    const next = mapTheme === 'dark' ? 'light' : 'dark';
    setMapTheme(next);
    localStorage.setItem('agente_map_theme', next);
  };

  // Pantalla completa propia del mapa (botón de vidrio, igual que Mapa en vivo).
  // Se oculta donde el navegador no la permite, p. ej. Safari de iPhone.
  const mapaSeccionRef = useRef(null);
  const [enPantallaCompleta, setEnPantallaCompleta] = useState(false);
  const puedePantallaCompleta = Boolean(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  useEffect(() => {
    const cambio = () => setEnPantallaCompleta(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    document.addEventListener('fullscreenchange', cambio);
    document.addEventListener('webkitfullscreenchange', cambio);
    return () => {
      document.removeEventListener('fullscreenchange', cambio);
      document.removeEventListener('webkitfullscreenchange', cambio);
    };
  }, []);
  const salirPantallaCompleta = () => {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
    }
  };
  const alternarPantallaCompleta = () => {
    const el = mapaSeccionRef.current;
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      salirPantallaCompleta();
    } else if (el) {
      (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el);
    }
  };

  // Gesto táctil para subir y bajar el cajón inferior en móvil
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDraggingSheet, setIsDraggingSheet] = useState(false);
  const pointerStartYRef = useRef(null);
  const currentDragYRef = useRef(0);
  const isDraggingSheetRef = useRef(false);
  const didDragRef = useRef(false);

  const handleSheetPointerDown = (e) => {
    if (window.innerWidth > 992) return;
    if (e.target.closest('button, input, select, textarea, a')) return;
    e.preventDefault();

    pointerStartYRef.current = e.clientY;
    currentDragYRef.current = 0;
    didDragRef.current = false;
    isDraggingSheetRef.current = true;
    setIsDraggingSheet(true);

    if (e.currentTarget?.setPointerCapture) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch (err) {}
    }
  };

  const handleSheetPointerMove = (e) => {
    if (!isDraggingSheetRef.current || pointerStartYRef.current === null) return;
    const deltaY = e.clientY - pointerStartYRef.current;
    currentDragYRef.current = deltaY;

    if (Math.abs(deltaY) > 6) {
      didDragRef.current = true;
    }

    if (mobileDrawerOpen) {
      // Abierto: al arrastrar hacia abajo (deltaY > 0) se va cerrando
      if (deltaY > 0) {
        setDragOffsetY(deltaY);
      } else {
        setDragOffsetY(deltaY * 0.2); // ligera resistencia hacia arriba
      }
    } else {
      // Plegado: al arrastrar hacia arriba (deltaY < 0) se va abriendo
      if (deltaY < 0) {
        setDragOffsetY(deltaY);
      } else {
        setDragOffsetY(deltaY * 0.2);
      }
    }
  };

  const handleSheetPointerUp = (e) => {
    if (!isDraggingSheetRef.current) return;
    const deltaY = currentDragYRef.current;

    if (!didDragRef.current) {
      // Toque simple (sin arrastre): plegada → mitad, mitad → plegada, arriba → mitad
      if (hojaCompleta) setHojaCompleta(false);
      else setMobileDrawerOpen(prev => !prev);
    } else if (mobileDrawerOpen && hojaCompleta) {
      // Hasta arriba: bajar regresa a la mitad (un jalón largo la pliega)
      if (deltaY > 220) setMobileDrawerOpen(false);
      else if (deltaY > 45) setHojaCompleta(false);
    } else if (mobileDrawerOpen) {
      // A la mitad: hacia arriba sube al segundo nivel; hacia abajo se pliega
      if (deltaY < -40) setHojaCompleta(true);
      else if (deltaY > 45) setMobileDrawerOpen(false);
    } else {
      // Si se arrastró hacia arriba más de 40px, abrir
      if (deltaY < -40) {
        setMobileDrawerOpen(true);
      }
    }

    if (e.currentTarget?.releasePointerCapture) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch (err) {}
    }

    isDraggingSheetRef.current = false;
    pointerStartYRef.current = null;
    currentDragYRef.current = 0;
    setIsDraggingSheet(false);
    setDragOffsetY(0);
    setTimeout(() => {
      didDragRef.current = false;
    }, 120);
  };


  const fetchJobs = async () => {
    try {
      const token = getToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      // con_terminados: los trabajos terminados siguen en "Aceptados" (reporte por confirmar, cotización final)
      const res = await api.get(`${API_URL}/mercado-trabajos?only_mine=1&con_terminados=1`, { headers });
      
      if (res.data.success) {
        // Solo las publicaciones del usuario, armadas igual que en el detalle del Tablero (trabajoMercado.js)
        const rawFiltered = res.data.data.filter(order => esPublicacionDelUsuario(order, user));
        const jobs = rawFiltered.map(order => armarTrabajoMercado(order, user));

        setNetworkJobs(jobs);
        // Primera vez en este dispositivo: las recotizaciones que ya existían cuentan como vistas
        setRecotizacionesVistas(prev => {
          if (prev) return prev;
          const semilla = Object.fromEntries(recotizacionesDe(jobs).map(r => [r.clave, true]));
          try { localStorage.setItem(CLAVE_RECOTIZACIONES_VISTAS, JSON.stringify(semilla)); } catch { /* sin almacenamiento */ }
          return semilla;
        });

        // El detalle abierto recibe el trabajo actualizado
        setSelectedJobForQuotes(prevSel => (prevSel ? (jobs.find(j => j.id === prevSel.id) || prevSel) : prevSel));
      }
    } catch (e) {
      console.error("Error fetching network jobs", e);
    }
  };

  useEffect(() => {
    fetchJobs();
    const interval = setInterval(fetchJobs, 5000);
    return () => clearInterval(interval);
  }, [user]);

  const handleDeleteJob = async (jobId) => {
    if (!await confirmarAccion("¿Estás seguro de que deseas eliminar y cancelar esta publicación del Mercado? Ya no será visible para los técnicos ni recibirá más cotizaciones.")) {
      return;
    }

    try {
      const token = getToken();
      const res = await api.delete(`${API_URL}/mercado-trabajos/${jobId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data?.success) {
        mostrarAviso('Publicación eliminada y cancelada con éxito.', 'success');
        setShowQuotesModal(false);
        setSelectedJob(null);
        fetchJobs();
      } else {
        mostrarAviso(res.data?.message || "Hubo un error al eliminar.");
      }
    } catch (e) {
      console.error("Error al eliminar publicación:", e);
      mostrarAviso("Hubo un error al eliminar la publicación del Mercado.");
    }
  };

  const { isLoaded } = useJsApiLoader(GOOGLE_MAPS_LOADER);

  const openQuotesModal = (job) => {
    // El modal vive fuera del mapa: en pantalla completa no se vería
    salirPantallaCompleta();
    setSelectedJobForQuotes(job);
    setShowQuotesModal(true);
  };

  // Técnicos que van en camino a mis trabajos: pin en vivo y tarjeta arriba del mapa
  const tecnicosEnCamino = useTecnicosEnCamino(true);
  const mapaRef = useRef(null);
  const [mapaListo, setMapaListo] = useState(false);
  const encuadradosRef = useRef(new Set());
  // En escritorio la tarjeta lateral flota encima del mapa (16 de margen + 380 de ancho):
  // al acomodar el mapa, los marcadores quedan a su derecha y no debajo de ella
  const margenMapa = useCallback(() => {
    const tarjetaVisible = window.matchMedia('(min-width: 901px)').matches && !isSidebarCollapsed;
    return { top: 80, right: 70, bottom: 80, left: tarjetaVisible ? 396 + 50 : 60 };
  }, [isSidebarCollapsed]);
  // Cuando aparece un técnico en camino, el mapa se acomoda para verlo junto con la propiedad (una vez)
  useEffect(() => {
    const mapa = mapaRef.current;
    const g = window.google?.maps;
    if (!mapa || !g) return;
    const nuevo = tecnicosEnCamino.find(t => !encuadradosRef.current.has(t.work_order_id));
    if (!nuevo) return;
    encuadradosRef.current.add(nuevo.work_order_id);
    const trabajo = networkJobs.find(j => Number(j.id) === Number(nuevo.work_order_id));
    const destino = destinoDe(nuevo, trabajo);
    if (destino) {
      const limites = new g.LatLngBounds();
      limites.extend(nuevo.ubicacion);
      limites.extend(destino);
      mapa.fitBounds(limites, margenMapa());
    } else {
      mapa.panTo(nuevo.ubicacion);
    }
  }, [tecnicosEnCamino, networkJobs]); // eslint-disable-line react-hooks/exhaustive-deps

  const abrirTrabajoEnCamino = (item, trabajo) => {
    if (trabajo) openQuotesModal(trabajo);
    else if (item.property_id) navigate(`/detalle-propiedad/${item.property_id}`);
  };

  // Desde una notificación (/red-autonomos?trabajo=ID): abrir ese trabajo en cuanto carguen
  // (también si el cliente ya estaba en esta pantalla y toca la notificación desde la campana)
  const location = useLocation();
  const navigate = useNavigate();
  const trabajoDelEnlaceRef = useRef(null);
  const [enlacePendiente, setEnlacePendiente] = useState(0);
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('trabajo');
    if (!id) return;
    trabajoDelEnlaceRef.current = id;
    setEnlacePendiente(n => n + 1);
  }, [location.search]);
  useEffect(() => {
    const id = trabajoDelEnlaceRef.current;
    if (!id || !networkJobs.length) return;
    const job = networkJobs.find(j => String(j.id) === String(id));
    if (!job) return;
    trabajoDelEnlaceRef.current = null;
    navigate(location.pathname, { replace: true });
    openQuotesModal(job);
  }, [networkJobs, enlacePendiente]); // eslint-disable-line react-hooks/exhaustive-deps

  const closeQuotesModal = () => {
    setShowQuotesModal(false);
    setSelectedJobForQuotes(null);
  };

  const enRedJobs = networkJobs.filter(j => !j.is_accepted && !j.terminado);
  const aceptadosJobs = networkJobs.filter(j => j.is_accepted || j.terminado);
  const textoBusqueda = busqueda.trim().toLowerCase();
  const dosDigitos = (n) => String(n).padStart(2, '0');
  const coincideFechaHora = (j) => {
    if (!filtroFechaActivo) return true;
    const valor = campoFecha === 'visita' ? j.scheduled_at : j.created_at;
    if (!valor) return false;
    const d = new Date(valor);
    if (Number.isNaN(d.getTime())) return false;
    const dia = `${d.getFullYear()}-${dosDigitos(d.getMonth() + 1)}-${dosDigitos(d.getDate())}`;
    const hora = `${dosDigitos(d.getHours())}:${dosDigitos(d.getMinutes())}`;
    if (filtroFecha && dia !== filtroFecha) return false;
    if (horaDesde && hora < horaDesde) return false;
    if (horaHasta && hora > horaHasta) return false;
    return true;
  };
  const nombreCorto = String(user?.first_name || user?.name || '').trim().split(/\s+/)[0] || '';
  // Resumen por pasos (los mismos de la barra de cada tarjeta): cada trabajo cuenta en uno solo
  const asignadosJobs = aceptadosJobs.filter(j => !j.terminado);
  const listosJobs = aceptadosJobs.filter(j => j.terminado);
  const conOfertasJobs = enRedJobs.filter(j => ofertasDe(j) > 0);
  const publicadosJobs = enRedJobs.filter(j => ofertasDe(j) === 0);
  const PASOS_RESUMEN = [
    { id: 'publicado', label: 'Publicado', jobs: publicadosJobs, filtro: 'Esperando cotizaciones' },
    { id: 'ofertas', label: 'Ofertas', jobs: conOfertasJobs, filtro: 'Con cotizaciones por revisar', atencion: conOfertasJobs.length > 0 },
    { id: 'asignado', label: 'Asignado', jobs: asignadosJobs, filtro: 'Con técnico asignado' },
    { id: 'listo', label: 'Listo', jobs: listosJobs, filtro: 'Terminados' },
  ];
  const pasoFiltro = PASOS_RESUMEN.find(p => p.id === filtroResumen) || null;
  // Sin filtro: todos juntos, primero lo que tiene ofertas por revisar y al final lo terminado
  const baseLista = pasoFiltro ? pasoFiltro.jobs : [...conOfertasJobs, ...publicadosJobs, ...asignadosJobs, ...listosJobs];
  const displayedJobs = baseLista.filter(j =>
    (!textoBusqueda ||
      [j.titulo, j.zona, j.descripcion, j.assigned_tech_name].some(v => String(v || '').toLowerCase().includes(textoBusqueda)))
    && coincideFechaHora(j)
  );

  // Acomodar el mapa para ver todos los trabajos de la lista, a la derecha de la tarjeta.
  // Solo cuando cambia QUÉ trabajos se ven (pestaña, búsqueda, filtros) o se abre/oculta la tarjeta,
  // no en cada recarga de datos: así no le mueve el mapa al cliente mientras lo explora.
  const claveTrabajosMapa = displayedJobs.map(j => j.id).join(',');
  useEffect(() => {
    const mapa = mapaRef.current;
    const g = window.google?.maps;
    if (!mapaListo || !mapa || !g) return undefined;
    const margen = margenMapa();
    if (!displayedJobs.length) {
      // Sin trabajos: Mérida en la parte visible (corre el centro la mitad de lo que tapa la tarjeta)
      mapa.setCenter(defaultCenter);
      mapa.panBy(-(margen.left - margen.right) / 2, 0);
      return undefined;
    }
    const limites = new g.LatLngBounds();
    displayedJobs.forEach(j => limites.extend({ lat: j.lat, lng: j.lng }));
    mapa.fitBounds(limites, margen);
    // Con uno o pocos trabajos juntos, fitBounds acerca de más: tope de zoom 15
    const escucha = g.event.addListenerOnce(mapa, 'idle', () => {
      if (mapa.getZoom() > 15) mapa.setZoom(15);
    });
    return () => g.event.removeListener(escucha);
  }, [mapaListo, claveTrabajosMapa, margenMapa]); // eslint-disable-line react-hooks/exhaustive-deps

  const sidebarDragTransform = isDraggingSheet
    ? mobileDrawerOpen
      ? `translateY(${Math.max(0, dragOffsetY)}px)`
      : `translateY(calc(100% - 68px + ${Math.min(0, dragOffsetY)}px))`
    : undefined;

  return (
    <div className="mercado-container red-mapa-vivo">
      <Header title="Mercado / Mis Publicaciones" />
      
      <div className="mercado-content">
        {/* Floating Mobile Toggle Button (Tipo Uber) */}
        <button 
          className="mercado-mobile-toggle-btn"
          onClick={() => setMobileDrawerOpen(!mobileDrawerOpen)}
        >
          {mobileDrawerOpen ? (
            <><MapIcon size={16} /> Ver Mapa</>
          ) : (
            <><List size={16} /> Ver Lista ({displayedJobs.length})</>
          )}
        </button>

        {/* Backdrop para cerrar el cajón al tocar el mapa en móvil */}
        {mobileDrawerOpen && (
          <div 
            className="mercado-mobile-drawer-backdrop"
            onClick={() => setMobileDrawerOpen(false)}
          />
        )}

        {/* ─── Map Section ─── */}
        <div ref={mapaSeccionRef} className={`mercado-map-section ${mapTheme === 'dark' ? 'es-oscuro' : ''}`}>
          {isLoaded ? (
            <>
              <div className="mercado-map-top-bar">
                <div className="mercado-map-overlay-badge">
                  <span className="mercado-map-live-dot" />
                  {`${enRedJobs.length} en Mercado · ${aceptadosJobs.length} asignados`}
                </div>
              </div>

              {/* Cambiar entre mapa claro y oscuro (junto al botón de pantalla completa) */}
              <button
                type="button"
                className={`red-tema-btn ${mapTheme === 'dark' ? 'es-oscuro' : ''} ${puedePantallaCompleta ? '' : 'sin-pantalla'}`}
                onClick={alternarTemaMapa}
                title={mapTheme === 'dark' ? 'Mapa claro' : 'Mapa oscuro'}
                aria-label={mapTheme === 'dark' ? 'Cambiar a mapa claro' : 'Cambiar a mapa oscuro'}
              >
                {/* Los dos íconos siempre montados: uno sale girando y el otro entra (animación en CSS) */}
                <Moon size={18} className="red-tema-icono red-tema-luna" aria-hidden="true" />
                <Sun size={18} className="red-tema-icono red-tema-sol" aria-hidden="true" />
              </button>

              {puedePantallaCompleta && (
                <button
                  type="button"
                  className={`red-pantalla-btn ${mapTheme === 'dark' ? 'es-oscuro' : ''}`}
                  onClick={alternarPantallaCompleta}
                  title={enPantallaCompleta ? 'Salir de pantalla completa' : 'Pantalla completa'}
                  aria-label={enPantallaCompleta ? 'Salir de pantalla completa' : 'Ver mapa en pantalla completa'}
                >
                  {enPantallaCompleta ? <Minimize size={18} /> : <Maximize size={18} />}
                </button>
              )}

              <GoogleMap
                mapContainerStyle={mapContainerStyle}
                center={defaultCenter}
                zoom={13}
                onLoad={(mapa) => { mapaRef.current = mapa; setMapaListo(true); }}
                onUnmount={() => { mapaRef.current = null; setMapaListo(false); }}
                options={{
                  disableDefaultUI: false,
                  styles: mapTheme === 'dark' ? DARK_MAP_STYLES : [],
                  fullscreenControl: false, // se usa un botón propio de vidrio (.red-pantalla-btn)
                  mapTypeControl: false,
                  streetViewControl: false
                }}
              >
                {displayedJobs.filter(job => !tecnicosEnCamino.some(t => Number(t.work_order_id) === Number(job.id))).map(job => (
                  <React.Fragment key={job.id}>
                    <Circle
                      center={{ lat: job.lat, lng: job.lng }}
                      radius={550}
                      options={{
                        fillColor: job.is_accepted ? '#16a34a' : (job.hasNewTechMessage ? '#2563eb' : (ofertasDe(job) > 0 ? '#16a34a' : '#ff6600')),
                        fillOpacity: 0.16,
                        strokeColor: job.is_accepted ? '#15803d' : (job.hasNewTechMessage ? '#1d4ed8' : (ofertasDe(job) > 0 ? '#15803d' : '#ea580c')),
                        strokeWeight: 1.5,
                        clickable: true
                      }}
                      onClick={() => openQuotesModal(job)}
                    />
                    <Marker
                      position={{ lat: job.lat, lng: job.lng }}
                      onClick={() => openQuotesModal(job)}
                      title={job.is_accepted ? `Asignado: ${job.titulo}` : `Zona: ${job.zona}`}
                      icon={{
                        url: job.is_accepted
                          ? 'https://maps.google.com/mapfiles/ms/icons/green-dot.png'
                          : (job.hasNewTechMessage
                            ? 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png'
                            : (ofertasDe(job) > 0 
                              ? 'https://maps.google.com/mapfiles/ms/icons/green-dot.png'
                              : 'https://maps.google.com/mapfiles/ms/icons/orange-dot.png'))
                      }}
                    />
                  </React.Fragment>
                ))}

                {tecnicosEnCamino.map(item => (
                  <MarcadorTecnicoEnCamino
                    key={`camino-${item.work_order_id}`}
                    item={item}
                    destino={destinoDe(item, networkJobs.find(j => Number(j.id) === Number(item.work_order_id)))}
                  />
                ))}

                {selectedJob && (
                  <InfoWindow
                    position={{ lat: selectedJob.lat, lng: selectedJob.lng }}
                    onCloseClick={() => setSelectedJob(null)}
                  >
                    <div className="mercado-info-window">
                      <h4>{selectedJob.titulo}</h4>
                      <p style={{ margin: '4px 0', fontWeight: 'bold', color: selectedJob.is_accepted ? '#16a34a' : '#ff6600' }}>
                        {selectedJob.is_accepted ? <><BadgeCheck size={12} /> Asignado a técnico</> : selectedJob.estado}
                      </p>
                      <p style={{ color: '#ea580c', fontWeight: '700' }}><MapPin size={11} /> {selectedJob.zona}</p>
                      <p><Clock size={11} /> {selectedJob.fecha}</p>
                      <button 
                        className="mercado-btn-details"
                        onClick={() => openQuotesModal(selectedJob)}
                      >
                        {selectedJob.is_accepted ? 'Ver Detalle y Coordinación' : `Ver ${selectedJob.cotizaciones} ${selectedJob.cotizaciones === 1 ? 'Cotización' : 'Cotizaciones'}`}
                      </button>
                    </div>
                  </InfoWindow>
                )}
              </GoogleMap>

              {/* Técnico en camino: tarjeta arriba del mapa; al tocarla abre el detalle del trabajo */}
              <TarjetasTecnicosEnCamino
                lista={tecnicosEnCamino}
                trabajos={networkJobs}
                onAbrir={abrirTrabajoEnCamino}
                avisos={recotizacionesVistas
                  ? recotizacionesDe(networkJobs).filter(r => !recotizacionesVistas[r.clave]).slice(0, 2).map(r => (
                    <div
                      key={r.clave}
                      className="tec-camino-aviso recotizacion"
                      role="button"
                      tabIndex={0}
                      onClick={() => { marcarRecotizacionVista(r.clave); openQuotesModal(r.job); }}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { marcarRecotizacionVista(r.clave); openQuotesModal(r.job); } }}
                    >
                      <span className="tec-camino-aviso-icono"><RefreshCw size={16} strokeWidth={2.4} /></span>
                      <span className="tec-camino-aviso-txt">
                        <strong>{r.tecnico} te envió una nueva cotización</strong>
                        <small>
                          {r.precioAnterior != null && r.precioNuevo != null
                            ? `De ${pesos(r.precioAnterior)} a ${pesos(r.precioNuevo)} · ${r.job.titulo}`
                            : r.job.titulo}
                        </small>
                        <small className="tec-camino-aviso-accion">Toca para revisarla</small>
                      </span>
                      <button
                        type="button"
                        className="tec-camino-aviso-cerrar"
                        onClick={(e) => { e.stopPropagation(); marcarRecotizacionVista(r.clave); }}
                        aria-label="Ocultar aviso"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))
                  : []}
              />

              {/* Leyenda de colores de los marcadores */}
              <div className="red-map-legend">
                <span><i style={{ background: '#ff6600' }} /> Sin ofertas</span>
                <span><i style={{ background: '#16a34a' }} /> Con ofertas / Asignado</span>
                <span><i style={{ background: '#2563eb' }} /> Mensaje nuevo</span>
              </div>
            </>
          ) : (
            <div className="mercado-loading-map">Cargando Mapa...</div>
          )}
        </div>

        {/* PC: flecha pegada al borde derecho del panel. Abierto apunta a la izquierda (ocultar);
            oculto queda en la orilla y apunta a la derecha (mostrar). Va fuera del panel
            porque el panel se desplaza y la recortaría. */}
        <button
          type="button"
          className={`mtj-pestana-borde ${isSidebarCollapsed ? 'oculto' : ''}`}
          onClick={() => setIsSidebarCollapsed(v => !v)}
          title={isSidebarCollapsed ? 'Mostrar panel' : 'Ocultar panel'}
          aria-label={isSidebarCollapsed ? 'Mostrar panel' : 'Ocultar panel'}
          aria-expanded={!isSidebarCollapsed}
        >
          {isSidebarCollapsed ? <ChevronRight size={18} strokeWidth={2.6} /> : <ChevronLeft size={18} strokeWidth={2.6} />}
        </button>

        {/* ─── Sidebar (Tipo Uber) con soporte de arrastre táctil ─── */}
        <div 
          className={`mercado-sidebar mtj-panel ${mobileDrawerOpen ? 'mobile-open' : ''} ${mobileDrawerOpen && hojaCompleta ? 'hoja-completa' : ''} ${isSidebarCollapsed ? 'sidebar-collapsed' : ''} ${isDraggingSheet ? 'is-dragging' : ''}`}
          style={
            isDraggingSheet && sidebarDragTransform
              ? { '--sidebar-drag-transform': sidebarDragTransform }
              : undefined
          }
        >
          
          {/* Pestaña lateral con flecha para ocultar / mostrar (Edge Tab) */}
          <button
            type="button"
            className="mercado-sidebar-edge-tab"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            title={isSidebarCollapsed ? "Mostrar panel" : "Ocultar panel"}
            aria-label={isSidebarCollapsed ? "Mostrar panel" : "Ocultar panel"}
          >
            {isSidebarCollapsed ? (
              <ChevronRight size={22} color="#ffffff" strokeWidth={2.8} />
            ) : (
              <ChevronLeft size={22} color="#ffffff" strokeWidth={2.8} />
            )}
          </button>

          <div 
            className="mercado-sidebar-header"
            onPointerDown={handleSheetPointerDown}
            onPointerMove={handleSheetPointerMove}
            onPointerUp={handleSheetPointerUp}
            onPointerCancel={handleSheetPointerUp}
          >
            <div
              className="mercado-mobile-drag-handle"
              title={hojaCompleta ? "Desliza hacia abajo o toca para bajar" : mobileDrawerOpen ? "Desliza hacia arriba para ver más, o hacia abajo para plegar" : "Desliza hacia arriba o toca para abrir"}
            />
            {/* Solo celular: texto de la barrita (como "Ver mapa completo" de Mapa en vivo) */}
            <span className="red-grabber-txt">
              {hojaCompleta
                ? <><ChevronDown size={15} /> Ver mapa</>
                : mobileDrawerOpen
                ? <><ChevronDown size={15} /> Ver mapa completo</>
                : <><ChevronUp size={15} /> Mostrar lista ({displayedJobs.length})</>}
            </span>
          </div>

          {/* ─── Encabezado oscuro: ocultar panel, buscar, filtrar y saludo ─── */}
          <div className="mtj-top">
            <div className="mtj-top-fila">
              <button
                type="button"
                className="mtj-icono-btn mtj-ocultar"
                onClick={() => setIsSidebarCollapsed(true)}
                title="Ocultar panel"
                aria-label="Ocultar panel"
              >
                <ArrowLeft size={16} />
              </button>
              <div className="mtj-top-acciones">
                <button
                  type="button"
                  className={`mtj-icono-btn ${buscadorAbierto || busqueda ? 'activo' : ''}`}
                  onClick={() => setBuscadorAbierto(v => !v)}
                  title="Buscar trabajo o colonia"
                  aria-label="Buscar trabajo o colonia"
                  aria-expanded={buscadorAbierto}
                >
                  <Search size={16} />
                </button>
                <div className="red-filtro" ref={filtroRef}>
                  <button
                    type="button"
                    className={`mtj-icono-btn ${filtroAbierto || filtroFechaActivo ? 'activo' : ''}`}
                    onClick={() => setFiltroAbierto(v => !v)}
                    aria-haspopup="true"
                    aria-expanded={filtroAbierto}
                    title="Buscar por fecha y hora"
                    aria-label="Buscar por fecha y hora"
                  >
                    <SlidersHorizontal size={16} />
                    {filtroFechaActivo && <span className="mtj-icono-punto" />}
                  </button>

                  {filtroAbierto && (
                    <div className="red-filtro-panel red-filtro-fecha">
                      <span className="red-filtro-titulo">Buscar por fecha y hora</span>
                      <div className="red-filtro-segmento">
                        <button
                          type="button"
                          className={campoFecha === 'publicacion' ? 'activo' : ''}
                          onClick={() => setCampoFecha('publicacion')}
                        >
                          Publicación
                        </button>
                        <button
                          type="button"
                          className={campoFecha === 'visita' ? 'activo' : ''}
                          onClick={() => setCampoFecha('visita')}
                        >
                          Visita
                        </button>
                      </div>
                      <label className="red-filtro-campo">
                        <span><Calendar size={13} /> Fecha</span>
                        <input type="date" value={filtroFecha} onChange={(e) => setFiltroFecha(e.target.value)} />
                      </label>
                      <div className="red-filtro-horas">
                        <label className="red-filtro-campo">
                          <span><Clock size={13} /> Desde</span>
                          <input type="time" value={horaDesde} onChange={(e) => setHoraDesde(e.target.value)} />
                        </label>
                        <label className="red-filtro-campo">
                          <span><Clock size={13} /> Hasta</span>
                          <input type="time" value={horaHasta} onChange={(e) => setHoraHasta(e.target.value)} />
                        </label>
                      </div>
                      {filtroFechaActivo && (
                        <button type="button" className="red-filtro-limpiar" onClick={limpiarFiltroFecha}>
                          <X size={14} /> Quitar filtro
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <span className="mtj-hola">Hola{nombreCorto ? `, ${nombreCorto}` : ''}</span>
            <h2 className="mtj-titulo">Tus trabajos</h2>

            {(buscadorAbierto || busqueda) && (
              <label className="mtj-buscar">
                <Search size={15} />
                <input
                  type="text"
                  placeholder="Buscar trabajo o colonia..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  autoFocus
                />
                {busqueda && (
                  <button type="button" onClick={() => setBusqueda('')} aria-label="Borrar búsqueda" title="Borrar búsqueda">
                    <X size={14} />
                  </button>
                )}
              </label>
            )}
          </div>

          {/* ─── Resumen: cuántos hay en cada estado por paso (tocar uno filtra la lista; otra vez, muestra todos) ─── */}
          <div className="mtj-resumen">
            {PASOS_RESUMEN.map(paso => (
              <button
                key={paso.id}
                type="button"
                className={`mtj-cifra ${paso.atencion ? 'naranja' : ''} ${filtroResumen === paso.id ? 'activo' : ''}`}
                aria-pressed={filtroResumen === paso.id}
                onClick={() => alternarFiltro(paso.id)}
              >
                <strong>{paso.jobs.length}</strong>
                <span>{paso.label}</span>
              </button>
            ))}
          </div>

          {pasoFiltro && (
            <div className="mtj-filtro-activo">
              <span>
                {pasoFiltro?.filtro}
                {' · '}{displayedJobs.length}
              </span>
              <button type="button" onClick={() => setFiltroResumen(null)}><X size={13} /> Ver todos</button>
            </div>
          )}

          <div className="mercado-job-list mtj-lista">
            {displayedJobs.length === 0 && (
              <div className="mtj-vacio">
                {textoBusqueda || filtroFechaActivo ? (
                  <>
                    <div className="mtj-vacio-icono"><SearchX size={22} /></div>
                    <p>Ningún trabajo coincide con la búsqueda o el filtro</p>
                  </>
                ) : filtroResumen === 'ofertas' ? (
                  <>
                    <div className="mtj-vacio-icono"><MessageCircle size={22} /></div>
                    <p>Aún no te llegan cotizaciones</p>
                    <span>Cuando un técnico te mande su precio, el trabajo aparecerá aquí.</span>
                  </>
                ) : filtroResumen === 'asignado' ? (
                  <>
                    <div className="mtj-vacio-icono"><BadgeCheck size={22} /></div>
                    <p>No tienes trabajos con técnico asignado</p>
                    <span>Cuando aceptes la cotización de un técnico, el trabajo aparecerá aquí.</span>
                  </>
                ) : filtroResumen === 'listo' ? (
                  <>
                    <div className="mtj-vacio-icono"><CheckCircle2 size={22} /></div>
                    <p>Aún no tienes trabajos terminados</p>
                    <span>Cuando el técnico termine y mande su reporte, el trabajo aparecerá aquí.</span>
                  </>
                ) : filtroResumen === 'publicado' ? (
                  <>
                    <div className="mtj-vacio-icono"><Globe size={22} /></div>
                    <p>No tienes trabajos esperando cotizaciones</p>
                    <span>Toca &ldquo;Publicar un problema&rdquo; para pedir cotizaciones a los técnicos.</span>
                  </>
) : (
                  <>
                    <div className="mtj-vacio-icono"><Globe size={22} /></div>
                    <p>Todavía no tienes trabajos publicados</p>
                    <span>Toca &ldquo;Publicar un problema&rdquo; para pedir cotizaciones a los técnicos.</span>
                  </>
                )}
              </div>
            )}

            {displayedJobs.map(job => {
              const cat = getCategoryIcon(job.tipo, job.titulo, job.equipo);
              const IconoCategoria = ICONOS_CATEGORIA[cat.label] || Wrench;
              const sched = job.scheduled_at ? getJobScheduleStatus(job) : null;
              const desc = descripcionTarjeta(job.descripcion);
              const visitaBonita = job.scheduled_at
                ? new Date(job.scheduled_at).toLocaleString('es-MX', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
                : '';
              const estadoVisita = !sched
                ? { texto: 'Por coordinar', tono: 'gris' }
                : sched.isRescheduleRequested
                  ? { texto: 'Cambio solicitado', tono: 'naranja' }
                  : sched.isScheduleConfirmed
                    ? { texto: 'Confirmada', tono: 'verde' }
                    : { texto: 'Por confirmar', tono: 'azul' };
              // Avance: Publicado → Ofertas → Asignado → Listo
              const paso = job.terminado ? 3 : job.is_accepted ? 2 : ofertasDe(job) > 0 ? 1 : 0;
              const tePendiente = job.segunda_por_responder != null || job.reporte_por_confirmar;
              const atencion = tePendiente || job.hasNewTechMessage;
              const borrable = job.is_mine && !job.is_accepted;
              const urgenteHoy = esUrgenteHoy(job);
              const paraCuando = !urgenteHoy && !job.is_urgent && !sched?.isScheduleConfirmed ? fechaDeseada(job.descripcion) : null;

              // Franja de abajo: lo más importante del trabajo en este momento
              let pie;
              if (job.segunda_por_responder != null) {
                pie = { tono: 'accion', icono: <BellRing size={15} />, texto: <><b>Te toca:</b> responde la segunda cotización · {pesos(job.segunda_por_responder)}</> };
              } else if (job.reporte_por_confirmar) {
                pie = { tono: 'accion', icono: <BellRing size={15} />, texto: <><b>Te toca:</b> revisa y confirma el reporte</> };
              } else if (job.hasNewTechMessage) {
                pie = { tono: 'mensaje', icono: <MessageCircle size={15} />, texto: <><b>{job.lastTechMsg?.sender_name || 'Técnico'}:</b> &ldquo;{sinEmojis(job.lastTechMsg?.message)}&rdquo;</> };
              } else if (job.terminado) {
                pie = { tono: 'ok', icono: <CheckCircle2 size={15} />, texto: <>Trabajo terminado{job.assigned_tech_name ? ` · ${job.assigned_tech_name}` : ''}</> };
              } else if (job.is_accepted) {
                pie = {
                  tono: 'ok',
                  icono: <User size={15} />,
                  texto: <>{job.assigned_tech_name || 'Técnico asignado'}{job.agreed_price > 0 ? ` · ${pesos(job.agreed_price)}` : ''} · {visitaBonita || 'visita por coordinar'} <span className={`mtj-chip-visita ${estadoVisita.tono}`}>{estadoVisita.texto}</span></>,
                };
              } else if (ofertasDe(job) > 0) {
                pie = { tono: 'accion', icono: <MessageCircle size={15} />, texto: <><b>{ofertasDe(job)} {ofertasDe(job) === 1 ? 'oferta' : 'ofertas'}</b> por revisar</> };
              } else {
                pie = { tono: 'espera', icono: null, texto: <>Avisamos a técnicos cerca de ti</> };
              }

              return (
                <div
                  key={job.id}
                  className={`mtj-card ${tePendiente ? 'con-pendiente' : ''}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => openQuotesModal(job)}
                  onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openQuotesModal(job); } }}
                >
                  <div className="mtj-card-cab">
                    <div className="mtj-icono" style={{ '--rd-cat': cat.color }} title={cat.label}>
                      <IconoCategoria size={20} strokeWidth={2.2} />
                    </div>
                    <div className="mtj-card-tit">
                      <h4>{job.titulo}</h4>
                      <span className="mtj-card-sub">
                        {job.zona}{job.created_at ? ` · ${haceCuanto(job.created_at)}` : ''}
                      </span>
                      {(urgenteHoy || paraCuando) && (
                        <span className="mtj-etiquetas">
                          {urgenteHoy && <span className="mtj-etq urgente"><Zap size={11} /> Urgente · hoy</span>}
                          {paraCuando && (
                            <span className="mtj-etq" title="Fecha estimada en que necesitas el trabajo">
                              <Calendar size={11} /> Para: {paraCuando.texto}
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                    {atencion ? (
                      <span className="mtj-punto" title={tePendiente ? 'Tienes algo pendiente' : 'Mensaje nuevo'} />
                    ) : job.terminado ? (
                      <span className="mtj-chip gris">Finalizado</span>
                    ) : job.is_accepted ? (
                      <span className="mtj-chip verde">Asignado</span>
                    ) : ofertasDe(job) > 0 ? (
                      <span className="mtj-chip">{ofertasDe(job)} {ofertasDe(job) === 1 ? 'oferta' : 'ofertas'}</span>
                    ) : null}
                  </div>

                  {desc && <p className="mtj-desc">{desc}</p>}

                  <div className="mtj-progreso" aria-label={`Avance: ${PASOS_TRABAJO[paso]}`}>
                    <div className="mtj-progreso-barras">
                      {PASOS_TRABAJO.map((p, i) => <span key={p} className={i <= paso ? 'lleno' : ''} />)}
                    </div>
                    <div className="mtj-progreso-textos">
                      {PASOS_TRABAJO.map((p, i) => (
                        <span key={p} className={i === paso ? 'actual' : i < paso ? 'hecho' : ''}>{p}</span>
                      ))}
                    </div>
                  </div>

                  <div className={`mtj-pie ${pie.tono}`} data-ayuda="ver-ofertas">
                    {pie.icono ? (
                      <span className="mtj-pie-icono">{pie.icono}</span>
                    ) : (
                      <span className="mtj-pie-avatares" aria-hidden="true"><i /><i /></span>
                    )}
                    <span className="mtj-pie-texto">{pie.texto}</span>
                    <div className="mtj-menu" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="mtj-menu-btn"
                        onClick={() => setMenuTrabajo(m => (m === job.id ? null : job.id))}
                        aria-haspopup="true"
                        aria-expanded={menuTrabajo === job.id}
                        title="Más opciones"
                        aria-label="Más opciones"
                      >
                        <MoreHorizontal size={17} />
                      </button>
                      {menuTrabajo === job.id && (
                        <div className="mtj-menu-lista" role="menu">
                          <button type="button" role="menuitem" onClick={() => { setMenuTrabajo(null); openQuotesModal(job); }}>
                            <ChevronRight size={14} /> {job.terminado ? 'Ver detalle' : (job.is_accepted ? 'Coordinar' : 'Ver ofertas')}
                          </button>
                          {borrable && (
                            <button type="button" role="menuitem" className="peligro" onClick={() => { setMenuTrabajo(null); handleDeleteJob(job.id); }}>
                              <Trash2 size={14} /> Eliminar publicación
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Acción principal: fija abajo del panel */}
          <div className="mtj-publicar">
            <button
              type="button"
              className="mtj-publicar-btn"
              data-ayuda="publicar-problema"
              onClick={() => { setFiltroAbierto(false); setShowModal(true); }}
            >
              <Plus size={18} strokeWidth={2.6} /> Publicar un problema
            </button>
          </div>
        </div>
      </div>

      {/* Modal para Crear / Publicar Servicio */}
      {showModal && (
        <ModalServicioAutonomo 
          onClose={() => setShowModal(false)} 
          onSuccess={() => {
            setShowModal(false);
            fetchJobs();
          }}
        />
      )}

      {/* ─── DETALLE DE PUBLICACIÓN Y COTIZACIONES (mismo componente que el calendario) ─── */}
      {showQuotesModal && selectedJobForQuotes && (
        <DetallePublicacionRed
          key={selectedJobForQuotes.id}
          job={selectedJobForQuotes}
          user={user}
          onClose={closeQuotesModal}
          onRefresh={fetchJobs}
        />
      )}

      {/* El técnico canceló: calificarlo es obligatorio y después se elige reenviar o cancelar */}
      {usaSelectorRed(user) && <AvisoCancelacionTecnico onResuelto={() => fetchJobs()} />}
      {/* El técnico terminó: el cliente lo califica (calidad y puntualidad) */}
      {usaSelectorRed(user) && <AvisoCalificarTecnico onCalificado={() => fetchJobs()} />}
      {usaSelectorRed(user) && <AvisoCambioHorario onResuelto={() => fetchJobs()} />}
    </div>
  );
};

export default VistaRedAutonomo;
