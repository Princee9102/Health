import { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

export const useSocket = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState(null);
  const socketRef = useRef(null);
  const { user } = useAuth();

  useEffect(() => {
    // Initialize socket connection
    socketRef.current = io(SOCKET_URL, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socketRef.current.on('connect', () => {
      console.log('Socket connected');
      setIsConnected(true);

      // Join user-specific room if authenticated
      if (user?.id) {
        socketRef.current.emit('joinUserRoom', user.id);
      }
    });

    socketRef.current.on('disconnect', () => {
      console.log('Socket disconnected');
      setIsConnected(false);
    });

    // Listen for appointment events
    socketRef.current.on('appointmentCreated', (data) => {
      setLastMessage({ type: 'created', ...data });
    });

    socketRef.current.on('appointmentUpdated', (data) => {
      setLastMessage({ type: 'updated', ...data });
    });

    socketRef.current.on('appointmentCancelled', (data) => {
      setLastMessage({ type: 'cancelled', ...data });
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [user?.id]);

  return {
    socket: socketRef.current,
    isConnected,
    lastMessage,
  };
};
