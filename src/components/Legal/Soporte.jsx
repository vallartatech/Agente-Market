// src/components/Legal/Soporte.jsx  (ruta pública: ver App.jsx)
// Página pública de soporte: es la "URL de soporte" de la ficha en App Store (y sirve para Google Play).
// IMPORTANTE: esta ruta debe abrir SIN iniciar sesión (fuera de cualquier ruta protegida).

const CORREO = "contacto@agentesolutions.com.mx";
const TELEFONO = "999 242 6030";

const C = {
  bg: "#111111",
  texto: "#f3f4f6",
  suave: "#9ca3af",
  naranja: "#FF6600",
  borde: "#2a2a2a",
};

const s = {
  wrap: { background: C.bg, minHeight: "100vh", width: "100%" },
  page: {
    maxWidth: 860,
    margin: "0 auto",
    padding: "40px 16px 80px",
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
    lineHeight: 1.7,
    color: C.texto,
    fontSize: 16,
  },
  h1: { fontSize: "clamp(26px, 5.5vw, 40px)", fontWeight: 900, margin: "0 0 4px", letterSpacing: 1 },
  sub: { color: C.suave, fontWeight: 600, margin: "0 0 24px" },
  h2: { color: C.naranja, fontSize: 22, fontWeight: 800, margin: "36px 0 10px" },
  ul: { paddingLeft: 22, margin: "8px 0" },
  li: { marginBottom: 8 },
  a: { color: C.naranja, textDecoration: "none", fontWeight: 700 },
  caja: {
    border: `1px solid ${C.borde}`,
    borderRadius: 12,
    padding: "14px 18px",
    margin: "12px 0",
    background: "#181818",
  },
  boton: {
    display: "inline-block",
    marginTop: 12,
    marginRight: 12,
    padding: "12px 22px",
    borderRadius: 999,
    background: C.naranja,
    color: "#fff",
    fontWeight: 800,
    textDecoration: "none",
  },
  volver: { display: "inline-block", marginTop: 40, color: C.suave, textDecoration: "none" },
};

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
  const mail = (
    <a style={s.a} href={`mailto:${CORREO}`}>
      {CORREO}
    </a>
  );

  return (
    <div style={s.wrap}>
      <main style={s.page}>
        <h1 style={s.h1}>SOPORTE</h1>
        <p style={s.sub}>Agente Solutions · Jorge Ernesto Vallarta Sosa</p>

        <p>
          ¿Necesita ayuda con la aplicación <strong>Agente Solutions</strong> (iPhone, Android o
          app.agentesolutions.com.mx)? Estamos para apoyarle.
        </p>

        <h2 style={s.h2}>Contacto</h2>
        <div style={s.caja}>
          <div>
            <strong>Correo:</strong> {mail}
          </div>
          <div>
            <strong>Teléfono:</strong>{" "}
            <a style={s.a} href={`tel:${TELEFONO.replace(/\s/g, "")}`}>
              {TELEFONO}
            </a>
          </div>
          <div>
            <strong>Horario de atención:</strong> lunes a viernes de 9:00 a 18:00 (hora del centro de México)
          </div>
        </div>
        <a style={s.boton} href={`mailto:${CORREO}?subject=${asunto}&body=${cuerpo}`}>
          Escribir a soporte
        </a>
        <p style={{ color: C.suave, marginTop: 12 }}>Respondemos en un máximo de 2 días hábiles.</p>

        <h2 style={s.h2}>Preguntas frecuentes</h2>
        {PREGUNTAS.map(({ p, r }) => (
          <div key={p} style={s.caja}>
            <strong>{p}</strong>
            <div style={{ color: C.suave }}>{r}</div>
          </div>
        ))}

        <h2 style={s.h2}>Su cuenta y sus datos</h2>
        <ul style={s.ul}>
          <li style={s.li}>
            <a style={s.a} href="/privacidad">
              Aviso de privacidad
            </a>
          </li>
          <li style={s.li}>
            <a style={s.a} href="/eliminar-cuenta">
              Eliminar cuenta y datos
            </a>
          </li>
        </ul>

        <a style={s.volver} href="/">
          ← Volver al inicio
        </a>
      </main>
    </div>
  );
}
