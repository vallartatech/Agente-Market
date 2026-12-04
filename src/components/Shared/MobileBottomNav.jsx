import { useEffect, useLayoutEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { usaSelectorRed, esTecnicoRed, esContratista, cotizaEnRed } from '../../utils/entorno';
import { useAuth } from '../../context/AuthContext';
import {
  Home,
  Users,
  HardHat,
  Briefcase,
  Building2,
  FileText,
  Receipt,
  Wrench,
  Globe,
  Layers,
} from 'lucide-react';
import '../../styles/Shared/MobileBottomNav.css';
import '../../styles/Shared/EncabezadoMovil.css';
import { MascotaAlerta } from './AlertaValidacion';

// Cada pantalla monta su propia barra, así que guardamos aquí (fuera del componente)
// en qué botón estaba la píldora para que, al cambiar de página, salga desde ahí y se deslice.
let ultimoIndiceNav = null;

// Brillo de vidrio que se desliza hasta el botón activo
const useIndicadorDeslizante = () => {
  const navRef = useRef(null);
  const timersRef = useRef({ raf1: 0, raf2: 0, fin: 0 });

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const items = Array.from(nav.querySelectorAll(':scope > .vcp-mobile-nav-item'));
    const idx = items.findIndex(el => el.classList.contains('active'));
    nav.style.setProperty('--n', String(items.length || 1));

    if (idx === -1) {
      nav.classList.remove('tiene-activo');
      return;
    }

    const actual = nav.style.getPropertyValue('--i');
    const t = timersRef.current;

    // Desliza al destino y, mientras viaja, el brillo se estira como gota (clase "moviendo")
    const deslizar = () => {
      nav.classList.remove('sin-transicion', 'moviendo');
      void nav.offsetWidth; // reinicia la animación de estirado
      nav.classList.add('moviendo');
      nav.style.setProperty('--i', String(idx));
      clearTimeout(t.fin);
      t.fin = setTimeout(() => nav.classList.remove('moviendo'), 520);
    };

    nav.classList.add('tiene-activo');

    if (actual === '') {
      // Barra recién creada (cambio de página): poner el brillo donde estaba antes, sin animar,
      // y deslizarlo hasta que el navegador ya lo pintó ahí (dos cuadros después)
      const inicio = ultimoIndiceNav !== null && ultimoIndiceNav < items.length ? ultimoIndiceNav : idx;
      nav.classList.add('sin-transicion');
      nav.style.setProperty('--i', String(inicio));
      if (inicio !== idx) {
        cancelAnimationFrame(t.raf1);
        cancelAnimationFrame(t.raf2);
        t.raf1 = requestAnimationFrame(() => {
          t.raf2 = requestAnimationFrame(deslizar);
        });
      }
    } else if (actual !== String(idx)) {
      // Misma página (pestañas): deslizar desde donde está
      deslizar();
    }

    ultimoIndiceNav = idx;
  });

  // Limpiar al desmontar
  useEffect(() => () => {
    const t = timersRef.current;
    cancelAnimationFrame(t.raf1);
    cancelAnimationFrame(t.raf2);
    clearTimeout(t.fin);
  }, []);

  return navRef;
};

const MobileBottomNav = ({ activeModule, onTabChange }) => {
  const navRef = useIndicadorDeslizante();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const unificarVistas = usaSelectorRed(user);

  const currentPath = (location.pathname || '').toLowerCase();
  const currentView = location.state?.view;
  const role = Number(user?.role_id);
  const isRoot = role === 0;

  const irAlInicio = () => {
    if (!user) return navigate('/');
    // En Agente Market el inicio de Root es el Mercado
    if (isRoot) navigate('/red-autonomos');
    else if (esTecnicoRed(user)) {
      // El técnico de cuadrilla (8) no ve la red: su inicio es el tablero
      const vista = cotizaEnRed(user) ? 'mercado' : 'tablero';
      if (onTabChange) onTabChange(vista);
      else navigate('/mercado-trabajos', { state: { view: vista } });
    } else {
      navigate('/VistaMarket');
    }
  };

  const handleSelectTab = (tabKey) => {
    if (onTabChange) {
      onTabChange(tabKey);
    } else {
      navigate('/mercado-trabajos', { state: { view: tabKey } });
    }
  };

  const isPerfilActive = currentPath === '/mi-perfil' || currentPath === '/profile';

  const isInicioActive = !isPerfilActive && (
    activeModule === 'inicio' || 
    currentPath === '/' || 
    currentPath === '/vistamarket' ||
    currentPath === '/vistaclienteparticular'
  );

  // En /mercado-trabajos la pestaña la decide una sola fuente: la que manda la pantalla (cambia al tocar
  // un botón) y, si no manda ninguna, la vista con la que se llegó. Antes se sumaban las dos y, al
  // tocar Mercado después de llegar al tablero, quedaban marcados Mercado y Trabajos a la vez.
  const enMercadoTrabajos = currentPath.includes('/mercado-trabajos');
  const vistaMercadoTrabajos = enMercadoTrabajos
    ? (['mercado', 'tablero', 'usuarios'].includes(activeModule) ? activeModule : (currentView || 'mercado'))
    : null;

  const isMercadoActive = !isPerfilActive && !isInicioActive && (enMercadoTrabajos
    ? vistaMercadoTrabajos === 'mercado'
    : (
      activeModule === 'mercado' ||
      currentView === 'mercado' ||
      currentPath.includes('/red-autonomos') ||
      (currentPath.includes('/mercado') && !currentPath.includes('/tablero') && !currentPath.includes('/usuarios'))
    ));

  const isTableroActive = !isPerfilActive && !isInicioActive && (enMercadoTrabajos
    ? vistaMercadoTrabajos === 'tablero'
    : (
      activeModule === 'tablero' ||
      currentView === 'tablero' ||
      currentPath.includes('/trabajos-tecnico') ||
      currentPath.includes('/tablero-servicios')
    ));

  const isUsuariosActive = !isPerfilActive && !isInicioActive && (enMercadoTrabajos
    ? vistaMercadoTrabajos === 'usuarios'
    : (
      activeModule === 'usuarios' ||
      currentView === 'usuarios' ||
      currentPath.includes('/usuarios') ||
      currentPath.includes('/vista-tecnicos')
    ));

  // Cliente de la red: tablero de todas sus propiedades
  const isTableroGlobalActive = !isPerfilActive && (activeModule === 'tablero-global' || currentPath.includes('/tablero-global'));

  const isPropiedadesActive = !isPerfilActive && !isInicioActive && (
    activeModule === 'propiedades' || 
    currentPath.includes('/propiedades') || 
    currentPath.includes('/detalle-propiedad')
  );

  const isLevantamientosActive = !isPerfilActive && !isInicioActive && (
    activeModule === 'levantamientos' || 
    currentPath.includes('/levantamientos')
  );

  const isReportesActive = !isPerfilActive && !isInicioActive && (
    activeModule === 'reportes' || 
    currentPath.includes('/reporte') || 
    currentPath.includes('/galeria-reportes') ||
    currentPath.includes('/reportes-globales')
  );

  const isCotizacionesActive = !isPerfilActive && !isInicioActive && (
    activeModule === 'cotizaciones' || 
    currentPath.includes('/cotizacion') || 
    currentPath.includes('/vista-cotizaciones')
  );

  const isServiciosActive = !isPerfilActive && !isInicioActive && (
    activeModule === 'servicios' || 
    currentPath.includes('/tablero-servicios') || 
    currentPath.includes('/servicios') || 
    currentPath.includes('/trabajos-tecnico')
  );

  // Técnicos del Mercado (6-9) o pantallas de técnico
  const isTechnician = Boolean(
    esTecnicoRed(user) ||
    currentPath.includes('/mercado-trabajos') ||
    currentPath.includes('/trabajos-tecnico')
  );

  // Los técnicos del Mercado no tienen pantalla de inicio propia
  const ocultarInicioCasita = Boolean(
    esTecnicoRed(user)
  );

  // CASO TÉCNICOS DE LA RED (ROLES 6, 7 Y 8); el contratista (7) además ve su cuadrilla:
  if (isTechnician) {
    return (
      <nav ref={navRef} className="vcp-mobile-bottom-nav" aria-label="Navegación Móvil Técnico Red">
        <span className="vcp-nav-pill" aria-hidden="true" />
        {!ocultarInicioCasita && (
          <button 
            type="button" 
            className={`vcp-mobile-nav-item ${isInicioActive ? 'active' : ''}`} 
            onClick={irAlInicio} 
            title="Inicio"
            aria-label="Inicio"
          >
            <Home size={22} className="vcp-mobile-nav-icon" />
          <span className="vcp-mobile-nav-text">Inicio</span>
          </button>
        )}

        {/* El técnico de cuadrilla (8) no ve la red */}
        {cotizaEnRed(user) && (
          <button 
            type="button" 
            className={`vcp-mobile-nav-item ${isMercadoActive ? 'active' : ''}`} 
            onClick={() => handleSelectTab('mercado')} 
            title="Mercado (Solicitudes)"
            aria-label="Mercado (Solicitudes)"
          >
            <Globe size={22} className="vcp-mobile-nav-icon" />
            <span className="vcp-mobile-nav-text">Mercado</span>
          </button>
        )}

        <button 
          type="button" 
          className={`vcp-mobile-nav-item ${isTableroActive ? 'active' : ''}`} 
          onClick={() => handleSelectTab('tablero')} 
          title="Trabajos Aceptados"
          aria-label="Trabajos Aceptados"
        >
          <Briefcase size={22} className="vcp-mobile-nav-icon" />
          <span className="vcp-mobile-nav-text">Trabajos</span>
        </button>

        {esContratista(user) && (
          <button
            type="button"
            className={`vcp-mobile-nav-item ${currentPath === '/mi-cuadrilla' ? 'active' : ''}`}
            onClick={() => navigate('/mi-cuadrilla')}
            title="Mi cuadrilla"
            aria-label="Mi cuadrilla"
          >
            <HardHat size={22} className="vcp-mobile-nav-icon" />
            <span className="vcp-mobile-nav-text">Cuadrilla</span>
          </button>
        )}
        {/* "Mis clientes" vive en el menú del perfil (avatar) */}
      </nav>
    );
  }

  // CASO ROOT: administra el Mercado (mismas opciones que su encabezado en computadora)
  if (isRoot) {
    const isMercadoRootActive = currentPath.includes('/red-autonomos');
    const isUsuariosRootActive = currentPath.includes('/usuarios') || currentPath.includes('/sala-espera-tecnicos');
    const isAutonomosActive = currentPath.includes('/gestion-autonomos');
    const isPropiedadesRootActive = !isMercadoRootActive && (isPropiedadesActive || isLevantamientosActive || isCotizacionesActive || isReportesActive);

    return (
      <nav ref={navRef} className="vcp-mobile-bottom-nav" aria-label="Navegación Móvil Root">
        <span className="vcp-nav-pill" aria-hidden="true" />
        <button
          type="button"
          className={`vcp-mobile-nav-item ${isMercadoRootActive ? 'active' : ''}`}
          onClick={irAlInicio}
          title="Inicio"
          aria-label="Inicio"
        >
          <Home size={22} className="vcp-mobile-nav-icon" />
          <span className="vcp-mobile-nav-text">Inicio</span>
        </button>

        <button
          type="button"
          className={`vcp-mobile-nav-item ${isUsuariosRootActive ? 'active' : ''}`}
          onClick={() => navigate('/usuarios')}
          title="Usuarios"
          aria-label="Usuarios"
        >
          <Users size={22} className="vcp-mobile-nav-icon" />
          <span className="vcp-mobile-nav-text">Usuarios</span>
        </button>

        {/* Detalles de propiedades: Propiedades, Levantamientos, Cotizaciones y Reportes
            en un solo botón (dentro se cambia con el selector) */}
        <button
          type="button"
          className={`vcp-mobile-nav-item con-alerta-validacion ${isPropiedadesRootActive ? 'active' : ''}`}
          onClick={() => navigate('/propiedades')}
          title="Detalles de propiedades"
          aria-label="Detalles de propiedades"
        >
          <Building2 size={22} className="vcp-mobile-nav-icon" />
          <span className="vcp-mobile-nav-text">Propiedades</span>
          <MascotaAlerta variante="barra" />
        </button>

        <button
          type="button"
          className={`vcp-mobile-nav-item ${isAutonomosActive ? 'active' : ''}`}
          onClick={() => navigate('/gestion-autonomos')}
          title="Autónomos"
          aria-label="Autónomos"
        >
          <Briefcase size={22} className="vcp-mobile-nav-icon" />
          <span className="vcp-mobile-nav-text">Autónomos</span>
        </button>
      </nav>
    );
  }

  // 3. CASO DEFAULT (CLIENTES / AUTÓNOMOS)
  return (
    <nav ref={navRef} className="vcp-mobile-bottom-nav" aria-label="Navegación Móvil">
        <span className="vcp-nav-pill" aria-hidden="true" />
      {!ocultarInicioCasita && (
        <button 
          type="button" 
          className={`vcp-mobile-nav-item ${isInicioActive ? 'active' : ''}`} 
          onClick={irAlInicio} 
          title="Inicio"
          aria-label="Inicio"
        >
          <Home size={22} className="vcp-mobile-nav-icon" />
          <span className="vcp-mobile-nav-text">Inicio</span>
        </button>
      )}

      {/* El cliente particular (rol 4) no administra usuarios: tiene "Mis técnicos" en el menú del perfil */}
      {role !== 4 && (
      <button
        type="button"
        className={`vcp-mobile-nav-item ${isUsuariosActive ? 'active' : ''}`}
        onClick={() => {
          if (esTecnicoRed(user) || currentPath.includes('/mercado-trabajos')) {
            navigate('/mercado-trabajos', { state: { view: 'usuarios' } });
          } else {
            navigate('/usuarios');
          }
        }}
        title="Usuarios"
        aria-label="Usuarios"
      >
        <Users size={22} className="vcp-mobile-nav-icon" />
          <span className="vcp-mobile-nav-text">Usuarios</span>
      </button>
      )}

      <button 
        type="button" 
        className={`vcp-mobile-nav-item ${isReportesActive || (unificarVistas && (isCotizacionesActive || isLevantamientosActive || isPropiedadesActive)) ? 'active' : ''}`}
        onClick={() => navigate(unificarVistas ? '/propiedades' : '/reportes-globales')}
        title={unificarVistas ? 'Propiedades' : 'Reportes'}
        aria-label={unificarVistas ? 'Propiedades' : 'Reportes'}
        data-ayuda={unificarVistas ? 'menu-propiedades' : undefined}
      >
        <FileText size={22} className="vcp-mobile-nav-icon" />
          <span className="vcp-mobile-nav-text">{unificarVistas ? 'Propiedades' : 'Reportes'}</span>
      </button>

      {/* Cliente de la red: tablero global de todas sus propiedades */}
      {unificarVistas && (
        <button
          type="button"
          className={`vcp-mobile-nav-item ${isTableroGlobalActive ? 'active' : ''}`}
          onClick={() => navigate('/tablero-global')}
          title="Tablero global"
          aria-label="Tablero global"
          data-ayuda="menu-tablero-global"
        >
          <Layers size={22} className="vcp-mobile-nav-icon" />
          <span className="vcp-mobile-nav-text">Tablero</span>
        </button>
      )}

      {!unificarVistas && (
        <button
          type="button"
          className={`vcp-mobile-nav-item ${isCotizacionesActive ? 'active' : ''}`}
          onClick={() => navigate('/vista-cotizaciones')}
          title="Cotizaciones"
          aria-label="Cotizaciones"
        >
          <Receipt size={22} className="vcp-mobile-nav-icon" />
          <span className="vcp-mobile-nav-text">Cotizaciones</span>
        </button>
      )}

{/* El cliente de la red no organiza servicios: los sigue desde el Mercado */}
      {!unificarVistas && (
        <button 
          type="button" 
          className={`vcp-mobile-nav-item ${isServiciosActive ? 'active' : ''}`} 
          onClick={() => {
            if (esTecnicoRed(user) || currentPath.includes('/mercado-trabajos')) {
              navigate('/mercado-trabajos', { state: { view: 'tablero' } });
            } else {
              navigate('/tablero-servicios');
            }
          }} 
          title="Servicios"
          aria-label="Servicios"
        >
          <Wrench size={22} className="vcp-mobile-nav-icon" />
            <span className="vcp-mobile-nav-text">Servicios</span>
        </button>
      )}

      {/* Mercado / Red al final de la barra */}
      <button
        type="button"
        className={`vcp-mobile-nav-item ${isMercadoActive ? 'active' : ''}`}
        onClick={() => {
          if (esTecnicoRed(user) || currentPath.includes('/mercado-trabajos')) {
            navigate('/mercado-trabajos', { state: { view: 'mercado' } });
          } else {
            navigate('/red-autonomos');
          }
        }}
        title="Mercado"
        aria-label="Mercado"
        data-ayuda="menu-mercado"
      >
        <Globe size={22} className="vcp-mobile-nav-icon" />
          <span className="vcp-mobile-nav-text">Mercado</span>
      </button>
    </nav>
  );
};

export default MobileBottomNav;
