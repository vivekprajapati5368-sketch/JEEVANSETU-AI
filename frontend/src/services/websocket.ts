type MessageHandler = (data: any) => void;

class WebSocketClient {
  private url: string;
  private ws: WebSocket | null = null;
  private listeners: Map<string, Set<MessageHandler>> = new Map();
  private reconnectTimeout: any = null;
  private isExplicitlyClosed: boolean = false;
  private pingInterval: any = null;

  constructor() {
    if (import.meta.env.VITE_WS_URL) {
      this.url = `${import.meta.env.VITE_WS_URL}/ws`;
    } else {
      const wsProto = typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const hostname = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
      if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.startsWith('192.168.') || hostname.startsWith('10.') || hostname.startsWith('172.')) {
        this.url = `${wsProto}//${hostname}:8000/ws`;
      } else {
        // In serverless cloud deployment without dedicated WS URL, disable port 8000 fallback
        this.url = '';
      }
    }
  }

  public connect() {
    if (!this.url) {
      // Vercel serverless environment: WebSockets not enabled without external broker
      return;
    }
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.isExplicitlyClosed = false;
    try {
      this.ws = new WebSocket(this.url);

      this.ws.onopen = () => {
        console.log('[JEEVANSETU-WS] Connected to Emergency Gateway');
        this.startHeartbeat();
        this.emit('connection_change', { status: 'CONNECTED' });
      };

      this.ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.event) {
            this.emit(payload.event, payload.data);
          }
        } catch (_) {
          // non-json or ping/pong
        }
      };

      this.ws.onclose = () => {
        this.stopHeartbeat();
        this.emit('connection_change', { status: 'DISCONNECTED' });
        if (!this.isExplicitlyClosed) {
          this.reconnectTimeout = setTimeout(() => this.connect(), 3000);
        }
      };

      this.ws.onerror = (err) => {
        console.warn('[JEEVANSETU-WS] WebSocket encountered error:', err);
        this.ws?.close();
      };
    } catch (e) {
      console.warn('[JEEVANSETU-WS] Error initiating connection:', e);
      this.reconnectTimeout = setTimeout(() => this.connect(), 4000);
    }
  }

  private startHeartbeat() {
    this.stopHeartbeat();
    this.pingInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send('ping');
      }
    }, 25000);
  }

  private stopHeartbeat() {
    if (this.pingInterval) clearInterval(this.pingInterval);
  }

  public on(event: string, handler: MessageHandler) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);
    return () => this.off(event, handler);
  }

  public off(event: string, handler: MessageHandler) {
    const handlers = this.listeners.get(event);
    if (handlers) {
      handlers.delete(handler);
    }
  }

  public emit(event: string, data: any) {
    const handlers = this.listeners.get(event);
    if (handlers) {
      handlers.forEach((h) => {
        try {
          h(data);
        } catch (err) {
          console.error(`Error in WebSocket listener for ${event}:`, err);
        }
      });
    }
  }

  public disconnect() {
    this.isExplicitlyClosed = true;
    this.stopHeartbeat();
    if (this.reconnectTimeout) clearTimeout(this.reconnectTimeout);
    if (this.ws) this.ws.close();
  }
}

export const wsClient = new WebSocketClient();
