import { io } from 'socket.io-client';

const getAuthToken = () =>
  localStorage.getItem('medifind_token') ||
  sessionStorage.getItem('medifind_token') ||
  '';

const SOCKET_URL = (import.meta.env.VITE_API_URL || window.location.origin).replace(/\/+$/, '');

let socket = null;
const statusListeners = new Set();
let currentState = {
  connected: false,
  reconnecting: false,
  error: null,
  socketId: null,
};

const notifyStatus = (partial) => {
  currentState = { ...currentState, ...partial };
  statusListeners.forEach((cb) => {
    try {
      cb(currentState);
    } catch {
      // ignore listener errors
    }
  });
};

export const getSocketState = () => currentState;

export const subscribeSocketStatus = (listener) => {
  statusListeners.add(listener);
  listener(currentState);
  return () => statusListeners.delete(listener);
};

export const connectSosSocket = () => {
  const token = getAuthToken();

  if (socket) {
    socket.auth = { token };
    if (!socket.connected) {
      socket.connect();
    }
    return socket;
  }

  socket = io(SOCKET_URL, {
    withCredentials: true,
    auth: (cb) => {
      cb({ token: getAuthToken() });
    },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 8000,
    timeout: 12000,
  });

  socket.on('connect', () => {
    notifyStatus({
      connected: true,
      reconnecting: false,
      error: null,
      socketId: socket.id,
    });
  });

  socket.on('disconnect', (reason) => {
    notifyStatus({
      connected: false,
      reconnecting: reason !== 'io client disconnect',
      socketId: null,
    });
  });

  socket.io.on('reconnect_attempt', () => {
    if (socket) {
      socket.auth = { token: getAuthToken() };
    }
    notifyStatus({ reconnecting: true });
  });

  socket.on('connect_error', (err) => {
    notifyStatus({
      connected: false,
      error: err?.message || 'Real-time socket connection error',
    });
  });

  return socket;
};

export const getSosSocket = () => {
  if (!socket) {
    return connectSosSocket();
  }
  return socket;
};

export const disconnectSosSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    notifyStatus({
      connected: false,
      reconnecting: false,
      error: null,
      socketId: null,
    });
  }
};

export const joinSosRoom = (sosId) => {
  if (!sosId) return Promise.resolve({ success: false });
  const sock = connectSosSocket();
  return new Promise((resolve) => {
    if (!sock.connected) {
      sock.once('connect', () => {
        sock.emit('sos:join-room', { sosId }, (ack) => resolve(ack || { success: true }));
      });
      return;
    }
    sock.emit('sos:join-room', { sosId }, (ack) => resolve(ack || { success: true }));
  });
};

export const emitLocationUpdate = ({ sosId, latitude, longitude, accuracy, address }) => {
  const sock = getSosSocket();
  if (!sock?.connected) return Promise.resolve({ success: false, offline: true });
  return new Promise((resolve) => {
    sock.emit(
      'sos:location-update',
      { sosId, latitude, longitude, accuracy, address },
      (ack) => resolve(ack || { success: false })
    );
  });
};
