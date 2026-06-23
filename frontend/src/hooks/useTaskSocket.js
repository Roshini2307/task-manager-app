import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

/**
 * Opens an authenticated WebSocket connection while the user is logged in,
 * and wires up handlers for real-time task events. Returns the connection
 * status so the UI can show a subtle "live" indicator.
 */
export function useTaskSocket({ onCreated, onUpdated, onDeleted }) {
  const { token, isAuthenticated } = useAuth();
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);
  const handlersRef = useRef({ onCreated, onUpdated, onDeleted });

  // Keep latest handler references without re-triggering the connection effect.
  useEffect(() => {
    handlersRef.current = { onCreated, onUpdated, onDeleted };
  }, [onCreated, onUpdated, onDeleted]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      return undefined;
    }

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', () => setConnected(false));

    socket.on('task:created', (task) => handlersRef.current.onCreated?.(task));
    socket.on('task:updated', (task) => handlersRef.current.onUpdated?.(task));
    socket.on('task:deleted', ({ id }) => handlersRef.current.onDeleted?.(id));

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated, token]);

  return { connected };
}
