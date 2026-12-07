// src/components/Legal/PoliticaPrivacidad.jsx  (ruta pública: ver App.jsx)
// Aviso de Privacidad público de la app Agente Solutions.
// IMPORTANTE: esta ruta debe abrir SIN iniciar sesión (fuera de cualquier ruta protegida).

import { Link } from "react-router-dom";
import LegalLayout from "./LegalLayout";

const EMPRESA = {
  responsable: "Jorge Ernesto Vallarta Sosa",
  nombreComercial: "Agente Solutions",
  domicilio:
    "Calle 69 #273 por 48 y 46, Unidad Habitacional Cordemex, C.P. 97115, Mérida, Yucatán, México",
  correo: "contacto@agentesolutions.com.mx",
  telefono: "999 242 6030",
  encargadaDatos: "Tania A. García Montero, Asistente de Dirección",
  telefonoEncargada: "999 110 0088",
  url: "app.agentesolutions.com.mx/privacidad",
  ultimaActualizacion: "26 de noviembre de 2026",
};

export default function PoliticaPrivacidad() {
  const e = EMPRESA;
  const mail = (
    <a className="lg-link" href={`mailto:${e.correo}`}>
      {e.correo}
    </a>
  );

  return (
    <LegalLayout
      eyebrow="Documento legal"
      titulo="Aviso de privacidad"
      subtitulo="Cómo recabamos, usamos y protegemos sus datos personales en Agente Solutions."
      meta={`${e.nombreComercial} · Última actualización: ${e.ultimaActualizacion}`}
    >
      <div className="lg-grid con-indice">
        <aside className="lg-indice" aria-label="Contenido">
          <div className="lg-indice-titulo">Contenido</div>
          <ol>
            <li>
              <a href="#s1">
                <span>1</span>
                Responsable
              </a>
            </li>
            <li>
              <a href="#s2">
                <span>2</span>
                A quién aplica
              </a>
            </li>
            <li>
              <a href="#s3">
                <span>3</span>
                Datos que recabamos
              </a>
            </li>
            <li>
              <a href="#s4">
                <span>4</span>
                Para qué usamos sus datos
              </a>
            </li>
            <li>
              <a href="#s5">
                <span>5</span>
                Con quién compartimos sus datos
              </a>
            </li>
            <li>
              <a href="#s6">
                <span>6</span>
                Permisos del dispositivo
              </a>
            </li>
            <li>
              <a href="#s7">
                <span>7</span>
                Conservación y seguridad
              </a>
            </li>
            <li>
              <a href="#s8">
                <span>8</span>
                Sus derechos ARCO
              </a>
            </li>
            <li>
              <a href="#s9">
                <span>9</span>
                Eliminación de cuenta
              </a>
            </li>
            <li>
              <a href="#s10">
                <span>10</span>
                Menores de edad
              </a>
            </li>
            <li>
              <a href="#s11">
                <span>11</span>
                Cambios a este aviso
              </a>
            </li>
            <li>
              <a href="#s12">
                <span>12</span>
                Autoridad
              </a>
            </li>
          </ol>
        </aside>

        <div className="lg-stack">
          <section className="lg-card" id="s1">
            <h2 className="lg-h2">
              <span className="lg-ico">1</span>
              Responsable
            </h2>
            <p>
              <strong>{e.responsable}</strong>, con nombre comercial <strong>{e.nombreComercial}</strong>{" "}
              ("nosotros"), con domicilio en {e.domicilio}, es responsable del tratamiento de los datos
              personales que se recaban a través de la aplicación móvil y el sitio web {e.nombreComercial}{" "}
              (app.agentesolutions.com.mx), conforme a la Ley Federal de Protección de Datos Personales en
              Posesión de los Particulares.
            </p>
            <div className="lg-nota">
              <strong>Contacto de privacidad</strong>
              <br />
              Encargada de datos personales: {e.encargadaDatos} · Tel. {e.telefonoEncargada}
              <br />
              Correo: {mail} · Tel. {e.telefono}
            </div>
          </section>

          <section className="lg-card" id="s2">
            <h2 className="lg-h2">
              <span className="lg-ico">2</span>
              A quién aplica
            </h2>
            <ul className="lg-list">
              <li>Clientes que se registran por sí mismos en la aplicación.</li>
              <li>
                Personal y colaboradores a quienes asignamos una cuenta: administradores, técnicos, técnicos de
                red, técnicos de cuadrilla, encargados de cuadrilla y agentes inmobiliarios.
              </li>
            </ul>
          </section>

          <section className="lg-card" id="s3">
            <h2 className="lg-h2">
              <span className="lg-ico">3</span>
              Datos que recabamos
            </h2>
            <ul className="lg-list">
              <li>
                <strong>Identificación y contacto:</strong> nombre, correo electrónico, teléfono, fecha de
                nacimiento, foto de perfil, domicilio o dirección del servicio, usuario y contraseña
                (almacenada de forma cifrada). En el caso de técnicos, también sus especialidades.
              </li>
              <li>
                <strong>Técnicos de la red, encargados y técnicos de cuadrilla:</strong> RFC, razón social,
                banco, titular y CLABE interbancaria (el RFC y la CLABE se almacenan cifrados); copia de
                identificación oficial (INE), comprobante de domicilio, constancia de antecedentes penales,
                diplomas o constancias de cursos, y currículum (estudios, experiencia y presentación).
              </li>
              <li>
                <strong>Inmuebles y servicios:</strong> direcciones, zonas, áreas, equipos registrados, órdenes
                de trabajo, cotizaciones, reportes, comprobantes de gastos, calificaciones y reseñas, y códigos
                QR de acceso a inmuebles.
              </li>
              <li>
                <strong>Fotografías, videos y documentos</strong> que el usuario captura con la cámara o
                adjunta desde su dispositivo como evidencia de los trabajos o de los inmuebles.
              </li>
              <li>
                <strong>Ubicación precisa:</strong> se usa al registrar una propiedad o un trabajo y, para el
                personal que lo autoriza expresamente, para mostrar su posición al equipo mientras la
                aplicación está abierta. <strong>La ubicación no se recaba en segundo plano.</strong>
              </li>
              <li>
                <strong>Notificaciones:</strong> identificador de notificaciones del dispositivo, para enviar
                avisos de trabajos y alarmas.
              </li>
              <li>
                <strong>Datos de pago:</strong> los pagos se procesan a través de MercadoPago. No almacenamos
                el número completo de la tarjeta; conservamos el folio, monto, fecha y estado de la
                transacción, y la información que MercadoPago nos devuelve, como el nombre del titular y los
                últimos 4 dígitos de la tarjeta.
              </li>
              <li>
                <strong>Mensajes:</strong> mensajes de chat y archivos adjuntos que intercambian clientes,
                técnicos y personal dentro de la aplicación.
              </li>
              <li>
                <strong>Conversación con el asistente de ayuda:</strong> las preguntas que usted le hace al
                asistente con inteligencia artificial y sus respuestas. Se guardan 30 días para que pueda
                retomarlas y después se borran; usted puede borrarlas antes con el botón “Nueva conversación”.
              </li>
              <li>
                <strong>Datos técnicos:</strong> dirección IP, navegador o tipo de dispositivo, sistema
                operativo, fecha y hora de acceso y registros necesarios para el funcionamiento y la seguridad
                del servicio.
              </li>
            </ul>
            <p>
              No solicitamos datos sobre origen étnico, estado de salud, creencias religiosas o filosóficas,
              opiniones políticas ni preferencias sexuales.
            </p>
            <div className="lg-nota">
              <strong>Datos financieros, de identificación y antecedentes</strong>
              <br />
              La CLABE y los datos bancarios son datos financieros; la INE es una identificación oficial; y la
              constancia de antecedentes penales es información especialmente delicada. Solo se solicitan a
              técnicos de la red, encargados y técnicos de cuadrilla, y su tratamiento requiere su{" "}
              <strong>consentimiento expreso</strong>, que se otorga marcando la casilla correspondiente al
              completar su perfil profesional. Se almacenan en un área privada, el RFC y la CLABE de forma
              cifrada, y solo el personal administrativo autorizado tiene acceso.
            </div>
          </section>

          <section className="lg-card" id="s4">
            <h2 className="lg-h2">
              <span className="lg-ico">4</span>
              Para qué usamos sus datos
            </h2>
            <p>
              <strong>Finalidades principales</strong> (necesarias para prestar el servicio):
            </p>
            <ul className="lg-list">
              <li>Crear y administrar cuentas y controlar el acceso según el rol asignado.</li>
              <li>
                Recibir, asignar, dar seguimiento y cerrar solicitudes, órdenes de trabajo, cotizaciones y
                servicios.
              </li>
              <li>
                Registrar evidencia (fotografías, videos y ubicación) de los trabajos realizados.
              </li>
              <li>Mostrar ubicaciones en mapas y coordinar al personal en campo.</li>
              <li>Enviar notificaciones sobre trabajos, asignaciones y alarmas.</li>
              <li>Procesar y registrar pagos.</li>
              <li>
                En el caso de técnicos de la red, encargados y técnicos de cuadrilla: verificar su identidad y
                domicilio (INE y comprobante de domicilio), evaluar su idoneidad y la seguridad de los
                clientes antes de aceptarlos en la red (antecedentes penales, diplomas y currículum), emitir o
                recibir comprobantes fiscales (RFC y razón social) y pagarles por los trabajos realizados
                (banco, titular y CLABE).
              </li>
              <li>Comunicarnos con usted sobre su cuenta o sus servicios.</li>
              <li>Mantener la seguridad de la aplicación y prevenir usos indebidos.</li>
            </ul>
            <p>
              <strong>Finalidades secundarias</strong> (opcionales):
            </p>
            <ul className="lg-list">
              <li>Enviar información sobre nuevos servicios o promociones.</li>
              <li>Evaluar la calidad del servicio mediante encuestas.</li>
            </ul>
            <p>
              Si no desea que sus datos se usen para las finalidades secundarias, escríbanos a {mail}. Esto no
              afectará el servicio que recibe.
            </p>
          </section>

          <section className="lg-card" id="s5">
            <h2 className="lg-h2">
              <span className="lg-ico">5</span>
              Con quién compartimos sus datos
            </h2>
            <p>
              No vendemos ni rentamos sus datos personales. Para operar la aplicación utilizamos proveedores
              que tratan datos por nuestra cuenta:
            </p>
            <ul className="lg-list">
              <li>
                <strong>Google Maps (Google LLC):</strong> visualización de mapas y ubicaciones.
              </li>
              <li>
                <strong>OneSignal:</strong> envío de notificaciones push.
              </li>
              <li>
                <strong>MercadoPago:</strong> procesamiento de pagos; recibe directamente los datos de pago que
                usted captura.
              </li>
              <li>
                <strong>Google reCAPTCHA:</strong> protección contra registros y accesos automatizados.
              </li>
              <li>
                <strong>Cloudinary:</strong> almacenamiento de fotografías, videos y archivos de evidencia,
                comprobantes y adjuntos de chat.
              </li>
              <li>
                <strong>Railway:</strong> hospedaje en la nube de la aplicación, su base de datos y documentos
                privados (como INE y comprobantes de los técnicos).
              </li>
              <li>
                <strong>Anthropic:</strong> modelo de inteligencia artificial (Claude) del asistente de ayuda.
                Recibe sus preguntas y, solo cuando usted pregunta por ellos, datos de su cuenta necesarios para
                responder: nombre y colonia de sus propiedades, el inventario de equipos e instalaciones
                registrado en ellas (con sus fotos), sus trabajos y sus precios, los nombres de los técnicos que
                le atendieron, sus citas y las cotizaciones del Mercado. No recibe su teléfono,
                correo, CURP, ubicación GPS, datos bancarios ni los datos de sus tarjetas o pagos.
              </li>
            </ul>
            <p>
              Algunos de estos proveedores pueden estar ubicados fuera de México y tratan los datos conforme a
              sus propias políticas de privacidad. También podremos compartir datos cuando lo requiera una
              autoridad competente conforme a la ley.
            </p>
          </section>

          <section className="lg-card" id="s6">
            <h2 className="lg-h2">
              <span className="lg-ico">6</span>
              Permisos del dispositivo
            </h2>
            <p>
              La aplicación puede solicitar acceso a la <strong>ubicación</strong>, la{" "}
              <strong>cámara</strong>, las <strong>fotos, videos y archivos</strong> y las{" "}
              <strong>notificaciones</strong>. Cada permiso se solicita solo cuando se necesita para una
              función y puede retirarse en cualquier momento desde la configuración del dispositivo; algunas
              funciones podrían dejar de estar disponibles.
            </p>
          </section>

          <section className="lg-card" id="s7">
            <h2 className="lg-h2">
              <span className="lg-ico">7</span>
              Conservación y seguridad
            </h2>
            <p>
              Conservamos los datos mientras la cuenta esté activa. Si usted solicita eliminar su cuenta, sus
              datos se eliminan o anonimizan 30 días después de la solicitud. Se conservan, sin vincularse a su
              nombre: los registros de pagos (monto, fecha, estado y folio), sin su correo ni datos de la
              tarjeta, como registro contable de la empresa; los comprobantes de gastos, como documentos
              fiscales de la empresa; y las fotografías y videos de evidencia de trabajos y de inmuebles, como
              historial de los servicios (ver{" "}
              <Link className="lg-link" to="/eliminar-cuenta">
                Eliminar cuenta y datos
              </Link>
              ). Aplicamos
              medidas de seguridad administrativas, técnicas y físicas, como conexión cifrada (HTTPS),
              contraseñas cifradas y control de acceso por roles.
            </p>
          </section>

          <section className="lg-card" id="s8">
            <h2 className="lg-h2">
              <span className="lg-ico">8</span>
              Sus derechos ARCO
            </h2>
            <p>
              Usted puede <strong>Acceder</strong> a sus datos, <strong>Rectificarlos</strong>,{" "}
              <strong>Cancelarlos</strong> u <strong>Oponerse</strong> a su uso, así como revocar su
              consentimiento o limitar su uso. Envíe su solicitud a {mail} indicando:
            </p>
            <ul className="lg-list">
              <li>Su nombre y un medio para responderle.</li>
              <li>Copia de una identificación oficial.</li>
              <li>La descripción clara de lo que solicita.</li>
              <li>Cualquier documento que ayude a localizar sus datos.</li>
            </ul>
            <p>Responderemos dentro de los plazos que establece la ley.</p>
          </section>

          <section className="lg-card" id="s9">
            <h2 className="lg-h2">
              <span className="lg-ico">9</span>
              Eliminación de cuenta
            </h2>
            <p>
              Puede eliminar su cuenta desde la aplicación (Perfil → <strong>"Eliminar mi Cuenta"</strong>) o
              escribiendo a {mail} con el asunto <strong>"Eliminar cuenta"</strong>. La cuenta se desactiva de
              inmediato y sus datos se eliminan o anonimizan de forma definitiva 30 días después, salvo los
              registros de pagos que debemos conservar por obligación fiscal. Consulte el detalle en{" "}
              <Link className="lg-link" to="/eliminar-cuenta">
                Eliminar cuenta y datos
              </Link>
              .
            </p>
          </section>

          <section className="lg-card" id="s10">
            <h2 className="lg-h2">
              <span className="lg-ico">10</span>
              Menores de edad
            </h2>
            <p>
              La aplicación está dirigida a personas mayores de 18 años y no recaba intencionalmente datos de
              menores de edad.
            </p>
          </section>

          <section className="lg-card" id="s11">
            <h2 className="lg-h2">
              <span className="lg-ico">11</span>
              Cambios a este aviso
            </h2>
            <p>
              Podemos actualizar este aviso. Cualquier cambio se publicará en esta misma página ({e.url}) con
              su fecha de actualización.
            </p>
          </section>

          <section className="lg-card" id="s12">
            <h2 className="lg-h2">
              <span className="lg-ico">12</span>
              Autoridad
            </h2>
            <p>
              Si considera que su derecho a la protección de datos personales ha sido vulnerado, puede acudir a
              la Secretaría Anticorrupción y Buen Gobierno, autoridad competente en la materia.
            </p>
          </section>
        </div>
      </div>
    </LegalLayout>
  );
}
