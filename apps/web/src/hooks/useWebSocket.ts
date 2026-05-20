import { useEffect, useRef, useState, useCallback } from 'react';
import { getAuthToken } from '../services/api';

interface WebSocketMessage {
  type: string;
  data: any;
  timestamp: number;
}

type MessageHandler = (message: WebSocketMessage) => void;

export function useWebSocket() {
  const ws = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);
  const handlers = useRef<Map<string, Set<MessageHandler>>>(new Map());

  const connect = useCallback(() => {
    const token = getAuthToken();
    if (!token) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = import.meta.env.VITE_API_URL?.replace(/^http/, 'ws') || `${protocol}//${window.location.hostname}:3001`;
    const wsUrl = `${host}/ws?token=${token}`;

    ws.current = new WebSocket(wsUrl);

    ws.current.onopen = () => {
      setConnected(true);
      console.log('[WS] Connected');
    };

    ws.current.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        setLastMessage(message);
        handlers.current.forEach((handlerSet, type) => {
          if (type === message.type || type === '*') {
            handlerSet.forEach(handler => handler(message));
          }
        });
      } catch (e) {}
    };

    ws.current.onclose = () => {
      setConnected(false);
      console.log('[WS] Disconnected');
      setTimeout(connect, 3000);
    };

    ws.current.onerror = (err) => {
      console.error('[WS] Error:', err);
    };
  }, []);

  const disconnect = useCallback(() => {
    if (ws.current) {
      ws.current.close();
      ws.current = null;
    }
  }, []);

  const subscribe = useCallback((type: string, handler: MessageHandler) => {
    if (!handlers.current.has(type)) {
      handlers.current.set(type, new Set());
    }
    handlers.current.get(type)!.add(handler);
    return () => {
      handlers.current.get(type)?.delete(handler);
    };
  }, []);

  const send = useCallback((type: string, data: any) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type, data }));
    }
  }, []);

  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  return { connected, lastMessage, subscribe, send };
}

export function useNotifications() {
  const { connected, subscribe, lastMessage } = useWebSocket();
  const [notifications, setNotifications] = useState<WebSocketMessage[]>([]);

  useEffect(() => {
    const unsubscribe = subscribe('notification', (msg) => {
      setNotifications(prev => [msg, ...prev].slice(0, 50));
    });
    return unsubscribe;
  }, [subscribe]);

  const clear = useCallback(() => setNotifications([]), []);

  return { connected, notifications, clear };
}