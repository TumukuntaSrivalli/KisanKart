import crypto from 'crypto';
import { execute, isDbReady } from '../config/db';
import { demoNotifications } from '../data/demoStore';
import { getIO } from '../config/socket';

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  type: 'OFFER' | 'ORDER' | 'DELIVERY' | 'COMPLAINT' | 'SYSTEM';
  link?: string;
}) {
  const id = crypto.randomUUID();
  const createdAt = new Date();
  if (isDbReady) {
    await execute(
      `INSERT INTO Notifications (id, userId, title, message, type, link, isRead, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, FALSE, ?)`,
      [id, params.userId, params.title, params.message, params.type, params.link || null, createdAt]
    );
  } else {
    demoNotifications.unshift({
      id,
      userId: params.userId,
      title: params.title,
      message: params.message,
      type: params.type,
      link: params.link || null,
      isRead: false,
      createdAt: createdAt.toISOString(),
    });
  }

  const notification = {
    id,
    userId: params.userId,
    title: params.title,
    message: params.message,
    type: params.type,
    link: params.link || null,
    isRead: false,
    createdAt: createdAt.toISOString(),
  };

  const io = getIO();
  if (io) {
    io.to(`user:${params.userId}`).emit('notification:new', notification);
  }

  return notification;
}
