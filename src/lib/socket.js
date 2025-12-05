import { io } from 'socket.io-client';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const socket = io(BACKEND_URL, {
  withCredentials: true,
  autoConnect: false,
});

export function getSocket() {
  return socket;
}

