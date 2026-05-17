#!/usr/bin/env bash
# 根据 config/ports.env 同步各应用环境文件
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=/dev/null
source "$ROOT/config/ports.env"

mkdir -p "$ROOT/apps/api/uploads"

cat > "$ROOT/apps/api/.env" <<EOF
# 由 scripts/sync-env.sh 生成，端口见 config/ports.env
DATABASE_URL=sqlite+pysqlite:///./dev.db
REDIS_URL=${PHOTO_REDIS_URL}
STORAGE_BACKEND=local
LOCAL_STORAGE_PATH=./uploads
S3_ENDPOINT=${PHOTO_S3_ENDPOINT}
S3_ACCESS_KEY=minio
S3_SECRET_KEY=minio12345
S3_BUCKET=photo-analysis
VISION_ADAPTER=mock
VISION_API_URL=https://api.openai.com/v1
VISION_API_KEY=
VISION_MODEL=gpt-4o-mini
VISION_TIMEOUT_SECONDS=5
DAILY_ANALYSIS_LIMIT=20
SESSION_TTL_HOURS=72
MAX_UPLOAD_MB=20
CORS_ORIGINS=${PHOTO_CORS_ORIGINS}
API_PORT=${PHOTO_API_PORT}
WEB_PORT=${PHOTO_WEB_PORT}
PUBLIC_API_URL=${PHOTO_API_URL}
EOF

cat > "$ROOT/apps/web/.env.local" <<EOF
# 同源代理见 apps/web/next.config.mjs；直连 API 可改为 ${PHOTO_API_URL}
NEXT_PUBLIC_API_URL=/api
API_PROXY_TARGET=${PHOTO_API_URL}
PHOTO_API_PORT=${PHOTO_API_PORT}
EOF

echo "✓ 已同步 apps/api/.env 与 apps/web/.env.local"
