import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { esTecnicoRed } from '../../utils/entorno';
import TecnicoHeader from './TecnicoHeader';
import AdminHeader from './AdminHeader';
import ClienteHeader from './ClienteHeader';

const Header = ({ activeModule, titulo, rolTexto, ...restProps }) => {
  const { user } = useAuth();
  const location = useLocation();

  const roleId = Number(user?.role_id);

  // Root administra el Mercado con AdminHeader
  if (roleId === 0) {
    return <AdminHeader activeModule={activeModule} titulo={titulo} rolTexto={rolTexto} {...restProps} />;
  }

  const isTechnician = Boolean(
    esTecnicoRed(user) || 
    location.pathname.includes('/galeria-reportes') || 
    location.pathname.includes('/nuevo-reporte') ||
    location.pathname.includes('/mercado-trabajos')
  );

  if (isTechnician) {
    return <TecnicoHeader activeTab={activeModule || 'tablero'} />;
  }

  // Clientes del Mercado (4, 5) usan ClienteHeader
  return <ClienteHeader activeModule={activeModule} titulo={titulo} rolTexto={rolTexto} {...restProps} />;
};

export default Header;