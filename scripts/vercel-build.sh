#!/usr/bin/env bash
# Compila la app Wasp (app/) para Vercel:
#   - el cliente React queda en app/.wasp/out/web-app/build (sitio estático)
#   - el servidor Express queda en app/.wasp/out/server/bundle/app.js,
#     que api/index.mjs expone como función de Vercel bajo /api
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TOOLS="$ROOT/.vercel-tools"

# Wasp 0.26 exige Node >= 24.22.1 y npm >= 11.11; se instalan aparte por si
# la imagen de Vercel trae versiones más viejas.
mkdir -p "$TOOLS"
if [ ! -x "$TOOLS/node_modules/node/bin/node" ]; then
  (cd "$TOOLS" && echo "{\"name\":\"vercel-tools\",\"private\":true}" > package.json && npm install --no-audit --no-fund node@24.22.1 npm@11 @wasp.sh/wasp-cli@0.26.1 @wasp.sh/wasp-cli-linux-x64-glibc@0.26.1)
fi
mkdir -p "$TOOLS/bin"
ln -sf "$TOOLS/node_modules/node/bin/node" "$TOOLS/bin/node"
printf '#!/bin/sh\nexec "%s/bin/node" "%s/node_modules/npm/bin/npm-cli.js" "$@"\n' "$TOOLS" "$TOOLS" > "$TOOLS/bin/npm"
printf '#!/bin/sh\nexec "%s/bin/node" "%s/node_modules/npm/bin/npx-cli.js" "$@"\n' "$TOOLS" "$TOOLS" > "$TOOLS/bin/npx"
printf '#!/bin/sh\nexec "%s/bin/node" "%s/node_modules/@wasp.sh/wasp-cli/bin.js" "$@"\n' "$TOOLS" "$TOOLS" > "$TOOLS/bin/wasp"
chmod +x "$TOOLS/bin/"*
export PATH="$TOOLS/bin:$PATH"
node -v && npm -v && wasp version | head -1

cd "$ROOT/app"
# Wasp no acepta el proveedor de correo "Dummy" en producción.
export EMAIL_PROVIDER=SMTP
# Vercel trae NODE_ENV=production y eso haría que npm omita devDependencies.
unset NODE_ENV
wasp install
wasp build

# Servidor: además del bundle normal (server.js, que hace listen), se genera
# app.js, que solo exporta la app de Express para usarla como función.
cd "$ROOT/app/.wasp/out/server"
cat > rollup.vercel.config.js <<'JS'
import { createRollupBundle } from "./src/createRollupBundle.js";
export default createRollupBundle("src/app.js", "bundle/app.js");
JS
npm install --no-audit --no-fund
npx tsc --build
npx rollup --config rollup.vercel.config.js --silent
npx prisma generate --schema=../db/schema.prisma

# Cliente: la API vive en el mismo dominio, bajo /api. Wasp exige una URL
# absoluta: en producción se usa el dominio del proyecto y en vista previa el
# de la propia deployment.
cd "$ROOT/app"
if [ -z "${REACT_APP_API_URL:-}" ]; then
  if [ "${VERCEL_ENV:-}" = "production" ] && [ -n "${VERCEL_PROJECT_PRODUCTION_URL:-}" ]; then
    REACT_APP_API_URL="https://$VERCEL_PROJECT_PRODUCTION_URL/api"
  elif [ -n "${VERCEL_URL:-}" ]; then
    REACT_APP_API_URL="https://$VERCEL_URL/api"
  else
    REACT_APP_API_URL="http://localhost:3002/api"
  fi
fi
export REACT_APP_API_URL
# Paddle no se usa todavía, pero su esquema de variables las exige.
export REACT_APP_PADDLE_CLIENT_TOKEN="${REACT_APP_PADDLE_CLIENT_TOKEN:-test_placeholder}"
export REACT_APP_PADDLE_SANDBOX_MODE="${REACT_APP_PADDLE_SANDBOX_MODE:-true}"
echo "REACT_APP_API_URL=$REACT_APP_API_URL"
npx vite build
ls .wasp/out/web-app/build | head
