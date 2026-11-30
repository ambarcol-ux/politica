import type { HealthCheck } from "wasp/server/api";

// GET /salud (o /api/salud en Vercel): confirma que el servidor arrancó y que
// la base de datos responde. No devuelve datos de la campaña.
export const healthCheck: HealthCheck = async (_req, res, context) => {
  try {
    await context.entities.User.count({ take: 1 });
    res.json({ ok: true, db: "ok" });
  } catch (error) {
    console.error("Health check: la base de datos no responde", error);
    res.status(503).json({ ok: false, db: "error" });
  }
};
