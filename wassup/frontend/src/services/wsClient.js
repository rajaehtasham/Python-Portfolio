import { tokenStorage } from './apiClient';

const WS_BASE_URL = import.meta.env.VITE_WS_BASE_URL || 'ws://localhost:8000/ws';

class WassupWebSocketClient {
  constructor() {
    this.socket = null;
    this.listeners = new Map();
    this.reconnectAttempts = 0;
    this.reconnectTimer = null;
    this.shouldReconnect = false;
  }

  connect() {
    const token = tokenStorage.getAccess();
    if (!token) return;
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.shouldReconnect = true;
    const url = `${WS_BASE_URL}/chat/?token=${encodeURIComponent(token)}`;
    this.socket = new WebSocket(url);

    this.socket.onopen = () => {
      this.reconnectAttempts = 0;
      this.emit('ws.open', {});
    };

    this.socket.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed?.type) {
          this.emit(parsed.type, parsed.payload);
        }
      } catch {
        // Ignore malformed frames
      }
    };

    this.socket.onclose = (event) => {
      this.emit('ws.close', { code: event.code });
      if (this.shouldReconnect && event.code !== 4001 && tokenStorage.getAccess()) {
        const delay = Math.min(1000 * 2 ** this.reconnectAttempts, 15000);
        this.reconnectAttempts += 1;
        this.reconnectTimer = setTimeout(() => this.connect(), delay);
      }
    };
  }

  disconnect() {
    this.shouldReconnect = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }

  send(type, payload = {}) {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      return false;
    }
    this.socket.send(JSON.stringify({ type, ...payload }));
    return true;
  }

  on(eventType, handler) {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }
    this.listeners.get(eventType).add(handler);
    return () => {
      this.listeners.get(eventType)?.delete(handler);
    };
  }

  emit(eventType, payload) {
    this.listeners.get(eventType)?.forEach((handler) => {
      try {
        handler(payload);
      } catch {
        // Keep listener isolation
      }
    });
  }
}

export const wsClient = new WassupWebSocketClient();
