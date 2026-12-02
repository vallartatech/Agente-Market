import { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Camera,
  X,
  Mail,
  Phone,
  Calendar,
  Clock,
  Shield,
  Edit3,
  Trash2,
  Building2,
  MapPin,
  ChevronRight,
  ImageIcon,
  Info,
  Home,
  CheckCircle2,
} from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../../../context/AuthContext';
import Header from '../../../components/Shared/Header';
import '../../../styles/Shared/Profile.css';
import '../../../styles/AgenteMarket/Cliente/PerfilCliente.css';
import { mostrarAviso } from '../../../utils/dialogos';

const PerfilCliente = () => {
  const { user, loginGlobal, logoutGlobal } = useAuth();
  const navigate = useNavigate();

  const cameraRef = useRef(null);
  const galleryRef = useRef(null);
  const uploadTargetRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPhotoMenuOpen, setIsPhotoMenuOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmEmail, setDeleteConfirmEmail] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deleteDoneMsg, setDeleteDoneMsg] = useState('');

  // Propiedades del cliente / negocio
  const [propiedades, setPropiedades] = useState([]);

  // Cargar propiedades del cliente/negocio (mismo método que en VistaMarket)
  useEffect(() => {
    const fetchProps = async () => {
      try {
        const token = localStorage.getItem('agente_token') || localStorage.getItem('token');
        const authHeader = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
        const res = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/propiedades`, authHeader);
        const rawProps = Array.isArray(res.data) ? res.data : (res.data?.data || []);
        
        // Priorizar propiedades del usuario/tenant si existen filtros
        const forThisUser = rawProps.filter(p => 
          (user?.id && (p.user_id === user.id || p.usuario_id === user.id || p.cliente_id === user.id || p.cliente?.id === user.id)) ||
          (user?.tenant_id && p.tenant_id === user.tenant_id)
        );
        
        const list = forThisUser.length > 0 ? forThisUser : rawProps;
        setPropiedades(list);
      } catch (err) {
        console.error("Error al cargar propiedades en perfil cliente:", err);
      }
    };
    fetchProps();
  }, [user?.id, user?.tenant_id]);

  // Foto de la propiedad, o null si no tiene (se muestra un ícono en lugar de repetir una foto genérica)
  const getPropImage = (p) => {
    if (!p) return null;
    const raw = (
      p.foto_url ||
      p.facade_photo_path ||
      p.facade_photo ||
      p.foto_fachada ||
      p.property_photo ||
      p.imagen_url ||
      p.foto ||
      p.image ||
      p.image_url ||
      null
    );
    if (!raw) return null;
    if (typeof raw === 'string' && (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('data:image'))) {
      return raw;
    }
    const apiBase = import.meta.env.VITE_API_BASE_URL || '';
    const hostBase = apiBase.replace(/\/api\/?$/, '');
    const cleanPath = String(raw).replace(/^\/?(storage\/)?/, '');
    return `${hostBase}/storage/${cleanPath}`;
  };

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    birth_date: ''
  });

  const openModal = () => {
    setFormData({
      first_name: user?.first_name || '',
      last_name: user?.last_name || '',
      email: user?.email || '',
      phone_number: user?.phone_number || '',
      birth_date: user?.birth_date || ''
    });
    setIsModalOpen(true);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault(); 
    try {
      const token = localStorage.getItem('agente_token');
      
      await axios.post(`${import.meta.env.VITE_API_BASE_URL}/usuarios/update-profile`, {
        user_id: user.id,
        ...formData
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      loginGlobal({
        ...user,
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        phone_number: formData.phone_number,
        birth_date: formData.birth_date
      });

      setIsModalOpen(false);
      mostrarAviso("¡Datos actualizados con éxito!");
    } catch (error) {
      console.error("Error en handleSaveProfile:", error);
      const errorMsg = error.response?.data?.message || error.response?.data?.error || "Hubo un error al actualizar los datos.";
      mostrarAviso(errorMsg);
    }
  };

  const handleFileUpload = async (event, type) => {
    const file = event.target.files[0];
    if (!file) return;
    if (!user?.id) return mostrarAviso("Error: La sesión no tiene el ID.");

    if (file.size > 10 * 1024 * 1024) {
      return mostrarAviso("La imagen es muy pesada. Por favor elige una menor a 10MB.");
    }

    const uploadData = new FormData();
    uploadData.append('image', file); 
    uploadData.append('type', type); 

    try {
      setIsUploading(true);
      const token = localStorage.getItem('agente_token'); 

      const res = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/upload-profile-picture`, uploadData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${token}` 
        }
      });

      const nuevaUrlNube = res.data.url;

      loginGlobal({
        ...user, 
        [type]: nuevaUrlNube
      });

      mostrarAviso(`¡${type === 'profile_picture' ? 'Foto de perfil' : 'Portada'} actualizada con éxito!`);

    } catch (error) {
      console.error("Error en handleFileUpload:", error);
      mostrarAviso("Error al subir la imagen.");
    } finally {
      setIsUploading(false);
    }
  };

  const cerrarTrasEliminar = () => {
    logoutGlobal();
    navigate('/');
  };

  const handleConfirmDeleteAccount = async () => {
    if (deleteConfirmEmail !== user?.email) {
      setDeleteError("El correo no coincide con tu usuario.");
      return;
    }
    setDeletingAccount(true);
    setDeleteError('');
    try {
      const token = localStorage.getItem("agente_token");
      const res = await axios.delete(`${import.meta.env.VITE_API_BASE_URL}/users/delete-my-account`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      // La cuenta queda en eliminación pendiente (30 días): se avisa y luego se cierra sesión
      setIsDeleteModalOpen(false);
      setDeletingAccount(false);
      setDeleteDoneMsg(res.data?.message || 'Tu cuenta se eliminará definitivamente en 30 días. Si fue un error, contacta a soporte.');
    } catch (error) {
      console.error("Error al eliminar cuenta:", error);
      setDeleteError(error.response?.data?.error || "No se pudo eliminar tu cuenta. Por favor contacta a soporte.");
      setDeletingAccount(false);
    }
  };

  const openPhotoMenu = (type) => {
    uploadTargetRef.current = type;
    setIsPhotoMenuOpen(true);
  };

  const selectPhotoSource = (source) => {
    if (source === 'camera') {
      cameraRef.current.click();
    } else {
      galleryRef.current.click();
    }
    setIsPhotoMenuOpen(false);
  };

  const obtenerNombreRol = (roleId) => {
    switch(Number(roleId)) {
      case 0: return 'Usuario Root';
      case 1: return 'Administrador';
      case 2: return 'Técnico Agente';
      case 3: return 'Cliente';
      case 4: return 'Negocio';
      case 5: return 'Autónomo';
      case 6: return 'Contratista';
      case 7: return 'Admin Propiedades';
      case 8: return 'Técnico del Mercado';
      default: return 'Cliente';
    }
  };

  const formatearFecha = (fechaDb) => {
    if (!fechaDb) return 'No registrada'; 
    const fecha = new Date(fechaDb);
    fecha.setMinutes(fecha.getMinutes() + fecha.getTimezoneOffset());
    return fecha.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const nombreCompleto = `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || user?.name || 'Cliente';
  const inicialNombre = (user?.first_name || user?.name || 'C').charAt(0).toUpperCase();
  const nombreProp = (prop) => prop.nombre_propiedad || prop.nombre || prop.alias || `Propiedad #${prop.id}`;
  const direccionProp = (prop) => prop.address || prop.direccion || prop.calle || '';
  const datos = [
    { icono: Mail, etiqueta: 'Correo electrónico', valor: user?.email || 'No registrado' },
    { icono: Phone, etiqueta: 'Teléfono', valor: user?.phone_number || 'No registrado' },
    { icono: Calendar, etiqueta: 'Fecha de nacimiento', valor: formatearFecha(user?.birth_date) },
    { icono: Clock, etiqueta: 'Miembro desde', valor: formatearFecha(user?.created_at) },
  ];

  return (
    // profile-liquid-root se conserva por el fondo y el estilo del encabezado
    <div className="profile-liquid-root pc-root">
      {/* Mismo encabezado que el resto de la app según el rol (cliente, negocio, admin);
          incluye calendario, notificaciones, menú de perfil y barra inferior móvil */}
      <Header activeModule="perfil" />

      <main className="pc-main">
        <div className="pc-contenido">

          {/* ── Portada + identidad ── */}
          <section className="pc-tarjeta pc-hero">
            <div className={`pc-portada ${user?.cover_picture ? '' : 'sin-foto'}`}>
              {user?.cover_picture && <img src={user.cover_picture} alt="Portada del perfil" />}
              <button
                type="button"
                className="pc-btn-portada"
                onClick={() => openPhotoMenu('cover_picture')}
                disabled={isUploading}
                title="Cambiar imagen de portada"
              >
                <Camera size={15} />
                <span>{isUploading ? 'Subiendo…' : 'Cambiar portada'}</span>
              </button>
            </div>

            <div className="pc-identidad">
              <button
                type="button"
                className="pc-avatar"
                onClick={() => openPhotoMenu('profile_picture')}
                title="Cambiar foto de perfil"
                aria-label="Cambiar foto de perfil"
              >
                {user?.profile_picture
                  ? <img src={user.profile_picture} alt="" />
                  : <span className="pc-avatar-inicial">{inicialNombre}</span>}
                <span className="pc-avatar-camara"><Camera size={14} /></span>
              </button>

              <div className="pc-identidad-texto">
                <h1 title={nombreCompleto}>{nombreCompleto}</h1>
                <div className="pc-chips">
                  <span className="pc-chip"><Shield size={12} /> {obtenerNombreRol(user?.role_id)}</span>
                  <span className="pc-chip is-ok"><CheckCircle2 size={12} /> Cuenta activa</span>
                </div>
              </div>

              <button type="button" className="pc-btn-principal" onClick={openModal}>
                <Edit3 size={16} />
                <span>Editar datos</span>
              </button>
            </div>
          </section>

          <div className="pc-columnas">

            {/* ── Datos de la cuenta ── */}
            <section className="pc-tarjeta">
              <div className="pc-tarjeta-cabeza">
                <h2>Datos de tu cuenta</h2>
              </div>

              <ul className="pc-datos">
                {datos.map(({ icono: Icono, etiqueta, valor }) => (
                  <li key={etiqueta} className="pc-dato">
                    <span className="pc-ico"><Icono size={16} /></span>
                    <span className="pc-dato-texto">
                      <small>{etiqueta}</small>
                      <strong title={valor}>{valor}</strong>
                    </span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                className="pc-fila-peligro"
                onClick={() => {
                  setDeleteConfirmEmail('');
                  setDeleteError('');
                  setIsDeleteModalOpen(true);
                }}
              >
                <span className="pc-ico is-peligro"><Trash2 size={16} /></span>
                <span className="pc-dato-texto">
                  <strong>Eliminar mi cuenta</strong>
                  <small>Se desactiva al momento y se borra en 30 días</small>
                </span>
                <ChevronRight size={18} className="pc-flecha" />
              </button>
            </section>

            {/* ── Propiedades ── */}
            <section className="pc-tarjeta">
              <div className="pc-tarjeta-cabeza">
                <h2>Mis propiedades</h2>
                <span className="pc-contador">{propiedades.length}</span>
                <button type="button" className="pc-btn-texto" onClick={() => navigate('/VistaMarket')}>
                  Ver todas <ChevronRight size={15} />
                </button>
              </div>

              {propiedades.length === 0 ? (
                <div className="pc-vacio">
                  <span className="pc-ico is-grande"><Building2 size={22} /></span>
                  <p>Aún no tienes propiedades registradas.</p>
                </div>
              ) : (
                <ul className="pc-propiedades">
                  {propiedades.map((prop) => {
                    const foto = getPropImage(prop);
                    const direccion = direccionProp(prop);
                    return (
                      <li key={prop.id}>
                        <button type="button" className="pc-propiedad" onClick={() => navigate('/VistaMarket')}>
                          {foto
                            ? <img src={foto} alt="" className="pc-propiedad-foto" loading="lazy" />
                            : <span className="pc-propiedad-foto is-vacia"><Home size={20} /></span>}
                          <span className="pc-dato-texto">
                            <strong>{nombreProp(prop)}</strong>
                            {direccion && <small><MapPin size={12} /> {direccion}</small>}
                          </span>
                          <ChevronRight size={18} className="pc-flecha" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

          </div>
        </div>
      </main>

      {/* ── MODAL: EDITAR PERFIL ── */}
      {isModalOpen && (
        <div className="pc-modal-velo" onClick={() => setIsModalOpen(false)}>
          <div className="pc-modal" onClick={e => e.stopPropagation()} role="dialog" aria-label="Editar perfil">
            <button type="button" className="pc-modal-cerrar" onClick={() => setIsModalOpen(false)} aria-label="Cerrar">
              <X size={18} />
            </button>
            <h3 className="pc-modal-titulo">
              <span className="pc-ico is-naranja"><Edit3 size={16} /></span> Editar perfil
            </h3>

            <form onSubmit={handleSaveProfile} className="pc-form">
              <div className="pc-form-fila">
                <label className="pc-campo">
                  <span>Nombre(s)</span>
                  <input type="text" required value={formData.first_name} onChange={(e) => setFormData({ ...formData, first_name: e.target.value })} />
                </label>
                <label className="pc-campo">
                  <span>Apellidos</span>
                  <input type="text" value={formData.last_name} onChange={(e) => setFormData({ ...formData, last_name: e.target.value })} />
                </label>
              </div>

              <div className="pc-form-fila">
                <label className="pc-campo">
                  <span>Teléfono celular</span>
                  <input type="tel" value={formData.phone_number} onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })} />
                </label>
                <label className="pc-campo">
                  <span>Fecha de nacimiento</span>
                  <input type="date" value={formData.birth_date} onChange={(e) => setFormData({ ...formData, birth_date: e.target.value })} />
                </label>
              </div>

              <label className="pc-campo">
                <span>Correo electrónico</span>
                <input type="email" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
              </label>

              <div className="pc-modal-acciones">
                <button type="button" className="pc-btn-secundario" onClick={() => setIsModalOpen(false)}>Cancelar</button>
                <button type="submit" className="pc-btn-principal">Guardar cambios</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── AVISO: ELIMINACIÓN SOLICITADA ── */}
      {deleteDoneMsg && (
        <div className="pc-modal-velo">
          <div className="pc-modal" onClick={e => e.stopPropagation()} role="dialog" aria-label="Eliminación solicitada">
            <h3 className="pc-modal-titulo">
              <span className="pc-ico is-peligro"><Trash2 size={16} /></span> Eliminación solicitada
            </h3>
            <p className="pc-modal-texto">{deleteDoneMsg}</p>
            <div className="pc-modal-acciones">
              <button type="button" className="pc-btn-peligro" onClick={cerrarTrasEliminar}>Entendido</button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: ELIMINAR CUENTA ── */}
      {isDeleteModalOpen && (
        <div className="pc-modal-velo" onClick={() => setIsDeleteModalOpen(false)}>
          <div className="pc-modal" onClick={e => e.stopPropagation()} role="dialog" aria-label="Eliminar cuenta">
            <button type="button" className="pc-modal-cerrar" onClick={() => setIsDeleteModalOpen(false)} aria-label="Cerrar">
              <X size={18} />
            </button>
            <h3 className="pc-modal-titulo">
              <span className="pc-ico is-peligro"><Trash2 size={16} /></span> Eliminar cuenta
            </h3>
            <p className="pc-modal-texto">
              Tu cuenta en <strong>Agente Solutions</strong> se desactivará de inmediato y se <strong>eliminará definitivamente en 30 días</strong>: nombre, correo, teléfono, fotos, documentos, ubicaciones y mensajes. Las órdenes de trabajo y los pagos se conservan sin tus datos personales. Si fue un error, contacta a soporte dentro de ese plazo.
            </p>
            <div className="pc-aviso-peligro">
              <Info size={16} />
              <span>Para confirmar, escribe tu correo electrónico (<strong>{user?.email}</strong>):</span>
            </div>
            <label className="pc-campo">
              <input
                type="text"
                placeholder={user?.email || 'Escribe tu correo...'}
                value={deleteConfirmEmail}
                onChange={(e) => setDeleteConfirmEmail(e.target.value)}
                aria-label="Escribe tu correo para confirmar"
              />
            </label>
            {deleteError && <div className="pc-error">{deleteError}</div>}
            <div className="pc-modal-acciones">
              <button type="button" className="pc-btn-secundario" onClick={() => setIsDeleteModalOpen(false)} disabled={deletingAccount}>
                Cancelar
              </button>
              <button
                type="button"
                className="pc-btn-peligro"
                onClick={handleConfirmDeleteAccount}
                disabled={deletingAccount || deleteConfirmEmail !== user?.email}
              >
                {deletingAccount ? 'Eliminando…' : 'Sí, eliminar cuenta'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: CAMBIAR FOTO ── */}
      {isPhotoMenuOpen && (
        <div className="pc-modal-velo" onClick={() => setIsPhotoMenuOpen(false)}>
          <div className="pc-modal is-chico" onClick={e => e.stopPropagation()} role="dialog" aria-label="Actualizar imagen">
            <h3 className="pc-modal-titulo">
              {uploadTargetRef.current === 'cover_picture' ? 'Cambiar portada' : 'Cambiar foto de perfil'}
            </h3>
            <div className="pc-opciones">
              <button type="button" className="pc-opcion" onClick={() => selectPhotoSource('camera')}>
                <span className="pc-ico is-naranja"><Camera size={16} /></span> Tomar foto con la cámara
              </button>
              <button type="button" className="pc-opcion" onClick={() => selectPhotoSource('gallery')}>
                <span className="pc-ico is-naranja"><ImageIcon size={16} /></span> Elegir de la galería
              </button>
              <button type="button" className="pc-btn-secundario" onClick={() => setIsPhotoMenuOpen(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* Entradas ocultas para subir imágenes */}
      <input
        type="file"
        ref={cameraRef}
        accept="image/*"
        capture="environment"
        style={{ display: 'none' }}
        onChange={(e) => handleFileUpload(e, uploadTargetRef.current)}
      />
      <input
        type="file"
        ref={galleryRef}
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => handleFileUpload(e, uploadTargetRef.current)}
      />
    </div>
  );
};

export default PerfilCliente;
