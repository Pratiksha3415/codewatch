import { Notification } from '../models';
import { emitToUser } from '../socket';

interface CreateNotificationData {
  type: 'scan_started' | 'scan_completed' | 'new_vulnerability' | 'new_bug' | 'report_ready';
  title: string;
  message: string;
  data?: Record<string, unknown>;
}

export const createNotification = async (
  userId: string,
  notification: CreateNotificationData
): Promise<void> => {
  const doc = await Notification.create({
    user: userId,
    ...notification,
  });

  // Emit to user via Socket.io
  emitToUser(userId, 'NOTIFICATION', doc.toJSON());
};
