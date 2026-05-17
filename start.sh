#!/usr/bin/env bash
# Photo Analysis 一键启动（端口见 config/ports.env）
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

# shellcheck source=/dev/null
source "$ROOT/config/ports.env"

USE_DOCKER=false
FORCE_INSTALL=false
for arg in "$@"; do
  case "$arg" in
    --docker) USE_DOCKER=true ;;
    --install) FORCE_INSTALL=true ;;
    -h|--help)
      echo "用法: ./start.sh [--docker] [--install]"
      echo ""
      echo "专用端口（可在 config/ports.env 修改）:"
      echo "  Web:            ${PHOTO_WEB_PORT}"
      echo "  API:            ${PHOTO_API_PORT}"
      echo "  Postgres:       ${PHOTO_POSTGRES_PORT}"
      echo "  Redis:          ${PHOTO_REDIS_PORT}"
      echo "  MinIO API:      ${PHOTO_MINIO_API_PORT}"
      echo "  MinIO Console:  ${PHOTO_MINIO_CONSOLE_PORT}"
      exit 0
      ;;
    *)
      echo "未知参数: $arg（使用 --help 查看）"
      exit 1
      ;;
  esac
done

info() { echo "▶ $*"; }
ok() { echo "✓ $*"; }
warn() { echo "⚠ $*"; }

port_in_use() {
  command -v lsof >/dev/null 2>&1 && lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1
}

# 若端口已被本服务占用且健康，则复用；否则要求端口空闲
prepare_port() {
  local port=$1 name=$2 health_url=$3
  if port_in_use "$port"; then
    if [ -n "$health_url" ] && curl -sf "$health_url" >/dev/null 2>&1; then
      warn "${name} 已在端口 ${port} 运行，将复用现有进程"
      return 1
    fi
    echo "错误: 端口 ${port} (${name}) 已被占用且服务不可用"
    echo "  可执行: lsof -nP -iTCP:${port} -sTCP:LISTEN"
    echo "  或修改 config/ports.env 中的端口"
    exit 1
  fi
  return 0
}

API_PID=""
WEB_PID=""

cleanup() {
  echo ""
  info "正在停止服务…"
  [ -n "$API_PID" ] && kill "$API_PID" 2>/dev/null || true
  [ -n "$WEB_PID" ] && kill "$WEB_PID" 2>/dev/null || true
  wait 2>/dev/null || true
}
trap cleanup EXIT INT TERM

# --- 同步环境变量 ---
bash "$ROOT/scripts/sync-env.sh"

# SQLite 库若曾用旧版 UUID 列（id 存为 real），需重建（仅本地开发）
if [ -f "$ROOT/apps/api/dev.db" ] && ! $USE_DOCKER && command -v sqlite3 >/dev/null 2>&1; then
  id_type="$(sqlite3 "$ROOT/apps/api/dev.db" "SELECT typeof(id) FROM sessions LIMIT 1;" 2>/dev/null || true)"
  if [ -n "$id_type" ] && [ "$id_type" != "text" ]; then
    warn "检测到旧版 SQLite 结构 (sessions.id=${id_type})，正在重建 dev.db"
    rm -f "$ROOT/apps/api/dev.db"
  fi
fi

if $USE_DOCKER; then
  export DATABASE_URL="$PHOTO_DATABASE_URL"
  export REDIS_URL="$PHOTO_REDIS_URL"
  # 更新 .env 中的数据库连接
  if [[ "$OSTYPE" == darwin* ]]; then
    sed -i '' "s|^DATABASE_URL=.*|DATABASE_URL=${PHOTO_DATABASE_URL}|" "$ROOT/apps/api/.env"
    sed -i '' "s|^REDIS_URL=.*|REDIS_URL=${PHOTO_REDIS_URL}|" "$ROOT/apps/api/.env"
  else
    sed -i "s|^DATABASE_URL=.*|DATABASE_URL=${PHOTO_DATABASE_URL}|" "$ROOT/apps/api/.env"
    sed -i "s|^REDIS_URL=.*|REDIS_URL=${PHOTO_REDIS_URL}|" "$ROOT/apps/api/.env"
  fi
fi

START_API=true
START_WEB=true
API_REUSED=false
if prepare_port "$PHOTO_API_PORT" "API" "${PHOTO_API_URL}/v1/health"; then
  :
else
  START_API=false
  API_REUSED=true
fi
prepare_port "$PHOTO_WEB_PORT" "Web" "${PHOTO_WEB_URL}" || START_WEB=false

if $USE_DOCKER; then
  if ! command -v docker >/dev/null 2>&1; then
    echo "错误: 未找到 docker，请先安装 Docker 或去掉 --docker"
    exit 1
  fi
  info "启动 Docker 依赖 (Postgres:${PHOTO_POSTGRES_PORT} Redis:${PHOTO_REDIS_PORT} MinIO:${PHOTO_MINIO_API_PORT})…"
  docker compose up -d
  ok "Docker 服务已启动"
  info "等待 Postgres 就绪…"
  for i in $(seq 1 30); do
    if docker compose exec -T postgres pg_isready -U photo -d photo_analysis >/dev/null 2>&1; then
      ok "Postgres 已就绪"
      break
    fi
    [ "$i" -eq 30 ] && { echo "错误: Postgres 启动超时"; exit 1; }
    sleep 1
  done
fi

FIXTURE="$ROOT/fixtures/images/with_exif.jpg"
if [ ! -f "$FIXTURE" ]; then
  info "生成测试样张…"
  python3 "$ROOT/scripts/generate_fixture.py"
fi

# --- API ---
info "准备 API (${PHOTO_API_URL})"
cd "$ROOT/apps/api"

if [ ! -d .venv ] || $FORCE_INSTALL; then
  info "创建 Python 虚拟环境并安装依赖…"
  python3 -m venv .venv
  # shellcheck source=/dev/null
  . .venv/bin/activate
  pip install -U pip -q
  pip install -e ".[dev]" -q
else
  # shellcheck source=/dev/null
  . .venv/bin/activate
fi

# 旧版 create_all 生成的 dev.db 可能没有 alembic 版本记录
if [ -f dev.db ] && command -v sqlite3 >/dev/null 2>&1; then
  has_sessions="$(sqlite3 dev.db "SELECT 1 FROM sqlite_master WHERE name='sessions' LIMIT 1;" 2>/dev/null || true)"
  rev="$(sqlite3 dev.db "SELECT version_num FROM alembic_version LIMIT 1;" 2>/dev/null || true)"
  if [ "$has_sessions" = "1" ] && [ -z "$rev" ]; then
    if sqlite3 dev.db "SELECT 1 FROM pragma_table_info('analyses') WHERE name='shoot_plan' LIMIT 1;" 2>/dev/null | grep -q 1; then
      warn "dev.db 未记录迁移版本，对齐基线为 002 后升级"
      alembic stamp 002
    else
      warn "dev.db 未记录迁移版本，对齐基线为 001 后升级"
      alembic stamp 001
    fi
  fi
fi

info "执行数据库迁移…"
alembic upgrade head

mkdir -p uploads
if $START_API; then
  uvicorn app.main:app --reload --host 127.0.0.1 --port "$PHOTO_API_PORT" &
  API_PID=$!
fi

info "等待 API 就绪…"
for i in $(seq 1 40); do
  if curl -sf "${PHOTO_API_URL}/v1/health" >/dev/null 2>&1; then
    ok "API 已就绪"
    break
  fi
  if [ "$i" -eq 40 ]; then
    echo "错误: API 启动超时，请查看上方日志"
    exit 1
  fi
  sleep 0.5
done

# --- Web ---
info "准备 Web (${PHOTO_WEB_URL})"
cd "$ROOT/apps/web"

if [ ! -d node_modules ] || $FORCE_INSTALL; then
  info "安装前端依赖…"
  npm install
fi

if $START_WEB; then
  npm run dev &
  WEB_PID=$!
fi

for i in $(seq 1 60); do
  if curl -sf "$PHOTO_WEB_URL" >/dev/null 2>&1; then
    ok "Web 已就绪"
    break
  fi
  if [ "$i" -eq 60 ]; then
    echo "错误: Web 启动超时，请查看上方日志"
    exit 1
  fi
  sleep 0.5
done

smoke_analyse() {
  local sid body code
  sid="$(python3 -c 'import uuid; print(uuid.uuid4())')"
  body="$(mktemp)"
  code="$(curl -sS -o "$body" -w "%{http_code}" -X POST "${PHOTO_API_URL}/v1/analyses" \
    -H "X-Session-Id: ${sid}" \
    -F "file=@${FIXTURE}" 2>/dev/null || echo "000")"
  # POST /v1/analyses 成功时为 201 Created
  if [ "${code:0:1}" != "2" ]; then
    warn "分析接口返回 HTTP ${code}: $(head -c 200 "$body" 2>/dev/null || true)"
    rm -f "$body"
    return 1
  fi
  rm -f "$body"
  return 0
}

# 上传冒烟测试（复用旧 API 若失败则重启）
if ! smoke_analyse; then
  if $API_REUSED; then
    warn "复用的 API 分析接口异常，正在重启 API…"
    lsof -tiTCP:"$PHOTO_API_PORT" -sTCP:LISTEN 2>/dev/null | xargs kill 2>/dev/null || true
    sleep 2
    cd "$ROOT/apps/api"
    # shellcheck source=/dev/null
    . .venv/bin/activate
    uvicorn app.main:app --reload --host 127.0.0.1 --port "$PHOTO_API_PORT" &
    API_PID=$!
    API_REUSED=false
    for i in $(seq 1 40); do
      curl -sf "${PHOTO_API_URL}/v1/health" >/dev/null 2>&1 && break
      [ "$i" -eq 40 ] && { echo "错误: API 重启后仍不可用"; exit 1; }
      sleep 0.5
    done
  fi
fi
if smoke_analyse; then
  ok "分析接口冒烟测试通过"
else
  echo "错误: 分析接口不可用，请查看 API 日志"
  exit 1
fi

if curl -sf "${PHOTO_WEB_URL}" | grep -q "拍摄秘密"; then
  ok "前端页面冒烟测试通过"
else
  echo "错误: 前端页面不可用，请查看 Web 日志"
  exit 1
fi

echo ""
echo "════════════════════════════════════════"
echo "  Photo Analysis 已启动"
echo "  前端:  ${PHOTO_WEB_URL}"
echo "  API:   ${PHOTO_API_URL}"
echo "  文档:  ${PHOTO_API_URL}/docs"
echo "  样张:  fixtures/images/with_exif.jpg"
echo ""
echo "  端口一览 → config/ports.env"
echo "════════════════════════════════════════"
echo "按 Ctrl+C 停止所有服务"
echo ""

wait
