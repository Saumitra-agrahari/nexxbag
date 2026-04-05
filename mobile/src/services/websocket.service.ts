let ws: WebSocket | null = null;
let reconnectAttempts = 0;
let reconnectTimeout: NodeJS.Timeout | null = null;
let isIntentionallyClosed = false;

const MAX_RECONNECT_DELAY = 30000;
const INITIAL_RECONNECT_DELAY = 1000;

type EventCallback = (payload: any) => void;
const listeners = new Map<string, Set<EventCallback>>();

export const webSocketService = {
  connect(url: string, token: string) {
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    isIntentionallyClosed = false;

    // Use query param for token as described in TechStack.md or subprotocol
    const wsUrl = `${url}?token=${token}`;
    ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log('WebSocket connected');
      reconnectAttempts = 0;
      this.dispatchEvent('connection', { status: 'connected' });
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.event) {
          this.dispatchEvent(data.event, data.payload);
        }
      } catch (e) {
        console.error('WebSocket message parsing error', e);
      }
    };

    ws.onclose = () => {
      console.log('WebSocket disconnected');
      this.dispatchEvent('connection', { status: 'disconnected' });
      ws = null;
      if (!isIntentionallyClosed) {
        this.reconnect(url, token);
      }
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  },

  reconnect(url: string, token: string) {
    if (reconnectTimeout) clearTimeout(reconnectTimeout);

    const delay = Math.min(INITIAL_RECONNECT_DELAY * Math.pow(2, reconnectAttempts), MAX_RECONNECT_DELAY);
    reconnectAttempts++;

    console.log(`WebSocket attempting reconnect in ${delay}ms`);
    reconnectTimeout = setTimeout(() => {
      this.connect(url, token);
    }, delay);
  },

  disconnect() {
    isIntentionallyClosed = true;
    if (reconnectTimeout) clearTimeout(reconnectTimeout);
    if (ws) {
      ws.close();
      ws = null;
    }
    listeners.clear();
  },

  subscribe(event: string, callback: EventCallback) {
    if (!listeners.has(event)) {
      listeners.set(event, new Set());
    }
    listeners.get(event)!.add(callback);
    
    return () => {
      this.unsubscribe(event, callback);
    };
  },

  unsubscribe(event: string, callback: EventCallback) {
    const eventListeners = listeners.get(event);
    if (eventListeners) {
      eventListeners.delete(callback);
      if (eventListeners.size === 0) {
        listeners.delete(event);
      }
    }
  },

  dispatchEvent(event: string, payload: any) {
    const eventListeners = listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach(cb => cb(payload));
    }
  }
};
