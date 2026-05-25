import type { Server as SocketIOServer } from 'socket.io';

// A tiny singleton so controllers can broadcast over Socket.IO without
// pulling the `io` instance through the request or causing import cycles.
let ioInstance: SocketIOServer | null = null;

export const setIO = (io: SocketIOServer): void => {
  ioInstance = io;
};

export const getIO = (): SocketIOServer | null => ioInstance;
