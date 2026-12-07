// Roles de Agente Market: 0 Root, 4 Cliente particular, 6 Técnico independiente,
// 7 Contratista / Líder, 8 Técnico de cuadrilla, 9 Técnico de cuadrilla con acceso a la red.
// (Los roles 1-3 son de Agente Solutions, la app interna; el 5 ya no existe.)
export const ROLES_RED = [4, 6, 7, 8, 9];

export const esRoot = (user) => Number(user?.role_id) === 0;
export const esRed = (user) => ROLES_RED.includes(Number(user?.role_id));
// Técnicos de la red: 6 Técnico independiente, 7 Contratista (técnico con una cuadrilla a su cargo),
// 8 Técnico de cuadrilla (solo recibe lo que le asigna su contratista) y 9 Técnico de cuadrilla con acceso a la red
export const ROLES_TECNICO_RED = [6, 7, 8, 9];
// Ven el Mercado abierto y cotizan (el 8 no)
export const ROLES_QUE_COTIZAN = [6, 7, 9];
// Todos los que trabajan como técnicos
export const ROLES_TECNICO = [...ROLES_TECNICO_RED];
// Clientes de la red: 4 Cliente particular
export const ROLES_CLIENTE_RED = [4];

// Solo los técnicos de la red editan reportes; los demás roles de la red los consultan
export const esTecnicoRed = (user) => ROLES_TECNICO_RED.includes(Number(user?.role_id));
// El contratista es un técnico con cuadrilla: además de lo del técnico, administra a su equipo
export const esContratista = (user) => Number(user?.role_id) === 7;
// Clientes de la red: Reportes, Cotizaciones y Levantamientos comparten un botón del menú
export const usaSelectorRed = (user) => ROLES_CLIENTE_RED.includes(Number(user?.role_id));
// Ve el Mercado y cotiza: el técnico de cuadrilla (8) no, su contratista le asigna los trabajos
export const cotizaEnRed = (user) => ROLES_QUE_COTIZAN.includes(Number(user?.role_id));
// Técnico de cuadrilla (8, y 9 con acceso a la red)
export const esCuadrilla = (user) => [8, 9].includes(Number(user?.role_id));
// Quedó sin cuadrilla (lo quitaron o no aceptaron su registro): solo ve su pantalla de opciones
export const estaSinCuadrilla = (user) => ['sin_cuadrilla', 'rechazado_cuadrilla'].includes(user?.approval_status);
