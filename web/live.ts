import { api } from "./api";
import type { Span } from "./graph";
export function subscribe(
  onData: (s: Span[]) => void,
  onError: (s: string) => void,
  onStatus: (s: string) => void,
) {
  let closed = false,
    pending = false,
    dirty = false,
    socket: WebSocket | undefined,
    reconnect = 0,
    delay = 1000;
  async function read() {
    if (closed) return;
    if (pending) {
      dirty = true;
      return;
    }
    pending = true;
    try {
      const result = await api("spans");
      if (!closed) {
        onData(result);
        onError("");
      }
    } catch (e) {
      if (!closed) onError(String(e));
    } finally {
      pending = false;
      if (dirty) {
        dirty = false;
        void read();
      }
    }
  }
  function connect() {
    if (closed) return;
    const url = new URL("/events", location.href);
    url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    socket = new WebSocket(url);
    socket.onopen = () => {
      delay = 1000;
      onStatus("Live");
      void read();
    };
    socket.onmessage = (e) => {
      if (e.data === "spans.changed.v1") void read();
    };
    socket.onclose = () => {
      if (!closed) {
        onStatus("Polling");
        reconnect = window.setTimeout(connect, delay);
        delay = Math.min(delay * 2, 30000);
      }
    };
  }
  void read();
  connect();
  const timer = window.setInterval(() => {
    if (socket?.readyState !== WebSocket.OPEN) void read();
  }, 3000);
  const reconcile = window.setInterval(read, 30000);
  return () => {
    closed = true;
    clearTimeout(reconnect);
    clearInterval(timer);
    clearInterval(reconcile);
    socket?.close();
  };
}
