// src/components/Legal/Soporte.jsx  (ruta pública: ver App.jsx)
// Página pública de soporte: es la "URL de soporte" de la ficha en App Store (y sirve para Google Play).
// IMPORTANTE: esta ruta debe abrir SIN iniciar sesión (fuera de cualquier ruta protegida).

import { Link } from "react-router-dom";
import { Mail, Phone, Clock, Send, ChevronDown, HelpCircle, UserCog } from "lucide-react";
import LegalLayout from "./LegalLayout";

const CORREO = "contacto@agentesolutions.com.mx";
const TELEFONO = "999 242 6030";

const PREGUNTAS = [
  {
    p: "No puedo iniciar sesión",
    r: 'En la pantalla de inicio toque "¿Olvidaste tu contraseña?" para recibir un enlace por correo. Si se registró con Google o Apple, entre con el mismo botón que usó al crear la cuenta.',
  },
  {
    p: "No me llegó el correo de verificación",
    r: "Revise la carpeta de spam o promociones. Si no aparece, escríbanos desde el correo con el que se registró y lo activamos.",
  },
  {
    p: "¿Cómo pido un servicio?",
    r: "Registre su propiedad, cree un reporte con fotos y una descripción del problema, y espere las cotizaciones de los técnicos. Elija la que más le convenga y acuerde la fecha y hora de la visita.",
  },
  {
    p: "No recibo notificaciones",
    r: "Revise que las notificaciones de Agente Solutions estén permitidas en Ajustes del teléfono. Cierre sesión y vuelva a entrar para registrar el dispositivo otra vez.",
  },
  {
    p: "Tengo un problema con un trabajo o con un técnico",
    r: "Escríbanos con el nombre de la propiedad, la fecha del trabajo y lo que pasó. Si tiene fotos, inclúyalas.",
  },
];

export default function Soporte() {
  const asunto = encodeURIComponent("Soporte - Agente Solutions");
  const cuerpo = encodeURIComponent(
    "Nombre:\nCorreo de la cuenta:\nTeléfono:\nDispositivo (iPhone / Android / web):\n\nDescriba el problema:\n"
  );

  return (
    <LegalLayout
      eyebrow="Centro de ayuda"
      titulo="Soporte"
      meta="Agente Solutions · Jorge Ernesto Vallarta Sosa"
      subtitulo={
        <>
          ¿Necesita ayuda con la aplicación Agente Solutions (iPhone, Android o app.agentesolutions.com.mx)?
          Estamos para apoyarle.
        </>
      }
    >
      <div className="lg-stack">
        <section className="lg-card">
          <h2 className="lg-h2">
            <span className="lg-ico">
              <Mail size={18} />
            </span>
            Contacto
          </h2>

          <div className="lg-contactos">
            <div className="lg-contacto">
              <span className="lg-ico">
                <Mail size={16} />
              </span>
              <div>
                <span className="lg-contacto-label">Correo</span>
                <a className="lg-link lg-contacto-valor" href={`mailto:${CORREO}`}>
                  {CORREO}
                </a>
              </div>
            </div>
            <div className="lg-contacto">
              <span className="lg-ico">
                <Phone size={16} />
              </span>
              <div>
                <span className="lg-contacto-label">Teléfono</span>
                <a className="lg-link lg-contacto-valor" href={`tel:${TELEFONO.replace(/\s/g, "")}`}>
                  {TELEFONO}
                </a>
              </div>
            </div>
            <div className="lg-contacto">
              <span className="lg-ico">
                <Clock size={16} />
              </span>
              <div>
                <span className="lg-contacto-label">Horario de atención</span>
                <span className="lg-contacto-valor">Lunes a viernes de 9:00 a 18:00</span>
                <span className="lg-muted">Hora del centro de México</span>
              </div>
            </div>
          </div>

          <div className="lg-btns">
            <a className="lg-btn" href={`mailto:${CORREO}?subject=${asunto}&body=${cuerpo}`}>
              <Send size={16} /> Escribir a soporte
            </a>
            <a className="lg-btn is-secundario" href={`tel:${TELEFONO.replace(/\s/g, "")}`}>
              <Phone size={16} /> Llamar
            </a>
          </div>
          <p className="lg-muted">Respondemos en un máximo de 2 días hábiles.</p>
        </section>

        <section className="lg-card">
          <h2 className="lg-h2">
            <span className="lg-ico">
              <HelpCircle size={18} />
            </span>
            Preguntas frecuentes
          </h2>
          {PREGUNTAS.map(({ p, r }) => (
            <details key={p} className="lg-faq">
              <summary>
                {p}
                <ChevronDown size={18} className="lg-faq-chevron" />
              </summary>
              <div className="lg-faq-resp">{r}</div>
            </details>
          ))}
        </section>

        <section className="lg-card">
          <h2 className="lg-h2">
            <span className="lg-ico">
              <UserCog size={18} />
            </span>
            Su cuenta y sus datos
          </h2>
          <ul className="lg-list">
            <li>
              <Link className="lg-link" to="/privacidad">
                Aviso de privacidad
              </Link>
            </li>
            <li>
              <Link className="lg-link" to="/eliminar-cuenta">
                Eliminar cuenta y datos
              </Link>
            </li>
          </ul>
        </section>
      </div>
    </LegalLayout>
  );
}
