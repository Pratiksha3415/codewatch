import mongoose from 'mongoose';
import { logger } from '../utils/logger';

export const connectDB = async (): Promise<void> => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/codewatch';

  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () => logger.info('✅ MongoDB connected'));
  mongoose.connection.on('error', (err) => logger.error('MongoDB error:', err));
  mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));

  // Graceful shutdown
  process.on('SIGINT', async () => {
    await mongoose.connection.close();
    logger.info('MongoDB connection closed through app termination');
    process.exit(0);
  });

try {
  await mongoose.connect(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    family: 4,
  });

  logger.info('MongoDB connected successfully');
}catch (error: any) {
  console.error('MongoDB connection error:', error.message);
  console.error('MongoDB topology reason:', error.reason);

  if (error.reason?.servers) {
    for (const [address, server] of error.reason.servers) {
      console.error(
        address,
        server.error?.message || server.description?.error?.message
      );
    }
  }

  throw error;
}
};
