// Función de Vercel que sirve el servidor de Wasp (Express) bajo /api.
// vercel.json reescribe /api/* hacia aquí; se quita el prefijo /api antes de
// pasarle la petición a Express, que define sus rutas desde la raíz.
// Nota: aquí no arranca pg-boss, así que los jobs programados de Wasp no corren.

// Wasp necesita saber su propia URL y la del cliente (CORS, enlaces en correos).
const productionUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : undefined;
process.env.WASP_WEB_CLIENT_URL ??= productionUrl;
process.env.WASP_SERVER_URL ??= productionUrl && `${productionUrl}/api`;
// Wasp exige PORT aunque en una función no se usa para escuchar.
process.env.PORT ??= "3001";

// La plantilla Open SaaS valida variables de integraciones que todavía no se
// usan (pagos, IA, S3, analítica, correo). Mientras no se configuren de verdad
// en Vercel, se llenan con los valores de ejemplo de app/.env.server.example.
// Una variable definida en Vercel siempre tiene prioridad.
const placeholders = {
  STRIPE_API_KEY: "sk_test_placeholder",
  STRIPE_WEBHOOK_SECRET: "whsec_placeholder",
  LEMONSQUEEZY_API_KEY: "placeholder",
  LEMONSQUEEZY_STORE_ID: "012345",
  LEMONSQUEEZY_WEBHOOK_SECRET: "placeholder",
  POLAR_ORGANIZATION_ACCESS_TOKEN: "polar_oat_placeholder",
  POLAR_WEBHOOK_SECRET: "polar_whs_placeholder",
  POLAR_SANDBOX_MODE: "true",
  PADDLE_API_KEY: "pdl_sdbx_apikey_placeholder",
  PADDLE_WEBHOOK_SECRET: "pdl_ntfset_placeholder",
  PADDLE_SANDBOX_MODE: "true",
  PAYMENTS_HOBBY_SUBSCRIPTION_PLAN_ID: "012345",
  PAYMENTS_PRO_SUBSCRIPTION_PLAN_ID: "012345",
  PAYMENTS_CREDITS_10_PLAN_ID: "012345",
  OPENAI_API_KEY: "sk-placeholder",
  AWS_S3_IAM_ACCESS_KEY: "placeholder",
  AWS_S3_IAM_SECRET_KEY: "placeholder",
  AWS_S3_FILES_BUCKET: "placeholder",
  AWS_S3_REGION: "us-east-1",
  PLAUSIBLE_API_KEY: "placeholder",
  PLAUSIBLE_SITE_ID: "placeholder",
  PLAUSIBLE_BASE_URL: "https://plausible.io/api",
  GOOGLE_ANALYTICS_CLIENT_EMAIL: "placeholder@example.gserviceaccount.com",
  GOOGLE_ANALYTICS_PRIVATE_KEY: "cGxhY2Vob2xkZXI=",
  GOOGLE_ANALYTICS_PROPERTY_ID: "123456789",
  // Sin SMTP real no salen correos (verificación de cuenta, recuperar clave).
  SMTP_HOST: "smtp.invalid",
  SMTP_PORT: "587",
  SMTP_USERNAME: "placeholder",
  SMTP_PASSWORD: "placeholder",
};
for (const [key, value] of Object.entries(placeholders)) {
  process.env[key] ??= value;
}

const { default: app } = await import("../app/.wasp/out/server/bundle/app.js");

export default function handler(req, res) {
  const url = new URL(req.url, "http://localhost");
  const rewrittenPath = url.searchParams.get("__path");
  if (rewrittenPath !== null) {
    // Viene del rewrite de vercel.json: /api/:path* -> /api?__path=:path*
    url.searchParams.delete("__path");
    const query = url.searchParams.toString();
    req.url = `/${rewrittenPath}${query ? `?${query}` : ""}`;
  } else {
    req.url = url.pathname.replace(/^\/api(?=\/|$)/, "") || "/";
    req.url += url.search;
  }
  return app(req, res);
}
