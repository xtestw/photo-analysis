const KEY = "photo_session_id";

export function getSessionId(): string {
  if (typeof window === "undefined") return "";
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}

export function setSessionId(id: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, id);
}
