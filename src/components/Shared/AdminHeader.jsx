import { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { CalendarDays, Shield, User, LogOut, ArrowLeft } from 'lucide-react';
import defaultLogo from '../../assets/Logo4.png'; 
import NotificationBell from './NotificationBell';
import ModalCalendarioCliente from '../../portals/AgenteMarket/Cliente/ModalCalendarioCliente';
import MobileBottomNav from './MobileBottomNav';
import { AlertaReportesFlotante, MascotaAlerta } from './AlertaValidacion';
import axios from 'axios';
import { nombreRol } from '../../utils/roles';
import '../../styles/Shared/Header.css';
import '../../styles/Shared/EncabezadoMovil.css';

// navTabs (opcional): reemplaza el menú principal por pestañas propias de la vista,
// ej. [{ key, label, Icon, active, onClick }]. navBack: { label, onClick } para regresar.
const AdminHeader = ({ activeModule, navTabs, navBack }) => {
  const { user, logoutGlobal, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [mostrarCalendario, setMostrarCalendario] = useState(false);
  const [appLogo, setAppLogo] = useState(defaultLogo);
  const dropdownRef = useRef(null);

  // Logo dinámico
  useEffect(() => {
    const fetchDynamicSettings = async () => {
      try {
        const resSettings = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/ui/settings/login-settings`);
        if (resSettings.data?.logo_url) {
          setAppLogo(resSettings.data.logo_url);
        } else if (resSettings.data?.settings?.appLogo) {
          setAppLogo(resSettings.data.settings.appLogo);
        }
      } catch {
        // silent fallback
      }
    };
    fetchDynamicSettings();
    window.addEventListener('settings-updated', fetchDynamicSettings);
    return () => window.removeEventListener('settings-updated', fetchDynamicSettings);
  }, []);

  // Cierre de dropdown al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        dropdownRef.current && 
        !dropdownRef.current.contains(e.target) &&
        !e.target.closest?.('.vcp-profile-dropdown')
      ) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const handleCerrarSesion = () => {
    if (logoutGlobal) logoutGlobal();
    else if (logout) logout();
    navigate("/", { replace: true });
  };

  // En Agente Market el inicio de Root es el Mercado
  const irAlInicio = () => {
    navigate('/red-autonomos');
  };

  const userFullName = useMemo(() => {
    const parts = [user?.first_name, user?.last_name].filter(Boolean);
    if (parts.length > 0) return parts.join(' ').toUpperCase();
    if (user?.name) return user.name.toUpperCase();
    return 'ADMINISTRADOR';
  }, [user]);

  const userRoleLabel = nombreRol(user?.role_id);
  const userAvatar = user?.profile_picture || user?.avatar_url || user?.foto || null;
  const userInitial = user?.first_name
    ? user.first_name.charAt(0).toUpperCase()
    : (user?.name ? user.name.charAt(0).toUpperCase() : 'A');

  const currentPath = (location.pathname || '').toLowerCase();

  const isInicioActive = ['inicio', 'mercado'].includes(activeModule) || currentPath.includes('/red-autonomos');
  const isUsuariosActive = activeModule === 'usuarios' || currentPath.includes('/usuarios') || currentPath.includes('/sala-espera-tecnicos');
  // "Detalles de propiedades" agrupa Propiedades, Levantamientos, Cotizaciones y Reportes;
  // dentro se cambia con el selector de la vista
  const isDetallesPropActive = ['propiedades', 'levantamientos', 'reportes', 'cotizaciones'].includes(activeModule)
    || ['/propiedad', '/levantamientos', '/reporte', '/cotizacion'].some((r) => currentPath.includes(r));
  const isAutonomosActive = activeModule === 'autonomos' || currentPath.includes('/gestion-autonomos');

  return (
    <>
      <header className="vcp-header">
        {/* LOGO */}
        <div className="vcp-header-left">
          <img
            src={appLogo}
            alt="Agente Solutions Logo"
            className="vcp-brand-logo"
            onClick={irAlInicio}
            title="Ir al Inicio"
          />
        </div>

        {navTabs ? (
          <nav className="vcp-header-nav vcp-header-nav-tabs">
            {navBack && (
              <button type="button" className="vcp-nav-btn vcp-nav-back" onClick={navBack.onClick}>
                <ArrowLeft size={15} strokeWidth={2.6} /> {navBack.label}
              </button>
            )}
            {navTabs.map(({ key, label, Icon, active, onClick }) => (
              <button
                key={key}
                type="button"
                className={`vcp-nav-btn ${active ? 'active' : ''}`}
                onClick={onClick}
              >
                {Icon && <Icon size={15} strokeWidth={2.4} />} {label}
              </button>
            ))}
          </nav>
        ) : (
        /* NAVEGACIÓN DE ROOT: administra el Mercado */
        <nav className="vcp-header-nav con-alerta-validacion">
          <button
            type="button"
            className={`vcp-nav-btn ${isInicioActive ? 'active' : ''}`}
            onClick={irAlInicio}
          >
            INICIO
          </button>

          <button
            type="button"
            className={`vcp-nav-btn ${isUsuariosActive ? 'active' : ''}`}
            onClick={() => navigate('/usuarios')}
          >
            USUARIOS
          </button>

          <button
            type="button"
            className={`vcp-nav-btn con-alerta-validacion ${isDetallesPropActive ? 'active' : ''}`}
            onClick={() => navigate('/propiedades')}
          >
            DETALLES DE PROPIEDADES
            {/* Mascota + contador mientras haya trabajos terminados sin validar (pestaña Reportes) */}
            <MascotaAlerta />
          </button>

          <button
            type="button"
            className={`vcp-nav-btn ${isAutonomosActive ? 'active' : ''}`}
            onClick={() => navigate('/gestion-autonomos')}
          >
            AUTÓNOMOS
          </button>
        </nav>
        )}

        {/* SECCIÓN DERECHA: Calendario + Notificaciones + Perfil */}
        <div className="vcp-header-right" ref={dropdownRef}>
          <div className="vcp-header-actions-group">
            <button
              type="button"
              className="vcp-nav-icon-btn"
              title="Abrir Calendario y Citas"
              onClick={() => setMostrarCalendario(true)}
            >
              <CalendarDays size={18} strokeWidth={2.2} />
            </button>

            <NotificationBell />
          </div>

          <button
            type="button"
            className="vcp-avatar-btn"
            onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
            title="Opciones de sesión"
            aria-label="Perfil"
          >
            {userAvatar ? (
              <img src={userAvatar} alt="Avatar" className="vcp-avatar-img" />
            ) : (
              <div className="vcp-avatar-initial">{userInitial}</div>
            )}
          </button>
        </div>
      </header>

      {/* MODAL GLOBAL DE CALENDARIO */}
      <ModalCalendarioCliente 
        isOpen={mostrarCalendario} 
        onClose={() => setMostrarCalendario(false)} 
      />

      {/* PORTAL DE PERFIL FLOTANTE */}
      {profileDropdownOpen && createPortal(
        <div className="vcp-profile-portal-root">
          <div 
            className="vcp-profile-backdrop" 
            onClick={() => setProfileDropdownOpen(false)}
          />

          <div 
            className="vcp-profile-dropdown"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="vcp-dropdown-user-header">
              <div className="vcp-dropdown-role-pill">
                <Shield size={12} className="vcp-dropdown-role-icon" />
                <span>{userRoleLabel}</span>
              </div>
              <div className="vcp-dropdown-user-name">{userFullName}</div>
              {user?.email && (
                <div className="vcp-dropdown-user-email">{user.email}</div>
              )}
            </div>

            <div className="vcp-dropdown-divider" />

            <button
              type="button"
              className="vcp-dropdown-item"
              onClick={() => { setProfileDropdownOpen(false); navigate('/mi-perfil'); }}
            >
              <User size={16} /> Mi Perfil
            </button>
            <button
              type="button"
              className="vcp-dropdown-item logout"
              onClick={() => {
                setProfileDropdownOpen(false);
                handleCerrarSesion();
              }}
            >
              <LogOut size={16} /> Cerrar Sesión
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* BARRA DE NAVEGACIÓN INFERIOR RESPONSIVA */}
      <MobileBottomNav activeModule={activeModule} />
      <AlertaReportesFlotante />
    </>
  );
};

export default AdminHeader;
