#!/bin/bash
# EliteScout production server. The API cannot run in a Next static export.
set -euo pipefail
cd "$(dirname "$0")"
export NEXT_SERVER_MODE=true
export NODE_ENV=production
node - <<'NODE'
const fs=require('node:fs');
try {
 const manifest=JSON.parse(fs.readFileSync('.next/server/app-paths-manifest.json','utf8'));
 if(!fs.existsSync('.next/BUILD_ID')||!Object.keys(manifest).some(x=>x==='/api/health/route'))throw Error('missing server API manifest');
} catch {
 console.error('EliteScout needs a server build. Run npm ci && npm run build:server before starting.');
 process.exit(1);
}
NODE
exec npx --no-install next start -H "${ELITESCOUT_BIND_HOST:-127.0.0.1}" -p "${PORT:-8003}"
