import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { iniciarOneSignal, vincularUsuarioOneSignal } from "./components/Shared/oneSignalPush";
import { registrarPushNativo, escucharToquesPush } from "./components/Shared/pushNativo";
import { useEffect, lazy, Suspense } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./context/ProtectedRoute";
import LoginAgente from "./components/Auth/Login";
import RegisterProperties from "./components/RegisterProperties";
import Profile from "./components/Shared/Profile";
import RegistroCliente from "./components/Auth/ClientRegister";
import ActivacionCuenta from "./components/Auth/ActivacionCuenta";
import CustomizeLogin from "./components/Auth/CustomizeLogin";
import VistaNotificaciones from "./components/Shared/VistaNotificaciones";
import UpdateModal from "./components/Shared/UpdateModal";
import { esNativo } from "./plataforma";
import InstallPrompt from "./components/Shared/InstallPrompt";
import IndicadorSubida from "./components/Shared/IndicadorSubida";
import AsistenteAyuda from "./components/Shared/AsistenteAyuda";
import ChatRedFlotante from "./portals/AgenteMarket/Shared/ChatRedFlotante";
import TerminosMercado from "./components/Shared/TerminosMercado";
import { instalarProgresoSubida } from "./components/Shared/progresoSubida";

// Decoración de temporada: el código del fantasma solo se descarga del 15 oct al 2 nov
const HalloweenGhost = lazy(() => import("./components/Shared/HalloweenGhost"));
const esTemporadaHalloween = () => {
  const hoy = new Date();
  const mes = hoy.getMonth();
  const dia = hoy.getDate();
  return (mes === 9 && dia >= 15) || (mes === 10 && dia <= 2);
};
import CheckEmail from "./components/Auth/CheckEmail";
import VerifyEmail from "./components/Auth/VerifyEmail";
import ResetPassword from "./components/Auth/ResetPassword";
import PoliticaPrivacidad from "./components/Legal/PoliticaPrivacidad";
import Soporte from "./components/Legal/Soporte";
import EliminarCuenta from "./components/Legal/EliminarCuenta";


/* ------PANTALLAS DE ROOT PARA ADMINISTRAR EL MERCADO ------*/
import VistaDetallePropiedadAdmin from "./portals/AgenteMarket/Admin/VistaDetallePropiedad";
import VistaTrabajoPropiedad from "./portals/AgenteMarket/Admin/Expediente/VistaTrabajoPropiedad";
import VistaPropiedadesAdmin from "./portals/AgenteMarket/Admin/VistaPropiedades";
import VistaUsuarios from "./portals/AgenteMarket/Root/VistaUsuarios";
import VistaGestionAutonomos from "./portals/AgenteMarket/Root/VistaGestionAutonomos";
import VistaSalaEsperaTecnicos from "./portals/AgenteMarket/Root/VistaSalaEsperaTecnicos";
import VistaCodigoAutonomo from "./portals/AgenteMarket/Admin/VistaCodigoAutonomo";
import VistaApoyoAutonomo from "./portals/AgenteMarket/Admin/VistaApoyoAutonomo";
import VistaRedAutonomo from "./portals/AgenteMarket/Admin/VistaRedAutonomo";
import MisTecnicos from "./portals/AgenteMarket/Cliente/MisTecnicos";
import PerfilTecnicoRed from "./portals/AgenteMarket/Admin/PerfilTecnicoRed";
import VistaInicioMarket from "./portals/AgenteMarket/Admin/VistaInicioMarket";
import CalendarioCliente from "./portals/AgenteMarket/Cliente/CalendarioCliente";

import MercadoTrabajos from "./portals/AgenteMarket/Tecnico/MercadoTrabajos";


// 👇 1. IMPORTAMOS AXIOS Y CONFIGURAMOS EL TOKEN GLOBAL 👇
import axios from "axios";


import CasaLoader from "./components/Shared/CasaLoader";
import { esRed, esRoot, usaSelectorRed, estaSinCuadrilla } from "./utils/entorno";

/* ------PANTALLAS PROPIAS DE LA RED (AgenteMarket) ------*/
// Copias de las pantallas internas que también usa la red: se editan sin afectar al uso interno.
// Carga diferida: su código y su CSS solo se descargan cuando entra un usuario de la red.
const RedUsuarios = lazy(() => import("./portals/AgenteMarket/Admin/VistaUsuarios"));
const RedLevantamientos = lazy(() => import("./portals/AgenteMarket/Admin/VistaLevantamientos"));
const RedReportesGlobal = lazy(() => import("./portals/AgenteMarket/Admin/VistaReportesGlobal"));
const RedCotizaciones = lazy(() => import("./portals/AgenteMarket/Admin/VistaCotizaciones"));
const RedServiciosAdmin = lazy(() => import("./portals/AgenteMarket/Admin/VistaServiciosAdmin"));
const RedBodeguero = lazy(() => import("./portals/AgenteMarket/Admin/VistaBodeguero"));
const RedProductos = lazy(() => import("./portals/AgenteMarket/Admin/ProductosView"));
const RedProductoDetalle = lazy(() => import("./portals/AgenteMarket/Admin/ProductoDetalleView"));
const RedDashboard = lazy(() => import("./portals/AgenteMarket/Admin/VistaDashboard"));
const RedSalaEsperaTecnicos = lazy(() => import("./portals/AgenteMarket/Admin/VistaSalaEsperaTecnicos"));
const RedDetalleReporte = lazy(() => import("./portals/AgenteMarket/Admin/DetalleReporte"));
const RedReporteTrabajoAdmin = lazy(() => import("./portals/AgenteMarket/Admin/ReporteTrabajo"));
const RedDetalleCliente = lazy(() => import("./portals/AgenteMarket/Admin/VistaDetalleCliente"));
const RedDetalleTecnico = lazy(() => import("./portals/AgenteMarket/Admin/VistaDetalleTecnico"));
const RedCotizacionPrint = lazy(() => import("./portals/AgenteMarket/Admin/VistaCotizacionPrint"));
const RedTrabajosTecnico = lazy(() => import("./portals/AgenteMarket/Tecnico/TrabajosTecnico"));
const RedTrabajoPropiedad = lazy(() => import("./portals/AgenteMarket/Tecnico/TrabajosPropiedad"));
const RedGaleriaReportes = lazy(() => import("./portals/AgenteMarket/Tecnico/GaleriaReportes"));
const RedNuevoReporte = lazy(() => import("./portals/AgenteMarket/Tecnico/NuevoReporte"));
const RedReporteIndividual = lazy(() => import("./portals/AgenteMarket/Tecnico/ReporteIndividual"));
const RedDetalleTrabajo = lazy(() => import("./portals/AgenteMarket/Tecnico/DetalleTrabajo"));
const RedCheckList = lazy(() => import("./portals/AgenteMarket/Tecnico/Checklist"));
const RedTrabajoInicio = lazy(() => import("./portals/AgenteMarket/Tecnico/TrabajoInicio"));
const RedTrabajosAsignados = lazy(() => import("./portals/AgenteMarket/Tecnico/TrabajosAsignados"));
const RedRegistroZonas = lazy(() => import("./portals/AgenteMarket/Tecnico/RegistroZonas"));
const RedLevantamientoPropiedad = lazy(() => import("./portals/AgenteMarket/Tecnico/LevantamientoPropiedad"));
// Técnico nuevo de la red: "Completa tu perfil" hasta que Admin/Root lo valide
const CompletarPerfil = lazy(() => import("./portals/AgenteMarket/Tecnico/PerfilProfesional/CompletarPerfil"));
// Contratista (rol 7): su equipo, el cupo, el código para invitar y la Sala de espera
const MiCuadrilla = lazy(() => import("./portals/AgenteMarket/Tecnico/MiCuadrilla"));
const VistaTableroGlobal = lazy(() => import("./portals/AgenteMarket/Cliente/VistaTableroGlobal"));
// Detalle de un trabajo del Mercado desde el Tablero global (mismo detalle del Mercado, en página)
const DetalleTrabajoMercado = lazy(() => import("./portals/AgenteMarket/Cliente/DetalleTrabajoMercado"));
// Técnico que quedó sin cuadrilla: unirse a otra o pedir ser independiente
const SinCuadrilla = lazy(() => import("./portals/AgenteMarket/Tecnico/SinCuadrilla"));
const RUTAS_SIN_CUADRILLA = ['/', '/sin-cuadrilla', '/privacidad', '/eliminar-cuenta', '/soporte'];
// Perfil público al que lleva el QR del técnico (se abre sin sesión)
const PerfilQrPublico = lazy(() => import("./portals/AgenteMarket/Shared/PerfilQrPublico"));

// Lo único que puede abrir un técnico de la red con el perfil sin validar
const RUTAS_SIN_CANDADO = ['/', '/completar-perfil', '/privacidad', '/eliminar-cuenta', '/soporte'];


axios.defaults.headers.common["Accept"] = "application/json";
// "Subiendo… 45%" en cualquier pantalla que suba fotos, videos o archivos
instalarProgresoSubida();

// Detalle de un trabajo dentro del expediente de la propiedad: Root y los roles del Mercado
const TrabajoPropiedadWrapper = () => {
  const { user } = useAuth();
  if (esRoot(user) || esRed(user)) return <VistaTrabajoPropiedad />;
  return <Navigate to="/propiedades" replace />;
};

// Detalle de un trabajo del Mercado desde el Tablero global: solo la red (roles 4-9)
const TrabajoMercadoWrapper = () => {
  const { user } = useAuth();
  if (!esRed(user)) return <Navigate to="/tablero-global" replace />;
  return <Suspense fallback={<CasaLoader />}><DetalleTrabajoMercado /></Suspense>;
};

// Pantallas del Mercado con carga diferida
const Diferida = ({ children }) => <Suspense fallback={<CasaLoader />}>{children}</Suspense>;

// Root administra el Mercado con sus propias pantallas; los roles del Mercado usan las suyas
const RootOMercado = ({ root, red }) => {
  const { user } = useAuth();
  if (esRoot(user)) return root;
  return <Diferida>{red}</Diferida>;
};

// El mercado de trabajos es de técnicos y clientes: Root lo administra desde su inicio
const SoloRed = ({ children }) => {
  const { user } = useAuth();
  if (esRoot(user)) return <Navigate to="/red-autonomos" replace />;
  return children;
};

// El tablero de servicios es para quien organiza el trabajo. El cliente de la red (roles 4, 5, 7)
// solo crea la solicitud y pone fecha: sigue sus servicios desde el Mercado.
const TableroServicios = () => {
  const { user } = useAuth();
  if (usaSelectorRed(user)) return <Navigate to="/red-autonomos" replace />;
  return <Diferida><RedServiciosAdmin /></Diferida>;
};

const AppRoutes = () => {
  useEffect(() => {
    const handleUnhandledRejection = (event) => {
      const reasonStr = String(event.reason?.message || event.reason || '');
      if (reasonStr.includes('Permission blocked') || reasonStr.includes('OneSignal')) {
        event.preventDefault();
        console.warn('OneSignal Push Notification permission blocked or skipped:', reasonStr);
      }
    };
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    iniciarOneSignal();

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  const { user, initialized } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Vincular el dispositivo al usuario en OneSignal (espera a que termine init).
  // En la app de iPhone además se registra el push nativo (el web no funciona ahí).
  useEffect(() => {
    if (user?.id) {
      vincularUsuarioOneSignal(user.id);
      registrarPushNativo(user.id);
    }
  }, [user?.id]);

  // App de iPhone: al tocar un aviso se abre su pantalla
  useEffect(() => escucharToquesPush(navigate), [navigate]);

  if (!initialized) return null;

  // Candado del perfil profesional (el backend también lo aplica)
  if (esRed(user) && user?.perfil_profesional?.bloqueado && !RUTAS_SIN_CANDADO.includes(location.pathname)) {
    return <Navigate to="/completar-perfil" replace />;
  }
  // Sin cuadrilla: solo su pantalla de opciones (el backend también le cierra lo demás)
  if (estaSinCuadrilla(user) && !RUTAS_SIN_CUADRILLA.includes(location.pathname)) {
    return <Navigate to="/sin-cuadrilla" replace />;
  }

  return (
    <Routes>
      <Route path="/completar-perfil" element={
        user ? <Suspense fallback={<CasaLoader />}><CompletarPerfil /></Suspense> : <Navigate to="/" replace />
      } />
      <Route path="/sin-cuadrilla" element={
        user ? <Suspense fallback={<CasaLoader />}><SinCuadrilla /></Suspense> : <Navigate to="/" replace />
      } />
      <Route path="/" element={<LoginAgente />} />
      <Route path="/t/:codigo" element={<Suspense fallback={<CasaLoader />}><PerfilQrPublico /></Suspense>} />
      <Route path="/registro-cliente" element={<RegistroCliente />} />
      <Route path="/activacion-cuenta" element={<ActivacionCuenta />} />
      <Route path="/revisa-tu-correo" element={<CheckEmail />} />
      <Route path="/email/verify/:id/:hash" element={<VerifyEmail />} />
      <Route path="/recuperar-password" element={<ResetPassword />} />
      <Route path="/privacidad" element={<PoliticaPrivacidad />} />
      <Route path="/eliminar-cuenta" element={<EliminarCuenta />} />
      <Route path="/soporte" element={<Soporte />} />

      {/* RUTA COMPARTIDA PROPIEDADES */}
      <Route path="/propiedades" element={<VistaPropiedadesAdmin />} />

      {/* RUTA COMPARTIDA DETALLE REPORTE */}
      <Route path="/detalle-reporte/:id" element={<Diferida><RedDetalleReporte /></Diferida>} />

      {/* Inicio de Root en el Mercado */}
      <Route path="/VistaRoot" element={<Navigate to="/red-autonomos" replace />} />
      <Route path="/VistaMarket" element={<VistaInicioMarket />} />

      <Route path="/registro-propiedades" element={<RegisterProperties />} />

      {/* ------TÉCNICOS DEL MERCADO ------*/}
      <Route path="/trabajos-tecnico" element={<Diferida><RedTrabajosTecnico /></Diferida>} />
      <Route path="/Checklist/:id" element={<Diferida><RedCheckList /></Diferida>} />
      <Route path="/detalleTrabajo/:id" element={<Diferida><RedDetalleTrabajo /></Diferida>} />
      <Route path="/galeria-reportes/:id?" element={<Diferida><RedGaleriaReportes /></Diferida>} />
      <Route path="/reporte-individual/:id?" element={<Diferida><RedReporteIndividual /></Diferida>} />
      <Route path="/nuevo-reporte" element={<Diferida><RedNuevoReporte /></Diferida>} />
      <Route path="/trabajo-inicio/:id" element={<Diferida><RedTrabajoInicio /></Diferida>} />
      <Route path="/trabajo-propiedad/:id" element={<Diferida><RedTrabajoPropiedad /></Diferida>} />
      <Route path="/trabajo_propiedad/:id" element={<Diferida><RedTrabajoPropiedad /></Diferida>} />
      <Route path="/levantamiento-propiedad" element={<Diferida><RedLevantamientoPropiedad /></Diferida>} />
      <Route path="/RegistroZonas/:curp" element={<Diferida><RedRegistroZonas /></Diferida>} />

      {/* ------CLIENTES, AUTÓNOMOS Y ROOT ------*/}
      <Route path="/vista-cotizaciones" element={<Diferida><RedCotizaciones /></Diferida>} />
      <Route path="/levantamientos" element={<Diferida><RedLevantamientos /></Diferida>} />
      <Route path="/mi-perfil" element={<Profile />} />
      <Route path="/profile" element={<Profile />} />

      <Route path="/detalle-producto" element={<Diferida><RedProductoDetalle /></Diferida>} />
      <Route path="/vista-producto" element={<Diferida><RedProductos /></Diferida>} />
      <Route path="/dashboard" element={<Diferida><RedDashboard /></Diferida>} />
      <Route path="/detalle-cliente" element={<Diferida><RedDetalleCliente /></Diferida>} />
      <Route path="/usuarios" element={<RootOMercado root={<VistaUsuarios />} red={<RedUsuarios />} />} />
      <Route path="/gestion-autonomos" element={<VistaGestionAutonomos />} />
      <Route path="/sala-espera-tecnicos" element={<RootOMercado root={<VistaSalaEsperaTecnicos />} red={<RedSalaEsperaTecnicos />} />} />
      <Route path="/mi-cuadrilla" element={<ProtectedRoute><Suspense fallback={<CasaLoader />}><MiCuadrilla /></Suspense></ProtectedRoute>} />
      <Route path="/mi-codigo-autonomo" element={<VistaCodigoAutonomo />} />
      <Route path="/apoyo-autonomo" element={<VistaApoyoAutonomo />} />
      <Route path="/red-autonomos" element={<VistaRedAutonomo />} />
      <Route path="/calendario-cliente" element={<CalendarioCliente />} />
      <Route path="/calendario" element={<CalendarioCliente />} />
      <Route path="/mis-tecnicos" element={<MisTecnicos />} />
      {/* Red: tablero global de todas las propiedades del cliente (filtros de trabajos y fechas) */}
      <Route path="/tablero-global" element={<ProtectedRoute><Suspense fallback={<CasaLoader />}><VistaTableroGlobal /></Suspense></ProtectedRoute>} />
      <Route path="/tablero-global/trabajo/:id" element={<ProtectedRoute><TrabajoMercadoWrapper /></ProtectedRoute>} />
      <Route path="/mis-favoritos" element={<Navigate to="/mis-tecnicos" replace />} />
      <Route path="/tecnico-perfil/:id" element={<PerfilTecnicoRed />} />
      <Route path="/mercado-trabajos" element={<SoloRed><MercadoTrabajos /></SoloRed>} />
      <Route path="/mercado_trabajos" element={<SoloRed><MercadoTrabajos /></SoloRed>} />

      <Route path="/customize-login" element={<CustomizeLogin />} />
      <Route path="/bodeguero" element={<Diferida><RedBodeguero /></Diferida>} />
      <Route path="/detalle-propiedad/:id" element={<VistaDetallePropiedadAdmin />} />
      <Route path="/detalle-propiedad/:id/trabajo/:uid" element={<TrabajoPropiedadWrapper />} />
      <Route path="/tablero-servicios" element={<TableroServicios />} />
      <Route path="/detalle-tecnico" element={<Diferida><RedDetalleTecnico /></Diferida>} />
      <Route path="/reportes-globales" element={<Diferida><RedReportesGlobal /></Diferida>} />
      <Route path="/reporte-trabajo-admin/:id?" element={<Diferida><RedReporteTrabajoAdmin /></Diferida>} />

      <Route path="/notificaciones" element={<VistaNotificaciones />} />
      <Route path="/trabajos-asignados" element={<Diferida><RedTrabajosAsignados /></Diferida>} />

      <Route path="/registro" element={<RegistroCliente />} />
      <Route path="/imprimir-cotizacion" element={<Diferida><RedCotizacionPrint /></Diferida>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
        {/* En la app nativa no hay service worker ni PWA que instalar */}
        {!esNativo && <UpdateModal />}
        {!esNativo && <InstallPrompt />}
        <IndicadorSubida />
        <AsistenteAyuda />
        {/* Agente Market: chat rápido de la Red (las mismas conversaciones de cada cotización) */}
        <ChatRedFlotante />
        {/* Agente Market: técnicos y clientes aceptan la cláusula de intermediario antes de usar la app */}
        <TerminosMercado />
        {esTemporadaHalloween() && (
          <Suspense fallback={null}>
            <HalloweenGhost />
          </Suspense>
        )}
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
