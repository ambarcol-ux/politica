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

Cada cuenta tiene su propia campaña: los datos se separan por usuario.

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

## Pendientes (lo que falta para producción)

- **Página pública del QR:** cualquiera con el enlace puede consultar si una cédula está en la base (ve el primer nombre). Falta limitar intentos por IP y, si se quiere, pedir un código del evento.
- **Equipo de campaña:** hoy cada cuenta ve solo sus datos. Falta que varias personas (coordinadores, digitadores) trabajen sobre la misma campaña con permisos por rol.
- **Importar y exportar votantes** desde Excel/CSV.
- **Día de elecciones:** testigos por mesa, reporte de resultados y transporte.
- **Tratamiento de datos personales:** autorización de los votantes (Ley 1581 de 2012), política de privacidad y términos (los enlaces del aviso de cookies son de ejemplo).
- **Limpiar la plantilla:** quitar lo que no se use (demo de IA, subida de archivos, procesadores de pago que sobren) y configurar el correo de verificación.
- **Despliegue:** `wasp deploy` a Fly.io o Railway, o `wasp build` en cualquier servidor con PostgreSQL.
