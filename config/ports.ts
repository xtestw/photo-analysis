/** 与 config/ports.env 保持一致 */
export const PORTS = {
  web: 3100,
  api: 8100,
  postgres: 5433,
  redis: 6380,
  minioApi: 9002,
  minioConsole: 9003,
} as const;

export const WEB_URL = `http://localhost:${PORTS.web}`;
export const API_URL = `http://localhost:${PORTS.api}`;
