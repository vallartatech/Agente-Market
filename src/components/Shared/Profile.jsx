import { lazy, Suspense } from 'react';
import { useAuth } from '../../context/AuthContext';
import { esTecnicoRed } from '../../utils/entorno';
import CasaLoader from './CasaLoader';

// Técnicos y clientes tienen su propio perfil; se cargan solo cuando se usan
const PerfilTecnicoRed = lazy(() => import('../../portals/AgenteMarket/Tecnico/PerfilTecnico'));
const PerfilCliente = lazy(() => import('../../portals/AgenteMarket/Cliente/PerfilCliente'));

const Profile = () => {
  const { user } = useAuth();

  // Técnicos del Mercado (6-9); los demás (Root, 4 y 5) usan el perfil de cliente
  const perfil = esTecnicoRed(user) ? <PerfilTecnicoRed /> : <PerfilCliente />;

  return <Suspense fallback={<CasaLoader />}>{perfil}</Suspense>;
};

export default Profile;
