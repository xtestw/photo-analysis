#!/usr/bin/env bash
# 构建静态前端并同步到腾讯云 COS
# 依赖：Node 18+、coscli（https://cloud.tencent.com/document/product/436/63143）
#
# 环境变量：
#   COS_BUCKET      桶名，如 photo-web-1234567890
#   COS_REGION      地域，如 ap-guangzhou
#   COS_PREFIX      可选，对象前缀，默认空（桶根目录）
#   NEXT_PUBLIC_API_URL  生产 API 地址（未设置时从 apps/web/.env.production 读取）
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WEB="$ROOT/apps/web"

if [[ -z "${COS_BUCKET:-}" || -z "${COS_REGION:-}" ]]; then
  echo "请设置 COS_BUCKET 与 COS_REGION" >&2
  exit 1
fi

if ! command -v coscli >/dev/null 2>&1; then
  echo "未找到 coscli，请先安装并配置 ~/.cos.yaml" >&2
  exit 1
fi

cd "$WEB"
if [[ -f .env.production ]]; then
  set -a
  # shellcheck source=/dev/null
  source .env.production
  set +a
fi

if [[ -z "${NEXT_PUBLIC_API_URL:-}" ]]; then
  echo "请设置 NEXT_PUBLIC_API_URL 或配置 apps/web/.env.production" >&2
  exit 1
fi

echo "→ 构建静态站点 (API=$NEXT_PUBLIC_API_URL)"
NEXT_STATIC_EXPORT=1 npm run build

bash "$ROOT/scripts/post-export-static.sh"

DEST="cos://${COS_BUCKET}/${COS_PREFIX:-}"
echo "→ 同步到 $DEST (region=$COS_REGION)"
coscli sync "$WEB/out/" "$DEST" -r --region "$COS_REGION"

echo "✓ 部署完成。请在 COS 控制台："
echo "  1. 开启静态网站，索引文档 index.html，错误文档 404.html"
echo "  2. 绑定自定义域名并开启 HTTPS"
echo "  3. 确认 API 的 CORS_ORIGINS 包含该域名"
