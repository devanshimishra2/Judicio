import { io } from 'socket.io-client';

let socket = null;

export function connectSocket(token) {
  if (socket) return socket;
  socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', { auth: { token } });
  return socket;
}

export const getSocket = () => socket;

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
