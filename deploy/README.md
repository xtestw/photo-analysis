# 生产部署

架构：**前端腾讯云 COS 静态托管** + **API 腾讯云 VPS**。

## 前端（COS）

1. 复制 `apps/web/.env.production.example` → `apps/web/.env.production`，填写 `NEXT_PUBLIC_API_URL`。
2. 安装 [coscli](https://cloud.tencent.com/document/product/436/63143) 并配置凭证。
3. 执行：

```bash
export COS_BUCKET=your-web-bucket
export COS_REGION=ap-guangzhou
bash scripts/deploy-cos.sh
```

4. COS 控制台 → 静态网站：**索引** `index.html`，**错误文档** `404.html`（将 `/analyses/<uuid>` 旧链接重定向到 `/analyses?id=<uuid>`）。

分析详情 URL：`/analyses?id=<uuid>`（`step=2` 可选）。

## 后端（VPS）

1. 将代码放到 `/opt/photo-analysis`，创建 venv 并 `pip install -e ".[dev]"`。
2. 复制 `apps/api/.env.production.example` → `/etc/photo-analysis/api.env`，填写数据库、COS、CORS、密钥。
3. `alembic upgrade head`
4. 安装 systemd 单元：

```bash
sudo cp deploy/photo-analysis-api.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now photo-analysis-api
```

5. 配置 Nginx：复制 `deploy/nginx.conf`，改 `server_name` 与证书路径，`nginx -t && systemctl reload nginx`。

6. 可选 cron 清理：`0 3 * * * cd /opt/photo-analysis/apps/api && .venv/bin/python -m app.jobs.cleanup`
