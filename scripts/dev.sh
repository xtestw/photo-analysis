#!/usr/bin/env bash
# 兼容入口，转调根目录 start.sh
exec "$(cd "$(dirname "$0")/.." && pwd)/start.sh" "$@"
