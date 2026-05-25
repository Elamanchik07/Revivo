import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { SOCKET_URL } from '../constants/api';
import { useAuthStore } from '../store/authStore';
import { storage } from '../utils/storage';
import Toast from 'react-native-toast-message';

interface SocketState {
  isConnected: boolean;
  socket: Socket | null;
}

export const useSocket = () => {
  const [state, setState] = useState<SocketState>({ isConnected: false, socket: null });
  const socketRef = useRef<Socket | null>(null);
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    const connectSocket = async () => {
      if (!isAuthenticated) return;

      const token = await storage.getItem('accessToken');
      if (!token) return;

      const socket = io(SOCKET_URL, {
        auth: { token },
        transports: ['websocket'],
      });

      socket.on('connect', () => {
        setState({ isConnected: true, socket });
      });

      socket.on('disconnect', () => {
        setState({ isConnected: false, socket: null });
      });

      // Global event listeners
      socket.on('notification:new', (notification: any) => {
        Toast.show({
          type: 'info',
          text1: notification.title,
          text2: notification.body,
        });
      });

      socketRef.current = socket;
    };

    connectSocket();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [isAuthenticated]);

  return state;
};
