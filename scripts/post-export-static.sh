#!/usr/bin/env bash
# 静态导出后处理：写入 COS 错误文档，兼容旧路径 /analyses/:id
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/apps/web/out"

if [[ ! -d "$OUT" ]]; then
  echo "错误: 未找到 $OUT，请先运行 npm run build:static" >&2
  exit 1
fi

cp "$ROOT/apps/web/public/cos-404.html" "$OUT/404.html"
echo "✓ 已写入 $OUT/404.html（COS 静态网站「错误文档」请指向 404.html）"
