import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { api } from '../lib/api';
import toast from 'react-hot-toast';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  onlineUsers: number[];
  unreadMessagesCount: number;
  setUnreadMessagesCount: React.Dispatch<React.SetStateAction<number>>;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
  onlineUsers: [],
  unreadMessagesCount: 0,
  setUnreadMessagesCount: () => { },
});

export const useSocket = () => useContext(SocketContext);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, token: authToken } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<number[]>([]);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  
  // React.useRef yerine doğrudan useRef kullanıldı
  const processedNotifications = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (!user || !authToken) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }

    const socketUrl = (import.meta.env.VITE_API_URL ?? `${window.location.origin}/api`).replace(/\/api$/, '')
    const newSocket = io(socketUrl, {
      auth: {
        token: `Bearer ${authToken}`,
      },
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    const fetchUnreadCount = async () => {
      try {
        const { data } = await api.get('/chat/unread-count');
        setUnreadMessagesCount(data);
      } catch (err) {
        console.error('Okunmamış mesaj sayısı alınamadı', err);
      }
    };

    newSocket.on('connect', () => {
      setIsConnected(true);
      newSocket.emit('getOnlineUsers');
      fetchUnreadCount();
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
    });

    newSocket.on('onlineUsersList', (userIds: number[]) => {
      setOnlineUsers(userIds);
    });

    newSocket.on('userOnline', ({ userId }: { userId: number }) => {
      setOnlineUsers(prev => prev.includes(userId) ? prev : [...prev, userId]);
    });

    newSocket.on('userOffline', ({ userId }: { userId: number }) => {
      setOnlineUsers(prev => prev.filter(id => id !== userId));
    });

    newSocket.on('newMessage', (message: any) => {
      if (!window.location.pathname.startsWith('/chat')) {
        setUnreadMessagesCount(prev => prev + 1);
        const senderName = message.sender?.username || 'Biri';
        toast.success(`${senderName} sana yeni bir mesaj gönderdi`, {
          icon: '💬',
          duration: 4000
        });
      }
    });

    newSocket.on('newNotification', (notification: any) => {
      if (notification.id && processedNotifications.current.has(notification.id)) {
        return;
      }
      if (notification.id) {
        processedNotifications.current.add(notification.id);
        setTimeout(() => {
          processedNotifications.current.delete(notification.id);
        }, 10000);
      }

      const senderName = notification.sender?.username || 'Biri';
      
      if (notification.type === 'SYSTEM') {
        // 📢 Özel Sistem Duyurusu Bannerı (SidebarLayout'tan taşındı)
        toast.success(notification.message, {
          duration: 15000,
          position: 'top-center',
          icon: '📢',
          style: {
            background: '#1e293b',
            color: '#60a5fa',
            border: '2px solid rgba(59, 130, 246, 0.8)',
            padding: '24px 32px',
            borderRadius: '24px',
            fontSize: '18px',
            fontWeight: 'bold',
            maxWidth: '95vw',
            width: '600px',
            wordBreak: 'break-word',
            whiteSpace: 'pre-wrap',
            boxShadow: '0 0 40px rgba(59, 130, 246, 0.2)',
            zIndex: 9999
          }
        });
      } else {
        // Normal Bildirimler (Çeviri desteği ile)
        const message = (window as any).i18next?.t 
          ? (window as any).i18next.t(`notifications.type_${notification.type.toLowerCase()}`, { name: senderName })
          : `${senderName} sana bir bildirim gönderdi.`;

        toast.success(message, {
          icon: '🔔',
          duration: 4000,
          position: 'bottom-right',
          style: {
            background: '#1e293b',
            color: '#fff',
            border: '1px solid rgba(59, 130, 246, 0.5)'
          }
        });
      }
      
      window.dispatchEvent(new CustomEvent('notificationReceived', { detail: notification }));
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user, authToken]);

  return (
    <SocketContext.Provider value={{
      socket,
      isConnected,
      onlineUsers,
      unreadMessagesCount,
      setUnreadMessagesCount
    }}>
      {children}
    </SocketContext.Provider>
  );
};