import { prisma } from '../config/prisma';
import { getIO } from '../config/socket';

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  type: 'OFFER' | 'ORDER' | 'DELIVERY' | 'COMPLAINT' | 'SYSTEM';
  link?: string;
}) {
  const notification = await prisma.notification.create({
    data: {
      userId: params.userId,
      title: params.title,
      message: params.message,
      type: params.type,
      link: params.link,
    },
  });

  const io = getIO();
  if (io) {
    io.to(`user:${params.userId}`).emit('notification:new', notification);
  }

  return notification;
}
