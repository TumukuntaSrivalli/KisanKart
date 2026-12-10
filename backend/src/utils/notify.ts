import crypto from 'crypto';
import { execute } from '../config/db';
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
  await execute(
    `INSERT INTO Notifications (id, userId, title, message, type, link, isRead, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, FALSE, ?)`,
    [id, params.userId, params.title, params.message, params.type, params.link || null, createdAt]
  );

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
