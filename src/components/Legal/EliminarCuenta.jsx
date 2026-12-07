// src/components/Legal/EliminarCuenta.jsx  (ruta pública: ver App.jsx)
// Página pública para solicitar la eliminación de cuenta y/o datos (requisito de Google Play).
// IMPORTANTE: esta ruta debe abrir SIN iniciar sesión (fuera de cualquier ruta protegida).

import { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  Smartphone,
  Globe,
  Mail,
  CalendarClock,
  Trash2,
  Archive,
  Info,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import LegalLayout from "./LegalLayout";

const CORREO = "contacto@agentesolutions.com.mx";
const TELEFONO = "999 242 6030";

// Opción 2: inicia sesión y solicita la eliminación (mismo flujo de 30 días que en la app)
function FormularioEliminar() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [verPassword, setVerPassword] = useState(false);
  const [confirmado, setConfirmado] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [exito, setExito] = useState(false);
  const [cargando, setCargando] = useState(false);

  const enviar = async (ev) => {
    ev.preventDefault();
    if (!confirmado) {
      setMensaje("Debe confirmar que entiende que, pasados 30 días, la eliminación no se puede deshacer.");
      return;
    }
    setCargando(true);
    setMensaje("");
    try {
      const api = import.meta.env.VITE_API_BASE_URL;
      const login = await axios.post(`${api}/login`, { email, password });
      const token = login.data?.token;
      if (!token) throw new Error("Sin token");
      const res = await axios.delete(`${api}/users/delete-my-account`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setExito(true);
      setMensaje(
        res.data?.message ||
          "Tu cuenta se eliminará definitivamente en 30 días. Si fue un error, contacta a soporte."
      );
    } catch (error) {
      setExito(false);
      const d = error.response?.data;
      setMensaje(d?.error || d?.message || `No se pudo procesar la solicitud. Escríbanos a ${CORREO}.`);
    } finally {
      setCargando(false);
    }
  };

  if (exito) {
    return (
      <p className="lg-alerta is-ok" role="status">
        <CheckCircle2 size={18} style={{ flex: "0 0 auto", marginTop: 3 }} />
        {mensaje}
      </p>
    );
  }

  return (
    <form onSubmit={enviar} className="lg-form">
      <input
        type="text"
        placeholder="Correo o teléfono de la cuenta"
        value={email}
        onChange={(ev) => setEmail(ev.target.value)}
        autoComplete="username"
        required
        className="lg-input"
      />
      <div className="lg-input-wrap">
        <input
          type={verPassword ? "text" : "password"}
          placeholder="Contraseña"
          value={password}
          onChange={(ev) => setPassword(ev.target.value)}
          autoComplete="current-password"
          required
          className="lg-input"
          style={{ paddingRight: 80 }}
        />
        <button type="button" onClick={() => setVerPassword(!verPassword)} className="lg-input-btn">
          {verPassword ? "Ocultar" : "Ver"}
        </button>
      </div>
      <label className="lg-check">
        <input type="checkbox" checked={confirmado} onChange={(ev) => setConfirmado(ev.target.checked)} />
        Entiendo que mi cuenta se desactiva de inmediato y que, pasados 30 días, la eliminación no se puede
        deshacer.
      </label>
      <button type="submit" disabled={cargando} className="lg-btn is-peligro">
        <Trash2 size={16} />
        {cargando ? "Procesando..." : "Eliminar mi cuenta"}
      </button>
      {mensaje && (
        <p className="lg-alerta" role="alert">
          <AlertCircle size={18} style={{ flex: "0 0 auto", marginTop: 3 }} />
          {mensaje}
        </p>
      )}
    </form>
  );
}

export default function EliminarCuenta() {
  const asunto = encodeURIComponent("Eliminar cuenta - Agente Solutions");
  const cuerpo = encodeURIComponent(
    "Solicito la eliminación de mi cuenta de Agente Solutions.\n\n" +
      "Nombre completo:\n" +
      "Correo o usuario de la cuenta:\n" +
      "Teléfono registrado:\n\n" +
      "(Si solo desea eliminar algunos datos y conservar su cuenta, indíquelo aquí.)"
  );
  const mail = (
    <a className="lg-link" href={`mailto:${CORREO}`}>
      {CORREO}
    </a>
  );

  return (
    <LegalLayout
      eyebrow="Su cuenta"
      titulo="Eliminar cuenta y datos"
      subtitulo={
        <>
          En esta página se explica cómo solicitar la eliminación de su cuenta de la aplicación Agente
          Solutions (Android y app.agentesolutions.com.mx), o la eliminación de algunos de sus datos sin
          borrar la cuenta.
        </>
      }
      meta="Agente Solutions · Jorge Ernesto Vallarta Sosa"
    >
      <div className="lg-stack">
        <section className="lg-card">
          <h2 className="lg-h2">
            <span className="lg-ico">
              <Smartphone size={18} />
            </span>
            Opción 1: desde la aplicación
          </h2>
          <ol className="lg-steps">
            <li>Inicie sesión en la aplicación Agente Solutions.</li>
            <li>
              Toque su foto de perfil para abrir su perfil. Si su perfil profesional todavía está en revisión,
              encontrará la opción en la pantalla "Completar perfil".
            </li>
            <li>
              Toque <strong>"Eliminar mi Cuenta"</strong> y confirme.
            </li>
          </ol>
        </section>

        <section className="lg-card">
          <h2 className="lg-h2">
            <span className="lg-ico">
              <Globe size={18} />
            </span>
            Opción 2: desde esta página
          </h2>
          <p>
            Ingrese el correo (o teléfono) y la contraseña de su cuenta. Su cuenta se desactivará de inmediato
            y se eliminará de forma definitiva en 30 días.
          </p>
          <FormularioEliminar />
        </section>

        <section className="lg-card">
          <h2 className="lg-h2">
            <span className="lg-ico">
              <Mail size={18} />
            </span>
            Opción 3: por correo (sin necesidad de la app)
          </h2>
          <ol className="lg-steps">
            <li>
              Envíe un correo a {mail} <strong>desde el correo registrado en su cuenta</strong>, con el asunto{" "}
              <strong>"Eliminar cuenta"</strong>.
            </li>
            <li>Incluya su nombre completo, el correo o usuario de la cuenta y su teléfono registrado.</li>
            <li>
              Si solo desea borrar algunos datos (por ejemplo, fotografías o su ubicación registrada) y
              conservar su cuenta, indique cuáles.
            </li>
            <li>
              Le confirmaremos la recepción y, si es necesario, verificaremos su identidad antes de proceder.
            </li>
          </ol>
          <div className="lg-btns">
            <a className="lg-btn" href={`mailto:${CORREO}?subject=${asunto}&body=${cuerpo}`}>
              <Mail size={16} /> Solicitar eliminación por correo
            </a>
          </div>
          <p className="lg-muted">¿Dudas? Llame al {TELEFONO}.</p>
        </section>

        <section className="lg-card">
          <h2 className="lg-h2">
            <span className="lg-ico">
              <CalendarClock size={18} />
            </span>
            Qué pasa después
          </h2>
          <ol className="lg-steps">
            <li>
              Su cuenta se <strong>desactiva de inmediato</strong> y ya no podrá iniciar sesión.
            </li>
            <li>
              Durante <strong>30 días</strong> puede cancelar la eliminación contactando a soporte, por si fue
              un error.
            </li>
            <li>
              Al cumplirse los 30 días, sus datos se <strong>eliminan de forma definitiva</strong> como se
              describe abajo.
            </li>
          </ol>
        </section>

        <div className="lg-dos-col">
          <section className="lg-card">
            <h2 className="lg-h2">
              <span className="lg-ico is-peligro">
                <Trash2 size={18} />
              </span>
              Datos que se eliminan
            </h2>
            <ul className="lg-list is-x">
              <li>
                Datos de la cuenta: nombre, correo, teléfono, fecha de nacimiento, contraseña, foto de perfil y
                de portada.
              </li>
              <li>Especialidades (en el caso de técnicos).</li>
              <li>
                En técnicos de la red, encargados y técnicos de cuadrilla: RFC, razón social, banco, titular,
                CLABE, copia de INE, comprobante de domicilio, constancia de antecedentes penales, diplomas y
                currículum.
              </li>
              <li>Ubicaciones registradas del usuario.</li>
              <li>Foto de perfil y de portada, documentos personales (KYC) y archivos adjuntos en chats.</li>
              <li>Mensajes de chat y sus adjuntos, y el texto de las reseñas que haya escrito.</li>
              <li>Sesiones, notificaciones e identificador de notificaciones del dispositivo.</li>
            </ul>
          </section>

          <section className="lg-card">
            <h2 className="lg-h2">
              <span className="lg-ico is-ok">
                <Archive size={18} />
              </span>
              Datos que se conservan
            </h2>
            <ul className="lg-list is-check">
              <li>
                <strong>Registros de pagos</strong> (monto, fecha, estado y folio): se conservan de forma
                anonimizada, sin su nombre, correo ni datos de la tarjeta, como registro contable de la
                empresa.
              </li>
              <li>
                <strong>Fotografías y videos de evidencia de trabajos y de inmuebles:</strong> se conservan sin
                vincularse a su nombre, como historial de los servicios.
              </li>
              <li>
                <strong>Comprobantes de gastos</strong> registrados en los servicios: se conservan como
                documentos fiscales de la empresa.
              </li>
              <li>
                <strong>Órdenes de trabajo, reportes y calificaciones numéricas:</strong> se conservan de forma{" "}
                <strong>anonimizada</strong> (aparecen como "Usuario eliminado", sin datos que lo identifiquen)
                como historial de los servicios.
              </li>
              <li>
                <strong>Propiedades:</strong> la dirección y la foto de fachada de los inmuebles atendidos se
                conservan, desvinculadas de su nombre, como historial de servicio del inmueble.
              </li>
              <li>
                <strong>Empresas:</strong> si usted es dueño de una empresa registrada en la app, se elimina su
                información personal, pero la empresa y la información de sus demás usuarios se conservan.
              </li>
              <li>
                <strong>Copias de seguridad:</strong> los datos eliminados pueden permanecer en respaldos hasta
                por <strong>90 días</strong>, después de los cuales se borran de forma definitiva.
              </li>
            </ul>
          </section>
        </div>

        <section className="lg-card">
          <h2 className="lg-h2">
            <span className="lg-ico">
              <Info size={18} />
            </span>
            Más información
          </h2>
          <p>
            Consulte nuestro{" "}
            <Link className="lg-link" to="/privacidad">
              Aviso de Privacidad
            </Link>
            .
          </p>
        </section>
      </div>
    </LegalLayout>
  );
}
