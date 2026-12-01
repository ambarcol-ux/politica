# Política — software de gestión de campaña

Aplicación web para organizar una campaña política: base de votantes, líderes con metas de votos, eventos con registro de asistencia por QR y un tablero con el avance.

Está construida sobre la plantilla [Open SaaS](https://github.com/wasp-lang/open-saas) (versión `wasp-v0.26-template`, licencia MIT), que usa [Wasp](https://wasp.sh): React + Node.js + Prisma + PostgreSQL. La plantilla ya trae inicio de sesión, panel de administración, pagos y la página de inicio.

## Estructura

```
boceto-asistencia.html   Boceto original del módulo de asistencia por QR
app/                     La aplicación (proyecto Wasp)
  main.wasp.ts           Configuración: rutas, autenticación, semillas
  schema.prisma          Modelos de base de datos (Leader, Voter, CampaignEvent, EventAttendance)
  src/campaign/          Módulo de campaña (lo nuevo)
  src/server/scripts/campaignSeeds.ts   Datos de ejemplo
```

## Qué hace hoy

| Pantalla | Ruta | Qué permite |
|---|---|---|
| Resumen | `/campana` | Total de votantes, confirmados, votos ya emitidos, avance de cada líder contra su meta y barrios con más votantes |
| Votantes | `/campana/votantes` | Registrar votantes (cédula, nombre, teléfono, barrio, puesto, mesa, líder), buscar, filtrar y cambiar estado o líder en la misma tabla |
| Líderes | `/campana/lideres` | Crear líderes con zona, meta de votos y a quién responden (pirámide) |
| Eventos | `/campana/eventos` | Crear eventos; cada uno genera su QR. Abrir o cerrar el registro |
| Asistencia | `/campana/eventos/:id` | QR grande para proyectar o imprimir, lista de asistentes y descarga en CSV |
| Registro por QR | `/e/:id` | Página pública, sin iniciar sesión: el asistente escribe su cédula. Si no está en la base, deja nombre, teléfono y barrio, y queda registrado como votante |

### Varias campañas y equipos

La app sirve a varias campañas a la vez. Los votantes, líderes y eventos pertenecen a una **campaña**, y solo los ven sus miembros. Cada miembro entra con su propio correo y tiene un rol:

| Rol | Puede |
|---|---|
| Dueño | Todo: datos de la campaña, equipo, votantes, líderes y eventos |
| Coordinador | Votantes, líderes y eventos. Agrega o quita digitadores y líderes |
| Digitador | Registrar y actualizar votantes. No borra ni ve eventos |
| Líder | Ver y registrar solo a los votantes de su grupo |

- Quien entra sin campaña ve el formulario "Crea tu campaña" y queda como dueño.
- El dueño o un coordinador agrega gente en **Equipo y ajustes**. Si el correo no tiene cuenta, se crea con una contraseña temporal que se muestra una sola vez (no depende del envío de correos).
- Una persona puede estar en varias campañas y cambia de una a otra con el selector del encabezado.
- Cada votante guarda quién lo registró. Los que llegan por el QR quedan como "QR del evento".
- Los permisos se verifican en el servidor, en `app/src/campaign/access.ts`.

### Links de líderes

- **Invitación de líder** (`/lider/:código`): el dueño o un coordinador la genera en **Líderes** con el nombre y la cédula de la persona. Solo funciona con esa cédula, se usa una vez, vence a los 7 días y se bloquea tras 5 intentos con otra cédula. Si un simpatizante la recibe reenviada, la app le pide el link de su líder.
- El líder inscrito queda **pendiente** hasta que lo aprueben. Opciones: **Aprobar**, **Rechazar** o **Era un votante** (pasa a votantes con sus datos, asignado al líder al que iba a responder).
- **Link del líder** (`/r/:código`): cada líder tiene uno, con QR y botón de WhatsApp. Quien se registra ahí queda asignado a ese líder. Si la cédula ya estaba registrada no se reasigna. El link se puede cambiar si se filtra.
- Los formularios públicos (link del líder, invitación y QR de evento) piden autorización de datos (Ley 1581). Cada votante guarda su origen y la fecha de autorización.

## Cómo correrla en tu computador

Requisitos: Node.js 24.22.1 o superior, npm 11.11 o superior y Docker (para la base de datos).

```bash
npm i -g @wasp.sh/wasp-cli@0.26.1
```

```bash
cd app
cp .env.server.example .env.server
cp .env.client.example .env.client
```

En una terminal, levanta la base de datos:

```bash
wasp start db
```

En otra terminal:

```bash
wasp db migrate-dev
```

```bash
wasp db seed seedCampaignDemo
```

```bash
wasp start
```

Abre http://localhost:3000 e inicia sesión con **demo@campana.test** / **demo12345**. Esa cuenta trae 180 votantes, 5 líderes y 3 eventos de ejemplo.

## Despliegue en Vercel

Todo vive en un solo proyecto de Vercel:

- `scripts/vercel-build.sh` instala Node 24 y Wasp, compila la app y deja el cliente en `app/.wasp/out/web-app/build`.
- `api/index.mjs` es una función de Vercel que corre el servidor de Wasp (Express). `vercel.json` le manda todo lo que llega a `/api/*`.
- La base de datos es el proyecto **politica** de Supabase, en el esquema `politica`, al que se entra con el usuario `politica_app`. Las tablas no quedan en `public`, así que la API pública de Supabase no las expone.

Variables que hay que definir en Vercel:

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | Conexión al pooler de Supabase: `postgresql://politica_app.<ref>:<clave>@<pooler>:6543/postgres?schema=politica&pgbouncer=true&connection_limit=1` |
| `JWT_SECRET` | Texto aleatorio largo |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` | Correo real (verificación de cuenta, recuperar clave). Sin ellas no salen correos |

Las demás integraciones de la plantilla (pagos, IA, S3, analítica) usan valores de ejemplo definidos en `api/index.mjs` hasta que se configuren.

Limitaciones de correr en funciones: los jobs programados de Wasp (pg-boss) no se ejecutan. Las migraciones nuevas se aplican a mano con `prisma migrate deploy` usando la conexión directa.

## Pendientes (lo que falta para producción)

- **Página pública del QR:** cualquiera con el enlace puede consultar si una cédula está en la base (ve el primer nombre). Falta limitar intentos por IP y, si se quiere, pedir un código del evento.
- **Importar y exportar votantes** desde Excel/CSV.
- **Día de elecciones:** testigos por mesa, reporte de resultados y transporte.
- **Tratamiento de datos personales:** autorización de los votantes (Ley 1581 de 2012), política de privacidad y términos (los enlaces del aviso de cookies son de ejemplo).
- **Limpiar la plantilla:** quitar lo que no se use (demo de IA, subida de archivos, procesadores de pago que sobren) y configurar el correo de verificación.
- **Despliegue:** `wasp deploy` a Fly.io o Railway, o `wasp build` en cualquier servidor con PostgreSQL.
