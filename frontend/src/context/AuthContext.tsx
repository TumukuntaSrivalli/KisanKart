import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { api } from '../api/client';
import { Notification, User } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  notifications: Notification[];
  unreadCount: number;
  wishlistIds: string[];
  cartCount: number;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: Record<string, unknown>) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<boolean | null>;
  refreshCartCount: (role?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('kisankart_token'));
  const [loading, setLoading] = useState<boolean>(true);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [cartCount, setCartCount] = useState<number>(0);

  const refreshCartCount = async (roleOverride?: string) => {
    const activeRole = roleOverride ?? user?.role;
    if (activeRole !== 'BUYER') {
      setCartCount(0);
      return;
    }
    try {
      const { data } = await api.get('/marketplace/cart');
      setCartCount((data.items || []).length);
    } catch {
      // ignore if unavailable
    }
  };

  const fetchWishlist = async (role?: string) => {
    if (role !== 'BUYER') {
      setWishlistIds([]);
      return;
    }
    try {
      const { data } = await api.get('/marketplace/wishlist');
      setWishlistIds((data.items || []).map((w: any) => w.productId));
    } catch {
      // ignore if unavailable
    }
  };

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get('/engagement/notifications');
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      // ignore if unauthenticated
    }
  };

  const refreshUser = async () => {
    const stored = localStorage.getItem('kisankart_token');
    if (!stored) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      await Promise.all([
        fetchNotifications(),
        fetchWishlist(data.user?.role),
        refreshCartCount(data.user?.role),
      ]);
    } catch {
      localStorage.removeItem('kisankart_token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  useEffect(() => {
    if (!user || !token) return;
    const socketUrl = import.meta.env.VITE_SOCKET_URL || window.location.origin;
    const socket: Socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('notification:new', (notif: Notification) => {
      setNotifications((prev) => [notif, ...prev]);
      setUnreadCount((c) => c + 1);
    });

    return () => {
      socket.disconnect();
    };
  }, [user?.id, token]);

  const login = async (email: string, password: string): Promise<User> => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('kisankart_token', data.token);
    setToken(data.token);
    setUser(data.user);
    await Promise.all([
      fetchNotifications(),
      fetchWishlist(data.user?.role),
      refreshCartCount(data.user?.role),
    ]);
    return data.user;
  };

  const register = async (payload: Record<string, unknown>): Promise<User> => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('kisankart_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('kisankart_token');
    setToken(null);
    setUser(null);
    setNotifications([]);
    setUnreadCount(0);
    setWishlistIds([]);
    setCartCount(0);
  };

  const toggleWishlist = async (productId: string): Promise<boolean | null> => {
    if (!user || user.role !== 'BUYER') return null;
    try {
      const { data } = await api.post('/marketplace/wishlist', { productId });
      const wished = Boolean(data.wished);
      setWishlistIds((prev) =>
        wished ? (prev.includes(productId) ? prev : [...prev, productId]) : prev.filter((id) => id !== productId)
      );
      return wished;
    } catch {
      return null;
    }
  };

  const markAllNotificationsRead = async () => {
    await api.patch('/engagement/notifications/read-all');
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        notifications,
        unreadCount,
        wishlistIds,
        cartCount,
        login,
        register,
        logout,
        refreshUser,
        markAllNotificationsRead,
        toggleWishlist,
        refreshCartCount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
