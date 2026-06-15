import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { logger } from '../utils/logger';

let io: Server;

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

export const initializeSocket = (server: HttpServer): void => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Authentication middleware
  io.use((socket: AuthenticatedSocket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.query.token;

    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token as string, process.env.JWT_ACCESS_SECRET!) as { userId: string };
      socket.userId = decoded.userId;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    const userId = socket.userId!;
    logger.info(`Socket connected: ${userId}`);

    // Auto-join user's personal room
    socket.join(`user:${userId}`);

    // Project room management
    socket.on('JOIN_PROJECT', ({ projectId }: { projectId: string }) => {
      socket.join(`project:${projectId}`);
      logger.info(`User ${userId} joined project room: ${projectId}`);
    });

    socket.on('LEAVE_PROJECT', ({ projectId }: { projectId: string }) => {
      socket.leave(`project:${projectId}`);
    });

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${userId}`);
    });

    socket.on('error', (err) => {
      logger.error(`Socket error for user ${userId}:`, err);
    });
  });

  logger.info('✅ Socket.io initialized');
};

export const getIO = (): Server => {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
};

export const emitToUser = (userId: string, event: string, data: unknown): void => {
  if (!io) return;
  io.to(`user:${userId}`).emit(event, data);
};

export const emitToProject = (projectId: string, event: string, data: unknown): void => {
  if (!io) return;
  io.to(`project:${projectId}`).emit(event, data);
};
